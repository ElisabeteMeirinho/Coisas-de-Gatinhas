const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),F=require('../logic.js'),A=require('../adventure.js');
const script=fs.readFileSync(path.join(__dirname,'../story-interact.js'),'utf8');
function setup(){
 const S=A.init(F.newState()); A.act(S,'box'); A.act(S,'start-rescue');const actions=[];
 const c=vm.createContext({A,S,page:'story',lastStoryText:'',storyAssets:'story/',document:{addEventListener(){},querySelector(){return null}},storyFrame:(file,alt,extra)=>'<img src="'+file+'" alt="'+alt+'">'+extra,storyWrap:(t,k,d,v,s)=>v+s,storyMeter:()=>'<div class="meter"></div>',storyButton:(label,key)=>'<button data-key="'+key+'">'+label+'</button>',runStoryAction:key=>{actions.push(key);A.act(S,key)},setTimeout:(fn)=>fn()});
 vm.runInContext(script,c);return {S,actions,c,run:s=>vm.runInContext(s,c)};
}
test('resgate mostra a atitude correspondente e somente a próxima interação',()=>{
 const {S,run}=setup(); let ui=run("careSceneUI('rescue')");
 assert(ui.includes('rescue-wary.webp'));assert(ui.includes('care-wait'));assert(!ui.includes('care-tool'));assert(!ui.includes('story-task'));
 A.act(S,'space');ui=run("careSceneUI('rescue')");assert(ui.includes('rescue-calm.webp'));assert(ui.includes('Tigela de água'));assert(!ui.includes('Manta macia'));
 A.act(S,'water');ui=run("careSceneUI('rescue')");assert(ui.includes('rescue-drink.webp'));assert(ui.includes('Manta macia'));assert(!ui.includes('Tigela de água'));
 A.act(S,'carrier');ui=run("careSceneUI('rescue')");assert(ui.includes('rescue-carrier.webp'));assert(ui.includes('Levar à veterinária'));assert(!ui.includes('care-tool'));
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
 assert(run("careSceneUI('rescue')").includes('rescue-drink.webp'));
});
