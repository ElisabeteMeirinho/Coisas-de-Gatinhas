const Energy={REGEN:90000,
 tick(){const now=Date.now();if(S.last>now)S.last=now;if(S.energy>=S.max){S.last=now;return}const n=Math.floor((now-S.last)/this.REGEN);if(n>0){S.energy=Math.min(S.max,S.energy+n);S.last+=n*this.REGEN;if(S.energy>=S.max)S.last=now;Save.write(S)}},
 spend(n){this.tick();if(S.energy<n)return false;if(S.energy>=S.max)S.last=Date.now();S.energy-=n;return true},
 add(n){this.tick();S.energy=Math.min(S.max,S.energy+n);if(S.energy>=S.max)S.last=Date.now()},
 left(){if(S.energy>=S.max)return '';const s=Math.max(1,Math.ceil((this.REGEN-(Date.now()-S.last))/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
};
