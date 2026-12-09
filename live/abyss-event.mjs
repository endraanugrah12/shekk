import '../assets/sect-linh-trang.js';
import '../assets/sect-tinh-linh.js';
import '../assets/sect-haoquang.js';
import '../assets/sect-phap-bao.js';
import '../assets/sect-wing-stats.js';
import '../assets/sect-equipment.js';
import '../assets/sect-abyss-ai.js';
// Bí Cảnh Thâm Uyên: up to 50 seated cultivators fight in a five-minute round.
export const ABYSS_MAX_PLAYERS=50;
export const ABYSS_DEFAULTS={maxPlayers:ABYSS_MAX_PLAYERS,durationSec:300,bossDelaySec:120,maxMonsters:15,monsterReward:25,bossReward:200,monsterStoneReward:2,bossStoneReward:50,bossHp:12000,monsterHp:180,attackIntervalMs:1000,autoEnabled:false,intervalMin:30,bossRewardMode:'last',bossDefeatVoice:true};
const bounded=(v,min,max,d)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Math.round(Number(v)))):d;
export function abyssConfig(x={}){return {
 maxPlayers:ABYSS_MAX_PLAYERS,durationSec:300,bossDelaySec:120,maxMonsters:bounded(x.maxMonsters,1,15,15),monsterReward:bounded(x.monsterReward,0,100000,25),bossReward:bounded(x.bossReward,0,100000,200),monsterStoneReward:bounded(x.monsterStoneReward,0,100000,2),bossStoneReward:bounded(x.bossStoneReward,0,100000,50),bossHp:bounded(x.bossHp,100,100000000,12000),monsterHp:bounded(x.monsterHp,10,1000000,180),attackIntervalMs:1000,autoEnabled:!!x.autoEnabled,intervalMin:bounded(x.intervalMin,5,1440,30),bossRewardMode:x.bossRewardMode==='all'?'all':'last',bossDefeatVoice:x.bossDefeatVoice!==false
};}
// Realm thresholds mirror assets/sect-ranks.js. Difficulty uses party median,
// so a single very strong player cannot inflate every newcomer's encounter.
export const ABYSS_REALM_THRESHOLDS=[0,10000,40000,90000,160000,250000,360000,490000,640000,810000,1000000,1210000,1440000,1690000,1960000,2250000,2560000,2890000,3240000,3610000,4000000,4410000,4840000,5290000,5760000,6250000,6760000,7290000,7840000,8410000,9000000,9610000,10240000,10890000,11560000,12250000,12960000,13690000,14440000,15210000,16000000,16810000,17640000,18490000,19360000,20250000,21160000,22090000,23040000,24010000];
export function abyssRealmIndex(tv){const value=Math.max(0,Number(tv)||0);let index=0;while(index<ABYSS_REALM_THRESHOLDS.length-1&&value>=ABYSS_REALM_THRESHOLDS[index+1])index++;return index;}
// Same combat formula as the main arena and Thiên Kiếp boss battle.
const abyssStats=p=>globalThis.SECT_EQUIPMENT.combat(p);
const abyssAttack=p=>abyssStats(p).damage;
const abyssGear=p=>{const stats=abyssStats(p);return {maxHp:stats.maxHp,defense:stats.defense,attack:stats.damage,critChance:stats.critChance,critMultiplier:stats.critMultiplier};};
// Permanent escalation for small monsters during one five-minute round.
// Additive stacks prevent exponential runaway; max HP is kept finite.
const abyssEscalation=kills=>({hpMultiplier:1+Math.max(0,kills)*.20,damageMultiplier:1+Math.max(0,kills)*.05});
const SYNC_FIELDS=['auraLevel','auraEnabled','name','skin','avatar','tuvi','forgeLevel','divineWeapon','forgePoints','phapBaoTier','linhSungId','linhSungStar','forgeHeartRemainder','equipment','equipmentInventory','interactionDamage','bossTitleRank','abyssTitleTop1','coins','joinedAt','demo'];
function syncFromMain(target,main){for(const key of SYNC_FIELDS)if(Object.hasOwn(main,key))target[key]=main[key];Object.assign(target,abyssGear(main));}
export class AbyssEvent{
 constructor(config={}){this.config=abyssConfig({...ABYSS_DEFAULTS,...config});this.phase='idle';this.startsAt=0;this.endsAt=0;this.nextAt=0;this.boss=null;this.monsters=[];this.players=new Map();this.departedPlayers=new Map();this.waitingCount=0;this.lastMoveAt=0;this.totalKills=0;this.bossDefeated=false;this.bossDefeat=null;this.serial=0;this.lastAttack=0;this.feed=[];this.round=0;this.difficulty={realmIndex:0,medianTuvi:0,monsterHp:this.config.monsterHp,bossHp:this.config.bossHp,players:0};this.hitSerial=0;this.recentHits=[];}
 configure(config){this.config=abyssConfig({...this.config,...config});if(this.phase==='idle')this.nextAt=this.config.autoEnabled?Date.now()+this.config.intervalMin*60000:0;}
 start(viewers,now=Date.now()){
  if(this.phase!=='idle')return false;
  this.phase='active';this.round++;this.startsAt=now;this.endsAt=now+300000;this.lastAttack=now;this.lastMoveAt=now;this.boss=null;this.bossDefeated=false;this.bossDefeat=null;this.monsters=[];this.players=new Map();this.departedPlayers=new Map();this.waitingCount=0;this.totalKills=0;this.feed=[];this.nextAt=0;this.hitSerial=0;this.recentHits=[];
  for(const v of [...viewers].sort((a,b)=>Number(!!a.demo)-Number(!!b.demo)))this.addPlayer(v);
  this.waitingCount=viewers.filter(v=>v?.id&&!this.players.has(v.id)).length;
  this.refreshDifficulty();
  this.fillMonsters();this.note('Thâm Uyên khai mở! Tối đa 50 đạo hữu nhập cảnh, người còn lại chờ suất trống.');return true;
 }
 addPlayer(v){
  if(this.phase!=='active'||!v?.id||this.players.has(v.id)||this.players.size>=ABYSS_MAX_PLAYERS)return false;
  const stats=abyssGear(v),fighter=this.departedPlayers.get(v.id)||{id:v.id,kills:0,damage:0,bossDamage:0,earned:0,hp:stats.maxHp,maxHp:stats.maxHp,defense:stats.defense,respawnAt:0,lastHitAt:0};
  if(!Number.isFinite(fighter.x)||!Number.isFinite(fighter.y))Object.assign(fighter,globalThis.SECT_ABYSS_AI.initial(v.id,[...this.players.values()]));this.departedPlayers.delete(v.id);const oldMax=fighter.maxHp;syncFromMain(fighter,v);fighter.hp=Math.max(0,Math.min(fighter.maxHp,Math.round(fighter.hp*fighter.maxHp/Math.max(1,oldMax))));this.players.set(v.id,fighter);return true;
 }

 // Chat command is accepted only for a seated fighter while the round boss is alive.
 focusBoss(id){
  const p=this.players.get(id);if(this.phase!=='active'||!p||!(this.boss?.hp>0))return false;
  if(!p.bossOnly)this.note(`⚔ ${p.name} tập trung tấn công Thâm Uyên Ma Chủ!`);
  p.bossOnly=true;p.targetId='boss';p.inAttackRange=false;return true;
 }

 refreshDifficulty(){
  const party=[...this.players.values()];const sorted=party.map(p=>Math.max(0,p.tuvi||0)).sort((a,b)=>a-b);
  const tv=sorted.length?sorted[Math.floor((sorted.length-1)/2)]:0;
  const realmIndex=abyssRealmIndex(tv);
  const avgDamage=party.length?party.reduce((n,p)=>n+abyssAttack(p),0)/party.length:abyssAttack({tuvi:tv});
  const mobHp=Math.min(1000000000,Math.max(this.config.monsterHp,Math.round(avgDamage*(3.3+realmIndex*.16)*this.config.monsterHp/180)));
  const bossHp=Math.min(1000000000,Math.max(this.config.bossHp,Math.round(avgDamage*Math.max(1,party.length)*34*(1+realmIndex*.1)*this.config.bossHp/12000)));
  const old=this.difficulty||{};this.difficulty={realmIndex,medianTuvi:tv,monsterHp:mobHp,bossHp,players:party.length};
  // Existing HP percentage persists on difficulty changes; never heal back to full.
  if(this.boss&&old.bossHp!==bossHp){this.boss.hp=Math.max(1,Math.min(bossHp,Math.round(this.boss.hp/this.boss.maxHp*bossHp)));this.boss.maxHp=bossHp;}
 }
 note(message){this.feed.unshift(message);this.feed.length=Math.min(5,this.feed.length);}
 // Only the killed monster's replacement advances one tier; surviving mobs never gain HP.
 // Additive growth per replacement lineage avoids runaway exponential scaling.
 spawn(defeated=null){
  const id=++this.serial,types=['U Hồn','Ma Lang','Hắc Ảnh','Địa Quỷ','Huyết Linh'];
  const tier=defeated?Math.max(0,Math.floor(Number(defeated.tier)||0))+1:0;
  const multiplier=abyssEscalation(tier);
  const hp=Math.max(1,Math.min(1000000000,Math.round(this.difficulty.monsterHp*multiplier.hpMultiplier)));
  return {id,hp,maxHp:hp,tier,damageMultiplier:multiplier.damageMultiplier,lastHit:0,lastDamage:0,type:defeated?.type||types[Math.floor(Math.random()*types.length)],...globalThis.SECT_ABYSS_AI.spawn(this.monsters)};
 }
 fillMonsters(){while(this.monsters.length<this.config.maxMonsters)this.monsters.push(this.spawn());}
 stop(now=Date.now()){if(this.phase!=='active')return false;this.phase='idle';this.nextAt=this.config.autoEnabled?now+this.config.intervalMin*60000:0;this.note('Bí cảnh đã đóng, đạo hữu trở về sân tu luyện.');return true;}
 tick(viewers,now=Date.now(),canAuto=false){
  const awards=[];let changed=false,started=false,ended=false;
  if(this.phase==='idle'){
   if(this.config.autoEnabled&&canAuto){if(!this.nextAt)this.nextAt=now+this.config.intervalMin*60000;if(now>=this.nextAt){started=this.start(viewers,now);changed=started;}}
   return {awards,changed,started,ended};
  }
  if(now>=this.endsAt){ended=this.stop(now);return {awards,changed:true,started,ended};}
  const onlineIds=new Set(viewers.map(v=>v.id));
  for(const [id,p]of this.players)if(!onlineIds.has(id)){this.departedPlayers.set(id,p);this.players.delete(id);changed=true;}
  for(const v of [...viewers].sort((a,b)=>Number(!!a.demo)-Number(!!b.demo)))if(this.addPlayer(v))changed=true;
  const waiting=viewers.filter(v=>v?.id&&!this.players.has(v.id)).length;if(waiting!==this.waitingCount){this.waitingCount=waiting;changed=true;}
  if(!this.boss&&!this.bossDefeated&&now-this.startsAt>=120000){this.boss={hp:this.difficulty.bossHp,maxHp:this.difficulty.bossHp,lastHit:0,lastDamage:0};this.note('⚠ THÂM UYÊN MA CHỦ xuất hiện! Gõ boss để chỉ đánh Ma Chủ.');changed=true;}
  // Server-authoritative combat. Damage scales with real character cultivation and equipment.
  const available=new Map(viewers.map(v=>[v.id,v]));
  // Keep each fighter synced with the actual seated character (skin, cultivation and equipment).
  for(const [id,p] of this.players){const v=available.get(id);if(!v)continue;const oldMax=p.maxHp;syncFromMain(p,v);if(p.maxHp!==oldMax)p.hp=Math.min(p.maxHp,Math.round(p.hp*p.maxHp/Math.max(1,oldMax)));}
  this.refreshDifficulty();
  for(const p of this.players.values()){p.linhSung=available.get(p.id)?globalThis.SECT_EQUIPMENT.combat(available.get(p.id)).linhSung:null;globalThis.SECT_LINH_SUNG?.heal(p,now);}
  const moving=[...this.players.values()].filter(p=>available.has(p.id)),claims=new Map(),dt=Math.max(0,Math.min(1,(now-this.lastMoveAt)/1000));this.lastMoveAt=now;
  for(const p of moving){if(p.hp<=0){p.moving=false;continue;}const preferBoss=!!this.boss&&(this.totalKills+Math.floor(p.damage/20))%3===0,choice=globalThis.SECT_ABYSS_AI.choose(p,this.monsters,this.boss,claims,preferBoss);p.targetId=choice?.id??null;if(choice)claims.set(choice.id,(claims.get(choice.id)||0)+1);if(globalThis.SECT_ABYSS_AI.move(p,choice,moving,dt,now))changed=true;}
  const steps=Math.min(3,Math.floor((now-this.lastAttack)/1000));
  if(steps>0){this.lastAttack=now;
   for(let step=0;step<steps;step++){
    const fighters=[...this.players.values()].filter(p=>available.has(p.id));
    for(const p of fighters)if(p.hp<=0&&now>=p.respawnAt){p.hp=p.maxHp;p.respawnAt=0;}
    for(const p of fighters){if(p.hp<=0)continue;const v=available.get(p.id);const attack=globalThis.SECT_EQUIPMENT.rollAttack(v),pb=globalThis.SECT_LINH_TRANG.combatPB(v,globalThis.SECT_PHAP_BAO.bonuses(v)),damage=Math.max(1,Math.round(attack.damage*globalThis.SECT_EQUIPMENT.speedMultiplier(pb.attackSpeed,globalThis.SECT_TINHLINH?.bonuses(v).attackSpeed,globalThis.SECT_DI_HOA?.bonuses(v).attackSpeed)));
     // Keep living targets locked; consider the boss when acquiring a replacement target.
     const choice=globalThis.SECT_ABYSS_AI.choose(p,this.monsters,this.boss,claims,!!this.boss&&(step+this.totalKills+Math.floor(p.damage/20))%3===0),target=choice?.target;p.targetId=choice?.id??null;
     if(!target||target.hp<=0)continue;const aim=globalThis.SECT_ABYSS_AI.point(target,choice.boss);p.facing=aim.x>=p.x?1:-1;p.inAttackRange=Math.hypot(aim.x-p.x,aim.y-p.y)<=globalThis.SECT_ABYSS_AI.range(p.skin)+35;if(!p.inAttackRange)continue;p.lastAttackAt=now;p.attackSerial=(p.attackSerial||0)+1;p.attackFromX=p.x;p.attackFromY=p.y;p.attackTarget={id:choice.id,boss:choice.boss,x:target.x??50,y:target.y??0};const dealt=Math.min(target.hp,Math.round(damage*(choice.boss?1+pb.bossDamage:1)));target.hp-=dealt;if(pb.lifesteal)p.hp=Math.min(p.maxHp,p.hp+Math.floor(dealt*pb.lifesteal));target.lastHit=++this.hitSerial;target.lastDamage=dealt;target.lastAttacker=p.id;
     this.recentHits.push({serial:this.hitSerial,id:target===this.boss?'boss':target.id,boss:target===this.boss,x:target.x||50,y:target.y||0,damage:dealt,critical:!!attack.critical});
     if(this.recentHits.length>100)this.recentHits.splice(0,this.recentHits.length-100);
     p.damage+=dealt;if(target===this.boss)p.bossDamage+=dealt;changed=true;
     if(target.hp<=0){if(target===this.boss){
       const winners=this.config.bossRewardMode==='all'?fighters.filter(f=>f.bossDamage>0):[p];for(const w of winners){w.earned+=this.config.bossReward;awards.push({id:w.id,amount:this.config.bossReward,stoneAmount:this.config.bossStoneReward,kind:'boss',demo:w.demo});}
       this.bossDefeat={key:`${this.round}:boss`,round:this.round,id:p.id,name:String(p.name||'Đạo hữu').slice(0,80),skin:p.skin,killedAt:now,expiresAt:now+5000,finalBlow:dealt,bossDamage:p.bossDamage,reward:this.config.bossReward};
       this.note(`🏆 ${p.name} kết liễu Thâm Uyên Ma Chủ!`);this.boss=null; // only one boss in a round
       this.bossDefeated=true;for(const f of [...this.players.values(),...this.departedPlayers.values()])if(f.bossOnly){f.bossOnly=false;f.targetId=null;}
      }else{p.kills++;p.earned+=this.config.monsterReward;this.totalKills++;awards.push({id:p.id,amount:this.config.monsterReward,stoneAmount:this.config.monsterStoneReward,kind:'monster',demo:p.demo});this.monsters=this.monsters.filter(m=>m!==target);this.monsters.push(this.spawn(target));this.fillMonsters();}
     }
    }
    // Server-owned HP: defeated characters revive after 10 seconds.
    const alive=fighters.filter(p=>p.hp>0);
    if(alive.length&&(this.monsters.length||this.boss)){
     const victim=alive[(this.totalKills+step+Math.floor(now/1000))%alive.length];
     const baseMonsterPower=16+this.difficulty.realmIndex*12+Math.round(Math.sqrt(this.difficulty.medianTuvi)*.13);
     // One actual small monster attacks; each keeps its own damage tier until defeated.
     const attacker=this.monsters.length?this.monsters[(this.totalKills+step+Math.floor(now/1000))%this.monsters.length]:null;
     const monsterPower=attacker?Math.round(baseMonsterPower*(attacker.damageMultiplier||1)):0;
     const bossPower=this.boss?Math.round(baseMonsterPower*1.6):0;
     const raw=monsterPower+bossPower;
     const defending=available.get(victim.id),pb=globalThis.SECT_LINH_TRANG.combatPB(defending,globalThis.SECT_PHAP_BAO.bonuses(defending)),dodged=pb.dodge&&Math.random()<pb.dodge,final= dodged?0:globalThis.SECT_EQUIPMENT.receivedDamage(Math.round(raw*(1-pb.damageReduction)),victim.defense);victim.hp=Math.max(0,victim.hp-final);victim.lastHitAt=now;
     if(victim.hp===0)victim.respawnAt=now+10000;
     changed=true;
    }
   }
  }
  // Keep defeated boss from reappearing in the same round.
  return {awards,changed,started,ended};
 }
 // One like restores one HP to the sender's living character; no resurrection by likes.
 heal(id,hearts){if(this.phase!=='active')return 0;const p=this.players.get(id);if(!p||p.hp<=0)return 0;const before=p.hp;p.hp=Math.min(p.maxHp,p.hp+Math.max(0,Math.floor(Number(hearts)||0)));return p.hp-before;}
 // A real gift revives every fallen party member at full HP immediately.
 reviveAll(){if(this.phase!=='active')return 0;let count=0;for(const p of this.players.values())if(p.hp<=0){p.hp=p.maxHp;p.respawnAt=0;count++;}return count;}
 snapshot(){return {maxPlayers:ABYSS_MAX_PLAYERS,waitingCount:this.waitingCount,phase:this.phase,startsAt:this.startsAt,endsAt:this.endsAt,nextAt:this.nextAt,config:this.config,boss:this.boss,bossDefeated:!!this.bossDefeated,bossDefeat:this.bossDefeat?{...this.bossDefeat}:null,monsters:this.monsters,players:[...this.players.values()],totalKills:this.totalKills,feed:this.feed,round:this.round,difficulty:this.difficulty,monsterEscalation:abyssEscalation(Math.max(0,...this.monsters.map(m=>m.tier||0))),recentHits:this.recentHits};}
}
