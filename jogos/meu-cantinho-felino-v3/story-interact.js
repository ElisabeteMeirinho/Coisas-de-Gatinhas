/* The scene is the playfield. All care happens on the actual objects. */
'use strict';
const dragStep=(key,icon,tool,src,target,at,prompt)=>({key,type:'drag',icon,tool,src,target,at,prompt});
const waitStep=(key,target,at,prompt,label,time=1800)=>({key,type:'wait',target,at,prompt,label,time});
const tapStep=(key,target,at,prompt)=>({key,type:'tap',target,at,prompt});
const CARE_SCENES={
 rescue:{title:'Uma pequena vida',kicker:'Capítulo 1 · Resgate',meter:'Confiança',frames:['wide-rescue-0','wide-rescue-1','wide-rescue-2','wide-rescue-3'],alt:'Suspiro em uma varanda chuvosa, perto da caixa de transporte.',
 steps:[
 waitStep('space','Espaço tranquilo ao lado da Suspiro',[48,69,19,24],'Toque no chão ao lado dela e espere. Suspiro precisa se sentir segura.','Fique por perto…'),
 dragStep('water','water','Tigela de água',[18,84,17],'Chão perto da Suspiro',[46,73,24,25],'Arraste a água para perto da Suspiro.'),
 dragStep('carrier','blanket','Manta macia',[17,82,20],'Interior da caixa de transporte',[66,48,24,38],'Coloque a manta dentro da caixa e espere ela entrar.')],
 finish:tapStep('transport','Caixa de transporte',[71,42,41,62],'Ela está segura! Toque na caixa para ir à veterinária.')},
 clinic:{title:'Um lugar seguro',kicker:'Capítulo 2 · Consulta',meter:'Cuidados',frames:['wide-clinic-0','wide-clinic-1','wide-recovery-0','wide-recovery-1'],alt:'Veterinária e Suspiro na consulta.',
 steps:[
 dragStep('check','stethoscope','Estetoscópio',[83,77,23],'Mão da veterinária',[50,59,18,25],'Entregue o estetoscópio à veterinária para a consulta.'),
 dragStep('bandage','bandage','Rolo de gaze',[84,77,15],'Mão da veterinária',[51,59,21,25],'Entregue a gaze à veterinária. Ela vai cuidar da patinha.'),
 dragStep('rest','blanket','Manta macia',[15,58,22],'Caminha de repouso',[71,56,40,30],'A veterinária cuidou da patinha. Pegue a manta na prateleira e prepare o repouso.')],
 finish:tapStep('return','Caminha de repouso',[72,56,42,44],'A consulta terminou. Toque na caminha para preparar o repouso.')},
 recover:{title:'Os primeiros ronronados',kicker:'Capítulo 2 · Recuperação',meter:'Bem-estar',frames:['wide-recovery-1','wide-recovery-2','wide-recovery-2','wide-recovery-3'],alt:'Suspiro no espaço de recuperação.',
 steps:[
 dragStep('bed','pillow','Almofada macia',[16,58,24],'Caminha de Suspiro',[72,55,42,34],'Pegue a almofada na prateleira e acomode na caminha.'),
 dragStep('food','food','Tigela de comida',[16,58,21],'Tapete ao lado da caminha',[34,77,28,20],'Arraste a comida para o tapete, ao lado da caminha.'),
 {key:'love',type:'stroke',target:'Suspiro',at:[66,56,35,32],prompt:'Deslize suavemente sobre a Suspiro para fazer carinho (ou toque nela).'}],
 finish:tapStep('prepare-home','Suspiro em repouso',[69,55,42,38],'Ela já está ronronando! Toque nela para preparar seu novo lar.')},
 befriend:{title:'Dois olhinhos dourados',kicker:'Capítulo 3 · Resgate',meter:'Confiança',frames:['wide-furia-0','wide-furia-1','wide-furia-1','wide-furia-2'],alt:'Fúria se aproxima no jardim iluminado.',
 steps:[
 waitStep('furia-space','Chão afastado de Fúria',[49,65,24,22],'Toque no chão e dê espaço à Fúria.','Fúria está observando…'),
 waitStep('furia-wait','Chão perto de Fúria',[28,65,25,22],'Fique por perto enquanto ela se aproxima. Toque nas pedras do jardim.','Ela está se sentindo segura…'),
 dragStep('furia-carrier','blanket','Manta macia',[22,72,20],'Caixa de transporte',[82,58,25,35],'Leve a manta extra até a caixa para acolher a Fúria.')],
 finish:tapStep('bring-furia','Caixa de transporte',[77,58,35,56],'Fúria entrou! Toque na caixa para levá-la a um lugar seguro.')},
 welcome:{title:'Bem-vinda ao lar',kicker:'Capítulo 3 · Acolhimento',meter:'Acolhimento',frames:['wide-furia-3','wide-furia-3','wide-furia-3','duo'],alt:'Fúria descansa sob os cuidados da veterinária.',
 steps:[
 waitStep('furia-check','Veterinária',[80,25,25,42],'Toque na veterinária para acompanhar a avaliação da Fúria.','A profissional está avaliando a Fúria…'),
 dragStep('furia-bed','pillow','Almofada macia',[20,39,20],'Caminha separada',[22,70,37,27],'Prepare a caminha separada com uma almofada.'),
 waitStep('furia-intro','Espaço entre as caminhas',[44,68,18,30],'Toque no espaço entre as caminhas. Deixe as duas se conhecerem aos poucos.','Um encontro tranquilo…',2000)],
 finish:tapStep('finish-story','Suspiro e Fúria',[51,58,70,44],'As duas estão em segurança. Toque nas gatinhas para celebrar!')}
};
let careSelection=null,careDrag=null,carePending=null,lastCareReaction=null,strokeDrag=null;
function careCurrent(){
 const cfg=CARE_SCENES[A.stage(S)];if(!cfg)return null;
 const done=cfg.steps.filter(s=>A.has(S,s.key)).length;
 return {cfg,next:cfg.steps.find(s=>!A.has(S,s.key)),done};
}
function atStyle(at){return 'left:'+at[0]+'%;top:'+at[1]+'%;width:'+at[2]+'%;'+(at.length>3?'height:'+at[3]+'%;':'')}
function careItem(icon){return '<img class="scene-item-art" src="'+storyAssets+'item-'+icon+'.webp" alt="" draggable="false">'}
function settledItem(icon,at){return '<span class="scene-settled" style="'+atStyle(at)+'">'+careItem(icon)+'</span>'}
function stageTarget(step,action='care-target',selected=false){return '<button type="button" class="scene-target '+(step.type==='drag'?'drop-zone':step.type==='stroke'?'stroke-zone':'tap-zone')+(selected?' armed':'')+'" data-action="'+action+'" data-key="'+step.key+'" aria-label="'+step.target+'" title="'+step.target+'" style="'+atStyle(step.at)+'"><span class="scene-glimmer" aria-hidden="true"></span></button>'}
function careSceneUI(stage){
 const {cfg,next,done}=careCurrent(),step=next||cfg.finish,file=cfg.frames[done]+'.webp';
 let props='',extra=stageTarget(step,next?'care-target':'story-step',careSelection===step.key);
 if(stage==='recover'&&done>=2)props+=settledItem('food',[34,77,16]);
 if(stage==='welcome'&&done>=2&&done<3)props+=settledItem('pillow',[22,70,20]);
 if(next?.type==='drag')props+='<button class="scene-tool care-tool '+(careSelection===step.key?'selected':'')+'" type="button" data-action="care-tool" data-key="'+step.key+'" aria-label="'+step.tool+'" title="'+step.tool+'" aria-pressed="'+(careSelection===step.key)+'" style="'+atStyle(step.src)+'">'+careItem(step.icon)+'</button>';
 if(lastCareReaction?.stage===stage){if(lastCareReaction.key==='bandage')extra+='<img class="care-bridge-frame" src="'+storyAssets+'wide-clinic-2.webp" alt="A veterinária cuida da patinha de Suspiro." draggable="false">';extra+='<span class="care-reaction" aria-hidden="true" style="left:'+lastCareReaction.at[0]+'%;top:'+lastCareReaction.at[1]+'%">♡</span>';lastCareReaction=null}
 return liveStory(cfg.title,cfg.kicker,file,cfg.alt,props+extra,step.prompt,done,cfg.steps.length,{meter:cfg.meter,portrait:file==='duo.webp'});
}
function currentCare(key,type){const current=careCurrent();return page==='story'&&current?.next?.key===key&&(!type||current.next.type===type)?current.next:null}
function setCarePrompt(text){const p=document.querySelector('.live-instruction');if(p)p.textContent=text}
function careSelect(key){
 const step=currentCare(key,'drag');if(!step)return;
 careSelection=key;const tool=document.querySelector('.scene-tool');
 tool?.classList.add('selected');tool?.setAttribute('aria-pressed','true');
 document.querySelector('.scene-target')?.classList.add('armed');
 setCarePrompt('Leve até: '+step.target.toLowerCase()+'.');
}
function completeCare(key){
 const step=currentCare(key);if(!step)return;
 lastCareReaction={...step,stage:A.stage(S)};careSelection=null;runStoryAction(key);
}
function careTarget(key){
 const step=currentCare(key);if(!step)return;
 if(step.type==='wait'){startCareWait(key);return}
 if(step.type==='tap'||step.type==='stroke'||step.type==='drag'&&careSelection===key){completeCare(key);return}
 if(step.type==='drag'){document.querySelector('.scene-tool')?.classList.add('nudge');setCarePrompt('Pegue '+step.tool.toLowerCase()+' primeiro.')}
}
function startCareWait(key){
 const step=currentCare(key,'wait'),el=document.querySelector('.scene-target');
 if(!step||carePending)return;
 const token={key};carePending=token;
 if(el){el.disabled=true;el.classList.add('waiting');el.style.setProperty('--wait-time',step.time+'ms')}
 setCarePrompt(step.label);document.querySelector('.live-stage')?.classList.add('quiet-moment');
 setTimeout(()=>{if(carePending!==token)return;carePending=null;if(currentCare(key,'wait'))completeCare(key)},step.time);
}
function showSceneHint(){
 const el=document.querySelector('.live-stage,.story-shelter .scene');if(!el)return;
 el.classList.add('show-hint');setTimeout(()=>el.classList.remove('show-hint'),2200);
}
function cancelCareInteraction(){lastCareReaction=null;careSelection=null;carePending=null;careDrag?.ghost?.remove();careDrag=null;strokeDrag=null}
function careDropAt(e){const b=document.querySelector('.scene-target.drop-zone')?.getBoundingClientRect();return b&&e.clientX>=b.left&&e.clientX<=b.right&&e.clientY>=b.top&&e.clientY<=b.bottom}
document.addEventListener('pointerdown',e=>{
 if(e.button!==0)return;
 const el=e.target.closest('.scene-tool'),stroke=e.target.closest('.stroke-zone');
 if(stroke&&currentCare(stroke.dataset.key,'stroke')){strokeDrag={el:stroke,key:stroke.dataset.key,pointer:e.pointerId,x:e.clientX,y:e.clientY,dist:0};stroke.setPointerCapture?.(e.pointerId);return}
 if(!el||!currentCare(el.dataset.key,'drag'))return;
 careDrag={el,key:el.dataset.key,pointer:e.pointerId,x:e.clientX,y:e.clientY,moved:false};el.setPointerCapture?.(e.pointerId);
});
document.addEventListener('pointermove',e=>{
 if(strokeDrag?.pointer===e.pointerId){const d=strokeDrag;d.dist+=Math.hypot(e.clientX-d.x,e.clientY-d.y);d.x=e.clientX;d.y=e.clientY;if(d.dist>12){e.preventDefault();d.el.classList.add('petting')}return}
 const d=careDrag;if(!d||d.pointer!==e.pointerId)return;
 if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)>7){
  d.moved=true;d.ghost=document.createElement('div');d.ghost.className='scene-drag-ghost';d.ghost.innerHTML=d.el.querySelector('img').outerHTML;d.ghost.style.width=d.el.getBoundingClientRect().width+'px';document.body.append(d.ghost);careSelect(d.key);d.el.classList.add('dragging');
 }
 if(d.moved){e.preventDefault();d.ghost.style.left=e.clientX+'px';d.ghost.style.top=e.clientY+'px';document.querySelector('.scene-target')?.classList.toggle('drop-ready',!!careDropAt(e))}
},{passive:false});
document.addEventListener('pointerup',e=>{
 if(strokeDrag?.pointer===e.pointerId){const d=strokeDrag;strokeDrag=null;if(d.dist>12){suppressClickUntil=Date.now()+320;completeCare(d.key)}return}
 const d=careDrag;if(!d||d.pointer!==e.pointerId)return;
 careDrag=null;if(!d.moved)return;
 const hit=careDropAt(e);d.ghost?.remove();d.el.classList.remove('dragging');document.querySelector('.scene-target')?.classList.remove('drop-ready');suppressClickUntil=Date.now()+320;
 if(hit)completeCare(d.key);else{careSelect(d.key);setCarePrompt('Quase! Leve o objeto até a área iluminada, ou toque nela.')}
});
document.addEventListener('pointercancel',()=>{if(careDrag){careDrag.ghost?.remove();careDrag.el.classList.remove('dragging');careDrag=null;document.querySelector('.scene-target')?.classList.remove('drop-ready')}strokeDrag=null});
function preloadRescueArt(){if(typeof Image==='undefined')return;for(const cfg of Object.values(CARE_SCENES)){for(const f of cfg.frames){const img=new Image();img.src=storyAssets+f+'.webp'}}for(const f of ['water','blanket','stethoscope','bandage','pillow','food']){const img=new Image();img.src=storyAssets+'item-'+f+'.webp'}}
