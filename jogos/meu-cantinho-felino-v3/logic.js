(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.Felino=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const MODES=['merge','encaixe','busca','trinca','caminho'];
const CATALOG=[
 {id:'bed',name:'Caminha',price:120,art:0,kind:'floor',size:39,desc:'Um sono macio para Suspiro.'},
 {id:'tower',name:'Arranhador',price:300,art:1,kind:'floor',size:47,desc:'Pular, escalar e afiar as garrinhas.'},
 {id:'bridge',name:'Ponte felina',price:250,art:2,kind:'wall',size:57,desc:'Um novo caminho pelas paredes.'},
 {id:'yarn',name:'Novelo',price:65,art:3,kind:'floor',size:20,desc:'Uma brincadeira de patinhas.'},
 {id:'bowls',name:'Comedouro',price:55,art:4,kind:'floor',size:28,desc:'Água e comida à disposição.'},
 {id:'tunnel',name:'Túnel',price:185,art:5,kind:'floor',size:40,desc:'Um esconderijo divertido.'},
 {id:'basket',name:'Cestinha',price:150,art:6,kind:'floor',size:32,desc:'Um cantinho só dela.'},
 {id:'mouse',name:'Ratinho',price:85,art:7,kind:'floor',size:18,desc:'O brinquedo favorito de Suspiro.'},
 {id:'wand',name:'Varetinha',price:95,art:8,kind:'floor',size:22,desc:'Para brincar e gastar energia.'}
];
const byId=id=>CATALOG.find(i=>i.id===id);
const SLOTS=[
 {id:'wall1',x:49,y:22,kind:'wall'},{id:'wall2',x:49,y:38,kind:'wall'},
 {id:'floor1',x:20,y:58,kind:'floor'},{id:'floor2',x:78,y:58,kind:'floor'},
 {id:'floor3',x:25,y:78,kind:'floor'},{id:'floor4',x:73,y:78,kind:'floor'},
 {id:'floor5',x:46,y:91,kind:'floor'}
];
const rewards={merge:90,encaixe:110,busca:85,trinca:120,caminho:110};
const reward=(mode,level)=>rewards[mode]+Math.min(100,(level-1)*8);
const DEBRIS=[{name:'Papéis velhos',x:17,y:69,size:25},{name:'Caixa rasgada',x:81,y:66,size:27},{name:'Folhas e poeira',x:42,y:86,size:24},{name:'Pano sujo',x:78,y:89,size:25}];
const STAINS=[{name:'Poeira perto da janela',x:36,y:61,size:21},{name:'Marcas no piso',x:61,y:78,size:23},{name:'Sujeira no canto',x:21,y:93,size:22}];
const SCRUB_PASSES=3;
const PAINTS=[{id:'original',name:'Original',color:null,price:90},{id:'rose',name:'Rosa antigo',color:'#cb8e98',price:110},{id:'lavender',name:'Lavanda',color:'#a89ac9',price:120},{id:'blue',name:'Azul sereno',color:'#7eafc8',price:120},{id:'sage',name:'Verde sálvia',color:'#91b599',price:110},{id:'cream',name:'Creme',color:'#e9d6b2',price:100}];
const RENOVATION_COSTS={kit:80,floor:120,walls:180};
const upgradeCost=(stage,room)=>RENOVATION_COSTS[stage]+room*20;
const blankRoom=()=>({kit:false,cleaned:[],scrubbed:STAINS.map(()=>0),floor:false,restored:false,painted:false,paint:'original',paints:[]});
function normalRoom(raw){
 const r=raw||{},old=!Object.hasOwn(r,'kit'),finished=r.restored===true;
 const cleaned=finished?DEBRIS.map((_,i)=>i):[...new Set(Array.isArray(r.cleaned)?r.cleaned.filter(x=>Number.isInteger(x)&&DEBRIS[x]):[])];
 const paint=PAINTS.some(p=>p.id===r.paint)?r.paint:'original';
 const scrubbed=finished||r.floor===true?STAINS.map(()=>SCRUB_PASSES):STAINS.map((_,i)=>Math.max(0,Math.min(SCRUB_PASSES,Math.floor(Number(r.scrubbed?.[i])||0))));
 const painted=finished&&(old||r.painted===true);
 const paints=[...new Set([...(Array.isArray(r.paints)?r.paints.filter(id=>PAINTS.some(p=>p.id===id)):[]),...(painted?[paint]:[]),...(finished&&old?['original']:[])])];
 return {kit:finished||r.floor===true||r.kit===true||(old&&cleaned.length>0),cleaned,scrubbed,floor:finished||r.floor===true,restored:finished,painted,paint,paints};
}
const newState=()=>({version:1,coins:80,affection:0,unlocked:1,owned:[],placements:{},positions:{},renovation:[blankRoom(),blankRoom()],levels:Object.fromEntries(MODES.map(x=>[x,1])),rounds:{},wins:Object.fromEntries(MODES.map(x=>[x,0])),album:0,furia:false});
function normalise(raw){const base=newState();if(!raw||raw.version!==1)return base;return {...base,...raw,coins:Math.max(0,Math.floor(Number(raw.coins)||0)),owned:[...new Set(Array.isArray(raw.owned)?raw.owned.filter(x=>byId(x)):[])],placements:raw.placements||{},positions:raw.positions&&typeof raw.positions==='object'?raw.positions:{},renovation:base.renovation.map((_,i)=>normalRoom(raw.renovation?.[i])),levels:{...base.levels,...raw.levels},wins:{...base.wins,...raw.wins},rounds:Object.fromEntries(Object.entries(raw.rounds||{}).filter(([k,v])=>k==="merge"||(MODES.includes(k)&&v?.design===2)))}}
function canBuy(s,id){const t=byId(id);return !!t&&!s.owned.includes(id)&&s.coins>=t.price}
function buy(s,id){if(!canBuy(s,id))return false;s.owned.push(id);s.coins-=byId(id).price;return true}
function placedCount(s){return Object.keys(s.placements).length}
function place(s,id,room,slot){const t=byId(id),p=SLOTS.find(x=>x.id===slot);if(!t||!s.owned.includes(id)||!p||p.kind!==t.kind||room<0||room>=s.unlocked)return false;const dest=room+':'+slot; if(s.placements[dest]&&s.placements[dest]!==id)return false;for(const [k,v] of Object.entries(s.placements))if(v===id)delete s.placements[k];s.placements[dest]=id;delete s.positions[id];return true}
function remove(s,id){for(const [k,v] of Object.entries(s.placements))if(v===id){delete s.placements[k];delete s.positions[id];return true}return false}
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
function getPlacement(s,id){
 const key=Object.keys(s.placements).find(k=>s.placements[k]===id);if(!key)return null;
 const [room,slot]=key.split(':'),custom=s.positions?.[id],legacy=SLOTS.find(x=>x.id===slot);
 if(custom&&custom.room===Number(room)&&Number.isFinite(custom.x)&&Number.isFinite(custom.y))return {room:Number(room),x:custom.x,y:custom.y,scale:Number.isFinite(custom.scale)?clamp(custom.scale,.65,1.2):1,flip:!!custom.flip};
 return legacy?{room:Number(room),x:legacy.x,y:legacy.y,scale:1,flip:false}:null;
}
function placeAt(s,id,room,x,y,scale,flip){
 const item=byId(id),old=getPlacement(s,id);if(!item||!s.owned.includes(id)||!Number.isInteger(room)||room<0||room>=s.unlocked||!Number.isFinite(x)||!Number.isFinite(y))return false;
 scale=clamp(Number.isFinite(scale)?scale:old?.scale??1,.65,1.2);const half=item.size*scale/2;
 x=clamp(x,half+1,99-half);y=clamp(y,item.kind==='wall'?18:Math.max(55,48+half*.45),item.kind==='wall'?44:Math.min(92,99-half*.45));
 for(const [k,v] of Object.entries(s.placements))if(v===id)delete s.placements[k];
 s.placements[room+':free-'+id]=id;s.positions[id]={room,x,y,scale,flip:flip??old?.flip??false};
 return true;
}
function roomState(s,room){return Number.isInteger(room)&&room>=0&&room<s.unlocked?s.renovation[room]:null}
function cleaningDone(r){return !!r?.kit&&r.cleaned.length===DEBRIS.length&&r.scrubbed.every(x=>x>=SCRUB_PASSES)}
function buyUpgrade(s,room,stage){
 const r=roomState(s,room);if(!r||!Object.hasOwn(RENOVATION_COSTS,stage))return false;
 const allowed=stage==='kit'?!r.kit:stage==='floor'?cleaningDone(r)&&!r.floor:r.floor&&!r.restored;
 const cost=upgradeCost(stage,room);if(!allowed||s.coins<cost)return false;
 s.coins-=cost;if(stage==='kit')r.kit=true;else if(stage==='floor')r.floor=true;else r.restored=true;return true
}
function cleanDebris(s,room,id){const r=roomState(s,room);if(!r?.kit||r.floor||!Number.isInteger(id)||!DEBRIS[id]||r.cleaned.includes(id))return false;r.cleaned.push(id);return true}
function scrubArea(s,room,id,passes=1){const r=roomState(s,room);if(!r?.kit||r.floor||r.cleaned.length!==DEBRIS.length||!Number.isInteger(id)||!STAINS[id]||r.scrubbed[id]>=SCRUB_PASSES||!Number.isInteger(passes)||passes<1||passes>SCRUB_PASSES)return false;r.scrubbed[id]=Math.min(SCRUB_PASSES,r.scrubbed[id]+passes);return true}
function restoreRoom(s,room){return buyUpgrade(s,room,'walls')}
function paintCost(s,room,id){const r=roomState(s,room),p=PAINTS.find(p=>p.id===id);return !r||!p?Infinity:r.paints.includes(id)?0:p.price+room*10}
function setPaint(s,room,id){const r=roomState(s,room),cost=paintCost(s,room,id);if(!r?.restored||!Number.isFinite(cost)||s.coins<cost)return false;s.coins-=cost;if(!r.paints.includes(id))r.paints.push(id);r.paint=id;r.painted=true;return true}
function roomProgress(s,room){const r=s.renovation[room];if(!r)return 0;return Math.round((r.kit?5:0)+10*r.cleaned.length/DEBRIS.length+15*r.scrubbed.reduce((a,b)=>a+b,0)/(STAINS.length*SCRUB_PASSES)+(r.floor?20:0)+(r.restored?30:0)+(r.painted?20:0))}
function nextUpgrade(s,room){
 const r=roomState(s,room);if(!r)return null;
 if(!r.kit)return {stage:'kit',name:'Kit de limpeza',cost:upgradeCost('kit',room),desc:'Prepare os materiais para começar a limpar.'};
 if(r.cleaned.length<DEBRIS.length)return {stage:'clear',name:'Retirar a bagunça',cost:0,desc:(DEBRIS.length-r.cleaned.length)+' objetos ainda precisam ser retirados.'};
 if(!cleaningDone(r))return {stage:'scrub',name:'Esfregar o piso',cost:0,desc:'Esfregue as manchas até desaparecerem.'};
 if(!r.floor)return {stage:'floor',name:'Recuperar o piso',cost:upgradeCost('floor',room),desc:'Lixe e restaure a madeira desgastada.'};
 if(!r.restored)return {stage:'walls',name:'Consertar as paredes',cost:upgradeCost('walls',room),desc:'Remova rachaduras, teias e pintura descascada.'};
 if(!r.painted)return {stage:'paint',name:'Pintar o cômodo',cost:Math.min(...PAINTS.map(p=>paintCost(s,room,p.id))),desc:'Escolha a primeira cor do novo lar.'};
 return null;
}
function expand(s){if(s.unlocked!==1||placedCount(s)<2||roomProgress(s,0)!==100||s.coins<250)return false;s.coins-=250;s.unlocked=2;return true}
function win(s,mode,r){if(!MODES.includes(mode)||!r||r.rewarded||r.done||s.rounds[mode]!==r||r.level!==s.levels[mode]||!isComplete(mode,r))return 0;const amount=reward(mode,r.level);r.done=true;r.rewarded=true;r.earned=amount;s.coins+=amount;s.wins[mode]++;s.levels[mode]++;s.affection=Math.min(100,s.affection+6);return amount}
function shuffle(a,rng=Math.random){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function rand(n,rng=Math.random){return Math.floor(rng()*n)}
function base(level){return {level,done:false,rewarded:false}}
// Every visually distinct object has one identity. type/rank are retained only
// for compatibility with saved rounds and for locating its next illustration.
const MERGE_CHAINS=[
 [{id:'yarn',name:'Novelo',art:3},{id:'mouse',name:'Ratinho',art:7},{id:'wand',name:'Varetinha',art:8},{id:'tunnel',name:'Túnel',art:5}],
 [{id:'blanket',name:'Manta',image:'story/item-blanket.webp'},{id:'pillow',name:'Almofada',image:'story/item-pillow.webp'},{id:'bed',name:'Caminha',art:0},{id:'basket',name:'Cestinha',art:6}],
 [{id:'water',name:'Potinho de água',image:'story/item-water.webp'},{id:'food',name:'Tigela de ração',image:'story/item-food.webp'},{id:'bowls',name:'Comedouro duplo',art:4},{id:'fountain',name:'Fonte de água',image:'story/item-fountain.webp'}]
];
const mergeItem=p=>p?MERGE_CHAINS[p.type]?.[p.rank-1]||null:null;
const mergeSame=(a,b)=>{const x=mergeItem(a),y=mergeItem(b);return !!x&&!!y&&x.id===y.id};
const mergeTarget=r=>mergeItem({type:r.type,rank:r.target});
const mergeReady=r=>r.grid.findIndex(p=>mergeItem(p)?.id===mergeTarget(r)?.id&&!!mergeItem(p));
function mergeRound(level,rng=Math.random){const target=level>=4?4:3;const grid=Array(25).fill(null),type=rand(MERGE_CHAINS.length,rng);for(let i=0;i<7;i++)grid[i]={type:i<4?type:rand(MERGE_CHAINS.length,rng),rank:1};return {...base(level),target,type,grid,moves:0,delivered:false}}
function mergeSpawn(r,rng=Math.random){const empty=r.grid.map((x,i)=>x===null?i:-1).filter(x=>x!==-1);if(!empty.length||r.done||r.delivered)return false;const t=rng()<.7?r.type:rand(MERGE_CHAINS.length,rng);r.grid[empty[rand(empty.length,rng)]]={type:t,rank:1};return true}
function mergeMove(r,a,b){
 if(r.done||r.delivered||!Number.isInteger(a)||!Number.isInteger(b)||a===b||a<0||a>=r.grid.length||b<0||b>=r.grid.length)return false;
 const x=r.grid[a],y=r.grid[b],item=mergeItem(x);if(!item)return false;
 if(!y){r.grid[b]=x;r.grid[a]=null}
 else if(mergeSame(x,y)){
  // A completed object can still be combined with its identical twin,
  // freeing a slot without creating extra currency.
  r.grid[b]={type:x.type,rank:Math.min(x.rank+1,MERGE_CHAINS[x.type].length)};r.grid[a]=null
 }else return false;
 r.moves++;return true;
}
function mergeDeliver(r){if(r.done||r.delivered)return false;const i=mergeReady(r);if(i<0)return false;r.grid[i]=null;r.delivered=true;return true}
const coordKey=(x,y)=>x+','+y;
function norm(a){const mx=Math.min(...a.map(c=>c[0])),my=Math.min(...a.map(c=>c[1]));return a.map(c=>[c[0]-mx,c[1]-my]).sort((a,b)=>a[1]-b[1]||a[0]-b[0])}
function rotate(shape,turn=1){let a=shape.map(x=>x.slice());for(let i=0;i<((turn%4+4)%4);i++)a=norm(a.map(([x,y])=>[-y,x]));return norm(a)}
// A pose is one coherent cat-shaped piece, not individual colored cells.
const POSES=[
 {name:'Camarão',shape:[[0,0],[1,0],[0,1],[0,2],[1,2]],art:0,color:'#dfc9b7'},
 {name:'Pãozinho',shape:[[0,0],[1,0]],art:1,color:'#936d64'},
 {name:'Barriguinha',shape:[[0,0],[1,0],[0,1],[1,1]],art:2,color:'#e8ab6d'},
 {name:'Superman',shape:[[0,0],[1,0],[2,0]],art:3,color:'#e1d8ca'},
 {name:'Sapinho',shape:[[0,0],[1,0],[2,0],[1,1]],art:4,color:'#d7ae88'},
 {name:'Contorcionista',shape:[[0,0],[0,1],[1,1],[1,2]],art:5,color:'#a68c82'},
 {name:'Rosquinha',shape:[[0,0],[1,0],[0,1],[1,1]],art:6,color:'#e9b277'},
 {name:'Espaguete',shape:[[0,0],[1,0],[2,0],[3,0]],art:7,color:'#9b827e'},
 {name:'Vergonhinha',shape:[[0,0],[0,1],[1,1]],art:8,color:'#e4d3c1'}
];
function bounds(shape){return {w:Math.max(...shape.map(p=>p[0]))+1,h:Math.max(...shape.map(p=>p[1]))+1}}
function fitRound(level,rng=Math.random){
 const w=level<3?4:level<8?5:6,h=level<3?4:level<8?5:level<15?5:6;
 const filled=Array(w*h).fill(false), pieces=[], counts=Array(POSES.length).fill(0);let attempts=0;
 const variations=POSES.flatMap((p,k)=>{const seen=new Set();return [0,1,2,3].flatMap(rotation=>{const sh=rotate(p.shape,rotation),key=JSON.stringify(sh);if(seen.has(key))return [];seen.add(key);return [{k,rotation,sh}]})});
 function solve(){
  if(++attempts>45000)return false;
  const next=filled.indexOf(false);if(next===-1)return pieces.length>=3;
  let x0=next%w,y0=Math.floor(next/w);
  const choices=shuffle(variations,rng).sort((a,b)=>counts[a.k]-counts[b.k]||((level>2?(b.sh.length-a.sh.length):0)));
  for(const {k,rotation,sh} of choices){if(counts[k]>=2)continue;
    for(const [sx,sy] of sh){const x=x0-sx,y=y0-sy,cells=sh.map(([dx,dy])=>[x+dx,y+dy]);if(cells.some(([xx,yy])=>xx<0||xx>=w||yy<0||yy>=h||filled[yy*w+xx]))continue;
      for(const [xx,yy] of cells)filled[yy*w+xx]=true;
      counts[k]++;pieces.push({pose:k,solution:{x,y,rotation}});
      if(solve())return true;
      pieces.pop();counts[k]--;for(const [xx,yy] of cells)filled[yy*w+xx]=false;
    }
  }return false;
 }
 if(!solve())throw Error('Não foi possível gerar um encaixe válido');
 const tokens=pieces.map((piece,i)=>({...piece,id:String.fromCharCode(65+i),shape:POSES[piece.pose].shape.map(c=>c.slice()),rotation:rand(4,rng)}));
 return {...base(level),design:2,w,h,pieces:shuffle(tokens,rng),placements:{},moves:0,history:[],hints:0,theme:(level-1)%4};
}
function cellsOf(p,placement){return rotate(p.shape,placement.rotation).map(([x,y])=>[x+placement.x,y+placement.y])}
function fitMap(r,exclude){const m={};for(const p of r.pieces){if(p.id===exclude||!r.placements[p.id])continue;for(const a of cellsOf(p,r.placements[p.id]))m[coordKey(...a)]=p.id}return m}
function fitSnapshot(r){r.history??=[];r.history.push({placements:JSON.parse(JSON.stringify(r.placements)),rotations:r.pieces.map(p=>p.rotation)});if(r.history.length>60)r.history.shift()}
function fitPlace(r,id,x,y,rotation){if(r.done)return false;const p=r.pieces.find(p=>p.id===id);if(!p)return false;const pos={x,y,rotation},taken=fitMap(r,id),cells=cellsOf(p,pos);if(cells.some(([x,y])=>x<0||x>=r.w||y<0||y>=r.h||taken[coordKey(x,y)]))return false;fitSnapshot(r);r.placements[id]=pos;p.rotation=rotation;r.moves++;return true}
// Turn a piece by 90 degrees. A placed piece stays near its original centre,
// and a blocked turn never removes it or overlaps existing pieces.
function fitRotate(r,id){
 if(r.done)return false;const p=r.pieces.find(p=>p.id===id);if(!p)return false;
 const pl=r.placements[id],next=((pl?.rotation??p.rotation)+1)%4;
 if(!pl){fitSnapshot(r);p.rotation=next;return true}
 const before=bounds(rotate(p.shape,pl.rotation)),after=bounds(rotate(p.shape,next));
 const cx=pl.x+(before.w-after.w)/2,cy=pl.y+(before.h-after.h)/2;
 const clamp=(v,max)=>Math.max(0,Math.min(max,v));
 const candidates=[[pl.x,pl.y],...[Math.floor(cx),Math.ceil(cx)].flatMap(x=>[Math.floor(cy),Math.ceil(cy)].map(y=>[clamp(x,r.w-after.w),clamp(y,r.h-after.h)]))];
 const seen=new Set();
 for(const [x,y] of candidates){const key=coordKey(x,y);if(seen.has(key))continue;seen.add(key);if(fitPlace(r,id,x,y,next))return true}
 return false
}
function fitRemove(r,id){if(r.done||!r.placements[id])return false;fitSnapshot(r);delete r.placements[id];return true}
function fitUndo(r){if(r.done||!r.history?.length)return false;const prev=r.history.pop();r.placements=prev.placements;r.pieces.forEach((p,i)=>p.rotation=prev.rotations[i]);return true}
function fitHint(r){if(r.done)return false;const p=r.pieces.find(p=>JSON.stringify(r.placements[p.id])!==JSON.stringify(p.solution));if(!p)return false;fitSnapshot(r);const desired=cellsOf(p,p.solution).map(c=>coordKey(...c)),taken=fitMap(r,p.id);for(const pos of desired)if(taken[pos])delete r.placements[taken[pos]];r.placements[p.id]={...p.solution};p.rotation=p.solution.rotation;r.hints++;return true}
// Hotspots, authored against original illustrated scenes. Coordinates are percentages of the art.
const HIDDEN_SCENES=[{"name":"Cantinho das mantinhas","image":"esconderijo-mantas.webp","ratio":0.9248251748251748,"targets":[[19.47,13.81,8.7,8.74,"Entre as mantas"],[32.33,34.88,5.67,5.94,"No arranhador"],[69.09,32.17,11.34,6.99,"Na estante"],[15.22,45.02,8.51,5.86,"Na cesta"],[32.61,54.63,7.56,5.07,"Na caixa"],[47.73,62.94,8.03,3.76,"Atrás da almofada"],[76.65,61.98,6.14,6.12,"No túnel"],[93.1,57.69,6.52,7.69,"Atrás da cortina"]]},{"name":"Sala de brincadeiras","image":"esconderijo-sala.webp","ratio":0.75,"targets":[[73.66,10.91,8.66,4.42,"No cubículo"],[18.05,20.3,12.43,4.83,"Entre mantas"],[40.61,28.45,7.09,4.97,"Atrás do arranhador"],[70.9,35.98,8.75,4.97,"Entre os livros"],[91.16,30.66,8.84,5.52,"Atrás da cortina"],[19.15,43.85,11.33,4.01,"Atrás da almofada"],[51.29,52.56,9.67,3.8,"Na cesta"],[55.43,66.44,7.55,5.18,"No túnel"],[9.3,65.26,10.59,5.11,"Na caixa"],[85.08,89.09,14.27,7.8,"No cobertor"]]},{"name":"Jardim de inverno","image":"esconderijo-jardim.webp","ratio":0.75,"targets":[[17.68,8.98,8.84,6.08,"Entre as folhas"],[76.43,12.29,8.56,4.56,"No arranhador"],[15.01,32.8,8.66,8.63,"Na janela"],[39.59,37.09,6.91,6.22,"Atrás do vaso"],[30.11,45.65,7.83,3.94,"Na caixa"],[71.55,41.64,9.58,9.53,"Nas almofadas"],[86.83,49.72,6.26,7.73,"Atrás do vaso"],[78.18,67.2,11.6,7.11,"Ao lado do regador"],[31.68,71.34,9.85,4.35,"Na cesta"],[61.51,79.28,6.45,6.15,"No túnel"]]}];
function hiddenRound(level){const scene=(level-1)%HIDDEN_SCENES.length;return {...base(level),design:2,scene,targets:HIDDEN_SCENES[scene].targets.map((a,i)=>({x:a[0],y:a[1],w:a[2],h:a[3],name:a[4]||'Gatinha '+(i+1)})),found:[],hints:0}}
function findCat(r,i){if(r.done||!r.targets[i]||r.found.includes(i))return false;r.found.push(i);return true}
// Six different objects, stable boards, no rewards for invalid swaps.
const MATCH_ART=[3,7,8,4,0,6];
const MATCH_NAMES=['Novelo','Ratinho','Varetinha','Comedouro','Caminha','Cestinha'];
const adjacent=(a,b,n)=>Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&b>=0&&a<n*n&&b<n*n&&Math.abs(a%n-b%n)+Math.abs(Math.floor(a/n)-Math.floor(b/n))===1;
function matchRuns(grid,n){const runs=[];for(let y=0;y<n;y++){for(let x=0;x<n;){const value=grid[y*n+x];let end=x+1;while(end<n&&grid[y*n+end]===value)end++;if(value!==null&&end-x>=3)runs.push({axis:'row',cells:Array.from({length:end-x},(_,k)=>y*n+x+k)});x=end}}
 for(let x=0;x<n;x++){for(let y=0;y<n;){const value=grid[y*n+x];let end=y+1;while(end<n&&grid[end*n+x]===value)end++;if(value!==null&&end-y>=3)runs.push({axis:'col',cells:Array.from({length:end-y},(_,k)=>(y+k)*n+x)});y=end}}return runs}
function matchHint(r){for(let a=0;a<r.grid.length;a++)for(const b of [a+1,a+r.n]){if(!adjacent(a,b,r.n)||r.grid[a]===r.grid[b])continue;const g=r.grid.slice();[g[a],g[b]]=[g[b],g[a]];if(matchRuns(g,r.n).length)return [a,b]}return null}
function matchBoard(n,rng){for(let retry=0;retry<100;retry++){const grid=[];for(let i=0;i<n*n;i++){const allowed=[0,1,2,3,4,5].filter(v=>!(i%n>=2&&grid[i-1]===v&&grid[i-2]===v)&&!(i>=2*n&&grid[i-n]===v&&grid[i-2*n]===v));grid.push(allowed[rand(allowed.length,rng)])}if(matchHint({grid,n}))return grid}
 // Always solvable illustrative pattern if a pathological random source fails.
 const grid=Array.from({length:n*n},(_,i)=>(Math.floor(i/n)*2+i%n)%6);grid[0]=0;grid[1]=1;grid[2]=0;grid[n+1]=0;return grid}
function matchRound(level,rng=Math.random){const n=level<8?6:7,types=shuffle([0,1,2,3,4,5],rng).slice(0,level<5?2:3);const goals=Object.fromEntries(types.map((t,i)=>[t,Math.min(18,7+Math.floor(level/2)+(i===0?2:0))]));return {...base(level),design:2,n,grid:matchBoard(n,rng),special:Array(n*n).fill(null),goals,counts:Object.fromEntries(types.map(t=>[t,0])),moves:Math.min(30,20+Math.floor(level/3)),failed:false,combo:0,lastCleared:0,shuffled:false}}
function matchComplete(r){return Object.keys(r.goals).every(k=>(r.counts[k]||0)>=r.goals[k])}
function matchMove(r,a,b,rng=Math.random,frames=null){if(r.done||r.failed||r.moves<=0||!adjacent(a,b,r.n)||r.grid[a]===r.grid[b])return false;
 const g=r.grid.slice(),sp=r.special.slice();[g[a],g[b]]=[g[b],g[a]];[sp[a],sp[b]]=[sp[b],sp[a]];let runs=matchRuns(g,r.n);if(!runs.length)return false;
 r.moves--;r.combo=0;r.lastCleared=0;r.shuffled=false;const n=r.n;
 const record=(kind,extra={})=>{if(frames)frames.push({kind,grid:g.slice(),special:sp.slice(),counts:{...r.counts},combo:r.combo,lastCleared:r.lastCleared,moves:r.moves,...extra})};
 record('swap',{a,b});
 while(runs.length&&r.combo<50){r.combo++;const clear=new Set(runs.flatMap(v=>v.cells)),create=new Map();
   for(const run of runs)if(run.cells.length>=4){const chosen=run.cells.includes(b)&&r.combo===1?b:run.cells[Math.floor(run.cells.length/2)];if(!sp[chosen])create.set(chosen,run.axis)}
   const queue=[...clear];for(let j=0;j<queue.length;j++){const i=queue[j],axis=sp[i];if(!axis)continue;const extra=Array.from({length:n},(_,k)=>axis==='row'?Math.floor(i/n)*n+k:k*n+i%n);for(const q of extra)if(!clear.has(q)){clear.add(q);queue.push(q)}}
   const removed=[...clear].filter(i=>!create.has(i));
   for(const i of clear){if(create.has(i)){sp[i]=create.get(i);continue}const type=g[i];if(type!==null&&Object.hasOwn(r.goals,type))r.counts[type]++;g[i]=null;sp[i]=null;r.lastCleared++}
   record('clear',{removed,created:[...create.keys()]});
   const origins=Array(n*n).fill(null);
   for(let x=0;x<n;x++){let write=n-1;for(let y=n-1;y>=0;y--){const i=y*n+x;if(g[i]!==null){origins[write*n+x]=y;g[write*n+x]=g[i];sp[write*n+x]=sp[i];write--}}
   const vacancies=write+1;while(write>=0){origins[write*n+x]=write-vacancies;g[write*n+x]=rand(6,rng);sp[write*n+x]=null;write--}}
   record('fall',{origins});
   runs=matchRuns(g,n);
 }
 r.grid=g;r.special=sp;if(!matchComplete(r)&&r.moves===0)r.failed=true;
 if(!r.failed&&!matchComplete(r)&&(!matchHint(r)||runs.length)){r.grid=matchBoard(n,rng);r.special=Array(n*n).fill(null);r.shuffled=true;if(frames)frames.push({kind:'shuffle',grid:r.grid.slice(),special:r.special.slice(),counts:{...r.counts},combo:r.combo,lastCleared:r.lastCleared,moves:r.moves})}
 return true;
}
// Construct the genuine route solution first; obstacles and endpoints are derived from it.
const PATH_COLORS=['#c65f80','#518bb9','#d39b38','#68915d','#9673b5'];
function pathRound(level,rng=Math.random){
 const n=level<4?5:level<10?6:7,pairs=level<4?3:level<10?4:5;
 const indexes=Array.from({length:n*n},(_,i)=>{const y=Math.floor(i/n),x=y%2===0?i%n:n-1-i%n;return [x,y]});
 const rotation=rand(4,rng),flip=rng()<.5;const transformed=indexes.map(([x,y])=>{if(flip)x=n-1-x;for(let z=0;z<rotation;z++)[x,y]=[n-1-y,x];return y*n+x});
 const blocked=[],routes=[],lengths=Array(pairs).fill(4);const obstacleCount=pairs-1;for(let left=n*n-obstacleCount-pairs*4;left>0;left--)lengths[rand(pairs,rng)]++;
 let offset=0;for(let i=0;i<pairs;i++){let sol=transformed.slice(offset,offset+lengths[i]);if(rng()<.5)sol=sol.reverse();offset+=lengths[i];routes.push({id:i,start:sol[0],end:sol.at(-1),solution:sol});if(i<pairs-1)blocked.push(transformed[offset++])}
 return {...base(level),design:2,n,blocked,routes:shuffle(routes,rng),paths:Object.fromEntries(routes.map(t=>[t.id,[t.start]])),history:[],requireFill:level>=4,hints:0};
}
function pathComplete(r){return r.routes.every(t=>r.paths[t.id].at(-1)===t.end)&&(!r.requireFill||r.routes.reduce((sum,t)=>sum+r.paths[t.id].length,0)===r.n*r.n-r.blocked.length)}
function pathSnapshot(r){r.history.push(JSON.parse(JSON.stringify(r.paths)));if(r.history.length>100)r.history.shift()}
function pathCurrent(r,i){const route=r.routes.find(t=>r.paths[t.id].includes(i));return route?route.id:null}
function pathStep(r,id,cell){if(r.done||!Number.isInteger(cell)||cell<0||cell>=r.n*r.n||r.blocked.includes(cell))return false;const t=r.routes.find(p=>p.id===id),path=r.paths[id];if(!t||!path)return false;const old=path.indexOf(cell);if(old>=0){if(old===path.length-1)return false;pathSnapshot(r);r.paths[id]=path.slice(0,old+1);return true}
 if(path.at(-1)===t.end||!adjacent(path.at(-1),cell,r.n)||r.routes.some(v=>v.id!==id&&(v.start===cell||v.end===cell||r.paths[v.id].includes(cell))))return false;
 pathSnapshot(r);path.push(cell);return true}
function pathUndo(r){if(r.done||!r.history.length)return false;r.paths=r.history.pop();return true}
function pathHint(r){const t=r.routes.find(v=>JSON.stringify(r.paths[v.id])!==JSON.stringify(v.solution));if(!t)return false;pathSnapshot(r);const cells=new Set(t.solution);for(const x of r.routes){if(x.id===t.id)continue;if(r.paths[x.id].some(c=>cells.has(c)))r.paths[x.id]=[x.start]}r.paths[t.id]=t.solution.slice();r.hints++;return true}
function createRound(mode,level,rng=Math.random){switch(mode){case'merge':return mergeRound(level,rng);case'encaixe':return fitRound(level,rng);case'busca':return hiddenRound(level);case'trinca':return matchRound(level,rng);case'caminho':return pathRound(level,rng);default:throw Error('Modo inválido')}}
function isComplete(mode,r){switch(mode){case'merge':return r.delivered;case'encaixe':return Object.keys(fitMap(r)).length===r.w*r.h;case'busca':return r.targets.length>0&&r.found.length===r.targets.length;case'trinca':return matchComplete(r);case'caminho':return pathComplete(r);default:return false}}
return {DEBRIS,STAINS,SCRUB_PASSES,PAINTS,RENOVATION_COSTS,upgradeCost,buyUpgrade,cleanDebris,scrubArea,cleaningDone,restoreRoom,paintCost,setPaint,roomProgress,nextUpgrade,getPlacement,placeAt,MODES,CATALOG,byId,SLOTS,rewards,reward,newState,normalise,buy,canBuy,place,remove,placedCount,expand,win,shuffle,createRound,isComplete,MERGE_CHAINS,mergeItem,mergeSame,mergeTarget,mergeReady,mergeSpawn,mergeMove,mergeDeliver,rotate,bounds,POSES,fitMap,fitPlace,fitHint,fitRemove,fitRotate,fitUndo,cellsOf,HIDDEN_SCENES,findCat,MATCH_ART,MATCH_NAMES,matchRuns,matchMove,matchHint,matchComplete,PATH_COLORS,pathCurrent,pathStep,pathUndo,pathHint,pathComplete,adjacent};
});
