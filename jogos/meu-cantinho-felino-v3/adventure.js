/* Original story progression. No timers, pay-to-rescue or penalty for being absent. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.Adventure=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const STAGES=['search','rescue','clinic','recover','prepare','map','trace','befriend','welcome','friendship','playquest','attic','playroom','garden','guest','homecoming','ongoing'];
const CHAPTERS=[
 {name:'O miado na chuva',desc:'Uma gatinha precisa de ajuda.',start:0,end:2},
 {name:'Um lugar seguro',desc:'A Suspiro começa a confiar novamente.',start:2,end:5},
 {name:'A visitante da noite',desc:'Pegadas misteriosas levam a uma nova amiga.',start:5,end:9},
 {name:'Aprendendo a confiar',desc:'Novos hábitos, brincadeiras e o vínculo entre as duas.',start:9,end:11},
 {name:'O segredo do sótão',desc:'A história esquecida do abrigo e uma nova sala para recuperar.',start:11,end:13},
 {name:'O jardim esquecido',desc:'Um espaço protegido para explorar.',start:13,end:14},
 {name:'Novas patinhas',desc:'Uma pequena visita precisa de acolhimento.',start:14,end:15},
 {name:'Um lar de verdade',desc:'Personalize os dois espaços e celebre os recomeços.',start:15,end:16}
];
const MOMENTS=[
 {id:'rescue',name:'Enfim em segurança',cat:0,img:'rescue-close.webp',kind:'story'},
 {id:'clinic',name:'Primeiro cuidado',cat:0,img:'clinic.webp',kind:'story'},
 {id:'rest',name:'A primeira soneca',cat:0,img:'recovery.webp',kind:'story'},
 {id:'home',name:'Um novo lar',cat:0,img:null,kind:'story'},
 {id:'furia',name:'A visitante da noite',cat:2,img:'garden.webp',kind:'story'},
 {id:'duo',name:'Duas amigas',cat:2,img:null,kind:'story'},
 {id:'friendship',name:'Brincadeiras juntas',cat:1,img:'chapter-friendship.webp',kind:'story'},
 {id:'attic',name:'A carta escondida',cat:0,img:'chapter-attic.webp',kind:'story'},
 {id:'playroom',name:'Uma sala de brincar',cat:2,img:null,kind:'story'},
 {id:'garden',name:'O jardim protegido',cat:2,img:'chapter-garden.webp',kind:'story'},
 {id:'guest',name:'Uma nova chance',cat:0,img:'chapter-guest.webp',kind:'story'},
 {id:'homecoming',name:'A casa dos recomeços',cat:2,img:'duo.webp',kind:'story'},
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
const VALID=new Set(['bush','door','box','space','water','carrier','check','bandage','rest','bed','food','love','gate','paw','blanket','furia-space','furia-wait','furia-carrier','furia-check','furia-bed','furia-intro','friend-suspiro','friend-furia','friend-together','attic-key','attic-chest','attic-letter','garden-gate','garden-water','garden-tunnel','guest-space','guest-water','guest-blanket']);
const day=(d=new Date())=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map((v,i)=>i?String(v).padStart(2,'0'):v).join('-');
const newStory=()=>({version:1,stage:0,steps:[],chapterWins:[],moments:[],photos:{},bond:{suspiro:0,furia:0},behavior:{suspiro:'rest',furia:'rest'},daily:{day:'',care:[],won:false,photo:false,claimed:false}});
function normalize(raw){
 const x=newStory();if(!raw||raw.version!==1)return x;
 x.stage=Math.max(0,Math.min(STAGES.length-1,Math.floor(Number(raw.stage)||0)));x.steps=[...new Set((Array.isArray(raw.steps)?raw.steps:[]).filter(a=>VALID.has(a)))];
 x.chapterWins=[...new Set((Array.isArray(raw.chapterWins)?raw.chapterWins:[]).filter(m=>['merge','encaixe','busca','trinca','caminho'].includes(m)))];
 x.moments=[...new Set((Array.isArray(raw.moments)?raw.moments:[]).filter(a=>MOMENTS.some(m=>m.id===a)))];
 for(const m of MOMENTS){const value=raw.photos?.[m.id];if(typeof value==='string'&&value.startsWith('data:image/webp;base64,')&&value.length<240000)x.photos[m.id]=value}
 for(const c of ['suspiro','furia']){x.bond[c]=Math.max(0,Math.min(100,Math.floor(Number(raw.bond?.[c])||0)));if(['rest','play','food','climb','pet'].includes(raw.behavior?.[c]))x.behavior[c]=raw.behavior[c]}
 if(raw.daily?.day===day()){x.daily={day:raw.daily.day,care:[...new Set((Array.isArray(raw.daily.care)?raw.daily.care:[]).filter(a=>typeof a==='string'&&/^(suspiro|furia)-(rest|play|food|climb|pet)$/.test(a)))],won:!!raw.daily.won,photo:!!raw.daily.photo,claimed:!!raw.daily.claimed}}
 return x;
}
function init(s){s.story=normalize(s.story);s.furia=s.story.stage>=9;return s}
const stage=s=>STAGES[s.story.stage];
const chapter=s=>Math.min(CHAPTERS.length,CHAPTERS.findIndex(c=>s.story.stage<c.end)+1||CHAPTERS.length);
const completedChapters=s=>CHAPTERS.filter(c=>s.story.stage>=c.end).length;
const placed=s=>Object.entries(s.placements||{}).filter(([key,id])=>s.owned?.includes(id)&&/^[01]:/.test(key));
const homeGoals=s=>({rooms:s.renovation?.filter(r=>r.restored).length||0,decorated:new Set(placed(s).map(([_,id])=>id)).size});
const playroomReady=s=>s.unlocked>=2&&!!s.renovation?.[1]?.restored;
const friendshipReady=s=>s.story.chapterWins.length>=2;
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
   if(key==='finish-story'&&all(s,['furia-check','furia-bed','furia-intro'])){s.furia=true;return change(s,9,'Duas amigas, um lar! +60 moedas. Agora começa a vida juntas.',60,'duo')}
   break;
  case 9:
   if(key==='friend-suspiro')return step(s,key,'Suspiro correu atrás do brinquedo e deu um pulinho!',5);
   if(key==='friend-furia'&&has(s,'friend-suspiro'))return step(s,key,'Fúria se animou e entrou na brincadeira.',5,'furia');
   if(key==='friend-together'&&all(s,['friend-suspiro','friend-furia']))return step(s,key,'Elas brincaram lado a lado, cada uma no seu ritmo.',5,'furia');
   if(key==='friend-challenge'&&all(s,['friend-suspiro','friend-furia','friend-together'])){s.story.chapterWins=[];return change(s,10,'As duas estão mais confiantes. Vamos conquistar presentes!',0,'friendship')}
   break;
  case 10:
   if(key==='open-attic'&&friendshipReady(s))return change(s,11,'Um barulhinho no teto… as gatinhas descobriram algo! +60 moedas.',60);
   break;
  case 11:
   if(key==='attic-key')return step(s,key,'Suspiro encontrou uma chave antiga atrás de uma caixa.');
   if(key==='attic-chest'&&has(s,'attic-key'))return step(s,key,'A chave abriu o baú: há uma carta de quem cuidava deste lugar.');
   if(key==='attic-letter'&&has(s,'attic-chest'))return step(s,key,'“Que esta casa seja sempre um porto seguro para pequenas patinhas.”');
   if(key==='restore-attic'&&all(s,['attic-key','attic-chest','attic-letter'])){s.unlocked=Math.max(2,s.unlocked);return change(s,12,'Uma nova sala foi liberada! Vamos recuperar esse espaço. +100 moedas.',100,'attic')}
   break;
  case 12:
   if(key==='open-garden'&&playroomReady(s))return change(s,13,'As paredes e o piso estão seguros. Hora de descobrir o jardim! +80 moedas.',80,'playroom');
   break;
  case 13:
   if(key==='garden-gate')return step(s,key,'O jardim está protegido com tela e portão fechado.');
   if(key==='garden-water'&&has(s,'garden-gate'))return step(s,key,'Agora há água fresca à disposição.');
   if(key==='garden-tunnel'&&all(s,['garden-gate','garden-water']))return step(s,key,'Fúria e Suspiro exploraram o túnel e o jardim.',5,'furia');
   if(key==='hear-guest'&&all(s,['garden-gate','garden-water','garden-tunnel']))return change(s,14,'Que dia lindo! Mas há um miado vindo da entrada… +50 moedas.',50,'garden');
   break;
  case 14:
   if(key==='guest-space')return step(s,key,'O filhotinho observou de longe. Não vamos apressá-lo.');
   if(key==='guest-water'&&has(s,'guest-space'))return step(s,key,'Água disponível no cantinho protegido.');
   if(key==='guest-blanket'&&all(s,['guest-space','guest-water']))return step(s,key,'A manta está pronta. Uma equipe de acolhimento e a veterinária vão cuidar dele.');
   if(key==='guest-safe'&&all(s,['guest-space','guest-water','guest-blanket']))return change(s,15,'O pequeno está em segurança com a equipe de acolhimento. +75 moedas.',75,'guest');
   break;
  case 15:
   if(key==='celebrate-home'&&homeGoals(s).rooms>=2&&homeGoals(s).decorated>=4)return change(s,16,'O abrigo está cheio de vida! +100 moedas. Novos pequenos momentos ao longo dos dias.',100,'homecoming');
   break;
 }
 return wrong;
}
function daily(s,now=new Date()){const d=day(now);if(s.story.daily.day!==d)s.story.daily={day:d,care:[],won:false,photo:false,claimed:false};return s.story.daily}
function available(s,c){return c==='suspiro'?s.story.stage>=4:c==='furia'&&s.story.stage>=9}
function interact(s,c,a){if(!available(s,c)||!['rest','play','food','climb','pet'].includes(a))return {ok:false};s.story.behavior[c]=a;s.story.bond[c]=Math.min(100,s.story.bond[c]+({pet:3,play:4,food:2,rest:2,climb:3}[a]));const d=daily(s),key=c+'-'+a;if(!d.care.includes(key))d.care.push(key);return {ok:true}}
function photo(s,c){if(!available(s,c))return false;const action=s.story.behavior[c],key=c+'-'+action;if(!MOMENTS.some(m=>m.id===key))return false;const isNew=!s.story.moments.includes(key);record(s,key);daily(s).photo=true;return isNew}
function markWin(s,mode){daily(s).won=true;if(s.story.stage===10&&['merge','encaixe','busca','trinca','caminho'].includes(mode)&&!s.story.chapterWins.includes(mode))s.story.chapterWins.push(mode)}
function claim(s){const d=daily(s);if(d.claimed||d.care.length<2||!d.won||!d.photo)return false;d.claimed=true;s.coins+=40;return true}
return {STAGES,CHAPTERS,MOMENTS,newStory,normalize,init,stage,chapter,completedChapters,homeGoals,playroomReady,friendshipReady,has,all,ready,act,daily,available,interact,photo,markWin,claim};
});
