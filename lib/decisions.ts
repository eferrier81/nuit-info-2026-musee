"use client";
import { useMemo, useSyncExternalStore } from "react";
import { sha256 } from "@/lib/sceau";

// L'historique des décisions reste dans le navigateur du visiteur.
export type Choix = "corrige" | "a-verifier";

export type Decision = {
  date: string; // au format ISO
  oeuvre: string;
  avant: number;
  apres: number;
  choix: Choix;
  motif: string;
  sceau?: string; // empreinte de cette décision et de la précédente : toute retouche se voit
};

export const LIBELLES: Record<Choix, string> = {
  corrige: "Correction acceptée",
  "a-verifier": "Laissé à vérifier",
};

const CLE = "decisions-bgh";
const MAX = 50;
let memoire = "[]";

function lire(): string {
  try {
    return localStorage.getItem(CLE) ?? memoire;
  } catch {
    return memoire;
  }
}

function estDecision(x: unknown): x is Decision {
  if (typeof x !== "object" || x === null) return false;
  const d = x as Record<string, unknown>;
  return (
    typeof d.date === "string" &&
    !Number.isNaN(Date.parse(d.date)) &&
    typeof d.oeuvre === "string" &&
    typeof d.avant === "number" &&
    typeof d.apres === "number" &&
    (d.choix === "corrige" || d.choix === "a-verifier") &&
    typeof d.motif === "string" &&
    (d.sceau === undefined || typeof d.sceau === "string")
  );
}

function enListe(brut: string): Decision[] {
  try {
    const v: unknown = JSON.parse(brut);
    return Array.isArray(v) ? v.filter(estDecision) : [];
  } catch {
    return [];
  }
}

/** Ajoute une décision en tête. Renvoie faux si le navigateur refuse de la garder. */
export function ajouterDecision(d: Decision): boolean {
  const liste = enListe(lire());
  const scellee = { ...d, sceau: sceller(d, liste[0]?.sceau ?? ORIGINE) };
  memoire = JSON.stringify([scellee, ...liste].slice(0, MAX));
  let garde = true;
  try {
    localStorage.setItem(CLE, memoire);
  } catch {
    garde = false; // Stockage refusé : on garde en mémoire jusqu'à la fermeture de la page.
  }
  window.dispatchEvent(new Event(CLE));
  return garde;
}

function ecouter(f: () => void) {
  window.addEventListener(CLE, f);
  window.addEventListener("storage", f);
  return () => {
    window.removeEventListener(CLE, f);
    window.removeEventListener("storage", f);
  };
}

/** Les décisions, la plus récente en premier. */
export function useDecisions(): Decision[] {
  const brut = useSyncExternalStore(ecouter, lire, () => "[]");
  return useMemo(() => enListe(brut), [brut]);
}

export const dateHeure = (iso: string) =>
  new Date(iso).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "medium" });

// ---------- Le sceau : une chaîne d'empreintes, comme un registre infalsifiable ----------
// Chaque décision est scellée avec l'empreinte de la précédente. Changer une seule lettre
// d'une ancienne décision casse son sceau et tous ceux qui suivent.

const ORIGINE = "musee-des-reussites";

function contenu(d: Decision) {
  return [d.date, d.oeuvre, d.avant, d.apres, d.choix, d.motif].join("|");
}

function sceller(d: Decision, precedent: string) {
  return sha256(`${precedent}|${contenu(d)}`);
}

export type Controle =
  | { etat: "vide" }
  | { etat: "intact"; scellees: number }
  | { etat: "falsifie"; ligne: number; oeuvre: string };

/** Vérifie la chaîne, de la plus ancienne à la plus récente. `ligne` compte comme le tableau (1 = la plus récente). */
export function controler(liste: Decision[]): Controle {
  const scellees = liste.filter((d) => d.sceau);
  if (scellees.length === 0) return { etat: "vide" };
  // Les décisions sans sceau datent d'avant le sceau : on ne les contrôle pas.
  let precedent = ORIGINE;
  for (let i = liste.length - 1; i >= 0; i--) {
    const d = liste[i];
    if (!d.sceau) continue;
    if (sceller(d, precedent) !== d.sceau) return { etat: "falsifie", ligne: i + 1, oeuvre: d.oeuvre };
    precedent = d.sceau;
  }
  return { etat: "intact", scellees: scellees.length };
}

/** Pour la démo : modifie en douce une décision dans le stockage, comme le ferait un tricheur. */
export function tricher(): boolean {
  const liste = enListe(lire());
  const cible = liste.findIndex((d) => d.sceau);
  if (cible < 0) return false;
  const visee = liste.length > 1 ? liste.length - 1 : cible;
  liste[visee] = { ...liste[visee], apres: liste[visee].apres + 100, motif: `${liste[visee].motif} (modifié)` };
  memoire = JSON.stringify(liste);
  try {
    localStorage.setItem(CLE, memoire);
  } catch {
    // On garde en mémoire.
  }
  window.dispatchEvent(new Event(CLE));
  return true;
}

/** Efface l'historique, par exemple après une démo de triche. */
export function effacerDecisions() {
  memoire = "[]";
  try {
    localStorage.removeItem(CLE);
  } catch {
    // Rien à faire.
  }
  window.dispatchEvent(new Event(CLE));
}
