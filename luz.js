// Renderizador: materiais com luz pré-calculada, céu, ciclo do dia e efeitos de imagem
if (THREE.ColorManagement) { THREE.ColorManagement.legacyMode = false; THREE.ColorManagement.enabled = true; }
const V3 = THREE.Vector3, Cor = THREE.Color, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), mist = (a, b, k) => a + (b - a) * k, suave = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const angDif = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), segue = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const CEL = matchMedia('(pointer:coarse)').matches, tela = document.getElementById('tela');
const render = new THREE.WebGLRenderer({canvas: tela, antialias: false, powerPreference: 'high-performance', stencil: false});
render.shadowMap.enabled = true; render.shadowMap.type = THREE.PCFSoftShadowMap; render.shadowMap.autoUpdate = false; render.toneMapping = THREE.NoToneMapping; render.outputEncoding = THREE.LinearEncoding; render.autoClear = false;
const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(70, 1, .02, 260); cena.add(cam); cena.fog = new THREE.FogExp2('#c08a9a', .009);
// valores compartilhados por todos os materiais
const U = {uT: {value: 0}, uCeu: {value: new Cor()}, uChao: {value: new Cor()}, uLamp: {value: 1}, uVento: {value: .5}, uMolhado: {value: 0}, uSolDir: {value: new V3(0, 1, 0)}, uSolCor: {value: new Cor()}, uHor: {value: new Cor()}, uZen: {value: new Cor()}, uNoite: {value: 0}, uEu: {value: new V3()}};
const RUIDO = `float hs(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float rd(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
/* Material padrão do jogo. tipo:
   'mundo' = malha parada com luz assada por vértice; 'ator' = personagem, com a luz do lugar em uLuz; 'planta' = balança com o vento */
function material(op, tipo, extra = {}) {
  const m = new THREE.MeshStandardMaterial({roughness: .85, metalness: 0, ...op}); m.userData.u = {...U, ...(extra.u || {})};
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.userData.u); const ator = tipo === 'ator', planta = tipo === 'planta';
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      ${ator ? 'attribute float aspero;attribute float masc;varying float vAsp;varying float vMasc;' : 'attribute vec4 luz;varying vec4 vLuz;'} varying vec3 vMun;varying vec3 vNm;uniform float uT,uVento; ${extra.vDecl || ''}`)
      .replace('#include <project_vertex>', `${planta ? `{vec4 w0=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      w0=instanceMatrix*w0;
      #endif
      w0=modelMatrix*w0;float bal=${extra.bal || 'clamp(transformed.y*.25,0.,1.)'};transformed.x+=(sin(uT*1.7+w0.x*.6+w0.z*.4)*.05+sin(uT*4.3+w0.x*3.+w0.y*2.)*.018)*bal*(.4+uVento*1.6);transformed.z+=cos(uT*1.4+w0.z*.7)*.04*bal*(.4+uVento*1.6);}` : ''} ${extra.vPos || ''}
      #include <project_vertex>
      vec4 wq=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      wq=instanceMatrix*wq;
      #endif
      vMun=(modelMatrix*wq).xyz;
      #ifdef USE_INSTANCING
      vNm=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal);
      #else
      vNm=normalize(mat3(modelMatrix)*objectNormal);
      #endif
      ${ator ? 'vAsp=aspero;vMasc=masc;' : 'vLuz=luz;'}`);
    if (planta) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      ${ator ? 'varying float vAsp;varying float vMasc;uniform vec4 uLuz;uniform float uSangue;uniform vec3 uBrilho;' : 'varying vec4 vLuz;'} varying vec3 vMun;varying vec3 vNm;uniform vec3 uCeu,uChao,uSolCor,uSolDir;uniform float uLamp,uT,uMolhado,uNoite;${extra.fDecl || ''}\n${RUIDO}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${extra.cor || (ator ? '' : 'diffuseColor.rgb*=.9+.2*rd(vMun*1.7)*(.6+.8*rd(vMun*7.));')}
        ${ator ? 'float cheio=vMasc*uSangue;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.012,.02),cheio*.9);' : ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${ator ? 'roughnessFactor=mix(vAsp,.12,cheio*.8);' : `float molh=uMolhado*smoothstep(.35,.9,vNm.y)*smoothstep(.55,.95,vLuz.x);roughnessFactor=mix(roughnessFactor,.12+.25*rd(vMun*vec3(1.3,0.,1.3)),molh);diffuseColor.rgb*=1.-.42*molh;`}${extra.asp || ''}`)
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, geometry, directLight );', `getDirectionalLightInfo( directionalLight, geometry, directLight ); directLight.color *= smoothstep(.12,.5,${ator ? 'uLuz.x' : 'vLuz.x'});`))
      .replace('#include <lights_fragment_maps>', `
        vec4 Lz=${ator ? 'uLuz' : 'vLuz'}; vec3 nW=normalize(inverseTransformDirection(geometry.normal,viewMatrix)); float vis=Lz.x*Lz.x;
        vec3 amb=mix(uChao,uCeu,nW.y*.5+.5)*vis+Lz.yzw*Lz.yzw*3.7*uLamp*${ator ? '(.72+.4*nW.y)' : '1.'}+vec3(.05,.045,.06);
        irradiance+=amb*PI; float lumA=dot(amb,vec3(.3,.5,.2));
        #if defined(USE_ENVMAP) && defined(STANDARD)
          radiance+=getIBLRadiance(geometry.viewDir,geometry.normal,material.roughness)*mix(.12,1.,vis)*(.35+.65*clamp(lumA*1.5,0.,1.))+Lz.yzw*Lz.yzw*uLamp*pow(clamp(reflect(-geometry.viewDir,geometry.normal).y*.5+.5,0.,1.),mix(14.,2.,material.roughness))*.8;
        #endif`)
      .replace('#include <output_fragment>', `${ator ? `float bd=pow(1.-clamp(dot(geometry.normal,geometry.viewDir),0.,1.),3.);outgoingLight+=diffuseColor.rgb*bd*(uCeu*vis*.32+Lz.yzw*Lz.yzw*.7*uLamp+.02);outgoingLight+=vec3(.5,.02,.02)*cheio*.35;outgoingLight+=uBrilho*(bd+.15);` : ''}${planta ? 'outgoingLight+=diffuseColor.rgb*uSolCor*pow(clamp(dot(-geometry.viewDir,normalize((viewMatrix*vec4(uSolDir,0.)).xyz)),0.,1.),3.)*.35*vLuz.x;' : ''}${extra.fim || ''}\n#include <output_fragment>`);
  };
  m.customProgramCacheKey = () => tipo + JSON.stringify([extra.vDecl, extra.vPos, extra.fDecl, extra.cor, extra.asp, extra.fim, extra.bal]); return m;
}
// ---------- céu ----------
const ceu = new THREE.Mesh(new THREE.SphereGeometry(200, 40, 24), new THREE.ShaderMaterial({side: 1, depthWrite: false, fog: false, uniforms: {...U}, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader: `varying vec3 d;uniform vec3 uHor,uZen,uSolDir,uSolCor;uniform float uT,uNoite,uMolhado;${RUIDO} float nu(vec3 p){return rd(p)*.5+rd(p*2.1)*.26+rd(p*4.3)*.14+rd(p*9.)*.1;}
  void main(){vec3 v=normalize(d);float h=max(v.y,0.);vec3 c=mix(uHor,uZen,pow(smoothstep(0.,.62,h),.62));float s=max(dot(v,uSolDir),0.);c+=uSolCor*(pow(s,6.)*.12+pow(s,60.)*.35)*(1.-uNoite*.8);
  c+=mix(vec3(1.,.75,.45)*5.,vec3(.95,.97,1.)*1.6,uNoite)*smoothstep(mix(.9993,.9988,uNoite),mix(.9997,.9991,uNoite),s)*(uNoite>.5?.75+.25*rd(v*60.):1.);
  vec3 q=vec3(v.xz/(h+.16),uT*.012);float n=nu(q*1.15+vec3(uT*.01,0.,0.));float cb=smoothstep(mix(.52,.3,uMolhado),mix(.78,.6,uMolhado),n)*smoothstep(.02,.2,h);float lz=nu(q*1.15+vec3(uSolDir.x,uSolDir.z,0.)*.18);vec3 cl=mix(uZen*.55+uHor*.25,uHor*.8+uSolCor*.38,clamp(.5+(n-lz)*4.,0.,1.));c=mix(c,cl*(1.-uMolhado*.45),cb*.85);
  vec3 g=floor(v*170.);float st=step(.9972,hs(g))*smoothstep(.1,.4,h)*uNoite*(1.-cb);c+=st*(.5+.5*sin(uT*3.+hs(g+3.)*40.));gl_FragColor=vec4(c,1.);}`}));
ceu.frustumCulled = false; ceu.renderOrder = -10; cena.add(ceu);
const sol = new THREE.DirectionalLight('#fff', 1); sol.castShadow = true; sol.shadow.mapSize.set(CEL ? 768 : 1536, CEL ? 1024 : 2048); const SR = 15; Object.assign(sol.shadow.camera, {left: -SR, right: SR, top: SR, bottom: -SR, near: 1, far: 80}); sol.shadow.bias = -.0006; sol.shadow.normalBias = .035; sol.shadow.radius = 2.2; cena.add(sol, sol.target);
// ciclo do dia: hora 0..24. Cada linha: hora, horizonte, zênite, ambiente do céu, ambiente do chão, sol, força do sol, noite
const HORAS = [[0, '#1c2350', '#070a22', '#5a68b0', '#2a3050', '#9fb4ff', .85, 1], [4.6, '#2a2c5c', '#0a0e2c', '#5f6cb4', '#2c3252', '#9fb4ff', .75, 1], [5.8, '#ff9a72', '#3f5aa8', '#8a86b8', '#4a3c46', '#ffb07a', 1.1, .15], [7.5, '#ffd9a8', '#4f9ae0', '#a9c4ea', '#6a6456', '#ffd9a0', 2.4, 0], [12, '#cfe8f7', '#2f86dc', '#b4d2f2', '#7d7a62', '#fff0d2', 2.9, 0], [16, '#ffe0ac', '#4a90d8', '#b2c6e6', '#77684f', '#ffdc9a', 2.7, 0], [17.6, '#ff9a58', '#6a5fb4', '#a48fc4', '#6a4a42', '#ff9f52', 2.3, 0], [18.5, '#ff6e5a', '#3b3484', '#7a68b0', '#432f40', '#ff7a48', 1.1, .3], [19.4, '#5a3a78', '#141440', '#646cb4', '#2e3054', '#9fb4ff', .7, .95], [24, '#1c2350', '#070a22', '#5a68b0', '#2a3050', '#9fb4ff', .85, 1]].map(l => l.map((v, i) => i > 0 && i < 6 ? new Cor(v) : v));
const DIA = {hora: 17.4, chuva: 0, escuro: 0, raio: 0};
function aplicaHora() {
  const h = ((DIA.hora % 24) + 24) % 24; let i = 0; while (HORAS[i + 1][0] <= h) i++; const a = HORAS[i], b = HORAS[i + 1], k = (h - a[0]) / (b[0] - a[0]), c = j => a[j].clone().lerp(b[j], k), n = j => mist(a[j], b[j], k), ch = DIA.chuva, cinza = v => { const l = v.r * .3 + v.g * .5 + v.b * .2; return v.lerp(new Cor(l * .8, l * .86, l), ch * .54).multiplyScalar(1 - ch * .22); };
  U.uHor.value.copy(cinza(c(1))); U.uZen.value.copy(cinza(c(2))); U.uCeu.value.copy(cinza(c(3))).multiplyScalar(1.75); U.uChao.value.copy(cinza(c(4))).multiplyScalar(1.7); const no = U.uNoite.value = n(7), f = n(6) * (1 - ch * .8); const cs = c(5); U.uSolCor.value.copy(cs).multiplyScalar(f * .4); sol.color.copy(cs); sol.intensity = f; if (DIA.raio > 0) { U.uCeu.value.addScalar(DIA.raio * 1.6); U.uHor.value.addScalar(DIA.raio * .7); }
  const lua = no > .5, ang = lua ? ((h + 24 - 18.5) % 24 / 11.5) * Math.PI : clamp((h - 5.3) / 13.6, .02, .98) * Math.PI; U.uSolDir.value.set(-Math.cos(ang), Math.max(.13, Math.sin(ang)) * (lua ? .8 : 1), .55).normalize(); cena.fog.color.copy(U.uHor.value).lerp(U.uZen.value, .3).lerp(U.uCeu.value, .15); cena.fog.density = .0075 + ch * .012 + no * .002; U.uMolhado.value = DIA.molhado || 0; U.uLamp.value = DIA.lampada = (DIA.apagao ? .02 : 1) * mist(.85, 1.3, no);
  expo.value = mist(.89, 1.35, no);
}
// ---------- efeitos de imagem: oclusão, brilho, cor e vinheta ----------
const expo = {value: 1.05}, FX = {dano: 0, veneno: 0, vel: 0, agua: 0, sangue: 0, borrao: 0};
const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const camQ = new THREE.Camera(), cenaQ = new THREE.Scene(), qd = new THREE.Mesh(tri); qd.frustumCulled = false; cenaQ.add(qd);
const passe = (f, u, d = {}) => new THREE.ShaderMaterial({uniforms: u, defines: d, depthTest: false, depthWrite: false, fog: false, vertexShader: 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;' + f});
const alvo = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, {type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false, ...o});
const RT = {}; const tx = () => ({value: null});
const pAO = passe(`uniform sampler2D tD;uniform mat4 pI;uniform vec2 px;uniform float prX,prY;float hs(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
  vec3 ps(vec2 u){float z=texture2D(tD,u).x;vec4 p=pI*vec4(vec3(u,z)*2.-1.,1.);return p.xyz/p.w;}
  void main(){vec3 p=ps(v);if(-p.z>60.){gl_FragColor=vec4(1.);return;}vec3 a=ps(v+vec2(px.x,0.))-p,b=p-ps(v-vec2(px.x,0.)),c=ps(v+vec2(0.,px.y))-p,d=p-ps(v-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
  float R=mix(.16,.55,smoothstep(.6,5.,-p.z)),r0=R*prY*.5/-p.z,o=0.,an=hs(gl_FragCoord.xy)*6.283;r0=min(r0,.12);for(int i=0;i<N;i++){float f=(float(i)+.5)/float(N),t=an+float(i)*2.399;vec2 u=v+vec2(cos(t)*prX/prY,sin(t))*r0*f;vec3 q=ps(u)-p;float l=length(q);o+=max(dot(n,q)/(l+1e-4)-.09,0.)*smoothstep(R*1.6,R*.3,l);}
  gl_FragColor=vec4(clamp(1.-o*2.1/float(N),0.,1.),-p.z*.02,0.,1.);}`, {tD: tx(), pI: {value: new THREE.Matrix4()}, px: {value: new THREE.Vector2()}, prX: {value: 1}, prY: {value: 1}}, {N: 12});
const pBor = passe(`uniform sampler2D t;uniform vec2 d;void main(){vec2 c=texture2D(t,v).xy;float s=c.x,w=1.;for(int i=-3;i<=3;i++){if(i==0)continue;vec2 q=texture2D(t,v+d*float(i)).xy;float k=exp(-abs(q.y-c.y)*140.)*(1.-abs(float(i))*.18);s+=q.x*k;w+=k;}gl_FragColor=vec4(s/w,c.y,0.,1.);}`, {t: tx(), d: {value: new THREE.Vector2()}});
const pCla = passe(`uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);vec3 q=min(texture2D(t,v+o*px).rgb,vec3(12.));c+=q*max(0.,max(q.r,max(q.g,q.b))-.95)/(max(q.r,max(q.g,q.b))+.01);}gl_FragColor=vec4(c*.25,1.);}`, {t: tx(), px: {value: new THREE.Vector2()}});
const pDes = passe(`uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,v).rgb*4.;c+=texture2D(t,v+px).rgb+texture2D(t,v-px).rgb+texture2D(t,v+vec2(px.x,-px.y)).rgb+texture2D(t,v+vec2(-px.x,px.y)).rgb;gl_FragColor=vec4(c/8.,1.);}`, {t: tx(), px: {value: new THREE.Vector2()}});
const pSob = passe(`uniform sampler2D t,b;uniform vec2 px;void main(){vec3 c=vec3(0.);c+=texture2D(t,v+vec2(-px.x*2.,0.)).rgb+texture2D(t,v+vec2(px.x*2.,0.)).rgb+texture2D(t,v+vec2(0.,px.y*2.)).rgb+texture2D(t,v+vec2(0.,-px.y*2.)).rgb;c+=2.*(texture2D(t,v+px).rgb+texture2D(t,v-px).rgb+texture2D(t,v+vec2(px.x,-px.y)).rgb+texture2D(t,v+vec2(-px.x,px.y)).rgb);gl_FragColor=vec4(c/12.*.85+texture2D(b,v).rgb,1.);}`, {t: tx(), b: tx(), px: {value: new THREE.Vector2()}});
const pFim = passe(`uniform sampler2D t,ao,bl;uniform float ex,dano,ven,vel,T,agua,temAO,san;uniform vec2 px;
  vec3 aces(vec3 x){x*=.58;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  vec3 le(vec2 u){vec3 c=texture2D(t,u).rgb;return c*(temAO>.5?mix(1.,texture2D(ao,u).x,.72):1.);}
  void main(){vec2 c=v-.5,u=v;if(agua>0.)u+=vec2(sin(v.y*18.+T*1.6),cos(v.x*16.+T*1.3))*.0035*agua;float r2=dot(c,c);float ab=(dano*.012+vel*.006)*r2*4.;vec3 k;
  #ifdef FXAA
  vec3 m=le(u);vec3 L=vec3(.3,.59,.11);float lM=dot(m,L)/(1.+dot(m,L)),a=0.,b=0.,d=0.,e=0.;vec3 A=le(u+vec2(-1.,-1.)*px*.5),B=le(u+vec2(1.,-1.)*px*.5),D=le(u+vec2(-1.,1.)*px*.5),E=le(u+vec2(1.,1.)*px*.5);a=dot(A,L)/(1.+dot(A,L));b=dot(B,L)/(1.+dot(B,L));d=dot(D,L)/(1.+dot(D,L));e=dot(E,L)/(1.+dot(E,L));float mi=min(lM,min(min(a,b),min(d,e))),ma=max(lM,max(max(a,b),max(d,e)));if(ma-mi>max(.03,ma*.1)){vec2 q=vec2(-((a+b)-(d+e)),(a+d)-(b+e));q=clamp(q/(min(abs(q.x),abs(q.y))+max((a+b+d+e)*.03,.004)),-6.,6.)*px;k=.5*(le(u+q*-.17)+le(u+q*.17));}else k=m;
  #else
  k=le(u);
  #endif
  if(ab>.0004){k.r=le(u+c*ab).r;k.b=le(u-c*ab).b;}
  if(vel>.05){vec3 s=k;for(int i=1;i<6;i++)s+=le(u-c*float(i)*.012*vel);k=mix(k,s/6.,smoothstep(.02,.2,r2));}
  k+=texture2D(bl,u).rgb*.085;k*=ex;k=mix(k,k*vec3(.35,1.05,.92)+vec3(0.,.03,.03),agua*.65);k=aces(k);
  float l=dot(k,vec3(.3,.59,.11));k=mix(vec3(l),k,.98);k=mix(k,k*k*(3.-2.*k),.08);k+=vec3(.012,.004,-.01)*(1.-l);k*=1.-r2*mix(.42,1.,agua);
  k=mix(k,vec3(.62,.01,.03)*(.4+l),clamp(dano*smoothstep(.05,.42,r2)*1.5,0.,.9));k=mix(k,vec3(.55,.85,.25)*(.35+l),ven*smoothstep(.02,.4,r2)*.8);k=mix(k,vec3(l*.9),san*.75);
  k=pow(k,vec3(1./2.2));k+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+T)*43758.5)-.5)*.012;gl_FragColor=vec4(k,1.);}`, {t: tx(), ao: tx(), bl: tx(), ex: expo, dano: {value: 0}, ven: {value: 0}, vel: {value: 0}, T: U.uT, agua: {value: 0}, temAO: {value: 0}, san: {value: 0}, px: {value: new THREE.Vector2()}}, {FXAA: 1});
// placa integrada ou celular já começa mais leve
const FRACA = (() => { try { const g = render.getContext(), d = g.getExtension('WEBGL_debug_renderer_info'); return CEL || /intel|uhd|iris|radeon\(tm\) graphics|vega \d|swiftshader/i.test(d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : ''); } catch { return CEL; } })();
const QUAL = {pr: CEL ? 1.15 : 1.5, ao: !CEL, niveis: CEL ? 3 : 5, sombra: true};
function tamanho() {
  const w = innerWidth, h = innerHeight; render.setPixelRatio(1); render.setSize(w, h, false); const pr = Math.min(devicePixelRatio, QUAL.pr, Math.sqrt((QUAL.max || 1.5e6) / (w * h))), W = Math.max(2, w * pr | 0), H = Math.max(2, h * pr | 0); render.setPixelRatio(1); render.setSize(W, H, false); tela.style.width = '100%'; tela.style.height = '100%';
  for (const k in RT) [].concat(RT[k]).forEach(r => r.dispose()); RT.c = alvo(W, H, {depthBuffer: true, samples: 0}); RT.c.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); const a2 = CEL ? .5 : .6; RT.a = alvo(W * a2 | 0, H * a2 | 0); RT.b = alvo(W * a2 | 0, H * a2 | 0); RT.n = []; RT.m = []; for (let i = 0; i < QUAL.niveis; i++) { RT.n.push(alvo(Math.max(2, W >> (i + 1)), Math.max(2, H >> (i + 1)))); RT.m.push(alvo(Math.max(2, W >> (i + 1)), Math.max(2, H >> (i + 1)))); }
  cam.aspect = w / h; cam.updateProjectionMatrix(); pAO.uniforms.px.value.set(1 / W, 1 / H); pFim.uniforms.px.value.set(1 / W, 1 / H);
}
const vai = (p, a) => { qd.material = p; render.setRenderTarget(a); render.render(cenaQ, camQ); };
function desenha() {
  render.setRenderTarget(RT.c); render.clear(); render.render(cena, cam); const ao = QUAL.ao;
  if (ao) { const u = pAO.uniforms; u.tD.value = RT.c.depthTexture; u.pI.value.copy(cam.projectionMatrixInverse); u.prX.value = cam.projectionMatrix.elements[0]; u.prY.value = cam.projectionMatrix.elements[5]; vai(pAO, RT.a); pBor.uniforms.t.value = RT.a.texture; pBor.uniforms.d.value.set(1.3 / RT.a.width, 0); vai(pBor, RT.b); pBor.uniforms.t.value = RT.b.texture; pBor.uniforms.d.value.set(0, 1.3 / RT.a.height); vai(pBor, RT.a); }
  const n = RT.n, m = RT.m, k = n.length; pCla.uniforms.t.value = RT.c.texture; pCla.uniforms.px.value.set(.5 / n[0].width, .5 / n[0].height); vai(pCla, n[0]); for (let i = 1; i < k; i++) { pDes.uniforms.t.value = n[i - 1].texture; pDes.uniforms.px.value.set(.5 / n[i].width, .5 / n[i].height); vai(pDes, n[i]); } let u = n[k - 1]; for (let i = k - 2; i >= 0; i--) { pSob.uniforms.t.value = u.texture; pSob.uniforms.b.value = n[i].texture; pSob.uniforms.px.value.set(.5 / u.width, .5 / u.height); vai(pSob, m[i]); u = m[i]; }
  const f = pFim.uniforms; f.t.value = RT.c.texture; f.ao.value = RT.a.texture; f.temAO.value = ao ? 1 : 0; f.bl.value = u.texture; f.dano.value = FX.dano; f.ven.value = FX.veneno; f.vel.value = FX.vel; f.agua.value = FX.agua; f.san.value = FX.cinza || 0; vai(pFim, null);
}
// reflexos do ambiente, refeitos quando a luz muda bastante
const pmrem = new THREE.PMREMGenerator(render), cenaCeu = new THREE.Scene(); let ambRT = null, ambHora = -9;
function reflexos() { const k = DIA.hora + DIA.chuva * 3; if (Math.abs(k - ambHora) < .35) return; ambHora = k; cena.remove(ceu); cenaCeu.add(ceu); const v = render.getRenderTarget(), r = pmrem.fromScene(cenaCeu, .02, .1, 250); render.setRenderTarget(v); cena.add(ceu); if (ambRT) ambRT.dispose(); ambRT = r; cena.environment = r.texture; }
