// Recherche d'œuvres par mots, pour le serveur MCP.
import { oeuvres, type Oeuvre } from "@/lib/oeuvres";
import { SALLES, normaliser } from "@/lib/visite";

const MOTS_VIDES = new Set("le la les un une des du de au aux en et ou sur dans pour avec par que qui ce cette ces mon ma mes son sa ses oeuvre oeuvres".split(" "));

function mots(texte: string) {
  return normaliser(texte.replace(/œ/gi, "oe"))
    .split(/[^a-z0-9]+/)
    .filter((m) => m.length > 1 && !MOTS_VIDES.has(m));
}

/** « vélo » trouve « vélos », « maladie » trouve « malade », mais « lune » ne trouve pas « lunettes ». */
function memeMot(a: string, b: string) {
  if (a === b) return true;
  const [court, long] = a.length <= b.length ? [a, b] : [b, a];
  if (long.startsWith(court) && /^(?:s|x|e|es)$/.test(long.slice(court.length))) return true;
  let commun = 0;
  while (commun < court.length && court[commun] === long[commun]) commun++;
  return commun >= 5 && court.length - commun <= 2 && long.length - commun <= 4;
}

/** Les œuvres qui contiennent au moins un des mots, les plus proches d'abord. */
export function chercher(recherche: string | undefined, parmi: Oeuvre[] = oeuvres): Oeuvre[] {
  if (!recherche) return parmi;
  const cherches = mots(recherche);
  return parmi
    .map((o) => {
      const forts = mots([o.nom, SALLES[o.salle], ...o.motsCles].join(" "));
      const faibles = mots(`${o.resume} ${o.description}`);
      const points = cherches.reduce(
        (t, m) => t + (forts.some((f) => memeMot(m, f)) ? 3 : faibles.some((f) => memeMot(m, f)) ? 1 : 0),
        0,
      );
      return { o, points };
    })
    .filter(({ points }) => points > 0)
    .sort((a, b) => b.points - a.points)
    .map(({ o }) => o);
}
