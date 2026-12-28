const UI={
 sel:null,material:null,dragCleanup:null,
 art(src,label){const i=new Image();i.alt=label;i.draggable=false;i.src=(window.ART&&ART[src])||src;i.onerror=()=>{const s=document.createElement('span');s.className='ph';s.textContent=label;i.replaceWith(s)};return i},
 item(c,l){return this.art(`assets/items/${c}-${l}.webp`,CHAINS[c][l])},
 toast(t){const e=$('toast');e.textContent=t;e.classList.add('on');clearTimeout(UI.t);UI.t=setTimeout(()=>e.classList.remove('on'),3200)},
 hud(){const l=Energy.left();$('energy').textContent='⚡ '+S.energy+'/'+S.max+(l?' · '+l:'');$('energy').title='Energia: '+S.energy+' de '+S.max+(l?'. Próxima recarga em '+l:'');$('coins').textContent='🪙 '+S.coins;$('coins').setAttribute('aria-label',S.coins+' moedas');$('stars').textContent='⭐ '+S.stars;$('stars').setAttribute('aria-label',S.stars+' estrelas');$('gift').disabled=S.gift===new Date().toDateString();},
 shake(i,message='Junte peças iguais, do mesmo nível.'){const c=$('board').children[i];if(c){c.classList.add('shake');setTimeout(()=>c.classList.remove('shake'),300)}UI.toast(message)},
 board(fx){
  UI.dragCleanup?.();UI.sel=null;const b=$('board');const old=document.activeElement?.dataset?.i;b.replaceChildren();
  const order=S.orders[0];
  S.board.forEach((p,i)=>{
   const c=document.createElement('button');c.type='button';c.className='cell';c.dataset.i=i;
   c.setAttribute('aria-label',p?CHAINS[p.c][p.l]+', nível '+(p.l+1)+', espaço '+(i+1):'Espaço '+(i+1)+' vazio');
   c.setAttribute('aria-pressed','false');c.title=p?CHAINS[p.c][p.l]:'Espaço vazio';
   if(p){
    c.classList.add('occupied');c.append(UI.item(p.c,p.l));const badge=document.createElement('span');badge.className='item-level';badge.textContent=p.l+1;badge.setAttribute('aria-hidden','true');c.append(badge);
    if(order&&p.c===order.c&&p.l===order.l){c.classList.add('needed');const mark=document.createElement('span');mark.className='needed-mark';mark.textContent='✓';mark.setAttribute('aria-hidden','true');c.append(mark)}
    if(i===fx)c.classList.add('pop');c.onpointerdown=e=>UI.drag(e,i);
    c.onclick=e=>{if(e.detail===0)UI.tap(i)};
   }else c.onclick=()=>UI.tap(i);
   b.append(c)
  });
  if(old!==undefined)b.children[+old]?.focus({preventScroll:true});
  UI.selection()
 },
 selection(){
  const p=UI.sel===null?null:S.board[UI.sel];const cells=[...$('board').children];
  cells.forEach((c,i)=>{const is=i===UI.sel;c.classList.toggle('sel',is);c.setAttribute('aria-pressed',String(is));c.classList.toggle('match',!!p&&!is&&Board.matches(p,S.board[i]));c.classList.remove('hinted')});
  $('sell').hidden=!p;
  $('piece-detail').textContent=p?CHAINS[p.c][p.l]+' · Nível '+(p.l+1)+(p.l<CHAINS[p.c].length-1?' → '+CHAINS[p.c][p.l+1]:' · Nível máximo'):'Toque em uma peça para ver detalhes.';
  if(p)$('sell').textContent='Vender +'+Board.value(p);
 },
 clearSelection(){this.sel=null;this.selection()},
 tap(i){
  if(Story.locked)return;
  if(UI.sel===null){if(!S.board[i])return;UI.sel=i}
  else if(UI.sel===i)UI.sel=null;
  else{const a=UI.sel;UI.sel=null;Board.drop(a,i)}
  UI.selection();UI.updateHint()
 },
 drag(e,i){
  if(Story.locked||e.button!==0||!e.isPrimary)return;
  e.preventDefault();UI.dragCleanup?.();
  const p=S.board[i];if(!p)return;
  const startSelection=UI.sel;UI.sel=i;UI.selection();
  const source=e.currentTarget,g=source.cloneNode(true),id=e.pointerId,sx=e.clientX,sy=e.clientY;let moved=false;
  g.className='ghost';g.removeAttribute('id');g.setAttribute('aria-hidden','true');g.style.display='none';g.style.width=source.offsetWidth+'px';g.style.height=source.offsetHeight+'px';document.body.append(g);
  const move=ev=>{if(ev.pointerId!==id)return;if(Math.hypot(ev.clientX-sx,ev.clientY)>7){moved=true;g.style.display='grid';source.classList.add('drag-source')}g.style.left=ev.clientX+'px';g.style.top=ev.clientY+'px'};
  const clean=()=>{removeEventListener('pointermove',move);removeEventListener('pointerup',up);removeEventListener('pointercancel',cancel);removeEventListener('blur',cancel);g.remove();source.classList.remove('drag-source');UI.dragCleanup=null};
  const cancel=ev=>{if(ev.pointerId!==undefined&&ev.pointerId!==id)return;clean();UI.clearSelection();UI.updateHint()};
  const up=ev=>{
   if(ev.pointerId!==id)return;const target=document.elementFromPoint(ev.clientX,ev.clientY)?.closest('#board .cell');clean();
   if(moved){UI.clearSelection();if(target&&+target.dataset.i!==i)Board.drop(i,+target.dataset.i);UI.updateHint();return}
   // Preserve the selection from the previous tap, then use the same logic as keyboard.
   UI.sel=startSelection!=null&&S.board[startSelection]?startSelection:null;UI.tap(i);source.focus({preventScroll:true})
  };
  addEventListener('pointermove',move);addEventListener('pointerup',up);addEventListener('pointercancel',cancel);addEventListener('blur',cancel);UI.dragCleanup=clean;
 },
 sellSelected(){const i=UI.sel,p=S.board[i];if(!p)return;
  UI.open('<h2>Vender esta peça?</h2><p>'+CHAINS[p.c][p.l]+' · '+Board.value(p)+' moeda(s)</p><p>O espaço ficará livre. Se precisar do item novamente, poderá criá-lo na caixa de materiais.</p><button id="confirm-sell">Vender peça</button>');
  $('confirm-sell').onclick=()=>{UI.close();if(S.board[i]===p)Board.sell(i)}
 },
 generator(){
  const c=Board.family(),label=CHAINS[c][0];
  $('generator-art').replaceChildren(UI.item(c,0));$('box-label').textContent='Gerar '+label.toLowerCase();
  $('box-cost').textContent=Board.free()<0?'Tabuleiro cheio':S.energy<=0?'Sem energia · recarregar':'⚡ 1 energia';
  $('box').setAttribute('aria-label','Gerar '+label+' por 1 energia');
  $('box').classList.toggle('unavailable',Board.free()<0||S.energy<=0);
 },
 nextAction(){
  const o=S.orders[0];
  if(o&&Board.count(o.c,o.l)>=o.q)return {type:'deliver',text:'Item pronto! Toque em Entregar para restaurar a casa.'};
  if(UI.sel!==null&&S.board[UI.sel]){
   if(Board.pair()&&S.board.some((p,i)=>i!==UI.sel&&Board.matches(S.board[UI.sel],p)))return {type:'selected',text:'Toque em uma peça destacada ou arraste até ela.'};
  }
  const pair=Board.pair(o?.c);
  if(pair&&(!o||S.board[pair[0]].c===o.c&&S.board[pair[0]].l<o.l||Board.free()<0))return {type:'pair',pair,text:'Junte duas peças iguais: arraste ou toque uma e depois a outra.'};
  if(Board.free()<0)return {type:'full',text:'Tabuleiro cheio. Selecione uma peça e venda para liberar espaço.'};
  if(S.energy<=0)return {type:'energy',text:'Sua energia está recarregando. Toque em ⚡ para ver as opções.'};
  if(o&&Board.family()!==o.c)return {type:'material',text:'Troque para '+CHAINS[o.c][0].toLowerCase()+' para cumprir esta missão.'};
  return {type:'spawn',text:o?'Gere '+CHAINS[o.c][0].toLowerCase()+(o.l?' e combine até criar '+o.t.toLowerCase()+'.':'.'):'Gere materiais e continue combinando.'};
 },
 updateHint(){const action=this.nextAction();$('board-hint').textContent=action.text;const ready=action.type==='deliver';$('box').classList.toggle('suggested',action.type==='spawn'&&!S.board.some(Boolean));$('orders-panel').classList.toggle('ready',ready)},
 hint(){
  UI.clearSelection();const a=this.nextAction();document.querySelectorAll('.hinted').forEach(x=>x.classList.remove('hinted'));
  if(a.type==='pair')a.pair.forEach(i=>$('board').children[i].classList.add('hinted'));
  if(a.type==='deliver')document.querySelector('.order button')?.classList.add('hinted');
  if(a.type==='spawn')$('box').classList.add('hinted');
  if(a.type==='material')$('choose-material').classList.add('hinted');
  if(a.type==='energy')$('energy').classList.add('hinted');
  UI.toast(a.text);UI.updateHint();
 },
 orders(){
  const container=$('orders');container.replaceChildren();
  $('mission-progress').textContent=Story.done()?'30/30 concluídas':`Cap. ${S.ch+1} · ${S.chapterProgress+1}/3`;
  if(!S.orders.length){container.textContent='Todas as missões da temporada foram concluídas. Continue combinando livremente!';return}
  S.orders.forEach((r,i)=>{
   const n=Math.min(Board.count(r.c,r.l),r.q),ready=n>=r.q,d=document.createElement('article');d.className='order'+(ready?' order-ready':'');
   const a=document.createElement('div');a.className='art';a.append(UI.item(r.c,r.l));
   const t=document.createElement('div');t.className='order-meta';
   const mission=document.createElement('strong');mission.textContent=r.mission||'Missão do capítulo';
   const item=document.createElement('span');item.textContent=r.t+' · '+n+'/'+r.q;
   const reward=document.createElement('small');reward.textContent='+'+r.coins+' moedas · +'+r.stars+' estrela';
   t.append(mission,item,reward);
   const b=document.createElement('button');b.textContent=ready?'✓ Entregar':'Falta o item';b.disabled=!ready;b.onclick=()=>Orders.deliver(i);
   d.append(a,t,b);container.append(d)
  })
 },
 reform(){
  const n=Math.min(S.delivered,30),pct=Story.pct(),chapter=Story.cur();
  $('home-chapter').textContent=Story.done()?'Casa dos Recomeços':chapter.title;
  $('home-progress').textContent=pct+'%';
  const stage=Reforms.stage();
  $('reform').innerHTML=`<div class="reform-summary"><div><strong>${Story.done()?'Temporada concluída':'Progresso da aventura'}</strong><p>${n} de 30 missões · ${Math.min(S.ch,10)} de 10 capítulos</p></div><button id="view-chapters">Ver capítulos</button></div><div class="bar" role="progressbar" aria-label="Progresso da aventura" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div><p class="room-state">${['Sala ainda precisa de cuidado','Entrada reforçada','Sala mais aconchegante','Sala restaurada'][stage]}</p>`;
  $('view-chapters').onclick=()=>UI.panel('cap')
 },
 open(h){
  if(Story.locked)return;
  if($('modal').hidden)UI.returnFocus=document.activeElement;
  $('mbody').innerHTML=h;const title=$('mbody').querySelector('h2');if(title)title.id='modal-title';
  $('modal').hidden=false;$('mclose').focus();
 },
 close(){if($('modal').hidden)return;$('modal').hidden=true;UI.returnFocus?.focus({preventScroll:true})},
 panel(p){
  if(Story.locked)return;
  if(p==='his'){Story.library();return}
  if(p==='play'||p==='abr'){UI.close();$(p==='play'?'play-area':'home-area').scrollIntoView({behavior:'smooth',block:'start'});return}
  const refill=Math.min(5,S.max-S.energy),price=refill*10;
  const chapters=Story.chapters.map((c,i)=>`<article class="chapter-row ${i===S.ch?'current':''}"><div><strong>${i+1}. ${c.title}</strong><p>${i<=S.ch?c.summary:'Bloqueado'}</p></div><span>${i<S.ch?'✓':i===S.ch?'Atual':'🔒'}</span></article>`).join('');
  const P={
   cap:`<h2>Capítulos da aventura</h2><p>${S.delivered}/30 missões concluídas</p><div class="chapter-list">${chapters}</div>`,
   eve:'<h2>Eventos</h2><p>Nenhum evento ativo agora.</p>',
   loj:`<h2>Energia</h2><p>⚡ ${S.energy}/${S.max} · 🪙 ${S.coins} moedas</p><p>Recupera 1 energia a cada 1 minuto e 30 segundos.</p><button id="buyE" ${S.coins<price||refill<=0?'disabled':''}>${refill>0?'+'+refill+' energia por '+price+' moedas':'Energia cheia'}</button><p>Presente diário: 3 energia e 20 moedas.</p><button id="daily" ${S.gift===new Date().toDateString()?'disabled':''}>Coletar presente</button>`,
   materials:'<h2>Escolher material</h2><p>O jogo sugere o tipo necessário à missão atual.</p><div class="material-list">'+Object.keys(CHAINS).map(c=>`<button class="material-choice" data-family="${c}"><img src="assets/items/${c}-0.webp" alt=""><span>${CHAINS[c][0]}${c===S.orders[0]?.c?' <small>Recomendado</small>':''}</span></button>`).join('')+'</div>',
   cfg:'<h2>Ajustes</h2><button id="rst">Reiniciar progresso</button><h3>Transparência</h3><p>Instituição beneficiada: a definir.<br>Receita publicitária: sem anúncios ativos, nada registrado.</p>'
  };
  if(!P[p])return;
  UI.open(P[p]);
  const b=$('buyE');if(b)b.onclick=()=>{Energy.tick();const amount=Math.min(refill,S.max-S.energy);if(amount>0&&S.coins>=amount*10){S.coins-=amount*10;Energy.add(amount);Board.done();UI.panel('loj')}};
  const daily=$('daily');if(daily)daily.onclick=()=>{UI.gift();UI.panel('loj')};
  const r=$('rst');if(r)r.onclick=()=>{if(confirm('Apagar todo o progresso?')){Save.reset();location.reload()}};
  document.querySelectorAll('[data-family]').forEach(b=>b.onclick=()=>{UI.material=b.dataset.family;UI.generator();UI.updateHint();UI.close()})
 },
 gift(){if(Story.locked)return;const d=new Date().toDateString();if(S.gift===d){UI.toast('Presente de hoje já coletado.');return}S.gift=d;S.coins+=20;Energy.add(3);Board.done();UI.toast('Presente: +20 moedas e +3 de energia!')}
};
