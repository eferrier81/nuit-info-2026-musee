// Logique partagée entre le serveur MCP et la page /visite.
import { oeuvres, type Oeuvre, type Salle } from "@/lib/oeuvres";
import { salles } from "@/lib/salles";

/** Nom affiché d'une salle, pris dans lib/salles.ts (équipe Musée). */
export const SALLES = Object.fromEntries(salles.map((s) => [s.id, s.nom])) as Record<Salle, string>;

// Temps passé devant une œuvre, selon sa rareté.
const MINUTES: Record<Oeuvre["rarete"], number> = {
  commune: 3,
  rare: 4,
  legendaire: 6,
};

export const MAX_OEUVRES_VISITE = 12;
const ID_VALIDE = /^[a-z0-9-]{1,80}$/;

export function minutesPour(o: Oeuvre) {
  return MINUTES[o.rarete];
}

/** Retire les accents et met en minuscules, pour une recherche tolérante. */
export function normaliser(texte: string) {
  return texte.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

/** Lit une liste d'id (venue d'une IA ou d'une URL) et ne garde que les œuvres connues. */
export function resoudreVisite(ids: string[]) {
  const vus = new Set<string>();
  const trouvees: Oeuvre[] = [];
  const inconnus: string[] = [];
  for (const brut of ids.slice(0, MAX_OEUVRES_VISITE)) {
    const id = brut.trim();
    if (!ID_VALIDE.test(id) || vus.has(id)) continue;
    vus.add(id);
    const o = oeuvres.find((x) => x.id === id);
    if (o) trouvees.push(o);
    else inconnus.push(id);
  }
  const minutes = trouvees.reduce((t, o) => t + minutesPour(o), 0);
  return { oeuvres: trouvees, inconnus, minutes };
}

export function nettoyerTitre(titre: string | undefined) {
  if (!titre) return undefined;
  const propre = titre.replace(/[\p{Cc}\p{Cf}<>]/gu, "").trim().slice(0, 60);
  return propre || undefined;
}

export function cheminVisite(ids: string[], titre?: string) {
  const p = new URLSearchParams({ oeuvres: ids.join(",") });
  if (titre) p.set("titre", titre);
  return `/visite?${p.toString().replace(/%2C/g, ",")}`;
}

export function urlDuSite() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL)
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "http://localhost:3000";
}
