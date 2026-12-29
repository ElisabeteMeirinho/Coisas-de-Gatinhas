const Orders={
 requirements(o){return o?.requirements||[]},
 ready(o){return !!o&&this.requirements(o).every(r=>Board.count(r.c,r.l)>=r.q)},
 missing(o){return this.requirements(o).filter(r=>Board.count(r.c,r.l)<r.q)},
 reserved(c,l){
  const main=S.orders.find(o=>o.kind==='main');
  return this.requirements(main).find(r=>r.c===c&&r.l===l)?.q||0;
 },
 make(spec,kind='main'){
  const [c,l,mission,q=1,extra=[]]=spec;
  const requirements=[{c,l,q},...extra.map(([c,l,q=1])=>({c,l,q}))];
  const raw=requirements.reduce((n,r)=>n+2**r.l*r.q,0);
  return {kind,c,l,q,requirements,coins:kind==='main'?18+9*raw:8+10*raw,stars:kind==='main'?1:0,t:CHAINS[c][l],mission};
 },
 init(){
  if(Story.done()){S.orders=[];Save.write(S);return}
  const spec=Story.cur().orders[S.chapterProgress];
  S.orders=spec?[this.make(spec)]:[];
  // A donation is optional and never changes chapter/room progression.
  // It uses the other material source and cannot overlap the main order's family.
  if(spec&&S.delivered>=1&&S.bonusClaimed!==S.delivered){
   const main=S.orders[0],families=Object.keys(CHAINS).filter(c=>!main.requirements.some(r=>r.c===c));
   const opposite=families.filter(c=>Board.source(c)!==Board.source(main.c));
   const choices=opposite.length?opposite:families;
   const c=choices[S.delivered%choices.length],l=S.ch>=5?2:1;
   S.orders.push(this.make([c,l,'Doação para as patinhas',S.ch>=7?2:1],'bonus'));
  }
  Save.write(S)
 },
 deliver(i){
  const o=S.orders[i];if(Story.locked||!this.ready(o))return false;
  for(const r of this.requirements(o)){
   let n=r.q;
   S.board=S.board.map(p=>n>0&&p?.c===r.c&&p.l===r.l?(n--,null):p);
  }
  S.coins+=o.coins;S.stars+=o.stars;
  if(o.kind==='bonus'){
   S.bonusClaimed=S.delivered;S.bonusDelivered++;
   this.init();Characters.react('happy');Board.done();UI.toast('Doação entregue! +'+o.coins+' moedas.');return true
  }
  S.orders=[];Characters.react('happy');Story.onDelivery();return true
 }
};
