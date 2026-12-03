import styles from "@/components/MemoSocle.module.css";
import { CAUSES, DUREE, type Etat } from "@/lib/capteur";
import type { Evenement } from "@/lib/memosocle";
import { oeuvres } from "@/lib/oeuvres";
import { parcours } from "@/lib/salles";

export const MESSAGES: Record<Etat, { titre: string; texte: string; icone: string }> = {
  stable: { titre: "Stable", texte: "Tout va bien : le souvenir reste net.", icone: "✓" },
  fragile: { titre: "Fragile", texte: "À surveiller : l'air change autour de l'œuvre.", icone: "!" },
  efface: {
    titre: "En train de s'effacer",
    texte: "Alerte : ce souvenir s'efface ! La vitrine se ferme et la garde est prévenue.",
    icone: "✕",
  },
};

export const numeroDe = (id: string) => String(parcours.findIndex((o) => o.id === id) + 1).padStart(2, "0");
export const nomDe = (id: string) => oeuvres.find((o) => o.id === id)?.nom ?? id;
export const heure = (ms: number) => new Date(ms).toLocaleTimeString("fr-FR");
export const virgule = (n: number, d = 1) => n.toFixed(d).replace(".", ",");

export function texteEvenement(e: Evenement): string {
  const cause = e.cause ? CAUSES[e.cause].nom.toLowerCase() : null;
  switch (e.type) {
    case "incident":
      return `Incident : ${cause}.`;
    case "alerte":
      return `Alerte${cause ? ` (${cause})` : ""} : vitrine fermée, garde prévenue.`;
    case "retour":
      return "Souvenir de nouveau stable : vitrine rouverte.";
    case "normale":
      return "Retour à la normale demandé.";
  }
}

export function Pastille({ etat, attente }: { etat: Etat; attente?: boolean }) {
  return (
    <span className={styles.pastille} data-etat={etat}>
      <span className={styles.icone} aria-hidden="true">
        {MESSAGES[etat].icone}
      </span>
      {attente ? "Mesure en cours" : MESSAGES[etat].titre}
    </span>
  );
}

// Une petite courbe sans axes, pour voir d'un coup d'œil si une valeur bouge.
export function Etincelle({ valeurs, min, max }: { valeurs: number[]; min?: number; max?: number }) {
  if (valeurs.length < 2) return <svg className={styles.etincelle} aria-hidden="true" />;
  const bas = min ?? Math.min(...valeurs);
  const haut = max ?? Math.max(...valeurs);
  const ecart = Math.max(haut - bas, 1);
  const pts = valeurs
    .map((v, i) => `${((i / (DUREE - 1)) * 100).toFixed(1)},${(28 - ((v - bas) / ecart) * 24).toFixed(1)}`)
    .join(" ");
  return (
    <svg className={styles.etincelle} viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">
      <polyline points={pts} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
