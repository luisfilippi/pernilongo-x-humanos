// Casa, rua, praça, terreno, bar e quadra. As peças viram poucas malhas e recebem a luz pré-calculada de luz.json
const solidos = [], mats = {}, carga = new THREE.TextureLoader(), texs = [];
const tx2 = (n, cor) => { const t = carga.load('tex/' + n); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (cor) t.encoding = THREE.sRGBEncoding; t.anisotropy = CEL ? 2 : 8; texs.push(t); return t; };
// material com textura; lado = metros que uma repetição cobre
function ladrilhos(nome){
  const t=texC(128,1,1,(g,s)=>{
    g.fillStyle='#ffebc7';g.fillRect(0,0,s,s);
    const tons=nome==='caquinho'?['#efa682','#f8c39d']:['#ece5d0','#a6d9cd'];
    for(let i=0;i<4;i++){
      g.fillStyle=tons[i===0||i===3?0:1];
      g.fillRect((i%2)*64+1,(i>>1)*64+1,62,62);
    }
  });
  t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;
}
const texM = (n, lado, o = {}, extra = {}) => { const m = material({map: n==='caquinho' || n==='ladrilho' ? ladrilhos(n) : tx2(n + '.jpg', 1), normalMap:null, normalScale: new THREE.Vector2(o.relevo || 1, o.relevo || 1), roughness: Math.max(.62,o.r || .8), vertexColors: !!o.vc, side: o.lados || 0}, 'mundo', extra); m.userData.lado = lado; return m; };
const VAR = 'diffuseColor.rgb*=.78+.42*rd(vMun*.55);';
const taco = texM('taco', 1.7, {r: .38, relevo: .7}, {asp: 'roughnessFactor+=.25*rd(vMun*5.)-.1;'}), ladrilho = texM('ladrilho', 1.3, {r: .3, relevo: .5}, {asp: 'roughnessFactor+=.3*rd(vMun*3.)-.1;'}), caquinho = texM('caquinho', 1.5, {r: .45}), grama = texM('grama', 2.6, {r: .95}, {cor: VAR + 'diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.35,1.12,.6),smoothstep(.55,.85,rd(vMun*.33+7.)));'}), asfalto = texM('asfalto', 2.4, {r: .82}, {cor: VAR + 'diffuseColor.rgb*=1.-.35*smoothstep(.62,.7,rd(vMun*vec3(.8,1.,1.6)+3.));'}), calcada = texM('calcada', 1.75, {r: .7}), terra = texM('terra', 3, {r: .95}, {cor: VAR + 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.27,.07),.75*smoothstep(.56,.72,rd(vMun*.6+3.)));'});
const mPar = texM('reboco', 2.2, {r: .92, vc: 1, relevo: .8}, {cor: 'float inf=smoothstep(.35,0.,vMun.y)*rd(vMun*vec3(4.,2.,4.));diffuseColor.rgb*=1.-.28*inf;diffuseColor.rgb*=1.-.13*smoothstep(.5,.9,rd(vMun*vec3(6.,.5,6.)))*smoothstep(1.2,2.8,vMun.y);'}), mMad = texM('madeira', 1.1, {r: .55, vc: 1, relevo: .8}), mAzu = texM('azulejo', .8, {r: .18, vc: 1, relevo: .7});
const MADEIRA = new Set(['#7a4a2e', '#a8683a', '#b5713d', '#8a5535', '#94603c', '#6a3f27', '#a8794c', '#7a3f28', '#5a2f20', '#d9b48a', '#a9793f', '#b98a5a', '#6b4a35']);
const mat = (c, o) => { const k = c + JSON.stringify(o || 0); return mats[k] || (mats[k] = material({color: c, ...o}, 'mundo')); }, mPorCor = {}, comCor = (base, c) => { const k = base.uuid + c; if (!mPorCor[k]) { mPorCor[k] = {base, color: new Cor(c)}; } return mPorCor[k]; };
function texC(tam, rx, ry, f) { const c = document.createElement('canvas'); c.width = c.height = tam; f(c.getContext('2d'), tam); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; }
let OX = 0, SX = 1; const X = x => OX + SX * x;
// cada peça vira {geometria, matriz, material, cor}; a fusão acontece no fim
const pecas = [], din = o => { o.userData.din = true; return o; };
function por(g, m, x, y, z, pai = cena, sombra = true) { if (pai === cena) x = X(x); if (typeof m === 'string') m = MADEIRA.has(m) ? comCor(mMad, m) : mat(m); const o = new THREE.Mesh(g, m.base ? mPar : m); o.userData.mm = m; o.position.set(x, y, z); o.castShadow = o.receiveShadow = sombra; pai.add(o); return o; }
// caixa com quinas arredondadas e faces divididas (para a luz assada ter onde morar)
function gCaixa(w, h, d, b, seg = .55) { const P = [], N = [], I = [], H = [w / 2, h / 2, d / 2], nq = v => Math.max(1, Math.ceil(v / seg - .001)); const dim = [w, h, d], face = (ax, s) => { const u = (ax + 1) % 3, v = (ax + 2) % 3, nu = nq(dim[u] - 2 * b), nv = nq(dim[v] - 2 * b), o = P.length / 3; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const p = [0, 0, 0], n = [0, 0, 0]; p[ax] = s * H[ax]; p[u] = -H[u] + b + (dim[u] - 2 * b) * i / nu; p[v] = -H[v] + b + (dim[v] - 2 * b) * j / nv; n[ax] = 1.6 * s; if (b > .004) { if (i === 0) n[u] = -.62; if (i === nu) n[u] = .62; if (j === 0) n[v] = -.62; if (j === nv) n[v] = .62; } const l = Math.hypot(...n); P.push(...p); N.push(n[0] / l, n[1] / l, n[2] / l); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = o + i * (nv + 1) + j, c = a + nv + 1; s > 0 ? I.push(a, c, a + 1, c, c + 1, a + 1) : I.push(a, a + 1, c, c, a + 1, c + 1); } return {o, nu, nv, u, v}; };
  const F = {}; for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) F[ax + ',' + s] = face(ax, s);
  if (b > .004) { const at = (f, i, j) => f.o + i * (f.nv + 1) + j, tri = (a, c, e) => { const q = k => [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]], A = q(a), B = q(c), C = q(e), n = [(B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]), (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]), (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])], m = [A[0] + B[0] + C[0], A[1] + B[1] + C[1], A[2] + B[2] + C[2]]; n[0] * m[0] + n[1] * m[1] + n[2] * m[2] > 0 ? I.push(a, c, e) : I.push(a, e, c); };
    for (let ax = 0; ax < 3; ax++) { const u = (ax + 1) % 3, v = (ax + 2) % 3; for (const s of [-1, 1]) for (const q of [-1, 1]) { const f = F[ax + ',' + s], g = F[u + ',' + q], n = f.nv, i = q > 0 ? f.nu : 0, j = s > 0 ? g.nv : 0; /* aresta ao longo de v */ for (let k = 0; k < n; k++) { const a = at(f, i, k), b2 = at(f, i, k + 1), c = at(g, k, j), d2 = at(g, k + 1, j); tri(a, b2, c); tri(b2, d2, c); } } }
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) { const fx = F['0,' + sx], fy = F['1,' + sy], fz = F['2,' + sz]; tri(at(fx, sy > 0 ? fx.nu : 0, sz > 0 ? fx.nv : 0), at(fy, sz > 0 ? fy.nu : 0, sx > 0 ? fy.nv : 0), at(fz, sx > 0 ? fz.nu : 0, sy > 0 ? fz.nv : 0)); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; }
const caixa = (x, y, z, w, h, d, c, solido = true, pai, b) => { if (solido) solidoB(x, y, z, w, h, d); const m = Math.min(w, h, d); return por(gCaixa(w, h, d, b ?? Math.min(.094, m * .32)), c, x, y, z, pai); };
const cil = (x, y, z, r1, r2, h, c, pai, n = 18) => por(new THREE.CylinderGeometry(r1, r2, h, r1 < .03 ? 5 : n, Math.max(1, Math.ceil(h / .6))), c, x, y, z, pai);
const bola = (x, y, z, r, c, pai, sx = 1, sy = 1, sz = 1) => { const o = por(new THREE.SphereGeometry(r, r < .06 ? 8 : r < .2 ? 14 : 22, r < .06 ? 6 : r < .2 ? 10 : 15), c, x, y, z, pai); o.scale.set(sx, sy, sz); return o; };
function solidoB(x, y, z, w, h, d) { x = X(x); solidos.push([x-w/2, y-h/2, z-d/2, x+w/2, y+h/2, z+d/2]); }
const solido = solidoB;
const piso = (x0, x1, z0, z1, m, y = 0) => { const w = x1 - x0, d = z1 - z0, q = Math.max(w, d) > 100 ? 8 : .5, o = por(new THREE.PlaneGeometry(w, d, Math.max(1, Math.ceil(w / q - .001)), Math.max(1, Math.ceil(d / q - .001))), m, (x0 + x1) / 2, y, (z0 + z1) / 2); o.rotation.x = -Math.PI / 2; o.castShadow = false; return o; };
const ALT = 2.8, ESP = .16;
// parede com vãos: eixo 'x' corre em x com z fixo
function parede(eixo, fixo, a, b, cor, vaos = [], alt = ALT, esp = ESP) {
  const seg = (u0, u1, y0, y1) => { if (u1 - u0 < .01 || y1 - y0 < .01) return; const c = (u0 + u1) / 2, w = u1 - u0; const mc = comCor(mPar, cor); eixo === 'x' ? caixa(c, (y0 + y1) / 2, fixo, w, y1 - y0, esp, mc, true, undefined, 0) : caixa(fixo, (y0 + y1) / 2, c, esp, y1 - y0, w, mc, true, undefined, 0); if (y0 === 0 && alt === ALT) for (const s of [-1, 1]) { const q = fixo + s * (esp / 2 + .012); eixo === 'x' ? caixa(c, .06, q, w, .12, .024, '#fff6e2', false) : caixa(q, .06, c, .024, .12, w, '#fff6e2', false); } };
  let u = a; for (const [c, w, y0, y1] of vaos.sort((p, q) => p[0] - q[0])) { seg(u, c - w / 2, 0, alt); seg(c - w / 2, c + w / 2, 0, y0); seg(c - w / 2, c + w / 2, y1, alt); u = c + w / 2;
    const m = '#fff0d8', e = esp + .06; [[-w / 2, 0], [w / 2, 0]].forEach(([d]) => eixo === 'x' ? caixa(c + d, (y0 + y1) / 2, fixo, .07, y1 - y0, e, m, false) : caixa(fixo, (y0 + y1) / 2, c + d, e, y1 - y0, .07, m, false)); eixo === 'x' ? caixa(c, y1, fixo, w + .07, .07, e, m, false) : caixa(fixo, y1, c, e, .07, w + .07, m, false); if (y0) eixo === 'x' ? caixa(c, y0, fixo, w + .2, .06, e + .12, m, false) : 0; }
  seg(u, b, 0, alt);
}
const porta = (c, w = 1.2) => [c, w, 0, 2.15], janela = c => [c, 1.5, .95, 2.05];
// casas
const LAMP = [], mTv = new THREE.MeshBasicMaterial({color: '#7fd4ff'}), lum = c => mats['L' + c] || (mats['L' + c] = Object.assign(new THREE.MeshBasicMaterial({color: new Cor(c).multiplyScalar(2.6), side: 2}), {userData: {luz: 1}})), tvs = [];
const mTelha = texM('telha', 0, {r: .8, vc: 1, lados: 2});
const lisa = (cor, r = .3, mt = 0) => mat(cor, {roughness: r, metalness: mt}), FLOR = [], ARV = [];
// plantas viram instâncias que balançam no vento
const planta = (x, y, z, n, h, cor) => FLOR.push({x: X(x), y, z, n, h, cor});
function varandaChibi(casa) {
  const [verde,claro,rosa]=[['#268d89','#62cfb5','#ef5860'],['#b54d66','#ff9973','#edac37'],['#7053a1','#bb91df','#459d99']][CASAS.indexOf(casa)], nata='#fff0ce';
  const p=(c,x,y,z,a,b=a,h=a,rz=0,rx=0)=>{
    const o=por(new THREE.SphereGeometry(1,a<.12?6:10,a<.12?4:6),c,x,y,z);
    o.scale.set(a,b,h);o.rotation.set(rx,0,rz*SX);
  };
  const b=(c,x,y,z,a,b,h,rz=0,rx=0)=>caixa(x,y,z,2*a,2*b,2*h,c,false,undefined,0).rotation.set(rx,0,rz*SX);
    for(const x of [-6.4,-.9,3.3]){
      for(const s of [-1,1]){
        const j=x+s*.985;
        b(verde,j,1.5,6.128,.188,.56,.052);
        for(let i=0;i<7;i++) b(claro,j,1.03+i*.153,6.19,.151,.052,.036,0,.25);
      }
      b('#bd6251',x,.78,6.2,.85,.13,.16);
      b('#ff9766',x,.88,6.2,.88,.057,.176);
      for(let i=0;i<13;i++){
        const a=x+(i-6)*.124,y=.957+.04*Math.sin(i*9);
        p(i%2?'#398053':'#7abb50',a,y,6.3,.116,.116,.106);
        if(i%2)continue;
        for(let j=0;j<5;j++){
          const t=j*1.2566;
          p([rosa,'#fff6dd','#ff9378'][i%3],a+.059*Math.sin(t),y+.076+.059*Math.cos(t),6.4,.044);
        }
        p('#ffbc2a',a,y+.076,6.43,.043);
      }
      for(let i=-4;i<=4;i++){
        const c=i%2?nata:rosa;
        b(c,x+i*.216,2.26,6.34,.109,.045,.34,0,.36);
        p(c,x+i*.216,2.12,6.645,.116,.112,.065);
      }
    }
    for(let i=0;i<59;i++)p(i%2?'#e16c51':'#cd5340',-8.41+i*.29,2.979,6.39,.171,.134,.36,0,.258);
    for(const s of [-1,1]){
      b(verde,-3.5+s*.652,1.1,6.129,.06,1.1,.056);
      const x=-3.5+s*1.04;
      p('#c75d4d',x,.21,6.45,.251,.262,.251);
      p('#fa8766',x,.337,6.45,.27,.081,.27);
      for(let i=-2;i<=2;i++)p(i%2?'#499d66':'#8cbd54',x+i*.103,.57,6.45+.06*Math.sin(i*5),.1,.34-.037*Math.abs(i),.125,-i*.41);
    }
    b(verde,-3.5,2.201,6.13,.72,.065,.059);
    b('#9d5340',-3.5,2.47,6.15,.44,.147,.064);
    for(const s of [-1,1]) p('#9d5340',-3.5+s*.44,2.47,6.15,.14,.147,.064);
    for(let i=0;i<5;i++)p(nata,-3.5+.086*Math.sin(i*1.257),2.47+.086*Math.cos(i*1.257),6.23,.057);
    p('#ffa82f',-3.5,2.47,6.267,.064);
    p(verde,-3.5,.014,6.62,.75,.014,.392);
    p(claro,-3.5,.024,6.62,.67,.014,.331);
    for(let i=-2;i<=2;i++)p(nata,-3.5+.19*i,.039,6.62,.045,.008,.045);
}

function interiores(casa) {
  const menta='#53b6a4',mel='#ffc450',creme='#fff0ce',rosa='#e75464',lilas='#8363b0';
  const detalhe=(x,y,z,w,h,d,c)=>caixa(x,y,z,w,h,d,c,false);
  // Sofá capitonê e almofadas com orelhas.
  for(let i=-1;i<=1;i++){
    const x=-6.4+i*.69;
    bola(x,.49,4.58,.38,casa.sofa[0],cena,1,.29,1.02);
    bola(x,.8,4.99,.39,casa.sofa[0],cena,1,.95,.38);
    bola(x,.85,4.84,.048,casa.sofa[1]);
    if(!i)continue;
    for(const s of [-1,1]){
      bola(x+s*.12,.928,4.59,.078,mel);
      bola(x+s*.058,.77,4.423,.023,'#432744');
    }
    bola(x,.757,4.57,.215,mel,cena,1,.96,.69);
    bola(x,.71,4.416,.021,rosa);
  }
  // Quadros de pôr do sol e estante.
  for(let i=0;i<3;i++){
    const z=1.1+i*1.63;
    detalhe(-7.89,1.66,z,.055,.93,1.18,creme);
    detalhe(-7.85,1.66,z,.035,.81,1.06,[menta,lilas,rosa][i]);
    bola(-7.824,1.81,z-.17,.15,mel,cena,.1,1,1);
    for(const s of [-1,1])bola(-7.81,1.43,z+.193*s,.28,s<0?'#2f7f86':'#87bc66',cena,.12,.59,1.13);
  }
  for(let i=0;i<3;i++)detalhe(.51,.24+i*.55,1,.21,.05,1.24,creme);
  for(let i=0;i<4;i++){
    const z=.8+i*1.04;
    detalhe(7.206,.456,z,.075,.744,.97,i===1?'#463747':menta);
    detalhe(7.157,.68,z,.052,.057,.36,mel);
    detalhe(7.737,1.99,z,.36,.71,.94,creme);
    bola(7.547,1.78,z+.266,.055,rosa);
  }
  for(const s of [-1,1]){
    cil(3.4+.54*s,.805,1.35,.19,.18,.028,menta);
    cil(3.4+.54*s,.824,1.35,.151,.15,.018,creme);
    cil(3.4+.54*s,.865,1.02,.064,.055,.149,rosa);
    bola(-6.6+.44*s,.734,-5.52,.351,creme,cena,1.07,.38,.63);
    bola(-6.6+.394*s,1.11,-5.813,.375,casa.colcha,cena,1.15,1,.32);
    detalhe(-2.7+.46*s,1.12,-5.269,.83,2.01,.04,casa.colcha);
    bola(-2.7+.15*s,1.1,-5.224,.066,mel);
    detalhe(1.55+s*.145,1.637,.96,.131,.143,.032,s<0?rosa:mel);
  }
  for(let i=0;i<5;i++)bola(-7.26+i*.33,.66,-4.39,.15,creme,cena,.65,.21,.65);
  for(let i=0;i<3;i++){
    cil(1.5+i*.175,.68,-5.792,.053,.063,.23,[menta,rosa,mel][i]);
    bola(7.45,.96+i*.094,-5.5,.25,[rosa,creme,menta][i],cena,1.16,.27,.78);
  }
  // Jardim vertical e bandeirinhas acima das passagens.
  for(let i=0;i<24;i++){
    const x=-7.51+i*.65,y=1.65+.13*Math.cos(i*.83);
    detalhe(x,y,14.93,.58,.054,.04,creme);
    if(Math.abs(x+3.2)>1.2)por(new THREE.ConeGeometry(.173,.284,4),[rosa,menta,mel,lilas][i%4],x,y-.146,14.88).rotation.z=Math.PI;
    if(i%3===0)planta(-7.71,.06,6.65+i*.32,5,.51,i%2?creme:rosa);
  }
}
function vidaNoBairro(){
  const cores=['#eb6381','#ffe6b0','#4dbaab','#ef9446','#9883c8'];
  for(let i=0;i<22;i++){
    const x=15.74+i*.5;
    bola(x,2.455,21.97,.26,i%2?cores[1]:cores[0],cena,1,.54,.56);
    if(i%2===0)bola(x,2.12+.12*Math.cos(i),23.25,.123,lum(cores[i%5]));
  }
  for(let i=0;i<15;i++){
    const x=15+i*.92;
    caixa(x,1.96,32.854,.85,.06,.24,'#8a5535',false);
    cil(x,2.135,32.78,.056,.066,.302,cores[i%5]);
    cil(x,2.32,32.78,.025,.03,.101,cores[i%5]);
  }
  // Quadro do balcão, guirlanda e bancos do bar.
  caixa(22,1.42,32.83,3.1,.93,.09,'#8a5535',false);
  caixa(22,1.42,32.77,2.96,.81,.05,'#254955',false);
  for(let i=0;i<3;i++){
    const z=25.34+i*1.67;
    cil(26.26,.31,z,.042,.125,.61,'#553758',cena,9);
    cil(26.26,.62,z,.235,.226,.085,cores[i],cena,14);
    bola(20.94+i*1.06,1.45,32.73,.224,cores[i],cena,1,.89,.18);
    bola(20.97+i*1.06,1.69,32.72,.086,'#7cc169',cena,1.4,.57,.25);
  }
  for(let i=0;i<16;i++){
    const y=2.574+.15*Math.cos(i*.77);
    const x=15.52+i*.85;
    caixa(x,y,32.79,.886,.022,.025,'#693b49',false,undefined,0);
    por(new THREE.ConeGeometry(.191,.339,4),cores[(i+2)%5],x,y-.157,32.72).rotation.z=Math.PI;
  }
  for(let i=0;i<38;i++){
    const x=-28.8+i*1.54;
    bola(x,1.07,47.91,.68,cores[i%5],cena,1.2,.54+(i%4)*.23,.147);
    if(i%2)planta(x,0,47.47,6,.5+i%3*.2,cores[(i+2)%5]);
    if(i<10)planta(-29.55,0,23+i*2.15,8,.73,cores[i%5]);
  }
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12,x=Math.cos(a)*3.68,z=32+Math.sin(a)*3.68;
    if(Math.abs(x)>1.1&&Math.abs(z-32)>1.32)planta(x,0,z,5,.39,cores[i%5]);
  }
  for(const x of [-3.2,3.2,-1.8]) {
    const z=x< -2?29:x>0?29.2:39.6;
    bola(x,.475,z,.674,cores[x>0?0:2],cena,1,.075,.29);
  }
}

CASAS.forEach(casa => { OX = casa.ox; SX = casa.sx; varandaChibi(casa); interiores(casa); const p = casa.p, sofa = casa.sofa, tA = k => casa.agua.includes(k);
piso(-8, 1, 0, 6, taco, .001); piso(-8, -1, -6, 0, taco, .001); piso(1, 8, 0, 6, ladrilho, .001); piso(-1, 3, -6, 0, ladrilho, .001); piso(3, 8, -6, 0, ladrilho, .001);
piso(-8, 8, 6, 9.2, caquinho); piso(-8, 8, 9.2, 15, grama); 

parede('x', 6, -8.08, 1, p[0], [porta(-3.5), janela(-6.4), janela(-.9)]); parede('x', 6, 1, 8.08, p[0], [porta(6), janela(3.3)]);
parede('z', -8, -6, 6, p[1]); parede('z', 8, -6, 6, p[2]); parede('x', -6, -8, 8, p[3]);
parede('x', 0, -8, -1, p[4], [porta(-4)]); parede('x', 0, -1, 3, '#d4f0ec', [porta(0)]); parede('x', 0, 3, 8, '#c6ecdf', [porta(5.5)]);
parede('z', 1, 0, 6, '#ffe6ae', [[3.2, 2.4, 0, 2.3]]); parede('z', -1, -6, 0, '#d6e8fa', [porta(-3)]); parede('z', 3, -6, 0, '#e4f4f0', [porta(-4)]);
caixa(0, ALT + .08, 0, 16.6, .16, 12.6, comCor(mPar, '#fbf1dc'), true, undefined, 0);
{ const g = new THREE.BufferGeometry(), a = 8.5, b = 6.5, y0 = ALT + .16, y1 = ALT + 1.9, v = [[-a, y0, b], [a, y0, b], [a, y1, 0], [-a, y1, 0], [a, y0, -b], [-a, y0, -b]], f = [[0, 1, 2], [0, 2, 3], [4, 5, 3], [4, 3, 2], [1, 4, 2], [5, 0, 3]], ps = [], uv = []; f.forEach((t, i) => t.forEach(k => { ps.push(...v[k]); uv.push(v[k][0] / 2.2, i < 4 ? Math.abs(v[k][2]) / 1.6 : v[k][1] / 1.6); })); g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); por(g, comCor(mTelha, p[5] === '#a8432e' ? '#ffffff' : p[5] === '#7d4a3a' ? '#e8d0c0' : '#ffe0d8'), 0, 0, 0); solido(0, ALT + .55, 0, 16.6, .9, 9); solido(0, ALT + 1.3, 0, 16.6, .9, 4); cil(5.6, ALT + 1.6, -2.4, .5, .45, .9, '#3f74c4', cena, 18); solido(5.6, ALT + 1.6, -2.4, .9, .9, .9); }
// muro do quintal
parede('z', -8, 6, 15, p[1], [], 1.9); parede('z', 8, 6, 15, p[1], [], 1.9); parede('x', 15, -8.08, 8.08, p[1], [[-3.2, 1.7, 0, 1.9]], 1.9);
// SALA
caixa(-6.4, .25, 4.7, 2.4, .5, .95, sofa[0]); caixa(-6.4, .72, 5.1, 2.4, .75, .28, sofa[1]); [-7.5, -5.3].forEach(x => caixa(x, .42, 4.7, .24, .62, .95, sofa[1])); [-6.95, -5.85].forEach(x => bola(x, .72, 4.82, .24, '#f3c14b', cena, 1, 1, .5));
['#2f7f86', '#f3c14b', '#c9445c', '#fff1d2', '#2f7f86'].forEach((k, i) => { const o = por(new THREE.CircleGeometry(1.2 - i * .23, 36), k, -6.4, .008 + i * .003, 2.55); o.rotation.x = -Math.PI / 2; o.castShadow = false; });
caixa(-6.4, .25, .35, 1.9, .5, .42, '#7a4a2e'); caixa(-6.4, .95, .28, 1.35, .8, .08, '#1c1720'); tvs.push(din(por(new THREE.PlaneGeometry(1.25, .7), mTv, -6.4, .95, .325, cena, false)));
caixa(.72, .95, 1, .36, 1.9, 1.2, '#7a4a2e'); for (let i = 0; i < 18; i++) caixa(.52, .42 + (i / 6 | 0) * .55, .55 + i % 6 * .17, .12, .3 + i % 3 * .05, .13, ['#e2513a', '#f3c14b', '#2f7f86', '#fff1d2', '#7c5aa6'][i % 5], false);
cil(.35, .04, 5.35, .4, .34, .07, '#b65a37'); cil(.35, .26, 5.35, .24, .17, .36, '#c96a42'); solido(.35, .25, 5.35, .4, .4, .4);
// COZINHA
caixa(7.62, .45, 2.4, .66, .9, 4.4, '#e9dcc0'); caixa(7.6, .92, 2.4, .74, .05, 4.44, '#5d5a66'); caixa(7.6, .5, 2.2, .72, .92, .8, '#f4f4f4', false); [[-.17, -.2], [.17, -.2], [-.17, .2], [.17, .2]].forEach(([a, b]) => cil(7.6 + a, .97, 2.2 + b, .11, .11, .03, '#26222b'));
cil(7.55, 1.12, 2, .17, .17, .24, '#c9cdd3'); cil(7.62, 1.15, 3.9, .15, .13, .4, '#c96a42'); cil(7.62, 1.48, 3.9, .14, .15, .26, '#b65a37');
caixa(1.55, .95, .55, .82, 1.9, .8, '#e8eef0'); caixa(1.55, 1.3, .96, .8, .02, .03, '#8fa0a6', false); caixa(1.22, 1.5, .98, .03, .3, .04, '#8fa0a6', false);
caixa(3.4, .76, 1.35, 1.7, .06, 1.1, '#f7f0df'); [[-.7, -.4], [.7, -.4], [-.7, .4], [.7, .4]].forEach(([a, b]) => cil(3.4 + a, .37, 1.35 + b, .04, .04, .74, '#a8683a'));
cil(3.4, .84, 1.35, .26, .14, .1, '#7c4f8f'); [['#e2513a', -.1, 0], ['#f3c14b', .08, .08], ['#e88a2c', .05, -.1]].forEach(([c, a, b]) => bola(3.4 + a, .94, 1.35 + b, .09, c)); { const b = por(new THREE.TorusGeometry(.13, .04, 8, 12, 2.4), '#ffd84a', 3.38, .95, 1.35); b.rotation.x = 1.2; }
if (tA(7)) cil(1.6, .06, 5.5, .2, .24, .12, '#d43f3f');
// QUARTO
caixa(-6.6, .28, -4.85, 1.7, .4, 2.1, '#7a4a2e'); caixa(-6.6, .54, -4.85, 1.64, .16, 2.04, '#fff7e8', false); caixa(-6.6, .6, -4.45, 1.7, .12, 1.3, casa.colcha, false); caixa(-6.6, .75, -5.88, 1.8, 1.2, .1, '#6a3f27'); caixa(-6.6, .68, -5.6, .8, .14, .4, '#cfe6ea', false);
caixa(-2.7, 1.1, -5.6, 1.9, 2.2, .65, '#94603c'); [-.05, .05].forEach(d => bola(-2.7 + d * 2, 1.1, -5.26, .035, '#f3c14b')); caixa(-5.35, .3, -5.65, .5, .6, .45, '#7a4a2e'); cil(-5.35, .7, -5.6, .06, .08, .2, '#2f7f86');
// BANHEIRO
cil(2.4, .22, -.6, .2, .15, .42, '#fbfbfb'); { const t = por(new THREE.TorusGeometry(.2, .045, 10, 24), '#fff', 2.4, .45, -.55); t.rotation.x = Math.PI / 2; } caixa(2.4, .62, -.22, .44, .5, .2, '#f2f2f2'); solido(2.4, .2, -.6, .4, .4, .5);
caixa(1, .28, -5.5, 2, .56, .85, '#fbfbfb'); caixa(1, .57, -5.5, 1.8, .02, .65, '#d4eef2', false); cil(-.6, .4, -1.1, .07, .1, .8, '#fbfbfb'); cil(-.6, .84, -1.1, .27, .18, .14, '#fbfbfb'); solido(-.65, .42, -1.1, .45, .84, .45); caixa(-.9, 1.55, -1.1, .02, .8, .6, '#b9e4ec', false);
// LAVANDERIA
caixa(7.45, .45, -5.5, .8, .9, .75, '#eef2f5'); { const t = cil(7.45, .5, -5.11, .25, .25, .03, '#4a6f86'); t.rotation.x = Math.PI / 2; } caixa(6.3, .42, -5.55, .9, .84, .72, '#b9c4c9', true); caixa(6.3, .83, -5.5, .76, .02, .6, '#8b999f', false); caixa(7.75, 1, -2.6, .4, 2, 1.5, '#d8b98a');
if (tA(6)) cil(3.7, .19, -.75, .24, .18, .38, '#2f6fd0'); caixa(3.3, 2.2, -2.4, .04, .03, 2, '#ddd', false); ['#e2513a', '#fff1d2', '#2f7f86'].forEach((c, i) => caixa(3.32, 1.9, -3.1 + i * .7, .03, .6, .5, c, false));
// QUINTAL
if (tA(0)) { const o = por(new THREE.TorusGeometry(.36, .17, 14, 28), '#26232c', -7, .17, 13.4); o.rotation.x = Math.PI / 2; }
if (tA(1)) { cil(6.9, .45, 13.7, .85, .75, .9, '#3f74c4', cena, 28); solido(6.9, .4, 13.7, 1.5, .8, 1.5); }
if (tA(2)) [['#ff5f86', 0], ['#ffd22e', .17]].forEach(([k, y]) => { const o = por(new THREE.TorusGeometry(1.12, .12, 12, 32), k, .8, .13 + y, 13.3); o.rotation.x = Math.PI / 2; });
caixa(7.35, .55, 10, .9, 1.1, 1.3, '#b5533a'); caixa(7.35, 1.7, 10, .6, 1.3, .6, '#a34731'); cil(-6.4, .37, 9.4, .06, .2, .74, '#f4f4f4'); cil(-6.4, .75, 9.4, .55, .55, .05, '#f4f4f4'); solido(-6.4, .76, 9.4, .9, .06, .9); [-7.3, -5.5].forEach(x => { caixa(x, .4, 9.4, .45, .06, .45, '#2f7f86'); caixa(x + Math.sign(x + 6.4) * .22, .7, 9.4, .05, .6, .45, '#2f7f86'); });
planta(.35, .42, 5.35, 11, .75, '#ff4f7b'); planta(-5.35, .76, -5.6, 5, .24, '#fff1d2'); for (let i = 0; i < 4; i++) planta(-7.5, 0, 10.4 + i * .6, 6, .65, i % 2 ? '#ff4f7b' : '#ffd22e');
[[-4.4, 3, '#ffe6c2', 1], [4.4, 3, '#fff0d0', .95], [-4.6, -3, '#ffe2bc', .9], [1, -3, '#e6f6ff', .75], [5.5, -3, '#ffeccc', .75]].forEach(([x, z, k, i]) => { LAMP.push([X(x), 2.35, z, k, i]); cil(x, 2.72, z, .01, .01, .2, '#444', cena, 5); por(new THREE.CylinderGeometry(.09, .26, .18, 20, 1, true), lum(k), x, 2.58, z, cena, false); });
[-2, 3].forEach(x => { caixa(x, 2.3, 6.14, .14, .2, .1, '#33303a', false); por(new THREE.BoxGeometry(.1, .12, .08), lum('#ffdf9a'), x, 2.25, 6.2, cena, false); }); LAMP.push([X(.5), 2.3, 7.4, '#ffc27a', .8]);
});
OX = 0; SX = 1;
// ---------- o resto do bairro ----------
piso(-120, 120, -110, 130, grama, -.06); piso(-30, 30, 15, 16.8, calcada, .02); piso(-30, 30, 20.6, 22.2, calcada, .02); piso(-30, 30, 16.8, 20.6, asfalto, .005); for (let x = -28; x < 30; x += 4) piso(x, x + 2, 18.62, 18.78, mat('#f3e9c8'), .012); for (let i = 0; i < 7; i++) piso(-1.6, 1.6, 17 + i * .52, 17.28 + i * .52, mat('#f3e9c8'), .014);
piso(8, 12, -7, 15, terra, .001); piso(-12, -8, -7, 15, terra, .001); piso(-30, -28, -7, 15, terra, .001); piso(28, 30, -7, 15, terra, .001); piso(-12, 14, 22.2, 48, grama, 0); piso(-30, -12, 22.2, 48, terra, 0); piso(14, 30, 34, 48, mat('#3f9a62', {roughness: .6}), .001); piso(14, 30, 22.2, 34, ladrilho, .002);
// árvores
const tronco = (x, z, h, r) => { let a = new V3(x, -.1, z), t = x * 7 + z; for (let i = 0; i < 4; i++) { const b = new V3(x + Math.sin(t + i) * .1 * i, h * (i + 1) / 4, z + Math.cos(t * 1.3 + i) * .1 * i), d = b.clone().sub(a), o = cil(0, 0, 0, r * (1 - i * .17), r * (1.22 - i * .17), d.length() * 1.06, '#7a5238', cena, 10); o.position.copy(a).lerp(b, .5); o.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize()); a = b; } for (let k = 0; k < 4; k++) { const u = k * 1.57 + t, o = cil(x + Math.cos(u) * .42, h + .1, z + Math.sin(u) * .42, r * .25, r * .5, 1.25, '#7a5238', cena, 7); o.rotation.set(Math.sin(u) * .8, 0, -Math.cos(u) * .8); } solido(x, h / 2, z, r * 1.7, h, r * 1.7); };
const copa = (x, y, z, r, cor, flor) => ARV.push({x, y, z, r, cor, flor});
const arvore = (x, z, h = 4, e = 1) => { tronco(x, z, h * .8, .21 * e); copa(x, h + .55, z, 1.25 * e, ['#5fae3a', '#9ad04a']); for (let k = 0; k < 5; k++) copa(x + Math.cos(k * 1.257 + z) * 1.2 * e, h + (k % 2) * .5, z + Math.sin(k * 1.257 + z) * 1.2 * e, .95 * e, k % 2 ? ['#4a9a3a', '#86c445'] : ['#6fb83f', '#b0dc58']); };
const ipe = (x, z, h, c) => { tronco(x, z, h * .85, .16); copa(x, h + .55, z, .95, c, 1); for (let k = 0; k < 5; k++) copa(x + Math.cos(k * 1.257) * .95, h + .15 + (k % 2) * .45, z + Math.sin(k * 1.257) * .95, .8, c, 1); };
arvore(-9.5, 24.5); arvore(11, 26, 4.5); arvore(-9.3, 36, 5, 1.1); ipe(9.6, 32, 3.6, ['#ffc928', '#ffb41f']); ipe(-6, 44.5, 3.4, ['#f06aa8', '#e2559a']); ipe(-10, 41, 3.8, ['#ffc928', '#ffb41f']); arvore(11.5, 45.5, 4.4); arvore(6.5, 23.9, 3.6, .85); arvore(10, -5, 4); arvore(-10, 9.5, 4, .8);
const bananeira = (x, z) => { cil(x, .7, z, .1, .15, 1.4, '#7c9a4a'); solido(x, .7, z, .25, 1.4, .25); for (let k = 0; k < 7; k++) { const a = k * .9, f = bola(x + Math.cos(a) * .5, 1.65 + k % 2 * .15, z + Math.sin(a) * .5, .55, k % 2 ? '#4fb03f' : '#7cc94a', cena, 1, .07, .3); f.rotation.set(0, -a, -.35); } for (let k = 0; k < 6; k++) bola(x + .16 + (k % 2) * .06, 1.35 - (k / 2 | 0) * .09, z + .1, .055, '#ffd22e', cena, .7, 1.4, .7); };
[[-28, 36], [-27.3, 37.5], [-13.6, 27], [-28.6, 25], [-14, 41], [-20, 47]].forEach(p => bananeira(...p));
// praça: fonte, coreto, bancos, parquinho
for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; const b = caixa(Math.cos(a) * 1.72, .3, 32 + Math.sin(a) * 1.72, .5, .6, .28, i % 2 ? '#e8dcc0' : '#d8c9a8', false); b.rotation.y = -a + Math.PI / 2; } solido(0, .26, 32, 2.6, .5, 2.6); cil(0, .8, 32, .16, .24, 1.2, '#e8dcc0'); cil(0, 1.45, 32, .75, .2, .22, '#e8dcc0'); cil(0, 1.75, 32, .08, .12, .5, '#d8c9a8'); bola(0, 2.05, 32, .14, '#e8dcc0'); solido(0, 1.1, 32, .8, 1.6, .8);
{ const o = por(new THREE.RingGeometry(2.1, 3.3, 40), calcada2(), 0, .012, 32); o.rotation.x = -Math.PI / 2; } function calcada2() { return mat('#e6d9bd'); } piso(-.9, .9, 22.2, 28.8, mat('#e6d9bd'), .011); piso(-.7, .7, 35.2, 40.2, mat('#e6d9bd'), .011); piso(3.2, 14, 32.4, 33.7, mat('#e6d9bd'), .011); piso(-12, -3.2, 32.4, 33.7, mat('#e6d9bd'), .011);
const banco = (x, z, g) => { const w = g ? .45 : 1.5, d = g ? 1.5 : .45; caixa(x, .42, z, w, .07, d, '#b5713d'); caixa(x + (g ? g * .22 : 0), .7, z + (g ? 0 : .22), g ? .06 : 1.5, .34, g ? 1.5 : .06, '#b5713d'); [-.55, .55].forEach(k => caixa(x + (g ? 0 : k), .2, z + (g ? k : 0), .1, .4, .1, '#39343f', false)); }; banco(-3.2, 29, 0); banco(3.2, 29.2, 0); banco(-5.6, 32.2, -1); banco(5.8, 31.4, 1); banco(-1.8, 39.6, 0);
planta(-7, 0, 29, 14, .65, '#ff4f7b'); planta(-7.6, 0, 28.4, 9, .6, '#ffd22e'); planta(7, 0, 35, 14, .65, '#b05cff'); planta(7.6, 0, 34.4, 9, .6, '#ff8a2a'); planta(5.6, 0, 43.5, 9, .65, '#fff1d2'); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; bola(1.5 + Math.cos(a) * 3.15, .06, 43.5 + Math.sin(a) * 3.15, .3 + i % 3 * .07, i % 2 ? '#8f8a94' : '#a39da6', cena, 1, .6, 1); } [[.4, 44.6], [2.8, 42.3], [3, 44.8], [-.2, 42.6]].forEach(([x, z], i) => { cil(x, .07, z, .32, .32, .015, '#3fa04a', cena, 14); if (i % 2) for (let k = 0; k < 6; k++) bola(x + Math.cos(k) * .09, .14, z + Math.sin(k) * .09, .06, '#ff8fc0', cena, .7, 1.3, .7); });
{ const x = -8, z = 40; caixa(10, 1.5, 41, .9, .07, .9, '#e2513a'); [[9.6, 40.6], [10.4, 40.6], [9.6, 41.4], [10.4, 41.4]].forEach(([a, b]) => caixa(a, 1.2, b, .07, 2.4, .07, '#ffd22e')); const e = caixa(10, .85, 42.4, .6, .05, 2.2, '#4fc1e0', false); e.rotation.x = .65; solido(10, .6, 42.3, .6, .9, 1.4); [[6.6, 40.4], [8.6, 40.4]].forEach(([a, b]) => caixa(a, 1.1, b, .08, 2.2, .08, '#4f9ed0')); caixa(7.6, 2.2, 40.4, 2.1, .08, .08, '#4f9ed0'); [7.1, 8.1].forEach(a => { caixa(a, .55, 40.4, .4, .05, .22, '#e2513a', false); [-.18, .18].forEach(k => cil(a + k, 1.35, 40.4, .008, .008, 1.6, '#ccc', cena, 4)); }); }
// postes, bandeirinhas e bueiro
const poste = (x, z) => { cil(x, 1.9, z, .05, .08, 3.8, '#3b3a48', cena, 10); solido(x, 1.9, z, .16, 3.8, .16); cil(x, 3.85, z, .22, .1, .12, '#3b3a48'); bola(x, 3.72, z, .16, lum('#ffe6a8')); LAMP.push([x, 3.3, z, '#ffd08a', 1.1]); }; [[-24, 22], [-12.5, 16.5], [-6, 22.4], [6, 16.5], [13.4, 22.4], [26, 16.5], [-4, 36.5], [4, 27], [6.2, 47], [-19, 28], [-24.5, 46], [14.4, 40], [29, 35]].forEach(p => poste(...p));
{ const cs = ['#e2513a', '#ffd22e', '#3f9bd0', '#3fa04a', '#f06aa8', '#fff1d2'], gb = new THREE.BufferGeometry(); gb.setAttribute('position', new THREE.Float32BufferAttribute([-.13, 0, 0, .13, 0, 0, .13, -.32, 0, -.13, 0, 0, .13, -.32, 0, 0, -.22, 0, -.13, 0, 0, 0, -.22, 0, -.13, -.32, 0], 3)); gb.computeVertexNormals(); const varal = (x0, z0, x1, z1) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / .42); for (let i = 1; i < n; i++) { const k = i / n, b = por(gb.clone(), mat(cs[i % 6], {side: 2, roughness: .9}), x0 + (x1 - x0) * k, 3.75 - Math.sin(k * Math.PI) * .55, z0 + (z1 - z0) * k, cena, false); b.rotation.y = -Math.atan2(z1 - z0, x1 - x0); } }; varal(-12.5, 16.5, -6, 22.4); varal(-6, 22.4, 6, 16.5); varal(6, 16.5, 13.4, 22.4); varal(13.4, 22.4, 26, 16.5); varal(-24, 22, -12.5, 16.5); }
caixa(10.6, .025, 16.2, .9, .02, .5, '#2b2833', false);
// kombi na rua
{ const x = -17.5, z = 17.4; caixa(x, .75, z, 3.6, .7, 1.5, '#e2513a'); caixa(x, 1.4, z, 3.5, .65, 1.42, '#fff1d2'); caixa(x, 1.76, z, 3.3, .08, 1.3, '#fff1d2'); [-1.3, -.45, .4, 1.25].forEach(k => [-.72, .72].forEach(s => caixa(x + k, 1.42, z + s, .66, .38, .02, '#8fc7d8', false))); caixa(x - 1.76, 1.42, z, .02, .42, 1.2, '#8fc7d8', false); [-1.15, 1.15].forEach(k => [-.72, .72].forEach(s => { const w = cil(x + k, .34, z + s, .34, .34, .2, '#26232c'); w.rotation.x = Math.PI / 2; const c = cil(x + k, .34, z + s * 1.15, .17, .17, .04, '#dde5e8'); c.rotation.x = Math.PI / 2; })); [-.5, .5].forEach(s => { const f = cil(x - 1.82, .85, z + s, .14, .14, .05, '#ffe9b0'); f.rotation.z = Math.PI / 2; }); }
// terreno baldio
caixa(-12, .8, 24.2, .1, 1.6, 4, '#a8794c'); caixa(-12, .8, 41, .1, 1.6, 14, '#a8794c'); { const x = -24.6, z = 30.4, r = '#4f8f9a'; bola(x, .72, z, 1, r, cena, .78, .5, 1.75); bola(x, 1.05, z + .25, .8, r, cena, .8, .72, 1.05); solido(x, .55, z + .5, 1.4, 1, 2.6); caixa(x, 1.25, z + .25, 1.3, .3, .9, '#2b2833', false); [[-.7, -1.05], [.7, -1.05], [-.7, 1.05], [.7, 1.05]].forEach(([a, b]) => { const w = cil(x + a, .32, z + b, .32, .32, .22, '#26232c'); w.rotation.z = Math.PI / 2; bola(x + a, .52, z + b, .42, '#437a85', cena, .5, .7, 1.05); }); [-.45, .45].forEach(k => bola(x + k, .72, z - 1.5, .15, '#fff1d2')); caixa(x, .5, z - .9, 1.1, .2, 1.1, '#6b4a3a', false); bola(x + .5, 1.02, z - .5, .3, '#a85a35', cena, .8, .15, 1); cil(x, .58, -.9 + z, .56, .5, .1, '#3a3038'); }
for (let i = 0; i < 3; i++) { const t = por(new THREE.TorusGeometry(.36, .15, 12, 24), i % 2 ? '#302d38' : '#26232c', -15.2, .14 + i * .2, 34.5); t.rotation.x = Math.PI / 2; } solido(-15.2, .28, 34.5, .7, .5, .7); caixa(-26.5, .28, 42, 1.7, .5, .8, '#f0ece2'); { const t = por(new THREE.TorusGeometry(.62, .06, 8, 24), '#fff', -26.5, .52, 42); t.rotation.x = Math.PI / 2; } cil(-17, .43, 44.5, .36, .36, .86, '#c4622d'); solido(-17, .4, 44.5, .6, .8, .6);
for (let i = 0; i < 0; i++) { const x = -13 - (i * 7.3 % 16), z = 24 + (i * 5.7 % 23); if (NOS.some(n => Math.hypot(n[0] - x, n[1] - z) < 1.2)) continue; for (let k = 0; k < 7; k++) { const c = por(new THREE.ConeGeometry(.03, .5 + k % 3 * .16, 4), k % 2 ? '#6fa03a' : '#558a35', x + Math.cos(k) * .14, .27, z + Math.sin(k) * .14); c.rotation.z = Math.sin(k * 2) * .3; } } [[-18.5, 26], [-27, 33.5], [-13.8, 37], [-25, 46.5]].forEach(([x, z], i) => { caixa(x, .2, z, .7, .4, .5, ['#b98a5a', '#8c4a3a', '#a9793f', '#7d8790'][i]); for (let k = 0; k < 5; k++) caixa(x + .7 + k * .12, .06 + k % 2 * .1, z + .3 - k * .1, .24, .11, .12, '#b5533a', false); }); bola(-21.6, .3, 27.2, .5, '#2b2833', cena, 1, .8, 1); bola(-21, .22, 27.6, .36, '#3a3545', cena, 1, .8, 1); caixa(-28.6, 1, 44.5, 1.1, 2, .7, '#dfe3e4'); caixa(-20.2, .35, 40.6, 1.9, .3, .8, '#8a5a7a'); caixa(-20.2, .7, 41, 1.9, .5, .2, '#7a4c6b');
// boteco
{ OX = 22; const A = 3.1; parede('x', 33, -8, 8, '#48c4a6', [], A); parede('z', -8, 23.4, 33, '#48c4a6', [], A); parede('z', 8, 23.4, 33, '#48c4a6', [], A); parede('x', 23.4, -8, 8, '#48c4a6', [[-1, 10.6, 0, 2.5]], A); caixa(0, A + .08, 28.2, 16.5, .16, 10, comCor(mPar, '#f7ecd2'), true, undefined, 0); caixa(-1, 2.62, 22.7, 11, .08, 1.5, '#e2513a', false).rotation.x = -.18;
  const pl = new THREE.MeshBasicMaterial({map: texC(512, 1, 1, (g, s) => { g.fillStyle = '#ffd22e'; g.fillRect(0, 0, s, s); g.fillStyle = '#cf3f2c'; g.fillRect(0, s * .06, s, s * .88); g.fillStyle = '#fff1d2'; g.font = '900 150px "Titan One", Arial Black, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Bar do Zé', s / 2, s * .54, s * .9); })}); pl.color.setScalar(1.35); const q = por(new THREE.PlaneGeometry(5, 1), pl, -1, A + .75, 23.18, cena, false); q.rotation.y = Math.PI; caixa(-1, A + .75, 23.26, 5.2, 1.15, .12, '#7a2b22', false);
  caixa(5, .55, 27.4, .7, 1.1, 5, '#8a5535'); caixa(5, 1.12, 27.4, .9, .06, 5.2, '#d9b48a'); solido(5, .6, 27.4, .8, 1.2, 5.1); caixa(7.5, 1.6, 28, .4, .05, 6, '#8a5535', false); caixa(7.5, 2.1, 28, .4, .05, 6, '#8a5535', false); for (let i = 0; i < 28; i++) cil(7.5, (i % 2 ? 1.78 : 2.28), 25.3 + (i / 2 | 0) * .4, .05, .065, .3, ['#3f8a45', '#c4622d', '#d9c04a', '#8fc7d8'][i % 4], cena, 8); caixa(7.3, .95, 32, 1, 1.9, .8, '#e2513a'); caixa(7.3, 1.1, 31.59, .8, 1.3, .02, '#bfe6f0', false); cil(5.1, 1.2, 26.6, .2, .16, .16, '#c9cdd3');
  const mesa = (x, z, c) => { cil(x, .4, z, .05, .2, .8, '#e8e8e8'); caixa(x, .8, z, .85, .05, .85, c); [[-.75, 0], [.75, 0]].forEach(([a, b]) => { caixa(x + a, .42, z + b, .42, .05, .42, c); caixa(x + a + Math.sign(a) * .2, .72, z + b, .05, .55, .42, c); [[-.17, -.17], [.17, -.17], [-.17, .17], [.17, .17]].forEach(([d, e]) => caixa(x + a + d, .2, z + b + e, .04, .4, .04, c, false)); }); cil(x + .2, .97, z + .15, .04, .05, .28, '#7a4a20', cena, 8); cil(x - .1, .88, z - .2, .035, .03, .12, '#f0c94a', cena, 8); cil(x - .18, .84, z + .2, .16, .13, .03, '#fff', cena, 14); for (let k = 0; k < 5; k++) bola(x - .18 + Math.cos(k * 1.3) * .07, .88, z + .2 + Math.sin(k * 1.3) * .07, .04, '#c98a3a'); }; mesa(-3.5, 26, '#ffd22e'); mesa(-6, 30.8, '#e2513a'); mesa(2.6, 25.2, '#e2513a');
  caixa(.6, .72, 31.2, 2.6, .16, 1.4, '#7a3f28'); caixa(.6, .81, 31.2, 2.3, .03, 1.1, '#2f9f5a', false); [[-1.1, -.55], [1.1, -.55], [-1.1, .55], [1.1, .55]].forEach(([a, b]) => caixa(.6 + a, .33, 31.2 + b, .14, .66, .14, '#5a2f20')); ['#fff', '#e2513a', '#ffd22e', '#3f74c4', '#2b2833', '#f06aa8'].forEach((c, i) => bola(.1 + i * .22, .86, 31.1 + Math.sin(i * 2) * .3, .035, c)); [[-4, 28], [2.5, 28.5]].forEach(([x, z]) => { cil(x, A - .2, z, .01, .01, .4, '#444', cena, 4); por(new THREE.CylinderGeometry(.09, .3, .2, 20, 1, true), lum('#ffe2a0'), x, A - .45, z, cena, false); LAMP.push([X(x), 2.4, z, '#ffd9a0', 1.05]); }); OX = 0; }
// quadra
{ [[14.6, 34.6, 29.4, 34.7], [14.6, 47.4, 29.4, 47.5], [14.6, 34.6, 14.7, 47.5], [29.3, 34.6, 29.4, 47.5], [14.6, 41, 29.4, 41.1]].forEach(a => piso(a[0], a[2], a[1], a[3], mat('#fff'), .01)); const o = por(new THREE.RingGeometry(1.5, 1.6, 40), '#fff', 22, .011, 41.05); o.rotation.x = -Math.PI / 2; [[35.4, 1], [46.7, -1]].forEach(([z, s]) => { [-1.3, 1.3].forEach(k => caixa(22 + k, .9, z, .08, 1.8, .08, '#fff')); caixa(22, 1.8, z, 2.7, .08, .08, '#fff'); for (let k = -6; k <= 6; k++) caixa(22 + k * .2, .9, z - s * .35, .008, 1.8, .008, '#dfe8ea', false); for (let k = 0; k < 9; k++) caixa(22, .1 + k * .2, z - s * .35, 2.6, .008, .008, '#dfe8ea', false); }); bola(23.4, .13, 39.6, .13, '#fff'); caixa(29.2, .22, 41, .5, .44, 8, '#4f9ed0'); caixa(28, .14, 46, 1.6, .2, 1.4, '#3f74c4', true); }
// beco
[[9.2, 11, '#3f8a45'], [9.9, 11.2, '#e2513a'], [-9.2, 3, '#3f74c4']].forEach(([x, z, c]) => { cil(x, .4, z, .28, .23, .8, c); cil(x, .83, z, .31, .31, .07, c); solido(x, .42, z, .5, .85, .5); }); caixa(10.2, .12, 1.5, .55, .24, .42, '#a9793f'); for (let i = 0; i < 6; i++) cil(10 + i % 3 * .2, .3, 1.38 + (i / 3 | 0) * .24, .045, .055, .3, i % 2 ? '#3f8a45' : '#7a4a20', cena, 8); caixa(-10.4, .3, -3, 1.4, .6, .9, '#8a5535');
// muro do fim do mapa e morro ao fundo
parede('x', -7.1, -30, 30, '#f0c8a0', [], 2.2); parede('z', -30.1, -7, 48, '#f0c8a0', [], 2.2); parede('z', 30.1, -7, 48, '#f0c8a0', [], 2.2); parede('x', 48.1, -30, 30, '#f0c8a0', [], 2.2); caixa(9.4, 1, 15, 2.6, 2, .12, '#a8794c'); caixa(-10, 1, 15, .5, 2, .12, '#a8794c');
{ const cs = ['#d9785a', '#e8b25a', '#6fa8b8', '#c98aa0', '#9bb87a', '#d8c9a8']; for (let i = 0; i < 90; i++) { const a = i * 2.399, r = 44 + (i * 7 % 19), x = Math.cos(a) * r * 1.15, z = 20 + Math.sin(a) * r * 1.05; if (Math.abs(x) < 34 && z > -11 && z < 52) continue; const y = Math.max(0, (r - 44) * .55), l = 3 + i % 4, h = 2.6 + i % 3 * 1.3; const altura=y+h+.35;
    por(new THREE.BoxGeometry(l,altura+.4,l),cs[i%6],x,(altura-.4)/2,z,cena,false);
    for(let andar=y+h*.55-2.04;andar>1.1;andar-=2.04){
      const frente=Math.sign(20-z);
      for(const s of [-1,1]){
        por(new THREE.BoxGeometry(.83,1.04,.13),i%3?'#396582':'#fff1b4',x+s*l*.247,andar,z+frente*l/2,cena,false);
        por(new THREE.BoxGeometry(.13,1.04,.83),'#37617c',x-Math.sign(x)*l/2,andar,z+s*l*.247,cena,false);
      }
    }
     caixa(x,y+h+.42,z,l+.32,.26,l+.32,i%2?"#da6c56":"#faf0cf",false); if(i%3===0)cil(x,y+h+.89,z,.54,.47,.75,"#4a86be",cena,10); for (let k = 0; k < 2; k++) { const u = new V3(-x, 0, 20 - z).normalize(); const w = por(new THREE.PlaneGeometry(.7, .8), lum(i % 3 ? '#ffd890' : '#9fd8e8'), x + Math.sign(-x) * (l / 2 + .03), y + h * .55, z + (k - .5) * l * .5, cena, false); w.rotation.y = Math.sign(-x) * Math.PI / 2; const w2 = por(new THREE.PlaneGeometry(.7, .8), lum(i % 3 ? '#ffd890' : '#9fd8e8'), x + (k - .5) * l * .5, y + h * .55, z + Math.sign(20 - z) * (l / 2 + .03), cena, false); w2.rotation.y = 20 - z > 0 ? 0 : Math.PI; } } for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; bola(Math.cos(a) * 74, -4, 20 + Math.sin(a) * 70, 18, i % 2 ? '#7cb860' : '#5fa268', cena, 1.2, .8 + i % 3 * .2, 1); } }

// água com ondas, reflexo do céu e pingos de chuva
const matAgua = new THREE.ShaderMaterial({transparent: true, fog: false, uniforms: {...U, uLzA: {value: new THREE.Vector4(1, 0, 0, 0)}}, vertexShader: 'varying vec3 m;varying vec2 q;void main(){q=position.xy;vec4 w=modelMatrix*vec4(position,1.);m=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: `varying vec3 m;varying vec2 q;uniform vec3 uHor,uZen,uSolDir,uSolCor,uCeu;uniform float uT,uMolhado,uNoite;${RUIDO}
  float on(vec2 p){float h=rd(vec3(p*2.6,uT*.35))*.6+rd(vec3(p*6.,uT*.6+4.))*.28;for(int i=0;i<3;i++){float f=float(i);vec2 c=floor(p*1.6+f*.37),l=fract(p*1.6+f*.37)-.5;float k=fract(uT*.9+hs(vec3(c,f)));float d=length(l-(vec2(hs(vec3(c,f+2.)),hs(vec3(c,f+5.)))-.5)*.5);h+=sin((d-k*.5)*60.)*smoothstep(.07,0.,abs(d-k*.5))*(1.-k)*uMolhado*.5;}return h;}
  void main(){vec2 p=m.xz;float e=.02,h=on(p);vec3 n=normalize(vec3((h-on(p+vec2(e,0.)))*1.1,e*7.,(h-on(p+vec2(0.,e)))*1.1));vec3 v=normalize(cameraPosition-m);vec3 r=reflect(-v,n);float f=.05+.95*pow(1.-max(dot(n,v),0.),4.);vec3 c=mix(uHor,uZen,clamp(r.y*1.3,0.,1.));c+=uSolCor*6.*pow(max(dot(r,uSolDir),0.),220.);vec3 fu=mix(vec3(.03,.2,.2),vec3(.16,.5,.44),h)*(uCeu*1.1+.08);float bo=smoothstep(.55,.62,fract(length(q)*3.-uT*.12+h*.6))*.06;gl_FragColor=vec4(mix(fu,c,f)+bo*uCeu,mix(.8,1.,f));}`});
AGUAS.forEach(a => { a.malha = din(new THREE.Mesh(new THREE.CircleGeometry(a.r, 36), matAgua)); a.malha.position.set(a.x, a.y, a.z); a.malha.rotation.x = -Math.PI / 2; a.seca = 0; cena.add(a.malha); });
const matTeia = new THREE.LineBasicMaterial({color: '#fff', transparent: true, opacity: .6});
TEIAS.forEach(t => { const p = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, b = (i + 1) / 9 * 6.283; p.push(0, 0, 0, Math.cos(a) * .55, Math.sin(a) * .55, 0); for (let r = .12; r < .55; r += .1) p.push(Math.cos(a) * r, Math.sin(a) * r, 0, Math.cos(b) * r, Math.sin(b) * r, 0); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const l = din(new THREE.LineSegments(g, matTeia)); l.position.set(t.x, t.y, t.z); l.lookAt(t.cx, 1.2, t.cz); cena.add(l); t.malha = l; const s = new THREE.Group(); bola(0, 0, 0, .05, '#2a1c2a', s, 1, 1.3, 1); bola(0, .07, 0, .03, '#2a1c2a', s); for (let i = 0; i < 8; i++) { const c = cil(Math.cos(i * .785) * .07, Math.sin(i * .785) * .07, 0, .006, .006, .12, '#2a1c2a', s, 4); c.rotation.z = i * .785 + 1.57; } s.position.set(.42, .3, 0); l.add(s); t.aranha = s; });
ZAPS.forEach(Z => { const d = Z.inv ? 1 : -1; caixa(Z.x, Z.y, Z.z + d * .06, .4, .46, .1, '#3b3645', false); [-.09, .09].forEach(k => por(new THREE.CylinderGeometry(.025, .025, .36, 8), lum('#a58bff'), Z.x + k, Z.y, Z.z - d * .02, cena, false)); });
const chamas = VELAS.map(V => { cil(V.x, .82, V.z, .07, .07, .12, '#ffe27a'); LAMP.push([V.x, 1.3, V.z, '#ff9d4a', .7]); return din(bola(V.x, .93, V.z, .03, lum('#ffb84a'), cena, 1, 2, 1)); });
VENTS.forEach(V => { cil(V.x, .03, V.z, .22, .24, .06, '#2f7f86'); cil(V.x, .62, V.z, .025, .025, 1.2, '#dde5e8'); solido(V.x, .6, V.z, .15, 1.3, .15); const g = din(new THREE.Group()); g.position.set(V.x, V.y, V.z); cena.add(g); por(new THREE.TorusGeometry(.27, .015, 6, 28), '#dde5e8', 0, 0, .06, g); bola(0, 0, 0, .08, '#2f7f86', g); const h = new THREE.Group(); h.position.z = .06; g.add(h); for (let i = 0; i < 4; i++) { const b = por(new THREE.BoxGeometry(.1, .23, .01), '#8fd3d0', Math.sin(i * 1.571) * .13, Math.cos(i * 1.571) * .13, 0, h, false); b.rotation.z = -i * 1.571; } V.cab = g; V.hel = h; });

vidaNoBairro();
const LUZ = {ok: false, sonda: null, nx: 62, ny: 8, nz: 57, x0: -31, y0: .3, z0: -8, dy: .85};
// ---------- fusão: junta as peças por material e quadra; a ordem é fixa porque luz.json segue a mesma ordem ----------
const MALHAS = []; let NV = 0;
{ cena.updateMatrixWorld(true); const gr = new Map(), fora = []; cena.traverse(o => { if (!o.isMesh || !o.userData.mm) return; for (let q = o; q; q = q.parent) if (q.userData.din) return; const w = o.matrixWorld.elements, mm = o.userData.mm, base = mm.base || mm, luz = base.userData.luz, liso = !mm.base && !luz && !base.map && !base.transparent, k = (mm.base ? base.uuid : liso ? 'V' + base.side + (base.roughness * 10 | 0) + (base.metalness * 10 | 0) : base.uuid) + '|' + Math.floor((w[12] + 40) / 16) + '|' + Math.floor((w[14] + 40) / 16) + '|' + (o.castShadow ? 1 : 0); if (!gr.has(k)) gr.set(k, []); gr.get(k).push(o); fora.push(o); });
  const v = new V3(), nm = new THREE.Matrix3(); for (const l of gr.values()) { const ps = [], ns = [], us = [], ix = [], co = [], m0 = l[0].userData.mm, base = m0.base || m0, luz = base.userData.luz, liso = !m0.base && !luz && !base.map && !base.transparent, lado = base.userData.lado; let b = 0;
    for (const o of l) { const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = o.userData.mm.color; nm.getNormalMatrix(o.matrixWorld); const inv = o.matrixWorld.determinant() < 0; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); const x = v.x, y = v.y, z = v.z; ps.push(x, y, z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); ns.push(v.x, v.y, v.z); if (lado) { const ax = Math.abs(v.x), ay = Math.abs(v.y), az = Math.abs(v.z); ay > .6 ? us.push(x / lado, -z / lado) : ax > az ? us.push(z / lado * Math.sign(v.x) * -1, y / lado) : us.push(x / lado * Math.sign(v.z), y / lado); } else us.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); if (liso || base.vertexColors) co.push(c.r, c.g, c.b); }
      const idx = g.index; for (let i = 0, n = idx ? idx.count : p.count; i < n; i += 3) { const a = idx ? idx.getX(i) : i, c1 = idx ? idx.getX(i + 1) : i + 1, d = idx ? idx.getX(i + 2) : i + 2; inv ? ix.push(a + b, d + b, c1 + b) : ix.push(a + b, c1 + b, d + b); } b += p.count; }
    const g = new THREE.BufferGeometry(), F = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); F('position', ps, 3); F('normal', ns, 3); if (base.map) F('uv', us, 2); g.setIndex(ix); let mf = base; if (liso) { const c = 'V' + base.side + '_' + (base.roughness * 10 | 0) + (base.metalness * 10 | 0); mf = mats[c] || (mats[c] = material({vertexColors: true, side: base.side, roughness: base.roughness === .85 ? .72 : base.roughness, metalness: base.metalness}, 'mundo')); } if (co.length) F('color', co, 3); g.setAttribute('luz', new THREE.BufferAttribute(new Uint8Array(b * 4).fill(150), 4, true)); const o = new THREE.Mesh(g, mf); o.castShadow = l[0].castShadow && !luz; o.receiveShadow = !luz; o.matrixAutoUpdate = false; o.userData.v0 = NV; NV += b; cena.add(o); MALHAS.push(o); } fora.forEach(o => { o.parent.remove(o); o.geometry.dispose(); }); }
// luz pré-calculada: vértices e uma grade de sondas para tudo que se mexe
function poeLuz(d) { const v = b64(d.v, Uint8Array); if (v.length !== NV * 4) { console.warn('luz.json não bate com o mapa', v.length / 4, NV); return; } for (const o of MALHAS) { const a = o.geometry.attributes.luz; a.array.set(v.subarray(o.userData.v0 * 4, (o.userData.v0 + a.count) * 4)); a.needsUpdate = true; } LUZ.sonda = b64(d.s, Uint8Array); LUZ.ok = true; }
const _lz = new THREE.Vector4(); function luzEm(x, y, z, r = _lz) { if (y < -20) return r.set(1, .25, .3, .25); if (!LUZ.sonda) return r.set(.8, .3, .25, .2); const {nx, ny, nz} = LUZ, fx = clamp(x - LUZ.x0, 0, nx - 1.001), fy = clamp((y - LUZ.y0) / LUZ.dy, 0, ny - 1.001), fz = clamp(z - LUZ.z0, 0, nz - 1.001), i = fx | 0, j = fy | 0, k = fz | 0, S = LUZ.sonda; let a = 0, b = 0, c = 0, d = 0, w = 0; for (let q = 0; q < 8; q++) { const di = q & 1, dj = q >> 1 & 1, dk = q >> 2, o = ((i + di) + nx * ((j + dj) + ny * (k + dk))) * 5; if (!S[o + 4]) continue; const p = (di ? fx - i : 1 - fx + i) * (dj ? fy - j : 1 - fy + j) * (dk ? fz - k : 1 - fz + k) + .0001; a += S[o] * p; b += S[o + 1] * p; c += S[o + 2] * p; d += S[o + 3] * p; w += p * 255; } return w ? r.set(a / w, b / w, c / w, d / w) : r.set(.5, .2, .2, .2); }
function luzFixa(o) { o.updateWorldMatrix(true, true); const v = new V3(); o.traverse(q => { if (!q.isMesh || !q.geometry || q.geometry.attributes.luz?.isInstancedBufferAttribute) return; v.setFromMatrixPosition(q.matrixWorld); const l = luzEm(v.x, v.y, v.z), n = q.geometry.attributes.position.count, a = new Uint8Array(n * 4); for (let i = 0; i < n; i++) a.set([l.x * 255, l.y * 255, l.z * 255, l.w * 255], i * 4); q.geometry.setAttribute('luz', new THREE.BufferAttribute(a, 4, true)); }); }

// colisão, com grade de 4 m para não testar o bairro inteiro
const GR = new Map(), CEL_G = 4; solidos.forEach((s, i) => { s.i = i; for (let a = Math.floor((s[0] - .6) / CEL_G); a <= Math.floor((s[3] + .6) / CEL_G); a++) for (let b = Math.floor((s[2] - .6) / CEL_G); b <= Math.floor((s[5] + .6) / CEL_G); b++) { const k = a * 1000 + b; if (!GR.has(k)) GR.set(k, []); GR.get(k).push(s); } });
const NADA = [], solidosEm = (x, z) => GR.get(Math.floor(x / CEL_G) * 1000 + Math.floor(z / CEL_G)) || NADA; let marca = 0;
function solidosEntre(a, b) { const r = []; marca++; const x0 = Math.floor(Math.min(a.x, b.x) / CEL_G), x1 = Math.floor(Math.max(a.x, b.x) / CEL_G), z0 = Math.floor(Math.min(a.z, b.z) / CEL_G), z1 = Math.floor(Math.max(a.z, b.z) / CEL_G); for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) for (const s of GR.get(i * 1000 + j) || NADA) if (s.m !== marca) { s.m = marca; r.push(s); } return r; }
function empurra(p, r) { let tocou = null; if (p.y < r) { p.y = r; tocou = [0, 1, 0]; } p.x = clamp(p.x, MUNDO.x0 + r, MUNDO.x1 - r); p.z = clamp(p.z, MUNDO.z0 + r, MUNDO.z1 - r); for (const s of solidosEm(p.x, p.z)) { const cx = clamp(p.x, s[0], s[3]), cy = clamp(p.y, s[1], s[4]), cz = clamp(p.z, s[2], s[5]); let dx = p.x - cx, dy = p.y - cy, dz = p.z - cz; const d = Math.hypot(dx, dy, dz); if (d >= r) continue; if (d > 1e-5) { p.x = cx + dx / d * r; p.y = cy + dy / d * r; p.z = cz + dz / d * r; tocou = [dx / d, dy / d, dz / d]; } else { const o = [p.x - s[0], s[3] - p.x, p.y - s[1], s[4] - p.y, p.z - s[2], s[5] - p.z], m = o.indexOf(Math.min(...o)); if (m === 0) p.x = s[0] - r; if (m === 1) p.x = s[3] + r; if (m === 2) p.y = s[1] - r; if (m === 3) p.y = s[4] + r; if (m === 4) p.z = s[2] - r; if (m === 5) p.z = s[5] + r; tocou = [0, 1, 0]; } } return tocou; }
function empurraH(p, r = .27) { p.x = clamp(p.x, MUNDO.x0 + .3, MUNDO.x1 - .3); p.z = clamp(p.z, MUNDO.z0 + .3, MUNDO.z1 - .3); for (const s of solidosEm(p.x, p.z)) { if (s[4] < .12 || s[1] > 1.65) continue; const cx = clamp(p.x, s[0], s[3]), cz = clamp(p.z, s[2], s[5]), dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz); if (d >= r) continue; if (d > 1e-5) { p.x = cx + dx / d * r; p.z = cz + dz / d * r; } else { const o = [p.x - s[0], s[3] - p.x, p.z - s[2], s[5] - p.z], m = o.indexOf(Math.min(...o)); if (m === 0) p.x = s[0] - r; if (m === 1) p.x = s[3] + r; if (m === 2) p.z = s[2] - r; if (m === 3) p.z = s[5] + r; } } }
// fração livre do segmento a→b (1 = sem parede no caminho)
function livre(a, b) { let t = 1; const d = [b.x - a.x, b.y - a.y, b.z - a.z], o = [a.x, a.y, a.z]; if (b.y < 0 && a.y > 0) t = a.y / (a.y - b.y); for (const s of solidosEntre(a, b)) { let t0 = 0, t1 = 1, ok = true; for (let k = 0; k < 3; k++) { if (Math.abs(d[k]) < 1e-7) { if (o[k] < s[k] || o[k] > s[k + 3]) { ok = false; break; } } else { let u = (s[k] - o[k]) / d[k], v = (s[k + 3] - o[k]) / d[k]; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) { ok = false; break; } } } if (ok && t0 < t) t = t0; } return t; }
const ve = (a, b) => livre(a, b) > .985;

// tanque da fase de larva, longe da casa
const TQ = {x: 0, y: -60, z: 0, r: 2.2, h: 2}, tanque = din(new THREE.Group()); tanque.position.set(TQ.x, TQ.y, TQ.z); cena.add(tanque); tanque.visible = false;
{ const F = texM('terra', 1.6, {r: .8}, {cor: 'float ca=0.;for(int i=0;i<3;i++){float f=float(i);ca+=abs(rd(vec3(vMun.xz*(3.+f*1.7),uT*.55+f*5.))-.5);}ca=pow(clamp(1.-ca*1.55,0.,1.),4.);diffuseColor.rgb*=vec3(.75,1.,.85);', fim: 'outgoingLight+=diffuseColor.rgb*ca*vec3(2.2,3.,2.4);'}); const f = new THREE.Mesh(new THREE.CircleGeometry(TQ.r + .9, 48), F), p = f.geometry.attributes.position, u = f.geometry.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 1.6, p.getY(i) / 1.6); f.rotation.x = -Math.PI / 2; f.receiveShadow = false; tanque.add(f);
  const ag = (s, e) => new THREE.ShaderMaterial({side: 2, fog: false, uniforms: U, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;uniform float uT;${RUIDO} void main(){${s}}`}); const topo = new THREE.Mesh(new THREE.CircleGeometry(TQ.r + .9, 48), ag('float c=0.;for(int i=0;i<3;i++){float f=float(i);c+=abs(rd(vec3(p.xy*(2.2+f*1.5),uT*.5+f*4.))-.5);}c=pow(clamp(1.-c*1.45,0.,1.),2.5);float d=length(p.xy);gl_FragColor=vec4(mix(vec3(.25,.75,.62),vec3(1.6,2.3,1.9),c)*(1.25-d*.28)+vec3(1.4,1.3,.8)*exp(-d*d*2.2),1.);')); topo.rotation.x = -Math.PI / 2; topo.position.y = TQ.h; tanque.add(topo);
  const par = new THREE.Mesh(new THREE.CylinderGeometry(TQ.r + .85, TQ.r + .6, TQ.h, 48, 1, true), ag('float h=p.y*.5+.5,a=atan(p.x,p.z);float r=rd(vec3(a*9.,uT*.15,2.))*rd(vec3(a*21.,uT*.2,7.));gl_FragColor=vec4(mix(vec3(.01,.10,.09),vec3(.08,.42,.36),h)+vec3(.35,.6,.42)*r*smoothstep(0.,1.,h),1.);')); par.position.y = TQ.h / 2; tanque.add(par);
  for (let i = 0; i < 24; i++) { const a = i * 2.4, r = TQ.r * (.6 + .42 * (i % 5) / 5), n = 3 + i % 3; for (let k = 0; k < n; k++) { const h = .45 + (i * 7 + k * 5) % 9 * .11, g = new THREE.PlaneGeometry(.075, h, 1, 7), p = g.attributes.position; for (let q = 0; q < p.count; q++) { const y = p.getY(q) + h / 2, t = y / h; p.setXYZ(q, p.getX(q) * (1 - t * .85) + Math.sin(t * 2.4 + k) * .06 * t, y, Math.cos(k * 2 + t * 3) * .09 * t); } g.computeVertexNormals(); const m = new THREE.Mesh(g, mats['alga' + k % 2] || (mats['alga' + k % 2] = material({color: k % 2 ? '#9be04a' : '#3fbf6a', side: 2, roughness: .4}, 'planta', {bal: 'clamp(position.y*2.4,0.,1.6)'}))); m.position.set(Math.cos(a) * r + k * .06, 0, Math.sin(a) * r + (k % 2) * .07); m.rotation.y = k * 1.9 + i; tanque.add(m); } }
  for (let i = 0; i < 16; i++) bola(Math.cos(i * 1.9) * (1.5 + i % 3 * .3), .03, Math.sin(i * 1.9) * (1.5 + i % 3 * .3), .1 + i % 4 * .05, mat(i % 2 ? '#b8a98a' : '#8f8a94', {roughness: .5}), tanque, 1, .6, 1.1); }
