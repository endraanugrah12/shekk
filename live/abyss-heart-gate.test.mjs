import test from 'node:test';
import assert from 'node:assert/strict';
import {AbyssHeartGate} from './abyss-heart-gate.mjs';

test('5,000 hearts opens one round, then new likes accumulate for next round',()=>{
 const gate=new AbyssHeartGate();
 assert.deepEqual(gate.snapshot(),{hearts:0,goal:5000,opened:0});
 assert.equal(gate.add(4999),false);
 assert.equal(gate.snapshot().hearts,4999);
 assert.equal(gate.add(1),true);
 assert.equal(gate.snapshot().hearts,5000);
 assert.equal(gate.consume(),true);
 assert.deepEqual(gate.snapshot(),{hearts:0,goal:5000,opened:1});
 assert.equal(gate.consume(),false);
 assert.equal(gate.add(100),false);
 assert.equal(gate.snapshot().hearts,100);
});

test('batch likes preserve excess instead of losing future progress',()=>{
 const gate=new AbyssHeartGate();gate.add(4900);
 assert.equal(gate.add(500),true);
 assert.equal(gate.consume(),true);
 assert.equal(gate.snapshot().hearts,400);
 gate.reset();assert.equal(gate.snapshot().hearts,0);
});

test('invalid likes are ignored, and large counts cannot produce invalid numbers',()=>{
 const gate=new AbyssHeartGate();
 assert.equal(gate.add(-200),false);
 assert.equal(gate.add(Number.NaN),false);
 assert.equal(gate.add(0),false);
 assert.equal(gate.snapshot().hearts,0);
});

test('charged gate stays full while another event runs and ignores new heart batches',()=>{
 const gate=new AbyssHeartGate();
 gate.add(5000);
 for(let i=0;i<3;i++)assert.equal(gate.add(1500),true);
 assert.equal(gate.snapshot().hearts,5000);
 assert.equal(gate.opened,0);
 // When the prior event finishes, the server consumes this pending gate.
 assert.equal(gate.consume(),true);
 assert.equal(gate.snapshot().hearts,0);
 assert.equal(gate.snapshot().opened,1);
});
