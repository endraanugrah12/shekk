import test from 'node:test';
import assert from 'node:assert/strict';
import {vietnamDay,stableTikTokId,dailyEligibility,dailySpinGiftKey} from './daily-checkin.mjs';
test('Vietnamese midnight resets date',()=>{assert.equal(vietnamDay(Date.parse('2026-11-22T16:59:59Z')),'2026-11-22');assert.equal(vietnamDay(Date.parse('2026-11-22T17:00:00Z')),'2026-11-23');});
test('Only stable IDs are eligible',()=>{assert.equal(stableTikTokId({userId:'100892'}),'100892');assert.equal(stableTikTokId({displayId:'name'}),'');assert.equal(dailyEligibility({},'sim_test').ok,false);assert.equal(dailyEligibility({},'').ok,false);});
test('Claim once per day independent of username',()=>{const ledger={},id='uid123',a=Date.parse('2026-11-22T10:00:00Z');const day=vietnamDay(a);assert.equal(dailyEligibility(ledger,id,a).ok,true);ledger[id]=day;assert.equal(dailyEligibility(ledger,id,a).reason,'claimed');assert.equal(dailyEligibility(ledger,id,a+24*3600000).ok,true);assert.equal(dailySpinGiftKey(id,day),'daily:uid123:2026-11-22');});
