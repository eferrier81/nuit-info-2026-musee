import * as THREE from "three";
import type { Palette } from "@/lib/matiere3d";
import { boite, boule, poser, TEINTES, tour, tube, type Objet3D } from "@/lib/mobilier3d";

// Les objets des salles. Tout est dessiné ici, en formes simples : aucun modèle à télécharger.

const TOUR = Math.PI * 2;
const OR = TEINTES.or;

type P3 = [number, number, number];

// Une barre entre deux points.
function entre(g: Objet3D, a: P3, b: P3, r: number, m: THREE.Material) {
  const A = new THREE.Vector3(...a);
  const B = new THREE.Vector3(...b);
  const o = poser(g, tube(r, A.distanceTo(B), r, 10), m);
  o.position.copy(A).add(B).multiplyScalar(0.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize());
}

// La même forme, posée n fois en un seul dessin. `f` place chaque copie et donne sa couleur.
function semer(
  g: Objet3D,
  geo: THREE.BufferGeometry,
  m: THREE.Material,
  n: number,
  f: (o: Objet3D, i: number) => string | void,
) {
  const inst = new THREE.InstancedMesh(geo, m, n);
  const o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    o.position.set(0, 0, 0);
    o.rotation.set(0, 0, 0);
    o.scale.set(1, 1, 1);
    const couleur = f(o, i);
    o.updateMatrix();
    inst.setMatrixAt(i, o.matrix);
    if (couleur) inst.setColorAt(i, new THREE.Color(couleur));
  }
  inst.frustumCulled = false;
  g.add(inst);
}

// ---------- Santé ----------

export function adn(pal: Palette) {
  const g = new THREE.Group();
  const n = 25;
  semer(g, boule(0.1, 14), pal("#ffffff", { brillance: 0.9, lueur: 0.12 }), n * 2, (o, i) => {
    const k = Math.floor(i / 2);
    const a = k * 0.42 + (i % 2) * Math.PI;
    o.position.set(Math.cos(a) * 0.58, k * 0.105, Math.sin(a) * 0.58);
    return i % 2 ? "#f4efe2" : "#e2776a";
  });
  semer(g, tube(0.026, 1.16, 0.026, 8), pal("#d9b9a6", { brillance: 0.5 }), n, (o, k) => {
    o.position.y = k * 0.105;
    o.rotation.set(0, -k * 0.42, Math.PI / 2, "YXZ");
  });
  return g;
}

export function coeur(pal: Palette) {
  const f = new THREE.Shape();
  f.moveTo(0, -0.3);
  f.bezierCurveTo(-0.46, 0.02, -0.36, 0.36, -0.14, 0.34);
  f.bezierCurveTo(-0.04, 0.33, 0, 0.26, 0, 0.2);
  f.bezierCurveTo(0, 0.26, 0.04, 0.33, 0.14, 0.34);
  f.bezierCurveTo(0.36, 0.36, 0.46, 0.02, 0, -0.3);
  const geo = new THREE.ExtrudeGeometry(f, {
    depth: 0.1,
    bevelEnabled: true,
    bevelSize: 0.08,
    bevelThickness: 0.09,
    bevelSegments: 6,
    curveSegments: 18,
  });
  geo.center();
  const g = new THREE.Group();
  poser(g, geo, pal("#c23a3f", { brillance: 1, lueur: 0.18 }));
  return g;
}

export function flacon(pal: Palette) {
  const g = new THREE.Group();
  poser(g, tube(0.14, 0.2, 0.14), pal("#ffb9a3", { lueur: 0.5 }), 0, 0.12, 0);
  poser(g, tube(0.085, 0.09, 0.085), pal("#9aa4a8", { brillance: 1.2 }), 0, 0.53, 0);
  const profil: [number, number][] = [
    [0, 0],
    [0.15, 0],
    [0.16, 0.02],
    [0.16, 0.34],
    [0.07, 0.43],
    [0.07, 0.5],
  ];
  poser(g, tour(profil), pal("#dfeef2", { brillance: 1.4, opacite: 0.35, double: true })).renderOrder = 3;
  return g;
}

// ---------- Planète ----------

export function arbre(pal: Palette) {
  const g = new THREE.Group();
  const bois = pal("#5b4130");
  const tronc: [number, number][] = [
    [0.3, 0],
    [0.19, 0.18],
    [0.14, 0.7],
    [0.12, 1.5],
    [0.05, 2.2],
  ];
  poser(g, tour(tronc, 12), bois);
  entre(g, [0, 1.1, 0], [0.62, 1.95, 0.2], 0.06, bois);
  entre(g, [0, 1.25, 0], [-0.6, 2, -0.25], 0.06, bois);
  entre(g, [0, 1.4, 0], [0.05, 2.1, 0.6], 0.05, bois);
  const feuillage = [
    [0, 2.55, 0, 0.8],
    [0.72, 2.2, 0.22, 0.56],
    [-0.72, 2.25, -0.25, 0.58],
    [0.1, 2.2, 0.72, 0.52],
    [-0.15, 2.3, -0.72, 0.54],
    [0.5, 2.75, -0.35, 0.5],
    [-0.45, 2.8, 0.35, 0.52],
    [0.05, 3.1, 0.05, 0.48],
  ];
  semer(g, new THREE.IcosahedronGeometry(1, 2), pal("#ffffff"), feuillage.length, (o, i) => {
    const [x, y, z, r] = feuillage[i];
    o.position.set(x, y, z);
    o.scale.set(r, r * 0.86, r);
    o.rotation.y = i;
    return ["#3f7a45", "#4d8f4f", "#356b40"][i % 3];
  });
  return g;
}

// Les continents, très simplifiés : longitude, latitude.
const TERRES: [number, number][][] = [
  [[-168, 66], [-140, 70], [-95, 72], [-80, 64], [-60, 52], [-70, 44], [-81, 30], [-97, 26], [-90, 16], [-82, 9], [-105, 20], [-117, 32], [-125, 48], [-150, 60]],
  [[-80, 9], [-60, 10], [-35, -6], [-40, -22], [-58, -38], [-70, -54], [-75, -45], [-71, -18], [-81, -4]],
  [[-10, 36], [-9, 43], [0, 49], [8, 54], [5, 60], [22, 70], [60, 70], [100, 77], [140, 73], [178, 68], [160, 60], [142, 54], [135, 44], [122, 38], [121, 28], [108, 20], [105, 10], [98, 16], [88, 22], [78, 8], [70, 22], [58, 25], [48, 30], [36, 36], [26, 38], [14, 42], [2, 41]],
  [[-17, 15], [-8, 34], [10, 37], [32, 31], [43, 12], [51, 11], [40, -5], [38, -20], [26, -34], [18, -34], [12, -16], [9, 4], [-8, 5]],
  [[36, 30], [48, 30], [58, 24], [53, 16], [44, 13]],
  [[114, -22], [130, -12], [143, -11], [153, -26], [148, -38], [132, -32], [116, -34]],
  [[-50, 60], [-22, 70], [-20, 80], [-55, 81], [-68, 76]],
  [[95, 5], [105, -6], [120, -9], [117, 4], [109, 1]],
  [[44, -14], [50, -16], [46, -25]],
  [[130, 32], [141, 38], [143, 44], [138, 36]],
];

export function globe(pal: Palette) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const x = c.getContext("2d")!;
  x.fillStyle = "#24506a";
  x.fillRect(0, 0, 1024, 512);
  x.lineJoin = "round";
  x.lineWidth = 8;
  x.fillStyle = x.strokeStyle = "#6c9a5b";
  for (const contour of TERRES) {
    x.beginPath();
    for (const [lon, lat] of contour) x.lineTo(((lon + 180) / 360) * 1024, ((90 - lat) / 180) * 512);
    x.closePath();
    x.stroke();
    x.fill();
  }
  x.fillStyle = "#e9efe9";
  x.fillRect(0, 0, 1024, 18);
  x.fillRect(0, 478, 1024, 34);
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group();
  const incline = new THREE.Group();
  incline.rotation.z = -0.41;
  incline.position.y = 0.6;
  const terre = poser(incline, boule(0.42, 40), pal("#ffffff", { texture, brillance: 0.5, lueur: 0.1 }));
  terre.name = "globe";
  const arc = poser(incline, new THREE.TorusGeometry(0.49, 0.018, 10, 48, Math.PI), pal(OR, { brillance: 1.2 }));
  arc.rotation.z = Math.PI / 2;
  g.add(incline);
  poser(g, tube(0.2, 0.05, 0.16, 28), pal(OR, { brillance: 1 }), 0, 0.03, 0);
  poser(g, tube(0.03, 0.14), pal(OR, { brillance: 1 }), 0, 0.1, 0);
  return g;
}

export function plante(pal: Palette, n = 13, h = 1.1) {
  const g = new THREE.Group();
  const pot: [number, number][] = [
    [0, 0],
    [0.2, 0],
    [0.3, 0.42],
    [0.27, 0.44],
    [0.25, 0.4],
    [0, 0.4],
  ];
  poser(g, tour(pot, 18), pal(TEINTES.bordeaux, { brillance: 0.3 }));
  semer(g, new THREE.SphereGeometry(1, 10, 8), pal("#ffffff", { brillance: 0.35 }), n, (o, i) => {
    const a = i * 2.4;
    const penche = 0.25 + (i % 4) * 0.22;
    const l = h * (0.75 + (i % 3) * 0.18) * 0.5;
    o.scale.set(0.085, l, 0.025);
    o.rotation.set(penche, a, 0, "YXZ");
    o.position.set(Math.sin(a) * Math.sin(penche) * l, 0.4 + Math.cos(penche) * l, Math.cos(a) * Math.sin(penche) * l);
    return ["#4d8f4f", "#39734a", "#6aa35a"][i % 3];
  });
  return g;
}

// ---------- Espace ----------

// Rayon de l'orbite, taille, couleur, vitesse.
export const PLANETES: [number, number, string, number][] = [
  [0.62, 0.09, "#c9a27a", 1.5],
  [1.0, 0.14, "#6f9bd1", 1.05],
  [1.42, 0.11, "#c4573a", 0.8],
  [1.95, 0.25, "#d9b98a", 0.5],
];

export function systeme(pal: Palette) {
  const g = new THREE.Group();
  poser(g, tube(0.03, 1.5), pal(OR, { brillance: 1.2 }), 0, 0.75, 0);
  const centre = new THREE.Group();
  centre.position.y = 1.72;
  centre.rotation.z = 0.12;
  g.add(centre);
  poser(centre, boule(0.3, 32), pal("#ffce7a", { lueur: 1.6 }));
  PLANETES.forEach(([r, taille, couleur], i) => {
    const orbite = poser(centre, new THREE.TorusGeometry(r, 0.006, 6, 90), pal(OR, { lueur: 0.5 }));
    orbite.rotation.x = Math.PI / 2;
    const bras = new THREE.Group();
    bras.name = `planete${i}`;
    const p = poser(bras, boule(taille, 24), pal(couleur, { brillance: 0.5, lueur: 0.25 }), r, 0, 0);
    if (i === 3) {
      const anneau = poser(p, new THREE.RingGeometry(0.34, 0.52, 48), pal("#e6d3ae", { lueur: 0.35, double: true }));
      anneau.rotation.set(1.25, 0.25, 0);
    }
    centre.add(bras);
  });
  return g;
}

export function fusee(pal: Palette) {
  const g = new THREE.Group();
  const blanc = pal("#efe9dc", { brillance: 0.7 });
  const rouge = pal("#a8433a", { brillance: 0.6 });
  const corps: [number, number][] = [
    [0, 0.16],
    [0.13, 0.16],
    [0.19, 0.5],
    [0.19, 0.85],
    [0.13, 1.12],
  ];
  const nez: [number, number][] = [
    [0.132, 1.12],
    [0.07, 1.28],
    [0, 1.38],
  ];
  const tuyere: [number, number][] = [
    [0.07, 0.17],
    [0.11, 0.02],
    [0.1, 0.02],
  ];
  poser(g, tour(corps), blanc);
  poser(g, tour(nez), rouge);
  poser(g, tour(tuyere), pal("#55504a", { brillance: 1, double: true }));
  const aile = new THREE.Shape([
    new THREE.Vector2(0.14, 0.62),
    new THREE.Vector2(0.38, 0.2),
    new THREE.Vector2(0.38, 0),
    new THREE.Vector2(0.14, 0.2),
  ]);
  const geo = new THREE.ExtrudeGeometry(aile, { depth: 0.025, bevelEnabled: false });
  for (let i = 0; i < 3; i++) poser(g, geo, rouge).rotation.y = (i / 3) * TOUR + 0.4;
  poser(g, new THREE.TorusGeometry(0.06, 0.016, 10, 24), pal(OR, { brillance: 1.2 }), 0, 0.86, 0.185);
  poser(g, new THREE.CircleGeometry(0.056, 24), pal("#9ac4dd", { lueur: 0.5 }), 0, 0.86, 0.19);
  return g;
}

// Le miroir à 18 hexagones, comme celui du télescope James Webb.
export function miroir(pal: Palette) {
  const g = new THREE.Group();
  const places: [number, number][] = [];
  for (let q = -2; q <= 2; q++)
    for (let r = -2; r <= 2; r++) if (Math.abs(q + r) <= 2 && (q || r)) places.push([q, r]);
  const or = pal("#d9a441", { brillance: 1.8, lueur: 0.12 });
  semer(g, new THREE.CylinderGeometry(0.118, 0.118, 0.03, 6), or, places.length, (o, i) => {
    const [q, r] = places[i];
    const x = 0.213 * (q + r / 2);
    const y = 0.185 * r;
    o.position.set(x, y, (x * x + y * y) * 0.22);
    o.rotation.x = Math.PI / 2;
  });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TOUR + Math.PI / 2;
    entre(g, [Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.06], [0, 0, 0.62], 0.01, pal("#3a3936", { brillance: 0.6 }));
  }
  poser(g, new THREE.CylinderGeometry(0.07, 0.07, 0.03, 20), or, 0, 0, 0.62).rotation.x = Math.PI / 2;
  return g;
}

// ---------- Quotidien ----------

export function velo(pal: Palette) {
  const g = new THREE.Group();
  const noir = pal("#1c1a18", { brillance: 0.4 });
  const cadre = pal("#b5473c", { brillance: 0.9 });
  const metal = pal("#bdb6a8", { brillance: 1.3 });
  for (const x of [-0.52, 0.52]) {
    poser(g, new THREE.TorusGeometry(0.34, 0.024, 10, 48), noir, x, 0.36, 0);
    poser(g, new THREE.TorusGeometry(0.31, 0.01, 8, 48), metal, x, 0.36, 0);
    semer(g, tube(0.004, 0.62, 0.004, 4), metal, 9, (o, i) => {
      o.position.set(x, 0.36, 0);
      o.rotation.z = (i / 9) * Math.PI;
    });
    poser(g, tube(0.028, 0.1, 0.028, 12), metal, x, 0.36, 0).rotation.x = Math.PI / 2;
  }
  entre(g, [-0.06, 0.32, 0], [-0.2, 0.82, 0], 0.022, cadre);
  entre(g, [-0.06, 0.32, 0], [0.39, 0.74, 0], 0.024, cadre);
  entre(g, [-0.18, 0.74, 0], [0.37, 0.8, 0], 0.022, cadre);
  entre(g, [-0.52, 0.36, 0.03], [-0.06, 0.32, 0], 0.013, cadre);
  entre(g, [-0.52, 0.36, 0.03], [-0.18, 0.74, 0], 0.013, cadre);
  entre(g, [0.52, 0.36, 0], [0.36, 0.86, 0], 0.02, cadre);
  entre(g, [0.36, 0.86, 0], [0.34, 0.94, 0], 0.016, metal);
  entre(g, [0.3, 0.95, -0.24], [0.3, 0.95, 0.24], 0.016, noir);
  poser(g, boule(0.1, 16), noir, -0.22, 0.87, 0).scale.set(1.35, 0.35, 0.8);
  poser(g, new THREE.TorusGeometry(0.085, 0.012, 8, 28), metal, -0.06, 0.32, 0.05);
  entre(g, [-0.06, 0.32, 0.07], [0.04, 0.2, 0.09], 0.01, metal);
  entre(g, [-0.06, 0.32, -0.07], [-0.16, 0.44, -0.09], 0.01, metal);
  const panier: [number, number][] = [
    [0, 0],
    [0.11, 0],
    [0.15, 0.2],
  ];
  poser(g, tour(panier, 4), pal("#a5793f", { double: true }), 0.52, 0.8, 0);
  return g;
}

export function lampe(pal: Palette) {
  const g = new THREE.Group();
  poser(g, tube(0.2, 0.04, 0.18, 28), pal("#2a2622", { brillance: 0.6 }), 0, 0.02, 0);
  poser(g, tube(0.016, 1.6), pal(OR, { brillance: 1.2 }), 0, 0.82, 0);
  const abat: [number, number][] = [
    [0.3, 1.5],
    [0.17, 1.86],
  ];
  poser(g, tour(abat, 30), pal("#ffd98f", { lueur: 1.1, double: true }));
  poser(g, boule(0.07, 16), pal("#fff0c8", { lueur: 3 }), 0, 1.6, 0);
  return g;
}

export function manteau(pal: Palette) {
  const g = new THREE.Group();
  poser(g, tube(0.02, 0.8), pal(TEINTES.bois), 0, 0.4, 0);
  const coupe: [number, number][] = [
    [0, 0.3],
    [0.31, 0.3],
    [0.27, 0.7],
    [0.2, 1.02],
    [0.25, 1.3],
    [0.2, 1.42],
    [0.07, 1.48],
  ];
  poser(g, tour(coupe), pal("#7d8a5c")).scale.z = 0.72;
  for (const s of [-1, 1]) entre(g, [s * 0.21, 1.34, 0], [s * 0.32, 0.72, 0.06], 0.068, pal("#748154"));
  poser(g, tube(0.055, 0.12, 0.045), pal("#d8c7a0"), 0, 1.53, 0);
  poser(g, boule(0.045, 12), pal(TEINTES.bois, { brillance: 0.5 }), 0, 1.62, 0);
  semer(g, boule(0.022, 8), pal(OR, { brillance: 1.2 }), 4, (o, i) => {
    o.position.set(0.03, 0.55 + i * 0.2, 0.2 - Math.abs(i - 1) * 0.02);
  });
  return g;
}

export function fleurs(pal: Palette) {
  const g = new THREE.Group();
  const vase: [number, number][] = [
    [0, 0],
    [0.1, 0],
    [0.15, 0.14],
    [0.06, 0.3],
    [0.08, 0.36],
  ];
  poser(g, tour(vase), pal("#5c7d86", { brillance: 1, double: true }));
  const tiges: [number, number, number, string][] = [
    [0.02, 0.82, 0.02, "#e0b04a"],
    [-0.16, 0.7, 0.05, "#d9735f"],
    [0.17, 0.68, -0.04, "#e8dcc2"],
  ];
  for (const [x, y, z, c] of tiges) {
    entre(g, [0, 0.3, 0], [x, y, z], 0.01, pal("#4d7a45"));
    poser(g, boule(0.075, 14), pal(c, { lueur: 0.1 }), x, y, z).scale.y = 0.6;
  }
  return g;
}

// ---------- Ensemble ----------

export const COULEURS = ["#e08f7a", "#7fc08a", "#e0a866", "#e6c66a", "#a893dd"];

// Dix personnes se tiennent la main autour d'une table ronde.
export function ronde(pal: Palette) {
  const g = new THREE.Group();
  const n = 10;
  const R = 1.18;
  poser(g, tube(0.16, 0.5, 0.22, 24), pal(TEINTES.bois, { brillance: 0.4 }), 0, 0.25, 0);
  poser(g, tube(0.72, 0.06, 0.72, 48), pal(TEINTES.bois, { brillance: 0.7 }), 0, 0.53, 0);
  poser(g, boule(0.2, 28), pal("#efe6ff", { lueur: 0.7 }), 0, 0.82, 0);
  const en = (i: number, y: number) => new THREE.Vector3(Math.cos((i / n) * TOUR) * R, y, Math.sin((i / n) * TOUR) * R);
  const blanc = pal("#ffffff", { brillance: 0.4 });
  const robe: [number, number][] = [
    [0, 0],
    [0.17, 0],
    [0.15, 0.3],
    [0.1, 0.62],
    [0.15, 0.86],
    [0.08, 0.96],
    [0, 0.98],
  ];
  semer(g, tour(robe, 18), blanc, n, (o, i) => {
    o.position.copy(en(i, 0));
    return COULEURS[i % 5];
  });
  semer(g, boule(0.12, 18), blanc, n, (o, i) => {
    o.position.copy(en(i, 1.12));
    return COULEURS[i % 5];
  });
  for (let i = 0; i < n; i++) {
    const A = en(i, 0.84);
    const B = en(i + 1, 0.84);
    const M = A.clone().add(B).multiplyScalar(0.5).setY(0.5);
    const bras = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(A, M, B), 10, 0.035, 8);
    poser(g, bras, pal(COULEURS[i % 5], { brillance: 0.4 }));
  }
  return g;
}

export function livres(pal: Palette) {
  const g = new THREE.Group();
  let y = 0;
  ["#6b2c2c", "#3c5a50", "#8a7440", "#4a4468", "#a08c62", "#2f3f55"].forEach((couleur, i) => {
    const h = 0.06 + (i % 3) * 0.018;
    const l = 0.42 - (i % 4) * 0.035;
    const livre = new THREE.Group();
    poser(livre, boite(l, h, 0.3), pal(couleur, { brillance: 0.3 }));
    poser(livre, boite(l * 0.96, h * 0.72, 0.305), pal("#e8dfc8"), 0.012, 0, 0.004);
    livre.position.y = y + h / 2;
    livre.rotation.y = (i % 2 ? 0.25 : -0.18) + i * 0.1;
    g.add(livre);
    y += h;
  });
  return g;
}

export function traite(pal: Palette) {
  const g = new THREE.Group();
  poser(g, boite(0.46, 0.012, 0.34), pal("#efe4c6", { lueur: 0.08 }), 0, 0.06, 0).rotation.x = 0.16;
  for (const s of [-1, 1])
    poser(g, tube(0.035, 0.36, 0.035), pal("#e4d6b0"), s * 0.24, 0.07, 0).rotation.x = Math.PI / 2 + 0.16;
  poser(g, tube(0.05, 0.02, 0.05), pal("#9c2f33", { brillance: 0.8 }), 0.12, 0.06, 0.1).rotation.x = 0.16;
  entre(g, [-0.1, 0.1, 0.1], [0.06, 0.36, -0.04], 0.012, pal(OR, { brillance: 1.2 }));
  return g;
}

export function banniere(pal: Palette, couleur: string) {
  const g = new THREE.Group();
  poser(g, tube(0.02, 1, 0.02, 8), pal(OR, { brillance: 1.2 })).rotation.z = Math.PI / 2;
  const f = new THREE.Shape([
    new THREE.Vector2(-0.42, 0),
    new THREE.Vector2(0.42, 0),
    new THREE.Vector2(0.42, -1.5),
    new THREE.Vector2(0, -1.15),
    new THREE.Vector2(-0.42, -1.5),
  ]);
  poser(g, new THREE.ShapeGeometry(f), pal(couleur, { double: true, lueur: 0.1 }));
  return g;
}
