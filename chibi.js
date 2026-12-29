// Peças agrupadas por articulação para manter uma chamada de desenho por conjunto.
const mini = (() => {
  const bola = new THREE.SphereGeometry(1, 16, 10), bloco = new THREE.BoxGeometry(2, 2, 2);
  const cache = new Map();
  return (pai, nome, montar) => {
    if (!cache.has(nome)) {
      const pos = [], norm = [], cor = [], idx = [];
      function parte(c, x,y,z, a,b=a,h=a, rz=0,rx=0, caixa=false) {
        const geo = (caixa ? bloco : bola).clone();
        geo.scale(a,b,h).rotateX(rx).rotateZ(rz).translate(x,y,z);
        const base = pos.length/3, rgb = new Cor(c);
        pos.push(...geo.attributes.position.array);
        norm.push(...geo.attributes.normal.array);
        for (const i of geo.index.array) idx.push(base+i);
        for (let i=0;i<geo.attributes.position.count;i++) cor.push(rgb.r,rgb.g,rgb.b);
      }
      montar(parte, (...args) => parte(...args.slice(0,7),args[7]||0,args[8]||0,true));
      const g = new THREE.BufferGeometry();
      for (const [k,v] of Object.entries({position:pos,normal:norm,color:cor}))
        g.setAttribute(k,new THREE.Float32BufferAttribute(v,3));
      g.setIndex(idx);
      const m = new THREE.MeshStandardMaterial({vertexColors:true,roughness:.74});
      m.onBeforeCompile = s => {
        s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>',
          'totalEmissiveRadiance += diffuseColor.rgb * (0.37 + 0.17 * normal.y);');
      };
      cache.set(nome,[g,m]);
    }
    const p = new THREE.Mesh(...cache.get(nome));
    p.castShadow = p.receiveShadow = true;
    pai.add(p);
    return p;
  };
})();

function mascote(u) {
  const ameixa='#43345f', mel='#ffb541', gelo='#fff4d7', goiaba='#f84960';
  u.o.cab.scale.setScalar(1.24);
  mini(u.o.cab,'gorro',p=>{
    p(ameixa,0,.19,-.12,.46,.33,.41);
    p('#665293',0,.27,-.12,.448,.29,.405);
    p(mel,0,.56,-.12,.094);
    for(const s of [-1,1]){
      p(ameixa,.36*s,.52,-.18,.031,.23,.031,-s*.53);
      p(mel,.478*s,.72,-.18,.084);
      p(gelo,.478*s-.02,.75,-.12,.029);
      p(goiaba,.404*s,.065,-.11,.112,.163,.16);
      p(mel,.479*s,.065,-.11,.055,.106,.108);
    }
    // Flor bordada na parte de trás do gorro.
    for(let i=0;i<5;i++){
      const a=i*2*Math.PI/5;
      p(gelo,.09*Math.sin(a),.299+.09*Math.cos(a),.276,.063,.078,.023,-a);
    }
    p(mel,0,.299,.304,.065,.065,.035);
  });
  mini(u.o.c,'lenco',p=>{
    p(goiaba,0,.03,.1,.37,.15,.22);
    for(const s of [-1,1]) p(goiaba,s*.21,.045,.27,.24,.117,.08,s*.47);
    p('#ff7869',0,.05,.32,.115);
  });
  mini(u.o.bar,'abdomen',p=>{
    p(ameixa,0,-.045,.245,.24,.227,.405);
    for(const z of [.17,.38]) p(mel,0,-.045,z,.249,.235,.115);
    p('#ff9362',0,-.045,.61,.115,.11,.087);
  });
  for(const {p,s,k} of u.asas){
    if(k) continue;
    const a=mini(p,'asa',b=>{
      b('#89deec',.52,0,0,.57,.053,.2);
      b('#d6ffff',.55,.027,0,.495,.044,.158);
      b('#ffffff',.85,.061,-.035,.107,.014,.04);
    });
    a.scale.x=s;
  }
}

function maozinha(pai) {
  mini(pai,'mao',p=>{
    const pele='#ffb184';
    p(pele,0,-.07,.25,.059,.063,.25,0,.3);
    p(pele,0,0,0,.095,.061,.097);
    for(let i=0;i<4;i++){
      const x=(i-1.5)*.043;
      p(pele,x,.014,-.086+Math.abs(x)*.36,.027,.033,.074-Math.abs(x)*.31,0,.3);
      p('#ffd5b2',x,.056,-.111+Math.abs(x)*.47,.015,.007,.018,0,.3);
    }
    p(pele,-.084,.016,-.014,.039,.037,.061,-.47,.45);
    p('#197b82',0,-.032,.109,.082,.081,.047,0,.3);
    p('#48d6bc',0,-.03,.1,.084,.084,.039,0,.3);
    p('#ffba37',-.025,.048,.121,.04,.017,.04,0,.3);
    p('#fff1b0',-.025,.06,.125,.026,.012,.026,0,.3);
    p('#198b92',0,-.09,.283,.084,.085,.135,0,.3);
  });
}

// Apliques visuais fora da malha estática e do cálculo de colisões.
function varandaChibi() {
  const verde='#268d89', claro='#62cfb5', nata='#fff0ce', rosa='#ef5860';
  mini(cena,'varanda',(p,b)=>{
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
    for(let i=-6;i<=17;i++)for(let j=0;j<5;j++)
      b(['#edab84','#e99a77','#f4ba90'][(i+10+j*2)%3],-3.5+i*.65,0,6.32+j*.635,.321,.005,.313);
    p(verde,-3.5,.014,6.62,.75,.014,.392);
    p(claro,-3.5,.024,6.62,.67,.014,.331);
    for(let i=-2;i<=2;i++)p(nata,-3.5+.19*i,.039,6.62,.045,.008,.045);
  });
}
