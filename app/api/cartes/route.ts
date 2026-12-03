import { z } from "zod";
import { oeuvres } from "@/lib/oeuvres";
import { donnerCarteLocale } from "@/lib/casino/croupier";
import { carteDeLIA, iaDisponible } from "@/lib/casino/ia";
import type { Carte } from "@/lib/casino/types";

/**
 * POST /api/cartes : le Croupier distribue une carte.
 * Essaie l'IA (avec quota), sinon retombe sur les cartes du fichier et le générateur.
 */

const Demande = z.object({
  oeuvreId: z.string().max(80),
  niveau: z.enum(["debutant", "intermediaire", "expert"]),
  piege: z
    .enum(["date-decalee", "chiffre-modifie", "imagine-pour-reel", "absolu", "detail-invente", "aucune"])
    .nullable(),
  cartesVues: z.array(z.string().max(120)).max(60),
});

/* Quota en mémoire : l'IA coûte de l'argent, chaque visiteur a droit à quelques cartes. */
const FENETRE_MS = 10 * 60_000;
const MAX_PAR_VISITEUR = 12;
const MAX_GLOBAL = 300;
const appels = new Map<string, number[]>();

function quotaDisponible(visiteur: string): boolean {
  const maintenant = Date.now();
  let total = 0;
  for (const [cle, dates] of appels) {
    const recentes = dates.filter((t) => maintenant - t < FENETRE_MS);
    if (recentes.length === 0) appels.delete(cle);
    else appels.set(cle, recentes);
    total += recentes.length;
  }
  const miennes = appels.get(visiteur) ?? [];
  if (miennes.length >= MAX_PAR_VISITEUR || total >= MAX_GLOBAL) return false;
  appels.set(visiteur, [...miennes, maintenant]);
  return true;
}

export async function POST(request: Request) {
  const corps = Demande.safeParse(await request.json().catch(() => null));
  if (!corps.success) {
    return Response.json({ erreur: "Demande invalide" }, { status: 400 });
  }
  const { oeuvreId, niveau, piege, cartesVues } = corps.data;
  const oeuvre = oeuvres.find((o) => o.id === oeuvreId);
  if (!oeuvre) {
    return Response.json({ erreur: "Œuvre inconnue" }, { status: 404 });
  }

  const visiteur = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  let carte: Carte | null = null;
  let raison: string | null = null;

  if (!iaDisponible()) {
    raison = "IA non configurée";
  } else if (!quotaDisponible(visiteur)) {
    raison = "quota d'IA atteint, le Croupier reprend ses cartes maison";
  } else {
    try {
      carte = await carteDeLIA(oeuvre, niveau, piege);
    } catch (erreur) {
      raison = "IA indisponible";
      console.warn("[cartes] repli sans IA :", erreur instanceof Error ? erreur.message : erreur);
    }
  }

  return Response.json({
    carte: carte ?? donnerCarteLocale(oeuvre, niveau, cartesVues),
    raison,
  });
}
