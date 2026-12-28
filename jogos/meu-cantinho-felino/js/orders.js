const Orders={
 init(){
  if(Story.done()){S.orders=[];return}
  const spec=Story.cur().orders[S.chapterProgress];
  if(!spec){S.orders=[];return}
  const [c,l,mission,q=1]=spec;
  // Reward scales with required raw material, so strategy matters more than waiting for energy.
  S.orders=[{c,l,q,coins:20+18*(2**l)*q,stars:1,t:CHAINS[c][l],mission}];
  Save.write(S)
 },
 deliver(i){
  const o=S.orders[i];if(Story.locked||!o||Board.count(o.c,o.l)<o.q)return;
  let n=o.q;S.board=S.board.map(x=>(n>0&&x&&x.c===o.c&&x.l===o.l)?(n--,null):x);
  S.coins+=o.coins;S.stars+=o.stars;S.orders=[];
  Characters.react('happy');Story.onDelivery();
 }
};
