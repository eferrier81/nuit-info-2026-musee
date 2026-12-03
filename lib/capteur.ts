// Le MémoSocle : les fausses mesures d'un socle placé sous une œuvre.
// Aucune dépendance à React : ce fichier peut aussi servir à une API ou à des tests.

export const SEUIL = 60; // Sous ce seuil, le souvenir s'efface : alerte.
export const VIGILANCE = 75; // Entre les deux : on surveille.
export const DUREE = 60; // La courbe montre les 60 dernières secondes.

export type Mesure = { temperature: number; humidite: number; lumiere: number };
export type Point = { t: number; mesure: Mesure; stabilite: number };
export type Etat = "stable" | "fragile" | "efface";

// Les conditions idéales, proches des règles de conservation des musées
// pour les objets fragiles : 20 °C, 50 % d'humidité, 50 lux.
export const CAPTEURS = [
  { cle: "temperature", nom: "Température", unite: "°C", cible: "idéal 20 °C", decimales: 1 },
  { cle: "humidite", nom: "Humidité", unite: "%", cible: "idéal 50 %", decimales: 0 },
  { cle: "lumiere", nom: "Lumière", unite: "lux", cible: "50 lux au plus", decimales: 0 },
] as const;

// `decalage` donne à chaque socle son propre rythme, pour que deux œuvres ne
// mesurent pas exactement la même chose.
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

export function etat(valeur: number): Etat {
  if (valeur < SEUIL) return "efface";
  if (valeur < VIGILANCE) return "fragile";
  return "stable";
}

// Un dépassement : la salle chauffe (projecteur en panne, soleil, foule).
// L'air chaud est plus sec, donc l'humidité baisse en même temps.
export function avecExces(m: Mesure, exces: number): Mesure {
  return { ...m, temperature: m.temperature + exces, humidite: m.humidite - exces * 0.6 };
}

// Un vrai capteur ne saute pas d'un coup : la valeur rejoint sa cible peu à peu.
export function approcher(actuel: number, cible: number, vitesse = 0.5): number {
  const suivant = actuel + (cible - actuel) * vitesse;
  return Math.abs(cible - suivant) < 0.05 ? cible : suivant;
}

export function point(t: number, decalage: number, exces: number): Point {
  const m = avecExces(mesurer(t, decalage), exces);
  return { t, mesure: m, stabilite: stabilite(m) };
}

// Un nombre stable tiré de l'id d'une œuvre, pour son décalage.
export function decalageDe(id: string): number {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 997;
  return h;
}
