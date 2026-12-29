(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.Felino=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const MODES=['merge','encaixe','busca','album','caca','logica'];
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
const rewards={merge:90,encaixe:110,busca:85,album:100,caca:80,logica:120};
const reward=(mode,level)=>rewards[mode]+Math.min(100,(level-1)*8);
const newState=()=>({version:1,coins:80,affection:0,unlocked:1,owned:[],placements:{},levels:Object.fromEntries(MODES.map(x=>[x,1])),rounds:{},wins:Object.fromEntries(MODES.map(x=>[x,0])),album:0,furia:false});
function normalise(raw){const base=newState();if(!raw||raw.version!==1)return base;return {...base,...raw,coins:Math.max(0,Math.floor(Number(raw.coins)||0)),owned:[...new Set(Array.isArray(raw.owned)?raw.owned.filter(x=>byId(x)):[])],placements:raw.placements||{},levels:{...base.levels,...raw.levels},wins:{...base.wins,...raw.wins},rounds:raw.rounds||{}}}
function canBuy(s,id){const t=byId(id);return !!t&&!s.owned.includes(id)&&s.coins>=t.price}
function buy(s,id){if(!canBuy(s,id))return false;s.owned.push(id);s.coins-=byId(id).price;return true}
function placedCount(s){return Object.keys(s.placements).length}
function place(s,id,room,slot){const t=byId(id),p=SLOTS.find(x=>x.id===slot);if(!t||!s.owned.includes(id)||!p||p.kind!==t.kind||room<0||room>=s.unlocked)return false;const dest=room+':'+slot; if(s.placements[dest]&&s.placements[dest]!==id)return false;for(const [k,v] of Object.entries(s.placements))if(v===id)delete s.placements[k];s.placements[dest]=id;if(placedCount(s)>=2)s.furia=true;return true}
function remove(s,id){for(const [k,v] of Object.entries(s.placements))if(v===id){delete s.placements[k];return true}return false}
function expand(s){if(s.unlocked!==1||placedCount(s)<2||s.coins<250)return false;s.coins-=250;s.unlocked=2;return true}
function win(s,mode,r){if(!MODES.includes(mode)||!r||r.rewarded||r.done||s.rounds[mode]!==r||r.level!==s.levels[mode]||!isComplete(mode,r))return 0;const amount=reward(mode,r.level);r.done=true;r.rewarded=true;r.earned=amount;s.coins+=amount;s.wins[mode]++;s.levels[mode]++;s.affection=Math.min(100,s.affection+6);if(mode==='album')s.album++;return amount}
function shuffle(a,rng=Math.random){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function rand(n,rng=Math.random){return Math.floor(rng()*n)}
function base(level){return {level,done:false,rewarded:false}}
function mergeRound(level,rng=Math.random){const target=level>=4?4:3;const grid=Array(25).fill(null),type=rand(3,rng);for(let i=0;i<7;i++)grid[i]={type:i<4?type:rand(3,rng),rank:1};return {...base(level),target,type,grid,moves:0,delivered:false}}
function mergeSpawn(r,rng=Math.random){const empty=r.grid.map((x,i)=>x===null?i:-1).filter(x=>x!==-1);if(!empty.length||r.done)return false;let t=rng()<.7?r.type:rand(3,rng);r.grid[empty[rand(empty.length,rng)]]={type:t,rank:1};return true}
function mergeMove(r,a,b){if(r.done||a===b||!r.grid[a]||b<0||b>=25)return false;const x=r.grid[a],y=r.grid[b];if(!y){r.grid[b]=x;r.grid[a]=null}else if(y.type===x.type&&y.rank===x.rank&&x.rank<4){r.grid[b]={type:x.type,rank:x.rank+1};r.grid[a]=null}else return false;r.moves++;return true}
function mergeDeliver(r){if(r.done)return false;const i=r.grid.findIndex(x=>x&&x.type===r.type&&x.rank>=r.target);if(i<0)return false;r.grid[i]=null;r.delivered=true;return true}
const coordKey=(x,y)=>x+','+y;
function norm(a){const mx=Math.min(...a.map(c=>c[0])),my=Math.min(...a.map(c=>c[1]));return a.map(c=>[c[0]-mx,c[1]-my]).sort((a,b)=>a[1]-b[1]||a[0]-b[0])}
function rotate(shape,turn=1){let a=shape.map(x=>x.slice());for(let i=0;i<((turn%4+4)%4);i++)a=norm(a.map(([x,y])=>[-y,x]));return norm(a)}
const layouts=[
 ['AABB','ACCB','DCEE','DDEE'],
 ['AAAB','CAAB','CCDD','EEDD'],
 ['AABBB','ACCDD','ECCDF','EEFFF'],
 ['AAABB','ACCDB','ECCDD','EEFFF']
];
function fitRound(level,rng=Math.random){
 const options=level<=2?[0,1]:[2,3],lines=layouts[options[(level-1)%options.length]],h=lines.length,w=lines[0].length,groups={};for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=lines[y][x];(groups[k]??=[]).push([x,y])}
 const pieces=Object.entries(groups).map(([id,a],i)=>({id,cat:i%2,shape:norm(a),rotation:rand(4,rng),solution:{x:Math.min(...a.map(p=>p[0])),y:Math.min(...a.map(p=>p[1])),rotation:0}}));return {...base(level),w,h,pieces:shuffle(pieces,rng),placements:{},moves:0};
}
function cellsOf(p,placement){return rotate(p.shape,placement.rotation).map(([x,y])=>[x+placement.x,y+placement.y])}
function fitMap(r,exclude){const m={};for(const p of r.pieces){if(p.id===exclude||!r.placements[p.id])continue;for(const a of cellsOf(p,r.placements[p.id]))m[coordKey(...a)]=p.id}return m}
function fitPlace(r,id,x,y,rotation){if(r.done)return false;const p=r.pieces.find(p=>p.id===id);if(!p)return false;const pos={x,y,rotation},taken=fitMap(r,id),cells=cellsOf(p,pos);if(cells.some(([x,y])=>x<0||x>=r.w||y<0||y>=r.h||taken[coordKey(x,y)]))return false;r.placements[id]=pos;r.moves++;return true}
function fitHint(r){const p=r.pieces.find(p=>JSON.stringify(r.placements[p.id])!==JSON.stringify(p.solution));if(!p)return false;const desired=cellsOf(p,p.solution).map(c=>coordKey(...c)),taken=fitMap(r,p.id);for(const pos of desired)if(taken[pos])delete r.placements[taken[pos]];r.placements[p.id]={...p.solution};p.rotation=0;return true}
const hiddenPositions=[[9,41],[72,18],[79,47],[48,60],[17,83],[80,84],[45,37],[62,72],[22,25],[90,32],[8,67],[52,90]];
function hiddenRound(level,rng=Math.random){let count=Math.min(9,5+Math.floor((level-1)/2));return {...base(level),targets:shuffle(hiddenPositions,rng).slice(0,count).map(([x,y],i)=>({x,y,cat:i%2,size:level>3?18:21})),found:[]}}
function findCat(r,i){if(r.done||!r.targets[i]||r.found.includes(i))return false;r.found.push(i);return true}
function jigsawRound(level,rng=Math.random){const n=level<=2?3:level<=5?4:5;return {...base(level),n,order:shuffle(Array.from({length:n*n},(_,i)=>i),rng),placed:Array(n*n).fill(false),moves:0}}
function puzzlePlace(r,piece,slot){if(r.done||piece!==slot||!r.order.includes(piece)||r.placed[piece])return false;r.placed[piece]=true;r.moves++;return true}
function chaseRound(level,rng=Math.random){return {...base(level),goal:Math.min(16,8+level-1),caught:0,remaining:40,started:false,failed:false,toys:randomToys(rng)}}
function randomToys(rng=Math.random){return shuffle([[17,58],[63,58],[28,77],[80,78],[42,88],[10,88],[65,90]],rng).slice(0,4).map(([x,y],i)=>({x,y,art:[3,7,8][rand(3,rng)]}))}
function catchToy(r,index,rng=Math.random){if(r.done||!r.started||r.failed||r.remaining<=0||!r.toys[index])return false;r.caught++;r.toys=randomToys(rng);return true}
function chaseTick(r){if(!r.started||r.failed||r.done)return false;r.remaining=Math.max(0,r.remaining-1);if(!r.remaining&&r.caught<r.goal)r.failed=true;return true}
const patterns5=[['01110','10101','11111','10001','01110'],['01010','11111','11111','01110','00100'],['10001','11011','11111','01110','00100'],['00100','01110','11111','00100','00100']];
const patterns7=[['0011100','0100010','1100011','1000001','1010101','0100010','0011100'],['0010100','0111110','1111111','1111111','0111110','0011100','0001000']];
function clues(a){const out=[];let n=0;for(const x of a){if(x===1||x==='1')n++;else if(n){out.push(n);n=0}}if(n)out.push(n);return out.length?out:[0]}
function logicRound(level){const list=level<=3?patterns5:patterns7,p=list[(level-1)%list.length],n=p.length;const solution=p.map(s=>Array.from(s,Number));return {...base(level),n,solution,grid:Array.from({length:n},()=>Array(n).fill(0)),rows:solution.map(clues),cols:Array.from({length:n},(_,x)=>clues(solution.map(a=>a[x])))}}
function logicToggle(r,x,y,mark=1){if(r.done||!r.grid[y]||r.grid[y][x]===undefined)return false;r.grid[y][x]=r.grid[y][x]===mark?0:mark;return true}
function logicHint(r){for(let y=0;y<r.n;y++)for(let x=0;x<r.n;x++)if((r.grid[y][x]===1?1:0)!==r.solution[y][x]){r.grid[y][x]=r.solution[y][x]===1?1:2;return true}return false}
function logicCorrect(r){return r.rows.every((a,y)=>JSON.stringify(a)===JSON.stringify(clues(r.grid[y])))&&r.cols.every((a,x)=>JSON.stringify(a)===JSON.stringify(clues(r.grid.map(row=>row[x]))))}
function createRound(mode,level,rng=Math.random){switch(mode){case'merge':return mergeRound(level,rng);case'encaixe':return fitRound(level,rng);case'busca':return hiddenRound(level,rng);case'album':return jigsawRound(level,rng);case'caca':return chaseRound(level,rng);case'logica':return logicRound(level);default:throw Error('Modo inválido')}}
function isComplete(mode,r){switch(mode){case'merge':return r.delivered;case'encaixe':return Object.keys(fitMap(r)).length===r.w*r.h;case'busca':return r.found.length===r.targets.length;case'album':return r.placed.every(Boolean);case'caca':return r.caught>=r.goal;case'logica':return logicCorrect(r);default:return false}}
return {MODES,CATALOG,byId,SLOTS,rewards,reward,newState,normalise,buy,canBuy,place,remove,placedCount,expand,win,shuffle,createRound,isComplete,mergeSpawn,mergeMove,mergeDeliver,rotate,fitMap,fitPlace,fitHint,cellsOf,findCat,puzzlePlace,catchToy,chaseTick,logicToggle,logicHint,logicCorrect,clues};
});
