import test from 'node:test';
import assert from 'node:assert/strict';
import '../assets/sect-wing-stats.js';
import '../assets/sect-phap-bao.js';
import '../assets/sect-equipment.js';
const PB=globalThis.SECT_PHAP_BAO, EQ=globalThis.SECT_EQUIPMENT;
test('12 distinct artifacts and tier-to-tier costs',()=>{
 assert.equal(PB.names.length,12);assert.equal(new Set(PB.names).size,12);
 assert.equal(PB.upgradeCosts[2],100);assert.equal(PB.upgradeCosts[12],25000);
 assert.equal(PB.tierOf({phapBaoTier:100}),12);assert.equal(PB.tierOf({}),0);
});
test('upgrade is atomic for wallet and only advances one tier',()=>{
 const p={phapBaoTier:1},wallet={dust:350};
 let r=PB.upgrade(p,wallet);assert.equal(r.ok,true);assert.equal(p.phapBaoTier,2);assert.equal(wallet.dust,250);
 r=PB.upgrade(p,wallet);assert.equal(r.ok,true);assert.equal(p.phapBaoTier,3);assert.equal(wallet.dust,0);
 r=PB.upgrade(p,wallet);assert.equal(r.ok,false);assert.equal(p.phapBaoTier,3);assert.equal(wallet.dust,0);
});
test('every stage unlocks cumulative stats without changing older characters with no artifact',()=>{
 const base=EQ.combat({tuvi:10000});const one=EQ.combat({tuvi:10000,phapBaoTier:1});
 assert.equal(one.damage,Math.round(base.damage*1.03));assert.equal(one.maxHp,base.maxHp);
 const top=EQ.combat({tuvi:10000,phapBaoTier:12});
 assert.equal(top.damage,Math.round(base.damage*1.36));assert.equal(top.maxHp,Math.round(base.maxHp*1.03));
 assert.equal(top.critChance,.02);assert.equal(top.critMultiplier,1.8);
 assert.equal(top.phapBao.lifesteal,.03);assert.equal(top.phapBao.armorPierce,.03);
 assert.equal(top.phapBao.skillDamage,.10);
});
test('no level or currency beyond tier 12',()=>{
 const p={phapBaoTier:12},wallet={dust:99999};
 assert.equal(PB.upgrade(p,wallet).ok,false);assert.equal(wallet.dust,99999);
 assert.equal(PB.tierOf(p),12);
 assert.equal(PB.upgrade({phapBaoTier:3,demo:true},wallet).ok,false);
});
