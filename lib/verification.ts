import type { Oeuvre } from "@/lib/oeuvres";

// Le chiffre de l'accueil : la somme des personnes aidées par les œuvres imaginées, en millions.

export type Anomalie = { id: string; type: "doublon" | "manquant" | "negatif" };

// Une œuvre réelle n'a pas d'impact inventé : elle ne compte pas, et ce n'est pas une erreur.
export const comptees = (liste: Oeuvre[]) => liste.filter((o) => o.statut === "imagine");

export const totalImpact = (liste: Oeuvre[]) => liste.reduce((somme, o) => somme + (o.impact ?? 0), 0);

export function anomalies(liste: Oeuvre[]): Anomalie[] {
  const vus = new Set<string>();
  const resultat: Anomalie[] = [];
  for (const o of liste) {
    if (vus.has(o.id)) resultat.push({ id: o.id, type: "doublon" });
    vus.add(o.id);
    if (o.impact === null) resultat.push({ id: o.id, type: "manquant" });
    else if (o.impact < 0) resultat.push({ id: o.id, type: "negatif" });
  }
  return resultat;
}

export const sansDoublons = (liste: Oeuvre[]): Oeuvre[] => [...new Map(liste.map((o) => [o.id, o])).values()];

export const millions = (n: number) => `${n.toLocaleString("fr-FR")} million${Math.abs(n) > 1 ? "s" : ""}`;
