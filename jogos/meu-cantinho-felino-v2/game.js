'use strict';
const F=window.Felino, KEY='mcf_cozy_preview_v1', $=s=>document.querySelector(s);
let S;
try{S=F.normalise(JSON.parse(localStorage.getItem(KEY)))}catch{S=F.newState()}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{notify('Não foi possível salvar neste navegador.')}};
let page='home',room=0,storeItem='bed',editItem=null,activeMode='merge',selection=null,hintKey=null,catPose=0,toastTimer,catTimer,searchZoom=1,pathDrag=null,fitDrag=null,matchDrag=null,suppressClickUntil=0,matchBusy=false,matchEpoch=0;
const gameInfo={
 merge:{name:'Merge Felino',icon:0,desc:'Crie itens melhores para o abrigo juntando pares iguais.'},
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
function go(to){matchEpoch++;matchBusy=false;matchDrag=null;page=to;selection=null;hintKey=null;searchZoom=1;render();window.scrollTo({top:0,behavior:'instant'})}
function render(){ $('#coins').textContent=S.coins.toLocaleString('pt-BR');$('#nav').innerHTML=[['home','🏡','Abrigo'],['cats','🐈','Gatinhas'],['games','🧩','Jogar'],['store','🛍️','Lojinha']].map(([p,i,t])=>`<button data-action="go" data-page="${p}" class="${(page===p||(page==='game'&&p==='games')||(page==='edit'&&p==='home'))?'active':''}" ${(page===p)?'aria-current="page"':''}><span>${i}</span>${t}</button>`).join('');
 const view=$('#view');switch(page){case'home':view.innerHTML=home();break;case'edit':view.innerHTML=edit();break;case'store':view.innerHTML=store();break;case'cats':view.innerHTML=cats();break;case'games':view.innerHTML=games();break;case'game':view.innerHTML=game();break}
}
function sceneProps(){let html='';for(const [key,id] of Object.entries(S.placements)){const [r,sl]=key.split(':');if(Number(r)!==room)continue;const prop=F.byId(id),slot=F.SLOTS.find(p=>p.id===sl);if(!prop||!slot)continue;html+=`<button class="prop" data-action="use-prop" data-id="${id}" aria-label="Interagir com ${prop.name}" style="left:${slot.x}%;top:${slot.y}%;width:${prop.size}%">${art(prop.art)}</button>`}return html}
function sceneCats(){let sx=47,sy=68,fx=76,fy=49,pose=catPose%2,fp=2;const bed=Object.entries(S.placements).find(([k,id])=>k.startsWith(room+':')&&id==='bed'),tower=Object.entries(S.placements).find(([k,id])=>k.startsWith(room+':')&&id==='tower');if(bed&&catPose!==1){const p=F.SLOTS.find(x=>x.id===bed[0].split(':')[1]);sx=p.x;sy=p.y-9}if(tower&&S.furia){const p=F.SLOTS.find(x=>x.id===tower[0].split(':')[1]);fx=p.x;fy=p.y-18;fp=3}else if(S.furia){fx=78;fy=54;fp=3}
return `<button class="cat-character ${catPose?'active-pose':''}" data-action="pet" data-cat="suspiro" aria-label="Fazer carinho em Suspiro" style="left:${sx}%;top:${sy}%">${cat(pose)}<span class="name-tag">Suspiro</span>${catPose?'<span class="heart-pop">♡</span>':''}</button>${S.furia?`<button class="cat-character other" data-action="pet" data-cat="furia" aria-label="Fazer carinho em Fúria" style="left:${fx}%;top:${fy}%">${cat(fp)}<span class="name-tag">Fúria</span></button>`:''}`
}
function scene(editing=false){let slots='';if(editing&&editItem){const item=F.byId(editItem);for(const p of F.SLOTS.filter(x=>x.kind===item.kind)){const occupied=S.placements[room+':'+p.id];slots+=`<button class="slot ${occupied&&occupied!==editItem?'occupied':''}" data-action="place" data-slot="${p.id}" aria-label="Posicionar ${item.name} aqui" style="left:${p.x}%;top:${p.y}%" ${occupied&&occupied!==editItem?'disabled':''}>+</button>`}}
const target=!S.owned.includes('bed')?'bed':!S.owned.includes('tower')?'tower':!S.owned.includes('mouse')?'mouse':null;let request='';if(!editing){request=target?`<button class="thought" data-action="goal" data-id="${target}">${art(F.byId(target).art)}${target==='bed'?'Quero uma caminha!':target==='tower'?'Vamos escalar?':'Vamos brincar?'}</button>`:''}
return `<div class="scene-shell"><div class="scene room-${room}" aria-label="${roomNames[room]}">${sceneProps()}${sceneCats()}${request}${slots}<div class="scene-top"><span class="room-chip">🏠 ${roomNames[room]}</span><div class="scene-actions"><button class="iconbtn" data-action="room-prev" aria-label="Sala anterior" ${room===0?'disabled':''}>‹</button><button class="iconbtn" data-action="room-next" aria-label="Próxima sala">${room===0&&S.unlocked===1?'🔒':'›'}</button></div></div>${!editing?`<div class="scene-bottom">${btn('🐾 Jogar','games')}${btn('✨ Decorar','edit','alt')}</div>`:''}</div></div>`}
function home(){return `<section class="home">${scene()}<div class="home-info"><div><h2>${S.furia?'Um lar para as duas':'Um novo começo'}</h2><p>${S.furia?'Suspiro e Fúria estão juntas.':'Suspiro precisa de um cantinho seguro.'} · ${F.placedCount(S)} itens instalados</p></div><button class="affinity iconbtn" data-action="pet" aria-label="Dar carinho" style="padding:0 9px">💗 ${S.affection}%</button></div></section>`}
function edit(){let content=S.owned.length?S.owned.map(id=>{const t=F.byId(id),placed=Object.values(S.placements).includes(id);return `<button data-action="choose-item" data-id="${id}" class="${editItem===id?'active':''} ${placed?'placed':''}">${art(t.art)}<b>${t.name}</b><br><small>${placed?'Instalado':'Disponível'}</small></button>`}).join(''):'<p class="empty" style="grid-column:1/-1">Compre móveis e brinquedos na lojinha para decorar.</p>';return `<section class="home"><div class="page-title" style="padding:9px 12px;margin:0"><button class="back" data-action="home">‹</button><h2 style="flex:1;text-align:center">Personalizar abrigo</h2>${btn('Salvar','home','small')}</div>${scene(true)}<div class="edit-help">${editItem?'Toque em um espaço + para posicionar '+F.byId(editItem).name+'.':'Escolha um objeto do inventário abaixo.'}</div><div class="inventory">${content}</div><div class="actions" style="padding:0 10px 14px">${btn('🛍️ Lojinha','store','alt small')}${editItem&&Object.values(S.placements).includes(editItem)?btn('Guardar item','remove-item','alt small'):''}</div></section>`}
function store(){const item=F.byId(storeItem),owned=S.owned.includes(item.id);return `<section class="screen"><div class="page-title"><button class="back" data-action="home">‹</button><h1>Lojinha do abrigo</h1><span style="width:35px"></span></div><div class="store-hero">${cat(0)}<div><h2>Presentes para as patinhas</h2><p>Use as moedas que conquistar nos jogos. Tudo que comprar pode ser colocado no abrigo.</p></div></div><div class="store-grid">${F.CATALOG.map(t=>`<button class="product ${storeItem===t.id?'picked':''}" data-action="pick-product" data-id="${t.id}" aria-label="${t.name}, ${S.owned.includes(t.id)?'comprado':t.price+' moedas'}">${art(t.art)}<b>${t.name}</b><span class="${S.owned.includes(t.id)?'owned':'price'}">${S.owned.includes(t.id)?'✓ Comprado':money(t.price)}</span></button>`).join('')}</div><div class="store-detail"><div><b>${item.name}</b><p>${item.desc}</p></div>${owned?btn('Posicionar','position-item'):btn('Comprar · '+item.price,'buy',S.coins>=item.price?'':'alt',S.coins<item.price?'disabled':'')}</div>${!owned&&S.coins<item.price?`<p class="round-note">Faltam ${item.price-S.coins} moedas. ${btn('Jogar','games','small alt')}</p>`:''}</section>`}
function cats(){return `<section class="screen"><div class="page-title"><h1 style="text-align:left">Nossas gatinhas</h1></div><article class="story-card">${cat(0)}<div><h2>Suspiro</h2><p>Curiosa, delicada e cheia de imaginação. Encontrou aqui um lugar seguro para recomeçar.</p><small>💗 Vínculo: ${S.affection}%</small>${progress(S.affection)}${btn('Dar carinho','pet','small')}</div></article><article class="story-card ${S.furia?'':'locked'}">${cat(2)}<div><h2>Fúria ${S.furia?'':'🔒'}</h2><p>${S.furia?'Calma e companheira, adora observar tudo do alto.':'Instale dois itens no abrigo para preparar a chegada de Fúria.'}</p>${S.furia?btn('Visitar abrigo','home','small alt'):''}</div></article><h2 style="margin:18px 0 8px">Poses das dorminhocas</h2><div class="poses-collection">${F.POSES.map((p,i)=>`<div class="pose-collection">${poseImg(i)}<b>${p.name}</b></div>`).join('')}</div><div class="actions">${btn('Encaixar gatinhas','start-game','alt','data-mode="encaixe"')}</div></section>`}
function games(){return `<section class="screen"><div class="page-title"><h1 style="text-align:left">Hora de brincar!</h1></div><div class="games-hero">${cat(1)}<div><h2>Escolha seu desafio</h2><p>Todas as atividades rendem moedas para decorar o abrigo. Jogue no seu ritmo.</p></div></div><div class="game-list">${F.MODES.map(mode=>{const g=gameInfo[mode];return `<button class="game-card" data-action="start-game" data-mode="${mode}"><span class="illustration ${g.icon==='hidden'?'hidden-thumb':''}">${g.icon==='pose'?poseImg(0):g.icon==='hidden'?'':art(g.icon)}</span><div><strong>${g.name}</strong><small>Fase ${S.levels[mode]}</small><small>${money(F.reward(mode,S.levels[mode]))}</small></div></button>`}).join('')}</div><p class="round-note">${Object.values(S.wins).reduce((a,b)=>a+b,0)} desafios concluídos · resultados salvos neste navegador.</p></section>`}
function ensureRound(mode){let r=S.rounds[mode];if(!r){r=F.createRound(mode,S.levels[mode]);S.rounds[mode]=r;save()}return r}
function startGame(mode){if(!F.MODES.includes(mode))return;activeMode=mode;ensureRound(mode);go('game')}
function finishIf(r){if(F.isComplete(activeMode,r)){const a=F.win(S,activeMode,r);if(a)notify('+'+a+' moedas!')}save();render()}
function game(){const r=ensureRound(activeMode),g=gameInfo[activeMode];return `<section class="screen game"><div class="game-head"><button class="back" data-action="games" aria-label="Voltar aos desafios">‹</button><h1>${g.name}</h1><div class="reward-pill">${money(F.reward(activeMode,r.level))}</div></div>${r.done?winner(r):`<p class="sub center">${g.desc}</p>${({merge:mergeGame,encaixe:fitGame,busca:searchGame,trinca:matchGame,caminho:pathGame})[activeMode](r)}`}</section>`}
function winner(r){return `<div class="win-panel">${activeMode==='encaixe'?poseImg(6,'win-pose'):cat(1)}<h2>Patinhas felizes!</h2><p>Você concluiu a fase ${r.level} de ${gameInfo[activeMode].name}.</p><div class="amount">${coin()} +${r.earned}</div><p>As moedas já estão na sua carteira.</p>${btn('Próxima fase','next-level')}${btn('Comprar no abrigo','store','alt')}${btn('Voltar aos jogos','games','alt small')}</div>`}
const mergeArt=[[3,7,8,0],[4,6,5,1],[7,8,3,2]];
function mergeGame(r){const targetArt=mergeArt[r.type][r.target-1],ready=r.grid.some(x=>x&&x.type===r.type&&x.rank>=r.target);return `<div class="merge-target">${art(targetArt)}<div><b>Pedido da Suspiro</b><small>Crie um item de nível ${r.target} do mesmo tipo.</small></div>${btn('Entregar','merge-deliver','small',ready?'':'disabled')}</div><div class="metric"><span>Fase ${r.level}</span><span>${r.grid.filter(x=>x===null).length} espaços livres</span></div><div class="board" style="grid-template-columns:repeat(5,1fr)">${r.grid.map((x,i)=>`<button class="tile ${!x?'empty':''} ${selection===i?'selected':''}" data-action="merge-tile" data-cell="${i}" aria-label="${x?'Item '+x.type+', nível '+x.rank:'Espaço vazio'} ${i+1}" ${x?'draggable="true" data-drag="merge"':''}>${x?art(mergeArt[x.type][x.rank-1])+`<span class="rank">${x.rank}</span>`:''}</button>`).join('')}</div><div class="actions">${btn('＋ Gerar material','merge-spawn')}${btn('Descartar','merge-discard','alt small',selection===null?'disabled':'')}${btn('Recomeçar','reset-game','alt small')}</div><p class="round-note">Selecione ou arraste uma peça para outra igual. O item evolui um nível.</p>`}
const poseImg=(n,extra='')=>`<img class="pose-art ${extra}" src="assets/pose-${n}.webp" alt="" draggable="false">`;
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
 <div class="search-window" id="search-window"><div class="search-picture" style="width:${searchZoom*100}%;aspect-ratio:${scene.ratio}"><img src="assets/${scene.image}" alt="Abrigo com gatinhas escondidas" draggable="false">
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
function moveMerge(a,b){const r=ensureRound('merge');if(F.mergeMove(r,a,b)){selection=null;save();render()}else{selection=b;render();notify('Combine apenas itens iguais, do mesmo nível.')}}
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
 const reward=valid&&F.matchComplete(r)?F.win(S,'trinca',r):0;if(valid)save();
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
document.addEventListener('click',e=>{if(Date.now()<suppressClickUntil)return;const el=e.target.closest('[data-action]');if(!el||el.disabled)return;const a=el.dataset.action,d=el.dataset;if(matchBusy&&['match-tile','match-hint','reset-game','confirm-reset','next-level'].includes(a))return;let r;const n=key=>Number(d[key]);switch(a){
case'go':go(d.page);break;case'home':case'games':case'store':go(a);break;case'close-modal':closeModal();break;
case'pet':pet();break;
case'goal':storeItem=d.id;go('store');break;
case'room-prev':if(room>0){room--;render()}break;
case'room-next':if(room+1<S.unlocked){room++;render()}else if(S.unlocked<2){modal('Expandir abrigo','A nova sala custa 250 moedas. Instale dois objetos primeiro. Você tem '+S.coins+' moedas e '+F.placedCount(S)+' itens instalados.',btn('Desbloquear · 250','expand','',S.coins<250||F.placedCount(S)<2?'disabled':''))}else notify('Você já chegou à última sala desta versão.');break;
case'expand':if(F.expand(S)){save();room=1;closeModal();render();notify('Nova sala desbloqueada!')}break;
case'edit':editItem=null;go('edit');break;
case'pick-product':storeItem=d.id;render();break;
case'buy':if(F.buy(S,storeItem)){save();render();notify('Item comprado! Escolha Posicionar para decorar.')}else notify('Moedas insuficientes ou item já comprado.');break;
case'position-item':editItem=storeItem;go('edit');break;
case'choose-item':editItem=d.id;render();break;
case'place':{const old=S.furia;if(F.place(S,editItem,room,d.slot)){save();render();notify(!old&&S.furia?'Fúria chegou! Agora o abrigo tem duas gatinhas.':'Item colocado no abrigo!')}else notify('Escolha um espaço disponível.');break}
case'remove-item':if(F.remove(S,editItem)){save();render();notify('Item guardado no inventário.')}break;
case'use-prop':if(page==='edit'){editItem=d.id;render()}else{pet();notify(F.byId(d.id).name+' · As gatinhas adoraram!')}break;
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
document.addEventListener('dragstart',e=>{const el=e.target.closest('[data-drag="merge"]');if(el){e.dataTransfer.setData('text/plain','merge:'+el.dataset.cell);e.dataTransfer.effectAllowed='move'}});
document.addEventListener('dragover',e=>{if(e.target.closest('[data-action="merge-tile"]')){e.preventDefault();e.dataTransfer.dropEffect='move'}});
document.addEventListener('drop',e=>{const el=e.target.closest('[data-action="merge-tile"]');if(!el)return;e.preventDefault();const [mode,i]=e.dataTransfer.getData('text/plain').split(':');if(mode==='merge'&&activeMode==='merge')moveMerge(Number(i),Number(el.dataset.cell))});
// Pointer event drag works for mouse, touch and pen. Tap controls remain accessible.
document.addEventListener('pointerdown',e=>{
 if(page!=='game'||e.button!==0)return;
 const fit=e.target.closest('.fit-cat,.fit-cell.taken'),path=e.target.closest('.path-tile:not(:disabled)'),match=e.target.closest('.match-tile:not(:disabled)');
 if(activeMode==='encaixe'&&fit){fitDrag={id:fit.dataset.id,pointer:e.pointerId,x:e.clientX,y:e.clientY,moved:false}}
 if(activeMode==='trinca'&&match&&!matchBusy)matchDrag={pointer:e.pointerId,first:Number(match.dataset.cell),x:e.clientX,y:e.clientY,moved:false};
 if(activeMode==='caminho'&&path){pathDrag={pointer:e.pointerId,first:Number(path.dataset.cell),last:Number(path.dataset.cell),x:e.clientX,y:e.clientY,moved:false}}
});
document.addEventListener('pointermove',e=>{
 if(fitDrag&&fitDrag.pointer===e.pointerId){const d=fitDrag;if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)>9){d.moved=true;const r=ensureRound('encaixe'),p=r.pieces.find(p=>p.id===d.id),b=F.bounds(F.rotate(p.shape,p.rotation)),board=$('.fit-surface');if(!board)return;const cell=board.getBoundingClientRect().width/r.w;d.width=b.w*cell;d.height=b.h*cell;d.ghost=document.createElement('div');d.ghost.className='fit-ghost';d.ghost.style.width=d.width+'px';d.ghost.style.height=d.height+'px';d.ghost.innerHTML=fitFigure(p,p.rotation);document.body.append(d.ghost)}
 if(d.moved&&d.ghost){e.preventDefault();d.ghost.style.left=(e.clientX-d.width/2)+'px';d.ghost.style.top=(e.clientY-d.height/2)+'px'}}
 if(matchDrag&&matchDrag.pointer===e.pointerId&&!matchDrag.moved&&Math.hypot(e.clientX-matchDrag.x,e.clientY-matchDrag.y)>18){const d=matchDrag,r=ensureRound('trinca'),tile=document.elementFromPoint(e.clientX,e.clientY)?.closest('.match-tile:not(:disabled)');if(tile&&F.adjacent(d.first,Number(tile.dataset.cell),r.n)){d.moved=true;e.preventDefault();selection=d.first;matchTap(Number(tile.dataset.cell));suppressClickUntil=Date.now()+500}}
 if(pathDrag&&pathDrag.pointer===e.pointerId){const d=pathDrag;if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)>9){d.moved=true;pathTap(d.first,true)}if(d.moved){e.preventDefault();const tile=document.elementFromPoint(e.clientX,e.clientY)?.closest('.path-tile:not(:disabled)');if(tile){const i=Number(tile.dataset.cell);if(i!==d.last){if(pathTap(i,true))d.last=i}}}}
},{passive:false});
document.addEventListener('pointerup',e=>{
 if(fitDrag&&fitDrag.pointer===e.pointerId){const d=fitDrag;fitDrag=null;if(d.moved){d.ghost?.remove();suppressClickUntil=Date.now()+350;const board=$('.fit-surface'),r=ensureRound('encaixe');if(board){const b=board.getBoundingClientRect(),cw=b.width/r.w,ch=b.height/r.h,p=r.pieces.find(t=>t.id===d.id),shape=F.bounds(F.rotate(p.shape,p.rotation));if(e.clientX>=b.left&&e.clientX<=b.right&&e.clientY>=b.top&&e.clientY<=b.bottom){const x=Math.max(0,Math.min(r.w-shape.w,Math.round((e.clientX-b.left-d.width/2)/cw))),y=Math.max(0,Math.min(r.h-shape.h,Math.round((e.clientY-b.top-d.height/2)/ch)));if(!fitTo(d.id,x,y)){selection=d.id;render()}}else{selection=d.id;render()}}}}
 if(matchDrag&&matchDrag.pointer===e.pointerId){if(matchDrag.moved)suppressClickUntil=Date.now()+350;matchDrag=null}
 if(pathDrag&&pathDrag.pointer===e.pointerId){if(pathDrag.moved)suppressClickUntil=Date.now()+350;pathDrag=null}
});
document.addEventListener('pointercancel',()=>{fitDrag?.ghost?.remove();fitDrag=null;pathDrag=null;matchDrag=null});
window.addEventListener('pagehide',save);
render();
