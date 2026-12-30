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
 return '<button class="story-hotspot '+(found?'found':'')+'" data-action="story-step" data-key="'+key+'" style="left:'+x+'%;top:'+y+'%" aria-label="'+label+(found?' (investigado)':'')+'" '+(found?'disabled':'')+'><span class="glass" aria-hidden="true"></span><small>'+label+'</small></button>';
}
function careHotspot(key,label,x,y,prereq=[]){
 const done=A.has(S,key),locked=!done&&!A.all(S,prereq);
 return '<button class="story-hotspot care-pin '+(done?'found':'')+'" data-action="story-step" data-key="'+key+'" style="left:'+x+'%;top:'+y+'%" aria-label="'+label+(done?' (concluído)':'')+'" '+(done||locked?'disabled':'')+'><span aria-hidden="true">'+(done?'✓':locked?'·':'♡')+'</span><small>'+label+'</small></button>';
}
function storyTask(label,key,idx,desc,prereq=[]){
 const done=A.has(S,key),locked=!done&&!A.all(S,prereq);
 return '<button class="story-task '+(done?'done':'')+'" data-action="story-step" data-key="'+key+'" '+(done||locked?'disabled':'')+'>'+pict(idx)+'<span><b>'+label+'</b><small>'+desc+'</small></span><span class="task-check">'+(done?'✓':locked?'·':'›')+'</span></button>';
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
function storyUI(){
 const stage=A.stage(S),ch=A.chapter(S);let visual,side;
 switch(stage){
 case 'search':
  visual=storyFrame('rescue-rain.webp','Varanda de uma casa antiga em uma noite chuvosa. Uma caixa de papelão esconde uma gatinha.',hotspot('bush','Arbustos',15,52)+hotspot('door','Porta',76,40)+hotspot('box','Caixa',37,66), 'rain-scene');
  side=storyCard('De onde veio o miado?',message('A chuva não para. Um miado baixinho vem da varanda. Será que alguém está precisando de ajuda?'),'<div class="story-clues">'+storyMeter(['bush','door','box'],'Pistas exploradas')+'<p>Toque nos lugares destacados para investigar.</p></div>',storyButton('Encontrar a gatinha','start-rescue','',!A.has(S,'box')));
  return storyWrap('O miado na chuva','Capítulo 1 · Resgate','Uma noite que vai mudar tudo.',visual,side);
 case 'rescue':
  visual=storyFrame('rescue-close.webp','Suspiro na varanda, com a caixa de transporte aberta e água próxima.', careHotspot('space','Dar espaço',31,49)+careHotspot('water','Água',66,67,['space'])+careHotspot('carrier','Caixa',84,40,['space','water'])+'<div class="story-effect">'+(A.has(S,'carrier')?'✧ Em segurança':A.has(S,'water')?'♡ Ela se aproximou':'')+'</div>');
  side=storyCard('Vamos ajudar a Suspiro',message('Ela está assustada, com a patinha machucada. Não vamos forçar nada. Vamos ganhar a confiança dela e buscar ajuda profissional.'),storyMeter(['space','water','carrier'],'Confiança')+storyTask('Dar espaço','space','♡','Respeite o ritmo dela.')+storyTask('Oferecer água','water',4,'Deixe a água por perto.',['space'])+storyTask('Preparar a caixa','carrier',6,'Um transporte seguro com manta.',['space','water']),storyButton('Levar à veterinária','transport','',!A.all(S,['space','water','carrier'])));
  return storyWrap('Uma pequena vida','Capítulo 1 · Resgate','Suspiro precisa da sua ajuda.',visual,side);
 case 'clinic':
  visual=storyFrame('clinic.webp','Veterinária cuidando da Suspiro, com curativo limpo na patinha.',careHotspot('check','Avaliação',47,25)+careHotspot('bandage','Curativo',67,63,['check'])+careHotspot('rest','Repouso',25,72,['check','bandage'])+'<div class="story-effect">'+(A.has(S,'bandage')?'♡ Patinha cuidada':'')+'</div>');
  side=storyCard('Primeira consulta',message('A veterinária vai cuidar da Suspiro. Acompanhe a avaliação, o curativo e o plano de repouso.'),storyMeter(['check','bandage','rest'],'Acompanhamento')+storyTask('Acompanhar avaliação','check','✚','A veterinária examina Suspiro.')+storyTask('Acompanhar curativo','bandage','♡','Cuidado feito pela profissional.',['check'])+storyTask('Organizar o repouso','rest',0,'Prepare um local tranquilo.',['check','bandage']),storyButton('Levar ao espaço seguro','return','',!A.all(S,['check','bandage','rest'])));
  return storyWrap('Um lugar seguro','Capítulo 2 · Recuperação','Cuidado profissional e muito carinho.',visual,side);
 case 'recover':
  visual=storyFrame('recovery.webp','Suspiro descansando em uma caminha rosa, com manta, água e alimento.', careHotspot('bed','Caminha',74,70)+careHotspot('food','Água e comida',26,79)+careHotspot('love','Carinho',42,42)+'<div class="story-effect">'+(A.has(S,'love')?'♡ Ronronando':'' )+'</div>');
  side=storyCard('Recuperação da Suspiro',message('Ela já está mais tranquila. Enquanto se recupera em um cantinho temporário, vamos preparar o novo lar.'),storyMeter(['bed','food','love'],'Cuidados de hoje')+storyTask('Preparar a caminha','bed',0,'Um descanso aconchegante.')+storyTask('Disponibilizar água e comida','food',4,'Cuidados essenciais.')+storyTask('Oferecer carinho','love','♡','Se ela quiser interagir.'),storyButton('Preparar o abrigo','prepare-home','',!A.all(S,['bed','food','love'])));
  return storyWrap('Os primeiros ronronados','Capítulo 2 · Recuperação','A Suspiro está em segurança.',visual,side);
 case 'prepare':{
  const r=S.renovation[0],goal=F.nextUpgrade(S,0),pct=F.roomProgress(S,0),ready=A.ready(S);
  visual='<div class="story-shelter">'+scene()+'</div>';
  side=storyCard(ready?'Uma nova pista!':'Transforme o abrigo',message(ready?'O piso e as paredes estão recuperados. Suspiro encontrou pequenas pegadas perto do jardim!':'O kit de limpeza chegou como doação. Limpe a sala e conquiste moedas nos minijogos para recuperar piso e paredes.'),'<div class="story-reno"><div class="story-meter"><div><span>Reforma</span><b>'+pct+'%</b></div>'+progress(pct)+'</div><ul class="story-checklist"><li class="'+(F.cleaningDone(r)?'done':'')+'">'+(F.cleaningDone(r)?'✓':'○')+' Retirar sujeira e limpar manchas</li><li class="'+(r.floor?'done':'')+'">'+(r.floor?'✓':'○')+' Recuperar piso · '+F.upgradeCost('floor',0)+' moedas</li><li class="'+(r.restored?'done':'')+'">'+(r.restored?'✓':'○')+' Consertar paredes · '+F.upgradeCost('walls',0)+' moedas</li></ul>'+(goal&&!ready?'<div class="mission-call"><small>Próximo objetivo</small><b>'+goal.name+'</b>'+goalFunding(goal)+'</div>':'')+'</div>',(ready?storyButton('Explorar o jardim','open-map'):'')+btn(ready?'Personalizar sala':'Continuar reforma','edit',ready?'alt':'','data-tab="repair"')+(!ready?storyGo('Jogar e ganhar moedas','games','gold'):''));
  return storyWrap('O nosso primeiro lar','Capítulo 2 · Reforma','As melhorias aparecem no cenário.',visual,side);
 }
 case 'map':
  visual=worldMap(true);
  side=storyCard('Uma nova pista',message('Suspiro ficou olhando para o jardim. Pequenas pegadas levam à estufa, onde uma visitante pode estar escondida.'),'<div class="map-legend"><span class="open-mark">✓ Abrigo seguro</span><span>◉ Jardim e estufa</span><span class="muted">Sótão · próxima aventura</span></div>',storyButton('Investigar a estufa','visit-garden'));
  return storyWrap('Mapa de resgates','Capítulo 3 · Exploração','Siga as novas pegadas.',visual,side);
 case 'trace':
  visual=storyFrame('garden.webp','Suspiro observa uma gatinha preta escondida perto de um vaso. Pegadas levam à estufa.',hotspot('gate','Portão',43,44)+hotspot('paw','Pegadas',48,70)+hotspot('blanket','Manta',83,71));
  side=storyCard('A visitante da noite',message('A estufa está iluminada. Há uma manta, pegadas e um portão aberto. Investigue o cenário.'),storyMeter(['gate','paw','blanket'],'Pistas descobertas'),storyButton('Conhecer a visitante','meet-furia','',!A.all(S,['gate','paw','blanket'])));
  return storyWrap('A visitante da noite','Capítulo 3 · Mistério','Quem está se escondendo na estufa?',visual,side);
 case 'befriend':
  visual=storyFrame('garden.webp','Fúria observa Suspiro de trás de um vaso.', '<div class="story-effect">'+(A.has(S,'furia-carrier')?'♡ Fúria está segura':A.has(S,'furia-wait')?'♡ Ela se aproximou':'')+'</div>','furia-close');
  side=storyCard('É a Fúria!',message('Fúria é curiosa, mas precisa de tempo. Suspiro observa de longe enquanto você prepara um lugar seguro.'),storyMeter(['furia-space','furia-wait','furia-carrier'],'Confiança')+storyTask('Respeitar o espaço','furia-space','♡','Deixe que ela observe.')+storyTask('Aguardar com calma','furia-wait',7,'Fúria se aproxima quando está pronta.',['furia-space'])+storyTask('Preparar transporte','furia-carrier',6,'Deixe a caixa acolhedora.',['furia-space','furia-wait']),storyButton('Acolher Fúria','bring-furia','',!A.all(S,['furia-space','furia-wait','furia-carrier'])));
  return storyWrap('Dois olhinhos dourados','Capítulo 3 · Resgate','Uma nova chance para Fúria.',visual,side);
 case 'welcome':
  visual=storyFrame('furia-safe.webp','Fúria acolhida em um cantinho seguro.', careHotspot('furia-check','Avaliação',82,24)+careHotspot('furia-bed','Cantinho',66,67)+careHotspot('furia-intro','Apresentação',29,55,['furia-check','furia-bed'])+'<div class="story-effect">'+(A.has(S,'furia-intro')?'♡ Uma nova amizade':'')+'</div>');
  side=storyCard('Bem-vinda, Fúria',message('A nova amiga chegou! Acompanhe a avaliação, prepare o espaço e permita que as duas se conheçam com calma.'),storyMeter(['furia-check','furia-bed','furia-intro'],'Acolhimento')+storyTask('Acompanhar avaliação','furia-check','✚','Profissional avalia Fúria.')+storyTask('Preparar espaço tranquilo','furia-bed',6,'Cada gatinha tem seu cantinho.')+storyTask('Apresentar as duas','furia-intro','♡','Um encontro gradual.',['furia-check','furia-bed']),storyButton('Celebrar o recomeço','finish-story','',!A.all(S,['furia-check','furia-bed','furia-intro'])));
  return storyWrap('Bem-vinda ao lar','Capítulo 3 · Acolhimento','O abrigo cresceu em carinho.',visual,side);
 default:
  visual=storyFrame('duo.webp','Suspiro e Fúria juntas, confortáveis no abrigo restaurado.');
  side=storyCard('Duas amigas, um lar',message('Você resgatou Suspiro, recuperou o abrigo e acolheu Fúria. Agora elas podem brincar, descansar e descobrir novos momentos juntas.'),'<div class="completed-celebration"><span>♥</span><b>3 capítulos concluídos</b><p>Continue personalizando, jogando e descobrindo fotos para o diário.</p></div>',storyGo('Visitar as gatinhas','home')+storyGo('Abrir diário','album','alt')+storyGo('Ver mapa','map','alt small'));
  return storyWrap('Duas amigas, um lar','História · Etapa concluída','A aventura continua no seu abrigo.',visual,side);
 }
}
function worldMap(active=false){
 const pin=(name,x,y,attrs,cls='')=>'<button class="map-pin '+cls+'" style="left:'+x+'%;top:'+y+'%" '+attrs+'>'+name+'</button>';
 return storyFrame('map.webp','Mapa ilustrado do abrigo, jardim, sótão e estufa.',pin('Sótão',31,26,'disabled','locked-pin')+pin('Estufa',76,29,active?'data-action="story-step" data-key="visit-garden"':'data-action="go" data-page="story"','current-pin')+pin('Jardim',61,52,active?'data-action="story-step" data-key="visit-garden"':'data-action="go" data-page="story"')+pin('Abrigo',77,72,'data-action="go" data-page="home"','open-pin'),'map-frame')
}
function mapUI(){return '<section class="story-screen">'+storyStageHead('Mapa de resgates','Exploração','Conheça os lugares descobertos.')+'<div class="story-layout">'+worldMap(false)+storyCard('Nosso cantinho','O abrigo e a estufa fazem parte da primeira aventura. O sótão será aberto na próxima etapa da história.','<div class="map-legend"><span>✓ Abrigo</span><span>✓ Jardim</span><span>✓ Estufa</span><span class="muted">Sótão · em desenvolvimento</span></div>',storyGo('Voltar à aventura','story')+storyGo('Ir ao abrigo','home','alt'))+'</div></section>'}
function chaptersUI(){
 const stage=S.story.stage;
 return '<section class="screen story-list-screen"><div class="page-title"><button class="back" data-action="go" data-page="story" aria-label="Voltar">‹</button><h1>A Casa dos Recomeços</h1><span></span></div><div class="chapter-list">'+A.CHAPTERS.map((c,i)=>{const done=i<3&&stage>=c.end,current=i<3&&stage>=c.start&&stage<c.end,waiting=i>=3;return '<article class="chapter-entry '+(done?'complete':current?'current':'')+'"><div class="chapter-number">'+(done?'✓':i+1)+'</div><div><h2>'+c.name+'</h2><p>'+c.desc+'</p><small>'+(waiting?'Em desenvolvimento':done?'Concluído':current?'Em andamento':'Ainda não descoberto')+'</small></div>'+(current?storyGo('Continuar','story','small'):'')+'</article>'}).join('')+'</div></section>';
}
function runStoryAction(key){
 const old=S.story.stage,res=A.act(S,key);if(!res.ok){notify(res.text);return}
 lastStoryText=res.text;
 if(S.story.stage!==old){lastStoryText='';if(S.story.stage===4)room=0;save();render();window.scrollTo({top:0,behavior:'instant'});notify(res.text)}else{save();render();notify(res.text)}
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
 const r=S.renovation[room],goal=F.nextUpgrade(S,room),pct=F.roomProgress(S,room);
 return '<section class="home"><div class="home-info"><div><h2>'+(S.furia?'Um lar para as duas':'O cantinho da Suspiro')+'</h2><p>'+roomNames[room]+' · '+pct+'% restaurado</p></div>'+(S.story.stage>=5?storyGo('Mapa','map','small alt'):'')+'</div><div class="shelter-layout">'+scene()+'<aside class="shelter-side">'+storyQuestCard()+'<div class="reno-card"><h2>'+(goal?goal.name:'Deixe o lar do seu jeito')+'</h2><p>'+(goal?goal.desc:'Escolha cores e mova os móveis livremente.')+'</p>'+progress(pct)+(goal?goalFunding(goal):'')+'<div class="shelter-actions">'+btn(goal?'Continuar reforma':'Personalizar cores','edit','','data-tab="repair"')+btn('Decorar e mover móveis','edit','alt','data-tab="furniture"')+storyGo('Jogar e ganhar moedas','games','gold')+'</div></div>'+(r.restored?carePanel():'<div class="reno-card safe-note"><b>♡ Gatinhas em segurança</b><p>Enquanto você reforma, elas descansam em um espaço separado. Conclua o piso e as paredes para interagir aqui.</p></div>')+dailyCard()+'</aside></div></section>';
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
