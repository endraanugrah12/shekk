import test from 'node:test';import assert from 'node:assert/strict';
import {FactionWar,normalizeWarRewards,grantWarRewards} from './faction-war.mjs';
const users=Array.from({length:8},(_,i)=>({id:'p'+i,name:'P'+i,equipment:{}}));
function battle(rewards){const e=new FactionWar(()=>.8,{rewards});e.start(users,0);for(const [i,p]of [...e.players.values()].entries())Object.assign(p,{activeSeconds:60,damage:100+i,kills:8-i});return e;}
test('reward config validates all five ranks and permits zero while keeping finite bounds',()=>{
 const r=normalizeWarRewards({win:-2,lose:9e9,draw:'bad',top:[0,12.9,NaN,null,'']});assert.deepEqual(r,{win:0,lose:1000000,draw:100,top:[0,12,60,40,20]});
 const e=new FactionWar();e.configure({rewards:{win:999,top:[5]}});const copy=new FactionWar(Math.random,JSON.parse(JSON.stringify({...e.config,rewards:e.rewards})));assert.deepEqual(copy.rewards,e.rewards);
});
test('top bonuses stack with each faction award and reward terms lock when battle starts',()=>{
 const e=battle({win:400,lose:80,draw:150,top:[50,40,30,20,10]});e.score={tien:10,ma:0};e.configure({rewards:{win:1,lose:2,top:[1,1,1,1,1]}});
 const out=e.tick(users,300000);assert.equal(out.finished,true);assert.equal(e.topAwards.length,5);
 for(const a of out.awards){assert.equal(a.baseAmount,a.team==='tien'?400:80);assert.equal(a.bonusAmount,a.rank?[50,40,30,20,10][a.rank-1]:0);assert.equal(a.amount,a.baseAmount+a.bonusAmount);}
 assert.equal(e.tick(users,300001).finished,undefined);assert.equal(e.resultUntil,325000);e.tick(users,324999);assert.equal(e.phase,'result');e.tick(users,325000);assert.equal(e.phase,'idle');e.start(users,326000);assert.equal(e.matchRewards.win,1);
});
test('ineligible or zero-kill players cannot receive top bonuses; ties resolve consistently',()=>{
 const e=battle();const [a,b,c,d]=e.players.values();a.activeSeconds=59;a.kills=100;b.damage=0;b.kills=99;c.kills=d.kills=5;c.damage=d.damage=500;
 for(const p of [...e.players.values()].slice(4))p.kills=0;
 e.tick(users,300000);assert.equal(e.awards.some(r=>r.id===a.id||r.id===b.id),false);assert.equal(e.topAwards.length,2);assert.deepEqual(e.topAwards.map(r=>r.id),[c.id,d.id].sort());assert.ok(e.awards.every(r=>r.baseAmount===100));assert.ok(e.awards.filter(r=>!r.rank).every(r=>r.bonusAmount===0));
});
test('demo previews top awards but never grants real rewards; cancelled battle grants none',()=>{
 const e=new FactionWar();e.start(users,0,true);for(const p of e.players.values())Object.assign(p,{activeSeconds:61,damage:10,kills:1});assert.deepEqual(e.tick(users,300000).awards,[]);assert.equal(e.topAwards.length,5);const q=battle();q.stop(100000);assert.deepEqual(q.awards,[]);
});
test('reward snapshots are detached and combined awards respect wallet cap',()=>{
 const e=battle();e.tick(users,300000);const s=e.snapshot();s.matchRewards.top[0]=-1;s.rewards.top[0]=-2;s.topAwards[0].amount=-3;assert.equal(e.matchRewards.top[0],100);assert.ok(e.topAwards[0].amount>0);
 const a=e.awards[0],player={...users[0],personal:{dust:999999995}},receipt=grantWarRewards([a],new Map([[a.id,player]]),{},Date.now());assert.equal(receipt[0].amount,5);assert.equal(player.personal.dust,1e9);
});
