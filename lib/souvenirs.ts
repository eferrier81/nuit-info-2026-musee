"use client";
import { useMemo, useSyncExternalStore } from "react";

// Les souvenirs sauvés restent dans le navigateur, sous forme d'une liste d'id.
const CLE = "souvenirs";
let memoire = "[]";

function lire(): string {
  try {
    return localStorage.getItem(CLE) ?? memoire;
  } catch {
    return memoire;
  }
}

function enListe(brut: string): string[] {
  try {
    const v: unknown = JSON.parse(brut);
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export const souvenirsSauves = () => enListe(lire());

export function sauverSouvenir(id: string) {
  const liste = souvenirsSauves();
  if (liste.includes(id)) return;
  memoire = JSON.stringify([...liste, id]);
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

export function useSouvenirs(): string[] {
  const brut = useSyncExternalStore(ecouter, lire, () => "[]");
  return useMemo(() => enListe(brut), [brut]);
}
