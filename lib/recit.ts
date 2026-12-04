// Le récit d'une visite : le fil rouge écrit par l'IA (outil raconter_visite), ou un récit par défaut.
// Il voyage dans le lien de la visite, encodé en base64url, et il est nettoyé à l'aller comme au retour.
import type { Oeuvre } from "@/lib/oeuvres";
import { SALLES } from "@/lib/visite";

export type Recit = { intro: string; etapes: string[]; fin: string };

export const MAX_PHRASE = 400;

export function propre(texte: unknown, max = MAX_PHRASE): string {
  if (typeof texte !== "string") return "";
  return texte
    .replace(/[\p{Cc}\p{Cf}]/gu, " ")
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

export function encoderRecit(r: Recit): string {
  const net: Recit = { intro: propre(r.intro), etapes: r.etapes.slice(0, 12).map((e) => propre(e)), fin: propre(r.fin) };
  return Buffer.from(JSON.stringify(net), "utf8").toString("base64url");
}

/** Relit un récit venu d'une URL. Renvoie null s'il est absent ou mal formé. */
export function decoderRecit(brut: string | undefined): Recit | null {
  if (!brut || brut.length > 12000) return null;
  try {
    const v: unknown = JSON.parse(Buffer.from(brut, "base64url").toString("utf8"));
    if (typeof v !== "object" || v === null) return null;
    const o = v as Record<string, unknown>;
    if (!Array.isArray(o.etapes)) return null;
    return { intro: propre(o.intro), etapes: o.etapes.slice(0, 12).map((e) => propre(e)), fin: propre(o.fin) };
  } catch {
    return null;
  }
}

/** Ce que dit le guide à une étape, quand l'IA n'a rien écrit. */
export function phraseParDefaut(o: Oeuvre, i: number): string {
  const statut =
    o.statut === "reel"
      ? "C'est une réussite réelle."
      : "Attention : cette œuvre est imaginée. C'est un souvenir du futur.";
  return `Étape ${i + 1}, salle ${SALLES[o.salle]}. ${o.nom}, ${o.annee}. ${o.resume} ${statut}`;
}

export function recitComplet(liste: Oeuvre[], titre: string, minutes: number, ia: Recit | null): Recit {
  return {
    intro:
      ia?.intro ||
      `Bienvenue au musée des réussites. Voici votre visite : ${titre}. ${liste.length} œuvre${liste.length > 1 ? "s" : ""}, environ ${minutes} minutes. Suivez-moi.`,
    etapes: liste.map((o, i) => {
      const texteIa = ia?.etapes[i];
      return texteIa ? `Étape ${i + 1}, ${o.nom}. ${texteIa}` : phraseParDefaut(o, i);
    }),
    fin: ia?.fin || "Fin de la visite. Merci, et pensez à laisser un mot dans le livre d'or.",
  };
}
