import * as B from '../js/battle.js';
import { GYMS } from '../js/world.js';
for (const st of [1,4,7]) for (const L of [10,11]) { let w=0; for(let k=0;k<100;k++){ const party=[B.makeMon(st,L),B.makeMon(10,L-1),B.makeMon(69,L-1)]; const foes=GYMS[0].team.map(([s,l])=>B.makeMon(s,l,{ivMax:true})); const b=B.newBattle({kind:'trainer',party,foes,ai:2,name:'x'}); b.p.items={potion:3};
 for(let t=0;t<200&&!b.over;t++){if(b.need){B.forceSwitch(b,party.findIndex(m=>m.hp>0));continue}const a=B.chooseAI(b,b.p,2);if(a.k==='item')b.p.items[a.id]--;B.turn(b,a)} if(b.result==='win')w++;} console.log('starter',st,'L',L,w+'%'); }
