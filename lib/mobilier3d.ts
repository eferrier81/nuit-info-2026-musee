import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { MOTIF, type Palette } from "@/lib/matiere3d";

// Le mobilier du musée : pupitres, bancs, piédestaux, vitrines, cordons et colonnes.

export const TEINTES = { pierre: "#cfc3ab", gris: "#333333", bordeaux: "#5a2b2a", bois: "#7a4a30", or: "#d9a84e" };

// Le grain de chaque teinte : le bois a des veines, la pierre du marbre, le bordeaux du velours.
export const GRAINS: Record<string, number> = {
  [TEINTES.bois]: MOTIF.bois,
  [TEINTES.pierre]: MOTIF.marbre,
  [TEINTES.bordeaux]: MOTIF.tissu,
};

export type Objet3D = THREE.Object3D;

// Ajoute une forme à un groupe, à sa place.
export function poser(g: Objet3D, geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  g.add(o);
  return o;
}

export const paroi = (l: number, h: number, p: number) => new THREE.BoxGeometry(l, h, p);

// Une boîte aux bords arrondis : dans la vraie vie, aucune arête n'est parfaite.
export function boite(l: number, h: number, p: number) {
  const r = Math.min(0.022, Math.min(l, h, p) * 0.28);
  return r < 0.003 ? paroi(l, h, p) : new RoundedBoxGeometry(l, h, p, 2, r);
}
export const tube = (r: number, h: number, r2 = r, n = 32) => new THREE.CylinderGeometry(r2, r, h, n);
export const boule = (r: number, n = 32) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7));
export const tour = (points: [number, number][], n = 40) =>
  new THREE.LatheGeometry(
    points.map(([x, y]) => new THREE.Vector2(x, y)),
    n,
  );

const ligne = (courbe: THREE.Curve<THREE.Vector3>, r: number) => new THREE.TubeGeometry(courbe, 20, r, 10);

type Profil = [number, number][];

function quads(points: number[]) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((points.length / 3) * 2), 2));
  geo.computeVertexNormals();
  return geo;
}

/** Un cadre à coins coupés. Le profil va du bord intérieur vers l'extérieur : [écart, épaisseur]. */
export function cadre(l: number, h: number, profil: Profil) {
  const points: number[] = [];
  const coins = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  const en = (i: number, [e, z]: [number, number]) => {
    const [x, y] = coins[i % 4];
    return [x * (l / 2 + e), y * (h / 2 + e), z];
  };
  for (let j = 0; j < profil.length - 1; j++)
    for (let i = 0; i < 4; i++) {
      const [a, b, c, d] = [en(i, profil[j]), en(i + 1, profil[j]), en(i + 1, profil[j + 1]), en(i, profil[j + 1])];
      points.push(...a, ...d, ...c, ...a, ...c, ...b);
    }
  return quads(points);
}

/** Une moulure droite, le long de z. Le profil donne [x, y]. */
export function moulure(profil: Profil, long: number) {
  const points: number[] = [];
  for (let j = 0; j < profil.length - 1; j++) {
    const [a, b] = [profil[j], profil[j + 1]];
    const z = long / 2;
    points.push(a[0], a[1], z, a[0], a[1], -z, b[0], b[1], -z, a[0], a[1], z, b[0], b[1], -z, b[0], b[1], z);
  }
  return quads(points);
}

export const CORNICHE: Profil = [
  [0, -0.34],
  [0.04, -0.34],
  [0.04, -0.28],
  [0.07, -0.25],
  [0.09, -0.18],
  [0.15, -0.11],
  [0.22, -0.08],
  [0.22, -0.02],
  [0.27, -0.02],
  [0.28, 0.06],
  [0, 0.06],
];

export const PLINTHE: Profil = [
  [0, 0.3],
  [0.02, 0.3],
  [0.035, 0.27],
  [0.035, 0.24],
  [0.05, 0.22],
  [0.05, 0],
];

const DORE: Profil = [
  [0, 0.02],
  [0.012, 0.05],
  [0.03, 0.055],
  [0.036, 0.04],
  [0.05, 0.045],
  [0.1, 0.1],
  [0.13, 0.112],
  [0.155, 0.1],
  [0.16, 0.08],
  [0.19, 0.075],
  [0.21, 0.05],
  [0.21, -0.02],
];

/** Le cadre doré d'un tableau, avec sa marie-louise claire autour de l'image. */
export function encadrer(g: Objet3D, pal: Palette, l: number, h: number) {
  const bord = 0.11;
  const passe = poser(g, new THREE.PlaneGeometry(l + bord * 2, h + bord * 2), pal("#e8e0cf"), 0, 0, 0.012);
  passe.name = "toile";
  poser(g, cadre(l, h, [[0, 0.012], [0.012, 0.024]]), pal("#f6f1e6"));
  poser(g, cadre(l + bord * 2, h + bord * 2, DORE), pal(TEINTES.or, { brillance: 1 }));
}

export function banc(pal: Palette, longueur = 2.3) {
  const g = new THREE.Group();
  const bois = pal(TEINTES.bois, { brillance: 0.6 });
  poser(g, boite(longueur, 0.07, 0.56), bois, 0, 0.38, 0);
  const n = 3;
  const l = (longueur * 0.97) / n;
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * l;
    poser(g, new RoundedBoxGeometry(l - 0.012, 0.11, 0.53, 4, 0.045), pal(TEINTES.bordeaux), x, 0.465, 0);
    poser(g, boule(0.014, 10), pal(TEINTES.or, { brillance: 1 }), x, 0.52, 0);
  }
  for (const s of [-1, 1])
    for (const t of [-1, 1]) poser(g, tube(0.024, 0.36, 0.036, 16), bois, s * (longueur / 2 - 0.14), 0.18, t * 0.21);
  return g;
}

// Un piédestal. L'objet exposé se pose à la hauteur `haut`.
export function piedestal(pal: Palette, haut = 1, large = 0.74, clair = false) {
  const g = new THREE.Group();
  const corps = pal(clair ? TEINTES.pierre : TEINTES.gris, { brillance: 0.35 });
  const bord = pal(clair ? TEINTES.gris : TEINTES.pierre, { brillance: 0.25 });
  poser(g, boite(large * 1.14, 0.1, large * 1.14), bord, 0, 0.05, 0);
  poser(g, boite(large, haut - 0.18, large), corps, 0, haut / 2, 0);
  poser(g, boite(large * 1.12, 0.08, large * 1.12), bord, 0, haut - 0.04, 0);
  poser(g, boite(0.3, 0.16, 0.02), pal("#e9e2cf"), 0, haut * 0.66, large / 2 + 0.012);
  return g;
}

export function vitrine(g: Objet3D, pal: Palette, y: number, l: number, h: number) {
  const verre = poser(g, paroi(l, h, l), pal("#cfe0e6", { verre: true, opacite: 0.02, double: true }), 0, y + h / 2, 0);
  verre.renderOrder = 3;
  const laiton = pal(TEINTES.or, { brillance: 1 });
  for (const a of [-1, 1])
    for (const b of [-1, 1]) poser(g, paroi(0.012, h, 0.012), laiton, (a * l) / 2, y + h / 2, (b * l) / 2);
  for (const z of [y + 0.006, y + h])
    for (const a of [-1, 1]) {
      poser(g, paroi(l, 0.012, 0.012), laiton, 0, z, (a * l) / 2);
      poser(g, paroi(0.012, 0.012, l), laiton, (a * l) / 2, z, 0);
    }
}

// Un socle rond et bas, pour la grande pièce du milieu.
export function estrade(pal: Palette, rayon: number, haut = 0.34) {
  const g = new THREE.Group();
  const R = rayon * 1.08;
  const b = haut * 0.4;
  poser(
    g,
    tour([[R, 0], [R, b - 0.02], [R - 0.02, b], [rayon, b], [rayon, b + 0.02], [rayon - 0.02, b + 0.04], [rayon - 0.02, haut - 0.05], [rayon, haut - 0.035], [rayon, haut - 0.012], [rayon - 0.012, haut], [0, haut]], 72),
    pal(TEINTES.pierre, { brillance: 0.7 }),
  );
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
  const m = pal(TEINTES.pierre, { brillance: 0.35 });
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
      48,
    ),
    m,
  );
  poser(g, boite(r * 2.9, 0.24, r * 2.9), m, 0, haut - 0.12, 0);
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
  poser(g, boite(0.62, 0.06, 0.46), pal(TEINTES.bois, { brillance: 0.5 }), 0, 0.03, 0);
  const pied = poser(g, boite(0.34, 1.02, 0.16), pal(TEINTES.bois, { brillance: 0.5 }), 0, 0.55, 0);
  pied.rotation.x = -0.06;
  const tablette = new THREE.Group();
  tablette.position.set(0, 1.13, 0.06);
  tablette.rotation.x = 0.62;
  poser(tablette, boite(1.12, 0.06, 0.8), pal(TEINTES.bois, { brillance: 0.5 }));
  poser(tablette, paroi(1.05, 0.004, 0.73), pal(TEINTES.or, { brillance: 1 }), 0, 0.031, 0);
  const papier = poser(
    tablette,
    new THREE.PlaneGeometry(1.02, 0.7),
    pal("#ffffff", { texture: plaque(titre, texte, police), lueur: 0.06 }),
    0,
    0.034,
    0,
  );
  papier.rotation.x = -Math.PI / 2;
  g.add(tablette);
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
