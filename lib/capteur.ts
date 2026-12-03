// Le MémoSocle : la physique simulée d'un socle placé sous une œuvre.
// Aucune dépendance à React ni au navigateur : fonctions pures, faciles à tester.

export const SEUIL = 60; // Sous ce seuil, le souvenir s'efface : alerte.
export const SEUIL_RETOUR = 65; // L'alerte ne s'arrête qu'au-dessus : pas de clignotement.
export const VIGILANCE = 75; // Entre SEUIL et VIGILANCE : on surveille.
export const DUREE = 60; // Mémoire du socle : les 60 dernières secondes.

export type Mesure = { temperature: number; humidite: number; lumiere: number };
export type Grandeur = keyof Mesure;
export type Point = { t: number; mesure: Mesure; stabilite: number };
export type Etat = "stable" | "fragile" | "efface";
export type Cause = "chaleur" | "fuite" | "projecteur";

// Les conditions idéales, proches des règles de conservation des musées
// pour les objets fragiles : 20 °C, 50 % d'humidité, 50 lux.
export const CAPTEURS = [
  { cle: "temperature", nom: "Température", unite: "°C", cible: "idéal 20 °C", decimales: 1 },
  { cle: "humidite", nom: "Humidité", unite: "%", cible: "idéal 50 %", decimales: 0 },
  { cle: "lumiere", nom: "Lumière", unite: "lux", cible: "50 lux au plus", decimales: 0 },
] as const;

// Trois pannes possibles dans une salle de musée, et leur effet une fois installées.
export const CAUSES: Record<Cause, { nom: string; explication: string; effet: Mesure }> = {
  chaleur: {
    nom: "Chaleur",
    explication: "La climatisation tombe en panne : la salle prend 12 °C et l'air sèche.",
    effet: { temperature: 12, humidite: -7, lumiere: 0 },
  },
  fuite: {
    nom: "Fuite d'eau",
    explication: "Une canalisation fuit derrière le mur : l'humidité grimpe vers 90 %.",
    effet: { temperature: -1, humidite: 40, lumiere: 0 },
  },
  projecteur: {
    nom: "Projecteur",
    explication: "Un projecteur est braqué sur l'œuvre : 200 lux et un peu de chaleur.",
    effet: { temperature: 2, humidite: -2, lumiere: 150 },
  },
};

// Inertie : part de l'écart rattrapée chaque seconde. L'air chauffe lentement,
// l'humidité un peu plus vite, la lumière presque tout de suite.
const INERTIE: Mesure = { temperature: 0.25, humidite: 0.3, lumiere: 0.6 };
const ZERO: Mesure = { temperature: 0, humidite: 0, lumiere: 0 };

// La salle au calme : un lent cycle et un petit bruit de capteur.
// `decalage` donne à chaque socle son propre rythme.
export function mesurer(t: number, decalage = 0): Mesure {
  const cycle = Math.sin((t + decalage) / 60);
  const bruit = () => (Math.random() - 0.5) * 0.4;
  return {
    temperature: 20 + cycle * 1.5 + bruit(),
    humidite: 50 + cycle * 4 + bruit(),
    lumiere: 50 + Math.sin((t + decalage) / 25) * 10 + bruit(),
  };
}

export function stabilite(m: Mesure): number {
  const perte =
    Math.abs(m.temperature - 20) * 4 +
    Math.abs(m.humidite - 50) * 1 +
    Math.max(0, m.lumiere - 50) * 0.5;
  return Math.round(Math.max(0, 100 - perte));
}

// Un nombre stable tiré de l'id d'une œuvre.
export function decalageDe(id: string): number {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 997;
  return h;
}

// ---------- Un socle et son évolution seconde par seconde ----------

export type Socle = {
  id: string;
  decalage: number;
  t: number;
  cause: Cause | null; // la panne en cours, ou null
  ecart: Mesure; // ce que la panne ajoute aux mesures en ce moment
  historique: Point[];
  alerte: boolean; // vitrine fermée
};

export function nouveauSocle(id: string): Socle {
  const decalage = decalageDe(id);
  // Le socle mesurait déjà avant notre arrivée : on remplit la minute passée.
  const historique = Array.from({ length: DUREE }, (_, i) => {
    const m = mesurer(i, decalage);
    return { t: i, mesure: m, stabilite: stabilite(m) };
  });
  return { id, decalage, t: DUREE - 1, cause: null, ecart: ZERO, historique, alerte: false };
}

function rapprocher(actuel: Mesure, cible: Mesure): Mesure {
  const r = {} as Mesure;
  for (const k of Object.keys(actuel) as Grandeur[]) {
    const v = actuel[k] + (cible[k] - actuel[k]) * INERTIE[k];
    r[k] = Math.abs(cible[k] - v) < 0.05 ? cible[k] : v;
  }
  return r;
}

export function avancer(s: Socle): Socle {
  const t = s.t + 1;
  const ecart = rapprocher(s.ecart, s.cause ? CAUSES[s.cause].effet : ZERO);
  const base = mesurer(t, s.decalage);
  const mesure: Mesure = {
    temperature: base.temperature + ecart.temperature,
    humidite: Math.min(100, Math.max(0, base.humidite + ecart.humidite)),
    lumiere: Math.max(0, base.lumiere + ecart.lumiere),
  };
  const valeur = stabilite(mesure);
  // Hystérésis : on ferme sous 60 %, on ne rouvre qu'au-dessus de 65 %.
  const alerte = s.alerte ? valeur < SEUIL_RETOUR : valeur < SEUIL;
  const historique = [...s.historique.slice(-(DUREE - 1)), { t, mesure, stabilite: valeur }];
  return { ...s, t, ecart, historique, alerte };
}

export const dernier = (s: Socle) => s.historique[s.historique.length - 1];

export function etatDe(s: Socle): Etat {
  if (s.alerte) return "efface";
  return dernier(s).stabilite < VIGILANCE ? "fragile" : "stable";
}

// ---------- Prédiction ----------
// Comme le ferait un vrai boîtier : une droite passée par les 6 dernières
// mesures. Si elle croise le seuil bientôt, on prévient avant l'alerte.

export type Prevision = { sens: "baisse" | "remonte"; dans: number };

export function prevoir(s: Socle): Prevision | null {
  const pts = s.historique.slice(-6);
  if (pts.length < 6) return null;
  const n = pts.length;
  const mx = (n - 1) / 2;
  const my = pts.reduce((a, p) => a + p.stabilite, 0) / n;
  let num = 0;
  let den = 0;
  pts.forEach((p, i) => {
    num += (i - mx) * (p.stabilite - my);
    den += (i - mx) ** 2;
  });
  const pente = num / den; // points de stabilité par seconde
  const actuel = pts[n - 1].stabilite;

  if (!s.alerte && pente < -1) {
    const dans = Math.ceil((actuel - SEUIL) / -pente);
    return dans >= 1 && dans <= 30 ? { sens: "baisse", dans } : null;
  }
  if (s.alerte && pente > 1) {
    const dans = Math.ceil((SEUIL_RETOUR - actuel) / pente);
    return dans >= 1 && dans <= 30 ? { sens: "remonte", dans } : null;
  }
  return null;
}
