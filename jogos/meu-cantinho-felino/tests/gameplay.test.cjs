const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const dir=path.join(__dirname,'../js');
const assetFiles=new Set(process.env.MCF_ASSET_MANIFEST?JSON.parse(fs.readFileSync(process.env.MCF_ASSET_MANIFEST,'utf8')):[]);
function boot(raw){
 const saved=new Map(),elements=new Map();
 if(raw)saved.set('mcf-v1',JSON.stringify(raw));
 const make=()=>({hidden:false,inert:false,dataset:{},style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},scrollIntoView(){},remove(){}});
 const ui={material:null,hud(){},board(){},orders(){},reform(){},generator(){},updateHint(){},hint(){},toast(m){this.lastToast=m},shake(){},panel(p){this.lastPanel=p},open(h){this.lastModal=h}};
 const context=vm.createContext({console,Date,Math,Number,JSON,Array,Object,URL,UI:ui,Characters:{react(){},action(){}},Cinema:{close(){},openFilm(done){this.finish=done}},document:{querySelectorAll(){return []},getElementById(id){if(!elements.has(id))elements.set(id,make());return elements.get(id)},body:make(),baseURI:'https://example.com/game/'},localStorage:{getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)},matchMedia:()=>({matches:false}),setTimeout:()=>0,clearTimeout:()=>{}});
 for(const f of ['data','save','energy','board','orders','reforms','story','challenges'])vm.runInContext(fs.readFileSync(path.join(dir,f+'.js'),'utf8'),context);
 const run=code=>vm.runInContext(code,context);
 run('let S=normalizeState(Save.load()); Orders.init(); Story.init()');
 if(run('Story.locked'))run('Cinema.finish()');
 return {run,saved,ui,get state(){return JSON.parse(saved.get('mcf-v1'))}};
}
function solve(g){
 let spawns=0,purchases=0,sales=0;
 for(let step=0;step<2500;step++){
  const s=g.state,o=s.orders[0];assert.ok(o);
  const missing=o.requirements.filter(r=>s.board.filter(p=>p?.c===r.c&&p.l===r.l).length<r.q);
  if(!missing.length){assert.equal(g.run('Orders.deliver(0)'),true);return {spawns,purchases,sales}}
  let target=missing[0],pair=null;
  for(let i=0;i<25&&!pair;i++)for(let j=i+1;j<25&&!pair;j++){
   const p=s.board[i],q=s.board[j];
   if(p&&q&&p.c===q.c&&p.l===q.l&&missing.some(r=>r.c===p.c&&p.l<r.l))pair=[i,j]
  }
  if(pair){g.run('Board.drop('+pair.join(',')+')');continue}
  if(!s.board.includes(null)){
   const available=g.run('Board.pair()');if(available){g.run('Board.drop('+available.join(',')+')');continue}
   let i=s.board.findIndex(p=>p&&!o.requirements.some(r=>r.c===p.c&&p.l<=r.l));
   if(i<0)i=s.board.findIndex(p=>p&&o.requirements.some(r=>p.c===r.c&&p.l===r.l&&s.board.filter(x=>x?.c===p.c&&x.l===p.l).length>r.q));
   assert.ok(i>=0,'board recoverable');g.run('Board.sell('+i+')');sales++;continue
  }
  if(s.energy===0){assert.ok(s.coins>=50,'can buy energy with coins; balance '+s.coins+' mission '+s.delivered);g.run('S.coins-=50;Energy.add(5);Board.done()');purchases++}
  g.run('Board.spawn(Board.source('+JSON.stringify(target.c)+'))');spawns++
 }
 assert.fail('Mission did not terminate')
}
test('first mission needs merging; balanced surprise boxes remain independent',()=>{
 const g=boot();assert.equal(g.run('Story.locked'),false);assert.equal(g.state.orders[0].l,1);
 const initial=g.state.energy;
 g.run('Board.spawn("workshop");Orders.deliver(0)');assert.equal(g.state.delivered,0);
 g.run('Board.spawn("workshop");Board.spawn("workshop");Board.spawn("workshop")');
 assert.equal(g.state.energy,initial-4);assert.equal(g.state.board.filter(p=>p?.c==='obra').length,2);assert.equal(g.state.board.filter(p=>p?.c==='tecido').length,2);
 g.run('Board.spawn("care");Board.spawn("care");Board.spawn("care");Board.spawn("care")');
 assert.equal(g.state.board.filter(p=>p?.c==='comida').length,2);assert.equal(g.state.board.filter(p=>p?.c==='brinquedo').length,2);
 solve(g);assert.equal(g.state.delivered,1);assert.equal(g.state.orders[0].q,2);assert.equal(g.run('Reforms.stage()'),1);
 solve(g);assert.equal(g.state.delivered,2);assert.equal(g.state.orders[0].l,2);
 solve(g);assert.equal(g.state.delivered,3);assert.equal(g.state.ch,1);assert.equal(g.run('Reforms.stage()'),3);
});
test('all 30 missions can be completed without forced waiting, across 12 random seasons',()=>{
 let min=Infinity,max=0;
 for(let trial=0;trial<12;trial++){
  const g=boot();let spawns=0,purchases=0,sales=0;
  for(let i=0;i<30;i++){
   const o=g.state.orders[0];assert.ok(o);const result=solve(g);spawns+=result.spawns;purchases+=result.purchases;sales+=result.sales;
   assert.equal(g.state.delivered,i+1);assert.equal(g.state.chapterProgress,(i+1)%3);assert.equal(g.state.ch,Math.floor((i+1)/3))
  }
  assert.equal(g.state.orders.length,0);assert.equal(g.run('Story.done()'),true);assert.equal(g.run('Story.pct()'),100);assert.equal(g.state.reforms.length,10);
  assert.ok(spawns>200);min=Math.min(min,spawns);max=Math.max(max,spawns);
  console.log('Temporada',trial+1,':',spawns,'materiais,',purchases,'recargas,',sales,'vendas; saldo',g.state.coins)
 }
 console.log('Faixa de materiais:',min,max)
});
test('incomplete orders cannot be delivered, and hint avoids overmerging reserved pieces',()=>{
 const g=boot();g.run('S.chapterProgress=1;Orders.init();S.board[0]={c:"tecido",l:1};Board.done();Orders.deliver(0)');
 assert.equal(g.state.chapterProgress,1);assert.equal(g.state.board[0].l,1);
 g.run('S.board[1]={c:"tecido",l:1};Board.done()');
 assert.equal(g.run('Board.pair()'),null);g.run('Orders.deliver(0)');assert.equal(g.state.delivered,2);
});
test('surprise source queue survives refresh, without losing existing pieces',()=>{
 const g=boot();g.run('Board.spawn("workshop")');const bag=g.state.bags.workshop,s=g.state;
 const next=boot(s);assert.deepEqual(next.state.bags.workshop,bag);next.run('Board.spawn("workshop")');assert.equal(next.state.board[1].c,bag.at(-1));assert.deepEqual(next.state.board[0],s.board[0]);
});
test('moving/swapping/maximum level never deletes or spends energy',()=>{
 const g=boot();g.run('S.board[0]={c:"obra",l:0}; S.board[1]={c:"tecido",l:0};S.board[2]={c:"tecido",l:1};S.board[3]={c:"tecido",l:5};S.board[2]={c:"tecido",l:5};Board.done()');
 assert.equal(g.run('Board.drop(0,1)'),'swap');assert.equal(g.state.board[1].c,'obra');
 assert.equal(g.run('Board.drop(1,4)'),'move');assert.equal(g.state.board[4].c,'obra');assert.equal(g.state.board[1],null);
 assert.equal(g.run('Board.drop(2,3)'),'max');assert.equal(g.state.board[2].l,5);assert.equal(g.state.board[3].l,5);assert.equal(g.state.energy,22)
});
test('full board, sale, and energy exhaustion are recoverable',()=>{
 const g=boot();g.run('S.board=Array.from({length:25},()=>({c:"obra",l:2}));Board.done();Board.spawn()');assert.equal(g.state.energy,22);
 g.run('Board.sell(0)');assert.equal(g.state.coins,264);assert.equal(g.state.board[0],null);
 g.run('S.energy=0;S.last=Date.now();Board.done();Board.spawn()');assert.equal(g.state.board[0],null);assert.equal(g.ui.lastPanel,'loj');
 g.run('S.last=Date.now()-90001;Energy.tick()');assert.equal(g.state.energy,1)
});
test('save migration preserves old pieces and chapter, and recalculates delivery count',()=>{
 const old={storyVersion:2,ch:3,chapterProgress:2,board:Array(25).fill(null),coins:200,energy:5,max:30,last:Date.now(),storySeen:{0:true},delivered:1};
 old.board[12]={c:'brinquedo',l:1};
 const g=boot(old);assert.equal(g.state.ch,3);assert.equal(g.state.delivered,11);assert.equal(g.state.board[12].l,1);assert.equal(g.state.orders[0].c,'brinquedo');
 assert.equal(g.run('Story.locked'),false)
});
test('each of the 30 fulfilled missions changes the matching room and keeps previous improvements',()=>{
 const g=boot();
 assert.equal(g.run('ROOM_STAGES.length'),10);
 for(let i=0;i<30;i++){
  const r=Math.floor(i/3),stage=i%3,prior=g.run('Reforms.model('+r+','+i+')'),after=g.run('Reforms.model('+r+','+(i+1)+')');
  assert.equal(prior.stage,stage);assert.equal(after.stage,stage+1);
  assert.ok(after.last,'concrete named improvement');
  assert.ok(prior.background!==after.background||after.props.length>prior.props.length,'visual difference per mission '+(i+1));
  if(prior.background===after.background)for(const p of prior.props)assert.ok(after.props.some(a=>a.file===p.file&&a.x===p.x&&a.b===p.b),'earlier props retained');
  // All art must exist in the project, or in the original user-provided assets.
  for(const f of [after.background,...after.props.map(p=>p.file)])assert.ok(fs.existsSync(path.join(dir,'../assets',f))||assetFiles.has(f),f);
 }
});
test('locked rooms cannot be opened, unlocked rooms can be revisited with persistent improvements',()=>{
 const g=boot();assert.equal(g.run('Reforms.select(1)'),false);
 for(let i=0;i<4;i++)solve(g);
 assert.equal(g.state.ch,1);assert.equal(g.run('Reforms.select(0)'),true);
 assert.equal(g.run('Reforms.model().stage'),3);
 const last=g.run('Reforms.model().last');
 const saved=boot(g.state);assert.equal(saved.run('Reforms.select(0)'),true);assert.equal(saved.run('Reforms.model().last'),last);
 assert.equal(saved.run('Reforms.select(1)'),true);assert.equal(saved.run('Reforms.model().stage'),1);
 assert.equal(saved.run('Reforms.select(2)'),false);
});


test('expanded chains preserve previous level indices and expose all advanced art',()=>{
 const g=boot();
 assert.equal(g.run('CHAINS.tecido[1]'),'Mantinha dobrada');
 assert.equal(g.run('CHAINS.obra[2]'),'Arranhador');
 for(const c of ['obra','tecido','comida','brinquedo']){
  const paths=g.run('ITEM_ART['+JSON.stringify(c)+']');assert.equal(paths.length,g.run('CHAINS['+JSON.stringify(c)+'].length'));assert.ok(paths.length>=5);
  for(const f of paths)assert.ok(fs.existsSync(path.join(dir,'../assets',f))||assetFiles.has(f),f)
 }
});
test('two-material mission is atomic; optional donation cannot advance the story',()=>{
 const g=boot();g.run('S.ch=1;S.chapterProgress=0;S.delivered=3;Orders.init();S.board[0]={c:"obra",l:1};S.board[1]={c:"obra",l:1};Board.done()');
 assert.equal(g.state.orders.length,2);assert.equal(g.state.orders[0].requirements.length,2);
 assert.equal(g.run('Orders.deliver(0)'),false);assert.equal(g.state.board[0].c,'obra');
 const bonus=g.state.orders[1];g.run('S.board[2]={c:'+JSON.stringify(bonus.c)+',l:'+bonus.l+'};Board.done()');
 const before=g.state.coins;assert.equal(g.run('Orders.deliver(1)'),true);assert.equal(g.state.coins,before+bonus.coins);assert.equal(g.state.delivered,3);assert.equal(g.state.orders.length,1);assert.equal(boot(g.state).state.orders.length,1);
 g.run('S.board[3]={c:"tecido",l:1};Board.done()');assert.equal(g.run('Orders.deliver(0)'),true);assert.equal(g.state.delivered,4);assert.equal(g.state.orders.length,2);
});
test('deposit stores and retrieves exact items, survives reload, and cannot overfill',()=>{
 const g=boot();g.run('S.board[0]={c:"obra",l:1};Board.done()');assert.equal(g.run('Board.store(0)'),false);
 g.run('S.delivered=1;S.chapterProgress=1;Orders.init();Board.done()');
 assert.equal(g.run('Board.store(0)'),true);assert.equal(g.state.board[0],null);assert.equal(g.state.stock[0].l,1);
 const next=boot(g.state);assert.equal(next.state.stock[0].c,'obra');assert.equal(next.run('Board.retrieve(0)'),true);assert.equal(next.state.stock[0],null);assert.equal(next.state.board[0].l,1);
 next.run('S.stock=Array.from({length:4},()=>({c:"obra",l:0}));Board.done()');assert.equal(next.run('Board.store(0)'),false);
 next.run('S.board=Array.from({length:25},()=>({c:"obra",l:0}));Board.done()');assert.equal(next.run('Board.retrieve(0)'),false)
});
test('upgraded generators deliver periodic bonuses and discovery persists',()=>{
 const g=boot();g.run('S.ch=2;S.delivered=6;Orders.init();S.pulls.workshop=5;Board.done()');
 assert.equal(g.run('Board.nextBonus("workshop")'),1);g.run('Board.spawn("workshop")');const p=g.state.board[0];assert.equal(p.l,1);assert.equal(g.state.discovered[p.c],1);assert.equal(boot(g.state).state.discovered[p.c],1);
 assert.equal(g.run('Board.nextBonus("workshop")'),6);
});

test('sorting puzzles always have balanced contents and a reversible solution',()=>{
 const g=boot();
 for(const types of [3,4,5])for(const capacity of [3,4])for(let trial=0;trial<30;trial++){
  const a=g.run('Puzzle.sort('+types+','+capacity+')');
  assert.equal(a.rows.length,types+2);for(let c=0;c<types;c++)assert.equal(a.rows.flat().filter(x=>x===c).length,capacity);
  assert.equal(g.run('Puzzle.sortWon('+JSON.stringify(a)+')'),false);
  g.run('var sortGame='+JSON.stringify(a));
  for(const [i,j] of a.solution){if(g.run('sortGame.won'))break;assert.equal(g.run('Puzzle.sortMove(sortGame,'+i+','+j+')'),true)}
  assert.equal(g.run('sortGame.won'),true);
 }
});
test('memory puzzle can be completed with matching pairs, mismatch clears',()=>{
 const g=boot();g.run('var mem=Puzzle.memory(8)');
 let a=g.run('mem.cards');let mismatch=a.findIndex(x=>x!==a[0]);g.run('Puzzle.memoryPick(mem,0);Puzzle.memoryPick(mem,'+mismatch+')');assert.equal(g.run('mem.second'),mismatch);g.run('Puzzle.memoryHide(mem)');assert.equal(g.run('mem.first'),null);
 for(let i=0;i<8;i++){let p=a.map((x,j)=>x===i?j:-1).filter(x=>x>=0);g.run('Puzzle.memoryPick(mem,'+p[0]+');Puzzle.memoryPick(mem,'+p[1]+')')}
 assert.equal(g.run('mem.won'),true)
});
test('match-3 starts stable with legal moves and a smart player can meet the target',()=>{
 const g=boot();
 for(const level of [0,4,9])for(let trial=0;trial<20;trial++){
  g.run('var m3=Puzzle.match3('+level+')');assert.equal(g.run('Puzzle.matches(m3.board,m3.n).length'),0);assert.ok(g.run('Puzzle.legal(m3.board,m3.n)'));
  // Pick a swap maximizing the immediate cleared tiles. Cascades add extra score.
  g.run(`while(!m3.won&&!m3.lost){let best=null,score=0;for(let i=0;i<m3.board.length;i++)for(let j of [i+1,i+m3.n])if(Puzzle.neighbors(i,j,m3.n)){[m3.board[i],m3.board[j]]=[m3.board[j],m3.board[i]];let h=Puzzle.matches(m3.board,m3.n).length;[m3.board[i],m3.board[j]]=[m3.board[j],m3.board[i]];if(h>score){best=[i,j];score=h}}if(!best)throw Error('no moves');Puzzle.matchSwap(m3,...best)}`);
  assert.equal(g.run('m3.won'),true)
 }
});
test('challenge victory credits, saves and installs the same renovation; cannot claim twice',()=>{
 const g=boot();g.run('S.ch=2;S.chapterProgress=0;S.delivered=6;ChallengeProgress.reset();Orders.init();S.board[4]={c:"obra",l:0};Board.done();var a={kind:"memory",won:true}');
 assert.equal(g.run('ChallengeProgress.award(a,6).completed'),false);assert.equal(g.state.challengeCredits,1);assert.equal(g.state.delivered,6);assert.equal(g.run('ChallengeProgress.award(a,6)'),false);
 const next=boot(g.state);assert.equal(next.state.challengeCredits,1);assert.equal(next.run('ChallengeProgress.award({kind:"sort",won:true},6).completed'),true);assert.equal(next.state.delivered,7);assert.equal(next.state.challengeCredits,0);assert.equal(next.state.board[4].c,'obra');assert.equal(next.run('Reforms.roomStage(2)'),1);
 assert.equal(next.run('ChallengeProgress.award({kind:"sort",won:true},6)'),false);
});
test('all 30 shelter improvements are attainable via rotating minigames and preserve merge progress',()=>{
 const g=boot();let wins=0;for(let i=0;i<30;i++){
  let count=g.run('ChallengeProgress.target()');for(let j=0;j<count;j++){const kind=['sort','memory','match3'][(i+j)%3];assert.ok(g.run('ChallengeProgress.award({kind:'+JSON.stringify(kind)+',won:true},'+i+')'));wins++}
  assert.equal(g.state.delivered,i+1);assert.equal(g.state.challengeCredits,0);assert.equal(g.run('Reforms.stage()'),i+1)
 }
 assert.equal(g.run('Story.done()'),true);assert.equal(g.state.reforms.length,10);assert.equal(Object.values(g.state.challengeWins).reduce((a,b)=>a+b,0),wins);
 let original=g.state.coins;g.run('ChallengeProgress.award({kind:"sort",won:true},30)');assert.equal(g.state.coins,original)
});
test('winning via merge after a partial challenge resets the credits without losing inventory',()=>{
 const g=boot();g.run('S.ch=2;S.chapterProgress=0;S.delivered=6;ChallengeProgress.reset();Orders.init();ChallengeProgress.award({kind:"memory",won:true},6);S.board[0]={c:"obra",l:3};S.board[1]={c:"tecido",l:2};Board.done()');
 assert.equal(g.state.challengeCredits,1);assert.equal(g.run('Orders.deliver(0)'),true);assert.equal(g.state.delivered,7);assert.equal(g.state.challengeCredits,0)
});
