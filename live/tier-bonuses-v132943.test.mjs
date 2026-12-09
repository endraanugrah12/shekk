import test from 'node:test';
import assert from 'node:assert/strict';
import '../assets/sect-wing-stats.js';
import '../assets/sect-equipment.js';
const tiers=globalThis.SECT_TIER_BONUS;
const combat=globalThis.SECT_EQUIPMENT.combat;

test('every one of 500 stages is deterministic, first stage has zero earned bonus',()=>{
 assert.equal(tiers.bonus(0).completed,0);
 assert.deepEqual([tiers.bonus(0).attack,tiers.bonus(0).hp],[0,0]);
 for(let realm=0;realm<50;realm++){
  const start=realm*realm*10000,step=((realm*2+1)*1000);
  for(let t=1;t<=10;t++){
   const tv=start+(t-1)*step;
   const b=tiers.bonus(tv);
   assert.equal(b.realmIndex,realm);
   assert.equal(b.tier,t);
   assert.equal(b.completed,realm*10+t-1);
   assert.equal(b.attack,b.completed*2);
   assert.equal(b.hp,b.completed*15);
  }
 }
 const cap=tiers.bonus(25000000);
 assert.equal(cap.completed,499);
 assert.equal(cap.attack,998);
 assert.equal(cap.hp,7485);
});

test('tier rewards trigger at exact boundaries, no reward for a partial tier',()=>{
 for(const [start,step] of [[0,1000],[10000,3000],[9000000,61000],[15210000,79000]]){
  const before=tiers.bonus(start+step-1),after=tiers.bonus(start+step);
  assert.equal(after.completed-before.completed,1);
  assert.equal(after.attack-before.attack,2);
  assert.equal(after.hp-before.hp,15);
 }
 for(const val of [-1,NaN,Infinity,'invalid',null])assert.equal(tiers.bonus(val).completed,0);
});

test('server/browser common combat formula adds stage attack and hp without changing wing rules',()=>{
 for(const tv of [0,1000,10000,40000,9000000,9610000,14440000,16000000]){
  const player={tuvi:tv,equipment:{}};
  const oldDamage=globalThis.SECT_WINGS.damage(tv);
  const oldHp=700+Math.round(Math.sqrt(tv)*5);
  const c=combat(player),b=tiers.bonus(tv);
  assert.equal(c.damage,oldDamage+b.attack);
  assert.equal(c.maxHp,oldHp+b.hp);
  assert.equal(c.baseDamage,c.damage);
  assert.equal(c.baseHp,c.maxHp);
  assert.equal(globalThis.SECT_WINGS.level(tv),globalThis.SECT_WINGS.thresholds.filter(n=>tv>=n).length);
  assert.equal(c.tierBonus.attack,b.attack);
  assert.equal(c.tierBonus.hp,b.hp);
 }
});

test('bonuses are derived, so repeated reads do not mutate or stack player data',()=>{
 const p={id:'test',tuvi:15210000,equipment:{},name:'Kiếm Tu'};
 const snapshot=JSON.stringify(p),a=combat(p),b=combat(p);
 assert.equal(a.damage,b.damage);
 assert.equal(a.maxHp,b.maxHp);
 assert.equal(JSON.stringify(p),snapshot);
});
