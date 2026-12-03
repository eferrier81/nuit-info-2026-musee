import type { Niveau } from "@/lib/casino/types";
import styles from "./casino.module.css";

/** Le Croupier change de figure quand le visiteur progresse : Valet, Dame, puis Roi. */
const FIGURES: Record<Niveau, { lettre: string; nom: string; couleur: string }> = {
  debutant: { lettre: "V", nom: "le Valet de trèfle", couleur: "♣" },
  intermediaire: { lettre: "D", nom: "la Dame de cœur", couleur: "♥" },
  expert: { lettre: "R", nom: "le Roi de pique", couleur: "♠" },
};

export function nomDuCroupier(niveau: Niveau): string {
  return FIGURES[niveau].nom;
}

export default function Croupier({ niveau, message }: { niveau: Niveau; message: string }) {
  const figure = FIGURES[niveau];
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
