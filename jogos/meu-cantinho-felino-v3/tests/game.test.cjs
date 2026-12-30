const test=require('node:test'),assert=require('node:assert/strict'),F=require('../logic.js');
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
function begin(s,m,l=1){s.levels[m]=l;return s.rounds[m]=F.createRound(m,l,rng(19+l))}
test('economia, compra única, colocação válida, movimentação, desbloqueio',()=>{const s=F.newState();assert.equal(s.coins,80);assert.equal(F.buy(s,'bed'),false);s.coins=800;assert(F.buy(s,'bed'));assert.equal(s.coins,680);assert.equal(F.place(s,'bed',0,'wall1'),false);assert(F.place(s,'bed',0,'floor1'));assert(F.buy(s,'tower'));assert.equal(F.place(s,'tower',0,'floor1'),false);assert(F.place(s,'tower',0,'floor2'));assert(!s.furia);assert.equal(s.coins,380);assert.equal(F.expand(s),false);s.renovation[0]=F.normalise({version:1,renovation:[{restored:true,paint:'original'}]}).renovation[0];assert(F.expand(s));assert.equal(s.coins,130);assert(F.place(s,'bed',1,'floor3'));assert.equal(Object.values(s.placements).filter(x=>x==='bed').length,1);assert(F.remove(s,'bed'));assert(s.owned.includes('bed'))});
test('merge combina e entrega sem duplicar moedas',()=>{const s=F.newState(),r=begin(s,'merge');assert.equal(F.win(s,'merge',r),0);assert(F.mergeMove(r,0,1));assert(F.mergeMove(r,2,3));assert(F.mergeMove(r,1,3));assert.equal(r.grid[3].rank,3);assert(F.mergeDeliver(r));assert(F.isComplete('merge',r));assert.equal(F.win(s,'merge',r),90);assert.equal(F.win(s,'merge',r),0)});
test('60 fases de encaixe válidas e todas as nove poses utilizadas',()=>{const poses=new Set();for(let l=1;l<=60;l++){const s=F.newState(),r=begin(s,'encaixe',l);assert.equal(F.fitPlace(r,r.pieces[0].id,-1,0,0),false);for(const p of r.pieces){poses.add(p.pose);assert(F.fitPlace(r,p.id,p.solution.x,p.solution.y,p.solution.rotation))}assert.equal(Object.keys(F.fitMap(r)).length,r.w*r.h);assert(F.win(s,'encaixe',r)>0)}assert.equal(poses.size,9)});
test('girar, retirar, desfazer e dicas de encaixe',()=>{for(let l=1;l<=20;l++){const r=F.createRound('encaixe',l,rng(l));const p=r.pieces[0];assert(F.fitPlace(r,p.id,p.solution.x,p.solution.y,p.solution.rotation));assert(F.fitRemove(r,p.id));assert(F.fitUndo(r));assert(r.placements[p.id]);assert(F.fitUndo(r));assert(!r.placements[p.id]);let count=0;while(!F.isComplete('encaixe',r)&&count++<20)assert(F.fitHint(r));assert(F.isComplete('encaixe',r))}});
test('3 cenários com esconderijos válidos, sem duplicação de recompensa',()=>{for(let l=1;l<=3;l++){const s=F.newState(),r=begin(s,'busca',l);assert(r.targets.length>=8);for(const t of r.targets){assert(t.x>0&&t.x<100&&t.y>0&&t.y<100);assert(t.w>0&&t.h>0)}assert(F.findCat(r,0));assert(!F.findCat(r,0));assert.equal(F.win(s,'busca',r),0);for(let i=1;i<r.targets.length;i++)assert(F.findCat(r,i));assert(F.win(s,'busca',r)>0);assert.equal(F.win(s,'busca',r),0)}});
test('100 tabuleiros de trinca sem combinações iniciais e com jogada válida',()=>{for(let l=1;l<=100;l++){const r=F.createRound('trinca',l,rng(l));assert.equal(F.matchRuns(r.grid,r.n).length,0);assert(F.matchHint(r));const copy=r.grid.slice();assert.equal(F.matchMove(r,0,r.n+1),false);assert.deepEqual(r.grid,copy);const [a,b]=F.matchHint(r),moves=r.moves;assert(F.matchMove(r,a,b,rng(l*4)));assert.equal(r.moves,moves-1);assert(r.lastCleared>=3);assert.equal(F.matchRuns(r.grid,r.n).length,0);assert(F.matchHint(r)||r.failed||F.matchComplete(r))}});
test('trinca premia metas, controla limite e peças especiais',()=>{const s=F.newState(),r=begin(s,'trinca');let success=false;for(let seed=0;seed<25&&!success;seed++){const a=F.createRound('trinca',1,rng(seed+1));a.goals={0:3};a.counts={0:0};s.rounds.trinca=a;for(let j=0;j<20&&!a.failed&&!F.matchComplete(a);j++){const h=F.matchHint(a);assert(h);assert(F.matchMove(a,h[0],h[1],rng(seed*99+j+3)))}if(F.matchComplete(a)){assert(F.win(s,'trinca',a)>0);assert.equal(F.win(s,'trinca',a),0);success=true}}assert(success);const t=F.createRound('trinca',1,rng(99));t.moves=0;assert(!F.matchMove(t,...F.matchHint(t)));});
test('60 caminhos têm soluções completas, obstáculos e pares únicos',()=>{for(let i=1;i<=60;i++){const s=F.newState(),r=begin(s,'caminho',i);assert(r.blocked.length);const p=r.routes[0];assert(!F.pathStep(r,p.id,r.blocked[0]));for(const t of r.routes)for(const c of t.solution.slice(1))assert(F.pathStep(r,t.id,c));assert(F.pathComplete(r));assert(F.win(s,'caminho',r)>0);assert.equal(F.win(s,'caminho',r),0)}});
test('caminho não cruza outros pares e suporta volta, desfazer e dica',()=>{const r=F.createRound('caminho',6,rng(12)),p=r.routes[0];assert(F.pathStep(r,p.id,p.solution[1]));assert(F.pathStep(r,p.id,p.start));assert.equal(r.paths[p.id].length,1);assert(F.pathUndo(r));assert.equal(r.paths[p.id].length,2);assert(!F.pathStep(r,p.id,r.routes[1].start));while(!F.pathComplete(r))assert(F.pathHint(r));assert(F.pathComplete(r))});
test('progresso antigo, moedas e compras preservados; minijogos atualizados migram apenas partidas',()=>{const old={...F.newState(),coins:250,owned:['bed'],placements:{'0:floor1':'bed'},levels:{encaixe:4,busca:3,album:2},wins:{encaixe:3,album:1},rounds:{encaixe:{level:4,pieces:[]},busca:{level:3,targets:[]},album:{level:2}}};const s=F.normalise(JSON.parse(JSON.stringify(old)));assert.equal(s.coins,250);assert.equal(s.placements['0:floor1'],'bed');assert.equal(s.levels.encaixe,4);assert.equal(s.wins.album,1);assert.equal(s.rounds.encaixe,undefined);assert.equal(s.rounds.busca,undefined);assert.equal(s.levels.trinca,1);assert.equal(F.MODES.length,5);const r=begin(s,'busca',1);assert(F.findCat(r,0));assert.deepEqual(F.normalise(JSON.parse(JSON.stringify(s))).rounds.busca.found,[0]);assert.equal(F.normalise({version:2}).coins,80)});
test('trinca: animação reproduz troca, remoção, gravidade e cascatas sem alterar o resultado',()=>{
 let cascades=0,falls=0;
 for(let seed=1;seed<=120;seed++){
  const r=F.createRound('trinca',seed,rng(seed)),initial=structuredClone(r),[a,b]=F.matchHint(r),frames=[];
  const expected=structuredClone(r);assert(F.matchMove(expected,a,b,rng(seed*71)));
  assert(F.matchMove(r,a,b,rng(seed*71),frames));assert.deepEqual(r,expected);
  assert.equal(frames[0].kind,'swap');assert.equal(frames[0].grid[a],initial.grid[b]);assert.equal(frames[0].grid[b],initial.grid[a]);
  assert.equal(frames[0].moves,initial.moves-1);
  let before=frames[0];
  for(const f of frames.slice(1)){
   if(f.kind==='clear'){
    assert(F.matchRuns(before.grid,r.n).length>0);
    assert(f.removed.length>0);for(const i of f.removed)assert.equal(f.grid[i],null);
    if(f.combo>1)cascades++;
   }
   if(f.kind==='fall'){
    falls++;assert.equal(before.kind,'clear');assert.equal(f.origins.length,r.n*r.n);
    for(let i=0;i<f.grid.length;i++){
     const y=Math.floor(i/r.n),origin=f.origins[i];assert(Number.isInteger(origin)&&origin<=y);
     if(origin>=0){const k=origin*r.n+i%r.n;assert.notEqual(before.grid[k],null);assert.equal(f.grid[i],before.grid[k]);assert.equal(f.special[i],before.special[k])}
     else{assert(f.grid[i]>=0&&f.grid[i]<6);assert.equal(f.special[i],null)}
    }
    assert(f.grid.every(v=>v!==null));
   }
   before=f;
  }
  assert.deepEqual(frames.at(-1).grid,r.grid);assert.deepEqual(frames.at(-1).special,r.special);assert.deepEqual(frames.at(-1).counts,r.counts);
 }
 assert(cascades>0);assert(falls>=120);
});
test('trinca: troca inválida não altera as peças, contadores ou etapas de animação',()=>{
 const r=F.createRound('trinca',1,rng(17)),before=structuredClone(r),frames=[];
 let invalid=null;
 for(let i=0;i<r.grid.length&&!invalid;i++)for(const j of [i+1,i+r.n]){if(!F.adjacent(i,j,r.n)||r.grid[i]===r.grid[j])continue;const g=r.grid.slice();[g[i],g[j]]=[g[j],g[i]];if(!F.matchRuns(g,r.n).length){invalid=[i,j];break}}
 assert(invalid);assert(!F.matchMove(r,...invalid,rng(8),frames));assert.deepEqual(r,before);assert.deepEqual(frames,[]);
});
test('encaixe: botão contextual gira 90 graus quatro vezes e permite desfazer',()=>{
 const r=F.createRound('encaixe',1,rng(314)),p=r.pieces[0],start=p.rotation;
 for(let i=1;i<=4;i++){assert(F.fitRotate(r,p.id));assert.equal(p.rotation,(start+i)%4)}
 assert.equal(p.rotation,start);assert(F.fitUndo(r));assert.equal(p.rotation,(start+3)%4);assert.deepEqual(r.placements,{});
});
test('encaixe: gira peça instalada sem sobrepor ou retirar outra; se bloqueada conserva tudo',()=>{
 const make=()=>({done:false,w:4,h:4,pieces:[{id:'A',rotation:0,shape:[[0,0],[1,0]]},{id:'B',rotation:0,shape:[[0,0],[1,0]]},{id:'C',rotation:0,shape:[[0,0],[1,0]]}],placements:{},history:[],moves:0});
 const r=make();assert(F.fitPlace(r,'A',1,1,0));assert(F.fitPlace(r,'B',2,0,0));
 const other=structuredClone(r.placements.B);assert(F.fitRotate(r,'A'));assert.equal(r.placements.A.rotation,1);assert.deepEqual(r.placements.B,other);assert.equal(Object.keys(F.fitMap(r)).length,4);assert(F.fitUndo(r));assert.equal(r.placements.A.rotation,0);
 const blocked=make();assert(F.fitPlace(blocked,'A',1,1,0));assert(F.fitPlace(blocked,'B',1,0,0));assert(F.fitPlace(blocked,'C',1,2,0));const before=structuredClone(blocked);
 assert(!F.fitRotate(blocked,'A'));assert.deepEqual(blocked,before);
});

test('reforma em etapas depende de moedas, limpeza interativa e tinta, sem cobrança duplicada',()=>{
 const s=F.newState();assert.equal(F.nextUpgrade(s,0).stage,'kit');assert.equal(F.roomProgress(s,0),0);
 assert.equal(F.cleanDebris(s,0,0),false);assert.equal(F.scrubArea(s,0,0),false);assert.equal(F.buyUpgrade(s,0,'floor'),false);assert.equal(F.restoreRoom(s,0),false);assert.equal(F.setPaint(s,0,'rose'),false);
 assert.equal(F.buyUpgrade(s,0,'kit'),true);assert.equal(s.coins,0);assert.equal(F.buyUpgrade(s,0,'kit'),false);assert.equal(F.roomProgress(s,0),5);
 assert.equal(F.cleanDebris(s,0,0),true);assert.equal(F.cleanDebris(s,0,0),false);assert.equal(F.scrubArea(s,0,0),false);
 for(let i=1;i<4;i++)assert(F.cleanDebris(s,0,i));
 assert.equal(F.nextUpgrade(s,0).stage,'scrub');assert.equal(F.buyUpgrade(s,0,'floor'),false);
 for(let i=0;i<3;i++){assert(F.scrubArea(s,0,i,2));assert(F.scrubArea(s,0,i));assert.equal(F.scrubArea(s,0,i),false)}
 assert(F.cleaningDone(s.renovation[0]));assert.equal(F.roomProgress(s,0),30);assert.equal(F.nextUpgrade(s,0).stage,'floor');assert.equal(F.buyUpgrade(s,0,'floor'),false);
 s.coins=500;assert(F.buyUpgrade(s,0,'floor'));assert.equal(s.coins,380);assert.equal(F.roomProgress(s,0),50);
 assert(F.restoreRoom(s,0));assert.equal(s.coins,200);assert.equal(F.roomProgress(s,0),80);assert.equal(F.restoreRoom(s,0),false);assert.equal(F.nextUpgrade(s,0).stage,'paint');
 assert(F.setPaint(s,0,'rose'));assert.equal(s.coins,90);assert.equal(F.roomProgress(s,0),100);assert.equal(F.nextUpgrade(s,0),null);
 assert(F.setPaint(s,0,'rose'));assert.equal(s.coins,90);assert(F.setPaint(s,0,'original'));assert.equal(s.coins,0);assert(F.setPaint(s,0,'rose'));assert.equal(s.coins,0);assert.equal(F.setPaint(s,0,'blue'),false);assert.equal(F.setPaint(s,0,'invalid'),false);
 const copy=F.normalise(JSON.parse(JSON.stringify(s)));assert.equal(copy.renovation[0].paint,'rose');assert.equal(F.roomProgress(copy,0),100);assert.equal(F.paintCost(copy,0,'rose'),0);assert.equal(F.cleanDebris(copy,1,0),false);
});
test('migração: reformas e cores anteriores preservadas, limpeza parcial não é perdida',()=>{
 const s=F.normalise({version:1,coins:326,owned:['bed'],renovation:[{cleaned:[0,1,2,3],restored:true,paint:'cream'},{cleaned:[2],restored:false,paint:'original'}],unlocked:2});
 assert.equal(s.coins,326);assert.equal(F.roomProgress(s,0),100);assert.equal(s.renovation[0].paint,'cream');assert.equal(F.paintCost(s,0,'cream'),0);assert.equal(F.paintCost(s,0,'rose'),110);assert.equal(s.renovation[1].kit,true);assert.deepEqual(s.renovation[1].cleaned,[2]);
 assert.equal(F.upgradeCost('floor',1),140);assert(s.owned.includes('bed'));
});
test('vitórias em minijogos financiam reforma inteira sem criar ou duplicar moedas',()=>{
 const s=F.newState();assert(F.buyUpgrade(s,0,'kit'));for(let i=0;i<4;i++)assert(F.cleanDebris(s,0,i));for(let i=0;i<3;i++)assert(F.scrubArea(s,0,i,3));
 let earned=0;for(let i=0;i<5;i++){const r=begin(s,'merge',i+1);r.delivered=true;earned+=F.win(s,'merge',r);assert.equal(F.win(s,'merge',r),0)}
 assert.equal(s.coins,earned);assert(F.buyUpgrade(s,0,'floor'));assert(F.buyUpgrade(s,0,'walls'));assert(F.setPaint(s,0,'cream'));assert.equal(s.coins,earned-400);assert.equal(F.roomProgress(s,0),100)
});
test('móveis livres mantêm compras antigas e movem, redimensionam e espelham um único objeto',()=>{
 const s=F.normalise({version:1,coins:900,owned:['bed','bridge'],placements:{'0:floor1':'bed'},furia:true});
 assert.equal(s.coins,900);assert.equal(F.getPlacement(s,'bed').x,20);
 assert.equal(F.placeAt(s,'bed',0,60,78,1.1,true),true);
 assert.deepEqual(F.getPlacement(s,'bed'),{room:0,x:60,y:78,scale:1.1,flip:true});
 assert.equal(F.placedCount(s),1);assert.equal(F.placeAt(s,'bridge',0,50,95),true);
 assert.equal(F.getPlacement(s,'bridge').y,44);assert.equal(F.placeAt(s,'bed',1,50,70),false);
 s.unlocked=2;assert.equal(F.placeAt(s,'bed',1,55,75),true);assert.equal(F.placedCount(s),2);
 assert.equal(F.getPlacement(F.normalise(JSON.parse(JSON.stringify(s))),'bed').room,1);
 assert.equal(F.remove(s,'bed'),true);assert.equal(F.getPlacement(s,'bed'),null);assert.ok(s.owned.includes('bed'));
});

test('merge: cada imagem possui um único item e só imagens iguais combinam',()=>{
 const all=F.MERGE_CHAINS.flat();
 assert.equal(all.length,12);
 assert.equal(new Set(all.map(i=>i.id)).size,all.length);
 assert.equal(new Set(all.map(i=>i.image||'atlas:'+i.art)).size,all.length);
 const pieces=F.MERGE_CHAINS.flatMap((chain,type)=>chain.map((_,rank)=>({type,rank:rank+1})));
 for(const a of pieces)for(const b of pieces){
  const same=F.mergeItem(a).id===F.mergeItem(b).id;
  assert.equal(F.mergeSame(a,b),same);
  const r=F.createRound('merge',1,rng(9));r.grid=Array(25).fill(null);r.grid[0]={...a};r.grid[1]={...b};
  assert.equal(F.mergeMove(r,0,1),same);
  if(same){assert.equal(r.grid[0],null);assert.equal(r.grid[1].rank,Math.min(a.rank+1,4));assert.equal(r.grid[1].type,a.type);if(a.rank<4)assert.notEqual(F.mergeItem(r.grid[1]).id,F.mergeItem(a).id)}
  else{assert.deepEqual(r.grid[0],a);assert.deepEqual(r.grid[1],b)}
 }
});
test('merge: pedido mostra e aceita somente o item ilustrado; moedas e partida antiga são preservadas',()=>{
 const s=F.newState(),r=begin(s,'merge');r.grid=Array(25).fill(null);
 r.grid[0]={type:r.type,rank:4};assert.equal(F.mergeReady(r),-1);assert.equal(F.mergeDeliver(r),false);
 r.grid[1]={type:(r.type+1)%3,rank:r.target};assert.equal(F.mergeReady(r),-1);
 r.grid[2]={type:r.type,rank:r.target};assert.equal(F.mergeReady(r),2);assert.equal(F.mergeItem(r.grid[2]).id,F.mergeTarget(r).id);
 const before=structuredClone(r),restored=F.normalise(JSON.parse(JSON.stringify(s)));assert.deepEqual(restored.rounds.merge,before);
 assert.equal(restored.coins,80);assert(F.mergeDeliver(r));assert.equal(F.win(s,'merge',r),90);assert.equal(F.win(s,'merge',r),0);
});
test('merge: interface usa a identidade e o desenho do item, sem etiquetas de nível',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
 const source=fs.readFileSync(path.join(__dirname,'../game.js'),'utf8');
 const c=vm.createContext({F,selection:0,art:(i,cls)=>'<span data-art="'+i+'" class="'+cls+'"></span>',btn:(label)=>'<button>'+label+'</button>'});
 vm.runInContext(source.slice(source.indexOf('function mergePicture('),source.indexOf('const poseImg=')),c);
 const r=F.createRound('merge',1,rng(12));r.grid=Array(25).fill(null);r.grid[0]={type:0,rank:2};r.grid[1]={type:0,rank:2};r.grid[2]={type:0,rank:3};r.grid[3]={type:2,rank:2};c.r=r;
 const ui=vm.runInContext('mergeGame(r)',c);
 assert.equal((ui.match(/data-item="mouse"/g)||[]).length,2);
 assert.equal((ui.match(/merge-match/g)||[]).length,1);
 assert(ui.includes('data-item="wand"'));assert(ui.includes('data-item="food"'));assert(!ui.includes('class="rank"'));assert(!ui.includes('nível'));
});
