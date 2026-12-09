import test from 'node:test';import assert from 'node:assert/strict';import '../assets/sect-haoquang.js';import '../assets/sect-wing-stats.js';import '../assets/sect-equipment.js';import '../assets/sect-phap-bao.js';
const HQ=globalThis.SECT_HAOQUANG,E=globalThis.SECT_EQUIPMENT;
test('legacy no aura; level 10 real stats and visibility independent',()=>{const p={tuvi:0,equipment:{}};const base=E.combat(p);assert.equal(HQ.level(p),0);p.auraLevel=10;p.auraEnabled=false;const s=E.combat(p);assert.equal(s.maxHp,base.maxHp+67500);assert.equal(s.damage,Math.round((base.damage+6750)*1.08));assert.equal(s.critChance,.08);assert.equal(s.phapBao.damageReduction,.06);assert.equal(s.phapBao.dodge,.05);});
test('upgrade exact cost, no negative balance, capped at 10',()=>{const p={auraStone:7},w={dust:HQ.dust.reduce((a,b)=>a+b,0)};assert.equal(HQ.upgrade(p,w,true),10);assert.equal(p.auraLevel,10);assert.equal(p.auraStone,7);assert.equal(w.dust,0);assert.equal(HQ.upgrade(p,w,true),0);assert.equal(HQ.upgrade({demo:true,auraStone:100},{dust:10000}),0);});
test('insufficient materials do not mutate',()=>{const p={auraStone:9},w={dust:499};assert.equal(HQ.upgrade(p,w),0);assert.deepEqual(p,{auraStone:9});assert.equal(w.dust,499);});

test('only Linh Thach required even with no aura stones',()=>{const p={},w={dust:500};assert.equal(HQ.upgrade(p,w),1);assert.equal(p.auraLevel,1);assert.equal(w.dust,0);assert.ok(!HQ.describe(p).includes(' đá'));});

test('all 10 aura levels x15, unchanged costs',()=>{const a=[0,300,600,975,1425,1950,2550,3300,4200,5250,6750];for(let i=0;i<=10;i++){const b=HQ.bonuses({auraLevel:i});assert.equal(b.attack,a[i]);assert.equal(b.hp,a[i]*10);}assert.deepEqual(HQ.dust,[0,500,1000,2000,3500,5000,8000,12000,18000,25000,40000]);});
