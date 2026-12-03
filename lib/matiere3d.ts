import * as THREE from "three";

// La lumière du musée est calculée par un seul petit shader : aucune vraie lampe 3D,
// pour rester fluide sur un petit ordinateur.

export const NB_SPOTS = 5;

// Les réglages de lumière d'une salle, partagés par toutes ses matières.
export type Eclairage = {
  c: { value: THREE.Color };
  a: { value: number };
  /** Le centre de la salle, vu de dessus. */
  og: { value: THREE.Vector2 };
  sp: { value: THREE.Vector3[] };
  sd: { value: THREE.Vector3[] };
  sf: { value: number[] };
};

export function nouvelEclairage(couleur: string): Eclairage {
  return {
    c: { value: new THREE.Color(couleur) },
    a: { value: 0 },
    og: { value: new THREE.Vector2() },
    sp: { value: Array.from({ length: NB_SPOTS }, () => new THREE.Vector3(0, 99, 0)) },
    sd: { value: Array.from({ length: NB_SPOTS }, () => new THREE.Vector3(0, -1, 0)) },
    sf: { value: Array.from({ length: NB_SPOTS }, () => 0) },
  };
}

export function viser(e: Eclairage, i: number, de: THREE.Vector3, vers: THREE.Vector3) {
  e.sp.value[i].copy(de);
  e.sd.value[i].copy(vers).sub(de).normalize();
}

// Les dessins possibles d'une surface.
export const MOTIF = {
  uni: 0,
  pierre: 1,
  caissons: 2,
  dalles: 3,
  planches: 4,
  chevrons: 5,
  cercles: 6,
  etoiles: 7,
  verriere: 8,
  poutres: 9,
} as const;

const vertexShader = `varying vec3 P;varying vec3 N;varying vec2 u;
#ifdef USE_INSTANCING_COLOR
varying vec3 ic;
#endif
void main(){u=uv;mat4 m=modelMatrix;
#ifdef USE_INSTANCING
m=m*instanceMatrix;
#endif
#ifdef USE_INSTANCING_COLOR
ic=instanceColor;
#endif
vec4 w=m*vec4(position,1.);P=w.xyz;N=mat3(m)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`;

const fragmentShader = `uniform vec3 b,c;uniform vec2 og;uniform float a,e,s,al,kt;uniform int mo;uniform sampler2D t;
uniform vec3 sp[${NB_SPOTS}];uniform vec3 sd[${NB_SPOTS}];uniform float sf[${NB_SPOTS}];
varying vec3 P;varying vec3 N;varying vec2 u;
#ifdef USE_COLOR
varying vec3 ic;
#endif
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float joint(float x,float l){float d=min(fract(x),1.-fract(x));return smoothstep(0.,l,d);}
float bruit(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){
vec3 p=P,n=normalize(N);if(!gl_FrontFacing)n=-n;
if(p.y<-.004){p.y=-p.y;n.y=-n.y;}
vec3 k=b;float em=e;
#ifdef USE_COLOR
k*=ic;
#endif
if(kt>0.)k*=mix(vec3(1.),texture2D(t,u).rgb,kt);
if(mo==${MOTIF.pierre}){float x=abs(n.x)>.5?p.z:p.x;float r=floor(p.y/.82);x=x/1.64+mod(r,2.)*.5;
k*=.86+.28*h(vec2(floor(x),r));k*=.9+.2*bruit(vec2(x*9.,p.y*7.));k*=mix(.55,1.,joint(p.y/.82,.014)*joint(x,.008));}
else if(mo==${MOTIF.caissons}){vec2 q=vec2(u.x*11.,p.z/1.25);vec2 g=fract(q)-.5;float d=length(g*vec2(1.,1.));
k*=mix(.45,1.,smoothstep(.36,.4,d))*(1.+.5*smoothstep(.06,.0,abs(d-.42)));}
else if(mo==${MOTIF.dalles}){vec2 q=p.xz/1.1;float d=mod(floor(q.x)+floor(q.y),2.);k*=mix(.55,1.15,d)*(.85+.3*bruit(p.xz*2.3+d*9.));k*=mix(.6,1.,joint(q.x,.012)*joint(q.y,.012));}
else if(mo==${MOTIF.planches}){float r=floor(p.x/.24);float z=p.z/2.4+h(vec2(r,3.));k*=.72+.5*h(vec2(r,floor(z)));k*=.88+.24*bruit(vec2(p.x*40.,p.z*2.));k*=mix(.5,1.,joint(p.x/.24,.03)*joint(z,.004));}
else if(mo==${MOTIF.chevrons}){float l=.9;float q=p.x/l;float m=abs(fract(q)-.5)*l;float y=(p.z+m)/.22;float r=floor(y);k*=.7+.5*h(vec2(r,floor(q*2.)));k*=mix(.5,1.,joint(y,.04)*joint(q*2.,.012));}
else if(mo==${MOTIF.cercles}){float d=length(p.xz-og);float r=floor(d/.75);k*=mod(r,2.)<.5?1.15:.62;k*=mix(.55,1.,joint(d/.75,.02));k*=.88+.24*bruit(p.xz*2.);}
else if(mo==${MOTIF.etoiles}){vec2 q=vec2(u.x*15.,p.z*.9);float v=0.;for(int i=0;i<3;i++){vec2 g=q*(2.+float(i)*2.3);vec2 o=floor(g);float r=h(o+float(i)*17.);vec2 d=fract(g)-vec2(.3+.4*h(o+3.),.3+.4*h(o+7.));v+=step(.8,r)*smoothstep(.12,.0,length(d))*(.4+r);}
float w=smoothstep(.22,0.,abs(u.x-.5+.1*sin(p.z*.5)))*bruit(q*1.7)*bruit(q*4.1);
k=b*(.4+w*5.);k+=vec3(.95,.92,1.)*v*.8+c*w*.16;em=max(em,.5*smoothstep(.0,.25,a));}
else if(mo==${MOTIF.verriere}){float m=joint(u.x*9.,.03)*joint(p.z/1.3,.025);float o=step(.28,u.x)*step(u.x,.72);em+=o*m*.5*smoothstep(0.,.25,a);k=mix(b*.35,mix(b,vec3(.75,.95,.85),o),m*o+(1.-o));}
else if(mo==${MOTIF.poutres}){k*=mix(.4,1.,smoothstep(.1,.14,abs(fract(p.z/1.6)-.5)));k*=.85+.3*bruit(vec2(u.x*90.,p.z*.6));}
vec3 l=c*a*(.62+.38*n.y)+c*a*.35*max(0.,dot(n,normalize(cameraPosition-P)));
vec3 v=normalize(cameraPosition-p);
for(int i=0;i<${NB_SPOTS};i++){vec3 d=sp[i]-p;float r=length(d);d/=r;float q=smoothstep(.78,.97,dot(-d,sd[i]))*sf[i]*12./(r*r+5.);
l+=c*q*max(dot(n,d),0.);l+=c*q*s*pow(max(dot(n,normalize(d+v)),0.),36.);}
vec3 o=k*l+k*em;
o=1.-exp(-o*1.35);
o*=exp(-max(0.,length(cameraPosition-P)-9.)*.035);
o+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5)-.5)*.004;
gl_FragColor=vec4(max(o,0.),al);
#include <colorspace_fragment>
}`;

const blanc = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
blanc.needsUpdate = true;

export type Reglage = {
  /** Brillance : 0 mat, 1 verni. */
  brillance?: number;
  /** Lumière propre de l'objet. */
  lueur?: number;
  motif?: number;
  texture?: THREE.Texture;
  opacite?: number;
  double?: boolean;
};

export type Matiere = THREE.ShaderMaterial;

// Une « palette » crée les matières d'une salle et réutilise celles déjà faites.
export function palette(ec: Eclairage) {
  const faites = new Map<string, Matiere>();
  return (couleur: string, r: Reglage = {}): Matiere => {
    const cle = `${couleur}${JSON.stringify({ ...r, texture: r.texture?.uuid })}`;
    const deja = faites.get(cle);
    if (deja) return deja;
    const m = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: (r.opacite ?? 1) < 1,
      side: r.double ? THREE.DoubleSide : THREE.FrontSide,
      uniforms: {
        ...ec,
        b: { value: new THREE.Color(couleur) },
        e: { value: r.lueur ?? 0 },
        s: { value: r.brillance ?? 0.15 },
        al: { value: r.opacite ?? 1 },
        mo: { value: r.motif ?? MOTIF.uni },
        kt: { value: r.texture ? 1 : 0 },
        t: { value: r.texture ?? blanc },
      },
    });
    faites.set(cle, m);
    return m;
  };
}

export type Palette = ReturnType<typeof palette>;

// Un halo rond de lumière, ou une ombre ronde si la couleur est noire.
export function halo(couleur: string, force = 0.3, ombre = false) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: ombre ? THREE.NormalBlending : THREE.AdditiveBlending,
    uniforms: { c: { value: new THREE.Color(couleur) }, f: { value: ombre ? force : 0 }, k: { value: force } },
    vertexShader: `varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: ombre
      ? `uniform float f;varying vec2 u;void main(){gl_FragColor=vec4(0.,0.,0.,f*smoothstep(1.,.15,length(u-.5)*2.));}`
      : `uniform vec3 c;uniform float f,k;varying vec2 u;
void main(){float l=pow(smoothstep(1.,0.,length(u-.5)*2.),1.6);gl_FragColor=vec4(c*l*f*k,1.);
#include <colorspace_fragment>
}`,
  });
}

export function faisceau(couleur: string) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { c: { value: new THREE.Color(couleur) }, f: { value: 0 } },
    vertexShader: `varying vec3 p;varying vec3 n;varying vec3 v;
void main(){p=position;vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}`,
    fragmentShader: `uniform vec3 c;uniform float f;varying vec3 p;varying vec3 n;varying vec3 v;
void main(){float h=1.+p.y/4.6;float b=pow(abs(dot(n,v)),2.2);gl_FragColor=vec4(c,h*h*b*.13*f);}`,
  });
}
