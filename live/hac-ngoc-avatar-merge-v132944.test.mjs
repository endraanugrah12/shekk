import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../assets/sect-wing-stats.js';
import '../assets/sect-equipment.js';

test('Hắc Ngọc avatar control remains part of server and overlay',()=>{
 const server=fs.readFileSync(new URL('./server.mjs',import.meta.url),'utf8');
 const overlay=fs.readFileSync(new URL('./overlay.html',import.meta.url),'utf8');
 assert.match(server,/avatarEnabled/);
 assert.match(server,/profilePictureUrl/);
 assert.match(overlay,/sect-live-nameplates\.js/);
 const names=fs.readFileSync(new URL('../assets/sect-live-nameplates.js',import.meta.url),'utf8');
 assert.match(names,/avatar/i);
});
test('19 star wings and stage bonus share single base combat formula',()=>{
 for(const [tv,star] of [[8999999,14],[9000000,15],[10240000,16],[11560000,17],[12960000,18],[14440000,19]]){
  const player={id:'user',tuvi:tv,equipment:{},name:'Người chơi'};
  const before=JSON.stringify(player),b=globalThis.SECT_TIER_BONUS.bonus(tv);
  const combat=globalThis.SECT_EQUIPMENT.combat(player);
  assert.equal(globalThis.SECT_WINGS.level(tv),star);
  assert.equal(combat.damage,globalThis.SECT_WINGS.damage(tv)+b.attack);
  assert.equal(combat.maxHp,700+Math.round(Math.sqrt(tv)*5)+b.hp);
  assert.equal(JSON.stringify(player),before);
 }
});
