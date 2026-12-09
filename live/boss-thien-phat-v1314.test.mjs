import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {BossEngine} from './boss-engine.mjs';
import {BossAuto} from './boss-auto.mjs';

const donor={id:'donor-a',name:'Thanh Van'};
const advance=e=>{e.tick([],1000);assert.equal(e.state.phase,'battle');};
test('Thiên Phạt gift: 1 xu deals 5000 real damage, leaderboard tracks stone received separately',()=>{
 const e=new BossEngine();e.start({hp:50000,seconds:1,giftStoneRate:3},0);advance(e);
 const strike=e.giftStrike(donor,1,'receipt-1');assert.equal(strike.damage,5000);
 assert.equal(e.state.hp,45000);e.recordGiftSupport(donor,1,strike.damage,3);
 const view=e.snapshot();assert.equal(view.giftLeaderboard[0].name,'Thanh Van');
 assert.equal(view.giftLeaderboard[0].damage,5000);assert.equal(view.giftLeaderboard[0].stones,3);
 assert.equal(e.snapshot().leaderboard.length,0); // No fake combat registration
 assert.equal(e.giftStrike(donor,1,'receipt-1').damage,0);
});
test('Thiên Phạt leaderboard persists through floor transition and duplicate receipts cannot double apply',()=>{
 const e=new BossEngine();e.start({hp:5000,seconds:1,giftStoneRate:2},0);advance(e);
 const hit=e.giftStrike(donor,2,'receipt-floor-1');assert.equal(hit.damage,5000);
 e.recordGiftSupport(donor,2,hit.damage,4);
 const result=e.tick([],1100);assert.equal(result.changed,true);assert.equal(e.state.floor,2);
 assert.equal(e.state.giftStoneRate,2);assert.equal(e.state.battleDeadline,601000);
 assert.equal(e.giftStrike(donor,2,'receipt-floor-1').damage,0);
 assert.equal(e.snapshot().giftLeaderboard[0].damage,5000);
 assert.equal(e.snapshot().giftLeaderboard[0].stones,4);
});
test('Gift stones rate is saved by automatic Boss settings',()=>{
 const auto=new BossAuto({giftStoneRate:5});assert.equal(auto.config.giftStoneRate,5);
 auto.configure({giftStoneRate:2000});assert.equal(auto.config.giftStoneRate,1000);
});
test('Thiên Phạt 30-frame rendering and support leaderboard are wired to server and overlay',()=>{
 const s=fs.readFileSync(new URL('./server.mjs',import.meta.url),'utf8');
 const overlay=fs.readFileSync(new URL('./overlay.html',import.meta.url),'utf8');
 const fx=fs.readFileSync(new URL('../assets/sect-boss-gift-swords.js',import.meta.url),'utf8');
 const combat=fs.readFileSync(new URL('../assets/sect-combat.js',import.meta.url),'utf8');
 assert.match(s,/bossGiftThunder/);assert.match(s,/bossEngine\.recordGiftSupport/);
 assert.match(s,/saveCultivation\(\)/);assert.match(overlay,/enqueueBossGiftThunder/);
 assert.match(fx,/length:30/);assert.match(fx,/ThienPhat_/);
 assert.match(combat,/TOP 5 TỔNG SÁT THƯƠNG BOSS/);assert.match(combat,/giftLeaderboard/);
 const folder=new URL('../assets/thien-phat/',import.meta.url);
 for(let i=1;i<=30;i++)assert.ok(fs.existsSync(new URL(`ThienPhat_${String(i).padStart(2,'0')}.png`,folder)));
});

test('Thiên Phạt canvas stays visible in Boss battle and has independent zero-reward preview',()=>{
 const overlay=fs.readFileSync(new URL('./overlay.html',import.meta.url),'utf8');
 const fx=fs.readFileSync(new URL('../assets/sect-boss-gift-swords.js',import.meta.url),'utf8');
 const control=fs.readFileSync(new URL('./control.html',import.meta.url),'utf8');
 const server=fs.readFileSync(new URL('./server.mjs',import.meta.url),'utf8');
 assert.match(overlay,/body\.sect-in-combat #stage > :not\(#c\).*:not\(#thienPhatCanvas\)/);
 assert.match(fx,/thienPhatCanvas\.id='thienPhatCanvas'/);
 assert.match(overlay,/case 'bossThunderPreview'/);
 assert.match(server,/case 'bossThunderPreview'/);
 assert.match(control,/id="btnThunderPreview"/);
 assert.match(fx,/không|fallback|Lightning|lightning|tia sét/i);
});
test('Boss live board shows five damage rows, reward amounts appear in 10-second summary',()=>{
 const src=fs.readFileSync(new URL('../assets/sect-combat.js',import.meta.url),'utf8');
 const battle=src.slice(src.indexOf('function drawBossDamageBoard(ctx,b){'),src.indexOf('function drawBossRewardSummary(ctx,b){'));
 const summary=src.slice(src.indexOf('function drawBossRewardSummary(ctx,b){'),src.indexOf('function bossTimeLabel(b){'));
 assert.match(battle,/TOP 5 TỔNG SÁT THƯƠNG BOSS/);
 assert.match(battle,/i<5/);
 assert.doesNotMatch(battle,/g\.stones|r\.stones|\+.*LT/);
 assert.match(summary,/giftLeaderboard/);
 assert.match(summary,/TỔNG KẾT THIÊN KIẾP/);
});
