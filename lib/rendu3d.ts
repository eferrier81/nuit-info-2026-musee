import * as THREE from "three";
import { MIROIR, NB_SPOTS, type Eclairage } from "@/lib/matiere3d";

// Le rendu : reflet du sol, ombres, reflets des salles, puis l'image finale comme avec un appareil photo.

/** Les objets qui font de l'ombre sont sur ce calque. */
export const OMBRE = 1;

const CASE = 768;

export type Piece3D = { groupe: THREE.Group; hors: THREE.Group; ec: Eclairage; z: number; long: number };

const plein = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

export function creerRendu(renderer: THREE.WebGLRenderer, scene: THREE.Scene, leger: boolean) {
  const flottant = renderer.extensions.has("EXT_color_buffer_float") || renderer.extensions.has("EXT_color_buffer_half_float");
  const type = flottant ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const base = { type, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter } as const;
  const vue = new THREE.WebGLRenderTarget(4, 4, { ...base, samples: leger ? 2 : 4 });
  const miroir = new THREE.WebGLRenderTarget(4, 4, base);
  MIROIR.rf.value = miroir.texture;

  // ---------- Image finale : éblouissement doux, courbe de film, bords assombris ----------
  const finale = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: { t: { value: vue.texture }, d: { value: new THREE.Vector2(1, 1) } },
    vertexShader: `varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `uniform sampler2D t;uniform vec2 d;varying vec2 u;
vec3 flou(float l){vec2 s=d*exp2(l);return (textureLod(t,u,l).rgb*4.+(textureLod(t,u+vec2(s.x,0.),l).rgb+textureLod(t,u-vec2(s.x,0.),l).rgb+textureLod(t,u+vec2(0.,s.y),l).rgb+textureLod(t,u-vec2(0.,s.y),l).rgb)*2.
+textureLod(t,u+s,l).rgb+textureLod(t,u-s,l).rgb+textureLod(t,u+vec2(s.x,-s.y),l).rgb+textureLod(t,u+vec2(-s.x,s.y),l).rgb)/16.;}
vec3 film(vec3 x){x*=.82;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 o=textureLod(t,u,0.).rgb;
vec3 e=flou(2.)*.2+flou(3.)*.25+flou(4.)*.3+flou(5.)*.25;
o=mix(o,e,.075);
o*=1.-.38*pow(length((u-.5)*vec2(1.05,.95))*1.25,2.6);
o=film(o);
gl_FragColor=vec4(max(o,0.),1.);
#include <colorspace_fragment>
gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5)-.5)*.012;
}`,
  });
  const ecran = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), finale);
  ecran.frustumCulled = false;
  const sceneFinale = new THREE.Scene();
  sceneFinale.add(ecran);

  function taille(l: number, h: number) {
    const r = renderer.getPixelRatio();
    const L = Math.round(l * r);
    const H = Math.round(h * r);
    vue.setSize(L, H);
    const f = leger ? 0.4 : 0.5;
    miroir.setSize(Math.max(4, Math.round(L * f)), Math.max(4, Math.round(H * f)));
    finale.uniforms.d.value.set(1 / L, 1 / H);
  }

  // ---------- Le reflet du sol : la salle vue depuis l'autre côté du sol ----------
  const envers = new THREE.PerspectiveCamera();
  const oeil = new THREE.Vector3();
  const but = new THREE.Vector3();
  function refleter(camera: THREE.PerspectiveCamera, sols: THREE.Object3D[]) {
    camera.updateMatrixWorld();
    oeil.setFromMatrixPosition(camera.matrixWorld);
    but.set(0, 0, -1).applyQuaternion(camera.quaternion).add(oeil);
    envers.position.set(oeil.x, -oeil.y, oeil.z);
    envers.up.set(0, -1, 0);
    envers.lookAt(but.x, -but.y, but.z);
    envers.projectionMatrix.copy(camera.projectionMatrix);
    envers.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    envers.near = camera.near;
    envers.far = camera.far;
    envers.updateMatrixWorld();
    MIROIR.rm.value
      .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(envers.projectionMatrix)
      .multiply(envers.matrixWorldInverse);
    const avant = sols.map((s) => s.visible);
    sols.forEach((s) => (s.visible = false));
    // On ne peut pas lire une image pendant qu'on la dessine.
    MIROIR.rf.value = null;
    renderer.setRenderTarget(miroir);
    renderer.render(scene, envers);
    MIROIR.rf.value = miroir.texture;
    sols.forEach((s, i) => (s.visible = avant[i]));
  }

  // ---------- Les ombres d'une salle, rangées dans une seule image de 6 cases ----------
  const noir = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
  const lampe = new THREE.PerspectiveCamera(84, 1, 0.4, 14);
  const dessus = new THREE.OrthographicCamera(-7, 7, 6.5, -6.5, 0.1, 5);
  const ombres = new Map<Piece3D, THREE.WebGLRenderTarget>();
  const biais = new THREE.Matrix4();
  lampe.layers.set(OMBRE);
  dessus.layers.set(OMBRE);

  // Ne garde qu'une salle visible le temps d'un calcul.
  function isoler(b: Piece3D, hors: boolean, faire: () => void) {
    const avant = scene.children.map((o) => o.visible);
    for (const o of scene.children) o.visible = o === b.groupe || (hors && o === b.hors);
    faire();
    scene.children.forEach((o, i) => (o.visible = avant[i]));
  }

  function ombrer(b: Piece3D, cases: number[]) {
    let cible = ombres.get(b);
    if (!cible) {
      cible = new THREE.WebGLRenderTarget(CASE * 3, CASE * 2);
      const prof = new THREE.DepthTexture(CASE * 3, CASE * 2, THREE.UnsignedIntType);
      prof.compareFunction = THREE.LessEqualCompare;
      prof.magFilter = prof.minFilter = THREE.LinearFilter;
      cible.depthTexture = prof;
      cible.scissorTest = true;
      ombres.set(b, cible);
      b.ec.om.value = prof;
    }
    const rt = cible;
    isoler(b, false, () => {
      scene.overrideMaterial = noir;
      const fond = scene.background;
      scene.background = null;
      for (const i of cases) {
        let cam: THREE.Camera;
        if (i < NB_SPOTS) {
          lampe.up.set(0, 0, -1);
          lampe.position.copy(b.ec.sp.value[i]);
          lampe.lookAt(lampe.position.x + b.ec.sd.value[i].x, lampe.position.y + b.ec.sd.value[i].y, lampe.position.z + b.ec.sd.value[i].z);
          lampe.updateMatrixWorld();
          cam = lampe;
        } else {
          dessus.top = b.long / 2;
          dessus.bottom = -b.long / 2;
          dessus.updateProjectionMatrix();
          dessus.up.set(0, 0, -1);
          dessus.position.set(0, 4.4, b.z - b.long / 2);
          dessus.lookAt(0, 0, b.z - b.long / 2);
          dessus.updateMatrixWorld();
          cam = dessus;
        }
        const cx = i % 3;
        const cy = Math.floor(i / 3);
        rt.viewport.set(cx * CASE, cy * CASE, CASE, CASE);
        rt.scissor.copy(rt.viewport);
        renderer.setRenderTarget(rt);
        renderer.clear(true, true, false);
        renderer.render(scene, cam);
        biais.set(0.5 / 3, 0, 0, (cx + 0.5) / 3, 0, 0.25, 0, (cy + 0.5) / 2, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
        b.ec.ov.value[i].copy(biais).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      }
      scene.overrideMaterial = null;
      scene.background = fond;
    });
    renderer.setRenderTarget(null);
  }

  // ---------- Ce que la salle renvoie comme lumière ----------
  const cubes = new Map<Piece3D, { rt: THREE.WebGLCubeRenderTarget; cam: THREE.CubeCamera }>();
  function capturer(b: Piece3D) {
    let x = cubes.get(b);
    if (!x) {
      const rt = new THREE.WebGLCubeRenderTarget(128, base);
      const cam = new THREE.CubeCamera(0.1, 60, rt);
      cam.position.set(0, 1.9, b.z - b.long / 2);
      x = { rt, cam };
      cubes.set(b, x);
    }
    const { cam, rt } = x;
    const { ec } = b;
    // Deux passages : le second voit déjà la lumière renvoyée par le premier.
    isoler(b, true, () => {
      const { value: ev } = ec.ev;
      MIROIR.ri.value = 0;
      ec.en.value = null;
      ec.ev.value = 0;
      cam.update(renderer, scene);
      ec.ev.value = ev;
    });
    ec.en.value = rt.texture;
  }

  function dessiner(camera: THREE.PerspectiveCamera, sols: THREE.Object3D[], reflet: boolean) {
    MIROIR.ri.value = reflet ? 1 : 0;
    if (reflet) refleter(camera, sols);
    renderer.setRenderTarget(vue);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(sceneFinale, plein);
  }

  function detruire() {
    vue.dispose();
    miroir.dispose();
    for (const o of ombres.values()) {
      o.depthTexture?.dispose();
      o.dispose();
    }
    for (const x of cubes.values()) x.rt.dispose();
    ecran.geometry.dispose();
    finale.dispose();
    noir.dispose();
    MIROIR.rf.value = null;
  }

  return { taille, ombrer, capturer, dessiner, detruire };
}
