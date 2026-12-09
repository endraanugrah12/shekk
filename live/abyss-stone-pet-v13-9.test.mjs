import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {AbyssEvent,abyssConfig} from './abyss-event.mjs';

test('Thâm Uyên offers separately configurable, bounded Linh Thạch rewards',()=>{
 const c=abyssConfig({monsterStoneReward:8,bossStoneReward:150,monsterReward:25,bossReward:200});
 assert.equal(c.monsterStoneReward,8);assert.equal(c.bossStoneReward,150);
 assert.equal(c.monsterReward,25);assert.equal(c.bossReward,200);
 assert.equal(abyssConfig({monsterStoneReward:-10,bossStoneReward:9999999}).monsterStoneReward,0);
 assert.equal(abyssConfig({bossStoneReward:9999999}).bossStoneReward,100000);
});

test('killing one small monster awards tu vi and the configured Linh Thạch only once',()=>{
 const v={id:'real',name:'Thử',tuvi:1000,skin:'kiemtu'};
 const e=new AbyssEvent({maxMonsters:1,monsterHp:10,monsterStoneReward:7});
 e.start([v],1000);const mob=e.monsters[0];mob.hp=1;
 Object.assign(e.players.get(v.id),globalThis.SECT_ABYSS_AI.point(mob));
 const hit=e.tick([v],2000);
 const r=hit.awards.filter(a=>a.kind==='monster');
 assert.equal(r.length,1);assert.equal(r[0].stoneAmount,7);assert.equal(r[0].amount,25);
 assert.equal(e.tick([v],2000).awards.filter(a=>a.kind==='monster').length,0);
});

test('overlay draws Linh Sủng in its separate Abyss renderer and control has both reward fields',()=>{
 const overlay=fs.readFileSync(new URL('./overlay.html',import.meta.url),'utf8');
 const control=fs.readFileSync(new URL('./control.html',import.meta.url),'utf8');
 assert.match(overlay,/SECT_LINH_SUNG_ART\.draw\(ctx,\{\.\.\.v,linhSungId:p\.linhSungId/);
 assert.match(control,/id="abyssMobStoneReward"/);assert.match(control,/id="abyssBossStoneReward"/);
 assert.match(control,/monsterStoneReward:\+el\('abyssMobStoneReward'\)/);
});
