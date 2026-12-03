/**
 * Le cerveau du Croupier, sans appel réseau.
 *
 * - Un modèle du joueur de type Elo estime ses chances de bien répondre.
 * - Ces chances donnent la cote affichée : on apprend les probabilités en misant.
 * - Le choix de l'œuvre suivante vise les salles où le joueur se trompe le plus.
 * - Un générateur fabrique des affirmations (vraies ou bluffées) à partir des œuvres,
 *   plus ou moins subtiles selon le niveau. Il sert quand l'IA est coupée.
 *
 * Ce fichier tourne aussi bien dans le navigateur que sur le serveur.
 */
import cartesFichier from "@/data/cartes.json";
import type { Oeuvre, Salle } from "@/lib/oeuvres";
import { NIVEAUX, type Carte, type Niveau, type Profil, type Technique } from "./types";

export const JETONS_DEPART = 5;
export const MISE_MAX = 3;
export const SERIE_JACKPOT = 5;
export const GAIN_JACKPOT = 10;
export const BONUS_RARETE: Record<Oeuvre["rarete"], number> = {
  commune: 0,
  rare: 1,
  legendaire: 2,
};

/** Probabilité cible : assez dur pour apprendre, assez facile pour rester motivé. */
const CHANCE_CIBLE = 0.65;
const K_ELO = 32;

export const cartesDuFichier = (cartesFichier as Omit<Carte, "origine">[]).map(
  (c): Carte => ({ ...c, origine: "fichier" }),
);

export function profilVide(): Profil {
  return {
    elo: 1000,
    joues: 0,
    gagnes: 0,
    serie: 0,
    meilleureSerie: 0,
    jackpots: 0,
    parSalle: {},
    pieges: {},
    cartesVues: [],
  };
}

/* ---------- Modèle du joueur ---------- */

/** Chance que le joueur réponde juste à une carte de ce niveau (formule Elo). */
export function chanceDeReussite(elo: number, niveau: Niveau): number {
  return 1 / (1 + 10 ** ((NIVEAUX[niveau].difficulte - elo) / 400));
}

export function niveauDuJoueur(elo: number): Niveau {
  if (elo < 1050) return "debutant";
  if (elo < 1200) return "intermediaire";
  return "expert";
}

/** Niveau de carte dont la chance de réussite est la plus proche de la cible. */
export function niveauAdapte(elo: number): Niveau {
  const niveaux = Object.keys(NIVEAUX) as Niveau[];
  return niveaux.reduce((meilleur, n) =>
    Math.abs(chanceDeReussite(elo, n) - CHANCE_CIBLE) <
    Math.abs(chanceDeReussite(elo, meilleur) - CHANCE_CIBLE)
      ? n
      : meilleur,
  );
}

/**
 * Cote équitable, comme chez un bookmaker sans marge :
 * plus le Croupier pense que tu vas perdre, plus il paie si tu gagnes.
 */
export function cote(chance: number): number {
  return Math.round((1 / chance) * 10) / 10;
}

/** Gain net si la mise est gagnée (au moins 1 jeton). */
export function gainPotentiel(mise: number, chance: number, rarete: Oeuvre["rarete"]): number {
  return Math.max(1, Math.round(mise * (cote(chance) - 1))) + BONUS_RARETE[rarete];
}

export function enregistrerPartie(
  profil: Profil,
  carte: Carte,
  salle: Salle,
  gagne: boolean,
): Profil {
  const attendu = chanceDeReussite(profil.elo, carte.niveau);
  const serie = gagne ? profil.serie + 1 : 0;
  const stats = profil.parSalle[salle] ?? { joues: 0, gagnes: 0 };
  const pieges = { ...profil.pieges };
  if (!gagne && !carte.vrai) pieges[carte.technique] = (pieges[carte.technique] ?? 0) + 1;

  return {
    ...profil,
    elo: Math.round(profil.elo + K_ELO * ((gagne ? 1 : 0) - attendu)),
    joues: profil.joues + 1,
    gagnes: profil.gagnes + (gagne ? 1 : 0),
    serie,
    meilleureSerie: Math.max(profil.meilleureSerie, serie),
    parSalle: {
      ...profil.parSalle,
      [salle]: { joues: stats.joues + 1, gagnes: stats.gagnes + (gagne ? 1 : 0) },
    },
    pieges,
    cartesVues: [...profil.cartesVues.filter((id) => id !== carte.id), carte.id].slice(-60),
  };
}

/** La ruse qui a le plus souvent piégé le joueur : l'IA s'en sert pour l'entraîner. */
export function piegePrefere(profil: Profil): Technique | null {
  const entrees = Object.entries(profil.pieges) as [Technique, number][];
  if (entrees.length === 0) return null;
  return entrees.sort((a, b) => b[1] - a[1])[0][0];
}

/* ---------- Choix de l'œuvre ---------- */

export type Hasard = () => number;

/**
 * Choisit l'œuvre de la prochaine carte.
 * Score = faiblesse dans la salle (lissage de Laplace) + nouveauté + un peu de hasard.
 */
export function choisirOeuvre(oeuvres: Oeuvre[], profil: Profil, hasard: Hasard = Math.random): Oeuvre {
  const vues = new Set(
    cartesDuFichier.filter((c) => profil.cartesVues.includes(c.id)).map((c) => c.oeuvreId),
  );
  let meilleure = oeuvres[0];
  let meilleurScore = -Infinity;
  for (const oeuvre of oeuvres) {
    const s = profil.parSalle[oeuvre.salle] ?? { joues: 0, gagnes: 0 };
    const faiblesse = 1 - (s.gagnes + 1) / (s.joues + 2);
    const nouveaute = vues.has(oeuvre.id) ? 0 : 0.3;
    const score = faiblesse + nouveaute + hasard() * 0.5;
    if (score > meilleurScore) {
      meilleure = oeuvre;
      meilleurScore = score;
    }
  }
  return meilleure;
}

/* ---------- Générateur de bluffs sans IA ---------- */

const MOIS =
  /^\s*(janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)/i;
const NOMBRE = /\d+(?:,\d+)?/g;
const PRONOM_EN_TETE = /^(il|elle|ils|elles|leur|leurs|seuls?|seules?|ce|cette|c'est|de ce)\b/i;

function phrases(texte: string): string[] {
  return texte
    .split(/(?<=[.!?])\s+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
}

function nombresUtilisables(phrase: string): { valeur: string; index: number }[] {
  const resultat: { valeur: string; index: number }[] = [];
  for (const m of phrase.matchAll(NOMBRE)) {
    const apres = phrase.slice((m.index ?? 0) + m[0].length);
    if (!MOIS.test(apres)) resultat.push({ valeur: m[0], index: m.index ?? 0 });
  }
  return resultat;
}

function decalageAnnee(niveau: Niveau, hasard: Hasard): number {
  const amplitude = { debutant: [8, 12], intermediaire: [3, 5], expert: [1, 2] }[niveau];
  const d = amplitude[0] + Math.floor(hasard() * (amplitude[1] - amplitude[0] + 1));
  return hasard() < 0.5 ? -d : d;
}

function nombreFaux(valeur: string, niveau: Niveau, hasard: Hasard): string {
  const n = Number(valeur.replace(",", "."));
  if (Number.isInteger(n) && n >= 1900 && n <= 2100) return String(n + decalageAnnee(niveau, hasard));
  const facteur = { debutant: 10, intermediaire: 3, expert: 1.5 }[niveau];
  const faux = hasard() < 0.5 && n / facteur >= 1 ? n / facteur : n * facteur;
  const arrondi = n % 1 === 0 ? Math.round(faux) : Math.round(faux * 10) / 10;
  return String(arrondi === n ? arrondi + 1 : arrondi).replace(".", ",");
}

function minuscule(phrase: string): string {
  return phrase.charAt(0).toLowerCase() + phrase.slice(1);
}

/**
 * Fabrique une carte à partir des données d'une œuvre.
 * Une affirmation « vraie » vient toujours mot pour mot d'une œuvre réelle et sourcée.
 */
export function genererCarte(
  oeuvre: Oeuvre,
  niveau: Niveau,
  hasard: Hasard = Math.random,
): Carte {
  const base = {
    oeuvreId: oeuvre.id,
    niveau,
    origine: "generateur" as const,
  };
  const graine = Math.floor(hasard() * 1e6).toString(36);

  if (oeuvre.statut === "imagine" || !oeuvre.source) {
    const annee = oeuvre.annee - (8 + Math.floor(hasard() * 10)) - Math.max(0, oeuvre.annee - 2025);
    return {
      ...base,
      id: `gen-${oeuvre.id}-${graine}`,
      affirmation:
        niveau === "debutant"
          ? `« ${oeuvre.nom} » est une réussite réelle, déjà arrivée avant 2026.`
          : `Dès ${annee}, ${minuscule(oeuvre.resume.replace(/\.$/, ""))} : c'est une réalité.`,
      vrai: false,
      explication: `C'est un bluff : « ${oeuvre.nom} » est une œuvre imaginée par le musée, datée de ${oeuvre.annee}. Le Croupier l'a présentée comme un fait réel. Une œuvre imaginée n'a jamais de source.`,
      indice: "Cherche la source de l'œuvre : en a-t-elle une ?",
      technique: "imagine-pour-reel",
    };
  }

  // On préfère les phrases qui se comprennent seules (sans « Il », « Leur »… en tête).
  const avecNombre = phrases(oeuvre.description).filter((p) => nombresUtilisables(p).length > 0);
  const autonomes = avecNombre.filter((p) => !PRONOM_EN_TETE.test(p));
  const candidates = autonomes.length > 0 ? autonomes : avecNombre;
  const phrase = candidates[Math.floor(hasard() * candidates.length)];
  const contexte = (texte: string) => `À propos de « ${oeuvre.nom} » : ${minuscule(texte)}`;

  if (!phrase) {
    const fausseAnnee = oeuvre.annee + decalageAnnee(niveau, hasard);
    const vrai = hasard() < 0.5;
    return {
      ...base,
      id: `gen-${oeuvre.id}-${graine}`,
      affirmation: `« ${oeuvre.nom} » date de ${vrai ? oeuvre.annee : fausseAnnee}.`,
      vrai,
      explication: vrai
        ? `C'est vrai : cette réussite date bien de ${oeuvre.annee}.`
        : `C'est un bluff : la bonne date est ${oeuvre.annee}. Le Croupier l'a décalée de ${Math.abs(fausseAnnee - oeuvre.annee)} ans.`,
      indice: "Pense à ce qui se passait dans le monde à cette époque.",
      technique: vrai ? "aucune" : "date-decalee",
    };
  }

  if (hasard() < 0.5) {
    return {
      ...base,
      id: `gen-${oeuvre.id}-${graine}`,
      affirmation: contexte(phrase),
      vrai: true,
      explication: `C'est vrai : cette phrase vient mot pour mot de la fiche de l'œuvre, appuyée par sa source.`,
      indice: "Tous les chiffres ne sont pas des pièges.",
      technique: "aucune",
    };
  }

  const nombres = nombresUtilisables(phrase);
  const cible = nombres[Math.floor(hasard() * nombres.length)];
  const faux = nombreFaux(cible.valeur, niveau, hasard);
  const truquee = phrase.slice(0, cible.index) + faux + phrase.slice(cible.index + cible.valeur.length);
  const estAnnee = Number(cible.valeur) >= 1900 && Number(cible.valeur) <= 2100;

  return {
    ...base,
    id: `gen-${oeuvre.id}-${graine}`,
    affirmation: contexte(truquee),
    vrai: false,
    explication: `C'est un bluff : ${estAnnee ? "la vraie date" : "le vrai chiffre"} est ${cible.valeur}, pas ${faux}. ${
      niveau === "expert"
        ? "L'écart était petit : c'est ainsi que se cachent les meilleurs bluffs."
        : "Un ordre de grandeur qui surprend mérite toujours une vérification."
    }`,
    indice: estAnnee ? "Une date, ça se vérifie." : "Un seul chiffre a été touché.",
    technique: estAnnee ? "date-decalee" : "chiffre-modifie",
  };
}

/**
 * Donne une carte sans IA : d'abord une carte du fichier jamais vue pour cette œuvre,
 * sinon une carte fabriquée par le générateur.
 */
export function donnerCarteLocale(
  oeuvre: Oeuvre,
  niveau: Niveau,
  cartesVues: string[],
  hasard: Hasard = Math.random,
): Carte {
  const disponibles = cartesDuFichier.filter(
    (c) => c.oeuvreId === oeuvre.id && !cartesVues.includes(c.id),
  );
  const auBonNiveau = disponibles.filter((c) => c.niveau === niveau);
  const pioche = auBonNiveau.length > 0 ? auBonNiveau : disponibles;
  if (pioche.length > 0 && hasard() < 0.7) {
    return pioche[Math.floor(hasard() * pioche.length)];
  }
  return genererCarte(oeuvre, niveau, hasard);
}

/** Les nombres présents dans un texte, pour vérifier qu'une IA n'invente rien. */
export function nombresDe(texte: string): string[] {
  return [...texte.matchAll(NOMBRE)].map((m) => m[0]);
}
