import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {BossEngine,bossPhaseAt} from './boss-engine.mjs';
const hero={id:'v5-hero',name:'Đạo hữu V5',tuvi:0};
function battle(hp=1_000_000){const e=new BossEngine();assert.equal(e.start({hp,seconds:1},0),true);e.tick([],1000);e.join(hero);e.tick([hero],1000);return e;}

test('V13.21: boss HP stage limits are 70% and 32%, and gift damage keeps 1xu=5000',()=>{
 assert.equal(bossPhaseAt(701,1000),1);assert.equal(bossPhaseAt(700,1000),2);
 assert.equal(bossPhaseAt(321,1000),2);assert.equal(bossPhaseAt(320,1000),3);
 const e=battle(),h=e.state.hp;
 assert.equal(e.giftStrike(hero,61,'v5gift-a',2000).damage,305000);
 assert.equal(e.state.hp,h-305000);assert.equal(e.state.bossPhase,2);
 assert.equal(e.giftStrike(hero,61,'v5gift-a',3000).damage,0);
 assert.equal(e.giftStrike(hero,76,'v5gift-b',3200).damage,380000);
 assert.equal(e.state.bossPhase,3);
 assert.equal(e.state.phaseChangedAt,3200);
 assert.equal(e.snapshot().leaderboard[0].damage>=685000,true);
});

test('V13.21: real skill warning persists for 1900ms, then damage resolves once',()=>{
 const e=battle();
 e.tick([hero],13000);let s=e.snapshot();
 assert.equal(s.skillWarning.name,'Thiên Lôi Liên Hoàn');
 assert.equal(s.skillWarning.resolvesAt-s.skillWarning.announcedAt,1900);
 assert.deepEqual(s.skillWarning.targetIds,[hero.id]);
 const hp=e.fighters.get(hero.id).hp;
 e.tick([hero],14899);assert.equal(e.fighters.get(hero.id).hp,hp);
 e.tick([hero],14900);s=e.snapshot();
 assert.equal(s.skillWarning,null);assert.equal(s.lastSkillImpact.at,14900);
 assert.equal(s.lastSkillImpact.hitCount+s.lastSkillImpact.dodgeCount,1);
 assert.equal(s.nextSkillAt,28900);
 assert.equal(s.lastSkillImpact.name,'Thiên Lôi Liên Hoàn');
 e.tick([hero],15000);assert.equal(e.snapshot().lastSkillImpact.at,14900);
});

test('V13.21: broken armor staggers boss for 5s; 3 max breaks per floor; no bonus rewards',()=>{
 const e=battle();assert.ok(e.state.armorMax>0);
 const hp=e.state.hp,full=e.fighters.get(hero.id).hp;
 e._damageArmor(e.state.armorMax*2,2000);
 assert.equal(e.state.armor,0);assert.equal(e.state.armorBreakCount,1);
 assert.equal(e.state.staggerUntil,7000);
 e.tick([hero],3000);assert.equal(e.fighters.get(hero.id).hp,full);
 assert.ok(e.state.hp<hp,'ordinary participant damage still applies');
 assert.equal(e.state.rewardSummary?.length||0,0);
 e.tick([hero],7000);assert.ok(e.state.armor>0&&e.state.armor<=e.state.armorMax);
 e._damageArmor(e.state.armorMax*2,7100);assert.equal(e.state.armorBreakCount,2);
 e.tick([hero],12100);e._damageArmor(e.state.armorMax*2,12101);
 assert.equal(e.state.armorBreakCount,3);e.tick([hero],17101);
 assert.equal(e.state.armor,0);e._damageArmor(10_000_000,18000);
 assert.equal(e.state.armorBreakCount,3);
});

test('V13.21: damage & stage are reset on new floor; total ranking and deadline survive',()=>{
 const e=battle(1_000_000);const limit=e.state.battleDeadline;
 e._damageArmor(e.state.armorMax*2,3000);
 e.giftStrike(hero,200,'finish-v5',4000);
 assert.equal(e.state.hp,0);
 e.tick([hero],4100);
 const s=e.snapshot();
 assert.equal(s.floor,2);assert.equal(s.bossPhase,1);
 assert.equal(s.armor,s.armorMax);assert.equal(s.armorBreakCount,0);
 assert.equal(s.skillWarning,null);assert.equal(s.battleDeadline,limit);
 assert.equal(s.leaderboard[0].damage>=1_000_000,true);
 e.tick([],limit);assert.equal(e.state.phase,'result');
 assert.equal(e.state.resultUntil,limit+10000);
});

test('V13.21: server stage, timed cast, armor, and visible circles are wired; visuals never claim dodge alone',()=>{
 const combat=fs.readFileSync(new URL('../assets/sect-combat.js',import.meta.url),'utf8');
 const ai=fs.readFileSync(new URL('../assets/sect-combat-ai-v3.js',import.meta.url),'utf8');
 for(const key of ['skillWarning','bossPhase','armorBreakCount','staggerUntil','drawBossSkillImpact','drawBossPhaseAnnounce'])assert.ok(combat.includes(key),key);
 assert.match(combat,/if\(b\.bossV5\)\{const cast=b\.skillWarning/);
 assert.match(combat,/\(fighter\?\.lastDodgedAt\)/);
 assert.match(ai,/endsAt-now>2000/);
 const e=battle();e.tick([hero],13000);
 const snapshot=e.snapshot();snapshot.skillWarning.targetIds.push('intruder');
 assert.deepEqual(e.state.skillWarning.targetIds,[hero.id]);
});

test('V13.21: phase II / III schedule different boss skills based on real remaining HP',()=>{
 for(const cfg of [{coins:61,phase:2,name:'Cửu Thiên Kiếp Ấn'},{coins:137,phase:3,name:'Diệt Thế Lôi Trận'}]){
  const e=battle(),at=2000;
  e.giftStrike(hero,cfg.coins,'stage-'+cfg.phase,at);
  assert.equal(e.state.bossPhase,cfg.phase);
  e.tick([hero],13000);
  assert.equal(e.state.skillWarning.name,cfg.name);
  assert.equal(e.state.skillWarning.resolvesAt-e.state.skillWarning.announcedAt,1900);
 }
});

test('V13.21: server confirms real skill dodge through existing Pháp Bảo stats',()=>{
 const p={id:'v5-phapbao',name:'Tiên Tu',tuvi:0,phapBaoTier:9},e=new BossEngine();
 e.start({hp:1_000_000,seconds:1},0);e.tick([],1000);e.join(p);
 const orig=Math.random;
 try{
  Math.random=()=>0;
  e.tick([p],1000);e.tick([p],13000);e.tick([p],14900);
 }finally{Math.random=orig;}
 assert.equal(e.state.lastSkillImpact.dodgeCount,1);
 assert.equal(e.fighters.get(p.id).lastDodgedAt,14900);
 assert.equal(e.fighters.get(p.id).lastDamage,0);
});
