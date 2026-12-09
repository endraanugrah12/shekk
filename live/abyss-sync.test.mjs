import test from 'node:test';
import assert from 'node:assert/strict';
import {AbyssEvent} from './abyss-event.mjs';
const player=(id)=>({id,name:'Dao huu '+id,skin:'kiemtu',tuvi:1000,forgeLevel:2,divineWeapon:'Thần Binh',equipment:{weapon:{level:2}},demo:false});
test('auto-enroll main arena cultivators and synchronize live character identity and gear',()=>{
 const event=new AbyssEvent();const a=player('a'),b=player('b');assert.equal(event.start([a,b],1000),true);
 assert.equal(event.snapshot().players.length,2);assert.equal(event.snapshot().players[0].skin,'kiemtu');
 a.skin='matu';a.tuvi=5000;a.forgeLevel=5;a.equipment={weapon:{level:5}};
 event.tick([a,b],2000);const p=event.snapshot().players.find(x=>x.id==='a');
 assert.equal(p.skin,'matu');assert.equal(p.tuvi,5000);assert.equal(p.forgeLevel,5);assert.equal(p.equipment.weapon.level,5);
 const c=player('c');event.tick([a,b,c],3000);assert.equal(event.snapshot().players.length,3);
});
test('boss appears at 2 min, small kills reward 25 and boss can reward 200 once',()=>{
 const event=new AbyssEvent({monsterHp:10,bossHp:100,monsterReward:25,bossReward:200});const a=player('a');event.start([a],1000);Object.assign(event.players.get(a.id),globalThis.SECT_ABYSS_AI.point(event.monsters[0]));
 const early=event.tick([a],2000);assert.equal(early.awards.some(x=>x.kind==='monster'&&x.amount===25),true);
 const late=event.tick([a],121000);assert.ok(event.boss||event.bossDefeated);
 let bossAwards=late.awards.filter(x=>x.kind==='boss');
 for(let at=122000;at<165000;at+=1000)bossAwards.push(...event.tick([a],at).awards.filter(x=>x.kind==='boss'));
 assert.equal(bossAwards.length,1);assert.equal(bossAwards[0].amount,200);
});
test('five-minute event stops and preserves players in server roster',()=>{
 const event=new AbyssEvent();const a=player('a');event.start([a],1000);
 assert.equal(event.tick([a],301000).ended,true);assert.equal(event.phase,'idle');
 assert.equal(a.tuvi,1000);
});
