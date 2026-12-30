/* Original story progression. No timers, pay-to-rescue or penalty for being absent. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.Adventure=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const STAGES=['search','rescue','clinic','recover','prepare','map','trace','befriend','welcome','complete'];
const CHAPTERS=[
 {name:'O miado na chuva',desc:'Uma gatinha precisa de ajuda.',start:0,end:2},
 {name:'Um lugar seguro',desc:'A Suspiro começa a confiar novamente.',start:2,end:5},
 {name:'A visitante da noite',desc:'Pegadas misteriosas levam a uma nova amiga.',start:5,end:9},
 {name:'Aprendendo a confiar',desc:'Novos hábitos, brincadeiras e o vínculo entre as duas.'},
 {name:'O segredo do sótão',desc:'A história esquecida do abrigo.'},
 {name:'O jardim esquecido',desc:'Um espaço protegido para explorar.'},
 {name:'Novas patinhas',desc:'Outros resgates, novas histórias.'},
 {name:'Um lar de verdade',desc:'Conquistas e novos recomeços.'}
];
const MOMENTS=[
 {id:'rescue',name:'Enfim em segurança',cat:0,img:'rescue-close.webp',kind:'story'},
 {id:'clinic',name:'Primeiro cuidado',cat:0,img:'clinic.webp',kind:'story'},
 {id:'rest',name:'A primeira soneca',cat:0,img:'recovery.webp',kind:'story'},
 {id:'home',name:'Um novo lar',cat:0,img:null,kind:'story'},
 {id:'furia',name:'A visitante da noite',cat:2,img:'garden.webp',kind:'story'},
 {id:'duo',name:'Duas amigas',cat:2,img:null,kind:'story'},
 {id:'suspiro-play',name:'Brincadeira da Suspiro',cat:1,img:null,kind:'photo'},
 {id:'suspiro-rest',name:'Soneca da Suspiro',cat:0,img:null,kind:'photo'},
 {id:'furia-play',name:'Fúria curiosa',cat:2,img:null,kind:'photo'},
 {id:'furia-rest',name:'Fúria pãozinho',cat:3,img:null,kind:'photo'},
 {id:'suspiro-food',name:'Hora do lanche',cat:0,img:null,kind:'photo'},
 {id:'furia-climb',name:'No alto do mundo',cat:2,img:null,kind:'photo'},
 {id:'suspiro-pet',name:'Ronronado da Suspiro',cat:0,img:null,kind:'photo'},
 {id:'furia-pet',name:'Carinho da Fúria',cat:2,img:null,kind:'photo'},
 {id:'suspiro-climb',name:'Suspiro exploradora',cat:0,img:null,kind:'photo'},
 {id:'furia-food',name:'Lanchinho da Fúria',cat:2,img:null,kind:'photo'}
];
const VALID=new Set(['bush','door','box','space','water','carrier','check','bandage','rest','bed','food','love','gate','paw','blanket','furia-space','furia-wait','furia-carrier','furia-check','furia-bed','furia-intro']);
const day=(d=new Date())=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map((v,i)=>i?String(v).padStart(2,'0'):v).join('-');
const newStory=()=>({version:1,stage:0,steps:[],moments:[],photos:{},bond:{suspiro:0,furia:0},behavior:{suspiro:'rest',furia:'rest'},daily:{day:'',care:[],won:false,photo:false,claimed:false}});
function normalize(raw){
 const x=newStory();if(!raw||raw.version!==1)return x;
 x.stage=Math.max(0,Math.min(9,Math.floor(Number(raw.stage)||0)));x.steps=[...new Set((Array.isArray(raw.steps)?raw.steps:[]).filter(a=>VALID.has(a)))];
 x.moments=[...new Set((Array.isArray(raw.moments)?raw.moments:[]).filter(a=>MOMENTS.some(m=>m.id===a)))];
 for(const m of MOMENTS){const value=raw.photos?.[m.id];if(typeof value==='string'&&value.startsWith('data:image/webp;base64,')&&value.length<240000)x.photos[m.id]=value}
 for(const c of ['suspiro','furia']){x.bond[c]=Math.max(0,Math.min(100,Math.floor(Number(raw.bond?.[c])||0)));if(['rest','play','food','climb','pet'].includes(raw.behavior?.[c]))x.behavior[c]=raw.behavior[c]}
 if(raw.daily?.day===day()){x.daily={day:raw.daily.day,care:[...new Set((Array.isArray(raw.daily.care)?raw.daily.care:[]).filter(a=>typeof a==='string'&&/^(suspiro|furia)-(rest|play|food|climb|pet)$/.test(a)))],won:!!raw.daily.won,photo:!!raw.daily.photo,claimed:!!raw.daily.claimed}}
 return x;
}
function init(s){s.story=normalize(s.story);s.furia=s.story.stage>=9;return s}
const stage=s=>STAGES[s.story.stage];
const chapter=s=>s.story.stage>=9?3:s.story.stage>=5?3:s.story.stage>=2?2:1;
const has=(s,key)=>s.story.steps.includes(key);
const all=(s,keys)=>keys.every(k=>has(s,k));
const ready=(s)=>!!s.renovation?.[0]?.restored;
const record=(s,id)=>{if(!s.story.moments.includes(id))s.story.moments.push(id)};
function step(s,key,text,bond=0,cat='suspiro'){if(has(s,key))return {ok:false,text:'Esta etapa já está concluída.'};s.story.steps.push(key);s.story.bond[cat]=Math.min(100,s.story.bond[cat]+bond);return {ok:true,text}}
function change(s,next,text,reward=0,moment){s.story.stage=next;s.coins+=reward;if(moment)record(s,moment);return {ok:true,text,reward}}
function act(s,key){
 const a=s.story.stage,wrong={ok:false,text:'Conclua as etapas anteriores para continuar.'};
 switch(a){
  case 0:
   if(key==='bush')return step(s,key,'As folhas estão molhadas. O miado parece vir da varanda.');
   if(key==='door')return step(s,key,'A porta está fechada, mas o miado ficou mais alto.');
   if(key==='box')return step(s,key,'Encontramos uma gatinha de olhos azuis!');
   if(key==='start-rescue'&&has(s,'box'))return change(s,1,'É a Suspiro. Vamos com calma.');
   break;
  case 1:
   if(key==='space')return step(s,key,'Você respeitou o espaço dela. Suspiro se acalmou.',15);
   if(key==='water'&&has(s,'space'))return step(s,key,'Suspiro se aproximou. Ela começou a confiar.',15);
   if(key==='carrier'&&all(s,['space','water']))return step(s,key,'A caixa com manta está pronta. Suspiro entrou em segurança.',20);
   if(key==='transport'&&all(s,['space','water','carrier']))return change(s,2,'Suspiro está segura! +30 moedas de gratidão.',30,'rescue');
   break;
  case 2:
   if(key==='check')return step(s,key,'A veterinária avaliou Suspiro com cuidado.');
   if(key==='bandage'&&has(s,'check'))return step(s,key,'A veterinária cuidou da patinha de Suspiro.');
   if(key==='rest'&&all(s,['check','bandage']))return step(s,key,'A veterinária orientou repouso. O cantinho está pronto.');
   if(key==='return'&&all(s,['check','bandage','rest']))return change(s,3,'Consulta concluída. +25 moedas de gratidão.',25,'clinic');
   break;
  case 3:
   if(key==='bed')return step(s,key,'Uma caminha macia para o descanso.',5);
   if(key==='food')return step(s,key,'Água e comida estão disponíveis no espaço seguro.',5);
   if(key==='love')return step(s,key,'Suspiro ronronou baixinho!',10);
   if(key==='prepare-home'&&all(s,['bed','food','love'])){
    s.renovation[0].kit=true; // kit de limpeza é uma doação; a reforma custa moedas
    return change(s,4,'Kit de limpeza recebido! +65 moedas. Vamos recuperar o lar.',65,'rest');
   }
   break;
  case 4:
   if(key==='open-map'&&ready(s)){record(s,'home');return change(s,5,'A casa está segura. Uma nova pista apareceu no jardim!')}
   break;
  case 5:
   if(key==='visit-garden')return change(s,6,'Suspiro percebeu pequenas pegadas perto da estufa.');
   break;
  case 6:
   if(key==='gate')return step(s,key,'O portão está entreaberto.');
   if(key==='paw')return step(s,key,'As pegadas seguem até o vaso de flores.');
   if(key==='blanket')return step(s,key,'Alguém se abrigou perto desta manta.');
   if(key==='meet-furia'&&all(s,['paw','blanket','gate']))return change(s,7,'Dois olhinhos dourados brilham no escuro: Fúria! ',0,'furia');
   break;
  case 7:
   if(key==='furia-space')return step(s,key,'Fúria observou você de longe.',15,'furia');
   if(key==='furia-wait'&&has(s,'furia-space'))return step(s,key,'Ela se aproximou por vontade própria.',20,'furia');
   if(key==='furia-carrier'&&all(s,['furia-space','furia-wait']))return step(s,key,'Fúria entrou na caixa de transporte tranquila.',15,'furia');
   if(key==='bring-furia'&&all(s,['furia-space','furia-wait','furia-carrier']))return change(s,8,'Fúria está em segurança! +35 moedas.',35);
   break;
  case 8:
   if(key==='furia-check')return step(s,key,'A veterinária avaliou Fúria. Ela está pronta para descansar.');
   if(key==='furia-bed')return step(s,key,'Um cantinho calmo está preparado para Fúria.',10,'furia');
   if(key==='furia-intro'&&all(s,['furia-check','furia-bed']))return step(s,key,'As duas se viram de longe, com espaço para se conhecer.',15,'furia');
   if(key==='finish-story'&&all(s,['furia-check','furia-bed','furia-intro'])){s.furia=true;return change(s,9,'Duas amigas, um lar! +60 moedas de gratidão.',60,'duo')}
   break;
 }
 return wrong;
}
function daily(s,now=new Date()){const d=day(now);if(s.story.daily.day!==d)s.story.daily={day:d,care:[],won:false,photo:false,claimed:false};return s.story.daily}
function available(s,c){return c==='suspiro'?s.story.stage>=4:c==='furia'&&s.story.stage>=9}
function interact(s,c,a){if(!available(s,c)||!['rest','play','food','climb','pet'].includes(a))return {ok:false};s.story.behavior[c]=a;s.story.bond[c]=Math.min(100,s.story.bond[c]+({pet:3,play:4,food:2,rest:2,climb:3}[a]));const d=daily(s),key=c+'-'+a;if(!d.care.includes(key))d.care.push(key);return {ok:true}}
function photo(s,c){if(!available(s,c))return false;const action=s.story.behavior[c],key=c+'-'+action;if(!MOMENTS.some(m=>m.id===key))return false;const isNew=!s.story.moments.includes(key);record(s,key);daily(s).photo=true;return isNew}
function markWin(s){daily(s).won=true}
function claim(s){const d=daily(s);if(d.claimed||d.care.length<2||!d.won||!d.photo)return false;d.claimed=true;s.coins+=40;return true}
return {STAGES,CHAPTERS,MOMENTS,newStory,normalize,init,stage,chapter,has,all,ready,act,daily,available,interact,photo,markWin,claim};
});
