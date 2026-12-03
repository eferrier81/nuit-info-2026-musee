// Livre d'or : ouvert seulement si la base (DATABASE_URL) et le secret (LIVRE_DOR_SEL) sont remplis.
import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { neon } from "@neondatabase/serverless";

export type Mot = { pseudo: string; message: string; date: string };

export const LIMITES = { pseudo: 30, message: 280, parHeure: 30 };

const DUREE_CODE_MS = 10 * 60_000;

/** Garde du texte simple : pas de caractères de contrôle, pas de balises, pas d'espaces en trop. */
export function nettoyer(texte: string, max: number) {
  return texte
    .replace(/[\p{Cc}\p{Cf}]/gu, " ")
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

const secret = process.env.LIVRE_DOR_SEL ?? "";
const sql = process.env.DATABASE_URL ? neon(process.env.DATABASE_URL) : null;

/** Sans base, les mots seraient perdus. Sans secret, n'importe qui pourrait fabriquer un code. */
export function livreDorOuvert() {
  return sql !== null && secret.length >= 16;
}

function codeDe(pseudo: string, message: string, periode: number) {
  return createHmac("sha256", secret)
    .update(JSON.stringify([pseudo, message, periode]))
    .digest("hex")
    .slice(0, 12);
}

/** Code qui lie une confirmation à un texte exact, valable 10 à 20 minutes. Sans état : marche sur Vercel. */
export function codeConfirmation(pseudo: string, message: string) {
  return codeDe(pseudo, message, Math.floor(Date.now() / DUREE_CODE_MS));
}

export function codeValable(code: string, pseudo: string, message: string) {
  const periode = Math.floor(Date.now() / DUREE_CODE_MS);
  return [periode, periode - 1].some((p) => {
    const attendu = codeDe(pseudo, message, p);
    return code.length === attendu.length && timingSafeEqual(Buffer.from(code), Buffer.from(attendu));
  });
}

let tablePrete: Promise<unknown> | null = null;

function preparer() {
  if (!sql) throw new Error("livre d'or fermé");
  const base = sql;
  // En cas d'échec, on oublie la promesse pour réessayer au prochain appel.
  tablePrete ??= (async () => {
    await base`CREATE TABLE IF NOT EXISTS livre_dor (
      id SERIAL PRIMARY KEY,
      pseudo TEXT NOT NULL,
      message TEXT NOT NULL,
      date TIMESTAMPTZ NOT NULL DEFAULT now()
    )`;
    await base`ALTER TABLE livre_dor ADD COLUMN IF NOT EXISTS valide BOOLEAN NOT NULL DEFAULT false`;
  })().catch((e) => {
    tablePrete = null;
    throw e;
  });
  return tablePrete.then(() => base);
}

/** Enregistre un mot, caché tant que l'équipe ne l'a pas validé. Renvoie null si la limite est atteinte ou si le mot existe déjà. */
export async function ajouterMot(pseudo: string, message: string): Promise<Mot | null> {
  const base = await preparer();
  const lignes = await base`INSERT INTO livre_dor (pseudo, message)
    SELECT ${pseudo}::text, ${message}::text
    WHERE (SELECT count(*) FROM livre_dor WHERE date > now() - interval '1 hour') < ${LIMITES.parHeure}::int
      AND NOT EXISTS (SELECT 1 FROM livre_dor WHERE pseudo = ${pseudo}::text AND message = ${message}::text)
    RETURNING date`;
  return lignes.length > 0 ? { pseudo, message, date: new Date(lignes[0].date).toISOString() } : null;
}

/** Les derniers mots validés par l'équipe. */
export async function derniersMots(n = 20): Promise<Mot[]> {
  const limite = Math.min(Math.max(n, 1), 50);
  const base = await preparer();
  const lignes = await base`SELECT pseudo, message, date FROM livre_dor
    WHERE valide ORDER BY id DESC LIMIT ${limite}::int`;
  return lignes.map((l) => ({
    pseudo: String(l.pseudo),
    message: String(l.message),
    date: new Date(l.date).toISOString(),
  }));
}
