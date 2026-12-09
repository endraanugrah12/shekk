import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {FactionWar} from './faction-war.mjs';
import {ScheduledClockPause} from './scheduled-clock-pause.mjs';
const users=[{id:'a',name:'A',equipment:{}},{id:'b',name:'B',equipment:{}}];
test('auto settings default off, clamp intervals and survive config roundtrip',()=>{
 const e=new FactionWar();assert.deepEqual(e.config,{enabled:false,everyMin:30});
 e.configure(null);e.configure({enabled:true,everyMin:1});assert.equal(e.config.everyMin,2);
 e.configure({everyMin:300});assert.equal(e.config.everyMin,240);
 e.configure({everyMin:'bad'});assert.equal(e.config.everyMin,240);
 const copy=new FactionWar(Math.random,JSON.parse(JSON.stringify(e.config)));
 assert.deepEqual(copy.config,e.config);assert.equal(copy.nextAt,0);
});
test('auto requires LIVE, due clock, clear arena and two distinct real players',()=>{
 const e=new FactionWar(Math.random,{enabled:true,everyMin:2});
 assert.equal(e.autoTick(users,999999),false);e.connected(true,1000);assert.equal(e.nextAt,121000);
 assert.equal(e.autoTick(users,120999),false);assert.equal(e.autoTick(users,121000,false),false);
 for(const list of [[users[0],users[0]],[users[0],{id:'x',demo:true}],[users[0],{id:'x',bot:true}]])assert.equal(e.autoTick(list,121000),false);
 assert.equal(e.autoTick(users,121000),true);assert.equal(e.phase,'prepare');assert.equal(e.deadline,151000);
 assert.equal(e.autoTick(users,999999),false);e.tick(users,151000);assert.equal(e.phase,'battle');assert.equal(e.deadline,451000);
});
test('turning auto off keeps current battle; disconnect and reconnect restart clock',()=>{
 const e=new FactionWar(Math.random,{enabled:true,everyMin:2});e.connected(true,0);e.autoTick(users,120000);e.tick(users,150000);
 e.configure({enabled:false},150001);assert.equal(e.phase,'battle');assert.equal(e.nextAt,0);
 e.configure({enabled:true},160000);e.connected(false,170000);assert.equal(e.nextAt,0);assert.equal(e.phase,'battle');
 e.connected(true,180000);assert.equal(e.nextAt,300000);
});
test('full interval begins after results or cancellation, preventing immediate repeats',()=>{
 const e=new FactionWar(Math.random,{enabled:true,everyMin:2});e.connected(true,0);e.autoTick(users,120000);e.tick(users,150000);
 e.tick(users,450000);assert.equal(e.phase,'result');e.tick(users,475000);assert.equal(e.phase,'idle');assert.equal(e.nextAt,595000);
 assert.equal(e.autoTick(users,594999),false);assert.equal(e.autoTick(users,595000),true);e.stop(600000);assert.equal(e.nextAt,720000);
});
test('shared arena scheduler freezes remaining faction interval and resumes it',()=>{
 const e=new FactionWar(Math.random,{enabled:true,everyMin:2});e.connected(true,1000);const p=new ScheduledClockPause();
 const entries=()=>[{key:'factionWar',enabled:e.config.enabled,target:e.nextAt,setTarget:v=>e.nextAt=v}];
 p.sync(21000,'boss',entries());assert.equal(p.remaining('factionWar'),100000);
 p.sync(300000,'boss',entries());assert.equal(e.autoTick(users,300000,false),false);
 p.sync(320000,null,entries());assert.equal(e.nextAt,420000);assert.equal(e.autoTick(users,419999),false);assert.equal(e.autoTick(users,420000),true);
});
test('server persists schedule and uses shared arena gate; overlay has only kill leaderboard',()=>{
 const server=fs.readFileSync(new URL('./server.mjs',import.meta.url),'utf8');
 assert.match(server,/factionWar\.autoTick\([^\n]*autoEventFree\('factionWar'\)/);
 assert.match(server,/key:'factionWar',enabled:factionWar.config.enabled,target:factionWar.nextAt/);
 assert.match(server,/fs\.writeFileSync\(FACTION_AUTO_FILE,JSON\.stringify\(\{\.\.\.factionWar.config,rewards:factionWar.rewards/);
 const overlay=fs.readFileSync(new URL('../assets/sect-faction-war.js',import.meta.url),'utf8');
 assert.match(overlay,/TOP HẠ GỤC/);assert.doesNotMatch(overlay,/TOP SÁT THƯƠNG/);
});
