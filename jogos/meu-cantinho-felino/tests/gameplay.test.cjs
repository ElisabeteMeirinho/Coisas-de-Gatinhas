const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const dir=path.join(__dirname,'../js');
function boot(raw){
 const saved=new Map(),elements=new Map();
 if(raw)saved.set('mcf-v1',JSON.stringify(raw));
 const make=()=>({hidden:false,inert:false,dataset:{},style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},scrollIntoView(){},remove(){}});
 const ui={material:null,hud(){},board(){},orders(){},reform(){},generator(){},updateHint(){},hint(){},toast(m){this.lastToast=m},shake(){},panel(p){this.lastPanel=p},open(h){this.lastModal=h}};
 const context=vm.createContext({console,Date,Math,Number,JSON,Array,Object,URL,UI:ui,Characters:{react(){},action(){}},Cinema:{close(){},openFilm(done){this.finish=done}},document:{getElementById(id){if(!elements.has(id))elements.set(id,make());return elements.get(id)},body:make(),baseURI:'https://example.com/game/'},localStorage:{getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)},matchMedia:()=>({matches:false}),setTimeout:()=>0});
 for(const f of ['data','save','energy','board','orders','reforms','story'])vm.runInContext(fs.readFileSync(path.join(dir,f+'.js'),'utf8'),context);
 const run=code=>vm.runInContext(code,context);
 run('let S=normalizeState(Save.load()); Orders.init(); Story.init()');
 if(run('Story.locked'))run('Cinema.finish()');
 return {run,saved,ui,get state(){return JSON.parse(saved.get('mcf-v1'))}};
}
test('new game: intro completes, first mission is immediately playable',()=>{
 const g=boot();assert.equal(g.run('Story.locked'),false);assert.equal(g.state.orders[0].c,'obra');
 g.run('Board.spawn()');assert.equal(g.state.energy,21);assert.equal(g.state.board[0].c,'obra');
 g.run('Orders.deliver(0)');assert.equal(g.state.delivered,1);assert.equal(g.state.chapterProgress,1);assert.equal(g.state.orders[0].l,1);assert.equal(g.run('Reforms.stage()'),1);
 g.run('Board.spawn();Board.spawn();Board.drop(0,1)');assert.equal(g.state.board[1].l,1);
 g.run('Orders.deliver(0)');assert.equal(g.state.delivered,2);assert.equal(g.run('Reforms.stage()'),2);
 g.run('Board.spawn();Board.spawn();Board.drop(0,1);Orders.deliver(0)');
 assert.equal(g.state.ch,1);assert.equal(g.state.delivered,3);assert.equal(g.state.orders[0].mission,'Organizar os materiais da expedição');assert.equal(g.ui.lastModal,undefined);assert.equal(g.run('Reforms.stage()'),3)
});
test('all 30 missions can be completed, including maximum level items, using existing currency',()=>{
 const g=boot();let purchases=0,spawns=0;
 for(let i=0;i<30;i++){
  const o=g.state.orders[0];assert.ok(o);
  for(let b=0;b<2**o.l;b++){
   if(g.run('S.energy')===0){assert.ok(g.run('S.coins')>=50);g.run('S.coins-=50;Energy.add(5);Board.done()');purchases++}
   g.run('Board.spawn()');spawns++;
   while(g.run('Board.pair()!==null'))g.run('Board.drop(...Board.pair())')
  }
  assert.equal(g.run('Board.count(S.orders[0].c,S.orders[0].l)'),1);
  g.run('Orders.deliver(0)');
  assert.equal(g.state.delivered,i+1);
  assert.equal(g.state.chapterProgress,(i+1)%3);
  assert.equal(g.state.ch,Math.floor((i+1)/3))
 }
 assert.equal(g.state.orders.length,0);assert.equal(g.run('Story.done()'),true);assert.equal(g.run('Story.pct()'),100);assert.equal(g.state.reforms.length,10);
 console.log('Temporada completa:',spawns,'materiais,',purchases,'recargas com moedas virtuais; saldo',g.state.coins)
});
test('moving/swapping/maximum level never deletes or spends energy',()=>{
 const g=boot();g.run('S.board[0]={c:"obra",l:0}; S.board[1]={c:"tecido",l:0};S.board[2]={c:"tecido",l:1};S.board[3]={c:"tecido",l:1};Board.done()');
 assert.equal(g.run('Board.drop(0,1)'),'swap');assert.equal(g.state.board[1].c,'obra');
 assert.equal(g.run('Board.drop(1,4)'),'move');assert.equal(g.state.board[4].c,'obra');assert.equal(g.state.board[1],null);
 assert.equal(g.run('Board.drop(2,3)'),'max');assert.equal(g.state.board[2].l,1);assert.equal(g.state.board[3].l,1);assert.equal(g.state.energy,22)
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
