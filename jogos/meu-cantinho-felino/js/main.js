let S=normalizeState(Save.load());
Energy.tick();Characters.init();Ads.init();Reforms.check();Orders.init();
UI.hud();UI.board();UI.orders();UI.reform();UI.generator();UI.updateHint();
$('box').onclick=()=>Board.spawn('workshop');$('gift').onclick=UI.gift;$('cfg').onclick=()=>UI.panel('cfg');
$('energy').onclick=()=>UI.panel('loj');$('hint').onclick=()=>UI.hint();
$('choose-material').onclick=()=>Board.spawn('care');$('sell').onclick=()=>UI.sellSelected();$('store').onclick=()=>UI.storeSelected();$('catalog').onclick=()=>UI.catalog();
$('mclose').onclick=UI.close;document.querySelectorAll('#nav button').forEach(b=>b.onclick=()=>UI.panel(b.dataset.p));
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('modal').hidden)UI.close();else UI.clearSelection()}});
setInterval(()=>{const old=S.energy;Energy.tick();UI.hud();if(old!==S.energy){UI.generator();UI.updateHint()}},1000);
Story.init();ChallengeHub.init();

