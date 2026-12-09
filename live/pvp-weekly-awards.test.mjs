import test from 'node:test';import assert from 'node:assert/strict';
import {applyWeeklyAward,weeklyTitle} from './pvp-weekly-awards.mjs';
const grant={season:'2026-11-23',id:'tik_user',rank:1,stones:300,title:'Thiên Hạ Đệ Nhất',expiresAt:Date.UTC(2026,11,7)-7*3600000};
const T=Date.UTC(2026,10,30);
test('award credits wallet and marker together and cannot credit twice',()=>{
 const p={personal:{dust:90}},wallet=p.personal;
 const result=applyWeeklyAward(p,wallet,grant,T);
 assert.equal(result.granted,300);assert.equal(wallet.dust,390);assert.equal(p.pvpWeeklyClaims['2026-11-23'].stones,300);
 assert.equal(applyWeeklyAward(p,wallet,grant,T).already,true);assert.equal(wallet.dust,390);
 assert.equal(weeklyTitle(p.pvpWeeklyTitle,T).rank,1);
});
test('award cap 1 billion and expired titles are not active',()=>{
 const profile={},wallet={dust:999999950};assert.equal(applyWeeklyAward(profile,wallet,grant,T).granted,50);
 assert.equal(wallet.dust,1e9);assert.equal(weeklyTitle(profile.pvpWeeklyTitle,grant.expiresAt),null);
});
test('offline profile can be credited and remains idempotent after restart',()=>{
 const p={personal:{dust:12}},r=applyWeeklyAward(p,p.personal,grant,T);
 assert.equal(r.ok,true);const after=JSON.parse(JSON.stringify(p));
 assert.equal(applyWeeklyAward(after,after.personal,grant,T+2000).already,true);assert.equal(after.personal.dust,312);
});
