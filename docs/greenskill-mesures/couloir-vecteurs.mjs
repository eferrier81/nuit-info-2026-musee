// Mesure du calcul de caméra fait à chaque image dans lib/couloir3d.ts (fonction image).
// Compare l'ancienne version (nouveaux vecteurs à chaque image) et la nouvelle (vecteurs réutilisés).
// Utilisation : node docs/greenskill-mesures/couloir-vecteurs.mjs

import * as THREE from "three";

const N = 15;
const PAS = 9;
const IMAGES = 600_000; // environ 2 h 45 de visite à 60 images par seconde
const pieces = Array.from({ length: N }, (_, i) => ({ s: i % 2 ? 1 : -1, z: -i * PAS - 3 }));
const petit = { matches: false };

let crees = 0;
const V = (x, y, z) => {
  crees++;
  return new THREE.Vector3(x, y, z);
};

function avant() {
  function pose(i) {
    if (i <= 0) return { p: V(0, 1.75, 5.5), d: V(petit.matches ? 0 : -0.48, 0.06, -1).normalize() };
    if (i > N) return { p: V(0.4, 1.75, -N * PAS - 1), d: V(petit.matches ? 0 : 0.36, 0.06, 1).normalize() };
    const { s, z } = pieces[i - 1];
    const etroit = petit.matches;
    const p = V(s * (etroit ? -1.9 : -1.2), 1.75, z);
    return { p, d: V(s * 4, etroit ? 0.82 : 2.22, z - (etroit ? 0 : 1.5)).sub(p).normalize() };
  }
  const regard = V(0, 0, -1);
  const camera = V(0, 0, 0);
  return (t, sx) => {
    const i = Math.min(N, Math.floor(t));
    const u = t - i;
    const e = u * u * u * (u * (6 * u - 15) + 10);
    const A = pose(i);
    const B = pose(i + 1);
    const marche = Math.sin(Math.PI * e);
    camera.lerpVectors(A.p, B.p, e);
    regard.copy(A.d).lerp(B.d, e).add(V(0, 0, (i === N ? 0.6 : -1.5) * marche)).normalize();
    regard.addScaledVector(V(-regard.z, 0, regard.x), sx * 0.12);
    return camera.x + camera.y + camera.z + regard.x + regard.y + regard.z;
  };
}

function apres() {
  const poseA = { p: V(0, 0, 0), d: V(0, 0, 0) };
  const poseB = { p: V(0, 0, 0), d: V(0, 0, 0) };
  function pose(i, sortie) {
    const { p, d } = sortie;
    if (i <= 0) {
      p.set(0, 1.75, 5.5);
      d.set(petit.matches ? 0 : -0.48, 0.06, -1).normalize();
    } else if (i > N) {
      p.set(0.4, 1.75, -N * PAS - 1);
      d.set(petit.matches ? 0 : 0.36, 0.06, 1).normalize();
    } else {
      const { s, z } = pieces[i - 1];
      const etroit = petit.matches;
      p.set(s * (etroit ? -1.9 : -1.2), 1.75, z);
      d.set(s * 4, etroit ? 0.82 : 2.22, z - (etroit ? 0 : 1.5)).sub(p).normalize();
    }
    return sortie;
  }
  const regard = V(0, 0, -1);
  const avance = V(0, 0, 0);
  const cote = V(0, 0, 0);
  const camera = V(0, 0, 0);
  return (t, sx) => {
    const i = Math.min(N, Math.floor(t));
    const u = t - i;
    const e = u * u * u * (u * (6 * u - 15) + 10);
    const A = pose(i, poseA);
    const B = pose(i + 1, poseB);
    const marche = Math.sin(Math.PI * e);
    camera.lerpVectors(A.p, B.p, e);
    regard.copy(A.d).lerp(B.d, e).add(avance.set(0, 0, (i === N ? 0.6 : -1.5) * marche)).normalize();
    regard.addScaledVector(cote.set(-regard.z, 0, regard.x), sx * 0.12);
    return camera.x + camera.y + camera.z + regard.x + regard.y + regard.z;
  };
}

function mesurer(nom, fabrique) {
  crees = 0;
  const image = fabrique();
  const depart = crees;
  const t0 = performance.now();
  let somme = 0;
  for (let k = 0; k < IMAGES; k++) somme += image(((k / 2000) % (N + 1)) + 0.001, Math.sin(k / 300) * 0.3);
  const ms = performance.now() - t0;
  const parImage = (crees - depart) / IMAGES;
  console.log(
    `${nom.padEnd(6)} vecteurs créés par image : ${parImage.toFixed(0)}  (${(parImage * 60).toFixed(0)}/s à 60 i/s)` +
      `  temps : ${ms.toFixed(0)} ms pour ${IMAGES} images  somme de contrôle : ${somme.toFixed(6)}`,
  );
  return somme;
}

// On répète pour laisser le moteur JavaScript se chauffer, et on garde le dernier tour.
let a = 0;
let b = 0;
for (let tour = 0; tour < 3; tour++) {
  if (tour === 2) console.log("--- tour mesuré ---");
  const log = console.log;
  if (tour < 2) console.log = () => {};
  a = mesurer("avant", avant);
  b = mesurer("après", apres);
  console.log = log;
}
console.log(`Même résultat : ${a === b ? "oui" : "NON"}`);
