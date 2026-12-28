// Visual rewards are derived from completed missions, never from transient UI state.
// Each location keeps its own three improvements when the player revisits it.
const prop=(file,x,b,w,alt)=>({file,x,b,w,alt});
const sceneProp=(file,x,b,w,alt)=>prop('scenes/'+file,x,b,w,alt);
const shelterProp=(file,x,b,w,alt)=>prop('shelter/'+file+'.webp',x,b,w,alt);
const ROOM_STAGES=[
 {name:'Sala de acolhimento',backgrounds:[
  'scenes/Gemini_Generated_Image_glqkz6glqkz6glqk.jfif',
  'scenes/Gemini_Generated_Image_1yi4at1yi4at1yi4.jfif',
  'scenes/Gemini_Generated_Image_1yi4at1yi4at1yi4 (1).jfif',
  'scenes/Gemini_Generated_Image_1yi4at1yi4at1yi4 (2).jfif'
 ],rewards:[
  {name:'Entrada segura',props:[]},
  {name:'Manta e caminha aconchegantes',props:[]},
  {name:'Primeiro arranhador',props:[sceneProp('15_caminha_gatos.png',67,8,20,'Caminha de vime'),shelterProp('cat-tree',29,13,19,'Árvore de escalada e arranhador de sisal')]}
 ]},
 {name:'Sótão de brincadeiras',background:'shelter/room-02.webp',rewards:[
  {name:'Caixa de ferramentas',props:[sceneProp('17_caixa_ferramentas.png',5,5,20,'Caixa de ferramentas')]},
  {name:'Cesto de novelos',props:[shelterProp('yarn-basket',65,5,18,'Cesto de novelos')]},
  {name:'Árvore de escalada',props:[shelterProp('cat-tree',79,17,18,'Árvore de escalada para gatos')]}
 ]},
 {name:'Estufa felina',background:'shelter/room-03.webp',rewards:[
  {name:'Torre para explorar',props:[shelterProp('cat-tower',70,14,27,'Torre de escalada')]},
  {name:'Toca confortável',props:[shelterProp('cave-bed',8,8,24,'Toca de vime para gatos')]},
  {name:'Estação de alimentação',props:[shelterProp('feeding-station',61,4,24,'Comedouro e bebedouro')]}
 ]},
 {name:'Estação de resgate',background:'shelter/room-04.webp',rewards:[
  {name:'Móvel de refúgios',props:[shelterProp('cubby',70,16,27,'Móvel com refúgios para gatinhos')]},
  {name:'Cantinho de descanso',props:[sceneProp('15_caminha_gatos.png',9,8,22,'Caminha com almofada')]},
  {name:'Brinquedos de acolhimento',props:[shelterProp('toy-basket',74,4,21,'Cesto de brinquedos')]}
 ]},
 {name:'Dormitório dos gatinhos',background:'shelter/room-05.webp',rewards:[
  {name:'Camas protegidas e macias',props:[shelterProp('cave-bed',71,11,24,'Toca com manta macia')]},
  {name:'Túnel para brincar',props:[shelterProp('play-tunnel',6,6,28,'Túnel felino')]},
  {name:'Comedouro do dormitório',props:[shelterProp('feeding-station',61,3,22,'Comida e água')]}
 ]},
 {name:'Jardim de exploração',background:'shelter/room-06.webp',rewards:[
  {name:'Torre de escalada',props:[shelterProp('cat-tower',70,12,26,'Torre de escalada')]},
  {name:'Túnel de exploração',props:[shelterProp('play-tunnel',5,7,28,'Túnel de exploração')]},
  {name:'Água e alimento no jardim',props:[shelterProp('feeding-station',64,4,24,'Estação de comida e água')]}
 ]},
 {name:'Refúgio silencioso',background:'shelter/room-07.webp',rewards:[
  {name:'Cesto de brinquedos tranquilos',props:[shelterProp('toy-basket',9,7,20,'Cesto de brinquedos')]},
  {name:'Poltrona de descanso',props:[sceneProp('08_poltrona_restaurada.png',70,13,25,'Poltrona com manta')]},
  {name:'Estante de refúgios',props:[shelterProp('cubby',5,16,29,'Estante de refúgios para gatos')]}
 ]},
 {name:'Salão de convivência',background:'shelter/room-08.webp',rewards:[
  {name:'Ponte e prateleiras de escalada',props:[shelterProp('wall-steps',44,46,27,'Prateleiras e ponte de escalada')]},
  {name:'Almofadas e caminha',props:[sceneProp('14_almofadas.png',7,10,26,'Almofadas macias'),sceneProp('15_caminha_gatos.png',69,7,23,'Caminha')]},
  {name:'Túnel e cesto de brinquedos',props:[shelterProp('play-tunnel',7,18,26,'Túnel de brincadeiras'),shelterProp('toy-basket',81,4,17,'Cesto de brinquedos')]}
 ]},
 {name:'Área de diversão',background:'shelter/room-09.webp',rewards:[
  {name:'Camas e tocas',props:[shelterProp('cave-bed',5,7,23,'Toca aconchegante')]},
  {name:'Circuito de brincadeiras',props:[shelterProp('play-tunnel',69,13,28,'Túnel de brincadeiras'),shelterProp('toy-basket',12,4,18,'Cesto de brinquedos')]},
  {name:'Área de alimentação',props:[shelterProp('feeding-station',68,3,24,'Área de alimentação para gatos')]}
 ]},
 {name:'Abrigo Casa dos Recomeços',backgrounds:['shelter/room-10.webp','shelter/room-10.webp','shelter/room-10.webp','shelter/room-10-complete.webp'],compositeFinal:true,rewards:[
  {name:'Estação de alimentação e água',props:[shelterProp('feeding-station',8,6,27,'Estação de alimentação e água')]},
  {name:'Refúgios para os novos moradores',props:[shelterProp('cubby',70,13,28,'Refúgios para os novos gatinhos'),sceneProp('15_caminha_gatos.png',65,4,22,'Cama de vime')]},
  {name:'Circuito felino completo',props:[shelterProp('wall-steps',62,47,33,'Ponte de escalada'),shelterProp('cat-tree',10,15,25,'Árvore de escalada'),shelterProp('toy-basket',81,4,17,'Cesto de brinquedos')]}
 ]}
];
const Reforms={
 view:null,timer:null,preloaded:new Map(),recent:null,
 stage(){return Math.min(30,S.ch*3+S.chapterProgress)},
 current(){return Math.min(9,S.ch)},
 unlocked(){return this.current()},
 roomStage(room,completed=this.stage()){return Math.max(0,Math.min(3,completed-room*3))},
 model(room=this.view??this.current(),completed=this.stage()){
  const r=ROOM_STAGES[room],stage=this.roomStage(room,completed);
  const background=r.backgrounds?r.backgrounds[stage]:r.background;
  // The first room's blanket and bed are already drawn in the approved stage 2;
  // the bed is restored as a separate asset in stage 3 to keep it visible thereafter.
  const props=r.compositeFinal&&stage===3?[]:r.rewards.slice(0,stage).flatMap((reward,i)=>reward.props.map(p=>({...p,unlock:room*3+i+1})));
  return {room,name:r.name,background,stage,props,last:stage?r.rewards[stage-1].name:null,next:stage<3?r.rewards[stage].name:null};
 },
 reward(index=this.stage()){return ROOM_STAGES[Math.floor(index/3)]?.rewards[index%3]?.name||''},
 url(p){return new URL('assets/'+p,document.baseURI).href},
 image(room=this.view??this.current()){return 'url("'+this.url(this.model(room).background)+'"), url("'+this.url('scenes/damaged.webp')+'")'},
 preload(p){if(!p||this.preloaded.has(p)||typeof Image==='undefined')return;const i=new Image();i.src=this.url(p);this.preloaded.set(p,i)},
 preloadNext(){
  const room=this.current(),stage=this.roomStage(room),r=ROOM_STAGES[room];
  if(r.backgrounds&&stage<3)this.preload(r.backgrounds[stage+1]);
  if(r.rewards[stage])r.rewards[stage].props.forEach(p=>this.preload(p.file));
  const next=ROOM_STAGES[room+1];if(next)this.preload(next.background||next.backgrounds[0]);
 },
 render(reveal=null){
  const model=this.model(),scene=$('scene'),layer=$('room-props'),old=scene.dataset.room;
  scene.dataset.room=String(model.room);scene.dataset.r=String(model.stage);scene.setAttribute?.('aria-label',model.name+' · '+model.stage+'/3 melhorias');
  scene.style.setProperty('--room-image',this.image(model.room));
  layer.innerHTML=model.props.map(p=>'<img class="room-prop'+(p.unlock===reveal?' prop-reveal':'')+'" data-unlock="'+p.unlock+'" src="'+this.url(p.file)+'" alt="'+p.alt+'" draggable="false" style="--x:'+p.x+'%;--bottom:'+p.b+'%;--w:'+p.w+'%">').join('');
  if(reveal!==null||old!==undefined&&old!==String(model.room)){scene.classList.remove('room-upgrade');void scene.offsetWidth;scene.classList.add('room-upgrade');setTimeout(()=>scene.classList.remove('room-upgrade'),850)}
  $('room-prev').disabled=model.room===0;$('room-next').disabled=model.room>=this.unlocked();
  $('room-label').textContent=model.name+' · '+(model.room+1)+'/10';
  $('room-prev').onclick=()=>this.select(model.room-1);$('room-next').onclick=()=>this.select(model.room+1);
  this.preloadNext();return model;
 },
 check(){
  const done=Math.min(S.ch,REFORMS.length);for(let i=0;i<done;i++)if(!S.reforms.includes(REFORMS[i].id))S.reforms.push(REFORMS[i].id);
  if(this.view===null)this.view=this.current();
  this.view=Math.min(this.unlocked(),this.view);
  return this.render();
 },
 select(room){
  if(!Number.isInteger(room)||room<0||room>this.unlocked())return false;
  if(this.timer!==null&&typeof clearTimeout==='function')clearTimeout(this.timer);
  this.timer=null;this.view=room;this.recent=null;this.render();UI.reform();return true;
 },
 delivered(index){
  const room=Math.floor(index/3),name=this.reward(index);
  if(this.timer!==null&&typeof clearTimeout==='function')clearTimeout(this.timer);
  this.view=room;this.recent=index+1;this.check();this.render(index+1);
  if(room<this.current()){
   // Show the just-earned final reward before progressing to the next location;
   // the board stays playable and every prior room remains accessible.
   this.timer=setTimeout(()=>{if(this.view===room&&this.recent===index+1&&!Story.locked){this.view=this.current();this.recent=null;this.render();UI.reform()}},4200);
  }
  return name;
 }
};
