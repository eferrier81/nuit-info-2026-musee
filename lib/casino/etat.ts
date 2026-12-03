"use client";

import { useSyncExternalStore } from "react";
import { JETONS_DEPART, profilVide } from "./croupier";
import type { Profil } from "./types";

/**
 * L'état du joueur, gardé dans le navigateur (localStorage) : aucun compte, aucun argent.
 * Partagé entre la table de jeu et les fiches d'œuvres grâce à useSyncExternalStore.
 */

export type EtatCasino = {
  jetons: number;
  oeuvresLues: string[];
  profil: Profil;
  son: boolean;
  vegas: boolean;
};

const CLE = "musee-casino-v1";

const ETAT_INITIAL: EtatCasino = {
  jetons: JETONS_DEPART,
  oeuvresLues: [],
  profil: profilVide(),
  son: false,
  vegas: false,
};

let etat: EtatCasino = ETAT_INITIAL;
let charge = false;
const abonnes = new Set<() => void>();

function charger() {
  if (charge || typeof window === "undefined") return;
  charge = true;
  try {
    const brut = window.localStorage.getItem(CLE);
    if (brut) {
      const lu = JSON.parse(brut) as Partial<EtatCasino>;
      etat = { ...ETAT_INITIAL, ...lu, profil: { ...profilVide(), ...lu.profil } };
      if (!Number.isFinite(etat.jetons)) etat.jetons = JETONS_DEPART;
      if (!Array.isArray(etat.oeuvresLues)) etat.oeuvresLues = [];
    }
  } catch {
    // Stockage bloqué (navigation privée) : on joue quand même, sans mémoire.
  }
}

function sAbonner(rappel: () => void) {
  abonnes.add(rappel);
  const surStockage = (e: StorageEvent) => {
    if (e.key !== CLE) return;
    charge = false;
    charger();
    abonnes.forEach((a) => a());
  };
  window.addEventListener("storage", surStockage);
  return () => {
    abonnes.delete(rappel);
    window.removeEventListener("storage", surStockage);
  };
}

function lire(): EtatCasino {
  charger();
  return etat;
}

export function modifierEtat(changement: (avant: EtatCasino) => EtatCasino) {
  charger();
  etat = changement(etat);
  try {
    window.localStorage.setItem(CLE, JSON.stringify(etat));
  } catch {
    // Pas grave : l'état reste en mémoire.
  }
  abonnes.forEach((a) => a());
}

export function useEtatCasino(): EtatCasino {
  return useSyncExternalStore(sAbonner, lire, () => ETAT_INITIAL);
}

/** Donne 1 jeton la première fois qu'une œuvre est lue. Renvoie vrai si un jeton est gagné. */
export function recompenserLecture(oeuvreId: string): boolean {
  if (lire().oeuvresLues.includes(oeuvreId)) return false;
  modifierEtat((e) => ({ ...e, jetons: e.jetons + 1, oeuvresLues: [...e.oeuvresLues, oeuvreId] }));
  return true;
}
