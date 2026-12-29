// Música gravada. O navegador só libera o áudio após interação.
const trilha = (() => {
  const banco = new Map();
  let ligada=true, ativa, alvo='', pedido=0, desbloqueada=false, segura=0;
  try { ligada=localStorage.getItem('bairro-musica')!=='0'; } catch {}
  function botoes(){
    for(const b of document.querySelectorAll('[data-musica]')){
      b.setAttribute('aria-pressed',String(ligada));
      b.textContent=ligada?'♫ Música ligada':'♫ Música desligada';
    }
  }
  function parar(){
    if(!ativa)return;
    const {g,fonte}=ativa,t=AC.currentTime;
    g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(0,t,.08);
    fonte.stop(t+.48);ativa=null;
  }
  async function muda(nome){
    if(nome===alvo)return;
    alvo=nome; const id=++pedido;
    if(!nome){parar();return;}
    try{
      if(!banco.has(nome))banco.set(nome,fetch(nome+'.mp3').then(r=>{
        if(!r.ok)throw Error(nome);
        return r.arrayBuffer();
      }).then(b=>AC.decodeAudioData(b)));
      const buffer=await banco.get(nome);
      if(id!==pedido)return;
      parar();
      const fonte=AC.createBufferSource(),g=AC.createGain();
      fonte.buffer=buffer;fonte.loop=true;
      const batidas={menu:460800,dia:411424,noite:576000,perigo:320000};
      fonte.loopEnd=Math.min(buffer.duration,batidas[nome]/24000);
      g.gain.value=0;fonte.connect(g).connect(mestre);
      g.gain.setTargetAtTime(.27,AC.currentTime,.17);
      fonte.start();ativa={fonte,g};
    }catch(e){
      banco.delete(nome);
      if(id===pedido){parar();ligada=false;alvo='';botoes();}
    }
  }
  function atualiza(){
    if(!desbloqueada||!AC||!ligada||document.hidden){if(alvo)muda('');return;}
    if(JOGO.fase!=='jogo'){segura=0;muda('menu');return;}
    if(JOGO.perigo>0)segura=performance.now()+2400;
    muda(performance.now()<segura?'perigo':DIA.hora>=18||DIA.hora<6?'noite':'dia');
  }
  function inicia(){
    ligaSom();desbloqueada=!!AC;atualiza();
  }
  for(const evt of ['pointerdown','keydown'])addEventListener(evt,inicia,{once:true});
  document.addEventListener('click',ev=>{
    if(!ev.target.closest('[data-musica]'))return;
    ligada=!ligada;try{localStorage.setItem('bairro-musica',ligada?'1':'0');}catch{}
    botoes();inicia();
  });
  document.addEventListener('visibilitychange',atualiza);
  botoes();return {atualiza,botoes};
})();
