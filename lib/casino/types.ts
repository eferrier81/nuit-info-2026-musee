import type { Salle } from "@/lib/oeuvres";

export type Niveau = "debutant" | "intermediaire" | "expert";

/** Ruse utilisée par le Croupier pour fabriquer un bluff. */
export type Technique =
  | "date-decalee"
  | "chiffre-modifie"
  | "imagine-pour-reel"
  | "absolu"
  | "detail-invente"
  | "aucune";

/** D'où vient la carte : dit clairement au visiteur si l'IA l'a écrite. */
export type Origine = "ia" | "fichier" | "generateur";

export type Carte = {
  id: string;
  oeuvreId: string;
  affirmation: string;
  vrai: boolean;
  explication: string;
  indice: string;
  niveau: Niveau;
  technique: Technique;
  origine: Origine;
};

/** Ce que le Croupier sait du joueur (stocké chez le visiteur uniquement). */
export type Profil = {
  elo: number;
  joues: number;
  gagnes: number;
  serie: number;
  meilleureSerie: number;
  jackpots: number;
  parSalle: Partial<Record<Salle, { joues: number; gagnes: number }>>;
  /** Nombre de fois où le joueur s'est fait avoir par chaque ruse. */
  pieges: Partial<Record<Technique, number>>;
  cartesVues: string[];
};

export const NIVEAUX: Record<Niveau, { libelle: string; difficulte: number }> = {
  debutant: { libelle: "Débutant", difficulte: 900 },
  intermediaire: { libelle: "Initié", difficulte: 1100 },
  expert: { libelle: "Expert", difficulte: 1300 },
};

export const LIBELLES_TECHNIQUE: Record<Technique, string> = {
  "date-decalee": "la date décalée",
  "chiffre-modifie": "le chiffre gonflé ou réduit",
  "imagine-pour-reel": "l'œuvre imaginée présentée comme réelle",
  absolu: "le mot absolu (« seul », « jamais », « tous »)",
  "detail-invente": "le détail inventé",
  aucune: "aucune ruse",
};
