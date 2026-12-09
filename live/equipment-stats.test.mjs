import test from 'node:test';import assert from 'node:assert/strict';import {BossEngine} from './boss-engine.mjs';
const gear=globalThis.SECT_EQUIPMENT,slots={weapon:'vu_khi',shield:'khien',head:'mu',robe:'ao',pants:'quan',glove:'gang',boot:'chan'},set=q=>Object.fromEntries(Object.entries(slots).map(([s,id])=>[s,id+'_'+q]));
test('all five complete sets match proposed stat totals',()=>{
 for(const [q,attack,hp,defense] of [['trang',30,200,5],['lam',75,500,10],['tim',180,1250,20],['vang',375,2500,35],['do',750,5000,60]])assert.deepEqual(gear.totals(set(q)),{attack,hp,defense});
 assert.deepEqual(gear.totals({}),{attack:0,hp:0,defense:0});assert.deepEqual(gear.totals({weapon:'ao_do'}),{attack:0,hp:0,defense:0});
});
test('gear increases actual outgoing damage, maximum HP and mitigates boss hits',()=>{
 const e=new BossEngine();e.start({hp:1000000,seconds:1,floor:10},0);const p={id:'p',name:'P',tuvi:0,equipment:set('do')};e.tick([],1000);e.join(p);e.tick([p],1000);const f=e.snapshot().fighters[0];assert.equal(e.state.hp,1000000-790);assert.equal(f.maxHp,5700);assert.equal(f.defense,60);assert.equal(f.lastDamage,188);assert.equal(f.hp,5512);
});
test('replacing gear replaces bonuses and never grants a free heal',()=>{
 const e=new BossEngine();e.start({hp:1000000,seconds:1},0);const p={id:'p',name:'P',tuvi:0,equipment:{weapon:'vu_khi_trang'}};e.tick([],1000);e.join(p);e.tick([p],1000);const old=e.snapshot().fighters[0].hp;p.equipment={weapon:'vu_khi_do',robe:'ao_do'};e.tick([p],1100);assert.equal(e.snapshot().fighters[0].maxHp,3100);assert.equal(e.snapshot().fighters[0].hp,old);assert.equal(gear.combat(p).damage,540);p.equipment={};e.tick([p],1200);assert.equal(e.snapshot().fighters[0].maxHp,700);assert.equal(gear.combat(p).damage,40);
});
test('mitigation formula rounds and always deals at least one damage',()=>{assert.equal(gear.receivedDamage(300,60),188);assert.equal(gear.receivedDamage(75,0),75);assert.equal(gear.receivedDamage(1,999999),1);});
test('full set aura requires seven equipped items of one quality',()=>{
 for(const q of ['trang','lam','tim','vang','do'])assert.equal(gear.fullSet(set(q)).count,7);
 const missing=set('lam');delete missing.boot;assert.equal(gear.fullSet(missing),null);
 const mixed=set('vang');mixed.weapon='vu_khi_do';assert.equal(gear.fullSet(mixed),null);
 assert.equal(gear.fullSet({}),null);const before=gear.totals(set('do'));gear.fullSet(set('do'));assert.deepEqual(gear.totals(set('do')),before);
});
