const Board={
 free(){return S.board.findIndex(c=>!c)},
 source(c){return Object.keys(GENERATORS).find(id=>GENERATORS[id].families.includes(c))||'workshop'},
 draw(id){
  const g=GENERATORS[id];let bag=S.bags[id];
  if(!bag.length){bag=g.families.flatMap(c=>[c,c]);for(let i=bag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]}S.bags[id]=bag}
  return bag.pop();
 },
 value(p){return 2**p.l},
 matches(a,b){return !!a&&!!b&&a.c===b.c&&a.l===b.l&&a.l<CHAINS[a.c].length-1},
 pair(preferred=S.orders[0]?.c){let other=null;const o=S.orders[0];
  for(let a=0;a<S.board.length;a++)for(let b=a+1;b<S.board.length;b++)if(this.matches(S.board[a],S.board[b])){
   const p=S.board[a];if(o&&p.c===o.c&&p.l===o.l&&this.count(o.c,o.l)<o.q+2)continue;
   if(p.c===preferred&&(!o||p.l<o.l))return [a,b];other??=[a,b]
  }return other},
 spawn(id='workshop'){
  if(Story.locked||!Object.hasOwn(GENERATORS,id))return;
  if(this.free()<0){UI.toast('Tabuleiro cheio. Combine, entregue ou venda uma peça.');UI.hint();return}
  if(!Energy.spend(1)){UI.toast('Sem energia. Toque na energia para recarregar.');UI.panel('loj');return}
  const i=this.free();S.board[i]={c:this.draw(id),l:0};Characters.action('spawn');this.done(i)
 },
 drop(a,b){
  if(Story.locked||a===b||!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0||a>=25||b>=25)return;
  const p=S.board[a],q=S.board[b];if(!p)return;
  // An item already needed for an order may still be moved or merged intentionally.
  if(this.matches(p,q)){S.board[b]={c:p.c,l:p.l+1};S.board[a]=null;Characters.action('merge');this.done(b);return 'merge'}
  if(!q){S.board[b]=p;S.board[a]=null;this.done();return 'move'}
  // Different pieces can be rearranged without losing either item.
  if(p.c!==q.c||p.l!==q.l){S.board[b]=p;S.board[a]=q;this.done();return 'swap'}
  UI.shake(b,'Este item já está no nível máximo.');return 'max'
 },
 count(c,l){return S.board.filter(x=>x&&x.c===c&&x.l===l).length},
 sell(i){const p=S.board[i];if(Story.locked||!p)return;S.coins+=this.value(p);S.board[i]=null;this.done();UI.toast('Peça vendida por '+this.value(p)+' moeda(s).')},
 done(fx){Save.write(S);UI.hud();UI.board(fx);UI.orders();UI.generator();UI.updateHint()}
};
