import test from 'node:test';
import assert from 'node:assert/strict';
import {ScheduledClockPause} from './scheduled-clock-pause.mjs';
test('freeze timers during active event then resume from retained seconds',()=>{
 const clock=new ScheduledClockPause();
 let other=10000;const schedules=()=>[
  {key:'running',target:0,enabled:true,setTarget(){}},
  {key:'other',target:other,enabled:true,setTarget:v=>{other=v;}}
 ];
 clock.sync(2000,'running',schedules());
 assert.equal(clock.remaining('other'),8000);
 clock.sync(500000,'running',schedules());
 assert.equal(clock.remaining('other'),8000);
 assert.equal(other,10000);
 clock.sync(500000,null,schedules());
 assert.equal(other,508000);
 assert.equal(clock.remaining('other'),null);
});
test('freeze multiple schedules without bursting at release',()=>{
 const clock=new ScheduledClockPause();
 let a=3000,b=9000;const schedules=()=>[
 {key:'a',enabled:true,target:a,setTarget:v=>a=v},
 {key:'b',enabled:true,target:b,setTarget:v=>b=v}
 ];
 clock.sync(1000,'event',schedules());
 clock.sync(20000,'event',schedules());
 clock.sync(20000,null,schedules());
 assert.equal(a,22000);assert.equal(b,28000);
});
test('reconfigure paused countdown uses new schedule',()=>{
 const clock=new ScheduledClockPause();
 let next=10000;const schedules=()=>[{key:'a',enabled:true,target:next,setTarget:v=>next=v}];
 clock.sync(1000,'event',schedules());
 next=26000;clock.sync(5000,'event',schedules());
 assert.equal(clock.remaining('a'),21000);
 clock.sync(30000,null,schedules());
 assert.equal(next,51000);
});
