import test from 'node:test';
import assert from 'node:assert/strict';
import {BossAuto} from './boss-auto.mjs';
import {ForgeHall} from './forge-hall.mjs';
import {BossEngine} from './boss-engine.mjs';
test('boss automatic waits for LIVE and free arena, disable cancels pending run',()=>{
 const a=new BossAuto({enabled:true,everyMin:2});assert.equal(a.nextAt,0);a.connected(true,100);assert.equal(a.nextAt,120100);
 let runs=0;const start=()=>{runs++;return true;};assert.equal(a.tick(120100,false,start),false);assert.equal(runs,0);assert.equal(a.tick(120100,true,start),true);assert.equal(a.nextAt,240100);a.configure({enabled:false},130000);assert.equal(a.nextAt,0);assert.equal(a.tick(999999,true,start),false);a.configure({enabled:true},150000);a.connected(false);assert.equal(a.nextAt,0);
});
test('boss automatic starts at floor one and carries base HP and stored rewards',()=>{const a=new BossAuto({enabled:true,everyMin:2,floor:2,floors:[{hp:123456,reward:4321,rankBonuses:[100,90,80,70,60]},{}]});const b=new BossEngine();a.connected(true,0);a.tick(120000,true,o=>b.start({...o,...o.floors[o.floor-1]},120000));assert.equal(b.state.floor,1);assert.equal(b.state.hp,123456);assert.equal(b.state.reward,4321);assert.deepEqual(b.state.rankBonuses,[100,90,80,70,60]);});
test('forge waits for shared arena and finishes existing event while scheduling blocked',()=>{const f=new ForgeHall({enabled:true,intervalMin:5,durationSec:30},0);assert.equal(f.tick(300000,false).changed,false);assert.equal(f.tick(300000,true).started,true);assert.equal(f.tick(330000,false).ended,true);});

test('custom top stones survive config reload and scheduled start',()=>{const a=new BossAuto({enabled:true,everyMin:2,eventTopStones:[900,0,300,200,100]});const b=new BossAuto(JSON.parse(JSON.stringify(a.config)));b.connected(true,0);const e=new BossEngine();assert.equal(b.tick(120000,true,o=>e.start(o,120000)),true);assert.deepEqual(e.state.eventTopStones,[900,0,300,200,100]);b.configure({eventTopStones:[1,2,3,4,5]});assert.equal(e.state.eventTopStones[0],900);});
