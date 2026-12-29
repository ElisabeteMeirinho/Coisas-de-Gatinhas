const $=id=>document.getElementById(id);
const CHAINS={
 tecido:['Retalho de tecido','Mantinha dobrada','Almofada costurada','Caminha de vime','Toca aconchegante','Cantinho de descanso'],
 comida:['Lata de alimento','Pote de ração','Refeição preparada','Kit de alimentação','Estação de alimentação'],
 brinquedo:['Fio colorido','Novelo','Brinquedo de tecido','Kit de brinquedos','Túnel de brincadeiras','Circuito de diversão'],
 obra:['Material de reparo','Ferramentas','Arranhador','Árvore de escalada','Torre felina','Ponte de escalada']
};
const CHAIN_LABELS={tecido:'Conforto',comida:'Alimentação',brinquedo:'Brincadeiras',obra:'Reforma'};
const ITEM_ART={
 tecido:['items/tecido-0.webp','items/tecido-1.webp','scenes/14_almofadas.png','scenes/15_caminha_gatos.png','shelter/cave-bed.webp','shelter/cubby.webp'],
 comida:['items/comida-0.webp','items/comida-1.webp','items/comida-2.webp','items/comida-3.webp','shelter/feeding-station.webp'],
 brinquedo:['items/brinquedo-0.webp','items/brinquedo-1.webp','items/brinquedo-2.webp','items/brinquedo-3.webp','shelter/play-tunnel.webp','shelter/toy-basket.webp'],
 obra:['items/obra-0.webp','items/obra-1.webp','items/obra-2.webp','shelter/cat-tree.webp','shelter/cat-tower.webp','shelter/wall-steps.webp']
};
const GENERATORS={workshop:{name:'Oficina',families:['obra','tecido'],description:'Reparo ou conforto'},care:{name:'Cuidados',families:['comida','brinquedo'],description:'Alimento ou brinquedo'}};
const REFORMS=[{id:'sala',name:'Sala da janela azul',need:1},{id:'cozinha',name:'Cozinha acolhedora',need:2},{id:'estufa',name:'Estufa de flores',need:3},{id:'estacao',name:'Estação antiga',need:4},{id:'quarto',name:'Quarto das lembranças',need:5},{id:'jardim',name:'Jardim secreto',need:6},{id:'biblioteca',name:'Biblioteca da vila',need:7},{id:'comunidade',name:'Espaço comunitário',need:8},{id:'acabamento',name:'Últimos detalhes',need:9},{id:'inauguracao',name:'Casa dos Recomeços',need:10}];
const CAPITULO={nome:'A Casa dos Recomeços',texto:'Ajude Suspiro e Fúria a recuperar um abrigo com a ajuda dos amigos da vila.'};
const STOCK_SIZE=4;
const validPiece=p=>p&&Object.hasOwn(CHAINS,p.c)&&Number.isInteger(p.l)&&p.l>=0&&p.l<CHAINS[p.c].length?{c:p.c,l:p.l}:null;
const newState=()=>({energy:22,max:30,last:Date.now(),coins:260,stars:2,board:Array(25).fill(null),stock:Array(STOCK_SIZE).fill(null),discovered:{},pulls:{workshop:0,care:0},bonusClaimed:-1,bonusDelivered:0,challengeStage:0,challengeCredits:0,challengeWins:{sort:0,memory:0,match3:0},bags:{},orders:[],delivered:0,reforms:[],gift:'',ch:0,chapterProgress:0,storySeen:{},storyUnlocked:1,storyVersion:2});
function normalizeState(raw){
 const legacy=!!raw&&raw.storyVersion!==2,s={...newState(),...(raw||{})};
 s.board=Array.isArray(s.board)&&s.board.length===25?s.board.map(validPiece):Array(25).fill(null);
 s.stock=Array.from({length:STOCK_SIZE},(_,i)=>validPiece(s.stock?.[i]));
 s.discovered=Object.fromEntries(Object.keys(CHAINS).map(c=>[c,Math.min(CHAINS[c].length-1,Math.max(-1,Number.isInteger(s.discovered?.[c])?s.discovered[c]:-1,...[...s.board,...s.stock].filter(p=>p?.c===c).map(p=>p.l)))]));
 s.pulls=Object.fromEntries(Object.keys(GENERATORS).map(id=>[id,Math.max(0,Number.isSafeInteger(s.pulls?.[id])?s.pulls[id]:0)]));
 s.bags=Object.fromEntries(Object.entries(GENERATORS).map(([id,g])=>[id,Array.isArray(s.bags?.[id])&&s.bags[id].length<=4&&s.bags[id].every(c=>g.families.includes(c))&&g.families.every(c=>s.bags[id].filter(x=>x===c).length<=2)?s.bags[id]:[]]));
 s.reforms=Array.isArray(s.reforms)?s.reforms:[];
 s.ch=Math.max(0,Math.min(10,Number.isInteger(s.ch)?s.ch:0));s.chapterProgress=Math.max(0,Math.min(2,Number.isInteger(s.chapterProgress)?s.chapterProgress:0));
 s.delivered=Math.min(30,s.ch*3+s.chapterProgress);s.bonusClaimed=Number.isInteger(s.bonusClaimed)?Math.max(-1,Math.min(s.delivered,s.bonusClaimed)):-1;s.bonusDelivered=Math.max(0,Number.isInteger(s.bonusDelivered)?s.bonusDelivered:0);
 s.max=30;s.energy=Math.max(0,Math.min(s.max,Number.isFinite(s.energy)?s.energy:22));s.last=Number.isFinite(s.last)?s.last:Date.now();s.coins=Math.max(0,Number.isFinite(s.coins)?s.coins:260);s.stars=Math.max(0,Number.isFinite(s.stars)?s.stars:2);
 s.storySeen=s.storySeen&&typeof s.storySeen==='object'?s.storySeen:{};
 if(legacy){s.ch=0;s.chapterProgress=0;s.storySeen={};s.storyUnlocked=1;s.storyVersion=2;s.orders=[];s.reforms=[];s.delivered=0;s.bonusClaimed=-1;}
 s.challengeWins=Object.fromEntries(["sort","memory","match3"].map(k=>[k,Math.max(0,Number.isSafeInteger(s.challengeWins?.[k])?s.challengeWins[k]:0)]));
 const target=s.ch<2?1:s.ch<6?2:3;s.challengeCredits=!legacy&&s.challengeStage===s.delivered&&Number.isInteger(s.challengeCredits)?Math.max(0,Math.min(target-1,s.challengeCredits)):0;s.challengeStage=s.delivered;
 return s;
}
