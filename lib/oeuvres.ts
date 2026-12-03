import donnees from "@/data/oeuvres.json";

export type Salle = "sante" | "planete" | "espace" | "quotidien" | "ensemble";

export type Oeuvre = {
  id: string;
  nom: string;
  annee: number;
  salle: Salle;
  statut: "reel" | "imagine";
  resume: string;
  description: string;
  image: string;
  imageAlt: string;
  credit: string;
  motsCles: string[];
  rarete: "commune" | "rare" | "legendaire";
  impact: number | null;
  source: string | null;
};

export const oeuvres = donnees as Oeuvre[];
