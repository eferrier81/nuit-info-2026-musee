// Mesure une version de la page de test et vérifie qu'elle donne le même résultat.
// Utilisation : node mesurer.mjs gaspilleur.mjs   puis   node mesurer.mjs corrige.mjs

import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { ouvrirPage as reference } from "./gaspilleur.mjs";

const NB_OEUVRES = 300;
const NB_VISITES = 20000;
const LATENCE_MS = 5;

const oeuvres = Array.from({ length: NB_OEUVRES }, (_, i) => ({ id: `o${i}`, nom: `Œuvre ${i}` }));
const visites = Array.from({ length: NB_VISITES }, (_, i) => ({
  jour: `j${i % 30}`,
  oeuvre: `o${(i * 7919) % NB_OEUVRES}`,
}));
const noteDe = (id) => ({ id, note: (Number(id.slice(1)) % 5) + 1 });

function fausseApi() {
  const compte = { appels: 0, tics: 0 };
  const attendre = () => new Promise((r) => setTimeout(r, LATENCE_MS));
  const reponse = (corps) => ({ json: async () => corps });
  return {
    compte,
    tic: () => compte.tics++,
    async fetch(url) {
      compte.appels++;
      await attendre();
      const u = new URL(url, "http://musee");
      const un = u.pathname.match(/^\/api\/notes\/(.+)$/);
      if (un) return reponse(noteDe(un[1]));
      if (u.pathname === "/api/notes" && u.searchParams.has("ids")) {
        return reponse(u.searchParams.get("ids").split(",").map(noteDe));
      }
      throw new Error(`Route inconnue : ${url}`);
    },
  };
}

const empreinte = (lignes) => createHash("sha256").update(lignes.join("\n")).digest("hex").slice(0, 12);

async function mesurer(ouvrirPage) {
  const api = fausseApi();
  const t0 = performance.now();
  const page = await ouvrirPage(api, oeuvres, visites);
  const ms = performance.now() - t0;
  page.fermer();
  const ticsAvant = api.compte.tics;
  await new Promise((r) => setTimeout(r, 300));
  return { ms, appels: api.compte.appels, ticsApresFermeture: api.compte.tics - ticsAvant, lignes: page.lignes };
}

// Temps du calcul seul (sans réseau) : médiane sur 101 tours après 10 tours de chauffe, avec une API instantanée.
async function tempsCalcul(ouvrirPage, tours = 101, chauffe = 10) {
  const durees = [];
  for (let i = 0; i < chauffe + tours; i++) {
    const api = {
      tic() {},
      async fetch(url) {
        const u = new URL(url, "http://musee");
        const un = u.pathname.match(/^\/api\/notes\/(.+)$/);
        const corps = un ? noteDe(un[1]) : u.searchParams.get("ids").split(",").map(noteDe);
        return { json: async () => corps };
      },
    };
    const t0 = performance.now();
    const page = await ouvrirPage(api, oeuvres, visites);
    if (i >= chauffe) durees.push(performance.now() - t0);
    page.fermer();
  }
  durees.sort((a, b) => a - b);
  return durees[Math.floor(durees.length / 2)];
}

const fichier = process.argv[2] ?? "gaspilleur.mjs";
const { ouvrirPage } = await import(pathToFileURL(resolve(import.meta.dirname, fichier)).href);

const attendu = empreinte((await reference(fausseApi(), oeuvres, visites)).lignes);
const r = await mesurer(ouvrirPage);
const calcul = await tempsCalcul(ouvrirPage);
const obtenu = empreinte(r.lignes);

console.log(`Fichier                      : ${fichier}`);
console.log(`Appels réseau                : ${r.appels}`);
console.log(`Temps total (réseau simulé)  : ${r.ms.toFixed(0)} ms`);
console.log(`Temps de calcul (méd./101)   : ${calcul.toFixed(2)} ms`);
console.log(`Tics d'horloge après fermer  : ${r.ticsApresFermeture} (en 300 ms)`);
console.log(`Même résultat                : ${obtenu === attendu ? "oui" : "NON"} (${obtenu})`);

// Les horloges jamais arrêtées empêcheraient Node de s'arrêter.
process.exit(obtenu === attendu ? 0 : 1);
