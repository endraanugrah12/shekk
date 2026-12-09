import test from 'node:test';import assert from 'node:assert/strict';
import '../assets/sect-linh-sung.js';
const api=globalThis.SECT_LINH_SUNG;
test('starter pet gives HP and percent healing, no free rare pets',()=>{const p={id:'u',linhSungId:1,linhSungStar:1,linhSungOwned:[1]};assert.equal(api.bonuses(p).hpPct,.03);assert.equal(api.bonuses(p).healPct,.03);assert.equal(api.choose(p,6).ok,false)});
test('star 9 caps bonuses and does not exceed twenty percent HP or ten percent healing',()=>{const p={id:'a',linhSungId:6,linhSungStar:9};const b=api.bonuses(p);assert.equal(b.hpPct,.20);assert.equal(b.healPct,.10)});
test('upgrade debits stones once and rejects insufficient funds',()=>{const p={id:'b',linhSungStar:1},w={dust:120};assert.equal(api.upgrade(p,w).ok,true);assert.equal(w.dust,0);assert.equal(api.starOf(p),2);assert.equal(api.upgrade(p,w).ok,false)});
test('unlock then equip a rarer pet',()=>{const p={id:'c',linhSungOwned:[1]},w={dust:2500};assert.equal(api.unlock(p,2,w).ok,true);assert.equal(w.dust,0);assert.equal(api.choose(p,2).ok,true);assert.equal(p.linhSungId,2)});
test('healing triggers only under sixty percent, thirty-second cooldown, no resurrection',()=>{const f={hp:500,maxHp:1000,stats:{linhSung:{healPct:.08}}};assert.equal(api.heal(f,1000),80);assert.equal(api.heal(f,1001),0);f.hp=590;assert.equal(api.heal(f,31000),80);f.hp=0;assert.equal(api.heal(f,62000),0)});
