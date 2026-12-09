import test from 'node:test';import assert from 'node:assert/strict';
import {IslandHunt,islandConfig,ISLAND_DEFAULTS,ISLAND_MAX_PLAYERS,ISLAND_RX,ISLAND_RY} from './island-hunt.mjs';
import {BOSS_ISLANDS,MAP_WIDTH,MAP_HEIGHT} from '../assets/shekk-10-islands-map.js';

const party=(n,extra={})=>Array.from({length:n},(_,i)=>({id:'u'+i,name:'Tu sĩ '+i,tuvi:5000+i*100,forgeLevel:1,...extra}));
const run=(e,viewers,from,seconds,stepMs=250)=>{const awards=[];for(let t=stepMs;t<=seconds*1000;t+=stepMs)awards.push(...e.tick(viewers,from+t).awards);return awards;};

test('config is clamped to safe bounds',()=>{
 const c=islandConfig({durationSec:5,monstersPerIsland:99,bossEveryKills:0,bossHp:1,intervalMin:1});
 assert.equal(c.durationSec,60);assert.equal(c.monstersPerIsland,8);assert.equal(c.bossEveryKills,1);assert.equal(c.bossHp,100);assert.equal(c.intervalMin,5);
 assert.deepEqual(islandConfig({}),{...ISLAND_DEFAULTS});
});

test('start opens ten islands with monsters and spreads fighters evenly',()=>{
 const e=new IslandHunt(),viewers=party(50);assert.equal(e.start(viewers,1000),true);assert.equal(e.start(viewers,1000),false);
 assert.equal(e.islands.length,10);
 for(const isl of e.islands){assert.equal(isl.monsters.length,ISLAND_DEFAULTS.monstersPerIsland);assert.equal(isl.boss,null);}
 const perIsland=new Map();for(const p of e.players.values())perIsland.set(p.islandTier,(perIsland.get(p.islandTier)||0)+1);
 assert.equal(e.players.size,50);assert.equal(perIsland.size,10);
 for(const n of perIsland.values())assert.equal(n,5);
});

test('player cap is 50 and extra viewers wait',()=>{
 const e=new IslandHunt();e.start(party(60),1000);
 assert.equal(e.players.size,ISLAND_MAX_PLAYERS);assert.equal(e.waitingCount,10);
});

test('fighters march over the bridge to their island and then farm there',()=>{
 const e=new IslandHunt(),viewers=party(10);e.start(viewers,0);
 const f=e.players.get('u0'),isl=e.island(f.islandTier);
 assert.equal(f.mode,'march');
 let crossedBridge=false;
 for(let t=250;t<=40000;t+=250){e.tick(viewers,t);if(Math.hypot(f.x-isl.bridge.x,f.y-isl.bridge.y)<40)crossedBridge=true;if(f.mode==='farm')break;}
 assert.ok(crossedBridge,'đi qua điểm cầu');assert.equal(f.mode,'farm');
 assert.ok(Math.abs(f.x-isl.x)<=ISLAND_RX+5&&Math.abs(f.y-isl.y)<=ISLAND_RY+5,'đứng trên đảo');
});

test('islands, monsters and fighters stay inside the 4K map',()=>{
 const e=new IslandHunt({monsterHp:10},()=>.5),viewers=party(20);e.start(viewers,0);run(e,viewers,0,60);
 const inMap=o=>o.x>=0&&o.x<=MAP_WIDTH&&o.y>=0&&o.y<=MAP_HEIGHT;
 for(const isl of e.islands){assert.ok(inMap(isl));for(const m of isl.monsters)assert.ok(inMap(m));}
 for(const p of e.players.values())assert.ok(inMap(p));
 assert.equal(BOSS_ISLANDS.length,10);
});

test('farming kills monsters, respawns them, summons the island boss and pays awards',()=>{
 const e=new IslandHunt({monsterHp:10,bossHp:100,bossEveryKills:3,durationSec:600}),viewers=party(20);e.start(viewers,0);
 const awards=run(e,viewers,0,300);
 assert.ok(e.totalKills>20,'đã hạ nhiều quái: '+e.totalKills);
 assert.ok(e.islands.every(i=>i.monsters.length+i.respawns.length===ISLAND_DEFAULTS.monstersPerIsland),'quái luôn được bù');
 assert.ok(e.bossKills>=1,'có boss bị hạ: '+e.bossKills);
 assert.ok(awards.some(a=>a.kind==='monster'&&a.amount===ISLAND_DEFAULTS.monsterReward));
 assert.ok(awards.some(a=>a.kind==='boss'&&a.amount===ISLAND_DEFAULTS.bossReward&&a.stoneAmount===ISLAND_DEFAULTS.bossStoneReward));
 assert.ok(awards.every(a=>Number.isFinite(a.amount)&&a.id));
});

test('boss waits for the kill threshold and respawn cooldown',()=>{
 const e=new IslandHunt({monsterHp:10,bossHp:100000000,bossEveryKills:50,durationSec:600}),viewers=party(10);e.start(viewers,0);
 run(e,viewers,0,60);assert.ok(e.islands.every(i=>i.boss===null),'chưa đủ số quái bị hạ');
 const isl=e.islands[0];isl.sinceBoss=50;isl.bossReadyAt=100000;e.tick(viewers,61000);assert.equal(isl.boss,null,'đang chờ hồi boss');
 e.tick(viewers,100500);assert.ok(isl.boss);assert.equal(isl.boss.name,isl.bossName);assert.equal(isl.sinceBoss,0);
});

test('fallen fighters respawn at the sanctuary and walk back to their island',()=>{
 const e=new IslandHunt(),viewers=party(2);e.start(viewers,0);run(e,viewers,0,30);
 const f=e.players.get('u0');f.hp=0;f.mode='dead';f.respawnAt=40000;
 e.tick(viewers,39000);assert.equal(f.hp,0);
 e.tick(viewers,40250);assert.ok(f.hp>0);assert.equal(f.mode,'march');
});

test('demo/bot fighters are marked so the server never pays them',()=>{
 const e=new IslandHunt({monsterHp:10}),viewers=party(10,{demo:true});e.start(viewers,0);
 const awards=run(e,viewers,0,120);assert.ok(awards.length>0);assert.ok(awards.every(a=>a.demo===true));
});

test('leaving fighters keep progress and rejoin on the same island',()=>{
 const e=new IslandHunt(),viewers=party(4);e.start(viewers,0);run(e,viewers,0,20);
 const before=e.players.get('u1'),tier=before.islandTier;
 e.tick(viewers.filter(v=>v.id!=='u1'),20250);assert.equal(e.players.has('u1'),false);
 e.tick(viewers,20500);assert.equal(e.players.get('u1').islandTier,tier);
});

test('round ends on time and snapshot is compact JSON',()=>{
 const e=new IslandHunt({durationSec:60}),viewers=party(50);e.start(viewers,0);run(e,viewers,0,20);
 const snap=e.snapshot(20000);const json=JSON.stringify(snap);assert.ok(json.length<60000,'snapshot '+json.length+' bytes');
 assert.equal(snap.islands.length,10);assert.equal(snap.players.length,50);
 const result=e.tick(viewers,60000);assert.ok(result.ended);assert.equal(e.phase,'idle');
});

test('auto schedule opens the event only when allowed',()=>{
 const e=new IslandHunt({autoEnabled:true,intervalMin:5}),viewers=party(3);
 e.tick(viewers,1000,true);assert.equal(e.phase,'idle');assert.ok(e.nextAt>0);
 assert.equal(e.tick(viewers,e.nextAt,false).started,false);
 assert.equal(e.tick(viewers,e.nextAt,true).started,true);assert.equal(e.phase,'active');
});
