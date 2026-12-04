import * as THREE from "three";

// Les matières du musée. Un seul shader imite la vraie lumière : ombres, reflets, grain.
// Les ombres et les reflets d'une salle sont calculés à l'avance (voir rendu3d), pour rester fluide.

export const NB_SPOTS = 5;

// Les réglages de lumière d'une salle, partagés par toutes ses matières.
export type Eclairage = {
  c: { value: THREE.Color };
  a: { value: number };
  /** Force de la lumière renvoyée par la salle. */
  ev: { value: number };
  /** Le centre de la salle, vu de dessus. */
  og: { value: THREE.Vector2 };
  /** Les coins de la salle : bas et haut. */
  ba: { value: THREE.Vector3 };
  bb: { value: THREE.Vector3 };
  sp: { value: THREE.Vector3[] };
  sd: { value: THREE.Vector3[] };
  sf: { value: number[] };
  /** La salle vue de son milieu : sert aux reflets. */
  en: { value: THREE.CubeTexture | null };
  /** Les ombres : une case par projecteur, puis une vue de dessus. */
  om: { value: THREE.DepthTexture | null };
  ov: { value: THREE.Matrix4[] };
};

export function nouvelEclairage(couleur: string): Eclairage {
  return {
    // Des lampes presque blanches : la couleur de la salle vient surtout des murs.
    c: { value: new THREE.Color(couleur).lerp(new THREE.Color("#fff6ea"), 0.86) },
    a: { value: 0 },
    ev: { value: 0 },
    og: { value: new THREE.Vector2() },
    ba: { value: new THREE.Vector3() },
    bb: { value: new THREE.Vector3() },
    sp: { value: Array.from({ length: NB_SPOTS }, () => new THREE.Vector3(0, 99, 0)) },
    sd: { value: Array.from({ length: NB_SPOTS }, () => new THREE.Vector3(0, -1, 0)) },
    sf: { value: Array.from({ length: NB_SPOTS }, () => 0) },
    en: { value: null },
    om: { value: null },
    ov: { value: Array.from({ length: NB_SPOTS + 1 }, () => new THREE.Matrix4()) },
  };
}

// Le reflet du sol, le même pour toutes les salles.
export const MIROIR = {
  rf: { value: null as THREE.Texture | null },
  rm: { value: new THREE.Matrix4() },
  ri: { value: 0 },
};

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
  enduit: 10,
  bois: 11,
  marbre: 12,
  tissu: 13,
  ecorce: 14,
  planete: 15,
} as const;

// Une image de grain qui se répète sans bord : plus rapide qu'un calcul, et jamais de scintillement.
function imageDeGrain() {
  const n = 256;
  const d = new Uint8Array(n * n * 4);
  let g = 7;
  const alea = () => {
    g = (g * 1664525 + 1013904223) >>> 0;
    return g / 4294967296;
  };
  const doux = (x: number) => x * x * (3 - 2 * x);
  const couche = (maille: number) => {
    const v = Float32Array.from({ length: maille * maille }, alea);
    return (x: number, y: number) => {
      const fx = (x / n) * maille;
      const fy = (y / n) * maille;
      const x0 = Math.floor(fx);
      const y0 = Math.floor(fy);
      const u = doux(fx - x0);
      const w = doux(fy - y0);
      const en = (i: number, j: number) => v[(i % maille) + (j % maille) * maille];
      const haut = en(x0, y0) + (en(x0 + 1, y0) - en(x0, y0)) * u;
      const bas = en(x0, y0 + 1) + (en(x0 + 1, y0 + 1) - en(x0, y0 + 1)) * u;
      return haut + (bas - haut) * w;
    };
  };
  for (let canal = 0; canal < 3; canal++) {
    const couches = [4, 8, 16, 32, 64, 128].map(couche);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        let s = 0;
        let f = 0.5;
        for (const l of couches) {
          s += l(x, y) * f;
          f *= 0.55;
        }
        d[(y * n + x) * 4 + canal] = Math.min(255, Math.max(0, ((s / 1.08 - 0.5) * 1.75 + 0.5) * 255));
      }
  }
  for (let i = 3; i < d.length; i += 4) d[i] = alea() * 255;
  const t = new THREE.DataTexture(d, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

let grain: THREE.DataTexture | undefined;

const vertexShader = `varying vec3 P,N,L;varying vec2 u;
#ifdef USE_INSTANCING_COLOR
varying vec3 ic;
#endif
void main(){u=uv;L=position;mat4 m=modelMatrix;
#ifdef USE_INSTANCING
m=m*instanceMatrix;
#endif
#ifdef USE_INSTANCING_COLOR
ic=instanceColor;
#endif
vec4 w=m*vec4(position,1.);P=w.xyz;
vec3 s=vec3(dot(m[0].xyz,m[0].xyz),dot(m[1].xyz,m[1].xyz),dot(m[2].xyz,m[2].xyz));
N=mat3(m)*(normal/s);gl_Position=projectionMatrix*viewMatrix*w;}`;

const fragmentShader = `uniform vec3 b,c,ba,bb;uniform vec2 og;uniform float a,ev,e,ru,me,al,kt,mi,ve,ri;uniform int mo;
uniform sampler2D t,nz,rf;uniform samplerCube en;uniform highp sampler2DShadow om;
uniform mat4 ov[${NB_SPOTS + 1}];uniform mat4 rm;
uniform vec3 sp[${NB_SPOTS}];uniform vec3 sd[${NB_SPOTS}];uniform float sf[${NB_SPOTS}];
varying vec3 P,N,L;varying vec2 u;
#ifdef USE_COLOR
varying vec3 ic;
#endif
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float g(vec2 p){return texture2D(nz,p).r;}
// Une rainure entre deux carreaux, adoucie au loin.
float joint(float x,float l){float w=fwidth(x);float d=min(fract(x),1.-fract(x));return mix(smoothstep(0.,max(l,w),d),1.,clamp(w*2.5-.3,0.,1.));}
float g3(vec3 p,vec3 n){vec3 q=abs(n);q/=q.x+q.y+q.z;return g(p.yz)*q.x+g(p.xz)*q.y+g(p.xy)*q.z;}
vec3 bosse(vec3 n,float H){vec3 x=dFdx(P),y=dFdy(P);vec3 r1=cross(y,n),r2=cross(n,x);float d=dot(x,r1);
vec3 q=sign(d)*(dFdx(H)*r1+dFdy(H)*r2);return normalize(abs(d)*n-clamp(1.6/length(cameraPosition-P),.12,1.)*q);}
float veines(vec2 p){float w=g(p*.35)*1.6;float v=abs(g(p*.22+w*.24)-.5)*2.;return 1.-smoothstep(0.,.14,v)*.75-.25*smoothstep(.1,.5,v);}
float ombre(int i,vec3 p,float rayon,float tour){vec4 q=ov[i]*vec4(p,1.);q.xyz/=q.w;float s=0.;
for(int k=0;k<7;k++){float f=float(k);float r=sqrt((f+.5)/7.)*rayon;float an=f*2.39996+tour;
s+=texture(om,vec3(q.xy+vec2(cos(an)/3.,sin(an)/2.)*r,q.z));}return s/7.;}
void main(){
vec3 p=P,n=normalize(N);if(!gl_FrontFacing)n=-n;
vec3 k=b;float em=e,r=ru,H=0.,cr=1.;vec3 lu=vec3(0.);
#ifdef USE_COLOR
k*=ic;
#endif
if(kt>0.)k*=mix(vec3(1.),texture2D(t,u).rgb,kt);
if(mo==${MOTIF.pierre}){float x=abs(n.x)>.5?p.z:p.x;float y=p.y/.82;float q=floor(y);x=x/1.64+mod(q,2.)*.5;
float j=joint(y,.012)*joint(x,.007);float d=h(vec2(floor(x),q));float f=g(vec2(x*.6+d*3.,y*.33+d));
k*=(.88+.18*d)*(.82+.36*f);k*=mix(.5,1.,j);H=j*.006+f*.008+g(vec2(x,y)*3.)*.002;cr=j;r=.8;}
else if(mo==${MOTIF.enduit}){vec2 y=n.y<-.05?p.xz:vec2(abs(n.x)>.5?p.z:p.x,p.y);float f=g(y*.16);float f2=g(y*1.3);
k*=.93+.14*f;k*=.96+.08*f2;H=f2*.0025+g(y*4.)*.0012;r=.88+.08*f2;}
else if(mo==${MOTIF.caissons}){vec2 q=vec2(u.x*11.,p.z/1.25);vec2 f=abs(fract(q)-.5);float d=max(f.x,f.y);float bd=smoothstep(.30,.36,d);float b2=smoothstep(.22,.25,d);
k*=mix(.42,1.,b2)*mix(.8,1.,bd);k*=.88+.24*g(p.xz*.4);H=bd*.06+b2*.04;r=.85;}
else if(mo==${MOTIF.dalles}){vec2 q=p.xz/1.1;vec2 o=floor(q);float d=mod(o.x+o.y,2.);float j=joint(q.x,.006)*joint(q.y,.006);
vec2 s=p.xz+h(o)*17.;s=h(o+9.)>.5?s.yx:s;float v=veines(s*.9);
k*=mix(.3,1.,d);k=mix(k,k*mix(1.9,.62,d),v*.55);k*=.9+.2*g(s*.5);k*=mix(.55,1.,j);H=j*.002;r=mix(.5,.12+.1*g(s*.7),j);}
else if(mo==${MOTIF.planches}||mo==${MOTIF.chevrons}){float X,Z,q;
if(mo==${MOTIF.planches}){X=p.x/.2;q=floor(X);Z=p.z/2.2+h(vec2(q,3.))*5.;}
else{float w=p.x/.8;float m=abs(fract(w)-.5)*.8;float s=fract(w)<.5?-1.:1.;X=(p.z+m)/.16;q=floor(X)+floor(w*2.)*31.;Z=p.x*.7+s*p.z*.5+h(vec2(q,1.))*4.;cr*=joint(w*2.,.012);}
float id=floor(Z)+q*7.;if(mo==${MOTIF.chevrons})id=q;float j=joint(X,.025)*(mo==${MOTIF.planches}?joint(Z,.003):cr);float v=h(vec2(id,q));
float f=g(vec2(X*.55+v*9.,Z*.22+v*5.));float f2=g(vec2(X*2.1+v,Z*.35));
k*=.62+.5*v;k*=.72+.56*smoothstep(.2,.8,f);k*=.86+.28*f2;k*=mix(.35,1.,j);H=j*.003+f2*.0012;r=.26+.22*f2;cr=1.;}
else if(mo==${MOTIF.cercles}){float d=length(p.xz-og)/.75;float q=floor(d);float j=joint(d,.012);k*=mod(q,2.)<.5?1.:.52;
float f=texture2D(nz,p.xz*1.7).b;float f2=g(p.xz*2.2);k*=.85+.3*g(p.xz*.2);k=mix(k,k*1.35+.03,smoothstep(.55,.63,texture2D(nz,p.xz*3.1).g)*.6);k=mix(k,k*.6,smoothstep(.58,.66,texture2D(nz,p.xz*2.7+.4).b)*.6);k*=.94+.12*f;
k=mix(vec3(.55,.4,.18),k,j);r=mix(.3,.17+.05*f2,j);}
else if(mo==${MOTIF.etoiles}){vec2 q=vec2(u.x*15.,p.z*.9);float v=0.;for(int i=0;i<3;i++){vec2 w=q*(2.+float(i)*2.3);vec2 o=floor(w);float s=h(o+float(i)*17.);vec2 d=fract(w)-vec2(.3+.4*h(o+3.),.3+.4*h(o+7.));v+=step(.8,s)*smoothstep(.11,.0,length(d))*(.3+s*s);}
float w=smoothstep(.26,0.,abs(u.x-.5+.1*sin(p.z*.5)))*g(q*.12)*g(q*.4);
k=b*.5;lu=(b*w*3.+vec3(.45,.4,.62)*w*w*1.3+vec3(.95,.92,1.)*v*1.5)*smoothstep(.0,.2,ev);r=.95;}
else if(mo==${MOTIF.verriere}){float m=joint(u.x*9.,.035)*joint(p.z/1.3,.03);float o=step(.28,u.x)*step(u.x,.72);
lu=vec3(.5,.68,.95)*(.65+.35*g(p.xz*.08))*o*m*1.1*smoothstep(0.,.25,ev);k=mix(b,vec3(.05,.06,.06),o);H=-m*o*.05;r=mix(.8,.35,o);}
else if(mo==${MOTIF.poutres}){float w=abs(fract(p.z/1.6)-.5);float q=smoothstep(.32,.34,w);float f=g(vec2(u.x*6.,p.z*.4));k*=mix(.55,.85,q)*(.7+.6*f);k*=.6+.4*smoothstep(.0,.06,abs(w-.33));H=q*.09+f*.004;r=.6;}
else if(mo==${MOTIF.bois}){vec3 s=abs(n);vec2 q=s.y>.6?L.xz:s.x>.6?L.zy:L.xy;float f=g(vec2(q.x*.35,q.y*3.2));float f2=g(vec2(q.x*1.1,q.y*9.));k*=.6+.8*f;k*=.85+.3*f2;H=f2*.0008;r*=.8+.4*f2;}
else if(mo==${MOTIF.marbre}){vec3 s=abs(n);vec2 q=s.y>.6?L.xz:s.x>.6?L.zy:L.xy;float v=veines(q*1.3+3.);k*=.86+.28*g(q*.8);k=mix(k,k*.66,v*.5);r*=.75+.5*g(q*1.9);}
else if(mo==${MOTIF.tissu}){vec3 s=abs(n);vec2 q=s.y>.6?L.xz:s.x>.6?L.zy:L.xy;float f=g3(L*1.1,n);k*=.8+.4*f;float z=clamp(1.-length(cameraPosition-P)*.14,0.,1.);H=(sin(q.x*520.)*sin(q.y*520.)*.0007+f*.002)*z;r=.92;}
else if(mo==${MOTIF.ecorce}){float an=atan(L.x,L.z);float f=g(vec2(an*.7,L.y*.35));k*=.45+1.1*f;H=f*.05;r=.92;}
else if(mo==${MOTIF.planete}){float w=g(L.xy*1.1)*.5+g(L.zy*1.4)*.3;float f=g(vec2(.3,L.y*1.6+w*.35));k*=.55+.9*f;k*=.85+.3*w;r=.75;}
else{float f=g3(L*1.6,n);r*=.85+.3*f;k*=.95+.1*f;}
if(H!=0.)n=bosse(n,H);
vec3 v=normalize(cameraPosition-p);float nv=max(dot(n,v),.02);
r=clamp(r,.06,1.);vec3 F0=mix(vec3(.045),k,me);vec3 kd=k*(1.-me);
// Les coins de la salle reçoivent moins de lumière.
vec3 d1=max(p-ba,0.),d2=max(bb-p,0.);vec3 s=1.-abs(normalize(N));
float ao=(1.-.5*exp(-d1.x/.45)*s.x)*(1.-.5*exp(-d2.x/.45)*s.x)*(1.-.4*exp(-d1.z/.45)*s.z)*(1.-.4*exp(-d2.z/.45)*s.z)*(1.-.5*exp(-d1.y/.4)*s.y);
float tn=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832;
if(p.y<3.2){float q=min(ombre(${NB_SPOTS},p+n*.06,.018,tn),ombre(${NB_SPOTS},p+n*.14,.045,tn+1.)*.6+.4);ao*=mix(1.,mix(.28,1.,q),smoothstep(2.6,.7,p.y));}
vec3 di=vec3(0.),sc=vec3(0.);float ag=r*r,a2=ag*ag;
for(int i=0;i<${NB_SPOTS};i++){if(sf[i]<.003)continue;vec3 d=sp[i]-p;float l=length(d);d/=l;float nl=dot(n,d);if(nl<=0.)continue;
float q=smoothstep(.76,.95,dot(-d,sd[i]))*sf[i];if(q<.002)continue;
q*=14./(l*l+4.)*nl*ombre(i,p+normalize(N)*(gl_FrontFacing?.025:-.025)+d*.02,.0035,tn);if(q<.0005)continue;
vec3 m=normalize(d+v);float nh=max(dot(n,m),0.),vh=max(dot(v,m),0.);float dd=nh*nh*(a2-1.)+1.;float D=a2/(3.1416*dd*dd);float kg=(r+1.)*(r+1.)/8.;
float V=1./((nl*(1.-kg)+kg)*(nv*(1.-kg)+kg)*4.);vec3 F=F0+(1.-F0)*pow(1.-vh,5.);
di+=c*q;sc+=c*q*min(D*V,30.)*F;}
// La lumière renvoyée par les murs.
vec3 ir=textureLod(en,n,5.).rgb*.55+textureLod(en,n,6.).rgb*.45;
vec3 am=ir*ev+c*a*(.6+.4*n.y);
vec3 R=reflect(-v,n);vec3 Fe=F0+(max(vec3(1.-r),F0)-F0)*pow(1.-nv,5.);vec3 re;
if(mi>0.&&ri>0.){vec4 q=rm*vec4(P,1.);vec2 w=q.xy/q.w+(n.xz-vec2(0.))*.05;float lo=.6+r*7.;vec2 px=(.4+r*5.)*vec2(.0016,.0026);
re=(textureLod(rf,w,lo).rgb*2.+textureLod(rf,w+vec2(px.x,px.y),lo).rgb+textureLod(rf,w+vec2(-px.x,px.y),lo).rgb+textureLod(rf,w+vec2(px.x,-px.y),lo).rgb+textureLod(rf,w-px,lo).rgb)/6.;
Fe=Fe*mi*1.3+.04*mi;}
else{vec3 i1=(ba-p)/R,i2=(bb-p)/R;vec3 i3=max(i1,i2);float dm=max(min(min(i3.x,i3.y),i3.z),0.);vec3 ce=(ba+bb)*.5;ce.y=1.9;
vec3 R2=mix(p+R*dm-ce,R,r*r);re=textureLod(en,R2,r*5.5).rgb*ev+c*a*.4;}
float so=clamp(pow(nv+ao,ag*2.)-1.+ao,0.,1.);
vec3 o;float al2=al;
if(ve>0.){o=sc+re*(Fe+.02);al2=al+.5*pow(1.-nv,4.);}
else{o=kd*(di+am*ao)+sc+re*Fe*so+k*em+lu;}
float f=exp(-max(0.,length(cameraPosition-P)-10.)*.03);o*=f;
gl_FragColor=vec4(clamp(o,0.,40.),al2);
#include <colorspace_fragment>
}`;

const blanc = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
blanc.needsUpdate = true;

export type Reglage = {
  /** Brillance : 0 mat, 1 verni. Au-dessus de 1, c'est du métal. */
  brillance?: number;
  /** Lumière propre de l'objet. */
  lueur?: number;
  motif?: number;
  texture?: THREE.Texture;
  opacite?: number;
  double?: boolean;
  metal?: boolean;
  /** Du verre : on voit surtout ses reflets. */
  verre?: boolean;
  /** Force du reflet, pour le sol. */
  miroir?: number;
};

export type Matiere = THREE.ShaderMaterial;

// Une « palette » crée les matières d'une salle et réutilise celles déjà faites.
export function palette(ec: Eclairage, parDefaut: Record<string, number> = {}) {
  const faites = new Map<string, Matiere>();
  grain ??= imageDeGrain();
  const gr = grain;
  return (couleur: string, r: Reglage = {}): Matiere => {
    const cle = `${couleur}${JSON.stringify({ ...r, texture: r.texture?.uuid })}`;
    const deja = faites.get(cle);
    if (deja) return deja;
    const brillance = r.brillance ?? 0.15;
    const metal = r.metal ?? brillance > 0.95;
    const m = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: !!r.verre || (r.opacite ?? 1) < 1,
      premultipliedAlpha: !!r.verre,
      depthWrite: !r.verre,
      side: r.double ? THREE.DoubleSide : THREE.FrontSide,
      uniforms: {
        ...ec,
        ...MIROIR,
        b: { value: new THREE.Color(couleur) },
        e: { value: r.lueur ?? 0 },
        ru: { value: r.verre ? 0.05 : metal ? 0.3 : Math.max(0.12, 0.8 - 0.62 * brillance) },
        me: { value: metal && !r.verre ? 1 : 0 },
        al: { value: r.opacite ?? 1 },
        mi: { value: r.miroir ?? 0 },
        ve: { value: r.verre ? 1 : 0 },
        mo: { value: r.motif ?? parDefaut[couleur] ?? MOTIF.uni },
        kt: { value: r.texture ? 1 : 0 },
        t: { value: r.texture ?? blanc },
        nz: { value: gr },
      },
    });
    faites.set(cle, m);
    return m;
  };
}

export type Palette = ReturnType<typeof palette>;

// Un halo rond de lumière.
export function halo(couleur: string, force = 0.3) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { c: { value: new THREE.Color(couleur) }, f: { value: 0 }, k: { value: force } },
    vertexShader: `varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform vec3 c;uniform float f,k;varying vec2 u;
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
    uniforms: { c: { value: new THREE.Color(couleur).lerp(new THREE.Color("#ffeed6"), 0.8) }, f: { value: 0 } },
    vertexShader: `varying vec3 p;varying vec3 n;varying vec3 v;
void main(){p=position;vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}`,
    fragmentShader: `uniform vec3 c;uniform float f;varying vec3 p;varying vec3 n;varying vec3 v;
void main(){float h=1.+p.y/4.6;float b=pow(abs(dot(n,v)),2.6);gl_FragColor=vec4(c,h*h*b*.05*f);}`,
  });
}
