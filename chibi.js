// Peças agrupadas por articulação para manter uma chamada de desenho por conjunto.
const mini = (() => {
  const bola = new THREE.SphereGeometry(1, 16, 10), rosto = new THREE.SphereGeometry(1, 40, 26), bloco = new THREE.BoxGeometry(2, 2, 2);
  const cache = new Map();
  return (pai, nome, montar) => {
    if (!cache.has(nome)) {
      const pos = [], norm = [], cor = [], idx = [];
      function parte(c, x,y,z, a,b=a,h=a, rz=0,rx=0, caixa=false) {
        const geo = (caixa ? bloco : a>.35 && b>.25 && h>.25 ? rosto : bola).clone();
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

// O rosto olha para -Z, como os ossos originais do jogo.
function carinha(p, y, frente, tom, inseto=false) {
  const tinta='#29192f';
  for (const s of [-1,1]) {
    const x=s*.162, z=frente+.029;
    p(tinta,x,y,z,.073,.099,.042);
    p('#864352',x,y-.048,z-.023,.052,.043,.021);
    p('#fffdf5',x+.022,y+.04,z-.037,.026);
    p('#ffdfa6',x-.024,y-.037,z-.045,.012);
    p(tom,s*.255,y-.079,frente+.079,.065,.032,.023);
    p(tinta,s*.175,y+.133,frente+.053,.053,.014,.016,s*.15);
    if(!inseto) p(tinta,s*.021,y-.074,frente-.008,.03,.012,.012,s*.46);
  }
}

function morador(u,n) {
  // Mantém as articulações para andar, dormir e usar as ferramentas.
  u.mt.visible=false;
  u.m.castShadow=false;
  const [pele,cabelo,roupa,detalhe]=[
    ['#c37554','#372039','#ef5668','#ffc144'],
    ['#ffb07a','#6d3729','#238d91','#ffb733'],
    ['#ffbd91','#42223a','#8561b6','#f66b78']
  ][n];
  const creme='#fff1cd', jeans='#343456';
  mini(u.o.cab,'rosto'+n,p=>{
    p(cabelo,0,.362,.077,.505,.485,.426);
    p(pele,0,.321,-.048,.467,.409,.396);
    carinha(p,.282,-.444,n===0?'#eb6860':'#ff826e');
    for(const s of [-1,1]){
      p(pele,.45*s,.266,-.02,.079,.092,.067);
      p('#ed8065',.46*s,.264,-.069,.04,.051,.021);
      p(cabelo,s*.415,.464,-.132,.08,.18,.116,s*.26);
      if(n!==1)p(detalhe,s*.47,.184,-.064,.035);
    }
    if(n===0){
      for(let i=-4;i<=4;i++){
        const t=i*.335;
        p(cabelo,.394*Math.sin(t),.41+.274*Math.cos(t),-.265*Math.cos(t),.14,.149,.144);
      }
      for(const s of [-1,1]){
        p(roupa,s*.422,.672,0,.162,.158,.167);
        p(cabelo,s*.492,.758,0,.189,.19,.19);
        for(let j=0;j<7;j++){
          const a=j*.898;
          p(cabelo,s*.492+.131*Math.sin(a),.758+.13*Math.cos(a),-.047,.09);
        }
      }
      for(let j=0;j<5;j++){
        const a=j*1.257;
        p(creme,.34+.074*Math.sin(a),.599+.074*Math.cos(a),-.37,.056);
      }
      p(detalhe,.34,.599,-.412,.054);
    } else if(n===1){
      p(roupa,0,.595,0,.529,.334,.47);
      p(detalhe,0,.927,0,.065,.037,.065);
      p(detalhe,.06,.568,-.363,.482,.063,.256,.045);
      p(creme,0,.716,-.444,.103,.098,.033);
      p(roupa,0,.716,-.471,.045,.045,.023);
      for(const s of [-1,1])p(cabelo,.378*s,.49,-.256,.085,.118,.062,s*.45);
    } else {
      for(const s of [-1,1])p(cabelo,.411*s,.337,.125,.152,.384,.315,s*.13);
      for(let i=-2;i<=2;i++)p(cabelo,i*.159,.632-.018*i*i,-.303+.019*i*i,.132,.159,.121,.25);
      for(const s of [-1,1])p(detalhe,.332+s*.092,.734,-.329,.125,.079,.077,s*.48);
      p('#ffb340',.332,.734,-.398,.063);
    }
  });
  mini(u.o.tr,'blusa'+n,p=>{
    p(roupa,0,.131,0,.207,.24,.17);
    p(creme,0,.293,0,.161,.051,.151);
    p(detalhe,0,.143,-.165,.065,.062,.016);
    p(creme,0,.15,-.18,.028,.027,.01);
    p(jeans,0,-.025,0,.187,.095,.14);
  });
  for(const l of ['E','D']){
    const s=l==='E'?-1:1;
    mini(u.o['b'+l],'manga'+n+l,p=>p(roupa,.042*s,-.054,0,.084,.113,.094,s*.54));
    mini(u.o['b'+l+'2'],'braco'+n+l,p=>{
      p(pele,.037*s,-.055,0,.062,.102,.062,s*.54);
      p(pele,.072*s,-.114,-.012,.076,.081,.075);
      p(pele,.051*s,-.095,-.072,.036);
    });
    mini(u.o['p'+l],'calca',p=>p(jeans,0,-.069,0,.085,.123,.092));
    mini(u.o['p'+l+'2'],'meia',p=>p(creme,0,-.073,0,.067,.104,.07));
    mini(u.o['pe'+l],'tenis'+n,p=>{
      p(roupa,0,.006,-.041,.094,.076,.133);
      p(creme,0,-.04,-.041,.097,.034,.135);
      p(creme,0,.054,-.104,.059,.017,.021);
    });
  }
}

function mascote(u) {
  const ameixa='#43345f', mel='#ffb541', gelo='#fff4d7', goiaba='#f84960';
  u.mt.visible=false;
  u.m.castShadow=false;
  u.o.cab.scale.setScalar(1.18);
  u.o.cab.position.y=.216;
  mini(u.o.cab,'gorro',p=>{
    p(ameixa,0,.151,-.12,.521,.454,.461);
    p('#b391e0',0,.1,-.201,.466,.38,.407);
    carinha(p,.093,-.61,'#ff809b',true);
    p(ameixa,0,.003,-.692,.046,.042,.155,0,-.36);
    p('#ed5161',0,-.052,-.83,.036);
    p('#67489c',0,.388,-.12,.476,.271,.415);
    p(mel,0,.646,-.12,.081);
    for(const s of [-1,1]){
      p(ameixa,.37*s,.648,-.18,.027,.244,.027,-s*.53);
      p(mel,.491*s,.858,-.18,.084);
      p(gelo,.475*s,.884,-.25,.025);
      p(goiaba,.486*s,.082,-.13,.1,.146,.15);
      p(mel,.555*s,.082,-.13,.047,.092,.097);
    }
    // Flor bordada na parte de trás do gorro.
    for(let i=0;i<5;i++){
      const a=i*2*Math.PI/5;
      p(gelo,.09*Math.sin(a),.395+.09*Math.cos(a),.313,.063,.078,.023,-a);
    }
    p(mel,0,.395,.339,.065,.065,.035);
  });
  mini(u.o.c,'lenco',p=>{
    p(ameixa,0,-.154,.029,.306,.279,.305);
    for(const s of [-1,1])for(let i=0;i<3;i++){
      p(ameixa,s*(.318+i*.054),-.321+i*.072,.024+i*.115,.045,.154,.048,s*.71);
      p(mel,s*(.395+i*.054),-.413+i*.072,.024+i*.115,.061);
    }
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
    a.scale.x=s*1.21;
  }
}

function maozinha(pai) {
  mini(pai,'luva',p=>{
    const creme='#26a9ab', punho='#d84159';
    p('#176b79',0,-.068,.224,.054,.055,.16,0,.31);
    p(creme,0,0,0,.079,.048,.079,0,.32);
    for(let i=-1;i<=1;i++)
      p(creme,i*.055,.039,-.073+Math.abs(i)*.018,.026,.031,.068,i*.18,.46);
    p(creme,-.086,.033,-.004,.031,.033,.049,.47,.71);
    p(punho,0,-.021,.078,.077,.064,.042,0,.34);
    p('#ff9b56',0,-.028,.103,.075,.061,.012,0,.34);
    for(let i=0;i<5;i++){
      const a=i*1.257;
      p('#fffbdb',-.019+.016*Math.sin(a),.042-.005*Math.cos(a),.092+.016*Math.cos(a),.011);
    }
    p('#ffad20',-.019,.05,.092,.011);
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
      b(['#edab84','#e99a77','#f4ba90'][(i+10+j*2)%3],-3.5+i*.65,0,6.32+j*.64,.324,.005,.319);
    p(verde,-3.5,.014,6.62,.75,.014,.392);
    p(claro,-3.5,.024,6.62,.67,.014,.331);
    for(let i=-2;i<=2;i++)p(nata,-3.5+.19*i,.039,6.62,.045,.008,.045);
  });
}
