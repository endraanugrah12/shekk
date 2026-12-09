import '../assets/sect-linh-sung.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {fullPowerStats,LuanVo} from './luan-vo.mjs';
import {SurvivalEvent} from './survival-event.mjs';
import {FactionWar} from './faction-war.mjs';
const actor=i=>({id:'petuser'+i,name:'Linh Sủng '+i,skin:['kiemtu','tientu','matu','yeutu'][i%4],tuvi:100000,equipment:{},linhSungId:2,linhSungStar:4,linhSungOwned:[1,2]});
test('all combat stat snapshots retain the equipped pet skill',()=>{
 const p=actor(1),stats=fullPowerStats(p);assert.equal(stats.linhSung.id,2);assert.equal(stats.linhSung.star,4);
 const f={hp:Math.floor(stats.maxHp*.4),maxHp:stats.maxHp,stats};
 const healed=globalThis.SECT_LINH_SUNG.heal(f,1000);assert.ok(healed>0);assert.equal(globalThis.SECT_LINH_SUNG.heal(f,1001),0);
});
test('Luận Võ match retains pet info in fighter stats',()=>{
 const e=new LuanVo({autoPlayers:false,botEnabled:false,noticeSec:1,registerSec:10},()=>0.5);
 e.start(0);e.tick(1000);e.join(actor(1),1000);e.join(actor(2),1000);e.begin(2000);
 const f=e.rounds[0].matches[0].fighters[0];assert.equal(f.stats.linhSung.id,2);
});
test('Sinh Tồn 50 participants retain healing parameters',()=>{
 const users=Array.from({length:50},(_,i)=>actor(i)),e=new SurvivalEvent({},()=>users,()=>.4);
 e.start(0);e.phase='register';e.begin(1000);assert.equal(e.players.size,50);
 assert.ok([...e.players.values()].every(p=>p.stats.linhSung?.healPct>0));
});
test('Tiên–Ma 50 participants retain healing parameters',()=>{
 const users=Array.from({length:50},(_,i)=>actor(i)),e=new FactionWar(()=>.4);
 assert.equal(e.start(users,0),true);assert.equal(e.players.size,50);
 assert.ok([...e.players.values()].every(p=>p.stats.linhSung?.healPct>0));
});

test('Luận Võ refresh applies newly equipped pet to the visible actor and battle stats',()=>{
 const live=actor(7);const e=new LuanVo({autoPlayers:false},()=>.5,id=>id===live.id?live:null);
 e.addParticipant(live);live.linhSungId=5;live.linhSungStar=9;e.refreshPlayers();
 assert.equal(e.players.get(live.id).linhSungId,5);assert.equal(e.players.get(live.id).linhSungStar,9);
 assert.equal(e.players.get(live.id).stats.linhSung.id,5);
});
