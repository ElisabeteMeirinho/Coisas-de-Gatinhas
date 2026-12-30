/* One meaningful interaction at a time. Pointer, touch and keyboard use the same action. */
'use strict';
const CARE_SCENES={
 rescue:{
  title:'Uma pequena vida',kicker:'Capítulo 1 · Resgate',description:'Suspiro precisa da sua ajuda.',body:'Ela está assustada. Conquiste a confiança dela no ritmo dela.',meter:'Confiança da Suspiro',finish:['Levar à veterinária','transport'],
  file:'rescue-close.webp',alt:'Suspiro na varanda, perto da caixa de transporte.',
  steps:[
   {key:'space',type:'wait',title:'Deixe-a se acalmar',desc:'Fique por perto, sem tentar pegá-la. Dê um momento para ela perceber que está segura.',button:'Aguardar um pouquinho',label:'Espere com calma…',time:1800},
   {key:'water',type:'drag',title:'Ofereça água',desc:'Leve a tigelinha para o chão, perto da Suspiro. Ela pode se aproximar quando quiser.',tool:'Tigela de água',icon:'water',target:'Chão perto da Suspiro',x:58,y:65,w:40,h:24,hint:'Arraste a água para perto dela, ou toque na tigela e depois no chão.'},
   {key:'carrier',type:'drag',title:'Um lugar para se proteger',desc:'Coloque a manta dentro da caixa de transporte. Então deixe a Suspiro escolher entrar.',tool:'Manta macia',icon:'blanket',target:'Interior da caixa de transporte',x:82,y:45,w:36,h:37,hint:'Arraste a manta até a caixa, ou toque na manta e depois na caixa.'}
  ],done:['Ela está segura!','Suspiro entrou na caixa por vontade própria. Agora é hora de buscar a ajuda da veterinária.']
 },
 clinic:{
  title:'Um lugar seguro',kicker:'Capítulo 2 · Recuperação',description:'Cuidado profissional e muito carinho.',body:'A veterinária está cuidando da Suspiro.',meter:'Acompanhamento',finish:['Levar ao espaço seguro','return'],file:'clinic.webp',alt:'Veterinária e Suspiro durante a consulta.',
  steps:[
   {key:'check',type:'tap',title:'A primeira consulta',desc:'Acompanhe a veterinária enquanto ela examina a Suspiro.',target:'Veterinária examinando Suspiro',x:47,y:35,w:70,h:40,hint:'Toque na área da consulta.'},
   {key:'bandage',type:'wait',title:'A patinha precisa de cuidados',desc:'Acompanhe a profissional durante o curativo.',button:'Acompanhar curativo',label:'A veterinária está cuidando dela…',time:1900},
   {key:'rest',type:'wait',title:'Hora de repousar',desc:'A veterinária orientou um cantinho tranquilo para a recuperação.',button:'Preparar o repouso',label:'Preparando um lugar calmo…',time:1350}
  ],done:['Consulta concluída','A Suspiro está mais tranquila. Vamos levá-la para descansar.']
 },
 recover:{
  title:'Os primeiros ronronados',kicker:'Capítulo 2 · Recuperação',description:'A Suspiro está em segurança.',body:'Um lugar temporário, quentinho e protegido.',meter:'Bem-estar da Suspiro',finish:['Preparar o abrigo','prepare-home'],file:'recovery.webp',alt:'Suspiro descansando em sua caminha.',
  steps:[
   {key:'bed',type:'tap',title:'Um sono aconchegante',desc:'Arrume a caminha para que a Suspiro possa descansar.',target:'Caminha da Suspiro',x:67,y:67,w:55,h:35,hint:'Toque na caminha para ajeitar o cantinho.'},
   {key:'food',type:'tap',title:'Hora de se alimentar',desc:'Deixe água fresca e alimento disponíveis.',target:'Água e comida',x:28,y:78,w:42,h:35,hint:'Toque nos potinhos.'},
   {key:'love',type:'tap',title:'Um carinho de cada vez',desc:'A Suspiro já está mais confiante. Ofereça carinho, respeitando seu espaço.',target:'Suspiro',x:46,y:44,w:55,h:40,hint:'Toque suavemente na gatinha.'}
  ],done:['Os primeiros ronronados','Ela está segura e recebendo os cuidados necessários. Vamos transformar o abrigo em seu novo lar.']
 },
 befriend:{
  title:'Dois olhinhos dourados',kicker:'Capítulo 3 · Resgate',description:'Uma nova chance para Fúria.',body:'A Fúria observa de longe.',meter:'Confiança da Fúria',finish:['Acolher Fúria','bring-furia'],file:'garden.webp',alt:'Fúria observa Suspiro no jardim.',cls:'furia-close',
  steps:[
   {key:'furia-space',type:'wait',title:'É a Fúria!',desc:'Dê espaço à gatinha. Não tente pegá-la.',button:'Esperar com calma',label:'Dando espaço à Fúria…',time:1500},
   {key:'furia-wait',type:'wait',title:'Ela está se aproximando',desc:'Fique por perto enquanto Fúria observa a Suspiro.',button:'Continuar por perto',label:'Esperando a Fúria se sentir segura…',time:1700},
   {key:'furia-carrier',type:'wait',title:'Prepare um transporte seguro',desc:'Deixe uma caixa acolhedora pronta para Fúria entrar por vontade própria.',button:'Preparar a caixa',label:'Preparando a caixa…',time:1300}
  ],done:['Fúria confiou em você!','A nova amiga está segura. É hora de acolhê-la.']
 },
 welcome:{
  title:'Bem-vinda ao lar',kicker:'Capítulo 3 · Acolhimento',description:'O abrigo cresceu em carinho.',body:'A nova amiga chegou!',meter:'Acolhimento',finish:['Celebrar o recomeço','finish-story'],file:'furia-safe.webp',alt:'Fúria em um cantinho seguro.',
  steps:[
   {key:'furia-check',type:'wait',title:'Primeiros cuidados',desc:'Acompanhe a avaliação profissional de Fúria antes de apresentá-la à Suspiro.',button:'Acompanhar avaliação',label:'A veterinária está avaliando a Fúria…',time:1500},
   {key:'furia-bed',type:'tap',title:'Um cantinho só dela',desc:'Prepare um lugar tranquilo, separado do cantinho da Suspiro.',target:'Caminha da Fúria',x:64,y:68,w:55,h:38,hint:'Toque no cantinho para prepará-lo.'},
   {key:'furia-intro',type:'wait',title:'Uma amizade que começa',desc:'Deixe as duas se conhecerem de longe, sem pressa.',button:'Permitir um encontro gradual',label:'Deixando as duas se conhecerem…',time:1900}
  ],done:['Uma nova amizade','Suspiro e Fúria têm um lar seguro. A amizade delas está só começando.']
 }
};
let careSelection=null,careDrag=null,carePending=null,lastCareReaction=null;
const rescueFrames=['rescue-wary.webp','rescue-calm.webp','rescue-drink.webp','rescue-carrier.webp'];
function careCurrent(){
 const cfg=CARE_SCENES[A.stage(S)];
 if(!cfg)return null;
 return {cfg,next:cfg.steps.find(s=>!A.has(S,s.key)),done:cfg.steps.filter(s=>A.has(S,s.key)).length};
}
function careItem(icon){return '<span class="care-item '+icon+'" aria-hidden="true">'+(icon==='water'?'<span class="water-surface"></span>':'<span class="blanket-fold"></span>')+'</span>'}
function careSceneUI(stage){
 const {cfg,next,done}=careCurrent(),keys=cfg.steps.map(s=>s.key);
 const file=stage==='rescue'?rescueFrames[done]:cfg.file;
 const alt=stage==='rescue'?['Suspiro assustada, com a caixa aberta.','Suspiro mais calma, esperando na varanda.','Suspiro se aproxima da tigela de água.','Suspiro abrigada na caixa com manta.'][done]:cfg.alt;
 let target='',tray='';
 if(next?.type==='drag'||next?.type==='tap'){
  const selected=careSelection===next.key;
  target='<button class="natural-target '+(next.type==='drag'?'drop-target':'tap-target')+(selected?' armed':'')+'" data-action="care-target" data-key="'+next.key+'" aria-label="'+next.target+'" style="--tx:'+next.x+'%;--ty:'+next.y+'%;--tw:'+next.w+'%;--th:'+next.h+'%"><span class="target-light" aria-hidden="true"></span></button>';
 }
 if(next?.type==='drag'){
  tray='<div class="care-tool-tray"><button class="care-tool '+(careSelection===next.key?'selected':'')+'" type="button" data-action="care-tool" data-key="'+next.key+'" aria-label="'+next.tool+'" aria-pressed="'+(careSelection===next.key)+'">'+careItem(next.icon)+'<span>'+next.tool+'</span></button><div class="care-tool-instruction"><strong>Leve o item ao cenário</strong><small>'+next.hint+'</small></div></div>';
 }
 const reaction=lastCareReaction?.stage===stage&&lastCareReaction.type==='tap'?'<span class="care-reaction" aria-hidden="true" style="left:'+lastCareReaction.x+'%;top:'+lastCareReaction.y+'%">'+(lastCareReaction.key==='love'?'♡':'✧')+'</span>':'';
 lastCareReaction=null;
 const visual='<div class="interactive-visual">'+storyFrame(file,alt,target+reaction,'interactive-frame '+(cfg.cls||'')+(done?' scene-reacted':''))+'</div>';
 const wait=next?.type==='wait'?'<button class="wait-action" data-action="care-wait" data-key="'+next.key+'"><span class="wait-fill"></span><span class="wait-label">'+next.button+'</span></button>':'';
 let body=next?'<div class="care-now"><h2>'+next.title+'</h2><p>'+next.desc+'</p>'+(next.hint&&next.type!=='drag'?'<div class="care-hint"><span aria-hidden="true">↗</span>'+next.hint+'</div>':'')+wait+'</div>':'<div class="care-now care-success"><span aria-hidden="true">♡</span><h2>'+cfg.done[0]+'</h2><p>'+cfg.done[1]+'</p>'+storyButton(cfg.finish[0],cfg.finish[1])+'</div>';
 const side='<aside class="story-panel immersive-panel"><div class="care-intro">'+cfg.body+'</div>'+storyMeter(keys,cfg.meter)+'<div class="care-response" role="status" aria-live="polite">'+(done&&lastStoryText?lastStoryText:'')+'</div>'+body+'</aside>'+tray;
 return storyWrap(cfg.title,cfg.kicker,cfg.description,visual,side);
}
function currentCare(key,type){const current=careCurrent();return page==='story'&&current?.next?.key===key&&(!type||type===current.next.type)?current.next:null}
function careSelect(key){
 if(!currentCare(key,'drag'))return;
 careSelection=key;
 document.querySelector('.care-tool')?.classList.add('selected');
 document.querySelector('.care-tool')?.setAttribute('aria-pressed','true');
 document.querySelector('.natural-target')?.classList.add('armed');
 const p=document.querySelector('.care-tool-instruction');if(p)p.innerHTML='<strong>Agora escolha o lugar</strong><small>Toque na área iluminada do cenário.</small>';
}
function completeCare(key){
 const step=currentCare(key);if(!step)return;
 lastCareReaction={...step,stage:A.stage(S)};careSelection=null;runStoryAction(key);
}
function careTarget(key){
 const step=currentCare(key);if(!step)return;
 if(step.type==='tap'||step.type==='drag'&&careSelection===key){completeCare(key);return}
 if(step.type==='drag'){const tool=document.querySelector('.care-tool');tool?.classList.add('nudge');tool?.focus({preventScroll:true});setTimeout(()=>tool?.classList.remove('nudge'),600)}
}
function startCareWait(key){
 const step=currentCare(key,'wait'),el=document.querySelector('.wait-action');
 if(!step||!el||carePending)return;
 const token={key};carePending=token;el.disabled=true;el.classList.add('waiting');el.style.setProperty('--wait-time',step.time+'ms');el.querySelector('.wait-label').textContent=step.label;
 document.querySelector('.interactive-frame')?.classList.add('quiet-moment');
 setTimeout(()=>{if(carePending!==token)return;carePending=null;if(currentCare(key,'wait'))completeCare(key)},step.time);
}
function cancelCareInteraction(){lastCareReaction=null;careSelection=null;carePending=null;careDrag?.ghost?.remove();careDrag=null;}
function careDropAt(e){
 const target=document.querySelector('.natural-target'),b=target?.getBoundingClientRect();return b&&e.clientX>=b.left&&e.clientX<=b.right&&e.clientY>=b.top&&e.clientY<=b.bottom;
}
document.addEventListener('pointerdown',e=>{
 if(e.button!==0)return;
 const el=e.target.closest('.care-tool');if(!el||!currentCare(el.dataset.key,'drag'))return;
 careDrag={el,key:el.dataset.key,pointer:e.pointerId,x:e.clientX,y:e.clientY,moved:false};el.setPointerCapture?.(e.pointerId);
});
document.addEventListener('pointermove',e=>{
 const d=careDrag;if(!d||d.pointer!==e.pointerId)return;
 if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)>7){
  d.moved=true;d.ghost=document.createElement('div');d.ghost.className='care-drag-ghost';d.ghost.innerHTML=d.el.querySelector('.care-item').outerHTML;document.body.append(d.ghost);careSelect(d.key);d.el.classList.add('dragging');
 }
 if(d.moved){e.preventDefault();d.ghost.style.left=e.clientX+'px';d.ghost.style.top=e.clientY+'px';document.querySelector('.natural-target')?.classList.toggle('drop-ready',!!careDropAt(e))}
},{passive:false});
document.addEventListener('pointerup',e=>{
 const d=careDrag;if(!d||d.pointer!==e.pointerId)return;
 careDrag=null;if(!d.moved)return;
 const hit=careDropAt(e);d.ghost?.remove();d.el.classList.remove('dragging');document.querySelector('.natural-target')?.classList.remove('drop-ready');suppressClickUntil=Date.now()+320;
 if(hit)completeCare(d.key);else{careSelect(d.key);document.querySelector('.care-tool-instruction small').textContent='Ainda não chegou ao lugar. Tente novamente ou toque no cenário.'}
});
document.addEventListener('pointercancel',()=>{if(careDrag){careDrag.ghost?.remove();careDrag.el.classList.remove('dragging');careDrag=null;document.querySelector('.natural-target')?.classList.remove('drop-ready')}});
function preloadRescueArt(){rescueFrames.forEach(file=>{const img=new Image();img.src=storyAssets+file})}
