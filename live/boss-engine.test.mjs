import test from 'node:test';
import assert from 'node:assert/strict';
import {BossEngine} from './boss-engine.mjs';
const player={id:'p',name:'Đạo hữu',tuvi:640000};
test('ten minute deadline ends combat without rewards or advancing',()=>{
 const e=new BossEngine();e.start({hp:1000000,seconds:1},0);registeredTick(e,[player],1000);
 assert.equal(e.state.battleDeadline,601000);const before=e.state.hp;
 const r=registeredTick(e,[player],601000);assert.equal(e.state.outcome,'timeout');assert.equal(e.state.hp,before);assert.deepEqual(r.awards,[]);
 registeredTick(e,[player],611000);assert.equal(e.state.phase,'idle');assert.equal(e.state.floor,1);
});
test('victory awards once and directly enters next floor without restarting event timer',()=>{
 const e=new BossEngine();e.start({hp:1,seconds:1,autoAdvance:false},0);const r=registeredTick(e,[player],1000);
 assert.equal(r.awards.length,1);assert.equal(e.state.floor,2);assert.deepEqual(registeredTick(e,[player],2000).awards,[]);
 assert.equal(e.state.floor,2);assert.equal(e.state.phase,'battle');assert.equal(e.state.battleDeadline,601000);assert.equal(e.state.hp,2);assert.equal(e.state.leaderboard.length,1);assert.equal(e.state.leaderboard[0].damage,1);
});
test('floor ten continues to eleven and cancel does not award',()=>{
 const e=new BossEngine();e.start({floor:10,hp:1,seconds:1},0);registeredTick(e,[player],1000);assert.equal(e.state.floor,11);assert.equal(e.state.phase,'battle');e.stop();
 e.start({hp:1,seconds:1},10000);e.stop();assert.deepEqual(registeredTick(e,[player],20000).awards,[]);
});
test('boss damages players, dead players stop attacking and revive after five seconds',()=>{
 const e=new BossEngine();e.start({floor:10,hp:1000000000,seconds:1},0);const p={id:'weak',name:'Weak',tuvi:0};
 registeredTick(e,[p],1000);assert.equal(e.snapshot().fighters[0].hp,400);registeredTick(e,[p],3000);assert.equal(e.snapshot().fighters[0].hp,100);registeredTick(e,[p],5000);assert.equal(e.snapshot().fighters[0].hp,0);assert.equal(e.snapshot().fighters[0].respawnAt,10000);
 const hp=e.state.hp;registeredTick(e,[p],7000);assert.equal(e.state.hp,hp);registeredTick(e,[p],9000);assert.equal(e.state.hp,hp);registeredTick(e,[p],10000);assert.equal(e.snapshot().fighters[0].hp,700);
 registeredTick(e,[p],11000);assert.ok(e.state.hp<hp);const shot=e.snapshot();shot.fighters[0].hp=1;assert.equal(e.snapshot().fighters[0].hp,400);
});
test('likes heal one HP each, cap at max HP, never revive and do not heal outside battle',()=>{
 const e=new BossEngine();e.start({hp:10000000,seconds:1},0);const p={id:'p',name:'P',tuvi:0};assert.equal(e.heal('p',10),0);registeredTick(e,[p],1000);
 assert.equal(e.snapshot().fighters[0].hp,625);assert.equal(e.heal('p',25),25);assert.equal(e.snapshot().fighters[0].hp,650);assert.equal(e.heal('p',1000),50);assert.equal(e.heal('missing',10),0);
 e.fighters.get('p').hp=0;assert.equal(e.heal('p',100),0);e.stop();e.fighters.get('p').hp=500;assert.equal(e.heal('p',100),0);
});

test('instant chain keeps fighters and records earned rewards through later timeout',()=>{
 const e=new BossEngine();e.start({hp:1,seconds:1,reward:1000,topBonus:500},0);const win=registeredTick(e,[player],1000);
 assert.equal(e.state.phase,'battle');assert.equal(e.state.floor,2);assert.equal(win.awards[0].amount,1500);assert.equal(e.state.completedBosses.length,1);assert.ok(e.snapshot().fighters.length>0);
 const timed=registeredTick(e,[],601000);assert.equal(e.state.outcome,'timeout');assert.deepEqual(timed.awards,[]);assert.equal(e.state.completedBosses[0].awards[0].amount,1500);
 registeredTick(e,[],611000);assert.equal(e.state.phase,'idle');assert.equal(e.state.completedBosses[0].floor,1);
});
test('gift revival restores all dead fighters, preserves living HP and only works in battle',()=>{
 const e=new BossEngine();e.start({hp:10000000,seconds:1},0);registeredTick(e,[{id:'a',tuvi:0},{id:'b',tuvi:0},{id:'c',tuvi:0}],1000);
 for(const id of ['a','b'])Object.assign(e.fighters.get(id),{hp:0,respawnAt:99999});const alive=e.fighters.get('c').hp;
 assert.equal(e.reviveAll(),2);assert.equal(e.fighters.get('a').hp,700);assert.equal(e.fighters.get('b').respawnAt,0);assert.equal(e.fighters.get('c').hp,alive);assert.equal(e.reviveAll(),0);
 e.stop();e.fighters.get('a').hp=0;assert.equal(e.reviveAll(),0);
});

// Combat regression fixtures explicitly enroll their actors; strict gating is tested separately.
function registeredTick(e,people,now){if(e.state.phase==='countdown'&&now>=e.state.deadline)e.tick([],now);for(const p of people)e.join(p);return e.tick(people,now);}

test('a gift of 1 xu deals 5000 boss HP and a repeated receipt is ignored',()=>{
 const e=new BossEngine();e.start({hp:20000,seconds:1},0);registeredTick(e,[player],1000);
 const before=e.state.hp;const one=e.giftStrike(player,1,'gift:one');
 assert.equal(one.damage,5000);assert.equal(e.state.hp,before-5000);
 assert.equal(e.giftStrike(player,1,'gift:one').damage,0);
 assert.equal(e.damage.get(player.id).damage>=5000,true);
});
test('gift finishing boss auto advances and honors remaining hp and receipts',()=>{
 const e=new BossEngine();e.start({hp:5000,seconds:1},0);e.tick([],1000);
 const one=e.giftStrike({id:'donor',name:'A'},2,'gift:kill');
 assert.equal(one.damage,5000);assert.equal(one.defeated,true);assert.equal(e.state.hp,0);
 const advance=e.tick([],1100);assert.equal(advance.changed,true);assert.equal(e.state.floor,2);
 assert.equal(advance.awards.length,0);assert.equal(e.state.battleDeadline,601000);
 assert.equal(e.giftStrike({id:'donor'},2,'gift:kill').damage,0);
});


test('ten minute event timer remains fixed through multiple boss floors',()=>{
 const e=new BossEngine();e.start({hp:1,seconds:1},0);
 registeredTick(e,[player],1000);
 assert.equal(e.state.floor,2);
 assert.equal(e.state.battleDeadline,601000);
 // Reduce floor 2 HP and defeat it late in the same event.
 e.state.hp=1;
 registeredTick(e,[player],550000);
 assert.equal(e.state.floor,3);
 assert.equal(e.state.battleDeadline,601000);
 // One second before deadline is still the same event.
 registeredTick(e,[player],600999);
 assert.equal(e.state.phase,'battle');
 const response=registeredTick(e,[player],601000);
 assert.equal(response.awards.length,0);
 assert.equal(e.state.outcome,'timeout');
 assert.equal(e.state.phase,'result');
 registeredTick(e,[player],611000);
 assert.equal(e.state.phase,'idle');
});
test('gift-killed boss preserves the original ten minute deadline',()=>{
 const e=new BossEngine();e.start({hp:5000,seconds:1},0);e.tick([],1000);
 assert.equal(e.giftStrike(player,1,'time-gift').defeated,true);
 e.tick([],580000);
 assert.equal(e.state.floor,2);
 assert.equal(e.state.battleDeadline,601000);
 e.tick([],601000);
 assert.equal(e.state.phase,'result');
 assert.equal(e.state.outcome,'timeout');
});
