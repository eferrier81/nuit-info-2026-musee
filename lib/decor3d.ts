import * as THREE from "three";
import type { Salle } from "@/lib/oeuvres";
import { faisceau, MOTIF, nouvelEclairage, palette, viser, type Eclairage, type Palette } from "@/lib/matiere3d";
import {
  banc,
  boite,
  cadre,
  colonne,
  CORNICHE,
  cordons,
  estrade,
  GRAINS,
  moulure,
  paroi,
  piedestal,
  PLINTHE,
  poser,
  pupitre,
  TEINTES,
  texteMural,
  tube,
  vitrine,
  type Objet3D,
} from "@/lib/mobilier3d";
import * as O from "@/lib/objets3d";
import { OMBRE } from "@/lib/rendu3d";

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

type Style = { mur: string; motifMur: number; sol: string; motifSol: number; voute: string; motifVoute: number; ambiance: number };

// Les couleurs du PDF de l'équipe (bordeaux, gris, beige) sont dans le mobilier et les murs.
const STYLES: Record<Salle | "hall", Style> = {
  hall: { mur: "#b3a68f", motifMur: MOTIF.pierre, sol: "#d8cebc", motifSol: MOTIF.dalles, voute: "#cbbfa8", motifVoute: MOTIF.caissons, ambiance: 0.72 },
  sante: { mur: "#7a2c2b", motifMur: MOTIF.enduit, sol: "#cdb9a8", motifSol: MOTIF.dalles, voute: "#d6c8b8", motifVoute: MOTIF.enduit, ambiance: 1 },
  planete: { mur: "#3d5a45", motifMur: MOTIF.enduit, sol: "#8c6139", motifSol: MOTIF.planches, voute: "#c3cbb9", motifVoute: MOTIF.verriere, ambiance: 1.35 },
  espace: { mur: "#1c2342", motifMur: MOTIF.enduit, sol: "#4b4d5c", motifSol: MOTIF.cercles, voute: "#0b0d1c", motifVoute: MOTIF.etoiles, ambiance: 1.35 },
  quotidien: { mur: "#a37c3a", motifMur: MOTIF.enduit, sol: "#9b6538", motifSol: MOTIF.chevrons, voute: "#8f6238", motifVoute: MOTIF.poutres, ambiance: 1.05 },
  ensemble: { mur: "#4c3f70", motifMur: MOTIF.enduit, sol: "#a9a0ad", motifSol: MOTIF.cercles, voute: "#cdc5d2", motifVoute: MOTIF.caissons, ambiance: 1 },
};

export type Batie = {
  id: Salle | "hall";
  z: number;
  long: number;
  groupe: THREE.Group;
  hors: THREE.Group; // sol et faisceaux : pas de reflet
  ec: Eclairage;
  pal: Palette;
  sol: THREE.Mesh;
  mouvements: { objets: Objet3D[]; f: Mouvement["f"] }[];
  cones: { mesh: THREE.Mesh; mat: THREE.ShaderMaterial; spot: number }[];
  textes: THREE.MeshBasicMaterial[];
  ambiance: number;
  lum: number;
  images: boolean;
};

const geoCone = new THREE.ConeGeometry(1.5, 4.6, 40, 1, true);
geoCone.translate(0, -2.3, 0);

const ARCHITRAVE: [number, number][] = [
  [0, 0],
  [0, 0.14],
  [0.03, 0.16],
  [0.05, 0.14],
  [0.2, 0.16],
  [0.22, 0.2],
  [0.27, 0.22],
  [0.32, 0.2],
  [0.34, 0.12],
  [0.34, 0],
];

// Un mur percé d'une porte, avec son cadre de pierre. `sens` : 1 si on le voit en avançant, -1 en se retournant.
function murDePorte(g: THREE.Group, pal: Palette, mur: THREE.Material, z: number, sens: 1 | -1) {
  const cote = (LARGE - PORTE.l) / 2;
  for (const s of [-1, 1]) poser(g, paroi(cote, HAUT, 0.3), mur, s * (PORTE.l / 2 + cote / 2), HAUT / 2, z);
  poser(g, paroi(PORTE.l, HAUT - PORTE.h, 0.3), mur, 0, (HAUT + PORTE.h) / 2, z);

  const arc = new THREE.Shape();
  arc.moveTo(-LARGE / 2, 0);
  arc.absellipse(0, 0, LARGE / 2, FLECHE, Math.PI, 0, true, 0);
  const tympan = poser(g, new THREE.ShapeGeometry(arc, 40), mur, 0, HAUT, z + sens * 0.15);
  if (sens < 0) tympan.rotation.y = Math.PI;

  const pierre = pal(TEINTES.pierre, { brillance: 0.45, double: true });
  const f = new THREE.Group();
  f.position.z = z + sens * 0.15;
  if (sens < 0) f.rotation.y = Math.PI;
  g.add(f);
  // Le cadre descend sous le sol : on ne voit que les côtés et le haut.
  poser(f, cadre(PORTE.l, PORTE.h * 2, ARCHITRAVE), pierre);
  poser(f, boite(PORTE.l + 1.1, 0.1, 0.42), pierre, 0, PORTE.h + 0.46, 0.1);
  poser(f, boite(PORTE.l + 0.96, 0.07, 0.34), pierre, 0, PORTE.h + 0.38, 0.1);
  for (const s of [-1, 1]) poser(f, boite(0.3, 0.42, 0.26), pierre, s * (PORTE.l / 2 + 0.17), 0.21, 0.1);
  // L'épaisseur du mur, dans le passage.
  for (const s of [-1, 1]) poser(g, paroi(0.02, PORTE.h, 0.3), pierre, s * (PORTE.l / 2 - 0.008), PORTE.h / 2, z);

  const haut = poser(f, moulure(CORNICHE, LARGE), pierre, 0, HAUT, 0);
  haut.rotation.y = -Math.PI / 2;
  const bas = cote - 0.36;
  for (const s of [-1, 1]) {
    const p = poser(f, moulure(PLINTHE, bas), pal("#3b2c25", { brillance: 0.5, motif: MOTIF.bois, double: true }), s * (LARGE / 2 - bas / 2), 0, 0);
    p.rotation.y = -Math.PI / 2;
  }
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
    if (verre) vitrine(s, pal, haut, 0.82, verre);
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
  const pal = palette(ec, GRAINS);
  const groupe = new THREE.Group();
  const hors = new THREE.Group();
  groupe.position.z = hors.position.z = d.z;
  ec.og.value.set(CENTRE.x, d.z + CENTRE.z);
  ec.ba.value.set(-LARGE / 2, 0, d.z - long);
  ec.bb.value.set(LARGE / 2, HAUT + FLECHE * 0.75, d.z);

  const mur = pal(style.mur, { motif: style.motifMur, brillance: 0.08 });
  const pierre = pal(TEINTES.pierre, { brillance: 0.45, double: true });
  const plinthe = pal("#3b2c25", { brillance: 0.5, motif: MOTIF.bois, double: true });
  // Les panneaux moulurés des murs de côté : [milieu, largeur].
  const panneaux = d.id === "hall" ? [] : [[-1.5, 1.7], [-5.5, 5.4], [-10.4, 3.4]];
  const relief = pal(new THREE.Color(style.mur).lerp(new THREE.Color("#fff"), 0.06).getStyle(), { brillance: 0.25 });
  for (const s of [-1, 1]) {
    const cote = new THREE.Group();
    cote.position.set((s * LARGE) / 2, 0, -long / 2);
    cote.rotation.y = (-s * Math.PI) / 2;
    groupe.add(cote);
    poser(cote, new THREE.PlaneGeometry(long, HAUT), mur, 0, HAUT / 2, 0);
    for (const [geo, m, y] of [
      [moulure(CORNICHE, long), pierre, HAUT],
      [moulure(PLINTHE, long), plinthe, 0],
    ] as const)
      poser(cote, geo, m, 0, y, 0).rotation.y = -Math.PI / 2;
    for (const [z, l] of panneaux)
      poser(cote, cadre(l, 3.1, [[0, 0], [0.01, 0.018], [0.03, 0.026], [0.05, 0.018], [0.06, 0.03], [0.075, 0]]), relief, -s * -(z + long / 2), 2.2, 0);
  }
  murDePorte(groupe, pal, mur, -0.15, -1);
  murDePorte(groupe, pal, mur, -long + 0.15, 1);

  const voute = new THREE.CylinderGeometry(1, 1, long, 72, 1, true, -Math.PI / 2, Math.PI);
  voute.rotateX(-Math.PI / 2);
  voute.scale(LARGE / 2, FLECHE, 1);
  poser(groupe, voute, pal(style.voute, { motif: style.motifVoute, brillance: 0.05, double: true }), 0, HAUT, -long / 2);

  const texture = texteMural(d.suivante, d.police);
  const enseigne = new THREE.MeshBasicMaterial({ map: texture, color: d.couleurSuivante, transparent: true, opacity: 0, depthWrite: false });
  const plaque = poser(groupe, boite(2.3, 0.4, 0.05), pal("#2a2019", { brillance: 0.5, motif: MOTIF.bois }), 0, PORTE.h + 0.74, -long + 0.42);
  poser(groupe, cadre(2.22, 0.32, [[0, 0.026], [0.012, 0.034], [0.024, 0.026]]), pal(TEINTES.or, { brillance: 1 }), 0, plaque.position.y, plaque.position.z);
  poser(groupe, new THREE.PlaneGeometry(1.32, 0.33), enseigne, 0, plaque.position.y, plaque.position.z + 0.04);

  // Le nom de la salle, en grand sous la voûte.
  const nom = new THREE.MeshBasicMaterial({ map: texteMural(d.nom, d.police), color: d.couleur, transparent: true, opacity: 0, depthWrite: false });
  poser(groupe, new THREE.PlaneGeometry(5, 1.25), nom, 0, HAUT + 1.02, -long + 0.6);

  // L'entrée du musée est une porte fermée ; la sortie donne sur la lumière.
  if (d.id === "hall") poser(groupe, paroi(PORTE.l, PORTE.h, 0.1), pal(TEINTES.bois, { brillance: 0.3 }), 0, PORTE.h / 2, -0.05);
  if (d.derniere) poser(groupe, paroi(PORTE.l, PORTE.h, 0.05), pal("#fff3dc", { lueur: 1.6 }), 0, PORTE.h / 2, -long);

  const sol = poser(hors, new THREE.PlaneGeometry(LARGE, long), pal(style.sol, { motif: style.motifSol, miroir: 1, brillance: 0.6 }), 0, 0, -long / 2);
  sol.rotation.x = -Math.PI / 2;
  sol.renderOrder = 1;

  // Tout ce qui est posé dans la salle fait de l'ombre, mais pas les murs.
  const meubles = new THREE.Group();
  groupe.add(meubles);
  const p = pupitre(pal, d.titre, d.texte, d.police);
  const lieu = d.id === "hall" ? V(1.5, 0, -4.2) : V(1.3, 0, -3.4);
  p.position.copy(lieu);
  p.rotation.y = -0.16;
  meubles.add(p);

  const mouvements: Mouvement[] = [];
  meubler(meubles, pal, d.id, mouvements);

  // Les projecteurs : 0 à 2 pour les œuvres, 3 pour la pièce du milieu, 4 pour le pupitre.
  const cones: Batie["cones"] = [];
  const eclairer = (i: number, de: THREE.Vector3, vers: THREE.Vector3, cone: boolean) => {
    const base = V(0, 0, d.z);
    viser(ec, i, de.clone().add(base), vers.clone().add(base));
    if (!cone) return;
    // La lampe elle-même, accrochée sous la voûte.
    const spot = new THREE.Group();
    const metal = pal("#1d1b19", { brillance: 0.7 });
    poser(spot, tube(0.1, 0.34, 0.08, 24), metal, 0, 0.16, 0);
    poser(spot, tube(0.085, 0.01, 0.085, 24), pal("#fff1d8", { lueur: 8 }), 0, -0.012, 0);
    spot.position.copy(de);
    spot.quaternion.setFromUnitVectors(V(0, -1, 0), vers.clone().sub(de).normalize());
    groupe.add(spot);
    const plafond = HAUT + FLECHE * Math.sqrt(Math.max(0, 1 - (de.x / (LARGE / 2)) ** 2));
    if (plafond > de.y + 0.2) poser(groupe, tube(0.012, plafond - de.y, 0.012, 8), metal, de.x, (plafond + de.y) / 2 + 0.1, de.z);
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

  meubles.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
    if (m && !m.transparent) o.layers.enable(OMBRE);
  });

  return {
    id: d.id,
    z: d.z,
    long,
    groupe,
    hors,
    ec,
    pal,
    sol,
    mouvements: mouvements.map(({ nom, f }) => ({
      f,
      objets: [groupe.getObjectByName(nom)].filter((o) => o !== undefined),
    })),
    cones,
    textes: [enseigne, nom],
    ambiance: style.ambiance,
    lum: 0,
    images: false,
  };
}
