import { oeuvres, type Oeuvre, type Salle } from "@/lib/oeuvres";

export const salles: { id: Salle; nom: string; lumiere: string; phrase: string }[] = [
  { id: "sante", nom: "Santé", lumiere: "#ffb9a3", phrase: "Soigner mieux, et soigner tout le monde." },
  { id: "planete", nom: "Planète", lumiere: "#b9f0c0", phrase: "Vivre sans abîmer la Terre." },
  { id: "espace", nom: "Espace", lumiere: "#ffcf9e", phrase: "Regarder plus loin que nous." },
  { id: "quotidien", nom: "Quotidien", lumiere: "#ffe0a0", phrase: "Changer la vie de tous les jours." },
  { id: "ensemble", nom: "Ensemble", lumiere: "#cdbcff", phrase: "Décider et agir à plusieurs." },
];

export const salleDe = (o: Oeuvre) => salles.find((s) => s.id === o.salle)!;

export const oeuvresDeSalle = (id: string) => oeuvres.filter((o) => o.salle === id);

// L'ordre de la visite : salle par salle.
export const parcours = salles.flatMap((s) => oeuvresDeSalle(s.id));

export const libelleStatut = (o: Oeuvre) =>
  o.statut === "reel" ? "Réussite réelle" : "Souvenir du futur, imaginé";
