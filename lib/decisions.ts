"use client";
import { useMemo, useSyncExternalStore } from "react";

// L'historique des décisions reste dans le navigateur du visiteur.
export type Choix = "corrige" | "a-verifier";

export type Decision = {
  date: string; // au format ISO
  oeuvre: string;
  avant: number;
  apres: number;
  choix: Choix;
  motif: string;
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
    typeof d.motif === "string"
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
  memoire = JSON.stringify([d, ...enListe(lire())].slice(0, MAX));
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
