import * as THREE from "three";
import type { Oeuvre } from "@/lib/oeuvres";

// Le couloir 3D du musée. La lumière est peinte par des shaders légers :
// aucun vrai projecteur 3D, pour rester fluide sur un petit ordinateur.

export type Piece = { oeuvre: Oeuvre; lumiere: string; mot: string };

type Options = {
  zone: HTMLElement;
  pieces: Piece[];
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

const PAS = 9;
const PETIT = "(max-width: 820px), (max-aspect-ratio: 95/100)";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

function doux(a: number, b: number, x: number) {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
}

function lumiere(couleur: string, texte: THREE.Texture | null) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      c: { value: new THREE.Color(couleur) },
      f: { value: 0 },
      m: { value: texte },
      k0: { value: 1 },
    },
    vertexShader: `varying vec2 u;
void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform vec3 c;uniform float f;varying vec2 u;
void main(){float l=pow(smoothstep(1.,0.,length(u-.5)*2.),1.6);gl_FragColor=vec4(c*l*f*.3,1.);
#include <colorspace_fragment>
}`,
  });
}

function murEclaire(couleur: string, texte: THREE.Texture) {
  const m = lumiere(couleur, texte);
  m.transparent = false;
  m.depthWrite = true;
  m.blending = THREE.NormalBlending;
  m.fragmentShader = `uniform vec3 c;uniform float f,k0;uniform sampler2D m;varying vec2 u;
void main(){vec2 p=vec2((u.x-.5)*9.,u.y*6.);
float l=pow(smoothstep(1.,0.,length(vec2(p.x/3.5,(p.y-2.5)/2.9))),1.5);
float w=0.;
vec2 t=vec2(p.x/(4.6*k0)+.5,(p.y-mix(3.4,3.72,(k0-.7)/.3))/(1.15*k0)+.5);
if(t.x>0.&&t.x<1.&&t.y>0.&&t.y<1.)w=texture2D(m,t).a;
vec3 k=c*l*f*(.26+w*.9)+vec3(.002+w*.008);
k+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5)-.5)*.0025;
gl_FragColor=vec4(max(k,0.),1.);
#include <colorspace_fragment>
}`;
  return m;
}

function faisceau(couleur: string) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { c: { value: new THREE.Color(couleur) }, f: { value: 0 } },
    vertexShader: `varying vec3 p;varying vec3 n;varying vec3 v;
void main(){p=position;vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}`,
    fragmentShader: `uniform vec3 c;uniform float f;varying vec3 p;varying vec3 n;varying vec3 v;
void main(){float h=1.+p.y/4.6;float b=pow(abs(dot(n,v)),2.2);gl_FragColor=vec4(c,h*h*b*.2*f);}`,
  });
}

function texteMural(texte: string, police: string) {
  const c = document.createElement("canvas");
  c.width = 1536;
  c.height = 384;
  const x = c.getContext("2d")!;
  x.fillStyle = "#fff";
  x.textAlign = "center";
  x.textBaseline = "middle";
  let taille = 350;
  do {
    x.font = `500 ${taille}px ${police}`;
    taille -= 10;
  } while (x.measureText(texte).width > 1490);
  x.fillText(texte, 768, 204);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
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

export async function ouvrirCouloir({ zone, pieces: liste, sauves, depart, surArret }: Options): Promise<Couloir> {
  const police = getComputedStyle(document.body).fontFamily;
  await document.fonts.load(`500 200px ${police}`).catch(() => undefined);

  const N = liste.length;
  const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const petit = matchMedia(PETIT);
  // Lève une erreur si l'appareil ne sait pas faire de 3D.
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  const toile = renderer.domElement;
  toile.setAttribute("aria-hidden", "true");
  zone.append(toile);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#020202");
  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 60);
  const arreter = new AbortController();
  const { signal } = arreter;

  const longueur = N * PAS + 22;
  const sol = new THREE.Mesh(
    new THREE.PlaneGeometry(8, longueur),
    new THREE.MeshBasicMaterial({ color: "#050505", transparent: true, opacity: 0.84 }),
  );
  sol.rotation.x = -Math.PI / 2;
  sol.position.set(0, 0, -(N * PAS) / 2 + 2);
  sol.renderOrder = 1;
  scene.add(sol);

  const geoMur = new THREE.PlaneGeometry(PAS, 6);
  const geoFlaque = new THREE.PlaneGeometry(5, 5);
  const geoFaisceau = new THREE.ConeGeometry(1.75, 4.6, 40, 1, true);
  geoFaisceau.translate(0, -2.3, 0);
  const chargeur = new THREE.TextureLoader();

  const textes = new Map<string, THREE.Texture>();
  const texteDe = (mot: string) => {
    const t = textes.get(mot) ?? texteMural(mot, police);
    textes.set(mot, t);
    return t;
  };

  let reveil = 0;
  const pieces = liste.map(({ oeuvre, lumiere: couleur, mot }, i) => {
    const s = i % 2 ? 1 : -1;
    const z = -i * PAS - 3;
    const g = new THREE.Group();
    g.position.set(s * 3.94, 1.95, z);
    g.rotation.y = (-s * Math.PI) / 2;
    scene.add(g);

    const mur = new THREE.Mesh(geoMur, murEclaire(couleur, texteDe(mot)));
    mur.position.set(s * 4, 3, z);
    mur.rotation.y = g.rotation.y;
    scene.add(mur);

    const flaque = new THREE.Mesh(geoFlaque, lumiere(couleur, null));
    flaque.rotation.x = -Math.PI / 2;
    flaque.position.set(s * 2.7, 0.01, z);
    flaque.renderOrder = 2;
    scene.add(flaque);

    const cone = new THREE.Mesh(geoFaisceau, faisceau(couleur));
    cone.position.set(s * 1.7, 5.8, z);
    cone.quaternion.setFromUnitVectors(V(0, -1, 0), V(s * 2.3, -3.95, 0).normalize());
    scene.add(cone);

    const net = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 });
    const flou = new THREE.MeshBasicMaterial();
    const reflet = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    chargeur
      .loadAsync(oeuvre.image)
      .then((t) => {
        if (signal.aborted) return t.dispose();
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 4;
        const ratio = t.image.width / t.image.height;
        const l = Math.min(2.15 * ratio, 3.3);
        const h = l / ratio;
        net.map = reflet.map = t;
        flou.map = effacer(t.image, ratio);
        const geo = new THREE.PlaneGeometry(l, h);
        const cadre = new THREE.Mesh(
          new THREE.BoxGeometry(l + 0.1, h + 0.1, 0.1),
          new THREE.MeshBasicMaterial({ color: "#040404" }),
        );
        const pFlou = new THREE.Mesh(geo, flou);
        pFlou.position.z = 0.055;
        const pNet = new THREE.Mesh(geo, net);
        pNet.position.z = 0.06;
        g.add(cadre, pFlou, pNet);
        const r = new THREE.Mesh(geo, reflet);
        r.scale.y = -1;
        r.position.set(g.position.x, -1.95, z);
        r.rotation.copy(g.rotation);
        scene.add(r);
        reveil = performance.now();
      })
      .catch(() => undefined);

    const sauve = sauves.includes(oeuvre.id) ? 1 : 0;
    return { id: oeuvre.id, s, z, mur, flaque, cone, net, flou, reflet, sauve, cible: sauve, lum: 0, eclat: 0 };
  });

  const nb = 80 * N;
  const pos = new Float32Array(nb * 3);
  for (let i = 0; i < nb; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 7.4;
    pos[i * 3 + 1] = Math.random() * 5;
    pos[i * 3 + 2] = 6 - Math.random() * (N * PAS + 8);
  }
  const geoPoussiere = new THREE.BufferGeometry();
  geoPoussiere.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const poussiere = new THREE.Points(
    geoPoussiere,
    new THREE.PointsMaterial({ color: "#ffe9c9", size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.3, depthWrite: false }),
  );
  scene.add(poussiere);

  // Deux poses réutilisées à chaque image, pour ne pas créer de vecteurs 60 fois par seconde.
  const poseA = { p: V(0, 0, 0), d: V(0, 0, 0) };
  const poseB = { p: V(0, 0, 0), d: V(0, 0, 0) };
  function pose(i: number, sortie: { p: THREE.Vector3; d: THREE.Vector3 }) {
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

  const borne = (i: number) => Math.min(N + 1, Math.max(0, i));
  const course = () => document.documentElement.scrollHeight - innerHeight;
  const aller = (i: number, vite = false) =>
    scrollTo({ top: (borne(i) / (N + 1)) * course(), behavior: calme || vite ? "instant" : "smooth" });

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
    cible = max > 0 ? borne((scrollY / max) * (N + 1)) : 0;
  };
  const arret = () => Math.round(cible);

  function taille() {
    const { clientWidth: l, clientHeight: h } = zone;
    if (!l || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, qualite));
    renderer.setSize(l, h, false);
    camera.aspect = l / h;
    camera.fov = camera.aspect < 0.95 ? 66 : 52;
    camera.updateProjectionMatrix();
    for (const p of pieces) p.mur.material.uniforms.k0.value = petit.matches ? 0.7 : 1;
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

    const i = Math.min(N, Math.floor(t));
    const u = t - i;
    const e = u * u * u * (u * (6 * u - 15) + 10);
    const A = pose(i, poseA);
    const B = pose(i + 1, poseB);
    const marche = Math.sin(Math.PI * e);
    camera.position.lerpVectors(A.p, B.p, e);
    if (!calme) camera.position.y += Math.sin(temps * 5.2) * 0.018 * marche * Math.min(1, Math.abs(cible - t) * 3);
    regard.copy(A.d).lerp(B.d, e).add(avance.set(0, 0, (i === N ? 0.6 : -1.5) * marche)).normalize();
    if (!calme) {
      regard.addScaledVector(cote.set(-regard.z, 0, regard.x), sx * 0.12);
      regard.y -= sy * 0.08;
    }
    camera.lookAt(camera.position.x + regard.x, camera.position.y + regard.y, camera.position.z + regard.z);

    let anime = false;
    pieces.forEach((p, k) => {
      let but = Math.max(1 - doux(0.28, 0.95, Math.abs(t - k - 1)), t < k + 1 ? 0.9 - 0.5 * doux(0.2, 1, t) : 0.4);
      if (t > N) but += ((p.cible ? 1 : 0.1) - but) * doux(0.3, 1, t - N);
      if (!calme && age < 3.4) {
        const x = age - 0.4 - Math.min(k, 6) * 0.32;
        but = x < 0 ? 0 : x < 0.12 ? 1 : x < 0.2 ? 0.05 : x < 0.5 ? 0.9 : but;
      }
      p.lum += (but - p.lum) * (1 - Math.exp(-dt * (age < 3.4 ? 22 : 5)));
      p.sauve += (p.cible - p.sauve) * (calme ? 1 : 1 - Math.exp(-dt * 1.7));
      p.eclat *= Math.exp(-dt * 1.3);
      if (p.eclat > 0.01 || Math.abs(p.cible - p.sauve) > 0.005 || Math.abs(but - p.lum) > 0.01) anime = true;
      const l = p.lum * (0.75 + 0.25 * p.sauve) + p.eclat * 0.6;
      p.mur.material.uniforms.f.value = l;
      p.flaque.material.uniforms.f.value = l;
      p.cone.material.uniforms.f.value = l;
      p.net.opacity = p.sauve;
      const b = 0.015 + p.lum * (0.7 + 0.4 * p.sauve) + p.eclat * 0.25;
      p.net.color.setScalar(b);
      p.flou.color.setScalar(b);
      p.reflet.color.setScalar(b * 0.75 * (0.25 + 0.75 * p.sauve));
    });

    const proche = Math.round(t);
    if (proche !== affiche) {
      affiche = proche;
      surArret(proche);
    }
    zone.parentElement?.style.setProperty("--vu", (1 - doux(0.12, 0.34, Math.abs(t - proche))).toFixed(3));

    // Au repos, on dessine seulement 15 images par seconde (la poussière), ou aucune en mode calme.
    if (anime || age < 5 || Math.abs(cible - t) > 0.0008 || Math.abs(mx - sx) + Math.abs(my - sy) > 0.004) reveil = ms;
    if (ms - reveil < 600 || (!calme && ms - dernier > 66)) {
      if (!calme) {
        poussiere.position.y = Math.sin(temps * 0.12) * 0.25;
        poussiere.position.x = Math.sin(temps * 0.09) * 0.2;
      }
      renderer.render(scene, camera);
      dernier = ms;
    }
  }

  taille();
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
        if (!(o instanceof THREE.Mesh || o instanceof THREE.Points)) return;
        o.geometry.dispose();
        const m = o.material as THREE.Material & { map?: THREE.Texture | null; uniforms?: { m?: { value: THREE.Texture | null } } };
        m.map?.dispose();
        m.uniforms?.m?.value?.dispose();
        m.dispose();
      });
      renderer.dispose();
      renderer.forceContextLoss();
      toile.remove();
    },
  };
}
