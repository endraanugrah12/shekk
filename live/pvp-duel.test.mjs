import test from 'node:test';
import assert from 'node:assert/strict';
import {PvpDuel,parsePvpCommand,findPvpOpponent,pvpSeason} from './pvp-duel.mjs';
const T=Date.UTC(2026,10,27,12,0,0);
const user=(id,name,skin='kiemtu',demo=false)=>({id,name,skin,demo,tuvi:100000,equipment:{},linhSungId:1,linhSungStar:1,diHoaStar:1,phapBaoTier:1});
const a=user('tik_a','Thanh Vân'),b=user('tik_b','Vô Cực','tientu');
const start=(p,time=T)=>{assert.equal(p.invitePlayer(a,b,time).ok,true);assert.equal(p.accept('tik_b',id=>id==='tik_a'?a:b,time+100).ok,true);};
test('PvP parses names and consent; rejects malformed or unknown target',()=>{
 assert.deepEqual(parsePvpCommand('#tithi @Thanh Vân'),{kind:'tithi',target:'Thanh Vân'});
 assert.deepEqual(parsePvpCommand('#chapnhan'),{kind:'chapnhan',target:''});
 assert.deepEqual(parsePvpCommand('#muapvp'),{kind:'muapvp',target:''});
 assert.deepEqual(parsePvpCommand('#vinhdanh'),{kind:'vinhdanh',target:''});
 assert.deepEqual(parsePvpCommand('#tithi'),{kind:'invalid'});
 assert.equal(parsePvpCommand('xin chao'),null);
 assert.equal(findPvpOpponent([a,b],'@vô cực','tik_a').player.id,b.id);
 assert.equal(findPvpOpponent([a,b,b],'Vô Cực','tik_a').reason,'ambiguous');
 assert.equal(findPvpOpponent([a,b],'Thanh Vân','tik_a').reason,'not_found');
});
test('PvP invitations expire and cannot be accepted by wrong person or same user',()=>{
 const p=new PvpDuel({},()=>.9,T);
 assert.equal(p.invitePlayer(a,a,T).ok,false);
 assert.equal(p.invitePlayer(a,b,T).ok,true);
 assert.equal(p.accept('tik_a',()=>a,T+2).ok,false);
 assert.equal(p.phase,'invite');p.tick(T+30001);assert.equal(p.phase,'idle');
 assert.equal(p.accept('tik_b',()=>b,T+30003).ok,false);
});
test('consent starts countdown and server-authoritative battle with real combat stats',()=>{
 const p=new PvpDuel({},()=>.9,T);start(p);
 assert.equal(p.phase,'countdown');assert.equal(p.fighters.length,2);
 assert.ok(p.fighters[0].stats.attack>0);
 assert.equal(p.fighters[0].hp,p.fighters[0].stats.maxHp);
 p.tick(T+3500);assert.equal(p.phase,'battle');
 p.tick(T+4500);assert.ok(p.lastHit);
 assert.equal(p.lastHit.dodge,false);assert.ok(p.fighters[0].damage>=0);
 assert.equal(p.lastHit.seq,p.tickStep);
});
test('timeout settles ELO only once and data can be loaded next session',()=>{
 const p=new PvpDuel({},()=>.9,T);start(p);
 p.tick(T+4000);const out=p.tick(T+73500);
 assert.equal(out.finished,true);assert.equal(out.save,true);assert.equal(p.phase,'result');
 assert.equal(p.ledger.players.tik_a.played,1);assert.equal(p.ledger.players.tik_b.played,1);
 const tally=JSON.stringify(p.data());p.tick(T+74500);assert.equal(JSON.stringify(p.data()),tally);
 const reloaded=new PvpDuel(p.data(),()=>.9,T+80000);
 assert.equal(reloaded.leaderboard(T+80000).length,2);
 p.pendingSave=false;p.tick(T+82000);assert.equal(p.phase,'idle');
});
test('pair cooldown, per-day limit and fake users cannot inflate season ladder',()=>{
 const p=new PvpDuel({},()=>.9,T);start(p);
 p.tick(T+4000);p.tick(T+73500);p.tick(T+82000);
 start(p,T+100000);assert.equal(p.ranked,false);
 p.tick(T+104000);p.tick(T+175000);assert.equal(p.ledger.players.tik_a.played,1);
 p.tick(T+184000);
 assert.equal(p.invitePlayer(user('sim_1','Bot', 'kiemtu',true),b,T+400000).ok,true);
 assert.equal(p.accept('tik_b',id=>id==='sim_1'?user('sim_1','Bot','kiemtu',true):b,T+400000).ok,true);
 assert.equal(p.ranked,false);
});
test('refusal cancels consent and cannot alter ladder',()=>{
 const p=new PvpDuel({},()=>.1,T);p.invitePlayer(a,b,T);
 assert.equal(p.reject('tik_b',T+100).ok,true);assert.equal(p.phase,'idle');assert.deepEqual(p.ledger.players,{});
});
test('PvP week follows Monday 00:00 Vietnam time across month boundary',()=>{
 const before=Date.UTC(2026,10,29,16,59,59,999),after=Date.UTC(2026,10,29,17,0,0);
 assert.equal(pvpSeason(before),'2026-11-23');assert.equal(pvpSeason(after),'2026-11-30');
 assert.equal(pvpSeason(Date.UTC(2026,11,6,16,59,59)),'2026-11-30');
 assert.equal(pvpSeason(Date.UTC(2026,11,6,17,0,0)),'2026-12-07');
});
test('old monthly season is preserved as legacy history without weekly prize',()=>{
 const p=new PvpDuel({season:'2026-11',players:{x:{name:'Old',rating:1600,wins:3,played:13}}},()=>.9,T);
 assert.equal(p.ledger.season,'2026-11-23');assert.deepEqual(p.ledger.players,{});
 assert.equal(p.ledger.history[0].legacy,true);assert.equal(p.ledger.history[0].rankings[0].rating,1600);
 assert.equal(p.pendingAwards().length,0);assert.equal(p.pendingSave,true);
});
test('weekly rollover archives rankings and rewards only players with ten rated duels',()=>{
 const p=new PvpDuel({season:pvpSeason(T),players:{}},()=>.9,T);
 for(let i=1;i<=13;i++)p.ledger.players['tik_'+i]={name:'Hero'+i,rating:1800-i*20,played:i===4?9:11,wins:10,losses:1,draws:0};
 p.ledger.players.sim_fake={name:'Bot',rating:9999,played:100,wins:100};
 assert.equal(p.rollover(Date.UTC(2026,10,29,17)),true);
 assert.equal(p.ledger.season,'2026-11-30');assert.deepEqual(p.ledger.players,{});
 const awarded=p.pendingAwards();assert.equal(awarded.length,10);
 assert.equal(awarded[0].id,'tik_1');assert.equal(awarded[0].stones,300);
 assert.equal(awarded[1].stones,200);assert.equal(awarded[2].stones,150);assert.equal(awarded[3].id,'tik_5');assert.equal(awarded[3].stones,60);
 assert.equal(awarded.some(a=>a.id==='tik_4'||a.id==='sim_fake'),false);
 assert.equal(p.ledger.history[0].rankings[0].id,'tik_1');
 assert.equal(p.markRewardPaid('2026-11-23','tik_1',Date.UTC(2026,10,29,18)),true);
 assert.equal(p.markRewardPaid('2026-11-23','tik_1'),false);
 const restored=new PvpDuel(p.data(),()=>.9,Date.UTC(2026,10,30));
 assert.equal(restored.pendingAwards().length,9);
 assert.equal(restored.latestHonor().winners.length,10);
});
test('Friday migration has warmup and first fully rewarded season starts Monday',()=>{
 const migration=new PvpDuel({season:'2026-11',players:{}},()=>.9,T);
 assert.equal(migration.ledger.preseason,true);
 migration.ledger.players.real={name:'Pro',rating:1700,played:20,wins:15};
 migration.rollover(Date.UTC(2026,10,29,17));
 assert.equal(migration.pendingAwards().length,0);
 assert.equal(migration.ledger.preseason,false);
 migration.ledger.players.real={name:'Pro',rating:1700,played:20,wins:15};
 migration.rollover(Date.UTC(2026,11,6,17));
 assert.equal(migration.pendingAwards().length,1);
 assert.equal(migration.pendingAwards()[0].stones,300);
});
test('a duel crossing Monday 00:00 is cancelled without changing either season ranking',()=>{
 const boundary=Date.UTC(2026,10,29,17),now=boundary-6000;
 const p=new PvpDuel({},()=>.9,now);start(p,now);
 p.tick(now+4000);assert.equal(p.phase,'battle');
 const out=p.tick(boundary);assert.equal(out.seasonChanged,true);assert.equal(p.phase,'idle');
 assert.equal(out.finished,false);assert.deepEqual(p.ledger.players,{});
 assert.equal(p.rolloverEvent.cancelled,true);
});
test('duel result snapshot detaches player equipment and leader data',()=>{
 const p=new PvpDuel({},()=>.9,T);start(p);
 const view=p.snapshot(T+1000);view.fighters[0].name='Hacker';view.fighters[0].stats.attack=0;
 assert.notEqual(p.fighters[0].name,'Hacker');assert.ok(p.fighters[0].stats.attack>0);
});

test('PvP lookup supports username, stable ID, full nickname and unique accentless name',()=>{
 const p={id:'long_username',name:'Tên nhân vật rất d',fullName:'Tên nhân vật rất dài',daoAccount:'123456789'};
 for(const q of ['@LONG_USERNAME','123456789','Tên nhân vật rất dài','ten nhan vat rat dai','Tên nhân vật rất d'])assert.equal(findPvpOpponent([p],q,'other').player,p);
 assert.equal(findPvpOpponent([p,{id:'other2',name:'Tên nhân vật rất d'}],'Tên nhân vật rất d','other').reason,'ambiguous');
 assert.equal(findPvpOpponent([p],'long_username',p.id).reason,'not_found');
});
