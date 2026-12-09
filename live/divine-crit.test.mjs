import test from 'node:test';
import assert from 'node:assert/strict';
import '../assets/sect-wing-stats.js';
import '../assets/sect-equipment.js';
const eq=globalThis.SECT_EQUIPMENT;
test('unowned weapon gives no critical chance',()=>{assert.equal(eq.combat({tuvi:100}).critChance,0);assert.equal(eq.rollAttack({tuvi:100},0).critical,false);});
test('every Thần Binh star contributes 2% up to 18%',()=>{for(let star=1;star<=9;star++)assert.equal(Math.round(eq.combat({tuvi:100,forgeLevel:star,divineWeapon:`Thần Binh ${star}★`}).critChance*100),star*2);});
test('crit damage is 175% and non-critical is unchanged',()=>{const player={tuvi:100,forgeLevel:9,divineWeapon:'Thần Binh 9★'};const base=eq.combat(player).damage;assert.equal(eq.rollAttack(player,()=>0).damage,Math.round(base*1.75));assert.equal(eq.rollAttack(player,()=>0).critical,true);assert.equal(eq.rollAttack(player,()=>0.999).damage,base);});
test('saved name provides legacy star fallback',()=>assert.equal(eq.combat({tuvi:0,divineWeapon:'Thần Binh 5★'}).critChance,.1));
