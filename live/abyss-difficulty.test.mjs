import test from 'node:test';
import assert from 'node:assert/strict';
import {AbyssEvent,abyssRealmIndex} from './abyss-event.mjs';
const person=(id,tuvi=0,equipment={})=>({id,name:id,skin:'kiemtu',tuvi,forgeLevel:9,equipment});
test('abyss scales mobs and boss based on participating cultivation realm and party size',()=>{
 const weak=new AbyssEvent();weak.start([person('a',0)],1000);
 const strong=new AbyssEvent();strong.start([person('a',2000000),person('b',1800000)],1000);
 assert.ok(strong.monsters[0].maxHp>weak.monsters[0].maxHp);
 assert.ok(strong.difficulty.bossHp>weak.difficulty.bossHp);
 assert.ok(strong.difficulty.realmIndex>weak.difficulty.realmIndex);
 assert.equal(abyssRealmIndex(10000),1);
});
test('real HP and monster damage are server-owned and HP follows cultivation equipment',()=>{
 const e=new AbyssEvent({monsterHp:100000});const p=person('p',1000,{head:'mu_do'});
 e.start([p],1000);let f=e.snapshot().players[0];
 assert.ok(f.maxHp>2100);const before=f.hp;
 e.tick([p],2000);assert.ok(f.hp<before);
 p.equipment={head:'mu_trang'};e.tick([p],3000);assert.ok(f.hp<=f.maxHp);
 assert.ok(e.monsters.some(m=>Number.isFinite(m.lastHit)));
});
