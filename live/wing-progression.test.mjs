import test from 'node:test';
import assert from 'node:assert/strict';
import '../assets/sect-wing-stats.js';
import '../assets/sect-equipment.js';
const w=globalThis.SECT_WINGS;
test('all 14 wing awards happen every two realms without changing previous nine',()=>{
 const milestones=[40000,160000,360000,640000,1000000,1440000,1960000,2560000,3240000,4000000,4840000,5760000,6760000,7840000];
 const bonuses=[100,200,300,400,500,600,700,850,1000,1150,1300,1500,1750,2000];
 assert.equal(w.level(0),0);assert.equal(w.bonus(0),0);
 milestones.forEach((tv,i)=>{assert.equal(w.level(tv-1),i);assert.equal(w.level(tv),i+1);assert.equal(w.bonus(tv),bonuses[i]);});
 assert.equal(w.level(9000000),15);assert.equal(w.bonus(9000000),2300);
});
test('new wings increase real combat damage by the bonus difference',()=>{
 const combat=globalThis.SECT_EQUIPMENT.combat;
 for(const tv of [4000000,4840000,5760000,6760000,7840000]){
   const player={tuvi:tv,equipment:{}};
   assert.equal(combat(player).damage,Math.round(40+Math.sqrt(tv))+w.bonus(tv)+globalThis.SECT_TIER_BONUS.bonus(tv).attack);
 }
});
