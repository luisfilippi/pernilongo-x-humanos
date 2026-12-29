// Multiplayer. Cada jogador manda no próprio personagem; um deles (o anfitrião) simula os bots.
// Tudo vai por "presence", que qualquer pessoa na sala pode enviar. Eventos vão numa fila curta com número de série.
const REDE = {sala: null, lobby: null, eu: 'eu' + (Math.random() * 1e6 | 0), entrei: Date.now(), anfitriao: true, seq: 0, fila: [], vistos: {}, desde: 0, on: false, pares: []};
const E = new Map(); // todas as entidades por id
const R2 = v => Math.round(v * 100) / 100, num = (v, a, b, d = 0) => typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : d, txt = (v, n = 14) => typeof v === 'string' ? v.slice(0, n) : '?';
const empacota = e => e.t === 'x' ? [e.id, 'x', e.k, R2(e.x), R2(e.y), R2(e.z), R2(e.ry), e.st, R2(e.gir || 0), e.ia?.alvo || 0] : e.t === 'm' ? [e.id, 'm', e.n, R2(e.x), R2(e.y), R2(e.z), R2(e.ry), R2(e.rx || 0), e.st, Math.round(e.b), e.mask, e.g, e.on || 0, e.cor] : [e.id, 'h', e.n, R2(e.x), R2(e.y || 0), R2(e.z), R2(e.ry), R2(e.rx || 0), e.tool, e.act, e.pose, Math.round(e.hp), Math.round((e.coceira || 0) * 9), e.sc, e.cor, e.febre > 0 ? 1 : 0];
function recebeEnt(a, dono, bot) {
  if (!Array.isArray(a) || (a[1] !== 'm' && a[1] !== 'h' && a[1] !== 'x')) return; if (a[1] === 'x') { if (!bot || !/^x\d{1,2}$/.test(a[0]) || !TOCAS[+a[0].slice(1)]) return; const e = E.get(a[0]) || novoInimigo(+a[0].slice(1)); e.dono = dono; e.tx = num(a[3], -50, 50); e.ty = num(a[4], -1, 9); e.tz = num(a[5], -50, 50); e.try = num(a[6], -99, 99); e.st = num(a[7], 0, 5) | 0; e.gir = num(a[8], -9, 9); e.alvoV = a[9] ? txt(a[9], 40) : 0; return; } const id = txt(a[0], 40); if (!bot && id !== dono) return; if (bot && !/^b\w{1,8}$/.test(id)) return;
  let e = E.get(id); if (e && e.t !== a[1]) { tiraEnt(id); e = null; }
  if (!e) e = novaEnt({id, t: a[1], n: '', x: num(a[3], -50, 50), y: num(a[4], -5, 9), z: num(a[5], -50, 50), ry: 0, cor: num(a[1] === 'm' ? a[13] : a[14], 0, a[1] === 'm' ? 9 : totalVisuais-1) | 0, mask: num(a[1] === 'm' ? a[10] : 0, 0, 2 ** 30) | 0});
  e.dono = dono; e.bot = bot; e.visto = performance.now(); e.n = txt(a[2]); e.tx = num(a[3], -50, 50); e.ty = num(a[4], -5, 9); e.tz = num(a[5], -50, 50); e.try = num(a[6], -99, 99); e.rx = num(a[7], -2, 2);
  if (e.t === 'm') { e.st = num(a[8], 0, 5) | 0; e.b = num(a[9], 0, 100); const m = num(a[10], 0, 2 ** 30) | 0; if ((m ^ e.mask) & DENGUE) refazModelo(e, m); e.mask = m; e.g = num(a[11], 1, 9999, 1) | 0; e.on = a[12] ? txt(a[12], 40) : 0; }
  else { e.tool = num(a[8], 0, 3) | 0; e.act = num(a[9], 0, 5) | 0; e.pose = num(a[10], 0, 3) | 0; e.hp = num(a[11], 0, 100); e.coceira = num(a[12], 0, 9) / 9; e.sc = num(a[13], 0, 99999) | 0; e.febre = a[15] ? 1 : 0; }
}
function novaEnt(e) { Object.assign(e, {fase: Math.random() * 9, tx: e.x, ty: e.y, tz: e.z, try: e.ry}); if (e.t === 'm') { e.st ??= 1; e.b ??= 0; e.g ??= 1; e.mask ??= 0; e.mesh = modeloMosquito(e.cor, !!(e.mask & DENGUE)); } else { Object.assign(e, {tool: 0, act: 0, pose: 0, hp: 100, coceira: 0, sc: 0, febre: 0, rx: 0, ...e}); e.mesh = modeloHumano(e.cor); } E.set(e.id, e); return e; }
function descarta(m) { const u = m.userData; if (u.sm) { cena.remove(u.sm); u.sm.material.dispose(); } if (u.larva) soltaAtor(u.larva); if (u.ling) cena.remove(u.ling, u.bolinha); soltaAtor(m); }
function refazModelo(e, m) { descarta(e.mesh); e.mesh = modeloMosquito(e.cor, !!(m & DENGUE)); }
function tiraEnt(id) { const e = E.get(id); if (e) { descarta(e.mesh); E.delete(id); } }
// evento: aplica aqui e manda para os outros
function evento(...a) { REDE.fila.push([++REDE.seq, ...a]); if (REDE.fila.length > 16) REDE.fila.shift(); trataEvento(a, REDE.eu); }
function chegou(ch) {
  const agora = performance.now(); REDE.pares = ch.peers.filter(p => !p.sameTab && p.kind === 'viewer' && p.presence && p.presence.v === 3);
  for (const p of ch.left) { const id = p.peer; delete REDE.vistos[id]; tiraEnt(id); }
  const novo = anfitriaoAtual();
  for (const p of REDE.pares) { const d = p.presence, id = p.peer;
    if (d.hid || !Array.isArray(d.me)) tiraEnt(id); else recebeEnt(d.me, id, false);
    if (id === novo && Array.isArray(d.bots)) { const s = new Set(); d.bots.slice(0, 40).forEach(b => { recebeEnt(b, id, true); if (Array.isArray(b)) s.add(b[0]); }); for (const e of [...E.values()]) if (e.bot && !s.has(e.id)) tiraEnt(e.id); if (Array.isArray(d.ag)) AGUAS.forEach((a, i) => { if (!d.ag[i] !== !a.seca) mudaAgua(i, d.ag[i] ? 45 : 0); }); if (Array.isArray(d.evt) && !JOGO.evt && EVENTOS[d.evt[0]]) comecaEvento(d.evt[0], num(d.evt[1], 1, 120)); }
    if (Array.isArray(d.ev)) { const u = REDE.vistos[id]; let m = u ?? -1; for (const e of d.ev.slice(-16)) if (Array.isArray(e) && typeof e[0] === 'number') { if (u !== undefined && e[0] > u) { try { trataEvento(e.slice(1), id); } catch (x) { console.warn(x); } } m = Math.max(m, e[0]); } REDE.vistos[id] = Math.max(m, 0); }
  }
}
function anfitriaoAtual() { const vivos = REDE.pares.filter(p => !p.presence.hid && Date.now() - p.updatedAt < 4000).map(p => ({id: p.peer, j: num(p.presence.j, 0, 1e15, 1e15), h: p.presence.h ? 1 : 0})); if (!document.hidden) vivos.push({id: REDE.eu, j: REDE.entrei, h: REDE.anfitriao && REDE.assumiu ? 1 : 0}); const hs = vivos.filter(v => v.h), l = (hs.length ? hs : vivos).sort((a, b) => a.j - b.j || (a.id < b.id ? -1 : 1)); return l.length ? l[0].id : REDE.eu; }
function confereAnfitriao() { const sou = !REDE.sala || (performance.now() > REDE.desde && anfitriaoAtual() === REDE.eu); if (sou && !REDE.anfitriao) for (const e of E.values()) if (e.bot) { e.dono = REDE.eu; e.ia = null; } REDE.anfitriao = sou; REDE.assumiu = sou; }
let enviaEm = 0;
function envia(dt) { if (!REDE.sala || (enviaEm -= dt) > 0) return; enviaEm = .07; const eu = JOGO.eu, d = {v: 3, j: REDE.entrei, h: REDE.anfitriao ? 1 : 0, hid: document.hidden ? 1 : null, me: eu && !JOGO.morto ? empacota(eu) : null, ev: REDE.fila, tk: Math.floor(performance.now() / 500)}; if (REDE.anfitriao) { d.bots = [...E.values()].filter(e => e.bot).map(empacota); d.ag = AGUAS.map(a => a.seca > 0 ? 1 : 0); d.evt = JOGO.evt ? [JOGO.evt.k, Math.round(JOGO.evt.resta)] : null; } else d.bots = d.ag = d.evt = null; REDE.sala.presence(d).catch(e => { if (e && e.code === 'invalid_argument') console.warn(e.message); }); }
async function conectaLobby() { let r = null; try { r = window.claude && await window.claude.use('room'); } catch {} REDE.lobby = r; REDE.on = !!r; return !!r; }
async function entraSala(nome) {
  if (REDE.sala) { try { REDE.para?.(); await REDE.sala.leave(); } catch {} REDE.sala = null; } for (const e of [...E.values()]) if (e !== JOGO.eu) tiraEnt(e.id); REDE.vistos = {}; REDE.pares = []; if (!REDE.lobby) return false;
  try { const s = await REDE.lobby.join(nome); const meu = () => { const p = s.peers().find(p => p.sameTab); if (p) REDE.eu = p.peer; return !!p; }; for (let i = 0; i < 30 && !meu(); i++) await new Promise(r => setTimeout(r, 100)); if (!meu()) throw 0; REDE.entrei = Date.now(); REDE.anfitriao = false; REDE.assumiu = false; REDE.desde = performance.now() + 1800; REDE.sala = s; REDE.para = s.onPeers(chegou, () => { REDE.sala = null; REDE.pares = []; for (const e of [...E.values()]) if (e !== JOGO.eu && !e.bot) tiraEnt(e.id); avisa('A conexão com a sala caiu', 'A partida continua só com bots.'); }); return true; } catch (e) { console.warn('sala', e && e.code); return false; }
}
document.addEventListener('visibilitychange', () => { enviaEm = 0; if (REDE.sala) envia(1); });
