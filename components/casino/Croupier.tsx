"use client";
import { useEffect } from "react";
import { parler } from "@/lib/voix";
import type { Niveau } from "@/lib/casino/types";
import styles from "./casino.module.css";

/** Le Croupier change de figure quand le visiteur progresse : Valet, Dame, puis Roi. */
// Chaque figure a sa voix : le Valet parle vite et haut, le Roi lentement et grave.
const FIGURES: Record<Niveau, { lettre: string; nom: string; couleur: string; voix: { hauteur: number; vitesse: number } }> = {
  debutant: { lettre: "V", nom: "le Valet de trèfle", couleur: "♣", voix: { hauteur: 1.3, vitesse: 1.15 } },
  intermediaire: { lettre: "D", nom: "la Dame de cœur", couleur: "♥", voix: { hauteur: 1.1, vitesse: 1 } },
  expert: { lettre: "R", nom: "le Roi de pique", couleur: "♠", voix: { hauteur: 0.7, vitesse: 0.9 } },
};

export function nomDuCroupier(niveau: Niveau): string {
  return FIGURES[niveau].nom;
}

type Props = { niveau: Niveau; message: string; parle?: boolean };

export default function Croupier({ niveau, message, parle = false }: Props) {
  const figure = FIGURES[niveau];
  // Le Croupier lit sa réplique à voix haute, seulement si le son est activé.
  useEffect(() => {
    if (!parle || !message) return;
    return parler(message, undefined, FIGURES[niveau].voix);
  }, [parle, message, niveau]);
  return (
    <div className={styles.croupier}>
      <div className={styles.avatar} aria-hidden="true">
        <small>{figure.couleur}</small>
        {figure.lettre}
      </div>
      <p className={styles.bulle} aria-live="polite">
        <strong>Croupier : {figure.nom}</strong>
        {message}
      </p>
    </div>
  );
}
