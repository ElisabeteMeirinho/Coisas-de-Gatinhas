const test=require('node:test'),assert=require('node:assert/strict'),F=require('../logic.js'),A=require('../adventure.js');
const state=()=>A.init(F.newState()),act=(s,...keys)=>keys.forEach(k=>assert(A.act(s,k).ok,k));
function reachPrepare(s){act(s,'box','start-rescue','space','water','carrier','transport','check','bandage','rest','return','bed','food','love','prepare-home')}
function renovate(s){for(let i=0;i<F.DEBRIS.length;i++)assert(F.cleanDebris(s,0,i));for(let i=0;i<F.STAINS.length;i++)assert(F.scrubArea(s,0,i,3));assert(F.buyUpgrade(s,0,'floor'));assert(F.buyUpgrade(s,0,'walls'))}
test('resgate e recuperação gratuitos; etapas ordenadas e recompensa única',()=>{const s=state();assert(!A.act(s,'transport').ok);assert(!A.act(s,'start-rescue').ok);act(s,'bush','box','start-rescue');assert(!A.act(s,'carrier').ok);act(s,'space','water','carrier','transport');assert.equal(s.coins,110);assert(!A.act(s,'transport').ok);assert(!A.act(s,'bandage').ok);act(s,'check','bandage','rest','return','bed','food','love','prepare-home');assert.equal(s.coins,200);assert(s.renovation[0].kit);assert.equal(s.story.stage,4);assert.equal(s.story.moments.length,3);assert(!A.act(s,'prepare-home').ok)});
test('reforma conecta moedas dos cinco minijogos com a história; pintura opcional',()=>{const s=state();reachPrepare(s);assert(!A.act(s,'open-map').ok);for(let i=0;i<F.DEBRIS.length;i++)assert(F.cleanDebris(s,0,i));for(let i=0;i<F.STAINS.length;i++)assert(F.scrubArea(s,0,i,3));assert(F.buyUpgrade(s,0,'floor'));assert(!F.buyUpgrade(s,0,'walls'));const r=s.rounds.busca=F.createRound('busca',1);r.targets.forEach((_,i)=>assert(F.findCat(r,i)));assert.equal(F.win(s,'busca',r),85);const r2=s.rounds.busca=F.createRound('busca',2);r2.targets.forEach((_,i)=>F.findCat(r2,i));assert.equal(F.win(s,'busca',r2),93);assert(F.buyUpgrade(s,0,'walls'));assert.equal(s.coins,78);assert(!s.renovation[0].painted);act(s,'open-map');assert.equal(s.story.stage,5)});
test('Fúria chega apenas por resgate e acolhimento; conclusão única',()=>{const s=state();reachPrepare(s);s.coins=1000;renovate(s);assert(F.buy(s,'bed'));assert(F.buy(s,'yarn'));assert(F.placeAt(s,'bed',0,30,75));assert(F.placeAt(s,'yarn',0,68,80));assert(!s.furia);act(s,'open-map','visit-garden');assert(!A.act(s,'meet-furia').ok);act(s,'gate','paw','blanket','meet-furia','furia-space','furia-wait','furia-carrier','bring-furia');assert(!s.furia);assert(!A.act(s,'finish-story').ok);act(s,'furia-check','furia-bed','furia-intro','finish-story');assert(s.furia);assert.equal(s.story.stage,9);assert.equal(A.chapter(s),4);assert(!A.act(s,'finish-story').ok);assert.equal(s.story.moments.length,6)});
test('estado e fotos persistem, ausências não reduzem confiança, tarefas diárias premiam uma vez',()=>{const s=state();reachPrepare(s);assert(A.interact(s,'suspiro','play').ok);assert(A.interact(s,'suspiro','food').ok);assert(A.photo(s,'suspiro'));A.markWin(s);const before=s.coins;assert(A.claim(s));assert.equal(s.coins,before+40);assert(!A.claim(s));s.story.photos['suspiro-food']='data:image/webp;base64,AAAA';const resumed=A.init(F.normalise(JSON.parse(JSON.stringify(s))));assert.equal(resumed.story.stage,4);assert.equal(resumed.story.bond.suspiro,s.story.bond.suspiro);assert.equal(resumed.story.photos['suspiro-food'],'data:image/webp;base64,AAAA');const d=A.daily(resumed,new Date(2030,1,1));assert(!d.claimed);assert.equal(d.care.length,0);assert.equal(resumed.story.bond.suspiro,s.story.bond.suspiro)});
test('ações e fotos de Fúria não podem ser desbloqueadas antes da chegada',()=>{const s=state();assert(!A.interact(s,'furia','play').ok);assert(!A.photo(s,'furia'));assert(!A.claim(s));assert(!A.ready(s));assert(!s.furia)});

function afterRescues(){
 const s=state();reachPrepare(s);s.coins=1000;renovate(s);
 act(s,'open-map','visit-garden','gate','paw','blanket','meet-furia','furia-space','furia-wait','furia-carrier','bring-furia','furia-check','furia-bed','furia-intro','finish-story');return s;
}
function winSearch(s){
 const r=s.rounds.busca=F.createRound('busca',s.levels.busca);r.targets.forEach((_,i)=>F.findCat(r,i));assert(F.win(s,'busca',r)>0);A.markWin(s,'busca');
}
function winMerge(s){
 const r=s.rounds.merge=F.createRound('merge',s.levels.merge,()=>0);r.grid=Array(25).fill(null);for(let i=0;i<4;i++)r.grid[i]={type:r.type,rank:r.target-1};
 assert(F.mergeMove(r,0,1));assert(F.mergeDeliver(r));assert(F.win(s,'merge',r)>0);A.markWin(s,'merge');
}
test('save antigo depois do resgate reabre capítulo 4 sem alterar moedas, vínculo ou objetos',()=>{
 const s=afterRescues();s.coins=432;assert(F.buy(s,'bed'));assert(F.placeAt(s,'bed',0,30,70));const raw=JSON.parse(JSON.stringify(s));delete raw.story.chapterWins;
 const saved=A.init(F.normalise(raw));
 assert.equal(saved.story.stage,9);assert.equal(A.stage(saved),'friendship');assert.equal(A.completedChapters(saved),3);assert(saved.furia);assert.equal(saved.coins,s.coins);assert.deepEqual(saved.placements,s.placements);
});
test('capítulos 4–8: dois desafios diferentes, reforma real, resgate e decoração; final abre vida contínua',()=>{
 const s=afterRescues();assert(!A.act(s,'friend-furia').ok);assert(!A.act(s,'friend-challenge').ok);
 act(s,'friend-suspiro','friend-furia','friend-together','friend-challenge');
 assert.equal(A.stage(s),'playquest');assert(!A.act(s,'open-attic').ok);
 winSearch(s);winSearch(s);assert.deepEqual(s.story.chapterWins,['busca']);assert(!A.act(s,'open-attic').ok);
 const resumed=A.init(F.normalise(JSON.parse(JSON.stringify(s))));assert.deepEqual(resumed.story.chapterWins,['busca']);
 winMerge(resumed);act(resumed,'open-attic');assert.equal(A.chapter(resumed),5);
 assert(!A.act(resumed,'attic-letter').ok);act(resumed,'attic-key','attic-chest','attic-letter','restore-attic');assert.equal(resumed.unlocked,2);assert(!A.act(resumed,'open-garden').ok);
 assert(F.buyUpgrade(resumed,1,'kit'));for(let i=0;i<F.DEBRIS.length;i++)assert(F.cleanDebris(resumed,1,i));for(let i=0;i<F.STAINS.length;i++)assert(F.scrubArea(resumed,1,i,3));assert(F.buyUpgrade(resumed,1,'floor'));assert(!A.act(resumed,'open-garden').ok);assert(F.buyUpgrade(resumed,1,'walls'));
 act(resumed,'open-garden','garden-gate','garden-water','garden-tunnel','hear-guest');assert.equal(A.chapter(resumed),7);assert(!A.act(resumed,'guest-safe').ok);act(resumed,'guest-space','guest-water','guest-blanket','guest-safe');
 assert.equal(A.chapter(resumed),8);assert(!A.act(resumed,'celebrate-home').ok);
 resumed.coins+=500;
 for(const [i,id] of ['bed','yarn','bowls','wand'].entries()){assert(F.buy(resumed,id));assert(F.placeAt(resumed,id,i%2,25+i*13,75))}
 act(resumed,'celebrate-home');assert.equal(A.stage(resumed),'ongoing');assert.equal(A.completedChapters(resumed),8);assert.equal(A.chapter(resumed),8);assert(!A.act(resumed,'celebrate-home').ok);
 const again=A.init(F.normalise(JSON.parse(JSON.stringify(resumed))));assert.equal(again.story.stage,16);assert.equal(again.story.moments.length,12);assert(again.furia);
 assert(A.interact(again,'suspiro','play').ok);assert(A.interact(again,'furia','play').ok);assert(A.photo(again,'furia'));A.markWin(again,'busca');assert(A.claim(again));assert(!A.claim(again));
});
test('segundo cômodo já reformado não é resetado ao chegar ao sótão',()=>{
 const s=afterRescues();s.unlocked=2;s.renovation[1].kit=true;s.renovation[1].floor=true;s.renovation[1].restored=true;
 s.story.stage=11;act(s,'attic-key','attic-chest','attic-letter','restore-attic');assert(A.playroomReady(s));act(s,'open-garden');assert.equal(A.stage(s),'garden');
});
