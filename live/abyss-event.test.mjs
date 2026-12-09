import test from 'node:test';import assert from 'node:assert/strict';import {AbyssEvent,abyssConfig} from './abyss-event.mjs';
const players=[{id:'user1',name:'Tu sĩ 1',tuvi:1000,forgeLevel:3},{id:'user2',name:'Tu sĩ 2',tuvi:500,forgeLevel:1}];
test('5-minute arena, 15-monster cap and boss spawns after two minutes',()=>{
 const e=new AbyssEvent();const now=1000000;assert.equal(e.start(players,now),true);assert.equal(e.start(players,now),false);
 assert.equal(e.monsters.length,15);e.tick(players,now+119000);assert.equal(e.boss,null);
 e.tick(players,now+120000);assert.ok(e.boss);assert.equal(e.monsters.length,15);
 const r=e.tick(players,now+300000);assert.ok(r.ended);assert.equal(e.phase,'idle');
});
test('kills award once, and newly joined players enter automatically',()=>{
 const e=new AbyssEvent({monsterHp:10,bossHp:100});const now=1000000;e.start(players.slice(0,1),now);
 Object.assign(e.players.get(players[0].id),globalThis.SECT_ABYSS_AI.point(e.monsters[0]));
 const p3={id:'user3',name:'Đạo hữu mới',tuvi:0};let result=e.tick([...players,p3],now+1000);
 assert.equal(e.players.size,3);assert.equal(e.monsters.length,15);assert.ok(result.awards.some(a=>a.amount===25));
 const all=[];for(let i=2;i<140;i++)all.push(...e.tick([...players,p3],now+i*1000).awards);
 const bosses=all.filter(a=>a.kind==='boss');assert.ok(bosses.length<=1);assert.ok(all.every(a=>a.amount===25||a.amount===200));
});
test('config enforces a maximum of 15 monsters',()=>{assert.equal(abyssConfig({maxMonsters:100}).maxMonsters,15);});

test('main arena attributes and exact equipment combat stats stay synced in abyss',()=>{
 const v={id:'sync',name:'Người chính',skin:'matu',tuvi:1800000,forgeLevel:8,divineWeapon:'Thần Binh 8★',equipment:{weapon:'vu_khi_do',head:'mu_do',shield:'khien_vang'},equipmentInventory:['vu_khi_do'],bossTitleRank:2,interactionDamage:70};
 const e=new AbyssEvent();e.start([v],1000);let p=e.players.get(v.id);const combat=globalThis.SECT_EQUIPMENT.combat(v);
 assert.equal(p.maxHp,combat.maxHp);assert.equal(p.attack,combat.damage);assert.equal(p.defense,combat.defense);assert.equal(p.critChance,combat.critChance);assert.equal(p.bossTitleRank,2);assert.deepEqual(p.equipment,v.equipment);
 v.tuvi=2400000;v.equipment={weapon:'vu_khi_vang'};v.skin='kiemtu';e.tick([v],2000);p=e.players.get(v.id);
 assert.equal(p.tuvi,v.tuvi);assert.equal(p.maxHp,globalThis.SECT_EQUIPMENT.combat(v).maxHp);assert.equal(p.attack,globalThis.SECT_EQUIPMENT.combat(v).damage);assert.equal(p.skin,'kiemtu');
});
test('fallen characters revive automatically after exactly ten seconds',()=>{
 const v={id:'fallen',name:'fallen',tuvi:0,forgeLevel:0};const e=new AbyssEvent();const start=100000;e.start([v],start);
 const p=e.players.get(v.id);p.hp=0;p.respawnAt=start+10000;
 e.tick([v],start+9000);assert.equal(p.hp,0);
 e.tick([v],start+10000);assert.ok(p.hp>0);assert.equal(p.respawnAt,0);
});
test('heart heals only living sender and gift revives all dead party members',()=>{
 const v=[{id:'a',tuvi:5000},{id:'b',tuvi:5000},{id:'c',tuvi:5000}];const e=new AbyssEvent();e.start(v,1000);
 const a=e.players.get('a'),b=e.players.get('b'),c=e.players.get('c');a.hp=100;b.hp=0;c.hp=0;b.respawnAt=20000;c.respawnAt=20000;
 assert.equal(e.heal('a',12),12);assert.equal(a.hp,112);assert.equal(e.heal('b',50),0);assert.equal(e.reviveAll(),2);
 assert.equal(b.hp,b.maxHp);assert.equal(c.hp,c.maxHp);assert.equal(b.respawnAt,0);assert.equal(e.reviveAll(),0);
});

test('only defeated monster respawns with +20% HP and +5% damage; survivors never heal or buff',()=>{
 const v={id:'buff',name:'Người đánh',tuvi:1000};
 const e=new AbyssEvent({monsterHp:10,maxMonsters:2});e.start([v],1000);
 const base=e.difficulty.monsterHp;
 const victim=e.monsters[0],survivor=e.monsters[1];
 const survivorHp=Math.max(1,survivor.maxHp-5);survivor.hp=survivorHp;
 victim.hp=1;Object.assign(e.players.get(v.id),globalThis.SECT_ABYSS_AI.point(victim));
 const random=Math.random;Math.random=()=>0;
 try{e.tick([v],2000);}finally{Math.random=random;}
 assert.equal(e.totalKills,1);
 assert.equal(e.monsters.length,2);
 assert.equal(e.monsters.find(m=>m.id===survivor.id),survivor);
 assert.equal(survivor.hp,survivorHp);
 assert.equal(survivor.maxHp,base);
 assert.equal(survivor.damageMultiplier,1);
 const replacement=e.monsters.find(m=>m.id!==survivor.id);
 assert.equal(replacement.tier,1);
 assert.equal(replacement.maxHp,Math.round(base*1.2));
 assert.equal(replacement.hp,replacement.maxHp);
 assert.equal(replacement.damageMultiplier,1.05);
 const levelTwo=e.spawn(replacement);
 assert.equal(levelTwo.tier,2);
 assert.equal(levelTwo.maxHp,Math.round(base*1.4));
 assert.equal(levelTwo.damageMultiplier,1.1);
 e.stop(3000);e.start([v],4000);
 assert.equal(e.totalKills,0);
 assert.ok(e.monsters.every(m=>m.tier===0&&m.maxHp===e.difficulty.monsterHp&&m.damageMultiplier===1));
});

test('separate monster lineages maintain independent buff levels',()=>{
 const e=new AbyssEvent({maxMonsters:2});e.start([{id:'a',tuvi:500}],1000);
 const [a,b]=e.monsters;const a2=e.spawn(a),a3=e.spawn(a2),b2=e.spawn(b);
 assert.equal(a3.tier,2);assert.equal(b2.tier,1);
 assert.equal(a3.maxHp,Math.round(e.difficulty.monsterHp*1.4));
 assert.equal(b2.maxHp,Math.round(e.difficulty.monsterHp*1.2));
 assert.equal(a.maxHp,e.difficulty.monsterHp);
 assert.equal(b.maxHp,e.difficulty.monsterHp);
});
