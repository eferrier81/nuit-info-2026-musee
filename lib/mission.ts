"use client";
import { useMemo, useSyncExternalStore } from "react";
import { useSouvenirs } from "@/lib/souvenirs";

// La mission commune : restaurer le musée. Chaque défi fait avancer la même jauge.
// La moitié vient des souvenirs sauvés, l'autre moitié des quatre missions des défis.

export type Etape = "socle" | "verifie" | "bluff" | "guide";

export const MISSIONS: { id: Etape; titre: string; defi: string; href: string; aide: string }[] = [
  {
    id: "socle",
    titre: "Réparer un MémoSocle en panne",
    defi: "myDiL",
    href: "/capteur/controle",
    aide: "Dans la salle de contrôle, déclenchez une panne puis réparez-la avant que le souvenir s'efface.",
  },
  {
    id: "verifie",
    titre: "Vérifier le chiffre de l'accueil",
    defi: "BGH",
    href: "/verification",
    aide: "Rejouez une erreur, puis décidez quoi faire, avec un motif.",
  },
  {
    id: "bluff",
    titre: "Démasquer un bluff du Croupier",
    defi: "CGI",
    href: "/cartes",
    aide: "Repérez une carte fausse et misez « bluff ».",
  },
  {
    id: "guide",
    titre: "Suivre une visite préparée par une IA",
    defi: "Cyberg",
    href: "/livre-dor",
    aide: "Demandez à Claude, branché sur notre serveur MCP, de vous préparer une visite, puis ouvrez son lien.",
  },
];

const CLE = "mission";
let memoire = "[]";

function lire(): string {
  try {
    return localStorage.getItem(CLE) ?? memoire;
  } catch {
    return memoire;
  }
}

function enListe(brut: string): Etape[] {
  try {
    const v: unknown = JSON.parse(brut);
    const ids = new Set(MISSIONS.map((m) => m.id as string));
    return Array.isArray(v) ? v.filter((x): x is Etape => typeof x === "string" && ids.has(x)) : [];
  } catch {
    return [];
  }
}

/** Coche une mission. Sans effet si elle l'est déjà. */
export function accomplir(etape: Etape) {
  const liste = enListe(lire());
  if (liste.includes(etape)) return;
  memoire = JSON.stringify([...liste, etape]);
  try {
    localStorage.setItem(CLE, memoire);
  } catch {
    // Stockage refusé : on garde en mémoire jusqu'à la fermeture de la page.
  }
  window.dispatchEvent(new Event(CLE));
}

function ecouter(f: () => void) {
  window.addEventListener(CLE, f);
  window.addEventListener("storage", f);
  return () => {
    window.removeEventListener(CLE, f);
    window.removeEventListener("storage", f);
  };
}

export function useMissions(): Etape[] {
  const brut = useSyncExternalStore(ecouter, lire, () => "[]");
  return useMemo(() => enListe(brut), [brut]);
}

/** Le pourcentage de restauration : 50 % pour les souvenirs, 50 % pour les missions. */
export function useRestauration(totalOeuvres: number) {
  const souvenirs = useSouvenirs().length;
  const missions = useMissions();
  const part = Math.min(souvenirs, totalOeuvres) / totalOeuvres;
  const pourcent = Math.round(part * 50 + (missions.length / MISSIONS.length) * 50);
  return { pourcent, souvenirs, missions };
}
