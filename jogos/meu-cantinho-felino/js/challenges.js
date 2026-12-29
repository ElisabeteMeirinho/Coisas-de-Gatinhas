// Three original puzzles; the persistent renovation state is shared with merge.
const Puzzle={
 shuffle(a,rng=Math.random){for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a},
 memory(pairs,rng=Math.random){return {kind:'memory',cards:this.shuffle(Array.from({length:pairs*2},(_,i)=>i%pairs),rng),matched:[],first:null,second:null,moves:0,won:false}},
 memoryPick(g,i){
  if(g.won||g.second!==null||g.matched.includes(i)||g.first===i||i<0||i>=g.cards.length)return false;
  if(g.first===null){g.first=i;return true}
  g.moves++;if(g.cards[i]===g.cards[g.first]){g.matched.push(g.first,i);g.first=null;g.won=g.matched.length===g.cards.length}
  else g.second=i;return true
 },
 memoryHide(g){g.first=null;g.second=null},
 sort(types,capacity=3,rng=Math.random){
  // Scramble by legal reverse steps, so the inverse sequence is always a solution.
  const rows=Array.from({length:types+2},(_,i)=>i<types?Array(capacity).fill(i):[]);let reverse=[];
  for(let k=0;k<types*capacity*4;k++){
   const opts=[];
   rows.forEach((row,a)=>{if(!row.length)return;const v=row.at(-1);
    if(row.length>1&&row.at(-2)!==v)return;
    rows.forEach((to,b)=>{if(a!==b&&to.length<capacity&&(to.length===0||to.at(-1)!==v))opts.push([a,b])})
   });
   // Favor putting a different object on a nonempty stack.
   const mixed=opts.filter(([a,b])=>rows[b].length>0&&!(reverse.length&&reverse.at(-1)[0]===a&&reverse.at(-1)[1]===b));
   const candidates=mixed.length?mixed:opts;if(!candidates.length)break;
   const [a,b]=candidates[Math.floor(rng()*candidates.length)];rows[b].push(rows[a].pop());reverse.push([b,a]);
  }
  if(this.sortWon({rows,capacity})){// deterministic reversible mixed arrangement
   const full=rows.map((r,i)=>r.length?i:-1).filter(i=>i>=0),empty=rows.findIndex(r=>!r.length);rows[empty].push(rows[full[0]].pop());rows[empty].push(rows[full[1]].pop());reverse.push([empty,full[0]],[empty,full[1]]);
  }
  return {kind:'sort',rows,capacity,selected:null,moves:0,won:false,solution:reverse.reverse()}
 },
 sortWon(g){return g.rows.every(r=>!r.length||r.length===g.capacity&&r.every(v=>v===r[0]))},
 sortMove(g,a,b){
  if(g.won||a===b||!g.rows[a]?.length||!g.rows[b]||g.rows[b].length===g.capacity)return false;
  const v=g.rows[a].at(-1);if(g.rows[b].length&&g.rows[b].at(-1)!==v)return false;
  g.rows[b].push(g.rows[a].pop());g.moves++;g.won=this.sortWon(g);return true
 },
 neighbors(a,b,n){return Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&b>=0&&a<n*n&&b<n*n&&(Math.abs(a-b)===n||Math.floor(a/n)===Math.floor(b/n)&&Math.abs(a-b)===1)},
 matches(b,n){
  const found=new Set();for(let r=0;r<n;r++)for(let c=0;c<n;){let e=c+1;while(e<n&&b[r*n+e]===b[r*n+c])e++;if(b[r*n+c]>=0&&e-c>=3)for(let x=c;x<e;x++)found.add(r*n+x);c=e}
  for(let c=0;c<n;c++)for(let r=0;r<n;){let e=r+1;while(e<n&&b[e*n+c]===b[r*n+c])e++;if(b[r*n+c]>=0&&e-r>=3)for(let y=r;y<e;y++)found.add(y*n+c);r=e}
  return [...found]
 },
 legal(b,n){for(let i=0;i<b.length;i++)for(const j of [i+1,i+n])if(this.neighbors(i,j,n)&&b[i]!==b[j]){[b[i],b[j]]=[b[j],b[i]];const yes=this.matches(b,n).length>0;[b[i],b[j]]=[b[j],b[i]];if(yes)return [i,j]}return null},
 grid(n,colors,rng=Math.random){
  for(let attempt=0;attempt<200;attempt++){
   const b=[];for(let i=0;i<n*n;i++){const c=i%n,list=Array.from({length:colors},(_,x)=>x).filter(x=>!(c>=2&&b[i-1]===x&&b[i-2]===x)&&!(i>=n*2&&b[i-n]===x&&b[i-n*2]===x));b.push(list[Math.floor(rng()*list.length)])}
   if(this.legal(b,n))return b
  }
  // A fixed pattern with one known legal swap, independent of random source.
  const b=Array.from({length:n*n},(_,i)=>(Math.floor(i/n)+i%n)%colors);b[0]=0;b[1]=1;b[2]=0;b[n+1]=0;return b
 },
 match3(level,rng=Math.random){const n=6,colors=level>=5?5:4;return {kind:'match3',n,colors,board:this.grid(n,colors,rng),moves:16+Math.floor(level/3),goal:18+level*3,score:0,selected:null,won:false,lost:false}},
 matchSwap(g,a,b,rng=Math.random){
  if(g.won||g.lost||!this.neighbors(a,b,g.n)||g.board[a]===g.board[b])return false;
  const board=g.board,n=g.n;[board[a],board[b]]=[board[b],board[a]];
  let hits=this.matches(board,n);if(!hits.length){[board[a],board[b]]=[board[b],board[a]];return false}
  g.moves--;let cascade=0;
  while(hits.length&&cascade++<40){g.score+=hits.length;hits.forEach(i=>board[i]=-1);
   for(let c=0;c<n;c++){let w=n-1;for(let r=n-1;r>=0;r--)if(board[r*n+c]>=0)board[w--*n+c]=board[r*n+c];while(w>=0)board[w--*n+c]=Math.floor(rng()*g.colors)}
   hits=this.matches(board,n)
  }
  if(hits.length||!this.legal(board,n))g.board=this.grid(n,g.colors,rng);
  g.won=g.score>=g.goal;g.lost=!g.won&&g.moves===0;return true
 }
};
const ChallengeProgress={
 target(ch=S.ch){return ch<2?1:ch<6?2:3},
 sync(){if(S.challengeStage!==S.delivered){S.challengeStage=S.delivered;S.challengeCredits=0}return S.challengeCredits},
 award(g,stage){
  if(Story.locked||!g?.won||g.rewarded||!['sort','memory','match3'].includes(g.kind)||stage!==S.delivered)return false;
  // Completed season permits casual replay but never awards another renovation.
  g.rewarded=true;if(Story.done())return {done:true,finished:true};
  this.sync();S.challengeCredits++;S.challengeWins[g.kind]++;S.coins+=15+S.ch*2;Energy.add(2);
  const target=this.target(),completed=S.challengeCredits>=target;
  if(completed){const reward=Reforms.reward();S.stars++;S.challengeCredits=0;Story.onDelivery();return {completed:true,reward,finished:Story.done()}}
  Save.write(S);return {completed:false,credits:S.challengeCredits,target}
 },
 reset(){S.challengeStage=S.delivered;S.challengeCredits=0}
};
const ChallengeHub={
 mode:'merge',rounds:{},roundStage:-1,message:'',timer:null,
 defs:{
  merge:{title:'Combine e restaure'},
  sort:{title:'Organize o abrigo',help:'Toque em uma pilha e mova a peça do topo para uma pilha vazia ou com o mesmo item. Complete as pilhas por tipo.'},
  memory:{title:'Encontre os pares',help:'Vire duas cartas por vez e encontre todos os pares de itens do abrigo.'},
  match3:{title:'Trinca de patinhas',help:'Toque em duas peças vizinhas para trocar. Faça linhas de pelo menos três iguais e alcance a meta antes de acabar os movimentos.'}
 },
 icons:[['obra',0],['tecido',0],['comida',1],['brinquedo',1],['obra',2],['tecido',2],['brinquedo',2],['comida',0],['obra',3],['tecido',3],['brinquedo',3],['comida',3]],
 init(){
  document.querySelectorAll('[data-activity]').forEach(b=>b.onclick=()=>this.select(b.dataset.activity));
  const q=new URLSearchParams(location.search).get('atividade');this.pending=Object.hasOwn(this.defs,q)?q:'merge';this.banner();this.select(this.pending)
 },
 sync(){
  if(this.roundStage!==S.delivered){clearTimeout(this.timer);this.rounds={};this.roundStage=S.delivered}
  ChallengeProgress.sync();this.banner()
 },
 banner(){
  if(!$('activity-summary'))return;
  const done=Story.done();$('activity-name').textContent=done?'Abrigo completo':Reforms.reward();
  $('activity-progress').textContent=done?'30 de 30 melhorias concluídas':S.challengeCredits+'/'+ChallengeProgress.target()+' desafios para concluir';
  $('activity-fill').style.width=(done?100:S.challengeCredits/ChallengeProgress.target()*100)+'%';
  $('activity-hint').textContent=done?'Continue jogando por diversão.':'Entregue os itens do Merge ou vença desafios para instalar esta melhoria.';
 },
 select(mode){
  if(Story.locked||!Object.hasOwn(this.defs,mode))return;
  this.sync();this.mode=mode;this.pending=mode;this.message='';
  document.querySelectorAll('[data-activity]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.activity===mode)));
  $('merge-area').hidden=mode!=='merge';$('challenge-area').hidden=mode==='merge';
  if(mode!=='merge')this.render()
 },
 start(mode=this.mode){
  if(!['sort','memory','match3'].includes(mode))return;
  const level=S.ch;this.rounds[mode]=mode==='sort'?Puzzle.sort(Math.min(5,3+Math.floor(level/3)),level>=5?4:3):mode==='memory'?Puzzle.memory(Math.min(10,6+Math.floor(level/2))):Puzzle.match3(level);
  this.message='';this.render()
 },
 current(){return this.rounds[this.mode]},
 art(i){const [c,l]=this.icons[i];return UI.item(c,l)},
 name(i){const [c,l]=this.icons[i];return CHAINS[c][l]},
 finish(g){
  const result=ChallengeProgress.award(g,this.roundStage);
  if(!result)return;
  if(result.completed){this.sync();this.message='Melhoria instalada: '+result.reward+'!';const prior=g;this.rounds[this.mode]=prior}
  else if(result.finished){this.message='Desafio concluído! O abrigo já está completo.'}
  else {this.message='Desafio concluído! '+result.credits+'/'+result.target+' para a próxima melhoria.'}
  UI.hud();this.banner();
  if(!result.completed)UI.toast(this.message);
  this.render()
 },
 render(){
  if(this.mode==='merge')return;
  const area=$('challenge-area'),mode=this.mode;let g=this.current();
  if(!g){this.start(mode);return}
  area.replaceChildren();const heading=document.createElement('div');heading.className='challenge-heading';const h=document.createElement('h2');h.textContent=this.defs[mode].title;heading.append(h);
  const restart=document.createElement('button');restart.type='button';restart.className='challenge-restart';restart.textContent=g.won?'Nova fase':'Recomeçar';restart.onclick=()=>this.start();heading.append(restart);
  const info=document.createElement('p');info.className='challenge-help';info.textContent=this.defs[mode].help;
  const metrics=document.createElement('div');metrics.className='challenge-metrics';metrics.textContent=mode==='sort'?g.moves+' movimentos · '+g.rows.filter(r=>r.length===g.capacity&&r.every(v=>v===r[0])).length+'/'+(g.rows.length-2)+' pilhas':mode==='memory'?g.matched.length/2+'/'+g.cards.length/2+' pares · '+g.moves+' tentativas':'Meta: '+Math.min(g.score,g.goal)+'/'+g.goal+' peças · '+g.moves+' movimentos';
  const b=document.createElement('div');b.className='challenge-grid '+mode;area.append(heading,info,metrics,b);
  const status=document.createElement('p');status.className='challenge-status';status.setAttribute('role','status');status.textContent=this.message||(g.won?'Você venceu!':g.lost?'Movimentos esgotados. Recomece para tentar novamente.':'');area.append(status);
  if(mode==='memory'){
   b.style.setProperty('--cols',g.cards.length<=12?4:5);
   g.cards.forEach((v,i)=>{const tile=document.createElement('button'),open=g.matched.includes(i)||g.first===i||g.second===i;tile.type='button';tile.className='puzzle-tile memory-tile'+(g.matched.includes(i)?' matched':'')+(open?' open':'');tile.disabled=g.won||g.matched.includes(i)||g.second!==null;tile.setAttribute('aria-label',open?this.name(v):'Carta '+(i+1));if(open)tile.append(this.art(v));else tile.textContent='🐾';
    tile.onclick=()=>{if(Story.locked||!Puzzle.memoryPick(g,i))return;if(g.won){this.finish(g);return}this.render();if(g.second!==null){clearTimeout(this.timer);this.timer=setTimeout(()=>{Puzzle.memoryHide(g);if(this.current()===g)this.render()},700)}};b.append(tile)})
  }else if(mode==='sort'){
   b.style.setProperty('--cols',Math.min(g.rows.length,4));g.rows.forEach((row,i)=>{const pile=document.createElement('button');pile.type='button';pile.className='sort-pile'+(g.selected===i?' selected':'')+(row.length===g.capacity&&row.every(v=>v===row[0])?' matched':'');pile.disabled=g.won;pile.setAttribute('aria-label','Pilha '+(i+1)+': '+(row.length?row.map(v=>this.name(v)).join(', ')+'; topo '+this.name(row.at(-1)):'vazia'));
    for(let level=g.capacity-1;level>=0;level--){const slot=document.createElement('span');slot.className='pile-slot';if(row[level]!==undefined)slot.append(this.art(row[level]));pile.append(slot)}
    pile.onclick=()=>{if(Story.locked)return;if(g.selected===null){if(row.length)g.selected=i;this.message='Escolha a pilha de destino.'}else if(g.selected===i){g.selected=null;this.message=''}else{if(Puzzle.sortMove(g,g.selected,i)){g.selected=null;this.message='';if(g.won){this.finish(g);return}}else{g.selected=row.length?i:null;this.message='Só pode mover para uma pilha vazia ou com o mesmo item.'}}this.render()};b.append(pile)})
  }else{
   b.style.setProperty('--cols',g.n);g.board.forEach((v,i)=>{const tile=document.createElement('button');tile.type='button';tile.className='puzzle-tile'+(g.selected===i?' selected':'');tile.disabled=g.won||g.lost;tile.setAttribute('aria-label',this.name(v)+', posição '+(i+1));tile.append(this.art(v));tile.onclick=()=>{if(Story.locked)return;if(g.selected===null||!Puzzle.neighbors(g.selected,i,g.n)){g.selected=g.selected===i?null:i;this.message='Selecione uma peça vizinha.'}else{const a=g.selected;g.selected=null;this.message=Puzzle.matchSwap(g,a,i)?'':'Combine pelo menos três iguais.';if(g.won){this.finish(g);return}if(g.lost)this.message='Movimentos esgotados. Tente novamente.'}this.render()};b.append(tile)})
  }
  const view=document.createElement('button');view.type='button';view.className='challenge-view';view.textContent='Ver o abrigo';view.onclick=()=>$('home-area').scrollIntoView({behavior:'smooth',block:'start'});area.append(view);
 }
};
