// Peças agrupadas por articulação para manter uma chamada de desenho por conjunto.
const mini = (() => {
  const bola = new THREE.SphereGeometry(1, 10, 7), rosto = new THREE.SphereGeometry(1, 28, 18), bloco = new THREE.BoxGeometry(2, 2, 2);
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

// Reúne as peças rígidas no esqueleto. A pose de repouso usa os
// inversos da montagem original, mesmo quando a cabeça muda de escala.
const moldes = new Map();
function costura(u, modelo) {
  const m=u.m, ossos=m.skeleton.bones;
  if (!moldes.has(modelo)) {
    const p=[], n=[], c=[], f=[], bi=[], bw=[], mascara=[];
    ossos.forEach((osso,i)=>{
      const base=m.skeleton.boneInverses[i].clone().invert();
      for (const obj of osso.children) {
        if(!obj.isMesh) continue;
        obj.updateMatrix();
        const parte=obj.geometry.clone().applyMatrix4(base.clone().multiply(obj.matrix));
        const inicio=p.length/3;
        for(const k of parte.index.array) f.push(inicio+k);
        for(const [nome,destino] of [['position',p],['normal',n],['color',c]])
          for(const x of parte.attributes[nome].array) destino.push(x);
        for(let j=0;j<parte.attributes.position.count;j++){
          bi.push(i,0,0,0); bw.push(1,0,0,0); mascara.push(osso===u.o.bar?1:0);
        }
      }
    });
    const geo=new THREE.BufferGeometry();
    for(const [nome,dado] of Object.entries({position:p,normal:n,color:c}))
      geo.setAttribute(nome,new THREE.Float32BufferAttribute(dado,3));
    geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(bi,4));
    geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(bw,4));
    geo.setAttribute('masc',new THREE.Float32BufferAttribute(mascara,1));
    geo.setAttribute('aspero',new THREE.Float32BufferAttribute(new Float32Array(p.length/3).fill(.7),1));
    geo.setIndex(f);geo.computeBoundingSphere();geo.boundingSphere.radius*=1.6;
    moldes.set(modelo,geo);
  }
  for(const b of ossos) for(const obj of [...b.children]) if(obj.isMesh)b.remove(obj);
  m.geometry=moldes.get(modelo);
}

const figurinos=[
 ['#c37554','#372039','#ef5668','#ffc144'],
 ['#ffb07a','#6d3729','#238d91','#ffb733'],
 ['#ffbd91','#42223a','#8561b6','#f66b78'],
 ['#985337','#2f2139','#f09b37','#206b83'],
 ['#df9063','#863627','#3d78ac','#ffe4a8'],
 ['#b96b4a','#e8d6bf','#ba4273','#8ddac0'],
 ['#ffca99','#502e2d','#62b471','#ffe674'],
 ['#a85a41','#342239','#2586ac','#d8ff82']
];
const penteados=['Coques','Boné','Laço','Cachos','Topete','Coque alto','Tranças','Viseira'];
const estilos=['Jardim','Praia','Festa','Pomar'];
const totalVisuais=figurinos.length*estilos.length;

function morador(u,n) {
  const corte=n%8, estilo=Math.floor(n/8);
  const [pele,cabelo]=figurinos[(corte+estilo*3)%8];
  const [,,roupa,detalhe]=figurinos[(corte+estilo*5)%8];
  const creme='#fff1cd', jeans='#343456';
  mini(u.o.cab,'rosto'+n,p=>{
    p(cabelo,0,.362,.077,.505,.485,.426);
    p(pele,0,.321,-.048,.467,.409,.396);
    carinha(p,.282,-.444,n===0?'#eb6860':'#ff826e');
    for(const s of [-1,1]){
      p(pele,.45*s,.266,-.02,.079,.092,.067);
      p('#ed8065',.46*s,.264,-.069,.04,.051,.021);
      p(cabelo,s*.415,.464,-.132,.08,.18,.116,s*.26);
      if(corte!==1)p(detalhe,s*.47,.184,-.064,.035);
    }
    if(corte===0 || corte===3 || corte===5){
      for(let i=-4;i<=4;i++){
        const t=i*.335;
        p(cabelo,.394*Math.sin(t),.41+.274*Math.cos(t),-.265*Math.cos(t),.14,.149,.144);
      }
      for(const s of [-1,1]){
        if(corte===3) continue;
        if(corte===5){p(cabelo,0,.824,.067,.246,.168,.244);break;}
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
    } else if(corte===1 || corte===7){
      if(corte===7) p(cabelo,0,.633,0,.472,.282,.462);
      p(roupa,0,.595,0,.529,corte===7?.119:.334,.47);
      if(corte===1)p(detalhe,0,.927,0,.065,.037,.065);
      p(detalhe,.06,.568,-.363,.482,.063,.256,.045);
      p(creme,0,.716,-.444,.103,.098,.033);
      p(roupa,0,.716,-.471,.045,.045,.023);
      for(const s of [-1,1])p(cabelo,.378*s,.49,-.256,.085,.118,.062,s*.45);
    } else if(corte===4){
      for(let j=-2;j<=2;j++)p(cabelo,j*.155,.656,-.226,.153,.18,.158,-.48);
      for(const s of [-1,1])p(cabelo,s*.051,.225,-.456,.063,.023,.025,s*.26);
    } else {
      if(corte===6)for(const s of [-1,1])for(let j=0;j<4;j++)
        p(j===3?detalhe:cabelo,s*(.49+.03*j),.42-.123*j,.02,.102);
      for(const s of [-1,1])p(cabelo,.411*s,.337,.125,.152,.384,.315,s*.13);
      for(let i=-2;i<=2;i++)p(cabelo,i*.159,.632-.018*i*i,-.303+.019*i*i,.132,.159,.121,.25);
      for(const s of [-1,1])p(detalhe,.332+s*.092,.734,-.329,.125,.079,.077,s*.48);
      p('#ffb340',.332,.734,-.398,.063);
    }
    if(estilo===1||corte===5){
      for(const s of [-1,1])for(let j=0;j<24;j++){
        const a=j*Math.PI/12;
        p(jeans,s*.161+.126*Math.cos(a),.28+.134*Math.sin(a),-.456,.02);
      }
      p(jeans,0,.288,-.458,.052,.015,.015);
    }
    if(estilo===2)for(const s of [-1,1])
      p(detalhe,s*.449,.316,0,.098,.157,.148);
    if(estilo===3)for(let j=0;j<3;j++)
      p(creme,-.268+.032*j,.551+.024*j,-.419,.018);
  });
  mini(u.o.tr,'blusa'+n,p=>{
    p(roupa,0,.131,0,.207,.24,.17);
    p(creme,0,.293,0,.161,.051,.151);
    p(detalhe,0,.143,-.165,.065,.062,.016);
    p(creme,0,.15,-.18,.028,.027,.01);
    if(estilo===3)p(roupa,0,.035,0,.251,.122,.211);
    if(estilo===2)for(const s of [-1,1])p(detalhe,s*.089,.22,-.134,.032,.109,.024,-s*.19);
    if(estilo===1)p(creme,0,.08,0,.214,.028,.175);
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
  costura(u,"vizinho"+n);
}

function mascote(u) {
  const ameixa='#43345f', mel='#ffb541', gelo='#fff4d7', goiaba='#f84960';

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
  costura(u,'pernilongo');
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


// Os corpos continuam articulados. A cabeça acompanha o osso de cada espécie.
const especiesChibi={
  gato:['#f0903c',.208,.017,-.035],caramelo:['#d58b4b',.231,.04,-.032],
  passaro:['#44aab8',.094,.026,-.014],morcego:['#71579b',.134,.008,-.019],
  sapo:['#79bc50',.207,.064,-.133],aranha:['#544063',.108,.048,-.111],
  lagartixa:['#64c89a',.082,.044,-.054],libelula:['#4896c7',.103,.019,-.046],
  peixe:['#ff9052',.152,.022,-.146],larva:['#ad97e1',.128,.016,-.055]
};
function focinho(u){
  const tipo=u.nome, dados=especiesChibi[tipo];
  if(!dados)return;
  const [cor,r,y,z]=dados, creme='#ffe8bc',tinta='#321f40',mel='#ffb938';
  const m=mini(u.o.cab||u.o.s0||u.o.c,'bicho'+tipo,p=>{
    p(cor,0,0,0,1,.874,.893);
    p(creme,0,-.24,-.25,.863,.614,.68);
    for(const s of [-1,1]){
      const x=.411*s, a=tipo==='sapo'?.43:.063;
      if(tipo==='sapo')p(cor,x,a,0,.447,.57,.75);
      p(tinta,x,a,-.807,.178,.213,.121);
      p('#fffceb',x+.043,a+.078,-.913,.06);
      p('#f67d7d',s*.607,a-.22,-.719,.139,.074,.07);
      if(tipo==='gato'||tipo==='morcego'){
        p(cor,s*.65,.63,0,.274,.557,.32,-s*.417);
        p('#ff9985',s*.68,.738,-.164,.157,.32,.188,-s*.417);
      }
      if(tipo==='caramelo')p('#834735',s*.888,.12,.06,.32,.653,.352,s*.34);
      if(tipo==='aranha')p(mel,s*.67,.354,-.544,.106);
      if(tipo==='libelula'||tipo==='larva'){
        p(tinta,s*.31,.913,.06,.046,.349,.053,-s*.38);
        p(mel,s*.442,1.197,.06,.098);
      }
      if(tipo==='peixe'||tipo==='lagartixa')p(mel,s*.895,.215,.017,.229,.281,.093,-s*.74);
      p(tinta,.074*s,-.23,-.927,.098,.026,.021,s*.42);
    }
    if(tipo==='passaro')p(mel,0,-.126,-.913,.226,.141,.273);
    if(tipo==='gato'||tipo==='caramelo')p(tinta,0,-.107,-.934,.112,.081,.068);
    if(tipo==='sapo'||tipo==='passaro')for(let j=-1;j<=1;j++)
      p(tipo==='sapo'?mel:'#175e75',j*.196,.813,.024,.102,.213,.114,-.45);
  });
  m.scale.setScalar(r);m.position.set(0,y,z);
  const o=u.o;
  const parte=(osso,fn)=>mini(o[osso],tipo+'-'+osso,fn);
  const pelo='#fff0c2', ponta='#673c53';
  if(tipo==='larva'){
    for(let j=1;j<9;j++)parte('s'+j,p=>p(j%2?cor:'#d4b3e4',0,0,0,.091-j*.006,.091-j*.006,.085));
  } else if(tipo==='peixe'){
    parte('c',p=>{p(cor,0,0,.015,.119,.138,.223);p(pelo,0,0,.052,.12,.139,.051);});
    parte('r1',p=>p(cor,0,0,.08,.08,.087,.158));
    parte('r2',p=>{for(const s of [-1,1])p(mel,0,s*.051,.076,.04,.065,.111,0,-s*.51)});
  } else if(tipo==='gato'||tipo==='caramelo'){
    const cao=tipo==='caramelo', h=cao?.15:.11;
    parte('c',p=>{
      p(cor,0,-.021,.031,h,h,.263);
      p('#e04460',0,.008,-.138,h+.018,h+.01,.044);
      p(mel,0,-h,-.153,.039);
    });
    parte('r1',p=>p(cor,0,.042,.052,.045,.046,.116,0,-.75));
    parte('r2',p=>{p(cor,0,.066,.038,.044,.125,.045,0,.46);p(pelo,0,.171,.087,.047);});
    for(const l of ['E','D'])for(let j=0;j<2;j++){
      const nome='p'+l+j;
      parte(nome,p=>p(cor,0,-h*.33,0,.059,h*.73,.069));
      parte(nome+'b',p=>{
        p(cor,0,-h*.35,0,.05,h*.64,.052);
        p(pelo,0,-h+.045,-.018,.062,.047,.078);
      });
    }
  } else if(tipo==='aranha'){
    parte('ab',p=>{p(cor,0,.015,.018,.132,.119,.155);p('#ae82db',0,.109,.037,.072,.035,.073)});
    for(const l of ['E','D'])for(let j=0;j<4;j++){
      const s=l==='E'?-1:1,b='p'+l+j, elo=o[b+'b'].position;
      parte(b,p=>{
        for(let k=0;k<5;k++)p(cor,elo.x*k/4,elo.y*k/4,elo.z*k/4,.029);
      });
      parte(b+'b',p=>{
        p(cor,s*.032,-.074,0,.025,.115,.026,s*.39);
        p('#a479cd',s*.066,-.156,0,.032);
      });
    }
  } else if(tipo==='lagartixa'){
    parte('c',p=>p(cor,0,0,.035,.055,.044,.118));
    parte('c1',p=>p(cor,0,0,.031,.062,.053,.123));
    for(let i=0;i<5;i++)parte('r'+i,p=>p(i%2?cor:'#96d890',0,0,.041,.048-i*.009,.036-i*.006,.081));
    for(const l of ['E','D'])for(let j=0;j<2;j++)parte('p'+l+j,p=>{
      const s=l==='E'?-1:1;
      p(cor,s*.035,-.006,0,.063,.021,.024);
      for(let k=-1;k<=1;k++)p(mel,s*.085,-.018,k*.021,.021,.014,.014);
    });
  } else if(tipo==='sapo'){
    parte('c',p=>p(cor,0,0,.085,.184,.139,.198));
    parte('papo',p=>p(pelo,0,.003,-.018,.083,.068,.084));
    for(const l of ['E','D']){
      parte('p'+l,p=>p(cor,0,0,0,.105,.102,.132));
      parte('p'+l+'3',p=>p('#a2d75d',0,0,0,.079,.046,.108));
      parte('b'+l,p=>p(cor,0,-.041,0,.056,.108,.061));
    }
  } else if(tipo==='libelula'){
    parte('c',p=>p(cor,0,0,.01,.064,.064,.169));
    for(let i=1;i<=2;i++)parte('r'+i,p=>{
      p(cor,0,0,.099,.041,.042,.153);p(mel,0,0,.159,.043,.043,.039);
    });
  } else {
    const ave=tipo==='passaro';
    parte('c',p=>{
      p(ave?mel:cor,0,-.02,.012,ave?.072:.109,ave?.071:.105,ave?.096:.153);
      if(ave)for(const s of [-1,1])p('#f58738',s*.034,-.079,0,.019,.013,.042);
    });
    for(const l of ['E','D']){
      const s=l==='E'?-1:1;
      parte('a'+l,p=>{
        if(ave)p(cor,s*.045,0,.033,.085,.027,.056);
        else {
          p(ponta,s*.134,0,0,.18,.038,.073);
          for(let j=0;j<3;j++)p('#8968b0',s*(.09+.128*j),.01,.075-j*.019,.113,.023,.135-j*.022);
        }
      });
    }
  }
  costura(u,tipo);

}
