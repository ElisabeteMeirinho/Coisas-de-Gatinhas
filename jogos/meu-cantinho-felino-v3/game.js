'use strict';
const F=window.Felino, TEST_MODE=new URLSearchParams(location.search).get('teste'), TEST=['1','imersivo'].includes(TEST_MODE), KEY=TEST_MODE==='imersivo'?'mcf_story_v3_immersive_test':TEST?'mcf_story_v3_test':'mcf_story_v3', $=s=>document.querySelector(s);
const preloadCache=new Set();function preloadRoomArt(){if(typeof Image==='undefined')return;for(const f of ['salas-piso.webp','salas.webp',...F.PAINTS.filter(p=>p.id!=='original').map(p=>'salas-'+p.id+'.webp')]){if(!preloadCache.has(f)){preloadCache.add(f);const img=new Image();img.src='../meu-cantinho-felino-v2/assets/'+f}}}
let S;
try{S=A.init(F.normalise(JSON.parse(localStorage.getItem(KEY))))}catch{S=A.init(F.newState())}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{notify('Não foi possível salvar neste navegador.')}};
let page='story',room=0,storeItem='bed',editItem=null,activeMode='merge',selection=null,hintKey=null,catPose=0,toastTimer,catTimer,searchZoom=1,pathDrag=null,fitDrag=null,matchDrag=null,mergeDrag=null,suppressClickUntil=0,matchBusy=false,matchEpoch=0,editTab='repair',propDrag=null,paintPreview=null,cleanDrag=null;
const gameInfo={
 merge:{name:'Merge Felino',icon:0,desc:'Junte duas imagens iguais para criar um novo item para as gatinhas.'},
 encaixe:{name:'Cantinho das Patinhas',icon:'pose',desc:'Acomode todas as gatinhas dorminhocas. Arraste ou toque, e gire para encontrar o encaixe.'},
 busca:{name:'Cadê a Gatinha?',icon:'hidden',desc:'Encontre as gatinhas entre os objetos do abrigo. Algumas se escondem muito bem!'},
 trinca:{name:'Trinca Felina',icon:3,desc:'Arraste ou toque em duas peças vizinhas para formar uma linha de três iguais. Complete os pedidos antes de acabar as jogadas.'},
 caminho:{name:'Caminho das Patinhas',icon:6,desc:'Leve cada gatinha até a caminha da sua cor. Desvie dos obstáculos sem cruzar os caminhos.'}
};
const art=(n,extra='')=>`<span class="art ${extra}" aria-hidden="true" style="--ax:${(n%3)*50}%;--ay:${Math.floor(n/3)*50}%"></span>`;
const cat=(n=0,extra='')=>`<span class="cat-art ${extra}" style="--cx:${n%2*100}%;--cy:${Math.floor(n/2)*100}%" aria-hidden="true"></span>`;
const coin=()=>'<span class="coin sm" aria-hidden="true">✦</span>';
const btn=(label,action,cls='',attrs='')=>`<button class="btn ${cls}" data-action="${action}" ${attrs}>${label}</button>`;
const money=n=>`${coin()} ${n}`;
const progress=(p)=>`<div class="progress"><i style="width:${Math.max(0,Math.min(100,p))}%"></i></div>`;
const roomNames=['Sala de recomeços','Sala de brincadeiras'];
function notify(msg){const el=$('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2300)}
function modal(title,body,actions){$('#modal').innerHTML=`<div class="panel" role="dialog" aria-modal="true" aria-label="${title}"><h2>${title}</h2><p>${body}</p><div class="actions">${actions}${btn('Fechar','close-modal','alt')}</div></div>`;$('#modal').hidden=false}
function closeModal(){$('#modal').hidden=true}
function go(to){
 cancelCareInteraction();
 resetMergeDrag();
 if(['home','edit','store'].includes(to)&&S.story.stage<4){notify('Primeiro vamos acolher a Suspiro na história.');to='story'}
 if(to==='map'&&S.story.stage<5){notify('O mapa será aberto após a reforma do primeiro abrigo.');to='story'}
 if(to==='story'&&S.story.stage===4)room=0;if(to==='story'&&S.story.stage===12)room=1;
 if(to==='edit'&&editTab==='furniture'&&!S.renovation[room].restored){editTab='repair';notify('Recupere o cômodo antes de instalar a decoração.')}
 if(to!=='edit')paintPreview=null;matchEpoch++;matchBusy=false;matchDrag=null;page=to;selection=null;hintKey=null;searchZoom=1;render();window.scrollTo({top:0,behavior:'instant'})
}
function render(){
 $('#coins').textContent=S.coins.toLocaleString('pt-BR');
 const active= page==='game'?'games':page==='edit'?'home':['map','chapters'].includes(page)?'story':page==='album'?'cats':page;
 $('#nav').innerHTML=[['story','História'],['home','Abrigo'],['cats','Gatinhas'],['games','Jogar'],['store','Lojinha']].map(([p,t])=>'<button data-action="go" data-page="'+p+'" class="'+(active===p?'active':'')+'" '+(active===p?'aria-current="page"':'')+'>'+(p==='story'?'<span class="book-icon" aria-hidden="true"></span>':'<img class="dock-icon" src="../meu-cantinho-felino-v2/assets/icon-'+p+'.webp" alt="" draggable="false">')+t+'</button>').join('');
 const view=$('#view');switch(page){case'story':view.innerHTML=storyUI();break;case'chapters':view.innerHTML=chaptersUI();break;case'map':view.innerHTML=mapUI();break;case'album':view.innerHTML=albumUI();break;case'home':view.innerHTML=homeUI();break;case'edit':view.innerHTML=edit();break;case'store':view.innerHTML=store();break;case'cats':view.innerHTML=catsUI();break;case'games':view.innerHTML=games();break;case'game':view.innerHTML=game();break}
 if(TEST)view.insertAdjacentHTML('afterbegin','<div class="test-banner">Modo de teste · progresso separado <a href="index.html">Voltar à aventura</a></div>');
}
function sceneProps(){return S.owned.map(id=>{const p=F.getPlacement(S,id),item=F.byId(id);if(p?.room!==room)return '';return `<button class="prop ${page==='edit'&&editTab==='furniture'&&editItem===id?'prop-selected':''}" data-action="use-prop" data-id="${id}" aria-label="${page==='edit'?'Mover':'Interagir com'} ${item.name}" style="left:${p.x}%;top:${p.y}%;width:${item.size*p.scale}%;--mirror:${p.flip?-1:1}">${art(item.art)}</button>`}).join('')}
function sceneCats(){return sceneCatsV3()}
function scene(editing=false,overlays=''){const r=S.renovation[room],furniture=editing&&editTab==='furniture',item=furniture&&F.byId(editItem),preview=editing&&editTab==='repair'&&r.restored?paintPreview:null,paint=preview||r.paint;
 const background=r.restored?(paint==='original'?'salas.webp':'salas-'+paint+'.webp'):r.floor?'salas-piso.webp':'salas-abandonadas.webp';
 const dirt=r.floor?'':F.DEBRIS.map((d,i)=>r.cleaned.includes(i)?'':`<button class="debris ${r.kit?'ready':''}" data-action="clean-debris" data-index="${i}" title="Retirar ${d.name}" aria-label="Retirar ${d.name}" style="left:${d.x}%;top:${d.y}%;width:${d.size}%"><img src="../meu-cantinho-felino-v2/assets/sujeira-${i}.webp" alt="" draggable="false"><span>${r.kit?'Retirar':'Kit necessário'}</span></button>`).join('');
 const stains=r.floor?'':F.STAINS.map((d,i)=>{const passes=r.scrubbed[i],ready=r.kit&&r.cleaned.length===F.DEBRIS.length;if(passes>=F.SCRUB_PASSES)return '';return `<button class="stain ${ready?'ready':''}" data-action="scrub-area" data-index="${i}" aria-label="Esfregar ${d.name}, ${passes} de ${F.SCRUB_PASSES}" style="left:${d.x}%;top:${d.y}%;width:${d.size}%;--dirt-strength:${1-passes*.28};--sweep-progress:${passes/F.SCRUB_PASSES*100}%"><span class="stain-dust"></span>${ready?`<span class="stain-label">Esfregar ${passes}/${F.SCRUB_PASSES}<i></i></span>`:''}</button>`}).join('');
 return `<div class="scene-shell"><div class="scene room-${room} ${r.restored?'restored':r.floor?'floor-restored':'abandoned'} ${furniture?'furniture-edit':''} ${item?'placing':''}" style="background-image:url('../meu-cantinho-felino-v2/assets/${background}')" data-action="place-free" data-kind="${item?.kind||''}" aria-label="${roomNames[room]}">${stains}${sceneProps()}${sceneCats()}${dirt}<div class="scene-top"><span class="room-chip">${roomNames[room]}</span><div class="scene-actions"><button class="iconbtn" data-action="room-prev" aria-label="Sala anterior" ${room===0?'disabled':''}>‹</button><button class="iconbtn" data-action="room-next" aria-label="Próxima sala">${room===0&&S.unlocked===1?'＋':'›'}</button></div></div>${item?`<div class="placement-guide">${item.kind==='wall'?'Parede':'Piso'} · ${item.name}</div>`:''}${preview?`<span class="paint-preview-label">Prévia · ${F.PAINTS.find(p=>p.id===preview).name}</span>`:''}${overlays}</div></div>`}
function goalFunding(goal){const missing=Math.max(0,goal.cost-S.coins);return goal.cost? `<div class="funding-meter"><div><span>${money(Math.min(S.coins,goal.cost))} / ${goal.cost} moedas</span><b>${missing?'Faltam '+missing:'Pronto!'}</b></div>${progress(Math.min(100,S.coins/goal.cost*100))}</div>`:''}
function renovationGoal(){const goal=F.nextUpgrade(S,room);if(!goal)return '';const missing=Math.max(0,goal.cost-S.coins);return `<div class="goal-card"><div class="goal-art"><img src="../meu-cantinho-felino-v2/assets/icon-home.webp" alt=""></div><div class="goal-content"><small>Próxima melhoria · ${roomNames[room]}</small><b>${goal.name}</b>${goalFunding(goal)}${!goal.cost?`<p>${goal.desc}</p>`:''}</div>${missing&&page==='games'?'':btn(missing?'Ganhar moedas':'Ir ao abrigo',missing?'games':'edit','small '+(missing?'gold':''),missing?'':'data-tab="repair"')}</div>`}
function repairPanel(){const r=S.renovation[room],goal=F.nextUpgrade(S,room),pct=F.roomProgress(S,room),cleared=r.cleaned.length===F.DEBRIS.length,passes=r.scrubbed.reduce((a,b)=>a+b,0),maxPasses=F.STAINS.length*F.SCRUB_PASSES,clean=F.cleaningDone(r),chosen=F.PAINTS.find(p=>p.id===(paintPreview||r.paint))||F.PAINTS[0],price=F.paintCost(S,room,chosen.id);
 const step=(n,title,desc,done,active,extra='')=>`<div class="reno-stage ${done?'stage-complete':active?'stage-active':'stage-locked'}"><div class="reno-step"><span class="step-icon">${done?'✓':n}</span><div><b>${title}</b><small>${desc}</small></div></div>${extra}</div>`;
 const pay=(stage,label)=>{const cost=F.upgradeCost(stage,room);return `<div class="upgrade-pay">${goalFunding({cost})}${btn(label+' · '+money(cost),'buy-upgrade','',`data-stage="${stage}" ${S.coins<cost?'disabled':''}`)}${S.coins<cost?btn('Jogar para ganhar moedas','games','alt small'):''}</div>`};
 return `<div class="reno-card renovation-journey"><div class="reno-head"><div><h2>${pct===100?'Seu cantinho renovado':'Transforme este lar'}</h2><p>${pct===100?'Personalize a cor e continue cuidando das gatinhas.':'Jogue, conquiste moedas e complete cada etapa.'}</p></div><span class="reno-percent">${pct}%</span></div>${progress(pct)}
 ${step(1,'Kit de limpeza',r.kit?'Materiais disponíveis':'Compre vassoura, pano e produtos',r.kit,goal?.stage==='kit',!r.kit?pay('kit','Comprar kit'):'')}
 ${step(2,'Retirar a bagunça',r.cleaned.length+'/4 objetos retirados',cleared,goal?.stage==='clear',r.kit&&!cleared?`<div class="debris-list">${F.DEBRIS.map((d,i)=>`<button class="${r.cleaned.includes(i)?'cleaned':''}" data-action="clean-debris" data-index="${i}" ${r.cleaned.includes(i)?'disabled':''}><img src="../meu-cantinho-felino-v2/assets/sujeira-${i}.webp" alt=""><small>${r.cleaned.includes(i)?'✓ Retirado':d.name}</small></button>`).join('')}</div>`:'' )}
 ${step(3,'Esfregar as manchas',passes+'/'+maxPasses+' passadas concluídas',clean,goal?.stage==='scrub',goal?.stage==='scrub'?`<p class="scrub-hint">No cenário, arraste o dedo ou mouse sobre cada mancha. Também pode tocar três vezes.</p><div class="stain-controls">${F.STAINS.map((d,i)=>`<button class="scrub-control" data-action="scrub-area" data-index="${i}" ${r.scrubbed[i]>=F.SCRUB_PASSES?'disabled':''}><span>${r.scrubbed[i]>=F.SCRUB_PASSES?'✓':d.name}</span><b>${r.scrubbed[i]}/3</b></button>`).join('')}</div>`:'' )}
 ${step(4,'Recuperar o piso',r.floor?'Madeira restaurada':clean?'Limpeza terminada. Vamos recuperar a madeira!':'Disponível após esfregar as manchas',r.floor,goal?.stage==='floor',goal?.stage==='floor'?pay('floor','Recuperar piso'):'')}
 ${step(5,'Consertar as paredes',r.restored?'Rachaduras e teias removidas':r.floor?'Pronto para recuperar o cômodo':'Disponível após recuperar o piso',r.restored,goal?.stage==='walls',goal?.stage==='walls'?pay('walls','Consertar paredes'):'')}
 ${step(6,'Pintar as paredes',r.painted?'Troque entre cores compradas sem pagar novamente':r.restored?'Escolha a tinta para finalizar':'Disponível após consertar as paredes',r.painted,goal?.stage==='paint',r.restored?`<div class="paint-palette">${F.PAINTS.map(p=>{const owned=r.paints.includes(p.id),cost=F.paintCost(S,room,p.id);return `<button class="paint-option ${chosen.id===p.id?'active':''}" data-action="preview-paint" data-paint="${p.id}" aria-pressed="${chosen.id===p.id}"><span style="--paint:${p.color||(room===0?'#d8b28b':'#879779')}"></span><small>${p.name}</small><b>${owned?'✓ Liberada':money(cost)}</b></button>`}).join('')}</div><div class="paint-confirm">${r.painted&&r.paint===chosen.id?`<span>✓ ${chosen.name} aplicada</span>`: `${price?goalFunding({cost:price}):''}${btn(price?'Comprar tinta · '+money(price):'Aplicar '+chosen.name,'paint-room','',`data-paint="${chosen.id}" ${S.coins<price?'disabled':''}`)}${S.coins<price?btn('Ganhar moedas','games','alt small'):''}`}</div>`:'' )}
 </div>`}
function comfortPanel(){const goals=['bowls','bed','tower'],done=goals.filter(id=>F.getPlacement(S,id)?.room===room).length;return `<div class="reno-card comfort"><h2>Cuidados das gatinhas</h2><p>${done}/3 essenciais neste cômodo</p>${progress(done/3*100)}${goals.map(id=>{const item=F.byId(id),placed=F.getPlacement(S,id)?.room===room,owned=S.owned.includes(id);return `<button class="comfort-goal" data-action="${placed?'pet':owned?'select-furniture':'goal'}" data-id="${id}">${art(item.art)}<span><b>${item.name}</b><small>${placed?'✓ Instalado':owned?'Posicionar no abrigo':'Comprar na lojinha'}</small></span><span>${placed?'✓':'›'}</span></button>`}).join('')}</div>`}
function home(){const r=S.renovation[room],goal=F.nextUpgrade(S,room),pct=F.roomProgress(S,room);return `<section class="home"><div class="home-info"><div><h2>${S.furia?'Um lar para as duas':'Um novo começo'}</h2><p>${S.furia?'Suspiro e Fúria estão juntas.':'Suspiro precisa de um cantinho seguro.'} · ${F.placedCount(S)} itens instalados</p></div><button class="affinity iconbtn" data-action="pet" aria-label="Dar carinho" style="padding:0 9px">♡ ${S.affection}%</button></div><div class="shelter-layout">${scene()}<aside class="shelter-side"><div class="reno-card"><span class="room-status">${pct===100?'Cômodo renovado':pct===0?'Cômodo abandonado':pct+'% restaurado'}</span><h2>${goal?goal.name:'Decore o lar das gatinhas'}</h2><p>${goal?goal.desc:'Escolha as cores, mova os móveis e deixe o cantinho especial.'}</p>${progress(pct)}${goal?goalFunding(goal):''}<div class="shelter-actions">${btn(goal?'Continuar reforma':'Personalizar cores','edit','','data-tab="repair"')}${goal?.cost>S.coins?btn('Jogar e ganhar moedas','games','gold'):''}${btn('Decorar e mover móveis','edit','alt','data-tab="furniture"')}${!goal||goal.cost<=S.coins?btn('Jogar e ganhar moedas','games','gold'):''}</div></div>${comfortPanel()}</aside></div></section>`}
function furniturePanel(){const item=F.byId(editItem),pos=item&&F.getPlacement(S,item.id),here=pos?.room===room;const content=S.owned.map(id=>{const t=F.byId(id),loc=F.getPlacement(S,id);return `<button data-action="choose-item" data-id="${id}" class="${editItem===id?'active':''} ${loc?'placed':''}">${art(t.art)}<b>${t.name}</b><small>${loc?loc.room===room?'Neste cômodo':'Em outra sala':'Disponível'}</small></button>`}).join('');return `<div class="reno-card furniture-card"><h2>Seus móveis e brinquedos</h2><p>${item?here?'Arraste o objeto ou toque em outro ponto do cenário.':'Toque no '+(item.kind==='wall'?'local da parede':'local do piso')+' onde deseja colocar '+item.name.toLowerCase()+'.':'Escolha um objeto abaixo para posicionar ou mover.'}</p>${item?`<div class="selected-item">${art(item.art)}<div><b>${item.name}</b><small>${here?'Tamanho '+Math.round(pos.scale*100)+'%':'Selecione um local no abrigo'}</small></div></div>`:''}${here?`<div class="furniture-tools">${btn('− Menor','resize-item','alt small','data-delta="-.1" '+(pos.scale<=.65?'disabled':''))}${btn('+ Maior','resize-item','alt small','data-delta=".1" '+(pos.scale>=1.2?'disabled':''))}${btn('↔ Espelhar','flip-item','alt small')}${btn('Guardar','remove-item','alt small')}</div>`:''}<div class="inventory">${content||'<p class="empty">Compre móveis e brinquedos na lojinha para começar.</p>'}</div>${btn('Abrir lojinha','store','alt')}</div>`}
function edit(){if(S.renovation[room].restored)preloadRoomArt();return `<section class="home edit-home"><div class="page-title edit-title"><button class="back" data-action="home" aria-label="Voltar">‹</button><h2>Personalizar abrigo</h2>${btn('Concluir','home','small')}</div><div class="edit-tabs"><button class="${editTab==='repair'?'active':''}" data-action="edit-tab" data-tab="repair">Reforma e cores</button><button class="${editTab==='furniture'?'active':''}" data-action="edit-tab" data-tab="furniture">Móveis e objetos</button></div><div class="shelter-layout">${scene(true)}<aside class="shelter-side">${editTab==='repair'?repairPanel():furniturePanel()}</aside></div></section>`}
function store(){const item=F.byId(storeItem),owned=S.owned.includes(item.id);return `<section class="screen"><div class="page-title"><button class="back" data-action="home">‹</button><h1>Lojinha do abrigo</h1><span style="width:35px"></span></div><div class="store-hero">${cat(0)}<div><h2>Presentes para as patinhas</h2><p>Use as moedas que conquistar nos jogos. Tudo que comprar pode ser colocado no abrigo.</p></div></div><div class="store-grid">${F.CATALOG.map(t=>`<button class="product ${storeItem===t.id?'picked':''}" data-action="pick-product" data-id="${t.id}" aria-label="${t.name}, ${S.owned.includes(t.id)?'comprado':t.price+' moedas'}">${art(t.art)}<b>${t.name}</b><span class="${S.owned.includes(t.id)?'owned':'price'}">${S.owned.includes(t.id)?'✓ Comprado':money(t.price)}</span></button>`).join('')}</div><div class="store-detail"><div><b>${item.name}</b><p>${item.desc}</p></div>${owned?btn('Posicionar','position-item'):btn('Comprar · '+item.price,'buy',S.coins>=item.price?'':'alt',S.coins<item.price?'disabled':'')}</div>${!owned&&S.coins<item.price?`<p class="round-note">Faltam ${item.price-S.coins} moedas. ${btn('Jogar','games','small alt')}</p>`:''}</section>`}
function cats(){return `<section class="screen"><div class="page-title"><h1 style="text-align:left">Nossas gatinhas</h1></div><article class="story-card">${cat(0)}<div><h2>Suspiro</h2><p>Curiosa, delicada e cheia de imaginação. Encontrou aqui um lugar seguro para recomeçar.</p><small>💗 Vínculo: ${S.affection}%</small>${progress(S.affection)}${btn('Dar carinho','pet','small')}</div></article><article class="story-card ${S.furia?'':'locked'}">${cat(2)}<div><h2>Fúria ${S.furia?'':'🔒'}</h2><p>${S.furia?'Calma e companheira, adora observar tudo do alto.':'Instale dois itens no abrigo para preparar a chegada de Fúria.'}</p>${S.furia?btn('Visitar abrigo','home','small alt'):''}</div></article><h2 style="margin:18px 0 8px">Poses das dorminhocas</h2><div class="poses-collection">${F.POSES.map((p,i)=>`<div class="pose-collection">${poseImg(i)}<b>${p.name}</b></div>`).join('')}</div><div class="actions">${btn('Encaixar gatinhas','start-game','alt','data-mode="encaixe"')}</div></section>`}
function games(){return `<section class="screen"><div class="page-title"><h1 style="text-align:left">Hora de brincar!</h1></div><div class="games-hero">${cat(1)}<div><h2>Escolha seu desafio</h2><p>Cada vitória conquista moedas para restaurar o abrigo e presentear as gatinhas.</p></div></div>${storyQuestCard()}${S.story.stage>=4?renovationGoal():''}<div class="game-list">${F.MODES.map(mode=>{const g=gameInfo[mode];return `<button class="game-card" data-action="start-game" data-mode="${mode}"><img class="game-icon" src="../meu-cantinho-felino-v2/assets/icon-${mode}.webp" alt="" draggable="false"><div><strong>${g.name}</strong><small>Fase ${S.levels[mode]}</small><small>${money(F.reward(mode,S.levels[mode]))}</small></div></button>`}).join('')}</div><p class="round-note">${Object.values(S.wins).reduce((a,b)=>a+b,0)} desafios concluídos · resultados salvos neste navegador.</p></section>`}
function ensureRound(mode){let r=S.rounds[mode];if(!r){r=F.createRound(mode,S.levels[mode]);S.rounds[mode]=r;save()}return r}
function startGame(mode){if(!F.MODES.includes(mode))return;activeMode=mode;ensureRound(mode);go('game')}
function finishIf(r){if(F.isComplete(activeMode,r)){const a=F.win(S,activeMode,r);if(a){A.markWin(S,activeMode);notify('+'+a+' moedas!')}}save();render()}
function game(){const r=ensureRound(activeMode),g=gameInfo[activeMode];return `<section class="screen game ${activeMode==='merge'?'merge-screen':''}"><div class="game-head"><button class="back" data-action="games" aria-label="Voltar aos desafios">‹</button><h1>${g.name}</h1><div class="reward-pill">${money(F.reward(activeMode,r.level))}</div></div>${r.done?winner(r):`<p class="sub center">${g.desc}</p>${({merge:mergeGame,encaixe:fitGame,busca:searchGame,trinca:matchGame,caminho:pathGame})[activeMode](r)}`}</section>`}
function winner(r){return `<div class="win-panel">${activeMode==='encaixe'?poseImg(6,'win-pose'):cat(1)}<h2>Patinhas felizes!</h2><p>Você concluiu a fase ${r.level} de ${gameInfo[activeMode].name}.</p><div class="amount">${coin()} +${r.earned}</div><p>As moedas já estão na sua carteira.</p>${storyQuestCard()}${S.story.stage>=4?renovationGoal():''}${btn('Próxima fase','next-level')}${storyGo('Voltar à história','story','alt')}${S.story.stage>=4?btn('Voltar para reformar','edit','alt small','data-tab="repair"'):''}${btn('Voltar aos jogos','games','alt small')}</div>`}
function mergePicture(item){
 if(!item)return '';
 return item.image?`<img class="merge-picture" src="${item.image}" alt="" draggable="false">`:art(item.art,'merge-picture');
}
function mergeGame(r){
 const target=F.mergeTarget(r),ready=F.mergeReady(r)>=0,chosen=selection===null?null:r.grid[selection];
 return `<div class="merge-target">${mergePicture(target)}<div><b>Pedido da Suspiro</b><small>Entregue: <strong>${target.name}</strong></small></div>${btn('Entregar','merge-deliver','small',ready?'':'disabled')}</div>
 <div class="metric merge-metric"><span>Fase ${r.level}</span><span>${r.grid.filter(x=>x===null).length} espaços livres</span></div>
 <div class="board merge-board" style="grid-template-columns:repeat(5,1fr)">${r.grid.map((x,i)=>{const item=F.mergeItem(x),selected=selection===i,matching=!selected&&F.mergeSame(chosen,x);
 return `<button class="tile ${!item?'empty':''} ${selected?'selected':''} ${matching?'merge-match':''}" data-action="merge-tile" data-cell="${i}" data-item="${item?.id||''}" aria-label="${item?item.name:'Espaço vazio'}, casa ${i+1}" ${item?`title="${item.name}"`:''}>${mergePicture(item)}</button>`
 }).join('')}</div>
 <div class="actions merge-actions">${btn('＋ Gerar material','merge-spawn')}${btn('Descartar','merge-discard','alt small',selection===null?'disabled':'')}${btn('Recomeçar','reset-game','alt small')}</div>
 <p class="round-note merge-note">Arraste uma imagem até outra igual, ou toque nas duas. Ao juntar, surge um novo objeto.</p>`;
}
const poseImg=(n,extra='')=>`<img class="pose-art ${extra}" src="../meu-cantinho-felino-v2/assets/pose-${n}.webp" alt="" draggable="false">`;
const fitThemes=['Cestinha de sonecas','Caixa de papelão','Tapete felino','Caminha coletiva'];
// Trace the perimeter of the canonical polyomino; the entire cat is drawn once.
function shapePolygon(shape){
 const {w,h}=F.bounds(shape),edges=new Map(),has=(x,y)=>shape.some(c=>c[0]===x&&c[1]===y),add=(a,b)=>edges.set(a.join(','),b);
 for(const [x,y] of shape){if(!has(x,y-1))add([x,y],[x+1,y]);if(!has(x+1,y))add([x+1,y],[x+1,y+1]);if(!has(x,y+1))add([x+1,y+1],[x,y+1]);if(!has(x-1,y))add([x,y+1],[x,y])}
 const start=edges.keys().next().value;let curr=start,pts=[];
 do{const [x,y]=curr.split(',').map(Number);pts.push((100*x/w)+'% '+(100*y/h)+'%');const nxt=edges.get(curr);if(!nxt)break;curr=nxt.join(',')}while(curr!==start&&pts.length<100);
 return 'polygon('+pts.join(',')+')';
}
function fitFigure(p,rotation,extra=''){
 const {w,h}=F.bounds(p.shape),rot=F.bounds(F.rotate(p.shape,rotation)),pose=F.POSES[p.pose];
 return `<span class="fit-figure ${extra}" style="--fw:${w};--fh:${h};--rw:${rot.w};--rh:${rot.h};--piece:${pose.color}"><span class="fit-base" style="width:${100*w/rot.w}%;height:${100*h/rot.h}%;transform:translate(-50%,-50%) rotate(${rotation*90}deg)"><span class="fit-mask" style="clip-path:${shapePolygon(p.shape)}"></span>${poseImg(pose.art)}</span></span>`;
}
const fitRotatePin=(p,placed=false)=>`<button type="button" class="fit-rotate-pin ${placed?'on-board':''}" data-action="fit-rotate" data-id="${p.id}" aria-label="Girar ${F.POSES[p.pose].name} 90 graus" title="Girar 90°">↻</button>`;
function fitGame(r){const map=F.fitMap(r),selected=r.pieces.find(p=>p.id===selection),installed=selected&&r.placements[selected.id];return `<div class="metric"><span>Fase ${r.level} · ${fitThemes[r.theme]}</span><span>${Object.keys(r.placements).length}/${r.pieces.length} gatinhas</span></div>
 <div class="fit-frame fit-theme-${r.theme}"><div class="fit-surface" style="grid-template-columns:repeat(${r.w},1fr);aspect-ratio:${r.w}/${r.h}">
 ${Array.from({length:r.w*r.h},(_,i)=>{const x=i%r.w,y=Math.floor(i/r.w),id=map[x+','+y];return `<button class="fit-cell ${id?'taken':''} ${id&&id===selection?'chosen':''}" data-action="fit-cell" data-x="${x}" data-y="${y}" data-id="${id||''}" aria-label="${id?F.POSES[r.pieces.find(p=>p.id===id).pose].name:'Espaço livre'}, linha ${y+1}, coluna ${x+1}" ${id?'aria-pressed="'+(id===selection)+'"':''}></button>`}).join('')}
 ${r.pieces.filter(p=>r.placements[p.id]).map(p=>{const pl=r.placements[p.id],b=F.bounds(F.rotate(p.shape,pl.rotation)),picked=selection===p.id;return `<div class="fit-on-board ${picked?'fit-selected':''}" data-fit-id="${p.id}" style="left:${pl.x/r.w*100}%;top:${pl.y/r.h*100}%;width:${b.w/r.w*100}%;height:${b.h/r.h*100}%">${fitFigure(p,pl.rotation,'sleeping')}${picked?fitRotatePin(p,true):''}</div>`}).join('')}</div></div>
 <div class="fit-tray">${r.pieces.filter(p=>!r.placements[p.id]).map(p=>{const d=F.POSES[p.pose],b=F.bounds(F.rotate(p.shape,p.rotation)),picked=selection===p.id;return `<div class="fit-tray-item ${picked?'fit-selected':''}" data-fit-id="${p.id}"><button class="fit-cat ${picked?'picked':''}" data-action="fit-piece" data-id="${p.id}" aria-label="Selecionar ${d.name} ${p.id}" aria-pressed="${picked}"><span class="fit-display" style="width:${b.w*36}px;height:${b.h*36}px">${fitFigure(p,p.rotation)}</span><b>${d.name}</b></button>${picked?fitRotatePin(p):''}</div>`}).join('')||'<p>Todas as gatinhas no cantinho!</p>'}</div>
 <div class="actions">${installed?btn('Retirar gatinha','fit-remove','alt small'):''}${btn('Desfazer','fit-undo','alt small',r.history?.length?'':'disabled')}${btn('💡 Dica · '+Math.max(0,2-r.hints),'fit-hint','gold',r.hints>=2?'disabled':'')}${btn('Recomeçar','reset-game','alt small')}</div>
 <p class="round-note">${selected?F.POSES[selected.pose].name+' selecionada. Use ↻ para girar ou '+(installed?'arraste para mover.':'toque no encaixe.'):'Toque numa gatinha para selecionar e mostrar ↻. Arraste ou toque no tabuleiro para encaixar.'}</p>`}
function searchGame(r){const scene=F.HIDDEN_SCENES[r.scene];return `<div class="metric"><span>Fase ${r.level} · ${scene.name}</span><span>🐈 ${r.found.length}/${r.targets.length} encontrados</span></div>
 <div class="search-window" id="search-window"><div class="search-picture" style="width:${searchZoom*100}%;aspect-ratio:${scene.ratio}"><img src="../meu-cantinho-felino-v2/assets/${scene.image}" alt="Abrigo com gatinhas escondidas" draggable="false">
 ${r.targets.map((t,i)=>`<button class="cat-hotspot ${r.found.includes(i)?'found':''} ${hintKey===i?'hinting':''}" data-action="find" data-index="${i}" aria-label="Esconderijo ${i+1}${r.found.includes(i)?', encontrado':''}" style="left:${t.x}%;top:${t.y}%;width:${t.w}%;height:${t.h}%" ${r.found.includes(i)?'disabled':''}></button>`).join('')}</div></div>
 <div class="search-progress">${r.targets.map((_,i)=>`<span class="${r.found.includes(i)?'found':''}">${r.found.includes(i)?'✓':'🐾'}</span>`).join('')}</div>
 <div class="actions">${btn('−','find-zoom','alt','data-delta="-1" aria-label="Diminuir zoom" '+(searchZoom<=1?'disabled':''))}${btn('＋','find-zoom','alt','data-delta="1" aria-label="Ampliar cenário" '+(searchZoom>=2?'disabled':''))}${btn('💡 Dica · '+Math.max(0,2-r.hints),'find-hint','gold',r.hints>=2?'disabled':'')}${btn('Recomeçar','reset-game','alt small')}</div>`}
const matchPiece=(v,power)=>v===null?'':`<span class="match-piece">${art(F.MATCH_ART[v])}${power?'<span class="power-star">✦</span>':''}</span>`;
const matchLabel=(v,power,i,n)=>`${v===null?'Espaço vazio':F.MATCH_NAMES[v]}${power?', peça especial':''}, linha ${Math.floor(i/n)+1}, coluna ${i%n+1}`;
function matchGame(r){const hint=Array.isArray(hintKey)?hintKey:[];return `<div class="metric"><span>Fase ${r.level} · ${r.n}×${r.n}</span><span id="match-moves">Jogadas: ${r.moves}</span></div><div class="match-goals">${Object.entries(r.goals).map(([t,g])=>`<div class="match-goal ${r.counts[t]>=g?'complete':''}" data-goal="${t}">${art(F.MATCH_ART[t])}<b>${Math.min(r.counts[t],g)}/${g}</b><small>${F.MATCH_NAMES[t]}</small></div>`).join('')}</div>
 <div class="board match-board" style="grid-template-columns:repeat(${r.n},1fr)">${r.grid.map((v,i)=>`<button class="tile match-tile ${selection===i?'selected':''} ${hint.includes(i)?'hinting':''} ${r.special[i]?'power':''}" data-action="match-tile" data-cell="${i}" aria-label="${matchLabel(v,r.special[i],i,r.n)}" ${r.failed?'disabled':''}>${matchPiece(v,r.special[i])}</button>`).join('')}</div>
 ${r.failed?`<div class="panel failed"><h2>Quase lá!</h2><p>As jogadas acabaram. Tente outra vez!</p>${btn('Jogar novamente','confirm-reset')}</div>`:`<div class="actions">${btn('💡 Dica','match-hint','gold')}${btn('Recomeçar','reset-game','alt small')}</div><p class="round-note" id="match-note">${r.combo>1?'Combo x'+r.combo+' · '+r.lastCleared+' peças combinadas!':r.lastCleared?r.lastCleared+' peças combinadas!':'Toque em duas peças vizinhas ou deslize uma sobre a outra. Combine quatro ou mais para criar peças especiais.'}</p>`}`}
const pathCat=[1,0,6,8,5];
function pathGame(r){const colors=F.PATH_COLORS,finished=r.routes.filter(t=>r.paths[t.id].at(-1)===t.end).length,used=r.routes.reduce((n,t)=>n+r.paths[t.id].length,0),endpoints=new Map();r.routes.forEach(t=>{endpoints.set(t.start,{...t,kind:'cat'});endpoints.set(t.end,{...t,kind:'bed'})});
 return `<div class="metric"><span>Fase ${r.level}</span><span>${finished}/${r.routes.length} em suas caminhas${r.requireFill?' · '+used+'/'+(r.n*r.n-r.blocked.length):''}</span></div><div class="path-guide">${r.routes.map(t=>`<span style="--route:${colors[t.id]}" class="${selection===t.id?'selected':''}">${poseImg(pathCat[t.id])}<i></i>${art(0)}</span>`).join('')}</div>
 <div class="path-board" style="grid-template-columns:repeat(${r.n},1fr)">${Array.from({length:r.n*r.n},(_,i)=>{const block=r.blocked.includes(i),ep=endpoints.get(i),routeId=F.pathCurrent(r,i),id=routeId??ep?.id,route=r.routes.find(t=>t.id===id),path=route?r.paths[id]:[],idx=path.indexOf(i),neighbors=idx<0?[]:[path[idx-1],path[idx+1]].filter(Number.isInteger),segments=neighbors.map(j=>`<span class="segment ${j===i-1?'left':j===i+1?'right':j===i-r.n?'up':'down'}"></span>`).join('');return `<button class="path-tile ${block?'obstacle':''} ${ep?'endpoint':''} ${routeId!==null?'routed':''} ${id===selection?'active-route':''}" style="--route:${id!==undefined?colors[id]:'#d5b58e'}" data-action="path-cell" data-cell="${i}" aria-label="${block?'Obstáculo':ep?.kind==='cat'?'Gatinha '+(ep.id+1):ep?.kind==='bed'?'Caminha '+(ep.id+1):'Espaço'} linha ${Math.floor(i/r.n)+1}, coluna ${i%r.n+1}" ${block?'disabled':''}>${segments}${idx>=0&&!ep?'<span class="route-paw">🐾</span>':''}${block?art(i%2===0?6:1):ep?.kind==='cat'?poseImg(pathCat[ep.id]):ep?.kind==='bed'?art(0):''}</button>`}).join('')}</div>
 <div class="actions">${btn('Desfazer','path-undo','alt',r.history.length?'':'disabled')}${btn('💡 Dica · '+Math.max(0,2-r.hints),'path-hint','gold',r.hints>=2?'disabled':'')}${btn('Recomeçar','reset-game','alt small')}</div>
 <p class="round-note">${r.requireFill?'Conecte todos os pares e preencha os espaços livres.':'Conecte todos os pares sem cruzar os caminhos.'} Toque em uma gatinha e nas casas vizinhas, ou arraste desde ela.</p>`}
function moveMerge(a,b){
 const r=ensureRound('merge'),pair=F.mergeSame(r.grid[a],r.grid[b]),before=F.mergeItem(r.grid[a]);
 if(F.mergeMove(r,a,b)){
  selection=null;save();render();
  if(pair){const result=F.mergeItem(r.grid[b]);const tile=document.querySelector('.merge-board [data-cell="'+b+'"]');tile?.classList.add('merge-pop');if(result.id!==before.id)notify('Novo item: '+result.name+'!');else notify('Itens completos reunidos. Mais um espaço livre!')}
 }else{selection=r.grid[b]?b:a;render();notify('Junte apenas duas imagens idênticas.')}
}
function fitTo(id,x,y){const r=ensureRound('encaixe'),p=r.pieces.find(t=>t.id===id);if(p&&F.fitPlace(r,id,x,y,p.rotation)){selection=null;finishIf(r);return true}notify('Não cabe aqui. Tente girar ou outro espaço.');return false}
function pathTap(i,drag=false){const r=ensureRound('caminho');if(r.done)return false;const own=F.pathCurrent(r,i),start=r.routes.find(t=>t.start===i);
 if(start){selection=start.id;if(r.paths[start.id].length>1)F.pathStep(r,start.id,i);save();render();return true}
 if(selection!==null&&F.pathStep(r,selection,i)){const t=r.routes.find(p=>p.id===selection);if(r.paths[selection].at(-1)===t.end)selection=null;finishIf(r);return true}
 if(!drag&&own!==null){selection=own;F.pathStep(r,own,i);save();render();return true}
 if(!drag)notify('Escolha uma gatinha e siga por casas vizinhas livres.');return false}
// Animate the same deterministic steps that the rules engine just resolved.
// The move is committed and saved once; exiting mid-animation never loses progress.
const animatePiece=(el,frames,options)=>!el||!el.animate||window.matchMedia('(prefers-reduced-motion: reduce)').matches?Promise.resolve():el.animate(frames,options).finished.catch(()=>{});
function paintMatchFrame(board,frame,r){
 board.querySelectorAll('.match-tile').forEach((tile,i)=>{
  const v=frame.grid[i],power=frame.special[i];
  tile.innerHTML=matchPiece(v,power);tile.classList.toggle('power',!!power);
  tile.classList.remove('selected','hinting','clearing','invalid');
  tile.setAttribute('aria-label',matchLabel(v,power,i,r.n));
 });
 const moves=$('#match-moves');if(moves)moves.textContent='Jogadas: '+frame.moves;
 for(const [t,g] of Object.entries(r.goals)){const goal=board.parentElement.querySelector('[data-goal="'+t+'"]');if(goal){goal.querySelector('b').textContent=Math.min(frame.counts[t]||0,g)+'/'+g;goal.classList.toggle('complete',(frame.counts[t]||0)>=g)}}
}
async function animateMatch(a,b,r){
 const board=$('.match-board');if(!board||matchBusy)return;
 const ticket=++matchEpoch,frames=[],valid=F.matchMove(r,a,b,Math.random,frames);
 const reward=valid&&F.matchComplete(r)?F.win(S,'trinca',r):0;if(reward)A.markWin(S,'trinca');if(valid)save();
 matchBusy=true;selection=null;hintKey=null;board.classList.add('is-animating');board.setAttribute('aria-busy','true');
 const note=$('#match-note'),tiles=[...board.querySelectorAll('.match-tile')],active=()=>ticket===matchEpoch&&board.isConnected;
 const point=i=>tiles[i].getBoundingClientRect(),piece=i=>tiles[i]?.querySelector('.match-piece');
 const speed=window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:1;
 const motion=(el,kf,ms,easing='ease-in-out')=>animatePiece(el,kf,{duration:ms*speed,easing,fill:'none'});
 const dx=point(b).left-point(a).left,dy=point(b).top-point(a).top;
 tiles.forEach(t=>t.classList.remove('selected','hinting'));tiles[a].classList.add('moving');tiles[b].classList.add('moving');
 try{
  if(note)note.textContent='Trocando peças…';
  const swap=(i,x,y,back=false)=>motion(piece(i),back?[{transform:'translate('+x+'px,'+y+'px)'},{transform:'translate(0,0)'}]:[{transform:'translate(0,0)'},{transform:'translate('+x+'px,'+y+'px)'}],valid?230:190);
  await Promise.all([swap(a,dx,dy),swap(b,-dx,-dy)]);if(!active())return;
  if(!valid){
   tiles[a].classList.add('invalid');tiles[b].classList.add('invalid');
   await Promise.all([swap(a,dx,dy,true),swap(b,-dx,-dy,true)]);if(!active())return;
   notify('Essa troca não forma uma trinca. Tente outra combinação.');
   return;
  }
  for(const frame of frames){
   if(!active())return;
   const fast=frame.combo>4;
   if(frame.kind==='swap'){paintMatchFrame(board,frame,r);tiles[a].classList.remove('moving');tiles[b].classList.remove('moving')}
   if(frame.kind==='clear'){
    if(note)note.textContent=frame.combo>1?'Combo x'+frame.combo+'!':'Trinca! ✨';
    frame.removed.forEach(i=>tiles[i].classList.add('clearing'));
    await Promise.all(frame.removed.map(i=>motion(piece(i),[{transform:'scale(1)',opacity:1},{transform:'scale(1.16)',opacity:1,offset:.35},{transform:'scale(.1)',opacity:0}],fast?110:270,'ease-out')));
    if(!active())return;paintMatchFrame(board,frame,r);
   }
   if(frame.kind==='fall'){
    paintMatchFrame(board,frame,r);
    const step=point(r.n).top-point(0).top;
    await Promise.all(frame.origins.map((from,i)=>{const offset=(from-Math.floor(i/r.n))*step;if(!offset)return Promise.resolve();return motion(piece(i),[{transform:'translateY('+offset+'px)'},{transform:'translateY(3px)',offset:.84},{transform:'translateY(0)'}],fast?140:Math.min(470,290+Math.abs(offset/step)*35),'cubic-bezier(.25,.6,.25,1)')}));
    if(!active())return;
   }
   if(frame.kind==='shuffle'){
    if(note)note.textContent='Novas combinações chegando!';
    await motion(board,[{opacity:1},{opacity:.2}],180);if(!active())return;
    paintMatchFrame(board,frame,r);await motion(board,[{opacity:.2},{opacity:1}],220);
   }
  }
  if(active()&&reward)notify('+'+reward+' moedas!');
  else if(active()&&r.shuffled)notify('Tabuleiro reorganizado: novas combinações!');
 }finally{
  if(active()){matchBusy=false;board.classList.remove('is-animating');board.removeAttribute('aria-busy');render()}
 }
}
function matchTap(i){const r=ensureRound('trinca');if(matchBusy||r.failed||r.done)return;
 if(selection===null||!F.adjacent(selection,i,r.n)){selection=selection===i?null:i;hintKey=null;render();return}
 const a=selection;animateMatch(a,i,r).catch(()=>{if(page==='game'&&activeMode==='trinca'&&matchBusy){matchBusy=false;render()}});
}
function pet(){S.affection=Math.min(100,S.affection+2);catPose=1;save();render();notify('Suspiro mandou um ronronado! 💗');clearTimeout(catTimer);catTimer=setTimeout(()=>{catPose=0;if(page==='home'||page==='edit')render()},1100)}
function renovationFlash(){const scene=$('.scene');if(scene)scene.classList.add('newly-restored')}
function cleanSpark(d){const scene=$('.scene');if(!scene||!d)return;const el=document.createElement('span');el.className='clean-spark';el.style.left=d.x+'%';el.style.top=d.y+'%';el.textContent='✦';scene.append(el);setTimeout(()=>el.remove(),850)}
function scrubAt(i,passes){if(F.scrubArea(S,room,i,passes)){save();render();const r=S.renovation[room];if(r.scrubbed[i]===F.SCRUB_PASSES)cleanSpark(F.STAINS[i]);if(F.cleaningDone(r))notify('Tudo limpo! Recupere o piso na próxima etapa.');else if(r.scrubbed[i]===F.SCRUB_PASSES)notify('Mancha removida!')}else if(!S.renovation[room].kit){editTab='repair';go('edit');notify('Compre o kit de limpeza primeiro.')}else if(S.renovation[room].cleaned.length<4)notify('Retire os objetos antes de esfregar as manchas.')}
document.addEventListener('click',e=>{if(Date.now()<suppressClickUntil)return;const el=e.target.closest('[data-action]');if(!el||el.disabled)return;const a=el.dataset.action,d=el.dataset;if(matchBusy&&['match-tile','match-hint','reset-game','confirm-reset','next-level'].includes(a))return;let r;const n=key=>Number(d[key]);switch(a){
case'go':go(d.page);break;case'home':case'games':case'store':go(a);break;case'close-modal':closeModal();break;
case'story-step':runStoryAction(d.key);break;
case'story-decorate':room=S.unlocked>=2?1:0;editTab='furniture';editItem=null;go('edit');break;
case'scene-hint':showSceneHint();break;case'care-tool':careSelect(d.key);break;case'care-target':careTarget(d.key);break;case'care-wait':startCareWait(d.key);break;
case'focus-cat':if(A.available(S,d.cat)){catFocus=d.cat;render()}break;
case'visit-cat':catFocus=d.cat;go('home');break;
case'cat-act':performCat(d.cat,d.kind);break;
case'story-daily-cat':if(A.stage(S)==='ongoing'&&A.interact(S,d.cat,d.kind).ok){save();render();notify(catName(d.cat)+' adorou esse momento!')}break;
case'cat-photo':takeCatPhoto(d.cat);break;
case'claim-daily':if(A.claim(S)){save();render();notify('+40 moedas! Presente de hoje recebido.')}break;
case'pet':performCat(d.cat||catFocus,'pet');break;
case'goal':storeItem=d.id;go('store');break;
case'room-prev':if(room>0){room--;paintPreview=null;render()}break;
case'room-next':if(room+1<S.unlocked){room++;paintPreview=null;render()}else if(S.unlocked<2){modal('Expandir abrigo','A nova sala custa 250 moedas. Conclua a reforma da primeira sala e instale dois objetos. Você tem '+S.coins+' moedas e '+F.placedCount(S)+' itens instalados.',btn('Desbloquear · 250','expand','',S.coins<250||F.placedCount(S)<2||F.roomProgress(S,0)<100?'disabled':''))}else notify('Você já chegou à última sala desta versão.');break;
case'expand':if(F.expand(S)){save();room=1;paintPreview=null;closeModal();render();notify('Nova sala desbloqueada!')}break;
case'edit':editItem=null;paintPreview=null;editTab=d.tab||'repair';go('edit');break;
case'edit-tab':if(d.tab==='furniture'&&!S.renovation[room].restored){notify('Recupere o piso e as paredes primeiro.');break}editTab=d.tab;paintPreview=null;render();break;
case'buy-upgrade':if(F.buyUpgrade(S,room,d.stage)){save();render();notify(d.stage==='kit'?'Kit comprado! Retire a bagunça do cômodo.':d.stage==='floor'?'Olha só esse piso renovado!':'Paredes recuperadas! Agora escolha a tinta.');renovationFlash()}else notify('Esta melhoria ainda não está disponível.');break;
case'clean-debris':if(F.cleanDebris(S,room,n('index'))){save();render();cleanSpark(F.DEBRIS[n('index')]);notify(S.renovation[room].cleaned.length===4?'Bagunça retirada! Esfregue as manchas do piso.':'Objeto retirado!')}else if(!S.renovation[room].kit){editTab='repair';go('edit');notify('Compre o kit de limpeza primeiro.')}break;
case'scrub-area':scrubAt(n('index'),1);break;
case'preview-paint':if(S.renovation[room].restored){paintPreview=d.paint;render()}break;
case'paint-room':if(F.setPaint(S,room,d.paint)){paintPreview=null;save();render();renovationFlash();notify('Paredes pintadas! Cor liberada para reutilizar.')}else notify('Faltam moedas para essa tinta.');break;
case'select-furniture':editItem=d.id;editTab='furniture';go('edit');break;
case'place-free':if(page==='edit'&&editTab==='furniture'&&editItem){const b=el.getBoundingClientRect(),old=S.furia;if(F.placeAt(S,editItem,room,100*(e.clientX-b.left)/b.width,100*(e.clientY-b.top)/b.height)){save();render();notify('Objeto posicionado.')}}break;
case'resize-item':case'flip-item':{const p=F.getPlacement(S,editItem);if(p?.room===room&&F.placeAt(S,editItem,room,p.x,p.y,a==='resize-item'?p.scale+n('delta'):p.scale,a==='flip-item'?!p.flip:p.flip)){save();render()}break}
case'pick-product':storeItem=d.id;render();break;
case'buy':if(F.buy(S,storeItem)){save();render();notify('Item comprado! Escolha Posicionar para decorar.')}else notify('Moedas insuficientes ou item já comprado.');break;
case'position-item':editItem=storeItem;editTab='furniture';go('edit');break;
case'choose-item':editItem=d.id;render();if(window.innerWidth<=700)$(' .scene')?.scrollIntoView({block:'nearest',behavior:'smooth'});break;
case'place':{const old=S.furia;if(F.place(S,editItem,room,d.slot)){save();render();notify('Item colocado no abrigo!')}else notify('Escolha um espaço disponível.');break}
case'remove-item':if(F.remove(S,editItem)){save();render();notify('Item guardado no inventário.')}break;
case'use-prop':if(page==='edit'){editItem=d.id;editTab='furniture';render()}else{const k={bed:'rest',basket:'rest',tower:'climb',bridge:'climb',bowls:'food',yarn:'play',mouse:'play',wand:'play',tunnel:'play'}[d.id];performCat(catFocus,k||'pet')}break;
case'start-game':startGame(d.mode);break;
case'next-level':S.rounds[activeMode]=F.createRound(activeMode,S.levels[activeMode]);selection=null;hintKey=null;searchZoom=1;save();render();break;
case'reset-game':modal('Recomeçar esta fase?','O progresso da fase atual será reiniciado. Suas moedas e compras continuam salvas.',btn('Recomeçar','confirm-reset'));break;
case'confirm-reset':S.rounds[activeMode]=F.createRound(activeMode,S.levels[activeMode]);selection=null;hintKey=null;searchZoom=1;save();closeModal();render();break;
case'merge-spawn':r=ensureRound('merge');if(F.mergeSpawn(r)){save();render()}else notify('Tabuleiro cheio. Combine ou descarte uma peça.');break;
case'merge-tile':r=ensureRound('merge');if(selection===null){if(r.grid[n('cell')])selection=n('cell');render()}else if(selection===n('cell')){selection=null;render()}else moveMerge(selection,n('cell'));break;
case'merge-discard':r=ensureRound('merge');if(selection!==null&&r.grid[selection]){r.grid[selection]=null;selection=null;save();render()}break;
case'merge-deliver':r=ensureRound('merge');if(F.mergeDeliver(r))finishIf(r);break;
case'fit-piece':r=ensureRound('encaixe');selection=d.id;render();break;
case'fit-rotate':r=ensureRound('encaixe');{
 const id=d.id||selection,p=r.pieces.find(x=>x.id===id);if(!p)break;
 selection=id;
 if(F.fitRotate(r,id)){
  save();render();const pin=$('.fit-rotate-pin[data-id="'+id+'"]'),base=$('[data-fit-id="'+id+'"] .fit-base'),angle=p.rotation*90;
  if(base?.animate&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches)base.animate([{transform:'translate(-50%,-50%) rotate('+(angle-90)+'deg)'},{transform:'translate(-50%,-50%) rotate('+angle+'deg)'}],{duration:240,easing:'ease-in-out'});
  pin?.focus({preventScroll:true});
 }else notify('Não há espaço para girar aqui. Mova ou retire a gatinha primeiro.');
}break;
case'fit-remove':r=ensureRound('encaixe');if(selection&&F.fitRemove(r,selection)){save();render()}break;
case'fit-cell':r=ensureRound('encaixe');{
 const existing=d.id;
 if(existing&&(!selection||r.placements[selection]||existing===selection)){selection=existing;render();break}
 if(!selection){notify('Escolha uma gatinha primeiro.');break}
 // A free piece can still use an occupied anchor if its irregular footprint does not touch it.
 if(existing){const p=r.pieces.find(x=>x.id===selection);if(p&&F.fitPlace(r,selection,n('x'),n('y'),p.rotation)){selection=null;finishIf(r)}else{selection=existing;render()}break}
 fitTo(selection,n('x'),n('y'));
}break;
case'fit-undo':r=ensureRound('encaixe');if(F.fitUndo(r)){selection=null;save();render()}break;
case'fit-hint':r=ensureRound('encaixe');if(r.hints<2&&F.fitHint(r)){selection=null;finishIf(r)}break;
case'find':{r=ensureRound('busca');const win=$('#search-window'),offset=win?[win.scrollLeft,win.scrollTop]:[0,0];if(F.findCat(r,n('index'))){hintKey=null;finishIf(r);const next=$('#search-window');if(next){next.scrollLeft=offset[0];next.scrollTop=offset[1]}}break}
case'find-hint':r=ensureRound('busca');if(r.hints>=2)break;hintKey=r.targets.findIndex((_,i)=>!r.found.includes(i));r.hints++;save();render();document.querySelector('.cat-hotspot.hinting')?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'smooth'});break;
case'find-zoom':{const old=$('#search-window'),fx=old?old.scrollLeft/old.scrollWidth:0,fy=old?old.scrollTop/old.scrollHeight:0;searchZoom=Math.max(1,Math.min(2,searchZoom+n('delta')*.5));render();const next=$('#search-window');if(next){next.scrollLeft=next.scrollWidth*fx;next.scrollTop=next.scrollHeight*fy}break}
case'match-tile':matchTap(n('cell'));break;
case'match-hint':r=ensureRound('trinca');hintKey=F.matchHint(r);selection=hintKey?.[0]??null;render();break;
case'path-cell':pathTap(n('cell'));break;
case'path-undo':r=ensureRound('caminho');if(F.pathUndo(r)){selection=null;save();render()}break;
case'path-hint':r=ensureRound('caminho');if(r.hints<2&&F.pathHint(r)){selection=null;finishIf(r)}break;
}});
function mergeCellAt(x,y){
 const el=document.elementFromPoint(x,y)?.closest('.merge-board [data-action="merge-tile"]');
 return el?Number(el.dataset.cell):null;
}
function resetMergeDrag(){if(!mergeDrag)return;mergeDrag.ghost?.remove();mergeDrag.el?.classList.remove('merge-dragging');document.querySelector('.merge-hover')?.classList.remove('merge-hover');mergeDrag=null}
document.addEventListener('pointerdown',e=>{
 if(page!=='game'||activeMode!=='merge'||e.button!==0)return;
 const el=e.target.closest('.merge-board .tile:not(.empty)');if(!el)return;
 mergeDrag={el,pointer:e.pointerId,from:Number(el.dataset.cell),x:e.clientX,y:e.clientY,moved:false};
 el.setPointerCapture?.(e.pointerId);
});
document.addEventListener('pointermove',e=>{
 const d=mergeDrag;if(!d||d.pointer!==e.pointerId)return;
 if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)>6){
  d.moved=true;d.ghost=document.createElement('div');d.ghost.className='merge-ghost';d.ghost.style.width=d.el.getBoundingClientRect().width+'px';d.ghost.innerHTML=d.el.innerHTML;document.body.append(d.ghost);d.el.classList.add('merge-dragging');
 }
 if(!d.moved)return;e.preventDefault();
 d.ghost.style.left=e.clientX+'px';d.ghost.style.top=e.clientY+'px';
 document.querySelector('.merge-hover')?.classList.remove('merge-hover');
 const to=mergeCellAt(e.clientX,e.clientY),r=ensureRound('merge');
 if(to!==null&&to!==d.from&&(!r.grid[to]||F.mergeSame(r.grid[d.from],r.grid[to])))document.querySelector('.merge-board [data-cell="'+to+'"]')?.classList.add('merge-hover');
},{passive:false});
document.addEventListener('pointerup',e=>{
 const d=mergeDrag;if(!d||d.pointer!==e.pointerId)return;
 const to=d.moved?mergeCellAt(e.clientX,e.clientY):null;
 resetMergeDrag();
 if(d.moved){suppressClickUntil=Date.now()+300;if(to!==null&&to!==d.from)moveMerge(d.from,to)}
});
document.addEventListener('pointercancel',resetMergeDrag);
document.addEventListener('pointerdown',e=>{
 if(e.button!==0)return;
 const stain=e.target.closest('.stain.ready');if(stain&&(page==='home'||page==='story'&&A.stage(S)==='prepare'||page==='edit'&&editTab==='repair')){cleanDrag={el:stain,id:Number(stain.dataset.index),pointer:e.pointerId,x:e.clientX,y:e.clientY,dist:0};stain.setPointerCapture?.(e.pointerId);return}
 if(page==='edit'&&editTab==='furniture'){const el=e.target.closest('.prop');if(el){const b=$('.scene').getBoundingClientRect(),p=F.getPlacement(S,el.dataset.id);propDrag={el,id:el.dataset.id,pointer:e.pointerId,x:e.clientX,y:e.clientY,b,p,moved:false};el.setPointerCapture?.(e.pointerId)}return}
 if(page!=='game')return;
 const fit=e.target.closest('.fit-cat,.fit-cell.taken'),path=e.target.closest('.path-tile:not(:disabled)'),match=e.target.closest('.match-tile:not(:disabled)');
 if(activeMode==='encaixe'&&fit){fitDrag={id:fit.dataset.id,pointer:e.pointerId,x:e.clientX,y:e.clientY,moved:false}}
 if(activeMode==='trinca'&&match&&!matchBusy)matchDrag={pointer:e.pointerId,first:Number(match.dataset.cell),x:e.clientX,y:e.clientY,moved:false};
 if(activeMode==='caminho'&&path){pathDrag={pointer:e.pointerId,first:Number(path.dataset.cell),last:Number(path.dataset.cell),x:e.clientX,y:e.clientY,moved:false}}
});
document.addEventListener('pointermove',e=>{
 if(cleanDrag&&cleanDrag.pointer===e.pointerId){const d=cleanDrag,b=d.el.getBoundingClientRect();if(e.clientX>=b.left-18&&e.clientX<=b.right+18&&e.clientY>=b.top-18&&e.clientY<=b.bottom+18){d.dist+=Math.hypot(e.clientX-d.x,e.clientY-d.y);d.el.style.setProperty('--dirt-strength',Math.max(.1,1-d.dist/150));if(d.dist>12)d.el.classList.add('scrubbing')}d.x=e.clientX;d.y=e.clientY;if(d.dist>12)e.preventDefault();return}
 
 if(propDrag&&propDrag.pointer===e.pointerId){const d=propDrag;if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)>7){d.moved=true;d.el.classList.add('dragging')}if(d.moved){e.preventDefault();d.el.style.left=(d.p.x+100*(e.clientX-d.x)/d.b.width)+'%';d.el.style.top=(d.p.y+100*(e.clientY-d.y)/d.b.height)+'%'}return}
 if(fitDrag&&fitDrag.pointer===e.pointerId){const d=fitDrag;if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)>9){d.moved=true;const r=ensureRound('encaixe'),p=r.pieces.find(p=>p.id===d.id),b=F.bounds(F.rotate(p.shape,p.rotation)),board=$('.fit-surface');if(!board)return;const cell=board.getBoundingClientRect().width/r.w;d.width=b.w*cell;d.height=b.h*cell;d.ghost=document.createElement('div');d.ghost.className='fit-ghost';d.ghost.style.width=d.width+'px';d.ghost.style.height=d.height+'px';d.ghost.innerHTML=fitFigure(p,p.rotation);document.body.append(d.ghost)}
 if(d.moved&&d.ghost){e.preventDefault();d.ghost.style.left=(e.clientX-d.width/2)+'px';d.ghost.style.top=(e.clientY-d.height/2)+'px'}}
 if(matchDrag&&matchDrag.pointer===e.pointerId&&!matchDrag.moved&&Math.hypot(e.clientX-matchDrag.x,e.clientY-matchDrag.y)>18){const d=matchDrag,r=ensureRound('trinca'),tile=document.elementFromPoint(e.clientX,e.clientY)?.closest('.match-tile:not(:disabled)');if(tile&&F.adjacent(d.first,Number(tile.dataset.cell),r.n)){d.moved=true;e.preventDefault();selection=d.first;matchTap(Number(tile.dataset.cell));suppressClickUntil=Date.now()+500}}
 if(pathDrag&&pathDrag.pointer===e.pointerId){const d=pathDrag;if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)>9){d.moved=true;pathTap(d.first,true)}if(d.moved){e.preventDefault();const tile=document.elementFromPoint(e.clientX,e.clientY)?.closest('.path-tile:not(:disabled)');if(tile){const i=Number(tile.dataset.cell);if(i!==d.last){if(pathTap(i,true))d.last=i}}}}
},{passive:false});
document.addEventListener('pointerup',e=>{
 if(cleanDrag&&cleanDrag.pointer===e.pointerId){const d=cleanDrag;cleanDrag=null;if(d.dist>=18){suppressClickUntil=Date.now()+300;scrubAt(d.id,Math.min(3,1+Math.floor(d.dist/55)))}return}
 
 if(propDrag&&propDrag.pointer===e.pointerId){const d=propDrag;propDrag=null;if(d.moved){suppressClickUntil=Date.now()+350;editItem=d.id;if(e.clientX>=d.b.left&&e.clientX<=d.b.right&&e.clientY>=d.b.top&&e.clientY<=d.b.bottom){F.placeAt(S,d.id,room,d.p.x+100*(e.clientX-d.x)/d.b.width,d.p.y+100*(e.clientY-d.y)/d.b.height);save()}render()}return}
 if(fitDrag&&fitDrag.pointer===e.pointerId){const d=fitDrag;fitDrag=null;if(d.moved){d.ghost?.remove();suppressClickUntil=Date.now()+350;const board=$('.fit-surface'),r=ensureRound('encaixe');if(board){const b=board.getBoundingClientRect(),cw=b.width/r.w,ch=b.height/r.h,p=r.pieces.find(t=>t.id===d.id),shape=F.bounds(F.rotate(p.shape,p.rotation));if(e.clientX>=b.left&&e.clientX<=b.right&&e.clientY>=b.top&&e.clientY<=b.bottom){const x=Math.max(0,Math.min(r.w-shape.w,Math.round((e.clientX-b.left-d.width/2)/cw))),y=Math.max(0,Math.min(r.h-shape.h,Math.round((e.clientY-b.top-d.height/2)/ch)));if(!fitTo(d.id,x,y)){selection=d.id;render()}}else{selection=d.id;render()}}}}
 if(matchDrag&&matchDrag.pointer===e.pointerId){if(matchDrag.moved)suppressClickUntil=Date.now()+350;matchDrag=null}
 if(pathDrag&&pathDrag.pointer===e.pointerId){if(pathDrag.moved)suppressClickUntil=Date.now()+350;pathDrag=null}
});
document.addEventListener('pointercancel',()=>{if(cleanDrag){cleanDrag=null;render()}if(propDrag){propDrag=null;render()}fitDrag?.ghost?.remove();fitDrag=null;pathDrag=null;matchDrag=null});
window.addEventListener('pagehide',save);
preloadRescueArt();render();
