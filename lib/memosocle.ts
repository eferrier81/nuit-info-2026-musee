"use client";
// Le réseau des MémoSocles : les 15 socles tournent ensemble dans le navigateur.
// La page d'un socle et la salle de contrôle lisent le même état : un incident
// déclenché d'un côté se voit de l'autre.
import { accomplir } from "@/lib/mission";
import { useSyncExternalStore } from "react";
import { avancer, CAUSES, nouveauSocle, type Cause, type Socle } from "@/lib/capteur";
import { parcours } from "@/lib/salles";

export type Evenement = {
  n: number;
  heure: number; // millisecondes, Date.now()
  socle: string;
  type: "incident" | "alerte" | "retour" | "normale";
  cause?: Cause;
};

export type Reseau = {
  socles: Record<string, Socle>;
  journal: Evenement[]; // le plus récent en premier
  son: boolean;
};

const MAX_JOURNAL = 40;
const RATTRAPAGE_MAX = 60; // au retour, on rejoue au plus une minute

let reseau: Reseau | null = null;
let compteur = 0;
let horloge: ReturnType<typeof setInterval> | null = null;
let arreteA: number | null = null;
const abonnes = new Set<() => void>();

const prevenir = () => abonnes.forEach((f) => f());

function creer(): Reseau {
  return {
    socles: Object.fromEntries(parcours.map((o) => [o.id, nouveauSocle(o.id)])),
    journal: [],
    son: false,
  };
}

function noter(journal: Evenement[], e: Omit<Evenement, "n">): Evenement[] {
  compteur += 1;
  return [{ ...e, n: compteur }, ...journal].slice(0, MAX_JOURNAL);
}

// Fait avancer tous les socles de `secondes` secondes, en notant les alertes.
function tic(secondes = 1) {
  if (!reseau) return;
  let { socles, journal } = reseau;
  let nouvelleAlerte = false;
  const maintenant = Date.now();
  for (let k = 0; k < secondes; k++) {
    const heure = maintenant - (secondes - 1 - k) * 1000;
    const suivants: Record<string, Socle> = {};
    for (const [id, s] of Object.entries(socles)) {
      const n = avancer(s);
      if (n.alerte && !s.alerte) {
        journal = noter(journal, { heure, socle: id, type: "alerte", cause: n.cause ?? undefined });
        nouvelleAlerte = true;
      } else if (!n.alerte && s.alerte) {
        journal = noter(journal, { heure, socle: id, type: "retour" });
      }
      suivants[id] = n;
    }
    socles = suivants;
  }
  reseau = { ...reseau, socles, journal };
  if (nouvelleAlerte && reseau.son && secondes === 1) bip();
  prevenir();
}

function demarrer() {
  if (horloge || (typeof document !== "undefined" && document.hidden)) return;
  if (!reseau) {
    reseau = creer();
    prevenir();
  } else if (arreteA !== null) {
    // Les socles ont continué de mesurer pendant notre absence : on rattrape.
    const manque = Math.min(RATTRAPAGE_MAX, Math.floor((Date.now() - arreteA) / 1000));
    if (manque > 0) tic(manque);
  }
  arreteA = null;
  horloge = setInterval(() => tic(1), 1000);
}

function arreter() {
  if (!horloge) return;
  clearInterval(horloge);
  horloge = null;
  arreteA = Date.now();
}

// Onglet caché : on ne calcule plus rien (batterie, processeur), on rattrapera.
function surVisibilite() {
  if (document.hidden) arreter();
  else if (abonnes.size > 0) demarrer();
}

function abonner(f: () => void) {
  abonnes.add(f);
  if (abonnes.size === 1) {
    document.addEventListener("visibilitychange", surVisibilite);
    demarrer();
  }
  return () => {
    abonnes.delete(f);
    if (abonnes.size === 0) {
      document.removeEventListener("visibilitychange", surVisibilite);
      arreter();
    }
  };
}

export function useReseau(): Reseau | null {
  return useSyncExternalStore(
    abonner,
    () => reseau,
    () => null,
  );
}

// ---------- Actions ----------

function modifierSocle(id: string, cause: Cause | null) {
  if (!reseau?.socles[id]) return;
  const s = reseau.socles[id];
  if (s.cause === cause) return;
  if (s.cause && !cause) accomplir("socle"); // une panne réparée : la mission commune avance
  reseau = {
    ...reseau,
    socles: { ...reseau.socles, [id]: { ...s, cause } },
    journal: noter(reseau.journal, {
      heure: Date.now(),
      socle: id,
      type: cause ? "incident" : "normale",
      cause: cause ?? undefined,
    }),
  };
  prevenir();
}

export const declencher = (id: string, cause: Cause) => modifierSocle(id, cause);
export const normaliser = (id: string) => modifierSocle(id, null);

export function incidentAuHasard(): string | null {
  if (!reseau) return null;
  const calmes = Object.values(reseau.socles).filter((s) => !s.cause);
  if (calmes.length === 0) return null;
  const s = calmes[Math.floor(Math.random() * calmes.length)];
  const causes = Object.keys(CAUSES) as Cause[];
  declencher(s.id, causes[Math.floor(Math.random() * causes.length)]);
  return s.id;
}

export function toutNormaliser() {
  if (!reseau) return;
  for (const s of Object.values(reseau.socles)) if (s.cause) normaliser(s.id);
}

// ---------- Son ----------
// Désactivé par défaut. Activé par un clic, ce qui autorise le navigateur à jouer.

let audio: AudioContext | null = null;

export function basculerSon() {
  if (!reseau) return;
  const son = !reseau.son;
  if (son) {
    try {
      audio ??= new AudioContext();
      void audio.resume();
    } catch {
      return; // Pas de son possible : on reste muet.
    }
  }
  reseau = { ...reseau, son };
  prevenir();
  if (son) bip();
}

function bip() {
  if (!audio) return;
  const debut = audio.currentTime;
  [880, 660].forEach((freq, i) => {
    const osc = audio!.createOscillator();
    const gain = audio!.createGain();
    osc.frequency.value = freq;
    osc.type = "sine";
    gain.gain.setValueAtTime(0.0001, debut + i * 0.22);
    gain.gain.exponentialRampToValueAtTime(0.2, debut + i * 0.22 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, debut + i * 0.22 + 0.2);
    osc.connect(gain).connect(audio!.destination);
    osc.start(debut + i * 0.22);
    osc.stop(debut + i * 0.22 + 0.21);
  });
}
