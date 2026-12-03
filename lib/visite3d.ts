import type { Oeuvre, Salle } from "@/lib/oeuvres";
import { oeuvresDeSalle, salles } from "@/lib/salles";

// La visite 3D, étape par étape : le hall, puis pour chaque salle son pupitre et ses œuvres, puis la sortie.

export type Etape =
  | { type: "hall" }
  | { type: "pupitre" }
  | { type: "salle"; salle: Salle }
  | { type: "oeuvre"; oeuvre: Oeuvre }
  | { type: "fin" };

// Ce qui est écrit sur le pupitre à l'entrée du musée.
export const ACCUEIL = {
  titre: "Bienvenue au musée des réussites",
  texte:
    "Nous revenons de 2046. Nous y avons vu ce que l'Humanité va réussir, mais nos souvenirs s'effacent. Traversez les cinq salles et arrêtez-vous devant chaque œuvre : sauvez le souvenir, et il retrouve ses couleurs.",
  note: "Certaines œuvres sont réelles, d'autres sont imaginées. C'est toujours écrit.",
};

// Ce qui est écrit sur le pupitre de chaque salle.
export const PUPITRES: Record<Salle, string> = {
  sante:
    "Au centre, la spirale de l'ADN : le mode d'emploi de la vie. Sous les vitrines, un cœur qui bat et un flacon de vaccin.",
  planete: "Un arbre pousse au milieu de la salle. À côté, une Terre qui tourne et les plantes qu'il faut protéger.",
  espace:
    "Levez les yeux : le plafond est un ciel étoilé. Au centre, des planètes tournent autour de leur étoile. Plus loin, une fusée et le miroir doré d'un télescope.",
  quotidien:
    "Les réussites ne sont pas toutes lointaines. Un vélo, une lampe, un manteau : des objets simples qui changent la vie.",
  ensemble:
    "Autour de la table, des personnes se tiennent la main. Au-dessus d'elles, des bannières aux couleurs des cinq salles.",
};

export const etapes: Etape[] = [
  { type: "hall" },
  { type: "pupitre" },
  ...salles.flatMap(({ id }): Etape[] => [
    { type: "salle", salle: id },
    ...oeuvresDeSalle(id).map((oeuvre): Etape => ({ type: "oeuvre", oeuvre })),
  ]),
  { type: "fin" },
];

// L'étape demandée dans l'adresse : /couloir#image-trou-noir ou /couloir#espace.
export function etapeDe(ancre: string): number {
  const id = ancre.replace("#", "");
  return etapes.findIndex((e) => (e.type === "oeuvre" && e.oeuvre.id === id) || (e.type === "salle" && e.salle === id));
}
