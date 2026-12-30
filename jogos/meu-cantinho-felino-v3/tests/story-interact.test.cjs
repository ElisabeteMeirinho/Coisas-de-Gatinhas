const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),F=require('../logic.js'),A=require('../adventure.js');
const script=fs.readFileSync(path.join(__dirname,'../story-interact.js'),'utf8');
const renderSource=fs.readFileSync(path.join(__dirname,'../adventure-ui.js'),'utf8');
const liveRender=renderSource.slice(renderSource.indexOf('function liveHud('),renderSource.indexOf('function storyUI('));
function setup(){
 const S=A.init(F.newState()); A.act(S,'box'); A.act(S,'start-rescue');const actions=[];
 const c=vm.createContext({A,S,page:'story',lastStoryText:'',storyAssets:'story/',progress:()=>'<div class="progress"></div>',document:{addEventListener(){},querySelector(){return null}},storyFrame:(file,alt,extra)=>'<img src="'+file+'" alt="'+alt+'">'+extra,storyWrap:(t,k,d,v,s)=>v+s,storyMeter:()=>'<div class="meter"></div>',storyButton:(label,key)=>'<button data-key="'+key+'">'+label+'</button>',runStoryAction:key=>{actions.push(key);A.act(S,key)},setTimeout:(fn)=>fn()});
 vm.runInContext(liveRender+'\n'+script,c);return {S,actions,c,run:s=>vm.runInContext(s,c)};
}
test('resgate mostra a atitude correspondente e somente a próxima interação',()=>{
 const {S,run}=setup(); let ui=run("careSceneUI('rescue')");
 assert(ui.includes('wide-rescue-0.webp'));assert(ui.includes('data-key="space"'));assert(!ui.includes('care-tool'));assert(!ui.includes('story-task'));
 A.act(S,'space');ui=run("careSceneUI('rescue')");assert(ui.includes('wide-rescue-1.webp'));assert(ui.includes('Tigela de água'));assert(!ui.includes('Manta macia'));
 A.act(S,'water');ui=run("careSceneUI('rescue')");assert(ui.includes('wide-rescue-2.webp'));assert(ui.includes('Manta macia'));assert(!ui.includes('Tigela de água'));
 A.act(S,'carrier');ui=run("careSceneUI('rescue')");assert(ui.includes('wide-rescue-3.webp'));assert(ui.includes('data-key="transport"'));assert(!ui.includes('care-tool'));
});
test('toque no cenário só conclui água ou manta após selecionar o item; nada fora da ordem',()=>{
 const {S,run,actions,c}=setup(); c.document.querySelector=()=>null;
 run("careTarget('water')");assert.deepEqual(actions,[]);
 A.act(S,'space');run("careTarget('water')");assert.deepEqual(actions,[]);
 run("careSelect('water'); careTarget('water')");assert.deepEqual(actions,['water']);
 run("careSelect('carrier'); careTarget('carrier')");assert.deepEqual(actions,['water','carrier']);
 run("careTarget('carrier')");assert.deepEqual(actions,['water','carrier']);assert.equal(S.coins,80);
});
test('retomar progresso anterior mostra a cena correta e não repete os cuidados',()=>{
 const {S,run}=setup();A.act(S,'space');A.act(S,'water');const saved=A.init(F.normalise(JSON.parse(JSON.stringify(S))));
 assert(saved.story.steps.includes('water'));assert.equal(run('careCurrent().next.key'),'carrier');
 assert(run("careSceneUI('rescue')").includes('wide-rescue-2.webp'));
});

test('consulta e repouso: ferramentas dentro da imagem e ações válidas de acordo com o progresso',()=>{
 const {S,run,actions}=setup();
 for(const k of ['space','water','carrier','transport'])A.act(S,k);
 let ui=run("careSceneUI('clinic')");assert(ui.includes('wide-clinic-0'));assert(ui.includes('item-stethoscope.webp'));assert(!ui.includes('<aside'));
 run("careTarget('check');careSelect('check');careTarget('check')");assert.deepEqual(actions,['check']);
 ui=run("careSceneUI('clinic')");assert(ui.includes('item-bandage.webp'));assert(ui.includes('wide-clinic-1'));
 run("careSelect('bandage');careTarget('bandage')");ui=run("careSceneUI('clinic')");assert(ui.includes('wide-clinic-2'));assert(ui.includes('wide-recovery-0'));assert(ui.includes('item-blanket.webp'));
 run("careSelect('rest');careTarget('rest')");A.act(S,'return');
 ui=run("careSceneUI('recover')");assert(ui.includes('item-pillow.webp'));assert(ui.includes('live-stage'));
 run("careSelect('bed');careTarget('bed');careSelect('food');careTarget('food');careTarget('love')");assert(A.has(S,'love'));
 ui=run("careSceneUI('recover')");assert(ui.includes('wide-recovery-3'));assert(ui.includes('data-key="prepare-home"'));assert(!ui.includes('care-tool'));
});
test('todos os fundos e sprites referenciados pela história existem',()=>{
 const {run}=setup();
 const files=run("Object.values(CARE_SCENES).flatMap(c=>c.frames.map(f=>f+'.webp').concat(c.steps.filter(s=>s.icon).map(s=>'item-'+s.icon+'.webp')))");
 for(const file of files)assert(fs.existsSync(path.join(__dirname,'../story',file)),file);
});
