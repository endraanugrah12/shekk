import test from 'node:test';
import assert from 'node:assert/strict';
import {BossEngine} from './boss-engine.mjs';
const p={id:'p1',name:'Đạo hữu Kiếm',tuvi:0};
const q={id:'p2',name:'Đạo hữu Ma',tuvi:0};
test('Top 5 damage accumulates across floors; previous floor never resets ranking or event deadline',()=>{
 const e=new BossEngine();e.start({hp:10000,seconds:1},0);
 e.tick([],1000);e.join(p);e.join(q);
 const first=e.giftStrike(p,2,'gift-1');assert.equal(first.damage,10000);
 assert.equal(e.snapshot().leaderboard[0].damage,10000);
 e.tick([],1001);assert.equal(e.state.floor,2);assert.equal(e.state.battleDeadline,601000);
 assert.equal(e.snapshot().leaderboard[0].damage,10000);
 e.giftStrike(q,1,'gift-2');e.giftStrike(p,1,'gift-3');
 assert.equal(e.snapshot().leaderboard[0].damage,15000);
 assert.equal(e.snapshot().leaderboard[1].damage,5000);
 assert.equal(e.giftStrike(p,1,'gift-3').damage,0);
 e.tick([],601000);assert.equal(e.state.phase,'result');
 assert.deepEqual(e.snapshot().leaderboard.map(x=>x.damage),[15000,5000]);
});
test('new boss event resets total rankings, while gift by nonparticipant does not enter player ranking',()=>{
 const e=new BossEngine();e.start({hp:10000,seconds:1},0);e.tick([],1000);e.join(p);
 e.giftStrike(q,1,'not-enrolled');assert.equal(e.snapshot().leaderboard.length,0);
 e.giftStrike(p,1,'enrolled');assert.equal(e.snapshot().leaderboard[0].damage,5000);
 e.end('stopped',2000);e.tick([],12000);e.start({hp:10000,seconds:1},20000);
 assert.equal(e.snapshot().leaderboard.length,0);
});
