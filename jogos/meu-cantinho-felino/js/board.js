const Board={
 free(){return S.board.findIndex(c=>!c)},
 source(c){return Object.keys(GENERATORS).find(id=>GENERATORS[id].families.includes(c))||'workshop'},
 draw(id){
  const g=GENERATORS[id];let bag=S.bags[id];
  if(!bag.length){bag=g.families.flatMap(c=>[c,c]);for(let i=bag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]}S.bags[id]=bag}
  return bag.pop();
 },
 // The same source gradually becomes more productive without time paywalls.
 bonusEvery(){return S.ch>=5?4:S.ch>=2?6:0},
 sourceTier(){return S.ch>=5?3:S.ch>=2?2:1},
 nextBonus(id){const n=this.bonusEvery();return n?n-(S.pulls[id]%n):0},
 discover(p){S.discovered[p.c]=Math.max(S.discovered[p.c]??-1,p.l)},
 value(p){return 2**p.l},
 matches(a,b){return !!a&&!!b&&a.c===b.c&&a.l===b.l&&a.l<CHAINS[a.c].length-1},
 pair(preferred){
  const o=S.orders[0],need=Orders.missing(o);let other=null;
  preferred??=need[0]?.c;
  for(let a=0;a<S.board.length;a++)for(let b=a+1;b<S.board.length;b++)if(this.matches(S.board[a],S.board[b])){
   const p=S.board[a];if(this.count(p.c,p.l)<Orders.reserved(p.c,p.l)+2)continue;
   const useful=need.some(r=>r.c===p.c&&p.l<r.l);
   if(useful&&p.c===preferred)return [a,b];
   if(useful)other=[a,b];else other??=[a,b]
  }
  return other
 },
 spawn(id='workshop'){
  if(Story.locked||!Object.hasOwn(GENERATORS,id))return false;
  if(this.free()<0){UI.toast('Tabuleiro cheio. Combine, entregue ou guarde uma peça.');UI.hint();return false}
  if(!Energy.spend(1)){UI.toast('Sem energia. Toque na energia para recarregar.');UI.panel('loj');return false}
  const i=this.free(),bonus=this.nextBonus(id)===1,p={c:this.draw(id),l:bonus?1:0};
  S.pulls[id]++;S.board[i]=p;this.discover(p);Characters.action('spawn');this.done(i);
  if(bonus)UI.toast('Bônus da fonte! '+CHAINS[p.c][p.l]+' · nível 2.');
  return true
 },
 drop(a,b){
  if(Story.locked||a===b||!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0||a>=25||b>=25)return;
  const p=S.board[a],q=S.board[b];if(!p)return;
  if(this.matches(p,q)){
   const next={c:p.c,l:p.l+1},first=(S.discovered[p.c]??-1)<next.l;
   S.board[b]=next;S.board[a]=null;this.discover(next);Characters.action('merge');this.done(b);
   if(first)UI.toast('Novo item descoberto: '+CHAINS[next.c][next.l]+'!');return 'merge'
  }
  if(!q){S.board[b]=p;S.board[a]=null;this.done();return 'move'}
  if(p.c!==q.c||p.l!==q.l){S.board[b]=p;S.board[a]=q;this.done();return 'swap'}
  UI.shake(b,'Este item já está no nível máximo.');return 'max'
 },
 count(c,l){return S.board.filter(x=>x&&x.c===c&&x.l===l).length},
 store(i){
  const p=S.board[i],slot=S.stock.indexOf(null);
  if(Story.locked||!p||S.delivered<1||slot<0)return false;
  S.stock[slot]=p;S.board[i]=null;this.done();return true
 },
 retrieve(slot){
  const i=this.free(),p=S.stock[slot];
  if(Story.locked||!p||i<0)return false;
  S.board[i]=p;S.stock[slot]=null;this.done(i);return true
 },
 sell(i){const p=S.board[i];if(Story.locked||!p)return false;S.coins+=this.value(p);S.board[i]=null;this.done();UI.toast('Peça vendida por '+this.value(p)+' moeda(s).');return true},
 done(fx){Save.write(S);UI.hud();UI.board(fx);UI.orders();UI.generator();UI.updateHint()}
};
