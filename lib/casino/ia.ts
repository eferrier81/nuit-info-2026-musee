import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import type { Oeuvre } from "@/lib/oeuvres";
import { nombresDe } from "./croupier";
import { LIBELLES_TECHNIQUE, type Carte, type Niveau, type Technique } from "./types";

/**
 * Le Croupier IA : Claude écrit une carte « Vrai ou bluff ? » sur mesure.
 *
 * Le serveur décide seul si la carte sera vraie ou bluffée, puis vérifie la réponse.
 * L'IA ne voit que la fiche de l'œuvre : elle ne peut s'appuyer sur rien d'autre.
 */

const MODELE = process.env.AI_MODEL || "claude-opus-5-5";
const DELAI_MS = 20_000;

const TECHNIQUES = [
  "date-decalee",
  "chiffre-modifie",
  "imagine-pour-reel",
  "absolu",
  "detail-invente",
] as const satisfies readonly Technique[];

const ReponseIA = z.object({
  affirmation: z.string(),
  explication: z.string(),
  indice: z.string(),
  technique: z.enum([...TECHNIQUES, "aucune"]),
});

const CONSIGNES = `Tu es le Croupier du « Musée des réussites de l'Humanité ».
Tu animes le jeu « Vrai ou bluff ? » : le visiteur mise des jetons sans valeur pour deviner si une affirmation sur une œuvre est vraie ou si c'est ton bluff.
Ton but n'est pas de gagner : c'est d'apprendre au visiteur à vérifier une information.

Règles strictes :
- Tu ne t'appuies QUE sur la fiche de l'œuvre fournie. N'ajoute aucun fait extérieur.
- Une affirmation vraie reformule fidèlement la fiche. Elle ne contient aucun chiffre absent de la fiche.
- Un bluff modifie un seul élément de la fiche, de façon crédible, avec la ruse demandée.
- Une œuvre « imaginée » appartient au futur du musée : la présenter comme déjà réelle est un bluff. Si l'affirmation doit être vraie, elle dit clairement que le musée l'imagine.
- Français simple, phrases courtes, tutoiement. Affirmation : une seule phrase, 25 mots au plus.
- Explication : 2 phrases au plus. Dis ce qui est vrai, puis donne un réflexe pour repérer ce genre de bluff.
- Indice : une phrase qui aide sans donner la réponse.
- Niveau débutant : bluff grossier. Initié : bluff plausible. Expert : bluff très fin.
- Pas de contenu blessant, pas de chiffre inventé présenté comme vrai.`;

export function iaDisponible(): boolean {
  return Boolean(process.env.AI_API_KEY);
}

let client: Anthropic | null = null;
function lireClient(): Anthropic {
  client ??= new Anthropic({ apiKey: process.env.AI_API_KEY, timeout: DELAI_MS, maxRetries: 1 });
  return client;
}

function ficheTexte(oeuvre: Oeuvre): string {
  return JSON.stringify(
    {
      nom: oeuvre.nom,
      annee: oeuvre.annee,
      salle: oeuvre.salle,
      statut: oeuvre.statut === "reel" ? "réelle" : "imaginée",
      resume: oeuvre.resume,
      description: oeuvre.description,
      source: oeuvre.source,
    },
    null,
    2,
  );
}

/** Refuse toute carte qui pourrait tromper le visiteur pour de vrai. */
function valider(carte: z.infer<typeof ReponseIA>, oeuvre: Oeuvre, vrai: boolean): string | null {
  const longueur = (s: string, max: number) => s.trim().length > 0 && s.length <= max;
  if (!longueur(carte.affirmation, 220)) return "affirmation vide ou trop longue";
  if (!longueur(carte.explication, 400)) return "explication vide ou trop longue";
  if (!longueur(carte.indice, 200)) return "indice vide ou trop long";
  if (vrai) {
    const connus = new Set(nombresDe(`${oeuvre.description} ${oeuvre.resume} ${oeuvre.annee}`));
    const inconnu = nombresDe(carte.affirmation).find((n) => !connus.has(n));
    if (inconnu) return `chiffre ${inconnu} absent de la fiche`;
    if (oeuvre.statut === "imagine" && !/imagin|futur/i.test(carte.affirmation)) return "œuvre imaginée présentée comme réelle";
  } else if (carte.technique === "aucune") {
    return "bluff sans ruse";
  }
  return null;
}

export async function carteDeLIA(
  oeuvre: Oeuvre,
  niveau: Niveau,
  piege: Technique | null,
): Promise<Carte> {
  // Une affirmation vraie n'est permise que sur une œuvre réelle et sourcée,
  // ou sur une œuvre imaginée si elle dit clairement qu'elle l'est.
  const vrai = (oeuvre.statut === "imagine" || oeuvre.source !== null) && Math.random() < 0.5;
  const ruse =
    oeuvre.statut === "imagine"
      ? "imagine-pour-reel"
      : piege && piege !== "imagine-pour-reel" && piege !== "aucune"
        ? piege
        : TECHNIQUES.filter((t) => t !== "imagine-pour-reel")[Math.floor(Math.random() * 4)];

  const demande = vrai
    ? `Écris une affirmation VRAIE sur cette œuvre. Mets technique à "aucune".`
    : `Écris un BLUFF sur cette œuvre avec la ruse : ${LIBELLES_TECHNIQUE[ruse]} (technique "${ruse}").${
        piege && piege === ruse
          ? " Ce visiteur s'est déjà fait piéger par cette ruse : dans l'explication, donne-lui un réflexe précis pour la repérer."
          : ""
      }`;

  const reponse = await lireClient().messages.parse({
    model: MODELE,
    max_tokens: 2000,
    output_config: { effort: "low", format: zodOutputFormat(ReponseIA) },
    system: CONSIGNES,
    messages: [
      {
        role: "user",
        content: `Fiche de l'œuvre :\n${ficheTexte(oeuvre)}\n\nNiveau du visiteur : ${niveau}.\n${demande}`,
      },
    ],
  });

  if (reponse.stop_reason === "refusal") throw new Error("refus du modèle");
  const carte = reponse.parsed_output;
  if (!carte) throw new Error("réponse illisible");
  const erreur = valider(carte, oeuvre, vrai);
  if (erreur) throw new Error(`carte rejetée : ${erreur}`);

  return {
    id: `ia-${reponse.id}`,
    oeuvreId: oeuvre.id,
    affirmation: carte.affirmation.trim(),
    vrai,
    explication: carte.explication.trim(),
    indice: carte.indice.trim(),
    niveau,
    technique: vrai ? "aucune" : carte.technique,
    origine: "ia",
  };
}
