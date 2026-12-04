import * as THREE from "three";
import { batir, HAUT, LARGE, LONG, LONG_HALL, PLACES } from "@/lib/decor3d";
import { encadrer } from "@/lib/mobilier3d";
import { creerRendu, OMBRE } from "@/lib/rendu3d";
import type { Etape } from "@/lib/visite3d";
import type { Salle } from "@/lib/oeuvres";

// La visite 3D du musée : un hall puis cinq salles en enfilade, une par thème.
// Les murs et les objets sont dans decor3d, mobilier3d et objets3d.

export type Lieu = { id: Salle | "hall"; nom: string; mur: string; lumiere: string; titre: string; texte: string };

type Options = {
  zone: HTMLElement;
  etapes: Etape[];
  lieux: Lieu[]; // le hall, puis les salles dans l'ordre
  sauves: string[];
  depart: number;
  surArret: (arret: number) => void;
};

export type Couloir = {
  aller: (arret: number) => void;
  sauver: (id: string) => void;
  arret: () => number;
  detruire: () => void;
};

const PETIT = "(max-width: 820px), (max-aspect-ratio: 95/100)";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

function doux(a: number, b: number, x: number) {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
}

// Un souvenir effacé : l'image réduite puis agrandie, presque sans couleur.
function effacer(image: CanvasImageSource, ratio: number) {
  let source = image;
  let dernier = document.createElement("canvas");
  for (const largeur of [22, 48, 110, 320]) {
    const c = document.createElement("canvas");
    c.width = largeur;
    c.height = Math.max(1, Math.round(largeur / ratio));
    const x = c.getContext("2d")!;
    x.imageSmoothingQuality = "high";
    x.drawImage(source, 0, 0, c.width, c.height);
    source = c;
    dernier = c;
  }
  const x = dernier.getContext("2d")!;
  x.globalCompositeOperation = "saturation";
  x.globalAlpha = 0.55;
  x.fillStyle = "#777";
  x.fillRect(0, 0, dernier.width, dernier.height);
  const t = new THREE.CanvasTexture(dernier);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export async function ouvrirCouloir({ zone, etapes, lieux, sauves, depart, surArret }: Options): Promise<Couloir> {
  const police = getComputedStyle(document.body).fontFamily;
  await document.fonts.load(`500 200px ${police}`).catch(() => undefined);

  const DER = etapes.length - 1; // la dernière étape : la sortie
  const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const petit = matchMedia(PETIT);
  // Lève une erreur si l'appareil ne sait pas faire de 3D.
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  const toile = renderer.domElement;
  toile.setAttribute("aria-hidden", "true");
  zone.append(toile);

  renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#020202");
  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 90);
  const rendu = creerRendu(renderer, scene, matchMedia("(pointer: coarse)").matches);
  const arreter = new AbortController();
  const { signal } = arreter;

  const chargeur = new THREE.TextureLoader();
  const salles = lieux.map((l, k) => {
    const suite = lieux[k + 1];
    const b = batir({
      id: l.id,
      nom: l.mur,
      z: k ? -LONG_HALL - (k - 1) * LONG : 0,
      couleur: l.lumiere,
      suivante: suite ? `Vers ${suite.nom}` : "Sortie",
      couleurSuivante: suite?.lumiere ?? "#fff3dc",
      titre: l.titre,
      texte: l.texte,
      police,
      derniere: !suite,
    });
    scene.add(b.hors, b.groupe);
    return b;
  });
  const sols = salles.map((b) => b.hors);
  const bout = LONG_HALL + (lieux.length - 1) * LONG;

  // Dans quelle salle se trouve chaque étape.
  const salleDe = etapes.map((e) => {
    const id = e.type === "salle" ? e.salle : e.type === "oeuvre" ? e.oeuvre.salle : null;
    return id ? lieux.findIndex((l) => l.id === id) : e.type === "fin" ? lieux.length - 1 : 0;
  });

  let reveil = 0;
  // Les salles dont les ombres et les reflets sont à recalculer.
  const aRefaire = new Set<(typeof salles)[number]>();
  const pieces = etapes.flatMap((e, i) => {
    if (e.type !== "oeuvre") return [];
    const salle = salles[salleDe[i]];
    const rang = i - salleDe.indexOf(salleDe[i]) - 1;
    const place = PLACES[rang % PLACES.length];
    const sauve = sauves.includes(e.oeuvre.id) ? 1 : 0;
    return [
      {
        id: e.oeuvre.id,
        image: e.oeuvre.image,
        i,
        salle,
        rang: rang % PLACES.length,
        place,
        monde: place.p.clone().setZ(place.p.z + salle.z),
        net: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 }),
        flou: new THREE.MeshBasicMaterial(),
        sauve,
        cible: sauve,
        lum: 0,
        eclat: 0,
      },
    ];
  });
  const parEtape = new Map(pieces.map((p) => [p.i, p]));

  // Les images d'une salle se chargent seulement quand on s'en approche.
  function charger(salle: (typeof salles)[number]) {
    if (salle.images) return;
    salle.images = true;
    for (const p of pieces) {
      if (p.salle !== salle) continue;
      chargeur
        .loadAsync(p.image)
        .then((t) => {
          if (signal.aborted) return t.dispose();
          t.colorSpace = THREE.SRGBColorSpace;
          t.anisotropy = 4;
          const ratio = t.image.width / t.image.height;
          const l = Math.min(2.35 * ratio, 3.6);
          const h = l / ratio;
          p.net.map = t;
          p.flou.map = effacer(t.image, ratio);
          const g = new THREE.Group();
          g.position.copy(p.place.p);
          g.rotation.y = Math.atan2(p.place.n.x, p.place.n.z);
          encadrer(g, salle.pal, l, h);
          const geo = new THREE.PlaneGeometry(l, h);
          for (const [m, z] of [
            [p.flou, 0.022],
            [p.net, 0.025],
          ] as const) {
            const o = new THREE.Mesh(geo, m);
            o.position.z = z;
            g.add(o);
          }
          g.traverse((o) => o.layers.enable(OMBRE));
          salle.groupe.add(g);
          aRefaire.add(salle);
          reveil = performance.now();
        })
        .catch(() => undefined);
    }
  }

  const nb = 900;
  const pos = new Float32Array(nb * 3);
  for (let i = 0; i < nb; i++) {
    pos[i * 3] = (Math.random() - 0.5) * (LARGE - 1);
    pos[i * 3 + 1] = Math.random() * HAUT;
    pos[i * 3 + 2] = -Math.random() * bout;
  }
  const geoPoussiere = new THREE.BufferGeometry();
  geoPoussiere.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const poussiere = new THREE.Points(
    geoPoussiere,
    new THREE.PointsMaterial({ color: "#ffe9c9", size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.22, depthWrite: false }),
  );
  poussiere.renderOrder = 5;
  scene.add(poussiere);

  // Deux poses réutilisées à chaque image, pour ne pas créer de vecteurs 60 fois par seconde.
  const poseA = { p: V(0, 0, 0), d: V(0, 0, 0) };
  const poseB = { p: V(0, 0, 0), d: V(0, 0, 0) };
  function pose(i: number, sortie: { p: THREE.Vector3; d: THREE.Vector3 }) {
    const { p, d } = sortie;
    const etroit = petit.matches;
    const e = etapes[Math.min(i, DER)];
    const piece = parEtape.get(i);
    if (piece) {
      const { monde, place } = piece;
      const { n } = place;
      p.copy(monde).addScaledVector(n, etroit ? 6.2 : 5.5).setY(1.75);
      // Le tableau est décalé d'un côté, pour laisser la place au texte.
      const k = etroit ? 0 : place.cote === "droite" ? 1.85 : -1.85;
      d.set(monde.x + n.z * k, etroit ? 1 : 1.8, monde.z - n.x * k).sub(p).normalize();
    } else if (e.type === "hall") {
      p.set(0, 1.75, -0.7);
      d.set(etroit ? 0.06 : -0.1, 0.05, -1).normalize();
    } else if (e.type === "pupitre") {
      p.set(etroit ? 1.5 : 1, 1.72, -2.5);
      d.set(etroit ? 1.5 : 0.95, etroit ? 0.72 : 1.1, -4.2).sub(p).normalize();
    } else if (e.type === "salle") {
      p.set(etroit ? 0.4 : 0.15, 1.75, salles[salleDe[i]].z - 0.2);
      d.set(etroit ? 0 : -0.06, etroit ? -0.02 : 0.05, -1).normalize();
    } else {
      p.set(3.4, 1.75, -bout + 1.9);
      d.set(etroit ? -0.6 : -0.42, 0.05, 1).normalize();
    }
    return sortie;
  }

  const borne = (i: number) => Math.min(DER, Math.max(0, i));
  const course = () => document.documentElement.scrollHeight - innerHeight;
  const aller = (i: number, vite = false) =>
    scrollTo({ top: (borne(i) / DER) * course(), behavior: calme || vite ? "instant" : "smooth" });

  let qualite = 1.5;
  let lent = 0;
  let cible = borne(depart);
  let t = cible;
  let affiche = -1;
  let sx = 0;
  let sy = 0;
  let mx = 0;
  let my = 0;
  let avant = performance.now();
  let dernier = 0;
  let age = depart > 0 ? 10 : 0;
  let temps = 0;
  let boucle = 0;
  const regard = V(0, 0, -1);
  const avance = V(0, 0, 0);
  const cote = V(0, 0, 0);

  const lire = () => {
    const max = course();
    cible = max > 0 ? borne((scrollY / max) * DER) : 0;
  };
  const arret = () => Math.round(cible);

  function taille() {
    const { clientWidth: l, clientHeight: h } = zone;
    if (!l || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, qualite));
    renderer.setSize(l, h, false);
    rendu.taille(l, h);
    camera.aspect = l / h;
    camera.fov = camera.aspect < 0.95 ? 68 : 54;
    camera.updateProjectionMatrix();
    reveil = performance.now();
  }

  let largeur = innerWidth;
  let hauteur = innerHeight;
  addEventListener(
    "resize",
    () => {
      taille();
      // La barre d'adresse du téléphone change un peu la hauteur : on ne bouge pas pour ça.
      if (innerWidth === largeur && Math.abs(innerHeight - hauteur) < 140) return lire();
      largeur = innerWidth;
      hauteur = innerHeight;
      aller(arret(), true);
    },
    { signal },
  );
  addEventListener("scroll", lire, { signal, passive: true });
  addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType === "touch") return;
      mx = e.clientX / innerWidth - 0.5;
      my = e.clientY / innerHeight - 0.5;
    },
    { signal },
  );
  addEventListener(
    "keydown",
    (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea, select")) return;
      const sens = ["ArrowRight", "ArrowDown", "PageDown"].includes(e.key)
        ? 1
        : ["ArrowLeft", "ArrowUp", "PageUp"].includes(e.key)
          ? -1
          : 0;
      if (!sens) return;
      e.preventDefault();
      aller(arret() + sens);
    },
    { signal },
  );

  // Calcule les ombres et la lumière renvoyée, toutes lampes allumées.
  function preparer(b: (typeof salles)[number], ombres = true) {
    const sf = [...b.ec.sf.value];
    const a = b.ec.a.value;
    const visible = b.groupe.visible;
    b.groupe.visible = b.hors.visible = true;
    for (let j = 0; j < 3; j++) b.ec.sf.value[j] = b.id === "hall" ? 1.5 : 1.3;
    b.ec.sf.value[3] = b.id === "hall" ? 1.5 : 3;
    b.ec.sf.value[4] = 1;
    b.ec.a.value = 0.17 * b.ambiance;
    if (ombres) rendu.ombrer(b, [0, 1, 2, 3, 4, 5]);
    rendu.capturer(b);
    b.ec.sf.value.splice(0, sf.length, ...sf);
    b.ec.a.value = a;
    b.groupe.visible = b.hors.visible = visible;
  }

  let tourOmbre = 0;
  function image(ms: number) {
    boucle = requestAnimationFrame(image);
    const ecartMs = ms - avant;
    const dt = Math.min(Math.max(ecartMs, 0) / 1000, 0.1);
    avant = ms;
    age += dt;
    temps += dt;

    // Si l'appareil peine, on baisse la finesse de l'image.
    if (ecartMs < 200 && ms - reveil < 100) lent = Math.max(0, lent + (ecartMs > 26 ? 1 : -0.5));
    if (lent > 40 && qualite > 0.75) {
      qualite -= 0.25;
      lent = 0;
      taille();
    }

    t = calme ? Math.round(cible) : t + (cible - t) * (1 - Math.exp(-dt * 2.4));
    sx += (mx - sx) * (1 - Math.exp(-dt * 3));
    sy += (my - sy) * (1 - Math.exp(-dt * 3));

    const i = Math.min(DER - 1, Math.floor(t));
    const u = t - i;
    const e = u * u * u * (u * (6 * u - 15) + 10);
    const A = pose(i, poseA);
    const B = pose(i + 1, poseB);
    const marche = Math.sin(Math.PI * e);
    camera.position.lerpVectors(A.p, B.p, e);
    if (!calme) camera.position.y += Math.sin(temps * 5.2) * 0.018 * marche * Math.min(1, Math.abs(cible - t) * 3);
    regard.copy(A.d).lerp(B.d, e).add(avance.set(i === DER - 1 ? -0.9 * marche : 0, 0, (i === DER - 1 ? 0 : -1.4) * marche)).normalize();
    if (!calme) {
      regard.addScaledVector(cote.set(-regard.z, 0, regard.x), sx * 0.12);
      regard.y -= sy * 0.08;
    }
    camera.lookAt(camera.position.x + regard.x, camera.position.y + regard.y, camera.position.z + regard.z);

    let anime = false;
    const ici = salleDe[i] + (salleDe[Math.min(i + 1, DER)] - salleDe[i]) * e;
    const fin = doux(DER - 0.8, DER, t);
    const vise = salleDe[arret()];
    salles.forEach((b, k) => {
      const ecart = Math.abs(ici - k);
      const vu = ecart < 2.2 || t > DER - 1.2;
      b.groupe.visible = b.hors.visible = vu;
      if (Math.abs(vise - k) < 1.1) charger(b);
      const siennes = pieces.filter((p) => p.salle === b);
      const gagnes = siennes.length ? siennes.reduce((x, p) => x + p.sauve, 0) / siennes.length : 0.5;
      let but = 1 - 0.78 * doux(0.35, 1, ecart) - 0.22 * doux(1, 2.2, ecart);
      but += (0.3 + 0.7 * gagnes - but) * fin;
      // À l'entrée, les lampes s'allument une par une.
      if (!calme && age < 2.6 && k < 2) {
        const x = age - 0.35 - k * 0.7;
        but = x < 0 ? 0 : x < 0.12 ? 1 : x < 0.2 ? 0.1 : but;
      }
      if (Math.abs(but - b.lum) > 0.004) anime = true;
      b.lum += (but - b.lum) * (1 - Math.exp(-dt * (age < 2.6 ? 18 : 3.4)));
      b.ec.a.value = b.lum * b.ambiance * (0.15 + 0.08 * gagnes);
      b.ec.ev.value = b.lum * b.ambiance * (2 + 0.5 * gagnes);
      if (b.id === "hall") for (let j = 0; j < 4; j++) b.ec.sf.value[j] = b.lum * 1.5;
      else b.ec.sf.value[3] = b.lum * 3;
      b.ec.sf.value[4] = b.lum;
      for (const x of b.textes) x.opacity = 0.15 + 0.75 * b.lum;
      if (vu && !calme) for (const m of b.mouvements) for (const o of m.objets) m.f(o, temps);
    });
    for (const p of pieces) {
      const d = Math.abs(t - p.i);
      let but = p.salle.lum * Math.max(1 - doux(0.3, 1, d), 0.5);
      but += ((p.cible ? 0.9 : 0.15) - but) * fin;
      p.lum += (but - p.lum) * (1 - Math.exp(-dt * 5));
      p.sauve += (p.cible - p.sauve) * (calme ? 1 : 1 - Math.exp(-dt * 1.7));
      p.eclat *= Math.exp(-dt * 1.3);
      if (p.eclat > 0.01 || Math.abs(p.cible - p.sauve) > 0.005 || Math.abs(but - p.lum) > 0.01) anime = true;
      p.salle.ec.sf.value[p.rang] = (p.lum * (0.75 + 0.25 * p.sauve) + p.eclat * 0.6) * 2.1;
      p.net.opacity = p.sauve;
      const l = 0.03 + p.lum * (0.95 + 0.4 * p.sauve) + p.eclat * 0.25;
      p.net.color.setScalar(l);
      p.flou.color.setScalar(l);
    }
    for (const b of salles) for (const x of b.cones) x.mat.uniforms.f.value = b.ec.sf.value[x.spot] * 0.5;

    const proche = Math.round(t);
    if (proche !== affiche) {
      affiche = proche;
      surArret(proche);
    }
    zone.parentElement?.style.setProperty("--vu", (1 - doux(0.12, 0.34, Math.abs(t - proche))).toFixed(3));

    // Au repos, on dessine 30 images par seconde (les objets bougent doucement), ou aucune en mode calme.
    if (anime || age < 5 || Math.abs(cible - t) > 0.0008 || Math.abs(mx - sx) + Math.abs(my - sy) > 0.004) reveil = ms;
    if (ms - reveil < 600 || (!calme && ms - dernier > 30)) {
      if (!calme) {
        poussiere.position.y = Math.sin(temps * 0.12) * 0.25;
        poussiere.position.x = Math.sin(temps * 0.09) * 0.2;
      }
      const [refaite] = aRefaire;
      if (refaite) {
        aRefaire.delete(refaite);
        preparer(refaite);
      } else if (!calme && ++tourOmbre % 2 === 0) {
        // La pièce du milieu bouge : son ombre aussi.
        const b = salles[Math.min(salles.length - 1, Math.max(0, Math.round(ici)))];
        if (b.mouvements.length) rendu.ombrer(b, [3]);
      }
      rendu.dessiner(camera, sols, qualite > 0.8);
      dernier = ms;
    }
  }

  taille();
  for (const b of salles) preparer(b);
  for (const k of [salleDe[cible], salleDe[cible] + 1]) if (salles[k]) charger(salles[k]);
  if (depart > 0) aller(depart, true);
  else lire();
  boucle = requestAnimationFrame(image);

  return {
    aller,
    arret,
    sauver(id) {
      const p = pieces.find((x) => x.id === id);
      if (!p || p.cible) return;
      p.cible = 1;
      p.eclat = 1;
    },
    detruire() {
      arreter.abort();
      cancelAnimationFrame(boucle);
      scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.LineSegments)) return;
        o.geometry.dispose();
        const m = o.material as THREE.Material & { map?: THREE.Texture | null; uniforms?: { t?: { value: THREE.Texture | null } } };
        m.map?.dispose();
        m.uniforms?.t?.value?.dispose();
        m.dispose();
      });
      rendu.detruire();
      renderer.dispose();
      renderer.forceContextLoss();
      toile.remove();
    },
  };
}
