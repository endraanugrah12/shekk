import test from 'node:test';
import assert from 'node:assert/strict';
import '../assets/sect-wing-stats.js';
import '../assets/sect-phap-bao.js';
import '../assets/sect-di-hoa.js';
import '../assets/sect-linh-sung.js';
import '../assets/sect-equipment.js';
const e=globalThis.SECT_EQUIPMENT,pet=globalThis.SECT_LINH_SUNG;
test('crit base 175% and tier nine 30 points; proc probability unchanged',()=>{
 const p={tuvi:0,equipment:{},forgeLevel:0,diHoaStar:9};
 assert.ok(Math.abs(e.combat(p).critMultiplier-2.05)<1e-8);
 assert.equal(e.combat(p).critChance,0);
});
test('pet heals owner percentage of maximum only when low; records visible feedback and obeys cooldown',()=>{
 const f={hp:490,maxHp:1000,stats:{linhSung:{healPct:.08}}};
 assert.equal(pet.heal(f,1000),80);assert.equal(f.hp,570);
 assert.equal(f.lastHeal,80);assert.equal(f.lastLinhSungHealAt,1000);assert.equal(f.healingDone,80);
 assert.equal(pet.heal(f,2000),0);
 assert.equal(pet.heal({...f,hp:0},31001),0);
 assert.equal(pet.heal({...f,hp:750,linhSungReadyAt:0},31001),0);
});
