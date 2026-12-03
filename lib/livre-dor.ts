// Livre d'or : Neon si DATABASE_URL est rempli, sinon mémoire (perdue au redémarrage).
import { createHash } from "node:crypto";
import { neon } from "@neondatabase/serverless";

export type Mot = { pseudo: string; message: string; date: string };

export const LIMITES = { pseudo: 30, message: 280 };

/** Garde du texte simple : pas de caractères de contrôle, pas de balises, pas d'espaces en trop. */
export function nettoyer(texte: string, max: number) {
  return texte
    .replace(/[\p{Cc}\p{Cf}]/gu, " ")
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

/** Code court qui lie une confirmation à un message précis. Sans état : marche sur Vercel. */
export function codeConfirmation(pseudo: string, message: string) {
  const sel = process.env.LIVRE_DOR_SEL ?? "thiercelieux";
  return createHash("sha256").update(`${sel}|${pseudo}|${message}`).digest("hex").slice(0, 6);
}

const memoire: Mot[] = [];
const sql = process.env.DATABASE_URL ? neon(process.env.DATABASE_URL) : null;
let tablePrete: Promise<unknown> | null = null;

function preparer() {
  if (!sql) return Promise.resolve();
  tablePrete ??= sql`CREATE TABLE IF NOT EXISTS livre_dor (
    id SERIAL PRIMARY KEY,
    pseudo TEXT NOT NULL,
    message TEXT NOT NULL,
    date TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;
  return tablePrete;
}

export async function ajouterMot(pseudo: string, message: string): Promise<Mot> {
  if (sql) {
    await preparer();
    const [ligne] = await sql`INSERT INTO livre_dor (pseudo, message) VALUES (${pseudo}, ${message})
      RETURNING pseudo, message, date`;
    return { ...(ligne as Mot), date: new Date(ligne.date).toISOString() };
  }
  const mot = { pseudo, message, date: new Date().toISOString() };
  memoire.unshift(mot);
  memoire.splice(200);
  return mot;
}

export async function derniersMots(n = 20): Promise<Mot[]> {
  const limite = Math.min(Math.max(n, 1), 50);
  if (sql) {
    await preparer();
    const lignes = await sql`SELECT pseudo, message, date FROM livre_dor ORDER BY id DESC LIMIT ${limite}`;
    return lignes.map((l) => ({
      pseudo: String(l.pseudo),
      message: String(l.message),
      date: new Date(l.date).toISOString(),
    }));
  }
  return memoire.slice(0, limite);
}
