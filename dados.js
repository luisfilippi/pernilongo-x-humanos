// Dados do jogo: passivas, nomes, lugares com água. Mexa aqui para balancear.
const PASSIVAS = [
  ['Asas turbo', 'Voa 18% mais rápido.', 'M12 12C7 3 2 5 3 9s6 4 9 3c5-9 10-7 9-3s-6 4-9 3v7'],
  ['Voo silencioso', 'Humanos só ouvem seu zumbido bem de perto.', 'M4 10v4h4l5 4V6L8 10zM17 9l4 6M21 9l-4 6'],
  ['Probóscide fina', 'Suga sangue 40% mais rápido.', 'M4 4l5 5M7 11l4-4 5 5-4 4zM14 14l6 6'],
  ['Saliva anestésica', 'A vítima demora o dobro para sentir a picada.', 'M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11zM10 14h4'],
  ['Casca grossa', 'Aguenta um golpe por vida.', 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z'],
  ['Reflexo relâmpago', '30% de chance de escapar de qualquer tapa.', 'M13 2L5 14h6l-1 8 9-13h-6z'],
  ['Barriga elástica', 'Barriga cheia não pesa no voo.', 'M12 4a7 8 0 1 0 0 16 7 8 0 0 0 0-16M8 12h8M5 12l3-2v4zM19 12l-3-2v4z'],
  ['Metabolismo lento', 'Gasta metade da energia.', 'M4 8h13v8H4zM20 11v2M7 11v2M10 11v2'],
  ['Camuflagem', 'Quase transparente, e os bots enxergam você mais tarde.', 'M3 12s4-6 9-6 9 6 9 6-4 6-9 6-9-6-9-6M4 20L20 4'],
  ['Faro de gente', 'Vê os humanos através das paredes.', 'M12 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6M5 20c0-5 3-7 7-7s7 2 7 7'],
  ['Radar de poça', 'Vê toda água parada através das paredes.', 'M12 13v0M8 16a6 6 0 1 1 8 0M5 19a10 10 0 1 1 14 0'],
  ['Pulmão blindado', 'Inseticida e citronela machucam 60% menos.', 'M12 4v8M12 12c-2-4-7-3-7 3v4h5v-5M12 12c2-4 7-3 7 3v4h-5v-5'],
  ['Pata de ventosa', 'Pousado, recupera vida e energia bem mais rápido.', 'M12 3v7M12 10l-7 9M12 10l7 9M3 20h5M16 20h5'],
  ['Sexto sentido', 'Avisa no instante em que alguém arma o golpe em você.', 'M12 3v10M12 18v1M4 6l2 2M20 6l-2 2'],
  ['Ovos expressos', 'Bota os ovos três vezes mais rápido.', 'M9 6c3 0 5 5 5 8a5 5 0 0 1-10 0c0-3 2-8 5-8M17 9l4 3-4 3'],
  ['Estômago eficiente', 'Precisa de 25% menos sangue para os ovos.', 'M9 3v5c0 3-5 3-5 8a5 5 0 0 0 9 3c2-3 7-2 7-7s-6-5-7-1'],
  ['Larva gulosa', 'Cresce com metade das algas.', 'M4 16c2-6 5 3 8-3s5 2 8-4M20 9v0'],
  ['Arrancada dupla', 'O impulso recarrega na metade do tempo.', 'M4 6l6 6-6 6M12 6l6 6-6 6'],
  ['Isolante elétrico', '65% de chance de sobreviver à raquete e ao mata-mosquito.', 'M8 3v5M16 3v5M6 8h12v4a6 6 0 0 1-12 0zM12 18v3'],
  ['Regeneração', 'Recupera vida o tempo todo.', 'M12 20S4 15 4 9a4 4 0 0 1 8-2 4 4 0 0 1 8 2c0 6-8 11-8 11M9 11h6M12 8v6'],
  // raras: só aparecem como mutação em quem nasceu mosquito da dengue
  ['Febre alta', 'Quem você pica fica lento e tremendo por 15 segundos.', 'M10 4a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0zM12 8v8'],
  ['Sede tigrada', 'Suga sangue 60% mais rápido.', 'M12 3s7 8 7 12a7 7 0 0 1-14 0c0-4 7-12 7-12M8 13h8M8 17h8'],
  ['Vulto', 'Depois do impulso, nada acerta você por 1 segundo.', 'M7 20V10a5 5 0 0 1 10 0v10l-2.500-2-2.500 2-2.500-2zM10 11v0M14 11v0'],
  ['Casca de tigre', 'Aguenta dois golpes a mais por vida.', 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM8 8l3 2M16 8l-3 2M8 13l3 1M16 13l-3 1'],
  ['Ovo no seco', 'Bota ovos até em pote que alguém virou.', 'M12 4c4 0 6 6 6 9a6 6 0 0 1-12 0c0-3 2-9 6-9M9 12l2 2 2-3 2 3'],
];
const N_BASE = 20, DENGUE = 1 << 28, CHANCE_DENGUE = .04;
const P = {TURBO:0,SILENCIO:1,PROBOSCIDE:2,ANESTESIA:3,CASCA:4,REFLEXO:5,ELASTICA:6,METABOLISMO:7,CAMUFLAGEM:8,FARO:9,RADAR:10,PULMAO:11,VENTOSA:12,SEXTO:13,OVOS:14,ESTOMAGO:15,LARVA:16,ARRANCADA:17,ISOLANTE:18,REGEN:19, FEBRE:20, SEDE:21, VULTO:22, TIGRE:23, SECO:24};
const tem = (mask, i) => (mask >> i & 1) === 1;
const conta = mask => { let n = 0; for (let i = 0; i < N_BASE; i++) n += mask >> i & 1; return n; };
const TODAS = (1 << N_BASE) - 1, RARAS = 31 << N_BASE;
const sortear = (fora, n) => { const l = PASSIVAS.map((_, i) => i).filter(i => i < N_BASE && !tem(fora, i)), r = []; while (r.length < n && l.length) r.push(l.splice(Math.random() * l.length | 0, 1)[0]); return r; };
// dengue: a mutação costuma ser rara
const mutacao = mask => { const raras = [20, 21, 22, 23, 24].filter(i => !tem(mask, i)); if (mask & DENGUE && raras.length && Math.random() < .7) return raras[Math.random() * raras.length | 0]; const l = sortear(mask, 1); return l.length ? l[0] : -1; };
const icone = (i, cls = '') => `<div class="ic ${cls} ${i >= N_BASE ? 'raro' : ''}" title="${PASSIVAS[i][0]}: ${PASSIVAS[i][1]}"><svg viewBox="0 0 24 24"><path d="${PASSIVAS[i][2]}"/></svg></div>`;
const precisa = mask => tem(mask, P.ESTOMAGO) ? 75 : 100;

const NOMES_M = ['Zezé', 'Zumira', 'Ferrão', 'Aedes Jr.', 'Muriçoca', 'Picolina', 'Drácula', 'Zuzu', 'Carapanã', 'Agulha'];
const NOMES_H = ['Dona Neide', 'Seu Jorge', 'Tia Lu', 'Cadu', 'Zé do Bar', 'Dona Cida', 'Juninho', 'Vó Tereza', 'Beto'];

// ---------- o bairro ----------
// As três casas usam a mesma planta; sx = -1 espelha. x/z das casas são locais e viram globais com CX().
const CASAS = [
  {n:'casa amarela', ox:0, sx:1, p:['#ffcf6a', '#ffb999', '#a8e4d8', '#c0e0f8', '#ffd8bc', '#a8432e'], sofa:['#c9445c', '#b23650'], colcha:'#7c5aa6', zap:1, vela:1, agua:[0, 1, 2, 3, 4, 5, 6, 7]},
  {n:'casa azul', ox:20, sx:-1, p:['#62b8ea', '#ffdc94', '#ffb4b0', '#b4e6c2', '#dccbf6', '#7d4a3a'], sofa:['#e0a030', '#c4851f'], colcha:'#d8574a', zap:1, vela:0, agua:[2, 4, 6, 7]},
  {n:'casa rosa', ox:-20, sx:1, p:['#ff9dba', '#bfe8c0', '#ffe0a4', '#e0c4f0', '#bcebf2', '#8c3a34'], sofa:['#2f7f86', '#245f68'], colcha:'#f0b93c', zap:0, vela:1, agua:[0, 1, 3, 5]},
];
const CX = (c, x) => CASAS[c].ox + CASAS[c].sx * x;
const AGUA_CASA = [{n:'Pneu velho', x:-7, y:.3, z:13.4, r:.3}, {n:'Caixa d’água', x:6.9, y:.86, z:13.7, r:.75}, {n:'Piscininha', x:.8, y:.24, z:13.3, r:1.05}, {n:'Pratinho da planta', x:.35, y:.09, z:5.35, r:.36}, {n:'Privada', x:2.4, y:.44, z:-.55, r:.2}, {n:'Tanque', x:6.3, y:.86, z:-5.5, r:.34}, {n:'Balde', x:3.7, y:.33, z:-.75, r:.2}, {n:'Pote do cachorro', x:1.6, y:.1, z:5.5, r:.17}];
const AGUAS = CASAS.flatMap((c, i) => c.agua.map(k => ({...AGUA_CASA[k], x: CX(i, AGUA_CASA[k].x), k, casa: i})));
// públicas; fixo = humano não consegue esvaziar
AGUAS.push({n:'Fonte da praça', x:0, y:.52, z:32, r:1.55, fixo:1}, {n:'Laguinho', x:1.5, y:.05, z:43.5, r:3, fixo:1}, {n:'Poça da rua', x:-9.6, y:.02, z:20.4, r:.8}, {n:'Fusca abandonado', x:-24.6, y:1.64, z:30.65, r:.36}, {n:'Pilha de pneus', x:-15.2, y:.62, z:34.5, r:.3}, {n:'Banheira velha', x:-26.5, y:.555, z:42, r:.55}, {n:'Latão', x:-17, y:.85, z:44.5, r:.32}, {n:'Balde de gelo do bar', x:27.1, y:1.25, z:26.6, r:.18}, {n:'Bueiro', x:10.6, y:.03, z:16.2, r:.35, fixo:1}, {n:'Garrafas do beco', x:10.2, y:.26, z:1.5, r:.2}, {n:'Lona da quadra', x:27.8, y:.3, z:46, r:.7});
const FLORES = CASAS.flatMap((_, i) => [{n:'Flor do vaso', x:CX(i, .35), y:1.15, z:5.35}, {n:'Fruteira', x:CX(i, 3.4), y:1.02, z:1.35}, {n:'Flor da cabeceira', x:CX(i, -5.35), y:.95, z:-5.6}, {n:'Canteiro', x:CX(i, -7.4), y:.65, z:11.3}]).concat([{n:'Canteiro da praça', x:-7, y:.65, z:29}, {n:'Canteiro da praça', x:7, y:.65, z:35}, {n:'Bananeira', x:-28, y:1.5, z:36}, {n:'Bananeira', x:-13.6, y:1.5, z:27}, {n:'Petisco do bar', x:18.5, y:.92, z:26.2}, {n:'Flor do lago', x:5.6, y:.65, z:43.5}]);
const TEIAS = CASAS.flatMap((_, i) => [{x:CX(i, -7.6), y:2.45, z:5.6, cx:CX(i, -3), cz:3}, {x:CX(i, 7.6), y:2.45, z:-.4, cx:CX(i, 5.5), cz:-3}, {x:CX(i, -1.4), y:2.45, z:-.4, cx:CX(i, -5), cz:-3}]).concat([{x:-24.6, y:1.75, z:31.6, cx:-20, cz:34}, {x:29.5, y:2.6, z:32.4, cx:22, cz:26}, {x:9, y:1.6, z:-3, cx:10, cz:4}]);
const ZAPS = CASAS.map((c, i) => c.zap && {x:CX(i, 4.6), y:2.05, z:.22}).filter(Boolean).concat([{x:24, y:2.2, z:32.75, inv:1}]);
const VELAS = CASAS.map((c, i) => c.vela && {x:CX(i, -6.4), y:.82, z:9.4, r:1.25}).filter(Boolean);
const VENTS = CASAS.map((_, i) => ({x:CX(i, -2.2), y:1.25, z:.5}));

// limites do mapa
const MUNDO = {x0:-30, x1:30, z0:-7, z1:48};
// caminhos dos bots: primeiro os das casas (24 por casa), depois rua, praça, terreno, bar e quadra
const NO_CASA = [[-3.5,3.2],[-.3,3.2],[-4,0],[-4,-1.2],[0,0],[.6,-1.8],[1,3.2],[3.2,3.2],[5.5,2.6],[5.5,0],[5.5,-1.6],[-1,-3],[3,-4],[-3.5,6],[6,6],[-3.5,8.5],[0,10],[5.5,8.5],[-3.2,12.2],[4,11.4],[-2.6,-3],[-6.4,3],[-5.2,-3.4],[-3.2,15]];
const LIG_CASA = [[0,1],[0,2],[0,13],[1,4],[1,6],[2,3],[3,20],[20,11],[11,5],[4,5],[5,12],[12,10],[10,9],[9,8],[8,7],[7,6],[8,14],[14,17],[13,15],[15,16],[16,17],[15,18],[18,16],[16,19],[17,19],[0,21],[3,22],[18,23]];
const NC = NO_CASA.length, NOS = CASAS.flatMap((_, c) => NO_CASA.map(n => [CX(c, n[0]), n[1]])), LIG = CASAS.flatMap((_, c) => LIG_CASA.map(l => [l[0] + c * NC, l[1] + c * NC]));
{ const g = NOS.length, pub = [[-26,18.5],[-13,18.5],[0,18.5],[13,18.5],[26,18.5], [0,24],[-5,28],[5,28],[-4,33],[4,33],[0,37],[-6,39],[8,39], [-19,24],[-20,31],[-22,36],[-17,39],[-22,44], [21,21.6],[21,25],[18,28.6],[25.4,29.4], [14.5,38],[21,37],[21,44], [CX(0,-3.2),17],[CX(1,-3.2),17],[CX(2,-3.2),17]];
  NOS.push(...pub); [[0,1],[1,2],[2,3],[3,4],[2,5],[5,6],[5,7],[6,8],[7,9],[8,10],[9,10],[10,11],[10,12],[1,13],[13,14],[14,15],[14,16],[15,16],[15,17],[16,17],[3,18],[4,18],[18,19],[19,20],[19,21],[12,22],[22,23],[23,24],[9,12],[8,11],[25,2],[25,1],[26,3],[26,4],[27,0],[27,1]].forEach(l => LIG.push([l[0] + g, l[1] + g])); [0, 1, 2].forEach(c => LIG.push([c * NC + 23, g + 25 + c])); }
// missões de cada vida: id, texto, quantidade
const MISSOES = [['gente', 'Pique 3 pessoas diferentes', 3], ['cabeca', 'Pique alguém na cabeça', 1], ['folga', 'Pique alguém deitado ou sentado', 1], ['bote', 'Desvie do bote de um predador', 1], ['tapa', 'Escape de um golpe de humano', 1], ['nectar', 'Beba néctar em 2 plantas', 2], ['casas', 'Entre nas 3 casas', 3], ['voo', 'Voe 200 metros', 200], ['gole', 'Sugue 35% de uma vez só', 1], ['parede', 'Pouse numa parede ou no teto', 1], ['fonte', 'Passe pela fonte da praça', 1], ['bar', 'Visite o Bar do Zé', 1]];
// melhorias do humano
const MELHORIAS = [['braco', 'Braço rápido', 'Golpes recarregam 35% mais rápido.'], ['raquete', 'Raquete turbinada', 'Raquete com mais alcance e área.'], ['chinelo', 'Chinelo teleguiado', 'O chinelo é maior e volta mais cedo.'], ['spray', 'Inseticida forte', 'O spray dura o dobro.'], ['tenis', 'Tênis novo', 'Você anda e corre 20% mais rápido.'], ['pele', 'Pele sensível', 'Sente a picada na metade do tempo.'], ['ouvido', 'Ouvido de mãe', 'Vê onde estão os mosquitos num raio de 6 metros.'], ['sangue', 'Sangue forte', 'Recupera sangue três vezes mais rápido.']];
// acontecimentos do bairro: nome, aviso, duração
const EVENTOS = {chuva: ['Temporal', 'Mosquito: procure abrigo, os pingos derrubam. A água parada volta a encher.', 48], fumace: ['Lá vem o carro do fumacê!', 'A nuvem toma a rua. Voe alto ou entre numa casa.', 40], apagao: ['Apagão no bairro', 'No escuro, os humanos enxergam muito menos.', 36], agente: ['Agente de saúde na área', 'Ele corre, usa spray e vira toda água parada que encontra.', 55], churrasco: ['Festa na praça', 'Todo mundo junto: sangue à vontade perto da fonte.', 45]};
const VIZ = NOS.map((_, i) => LIG.filter(l => l.includes(i)).map(l => l[0] === i ? l[1] : l[0]));
