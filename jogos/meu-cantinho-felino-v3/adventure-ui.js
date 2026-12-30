/* Story renderer. Logic remains in adventure.js; no fake controls. */
'use strict';
const A=window.Adventure;
let catFocus='suspiro',lastStoryText='',pendingCatMotion=null;
const storyAssets='story/';
const storyButton=(label,key,cls='',disabled=false)=>btn(label,'story-step',cls,'data-key="'+key+'" '+(disabled?'disabled':''));
const storyGo=(label,to,cls='')=>btn(label,'go',cls,'data-page="'+to+'"');
const catName=c=>c==='furia'?'Fúria':'Suspiro';
const pict=(idx)=>typeof idx==='number'?art(idx):'<span class="task-symbol" aria-hidden="true">'+idx+'</span>';
function storyStageHead(title,kicker,description){
 return '<div class="chapter-head"><div><small>'+kicker+'</small><h1>'+title+'</h1><p>'+description+'</p></div><button class="chapter-book" data-action="go" data-page="chapters" aria-label="Ver capítulos"><span aria-hidden="true">▤</span> Capítulos</button></div>';
}
function storyFrame(file,alt,extra='',cls=''){
 return '<div class="story-frame '+cls+'"><img class="story-image" src="'+storyAssets+file+'" alt="'+alt+'" draggable="false">'+extra+'</div>';
}
function hotspot(key,label,x,y){
 const found=A.has(S,key);
 if(found)return '';
 return '<button class="story-discovery" data-action="story-step" data-key="'+key+'" style="--tx:'+x+'%;--ty:'+y+'%" aria-label="Investigar '+label+'"><span aria-hidden="true"></span><small>'+label+'</small></button>';
}
function storyMeter(keys,label='Progresso'){
 const n=keys.filter(k=>A.has(S,k)).length;
 return '<div class="story-meter"><div><span>'+label+'</span><b>'+n+'/'+keys.length+'</b></div>'+progress(n/keys.length*100)+'</div>';
}
function storyCard(title,body,content,foot=''){
 return '<aside class="story-panel"><h2>'+title+'</h2><p class="story-dialog">'+body+'</p>'+content+(foot?'<div class="story-footer">'+foot+'</div>':'')+'</aside>';
}
function storyWrap(title,kicker,description,visual,side){
 const chapter=A.chapter(S);
 return '<section class="story-screen">'+storyStageHead(title,kicker,description)+'<div class="chapter-trail" aria-label="Capítulo '+chapter+' de 3">'+A.CHAPTERS.slice(0,3).map((c,i)=>'<div class="'+(S.story.stage>=c.end?'complete':i+1===chapter?'current':'')+'"><span>'+(S.story.stage>=c.end?'✓':i+1)+'</span><small>'+c.name+'</small></div>').join('')+'</div><div class="story-layout">'+visual+side+'</div></section>';
}
function message(fallback){return lastStoryText||fallback}
/* Single interactive canvas; captions and progress are part of the scene. */
function liveHud(title,kicker,done,total,meter='Progresso'){
 return '<div class="live-hud"><div><small>'+kicker+'</small><h1>'+title+'</h1></div><div class="live-status"><span>'+meter+' '+(total===100?done+'%':done+'/'+total)+'</span>'+progress(total?100*done/total:100)+'</div></div>';
}
function liveCaption(prompt){
 return '<div class="live-caption"><span class="live-instruction" role="status" aria-live="polite">'+prompt+'</span><button class="live-help" data-action="scene-hint" aria-label="Mostrar dica" title="Mostrar dica">?</button></div>';
}
function liveStory(title,kicker,file,alt,extra,prompt,done,total,opts={}){
 const ratio=opts.portrait?'0.75':'1.7854';
 return '<section class="live-story"><div class="live-stage '+(opts.portrait?'portrait-stage':'')+'" style="--ratio:'+ratio+'"><img class="live-image" src="'+storyAssets+file+'" alt="'+alt+'" draggable="false">'+liveHud(title,kicker,done,total,opts.meter)+extra+liveCaption(prompt)+'</div><button class="live-chapters" data-action="go" data-page="chapters">▤ Capítulos da história</button></section>';
}
function storyUI(){
 const stage=A.stage(S);
 if(CARE_SCENES[stage])return careSceneUI(stage);
 switch(stage){
 case 'search':{
  const found=A.has(S,'box'),keys=['bush','door','box'];
  const extra=found?stageTarget(tapStep('start-rescue','Caixa com a gatinha',[37,66,34,28]),'story-step'):hotspot('bush','Arbustos',15,52)+hotspot('door','Porta',76,40)+hotspot('box','Caixa',37,66);
  return liveStory('O miado na chuva','Capítulo 1 · Resgate','rescue-rain.webp','Varanda durante a chuva. Procure uma gatinha escondida.',extra,found?'Encontramos uma gatinha! Toque na caixa para se aproximar.':message('Um miado na chuva… explore a varanda e procure de onde vem.'),keys.filter(k=>A.has(S,k)).length,3,{portrait:true,meter:'Pistas'});
 }
 case 'prepare':{
  room=0;
  const r=S.renovation[0],goal=F.nextUpgrade(S,0),pct=F.roomProgress(S,0),ready=A.ready(S);
  let prompt='',extra='';
  if(ready){prompt='A casa está segura! Toque na janela para seguir as pegadas do jardim.';extra=stageTarget(tapStep('open-map','Janela para o jardim',[33,34,37,34]),'story-step')}
  else if(goal?.stage==='clear')prompt='Toque nos objetos espalhados pelo chão para retirar a bagunça ('+r.cleaned.length+'/4).';
  else if(goal?.stage==='scrub')prompt='Esfregue cada mancha com o dedo ou mouse até desaparecer.';
  else if(goal&&['kit','floor','walls'].includes(goal.stage)){
   const missing=Math.max(0,goal.cost-S.coins),at=goal.stage==='walls'?[59,31,64,34]:[51,77,70,26];
   prompt=missing?'Faltam '+missing+' moedas para '+goal.name.toLowerCase()+'. Jogue para conquistar moedas.':goal.name+' · '+goal.cost+' moedas. Toque na '+(goal.stage==='walls'?'parede':'área do piso')+' para reformar.';
   extra='<button class="scene-target tap-zone renovation-target" style="'+atStyle(at)+'" data-action="'+(missing?'games':'buy-upgrade')+'" data-stage="'+goal.stage+'" aria-label="'+(missing?'Jogar e ganhar moedas':goal.name)+'"><span class="scene-glimmer"></span><span class="reno-scene-label">'+(missing?'Jogar · + moedas':goal.name+' · '+money(goal.cost))+'</span></button>';
  }
  const overlays=liveHud('O nosso primeiro lar','Capítulo 2 · Reforma',pct,100,'Reforma')+extra+liveCaption(prompt);
  return '<section class="live-story live-shelter"><div class="story-shelter">'+scene(false,overlays)+'</div><button class="live-chapters" data-action="go" data-page="chapters">▤ Capítulos da história</button></section>';
 }
 case 'map':
  return liveStory('Mapa de resgates','Capítulo 3 · Exploração','map.webp','Mapa ilustrado do abrigo, do jardim e da estufa.',stageTarget(tapStep('visit-garden','Estufa iluminada',[76,29,32,28]),'story-step'),'Siga as pegadas de Suspiro. Toque na estufa iluminada.',0,1,{portrait:true,meter:'Descoberta'});
 case 'trace':{
  const keys=['gate','paw','blanket'],found=keys.filter(k=>A.has(S,k)).length;
  const extra=found===3?stageTarget(tapStep('meet-furia','Fúria atrás do vaso',[76,50,28,35]),'story-step'):hotspot('gate','Portão',43,43)+hotspot('paw','Pegadas',46,76)+hotspot('blanket','Manta',85,78);
  return liveStory('A visitante da noite','Capítulo 3 · Mistério','wide-furia-0.webp','Suspiro observa uma gatinha preta escondida perto de um vaso.',extra,found===3?'Dois olhinhos dourados! Toque na gatinha atrás do vaso.':message('Explore o portão, as pegadas e a manta no jardim.'),found,3,{meter:'Pistas'});
 }
 default:
  return liveStory('Duas amigas, um lar','História · 3 capítulos concluídos','duo.webp','Suspiro e Fúria juntas no abrigo restaurado.','<button class="scene-target tap-zone" data-action="go" data-page="home" aria-label="Visitar as gatinhas" style="left:50%;top:56%;width:76%;height:45%"><span class="scene-glimmer"></span></button>','Vocês construíram um lar! Toque nas duas para visitar o abrigo.',3,3,{portrait:true,meter:'Capítulos'});
 }
}
function worldMap(active=false){
 const pin=(name,x,y,attrs,cls='')=>'<button class="map-pin '+cls+'" style="left:'+x+'%;top:'+y+'%" '+attrs+'>'+name+'</button>';
 return storyFrame('map.webp','Mapa ilustrado do abrigo, jardim, sótão e estufa.',pin('Sótão',31,26,'disabled','locked-pin')+pin('Estufa',76,29,active?'data-action="story-step" data-key="visit-garden"':'data-action="go" data-page="story"','current-pin')+pin('Jardim',61,52,active?'data-action="story-step" data-key="visit-garden"':'data-action="go" data-page="story"')+pin('Abrigo',77,72,'data-action="go" data-page="home"','open-pin'),'map-frame')
}
function mapUI(){return liveStory('Mapa de resgates','Exploração','map.webp','Mapa do abrigo, jardim e estufa.','<button class="scene-target tap-zone" data-action="go" data-page="home" aria-label="Visitar abrigo" style="left:77%;top:72%;width:32%;height:26%"><span class="scene-glimmer"></span></button><button class="scene-target tap-zone" data-action="go" data-page="story" aria-label="Continuar aventura na estufa" style="left:76%;top:29%;width:32%;height:25%"><span class="scene-glimmer"></span></button>','Toque no abrigo para visitar as gatinhas ou na estufa para continuar a história.',Math.min(3,A.chapter(S)),3,{portrait:true,meter:'Capítulos'})}
function chaptersUI(){
 const stage=S.story.stage;
 return '<section class="screen story-list-screen"><div class="page-title"><button class="back" data-action="go" data-page="story" aria-label="Voltar">‹</button><h1>A Casa dos Recomeços</h1><span></span></div><div class="chapter-list">'+A.CHAPTERS.map((c,i)=>{const done=i<3&&stage>=c.end,current=i<3&&stage>=c.start&&stage<c.end,waiting=i>=3;return '<article class="chapter-entry '+(done?'complete':current?'current':'')+'"><div class="chapter-number">'+(done?'✓':i+1)+'</div><div><h2>'+c.name+'</h2><p>'+c.desc+'</p><small>'+(waiting?'Em desenvolvimento':done?'Concluído':current?'Em andamento':'Ainda não descoberto')+'</small></div>'+(current?storyGo('Continuar','story','small'):'')+'</article>'}).join('')+'</div></section>';
}
function runStoryAction(key){
 const old=S.story.stage,res=A.act(S,key);if(!res.ok){notify(res.text);return}
 lastStoryText=res.text;
 if(S.story.stage!==old){lastStoryText='';if(S.story.stage===4)room=0;save();render();window.scrollTo({top:0,behavior:'instant'});notify(res.text)}else{save();render();if(!CARE_SCENES[A.stage(S)])notify(res.text)}
}
function storyQuestCard(){
 const stage=A.stage(S);
 if(stage==='complete')return '<div class="quest-card done"><span class="quest-book">♥</span><div><small>História</small><b>Duas amigas, um lar</b><p>3 capítulos concluídos</p></div>'+storyGo('Diário','album','small alt')+'</div>';
 const label=stage==='prepare'?(A.ready(S)?'Seguir as pegadas':'Prepare um lar seguro'):A.CHAPTERS[A.chapter(S)-1].name;
 return '<div class="quest-card"><span class="quest-book">▤</span><div><small>Capítulo '+A.chapter(S)+'</small><b>'+label+'</b><p>'+(stage==='prepare'?(A.ready(S)?'A estufa está à espera.':'Conquiste moedas para recuperar o abrigo.'):'Continue a história das gatinhas.')+'</p></div>'+storyGo('Continuar','story','small')+'</div>';
}
function dailyCard(){
 const d=A.daily(S),done=d.care.length>=2&&d.won&&d.photo;
 return '<div class="daily-card"><div class="daily-heading"><h2>Hoje no abrigo</h2><span>+'+40+' '+coin()+'</span></div><ul><li class="'+(d.care.length>=2?'done':'')+'"><span>'+(d.care.length>=2?'✓':'○')+'</span> Interagir com as gatinhas <b>'+Math.min(2,d.care.length)+'/2</b></li><li class="'+(d.won?'done':'')+'"><span>'+(d.won?'✓':'○')+'</span> Vencer um desafio <b>'+(d.won?'1/1':'0/1')+'</b></li><li class="'+(d.photo?'done':'')+'"><span>'+(d.photo?'✓':'○')+'</span> Registrar um momento <b>'+(d.photo?'1/1':'0/1')+'</b></li></ul>'+btn(d.claimed?'Presente recebido':'Receber presente','claim-daily','small '+(done?'gold':'alt'),d.claimed||!done?'disabled':'')+'<small>Objetivos opcionais, sem perder progresso se você não jogar.</small></div>'
}
function carePanel(){
 if(!A.available(S,'suspiro'))return '';
 if(catFocus==='furia'&&!A.available(S,'furia'))catFocus='suspiro';
 const c=catFocus,kind=S.story.behavior[c],labels={pet:'Carinho',play:'Brincar',food:'Alimentar',rest:'Descansar',climb:'Escalar'};
 const actions=[['pet','♡'],['play',3],['food',4],['rest',0],['climb',1]];
 const placeClimb= ['tower','bridge'].some(id=>F.getPlacement(S,id)?.room===room);
 return '<div class="care-card"><div class="care-header"><div><h2>Hora do carinho</h2><p>Escolha uma gatinha e interaja.</p></div>'+storyGo('Diário','album','small alt')+'</div><div class="care-tabs">'+['suspiro','furia'].filter(x=>A.available(S,x)).map(x=>'<button data-action="focus-cat" data-cat="'+x+'" class="'+(x===c?'active':'')+'">'+cat(x==='furia'?2:0)+'<b>'+catName(x)+'</b></button>').join('')+'</div><div class="care-bond"><span>♡ Vínculo com '+catName(c)+'</span><b>'+S.story.bond[c]+'%</b></div>'+progress(S.story.bond[c])+'<div class="care-actions">'+actions.map(([a,i])=>'<button data-action="cat-act" data-cat="'+c+'" data-kind="'+a+'" class="'+(kind===a?'active':'')+'" '+(a==='climb'&&!placeClimb?'disabled title="Compre e posicione um arranhador ou ponte"':'')+'>'+pict(i)+'<b>'+labels[a]+'</b></button>').join('')+'</div><div class="care-photo"><span>'+catName(c)+' · '+labels[kind]+'</span>'+btn('▣ Fotografar','cat-photo','small alt','data-cat="'+c+'"')+'</div></div>';
}
function photoArt(m){
 if(S.story.photos?.[m.id])return '<img src="'+S.story.photos[m.id]+'" alt="">';
 if(m.img)return '<img src="'+storyAssets+m.img+'" alt="">';
 if(m.id==='duo')return '<img src="'+storyAssets+'duo.webp" alt="">';
 if(m.id==='home')return '<img src="../meu-cantinho-felino-v2/assets/salas.webp" alt="">';
 return '<div class="album-cat">'+cat(m.cat)+'</div>';
}
function albumUI(){
 const unlocked=A.MOMENTS.filter(m=>S.story.moments.includes(m.id)).length;
 return '<section class="screen album-screen"><div class="page-title"><button class="back" data-action="home" aria-label="Voltar">‹</button><h1>Diário de Patinhas</h1><span></span></div><div class="album-heading"><b>♡ '+unlocked+' de '+A.MOMENTS.length+' momentos</b>'+progress(unlocked/A.MOMENTS.length*100)+'<p>Reviva as descobertas da história e fotografe novas brincadeiras, sonecas e refeições no abrigo.</p></div><div class="album-grid">'+A.MOMENTS.map(m=>{const ok=S.story.moments.includes(m.id);return '<article class="photo-card '+(ok?'':'undiscovered')+'">'+(ok?photoArt(m):'<div class="photo-mystery"><span>?</span></div>')+'<b>'+(ok?m.name:'A descobrir')+'</b><small>'+(ok?'♡ Memória guardada':m.kind==='story'?'Avance na história':'Fotografe no abrigo')+'</small></article>'}).join('')+'</div>'+dailyCard()+'</section>'
}
function catsUI(){
 return '<section class="screen"><div class="page-title"><h1>Nossas gatinhas</h1>'+storyGo('Diário','album','small alt')+'</div>'+['suspiro','furia'].map((c,i)=>{const available=A.available(S,c);return '<article class="story-card '+(available?'':'locked')+'">'+cat(i?2:0)+'<div><h2>'+catName(c)+'</h2><p>'+(available?(i?'Calma e companheira, adora observar tudo do alto.':'Curiosa, delicada e cheia de imaginação.'):(i?'Uma visitante misteriosa aguarda no jardim.':'Encontre Suspiro na primeira aventura.'))+'</p>'+(available?'<small>♡ Vínculo: '+S.story.bond[c]+'%</small>'+progress(S.story.bond[c])+btn('Interagir','visit-cat','small','data-cat="'+c+'"'):storyGo('Continuar história','story','small alt'))+'</div></article>'}).join('')+'<div class="actions">'+storyGo('Meu Diário de Patinhas','album','alt')+'</div>'+dailyCard()+'</section>'
}
function homeUI(){
 const r=S.renovation[room],pct=F.roomProgress(S,room),goal=F.nextUpgrade(S,room);
 const activeCat=A.available(S,catFocus)?catFocus:'suspiro';
 const instruction=r.restored?'Toque nas gatinhas para fazer carinho; toque nos móveis para interagir.':goal?.stage==='clear'?'Toque na bagunça para removê-la.':goal?.stage==='scrub'?'Esfregue as manchas do chão.':'Recupere este cômodo para acolher as gatinhas.';
 const actions='<div class="home-scene-tools"><button data-action="room-prev" aria-label="Sala anterior" '+(room===0?'disabled':'')+'>‹</button><button data-action="room-next" aria-label="Próxima sala">＋</button><button data-action="edit" data-tab="repair" aria-label="Reforma e cores">✧ Reforma</button><button data-action="edit" data-tab="furniture" aria-label="Decorar e mover móveis">Decorar</button>'+(r.restored?'<button data-action="cat-photo" data-cat="'+activeCat+'" aria-label="Fotografar '+catName(activeCat)+'">▣ Foto</button>':'')+'</div>';
 const overlays=liveHud(S.furia?'Um lar para as duas':'O cantinho da Suspiro',roomNames[room],pct,100,'Reforma')+actions+liveCaption(instruction);
 return '<section class="live-story live-shelter home-live"><div class="story-shelter">'+scene(false,overlays)+'</div><div class="home-scene-links">'+storyGo('Continuar história','story','small')+storyGo('Diário e tarefas','album','small alt')+(S.story.stage>=5?storyGo('Mapa','map','small alt'):'')+'</div></section>';
}
function catPosition(c){
 const kind=S.story.behavior[c],get=id=>{const p=F.getPlacement(S,id);return p?.room===room?p:null};
 let x=c==='furia'?75:35,y=c==='furia'?67:73,pose=c==='furia'?2:0,sprite=null;
 const bed=get(c==='suspiro'?'bed':'basket')||(c==='suspiro'?get('basket'):null),tower=get('tower')||get('bridge'),toy=get('yarn')||get('mouse')||get('wand'),bowls=get('bowls');
 if(kind==='rest'){if(bed){x=bed.x;y=bed.y-8*bed.scale}if(c==='furia')pose=3;else sprite='suspiro-rest'}
 if(kind==='play'){if(toy){x=toy.x+(c==='furia'?10:-10);y=toy.y-7}else{x=c==='furia'?70:30;y=82}if(c==='furia')sprite='furia-play';else pose=1}
 if(kind==='food'){if(bowls){x=bowls.x+(c==='furia'?12:-12);y=bowls.y-11}else{y=83}sprite=c+'-food'}
 if(kind==='climb'&&tower){x=tower.x;y=tower.y-(get('tower')?18:0)*tower.scale;pose=c==='furia'?2:0}
 x=Math.max(15,Math.min(85,x));y=Math.max(26,Math.min(87,y));
 // Keep both characters visible: when they approach the same object, the second
 // takes a neighbouring spot rather than covering the first.
 if(c==='furia'&&A.available(S,'suspiro')){
  const first=catPosition('suspiro');
  if(Math.abs(x-first.x)<33&&Math.abs(y-first.y)<17){
   const candidates=[first.x-34,first.x+34].filter(v=>v>=15&&v<=85);
   if(candidates.length)x=candidates.reduce((a,b)=>Math.abs(a-x)<Math.abs(b-x)?a:b);
   else y=first.y>64?first.y-19:first.y+19;
  }
 }
 return {x,y,pose,sprite};
}
function sceneCatsV3(){
 if(!S.renovation[room].restored)return '';
 return ['suspiro','furia'].filter(c=>A.available(S,c)).map(c=>{const p=catPosition(c);return '<button class="cat-character '+(c==='furia'?'other':'')+' behavior-'+S.story.behavior[c]+'" data-action="pet" data-cat="'+c+'" aria-label="Dar carinho em '+catName(c)+'" style="left:'+p.x+'%;top:'+p.y+'%">'+(p.sprite?'<img class="extra-cat" src="story/'+p.sprite+'.webp" alt="" draggable="false">':cat(p.pose))+'<span class="name-tag">'+catName(c)+'</span></button>'}).join('')
}
function performCat(c,kind){
 if(!A.available(S,c))return;
 if(!S.renovation[room].restored){notify('Conclua a reforma para interagir no cômodo.');return}
 if(kind==='climb'&&!['tower','bridge'].some(id=>F.getPlacement(S,id)?.room===room)){notify('Posicione um arranhador ou uma ponte primeiro.');return}
 const before=catPosition(c),result=A.interact(S,c,kind);if(!result.ok)return;catFocus=c;S.affection=S.story.bond.suspiro;save();render();
 const after=catPosition(c),el=document.querySelector('.cat-character[data-cat="'+c+'"]'),sceneEl=document.querySelector('.scene');
 if(el&&sceneEl){
  const b=sceneEl.getBoundingClientRect(),dx=(before.x-after.x)*b.width/100,dy=(before.y-after.y)*b.height/100;
  if(el.animate&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches)el.animate([{translate:dx+'px '+dy+'px'},{translate:(dx*.45)+'px '+(dy*.45-12)+'px',offset:.55},{translate:'0 0'}],{duration:600,easing:'ease-in-out'});
  el.insertAdjacentHTML('beforeend','<span class="heart-pop">♡</span>');setTimeout(()=>el.querySelector('.heart-pop')?.remove(),1350)
 }
 const responses={pet:'ronronou!',play:'adorou a brincadeira!',food:'foi até o comedouro.',rest:'encontrou um cantinho para descansar.',climb:'subiu para observar tudo!'};
 notify(catName(c)+' '+responses[kind]);
}
// Compose a real keepsake of the current personalized room (same-origin artwork).
const photoImageCache=new Map();
function photoImage(src){
 if(!photoImageCache.has(src))photoImageCache.set(src,new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=src}));
 return photoImageCache.get(src);
}
async function takeCatPhoto(c){
 if(!A.available(S,c)||!S.renovation[room].restored)return;
 const kind=S.story.behavior[c],key=c+'-'+kind,sceneRoom=room;
 if(!A.MOMENTS.some(m=>m.id===key)){notify('Interaja com a gatinha para descobrir um momento.');return}
 const config={...S.renovation[sceneRoom]},items=S.owned.map(id=>({item:F.byId(id),p:F.getPlacement(S,id)})).filter(v=>v.p?.room===sceneRoom),cats=['suspiro','furia'].filter(v=>A.available(S,v)).map(v=>({c:v,...catPosition(v)}));
 const newly=A.photo(S,c);save();
 try{
  const canvas=document.createElement('canvas');canvas.width=450;canvas.height=600;const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height,base='../meu-cantinho-felino-v2/assets/';
  const img=await photoImage(base+(config.paint==='original'?'salas.webp':'salas-'+config.paint+'.webp'));
  ctx.drawImage(img,img.width/2*sceneRoom,0,img.width/2,img.height,0,0,w,h);
  const objects=await photoImage(base+'objetos.webp'),ow=objects.width/3,oh=objects.height/3;
  for(const {item,p} of items.sort((a,b)=>a.p.y-b.p.y)){const dim=w*item.size*p.scale/100;ctx.save();ctx.translate(w*p.x/100,h*p.y/100);ctx.scale(p.flip?-1:1,1);ctx.drawImage(objects,(item.art%3)*ow,Math.floor(item.art/3)*oh,ow,oh,-dim/2,-dim/2,dim,dim);ctx.restore()}
  const atlas=await photoImage(base+'gatinhas.webp');
  for(const p of cats.sort((a,b)=>a.y-b.y)){if(p.sprite){const im=await photoImage('story/'+p.sprite+'.webp'),dim=w*.39;ctx.drawImage(im,p.x*w/100-dim/2,p.y*h/100-dim/2,dim,dim)}else{const cw=atlas.width/2,ch=atlas.height/2,dw=w*.64,dh=dw*ch/cw;ctx.drawImage(atlas,(p.pose%2)*cw,Math.floor(p.pose/2)*ch,cw,ch,p.x*w/100-dw/2,p.y*h/100-dh/2,dw,dh)}}
  const photo=canvas.toDataURL('image/webp',.77);if(photo.startsWith('data:image/webp;base64,')&&photo.length<240000)S.story.photos[key]=photo;
  save();
 }catch(err){/* The memory still unlocks if the browser cannot produce a canvas image. */}
 render();notify(newly?'Nova foto guardada no Diário de Patinhas!':'Foto atualizada no Diário de Patinhas!');
}
