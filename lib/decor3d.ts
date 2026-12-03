import * as THREE from "three";
import type { Salle } from "@/lib/oeuvres";
import { faisceau, halo, MOTIF, nouvelEclairage, palette, viser, type Eclairage, type Palette } from "@/lib/matiere3d";
import {
  banc,
  boite,
  colonne,
  cordons,
  estrade,
  piedestal,
  poser,
  pupitre,
  TEINTES,
  texteMural,
  tube,
  vitrine,
  type Objet3D,
} from "@/lib/mobilier3d";
import * as O from "@/lib/objets3d";

// Les murs, les portes, les voûtes et l'ambiance de chaque salle.

export const LARGE = 14;
export const HAUT = 4.6;
export const LONG_HALL = 11;
export const LONG = 13;
const PORTE = { l: 2.7, h: 3.4 };
const FLECHE = 2.2; // hauteur de la voûte au-dessus des murs

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Un objet qui bouge, retrouvé par son nom dans la salle et dans son reflet. */
export type Mouvement = { nom: string; f: (o: Objet3D, t: number) => void };

/** Une place sur un mur : `n` pointe vers le visiteur, `cote` dit où va le texte à l'écran. */
export type Place = { p: THREE.Vector3; n: THREE.Vector3; cote: "droite" | "gauche" };

// Dans chaque salle : une œuvre à gauche, une à droite, une au fond à côté de la porte.
export const PLACES: Place[] = [
  { p: V(-6.92, 1.98, -5.5), n: V(1, 0, 0), cote: "droite" },
  { p: V(6.92, 1.98, -5.5), n: V(-1, 0, 0), cote: "gauche" },
  { p: V(4.85, 1.98, -12.62), n: V(0, 0, 1), cote: "droite" },
];

const CENTRE = { x: -0.9, z: -8.6 };
// De part et d'autre de la porte du fond, pour les voir dès l'entrée.
const COIN = { x: 2.2, z: -11.5 };
const MUR = { x: -2.6, z: -11.6 };

type Style = { mur: string; sol: string; motifSol: number; voute: string; motifVoute: number; ambiance: number };

// Les couleurs du PDF de l'équipe (bordeaux, gris, beige) sont dans le mobilier et les murs.
const STYLES: Record<Salle | "hall", Style> = {
  hall: { mur: "#57524a", sol: "#6a655a", motifSol: MOTIF.dalles, voute: "#6b6653", motifVoute: MOTIF.caissons, ambiance: 1 },
  sante: { mur: "#5c3a3a", sol: "#7a615c", motifSol: MOTIF.dalles, voute: "#6b4946", motifVoute: MOTIF.uni, ambiance: 1 },
  planete: { mur: "#454a3f", sol: "#674f38", motifSol: MOTIF.planches, voute: "#51624b", motifVoute: MOTIF.verriere, ambiance: 1.05 },
  espace: { mur: "#23263a", sol: "#22232e", motifSol: MOTIF.cercles, voute: "#0b0d1c", motifVoute: MOTIF.etoiles, ambiance: 0.85 },
  quotidien: { mur: "#665f4a", sol: "#7a5233", motifSol: MOTIF.chevrons, voute: "#634c31", motifVoute: MOTIF.poutres, ambiance: 1.05 },
  ensemble: { mur: "#443d55", sol: "#645d6a", motifSol: MOTIF.cercles, voute: "#554e63", motifVoute: MOTIF.caissons, ambiance: 1 },
};

export type Batie = {
  id: Salle | "hall";
  z: number;
  long: number;
  groupe: THREE.Group;
  reflet: THREE.Group;
  hors: THREE.Group; // sol, ombres et faisceaux : pas de reflet
  ec: Eclairage;
  pal: Palette;
  mouvements: { objets: Objet3D[]; f: Mouvement["f"] }[];
  cones: { mesh: THREE.Mesh; mat: THREE.ShaderMaterial; spot: number }[];
  textes: THREE.MeshBasicMaterial[];
  ambiance: number;
  lum: number;
  images: boolean;
};

const geoCone = new THREE.ConeGeometry(1.5, 4.6, 40, 1, true);
geoCone.translate(0, -2.3, 0);

// Un mur percé d'une porte, avec son cadre de pierre. `sens` : 1 si on le voit en avançant, -1 en se retournant.
function murDePorte(g: THREE.Group, pal: Palette, mur: THREE.Material, z: number, sens: 1 | -1) {
  const cote = (LARGE - PORTE.l) / 2;
  for (const s of [-1, 1]) poser(g, boite(cote, HAUT, 0.3), mur, s * (PORTE.l / 2 + cote / 2), HAUT / 2, z);
  poser(g, boite(PORTE.l, HAUT - PORTE.h, 0.3), mur, 0, (HAUT + PORTE.h) / 2, z);

  const arc = new THREE.Shape();
  arc.moveTo(-LARGE / 2, 0);
  arc.absellipse(0, 0, LARGE / 2, FLECHE, Math.PI, 0, true, 0);
  const tympan = poser(g, new THREE.ShapeGeometry(arc, 40), mur, 0, HAUT, z + sens * 0.15);
  if (sens < 0) tympan.rotation.y = Math.PI;

  const pierre = pal(TEINTES.pierre, { brillance: 0.2 });
  const f = z + sens * 0.2;
  for (const s of [-1, 1]) poser(g, boite(0.34, PORTE.h, 0.22), pierre, s * (PORTE.l / 2 + 0.17), PORTE.h / 2, f);
  poser(g, boite(PORTE.l + 0.68, 0.36, 0.22), pierre, 0, PORTE.h + 0.18, f);
  poser(g, boite(PORTE.l + 1.1, 0.12, 0.42), pierre, 0, PORTE.h + 0.42, f);
  for (const s of [-1, 1]) poser(g, boite(0.2, 0.3, 0.34), pierre, s * (PORTE.l / 2 + 0.2), PORTE.h + 0.22, f);

  poser(g, boite(LARGE, 0.16, 0.2), pierre, 0, HAUT, z + sens * 0.24);
  for (const s of [-1, 1])
    poser(g, boite(cote - 0.34, 0.26, 0.08), pal("#1c1a18"), s * (PORTE.l / 2 + 0.34 + (cote - 0.34) / 2), 0.13, z + sens * 0.18);
}

function meubler(g: THREE.Group, pal: Palette, id: Salle | "hall", mouvements: Mouvement[]) {
  const placer = (o: Objet3D, x: number, z: number, ry = 0) => {
    o.position.set(x, o.position.y, z);
    o.rotation.y = ry;
    g.add(o);
  };
  // Une pièce sur un piédestal, sous une vitrine si `verre` est donné.
  const exposer = (o: Objet3D, lieu: { x: number; z: number }, haut: number, ry: number, verre = 0) => {
    const s = piedestal(pal, haut, 0.74, lieu === MUR);
    o.position.y = haut;
    s.add(o);
    if (verre) vitrine(s, haut, 0.82, verre);
    placer(s, lieu.x, lieu.z, ry);
  };
  // La grande pièce du milieu, sur son estrade, entourée d'un cordon.
  const milieu = (o: Objet3D, rayon: number, cordon: number, vitesse = 0) => {
    const e = estrade(pal, rayon);
    const pivot = new THREE.Group();
    pivot.name = "piece";
    pivot.position.y = 0.34;
    pivot.add(o);
    e.add(pivot, cordons(pal, cordon, cordon > 2.1 ? 10 : 8));
    if (vitesse) mouvements.push({ nom: "piece", f: (x, t) => void (x.rotation.y = t * vitesse) });
    placer(e, CENTRE.x, CENTRE.z);
  };

  if (id === "hall") {
    for (const s of [-1, 1]) {
      for (const z of [-2.2, -6, -9.7]) placer(colonne(pal, 4.5, 0.36), s * 5.2, z);
      placer(banc(pal), s * 3.3, -8, Math.PI / 2);
      const b = O.banniere(pal, "#6d2a2c");
      b.scale.setScalar(1.5);
      b.position.y = 4.3;
      placer(b, s * 3, -10.55);
    }
    return;
  }

  // Un banc face à chaque œuvre des murs de côté.
  placer(banc(pal), -4.5, -5.5, Math.PI / 2);
  placer(banc(pal), 4.5, -5.5, Math.PI / 2);

  if (id === "sante") {
    const spirale = O.adn(pal);
    spirale.position.y = 0.12;
    milieu(spirale, 1, 1.8, 0.22);
    const support = new THREE.Group();
    const c = O.coeur(pal);
    c.position.y = 0.48;
    c.name = "coeur";
    support.add(c);
    poser(support, tube(0.015, 0.2), pal(TEINTES.or, { brillance: 1.2 }), 0, 0.08, 0);
    mouvements.push({
      nom: "coeur",
      f: (o, t) => {
        const x = (t * 1.05) % 1;
        o.scale.setScalar(0.94 + 0.1 * Math.exp(-((x - 0.15) ** 2) / 0.004) + 0.06 * Math.exp(-((x - 0.38) ** 2) / 0.005));
        o.rotation.y = Math.sin(t * 0.4) * 0.35;
      },
    });
    exposer(support, COIN, 1.1, 0.3, 0.98);
    exposer(O.flacon(pal), MUR, 1.15, 1.1, 0.8);
  } else if (id === "planete") {
    const bac = new THREE.Group();
    poser(bac, tube(0.75, 0.3, 0.82, 40), pal(TEINTES.bordeaux, { brillance: 0.25 }), 0, 0.15, 0);
    poser(bac, tube(0.76, 0.02, 0.76, 40), pal("#2c2119"), 0, 0.3, 0);
    const a = O.arbre(pal);
    a.position.y = 0.28;
    a.scale.setScalar(0.92);
    a.name = "arbre";
    bac.add(a);
    mouvements.push({
      nom: "arbre",
      f: (o, t) => void o.rotation.set(Math.sin(t * 0.5) * 0.012, 0, Math.sin(t * 0.37) * 0.016),
    });
    milieu(bac, 1.15, 1.95);
    mouvements.push({ nom: "globe", f: (o, t) => void (o.rotation.y = t * 0.3) });
    exposer(O.globe(pal), COIN, 0.95, 0.3);
    exposer(O.plante(pal, 11, 0.8), MUR, 0.8, 0);
    for (const [x, z, n] of [
      [-5.6, -11.6, 15],
      [5.7, -1.8, 13],
      [-5.7, -1.8, 13],
      [5.8, -9.4, 12],
      [-5.8, -8.9, 12],
    ]) {
      const p = O.plante(pal, n, 1.5);
      placer(p, x, z, x + z);
    }
  } else if (id === "espace") {
    O.PLANETES.forEach(([, , , v], i) =>
      mouvements.push({ nom: `planete${i}`, f: (o, t) => void (o.rotation.y = i * 1.9 + t * v * 0.35) }),
    );
    milieu(O.systeme(pal), 1.1, 2.35);
    exposer(O.fusee(pal), COIN, 0.8, 0.3);
    const m = new THREE.Group();
    const disque = O.miroir(pal);
    disque.position.y = 0.68;
    disque.rotation.x = -0.35;
    m.add(disque);
    poser(m, tube(0.03, 0.2), pal(TEINTES.gris, { brillance: 0.6 }), 0, 0.1, 0);
    exposer(m, MUR, 0.95, 1);
  } else if (id === "quotidien") {
    const v = O.velo(pal);
    v.scale.setScalar(1.75);
    milieu(v, 1.25, 2, 0.14);
    for (const [x, z] of [
      [-6.3, -12],
      [-5.9, -9.6],
      [-6.2, -2.2],
      [6.2, -1.4],
    ])
      placer(O.lampe(pal), x, z);
    exposer(O.manteau(pal), COIN, 0.5, 0.35);
    exposer(O.fleurs(pal), MUR, 1, 0.8);
  } else {
    milieu(O.ronde(pal), 1.6, 2.35, 0.1);
    for (let i = 0; i < 10; i++) {
      const b = O.banniere(pal, O.COULEURS[Math.floor(i / 2)]);
      b.name = `banniere${i}`;
      b.position.y = 5.1;
      placer(b, i % 2 ? 3.4 : -3.4, -1.6 - Math.floor(i / 2) * 2.2);
      mouvements.push({ nom: b.name, f: (o, t) => void (o.rotation.x = Math.sin(t * 0.7 + i) * 0.05) });
    }
    exposer(O.livres(pal), COIN, 1, 0.3);
    exposer(O.traite(pal), MUR, 1.05, 1.1, 0.6);
    for (const x of [-6.3, 6.4]) placer(colonne(pal, 4.5, 0.3), x, -12.1);
  }
}

type Demande = {
  id: Salle | "hall";
  z: number;
  couleur: string;
  nom: string;
  /** Le nom écrit au-dessus de la porte du fond : la salle suivante. */
  suivante: string;
  couleurSuivante: string;
  titre: string;
  texte: string;
  police: string;
  derniere: boolean;
};

export function batir(d: Demande): Batie {
  const style = STYLES[d.id];
  const long = d.id === "hall" ? LONG_HALL : LONG;
  const ec = nouvelEclairage(d.couleur);
  const pal = palette(ec);
  const groupe = new THREE.Group();
  const hors = new THREE.Group();
  groupe.position.z = hors.position.z = d.z;
  ec.og.value.set(CENTRE.x, d.z + CENTRE.z);

  const mur = pal(style.mur, { motif: MOTIF.pierre, brillance: 0.08 });
  for (const s of [-1, 1]) {
    const m = poser(groupe, new THREE.PlaneGeometry(long, HAUT), mur, (s * LARGE) / 2, HAUT / 2, -long / 2);
    m.rotation.y = (-s * Math.PI) / 2;
    poser(groupe, boite(0.2, 0.16, long), pal(TEINTES.pierre, { brillance: 0.2 }), s * (LARGE / 2 - 0.1), HAUT, -long / 2);
    poser(groupe, boite(0.08, 0.26, long), pal("#1c1a18"), s * (LARGE / 2 - 0.04), 0.13, -long / 2);
  }
  murDePorte(groupe, pal, mur, -0.15, -1);
  murDePorte(groupe, pal, mur, -long + 0.15, 1);

  const voute = new THREE.CylinderGeometry(1, 1, long, 48, 1, true, -Math.PI / 2, Math.PI);
  voute.rotateX(-Math.PI / 2);
  voute.scale(LARGE / 2, FLECHE, 1);
  poser(groupe, voute, pal(style.voute, { motif: style.motifVoute, brillance: 0.05, double: true }), 0, HAUT, -long / 2);

  const texture = texteMural(d.suivante, d.police);
  const enseigne = new THREE.MeshBasicMaterial({ map: texture, color: d.couleurSuivante, transparent: true, opacity: 0, depthWrite: false });
  poser(groupe, new THREE.PlaneGeometry(2.3, 0.575), enseigne, 0, PORTE.h + 0.82, -long + 0.36);

  // Le nom de la salle, en grand sous la voûte.
  const nom = new THREE.MeshBasicMaterial({ map: texteMural(d.nom, d.police), color: d.couleur, transparent: true, opacity: 0, depthWrite: false });
  poser(groupe, new THREE.PlaneGeometry(5, 1.25), nom, 0, HAUT + 0.98, -long + 0.34);

  // L'entrée du musée est une porte fermée ; la sortie donne sur la lumière.
  if (d.id === "hall") poser(groupe, boite(PORTE.l, PORTE.h, 0.1), pal(TEINTES.bois, { brillance: 0.3 }), 0, PORTE.h / 2, -0.05);
  if (d.derniere) poser(groupe, boite(PORTE.l, PORTE.h, 0.05), pal("#fff3dc", { lueur: 0.4 }), 0, PORTE.h / 2, -long);

  const sol = poser(hors, new THREE.PlaneGeometry(LARGE, long), pal(style.sol, { motif: style.motifSol, opacite: 0.78, brillance: 0.35 }), 0, 0, -long / 2);
  sol.rotation.x = -Math.PI / 2;
  sol.renderOrder = 1;

  const p = pupitre(pal, d.titre, d.texte, d.police);
  const lieu = d.id === "hall" ? V(1.5, 0, -4.2) : V(1.3, 0, -3.4);
  p.position.copy(lieu);
  p.rotation.y = -0.16;
  groupe.add(p);

  const mouvements: Mouvement[] = [];
  meubler(groupe, pal, d.id, mouvements);

  // Les projecteurs : 0 à 2 pour les œuvres, 3 pour la pièce du milieu, 4 pour le pupitre.
  const cones: Batie["cones"] = [];
  const eclairer = (i: number, de: THREE.Vector3, vers: THREE.Vector3, cone: boolean) => {
    const base = V(0, 0, d.z);
    viser(ec, i, de.clone().add(base), vers.clone().add(base));
    if (!cone) return;
    const mat = faisceau(d.couleur);
    const mesh = poser(hors, geoCone, mat, de.x, de.y, de.z);
    mesh.quaternion.setFromUnitVectors(V(0, -1, 0), vers.clone().sub(de).normalize());
    mesh.renderOrder = 4;
    cones.push({ mesh, mat, spot: i });
  };
  if (d.id !== "hall") {
    PLACES.forEach((l, i) => {
      eclairer(i, l.p.clone().addScaledVector(l.n, 2.5).setY(5.4), l.p, true);
      // Le petit cartel à côté du tableau.
      const c = poser(groupe, boite(0.34, 0.22, 0.02), pal("#e9e2cf"), l.p.x, 1.35, l.p.z);
      c.position.add(V(-l.n.z, 0, l.n.x).multiplyScalar(2.15)).addScaledVector(l.n, -0.04);
      c.rotation.y = Math.atan2(l.n.x, l.n.z);
    });
    eclairer(3, V(CENTRE.x + 0.4, 6.1, CENTRE.z + 2.2), V(CENTRE.x, 1.1, CENTRE.z), true);
  } else {
    eclairer(0, V(-2.6, 5.6, -8), V(-5.2, 2, -10.4), false);
    eclairer(1, V(2.6, 5.6, -8), V(5.2, 2, -10.4), false);
    eclairer(2, V(0, 6.2, -7.5), V(0, 2, -10.8), true);
    eclairer(3, V(-3, 5.6, -3), V(-5.4, 1.2, -4.2), false);
  }
  eclairer(4, lieu.clone().add(V(-0.3, 5, 1.4)), lieu.clone().setY(1.1), true);

  // Le reflet dans le sol ciré : la même salle, à l'envers.
  const reflet = groupe.clone();
  reflet.scale.y = -1;
  const oter: Objet3D[] = [];
  reflet.traverse((o) => {
    if (o.name === "ombre") oter.push(o);
  });
  oter.forEach((o) => o.removeFromParent());

  // Les ombres et le sol lumineux restent du bon côté.
  const flaque = poser(hors, new THREE.PlaneGeometry(6, 6), halo(d.couleur, 0.05), CENTRE.x, 0.008, CENTRE.z);
  flaque.rotation.x = -Math.PI / 2;
  flaque.renderOrder = 2;
  flaque.name = "flaque";

  return {
    id: d.id,
    z: d.z,
    long,
    groupe,
    reflet,
    hors,
    ec,
    pal,
    mouvements: mouvements.map(({ nom, f }) => ({
      f,
      objets: [groupe, reflet].flatMap((g) => g.getObjectByName(nom) ?? []),
    })),
    cones,
    textes: [enseigne, nom],
    ambiance: style.ambiance,
    lum: 0,
    images: false,
  };
}
