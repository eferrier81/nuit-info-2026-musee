import * as THREE from "three";
import { halo, type Palette } from "@/lib/matiere3d";

// Le mobilier du musée : pupitres, bancs, piédestaux, vitrines, cordons et colonnes.

export const TEINTES = { pierre: "#aaa480", gris: "#333333", bordeaux: "#5a2b2a", bois: "#7d4a38", or: "#c99a4a" };

export type Objet3D = THREE.Object3D;

// Ajoute une forme à un groupe, à sa place.
export function poser(g: Objet3D, geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  g.add(o);
  return o;
}

export const boite = (l: number, h: number, p: number) => new THREE.BoxGeometry(l, h, p);
export const tube = (r: number, h: number, r2 = r, n = 20) => new THREE.CylinderGeometry(r2, r, h, n);
export const boule = (r: number, n = 24) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7));
export const tour = (points: [number, number][], n = 28) =>
  new THREE.LatheGeometry(
    points.map(([x, y]) => new THREE.Vector2(x, y)),
    n,
  );

const ligne = (courbe: THREE.Curve<THREE.Vector3>, r: number) => new THREE.TubeGeometry(courbe, 14, r, 6);

// Une ombre douce au sol, pour que les objets ne flottent pas.
export function ombre(g: Objet3D, l: number, p: number) {
  const o = poser(g, new THREE.PlaneGeometry(l, p), halo("#000", 0.75, true), 0, 0.012, 0);
  o.rotation.x = -Math.PI / 2;
  o.renderOrder = 2;
  o.name = "ombre";
}

export function banc(pal: Palette, longueur = 2.3) {
  const g = new THREE.Group();
  poser(g, boite(longueur, 0.09, 0.56), pal(TEINTES.pierre, { brillance: 0.25 }), 0, 0.46, 0);
  poser(g, boite(longueur * 0.96, 0.03, 0.52), pal(TEINTES.bordeaux), 0, 0.52, 0);
  for (const s of [-1, 1])
    poser(g, boite(0.1, 0.42, 0.54), pal(TEINTES.bois, { brillance: 0.3 }), s * (longueur / 2 - 0.07), 0.21, 0);
  ombre(g, longueur * 1.35, 1.1);
  return g;
}

// Un piédestal. L'objet exposé se pose à la hauteur `haut`.
export function piedestal(pal: Palette, haut = 1, large = 0.74, clair = false) {
  const g = new THREE.Group();
  const corps = pal(clair ? TEINTES.pierre : TEINTES.gris, { brillance: 0.2 });
  const bord = pal(clair ? TEINTES.gris : TEINTES.pierre, { brillance: 0.25 });
  poser(g, boite(large * 1.14, 0.1, large * 1.14), bord, 0, 0.05, 0);
  poser(g, boite(large, haut - 0.18, large), corps, 0, haut / 2, 0);
  poser(g, boite(large * 1.12, 0.08, large * 1.12), bord, 0, haut - 0.04, 0);
  poser(g, boite(0.3, 0.16, 0.02), pal("#e9e2cf"), 0, haut * 0.66, large / 2 + 0.012);
  ombre(g, large * 2, large * 2);
  return g;
}

export function vitrine(g: Objet3D, y: number, l: number, h: number) {
  const verre = poser(
    g,
    boite(l, h, l),
    new THREE.MeshBasicMaterial({
      color: "#cfe0e6",
      transparent: true,
      opacity: 0.055,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    0,
    y + h / 2,
    0,
  );
  verre.renderOrder = 3;
  const aretes = new THREE.LineSegments(
    new THREE.EdgesGeometry(verre.geometry),
    new THREE.LineBasicMaterial({ color: "#d8e4e8", transparent: true, opacity: 0.28 }),
  );
  aretes.position.copy(verre.position);
  g.add(aretes);
}

// Un socle rond et bas, pour la grande pièce du milieu.
export function estrade(pal: Palette, rayon: number, haut = 0.34) {
  const g = new THREE.Group();
  poser(g, tube(rayon * 1.08, haut * 0.4, rayon * 1.08, 56), pal(TEINTES.gris, { brillance: 0.25 }), 0, haut * 0.2, 0);
  poser(g, tube(rayon, haut * 0.6, rayon * 0.98, 56), pal(TEINTES.pierre, { brillance: 0.25 }), 0, haut * 0.7, 0);
  ombre(g, rayon * 3.1, rayon * 3.1);
  return g;
}

// Les poteaux dorés et le cordon bordeaux autour d'une pièce.
export function cordons(pal: Palette, rayon: number, nb = 8) {
  const g = new THREE.Group();
  const place = (i: number) => {
    const a = (i / nb) * Math.PI * 2 + 0.2;
    return new THREE.Vector3(Math.cos(a) * rayon, 0.85, Math.sin(a) * rayon);
  };
  const poteau = tour(
    [
      [0, 0],
      [0.15, 0],
      [0.15, 0.03],
      [0.03, 0.06],
      [0.022, 0.1],
      [0.022, 0.86],
      [0.04, 0.88],
      [0.045, 0.92],
      [0, 0.96],
    ],
    14,
  );
  const poteaux = new THREE.InstancedMesh(poteau, pal(TEINTES.or, { brillance: 1.2 }), nb);
  const m = new THREE.Matrix4();
  const corde = pal("#7a2327", { brillance: 0.3 });
  for (let i = 0; i < nb; i++) {
    const p = place(i);
    const q = place(i + 1);
    poteaux.setMatrixAt(i, m.makeTranslation(p.x, 0, p.z));
    const creux = p.clone().add(q).multiplyScalar(0.5).setY(0.52);
    poser(g, ligne(new THREE.QuadraticBezierCurve3(p, creux, q), 0.022), corde);
  }
  g.add(poteaux);
  return g;
}

export function colonne(pal: Palette, haut: number, r = 0.34) {
  const g = new THREE.Group();
  const m = pal(TEINTES.pierre, { brillance: 0.18 });
  poser(g, boite(r * 2.9, 0.2, r * 2.9), m, 0, 0.1, 0);
  poser(
    g,
    tour(
      [
        [r * 1.35, 0.2],
        [r * 1.35, 0.32],
        [r * 1.1, 0.4],
        [r, 0.5],
        [r * 0.98, haut * 0.4],
        [r * 0.84, haut - 0.62],
        [r * 0.95, haut - 0.56],
        [r * 0.86, haut - 0.5],
        [r * 1.3, haut - 0.24],
      ],
      32,
    ),
    m,
  );
  poser(g, boite(r * 2.9, 0.24, r * 2.9), m, 0, haut - 0.12, 0);
  ombre(g, r * 5, r * 5);
  return g;
}

function couper(x: CanvasRenderingContext2D, texte: string, large: number) {
  const lignes: string[] = [];
  let l = "";
  for (const mot of texte.split(" ")) {
    const essai = l ? `${l} ${mot}` : mot;
    if (x.measureText(essai).width > large && l) {
      lignes.push(l);
      l = mot;
    } else l = essai;
  }
  return [...lignes, l];
}

// Le texte imprimé sur la tablette d'un pupitre.
function plaque(titre: string, texte: string, police: string) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 704;
  const x = c.getContext("2d")!;
  x.fillStyle = "#f1ead8";
  x.fillRect(0, 0, 1024, 704);
  x.fillStyle = "#2a1516";
  let taille = 84;
  x.font = `600 ${taille}px ${police}`;
  while (taille > 40 && couper(x, titre, 900).length > 2) {
    taille -= 4;
    x.font = `600 ${taille}px ${police}`;
  }
  let y = 60 + taille * 0.8;
  for (const l of couper(x, titre, 900)) {
    x.fillText(l, 62, y);
    y += taille * 1.05;
  }
  let corps = 48;
  let lignes: string[] = [];
  do {
    corps -= 2;
    x.font = `400 ${corps}px ${police}`;
    lignes = couper(x, texte, 900);
  } while (corps > 22 && y + lignes.length * corps * 1.36 > 690);
  y += 14;
  for (const l of lignes) {
    x.fillText(l, 62, y);
    y += corps * 1.36;
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function pupitre(pal: Palette, titre: string, texte: string, police: string) {
  const g = new THREE.Group();
  poser(g, boite(0.62, 0.06, 0.46), pal(TEINTES.gris, { brillance: 0.2 }), 0, 0.03, 0);
  const pied = poser(g, boite(0.34, 1.02, 0.16), pal(TEINTES.bordeaux, { brillance: 0.25 }), 0, 0.55, 0);
  pied.rotation.x = -0.06;
  const tablette = new THREE.Group();
  tablette.position.set(0, 1.13, 0.06);
  tablette.rotation.x = 0.62;
  poser(tablette, boite(1.12, 0.06, 0.8), pal(TEINTES.pierre, { brillance: 0.25 }));
  const papier = poser(
    tablette,
    new THREE.PlaneGeometry(1.02, 0.7),
    pal("#ffffff", { texture: plaque(titre, texte, police), lueur: 0.12 }),
    0,
    0.034,
    0,
  );
  papier.rotation.x = -Math.PI / 2;
  g.add(tablette);
  ombre(g, 1.5, 1.2);
  return g;
}

// Le nom d'une salle, écrit au-dessus de sa porte.
export function texteMural(texte: string, police: string) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 256;
  const x = c.getContext("2d")!;
  x.fillStyle = "#fff";
  x.textAlign = "center";
  x.textBaseline = "middle";
  let taille = 230;
  do {
    taille -= 6;
    x.font = `500 ${taille}px ${police}`;
  } while (x.measureText(texte).width > 980);
  x.fillText(texte, 512, 136);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
}
