// Đảo Săn Boss: đạo hữu và bot chia nhau ra 10 đảo nổi quanh Chánh Điện, săn quái nhỏ,
// gọi boss của đảo và hạ boss. Toàn bộ chiến đấu do server quyết định; overlay chỉ vẽ.
import {abyssRealmIndex} from './abyss-event.mjs'; // cũng nạp sẵn bộ SECT_EQUIPMENT dùng chung với Thâm Uyên
import {BOSS_ISLANDS,MAP_WIDTH,MAP_HEIGHT,getCenterSpawnPos} from '../assets/shekk-10-islands-map.js';

export const ISLAND_MAX_PLAYERS=50;
export const ISLAND_RX=230,ISLAND_RY=130;            // vùng đi lại trên mỗi đảo (pixel bản đồ 3840×2160)
export const ISLAND_SPEED=300,ISLAND_RANGE=165;       // tốc độ di chuyển (px/giây) và tầm đánh
export const ISLAND_DEFAULTS=Object.freeze({durationSec:300,monstersPerIsland:4,bossEveryKills:8,bossRespawnSec:45,monsterReward:20,bossReward:150,monsterStoneReward:1,bossStoneReward:30,monsterHp:180,bossHp:12000,autoEnabled:false,intervalMin:40});
const bounded=(v,min,max,d)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Math.round(Number(v)))):d;
export function islandConfig(x={}){
 const d=ISLAND_DEFAULTS;
 return {durationSec:bounded(x.durationSec,60,900,d.durationSec),monstersPerIsland:bounded(x.monstersPerIsland,1,8,d.monstersPerIsland),bossEveryKills:bounded(x.bossEveryKills,1,50,d.bossEveryKills),bossRespawnSec:bounded(x.bossRespawnSec,5,600,d.bossRespawnSec),
  monsterReward:bounded(x.monsterReward,0,100000,d.monsterReward),bossReward:bounded(x.bossReward,0,100000,d.bossReward),monsterStoneReward:bounded(x.monsterStoneReward,0,100000,d.monsterStoneReward),bossStoneReward:bounded(x.bossStoneReward,0,100000,d.bossStoneReward),
  monsterHp:bounded(x.monsterHp,10,1000000,d.monsterHp),bossHp:bounded(x.bossHp,100,100000000,d.bossHp),autoEnabled:!!x.autoEnabled,intervalMin:bounded(x.intervalMin,5,1440,d.intervalMin)};
}

const SYNC_FIELDS=['auraLevel','auraEnabled','name','skin','avatar','tuvi','forgeLevel','divineWeapon','forgePoints','phapBaoTier','linhSungId','linhSungStar','forgeHeartRemainder','equipment','equipmentInventory','interactionDamage','bossTitleRank','abyssTitleTop1','coins','joinedAt','demo'];
const MONSTER_TYPES=['Sơn Quỷ','Phong Lang','Thạch Yêu','Hắc Xà','Huyết Linh'];
const stats=p=>globalThis.SECT_EQUIPMENT.combat(p);
function syncFromMain(target,main){
 for(const key of SYNC_FIELDS)if(Object.hasOwn(main,key))target[key]=main[key];
 const s=stats(main);Object.assign(target,{maxHp:s.maxHp,defense:s.defense,attack:s.damage,critChance:s.critChance,critMultiplier:s.critMultiplier});
}
// Băm ổn định để cùng một đạo hữu luôn có cùng điểm đứng/vị trí trong vòng.
function hash(text){let h=2166136261;for(const ch of String(text)){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}return (h>>>0)/4294967296;}
function pointOnIsland(island,a,b,spread=.8){
 const angle=a*Math.PI*2,radius=Math.sqrt(b)*spread;
 return {x:island.x+Math.cos(angle)*island.rx*radius,y:island.y+Math.sin(angle)*island.ry*radius};
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

export class IslandHunt{
 constructor(config={},random=Math.random){
  this.config=islandConfig({...ISLAND_DEFAULTS,...config});this.random=random;this.phase='idle';
  this.round=0;this.startsAt=0;this.endsAt=0;this.nextAt=0;this.lastTick=0;this.serial=0;this.hitSerial=0;
  this.islands=[];this.players=new Map();this.departed=new Map();this.waitingCount=0;this.totalKills=0;this.bossKills=0;this.feed=[];this.recentHits=[];
  this.difficulty={realmIndex:0,medianTuvi:0,avgDamage:1,monsterHp:this.config.monsterHp,bossHp:this.config.bossHp,players:0};
 }
 get busy(){return this.phase!=='idle';}
 configure(config){this.config=islandConfig({...this.config,...config});if(this.phase==='idle')this.nextAt=this.config.autoEnabled?Date.now()+this.config.intervalMin*60000:0;}
 note(message){this.feed.unshift(message);this.feed.length=Math.min(6,this.feed.length);}

 start(viewers,now=Date.now()){
  if(this.phase!=='idle')return false;
  this.phase='active';this.round++;this.startsAt=now;this.endsAt=now+this.config.durationSec*1000;this.lastTick=now;this.nextAt=0;
  this.players=new Map();this.departed=new Map();this.totalKills=0;this.bossKills=0;this.feed=[];this.recentHits=[];this.hitSerial=0;
  this.islands=BOSS_ISLANDS.map(def=>({tier:def.tier,name:def.islandName,bossName:def.bossName,x:def.nx*MAP_WIDTH,y:def.ny*MAP_HEIGHT,rx:ISLAND_RX,ry:ISLAND_RY,
   bridge:{x:def.bridge.nx*MAP_WIDTH,y:def.bridge.ny*MAP_HEIGHT},monsters:[],boss:null,respawns:[],kills:0,sinceBoss:0,bossKills:0,bossReadyAt:0}));
  for(const v of [...viewers].sort((a,b)=>Number(!!a.demo)-Number(!!b.demo)))this.addPlayer(v,now);
  this.waitingCount=viewers.filter(v=>v?.id&&!this.players.has(v.id)).length;
  this.refreshDifficulty();
  for(const isl of this.islands)while(isl.monsters.length<this.config.monstersPerIsland)isl.monsters.push(this.spawnMonster(isl));
  this.note('Đảo Săn Boss khai mở! 10 đảo nổi đã sẵn sàng, đạo hữu tỏa ra các đảo săn quái.');
  return true;
 }
 stop(now=Date.now()){
  if(this.phase!=='active')return false;
  this.phase='idle';this.nextAt=this.config.autoEnabled?now+this.config.intervalMin*60000:0;
  this.note('Đảo Săn Boss đã đóng, đạo hữu trở về sân chính.');return true;
 }
 // Đảo ít người nhất được chọn trước; hòa thì lấy theo băm id để các đảo đều đặn.
 chooseIsland(id){
  const counts=new Map(this.islands.map(i=>[i.tier,0]));
  for(const p of [...this.players.values(),...this.departed.values()])if(counts.has(p.islandTier)&&p.hp!==undefined)counts.set(p.islandTier,counts.get(p.islandTier)+1);
  const start=Math.floor(hash(id)*this.islands.length);
  let best=null;
  for(let k=0;k<this.islands.length;k++){const isl=this.islands[(start+k)%this.islands.length];if(!best||counts.get(isl.tier)<counts.get(best.tier))best=isl;}
  return best;
 }
 addPlayer(v,now=Date.now()){
  if(this.phase!=='active'||!v?.id||this.players.has(v.id)||this.players.size>=ISLAND_MAX_PLAYERS)return false;
  const fighter=this.departed.get(v.id)||{id:v.id,kills:0,damage:0,bossDamage:0,earned:0,lastAttackAt:0,attackSerial:0,respawnAt:0,hp:1,maxHp:1};
  this.departed.delete(v.id);
  const oldMax=fighter.maxHp;syncFromMain(fighter,v);fighter.hp=Math.max(1,Math.min(fighter.maxHp,Math.round(fighter.hp*fighter.maxHp/Math.max(1,oldMax))));
  if(!fighter.islandTier||!this.islands.some(i=>i.tier===fighter.islandTier)){
   fighter.islandTier=this.chooseIsland(v.id).tier;
   const spawn=getCenterSpawnPos(this.players.size);Object.assign(fighter,{x:spawn.x,y:spawn.y});
   this.sendToIsland(fighter);
  }
  fighter.facing=fighter.facing||1;this.players.set(v.id,fighter);return true;
 }
 island(tier){return this.islands.find(i=>i.tier===tier);}
 sendToIsland(f){
  const isl=this.island(f.islandTier),spot=pointOnIsland(isl,hash(f.id+'a'),hash(f.id+'b'),.6);
  f.route=[{...isl.bridge},spot];f.mode='march';f.targetId=null;
 }
 refreshDifficulty(){
  const party=[...this.players.values()],tuvis=party.map(p=>Math.max(0,p.tuvi||0)).sort((a,b)=>a-b);
  const median=tuvis.length?tuvis[Math.floor((tuvis.length-1)/2)]:0,realm=abyssRealmIndex(median);
  const avgDamage=party.length?party.reduce((n,p)=>n+(p.attack||1),0)/party.length:stats({tuvi:median}).damage;
  const cfg=this.config;
  this.difficulty={realmIndex:realm,medianTuvi:median,avgDamage,players:party.length,
   monsterHp:Math.min(1e9,Math.max(cfg.monsterHp,Math.round(avgDamage*(3.3+realm*.16)*cfg.monsterHp/180))),
   bossHp:Math.min(1e9,Math.max(cfg.bossHp,Math.round(avgDamage*Math.max(6,party.length*.4)*18*cfg.bossHp/12000)))};
 }
 spawnMonster(isl){
  const id=++this.serial,hp=Math.max(1,Math.round(this.difficulty.monsterHp*(1+(isl.tier-1)*.12))),spot=pointOnIsland(isl,this.random(),this.random(),.85);
  return {id,x:spot.x,y:spot.y,hp,maxHp:hp,type:MONSTER_TYPES[Math.floor(this.random()*MONSTER_TYPES.length)],lastHit:0,lastDamage:0,nextAttackAt:0};
 }
 spawnBoss(isl,now){
  const hp=Math.max(1,Math.round(this.difficulty.bossHp*(1+(isl.tier-1)*.2)));
  isl.boss={hp,maxHp:hp,x:isl.x,y:isl.y-isl.ry*.15,name:isl.bossName,tier:isl.tier,lastHit:0,lastDamage:0,nextAttackAt:now+1500,spawnedAt:now};
  isl.sinceBoss=0;this.note(`⚠ ${isl.bossName} xuất hiện tại ${isl.name}!`);
 }
 moveToward(f,target,step){
  const dx=target.x-f.x,dy=target.y-f.y,d=Math.hypot(dx,dy);
  if(d<=step){f.x=target.x;f.y=target.y;return true;}
  f.x+=dx/d*step;f.y+=dy/d*step;if(Math.abs(dx)>4)f.facing=dx>=0?1:-1;return false;
 }
 // Chọn mục tiêu trên đảo của mình: boss khi có (cứ mỗi 3 người một người ưu tiên boss), còn lại là quái gần nhất chưa bị nhiều người nhắm.
 chooseTarget(f,isl,claims){
  const alive=isl.monsters.filter(m=>m.hp>0);
  const wantBoss=isl.boss&&isl.boss.hp>0&&(alive.length===0||(f.kills+isl.tier+Math.floor(hash(f.id)*3))%3===0);
  if(wantBoss)return {id:'boss',target:isl.boss,boss:true};
  let best=null,bestScore=Infinity;
  for(const m of alive){const score=dist(f,m)+(claims.get(m.id)||0)*140;if(score<bestScore){bestScore=score;best=m;}}
  if(best)return {id:best.id,target:best,boss:false};
  return isl.boss&&isl.boss.hp>0?{id:'boss',target:isl.boss,boss:true}:null;
 }
 tick(viewers,now=Date.now(),canAuto=false){
  const awards=[];let changed=false,started=false,ended=false;
  if(this.phase==='idle'){
   if(this.config.autoEnabled&&canAuto&&viewers.length){if(!this.nextAt)this.nextAt=now+this.config.intervalMin*60000;if(now>=this.nextAt){started=this.start(viewers,now);changed=started;}}
   return {awards,changed,started,ended};
  }
  if(now>=this.endsAt){ended=this.stop(now);return {awards,changed:true,started,ended};}
  const dt=Math.max(0,Math.min(.5,(now-this.lastTick)/1000));this.lastTick=now;
  const available=new Map(viewers.map(v=>[v.id,v]));
  for(const [id,p] of this.players)if(!available.has(id)){this.departed.set(id,p);this.players.delete(id);changed=true;}
  for(const v of [...viewers].sort((a,b)=>Number(!!a.demo)-Number(!!b.demo)))if(this.addPlayer(v,now))changed=true;
  this.waitingCount=viewers.filter(v=>v?.id&&!this.players.has(v.id)).length;
  for(const [id,p] of this.players){const v=available.get(id);if(!v)continue;const old=p.maxHp;syncFromMain(p,v);if(p.maxHp!==old)p.hp=Math.min(p.maxHp,Math.round(p.hp*p.maxHp/Math.max(1,old)));}
  this.refreshDifficulty();

  const step=ISLAND_SPEED*dt;
  for(const isl of this.islands){
   // Quái hồi sinh sau 2,5 giây; boss xuất hiện khi đủ số quái bị hạ và hết thời gian chờ.
   isl.respawns=isl.respawns.filter(at=>{if(now>=at){isl.monsters.push(this.spawnMonster(isl));changed=true;return false;}return true;});
   if(!isl.boss&&isl.sinceBoss>=this.config.bossEveryKills&&now>=isl.bossReadyAt){this.spawnBoss(isl,now);changed=true;}
   const claims=new Map();
   for(const f of this.players.values()){
    if(f.islandTier!==isl.tier)continue;
    if(f.hp<=0){
     if(f.respawnAt&&now>=f.respawnAt){f.hp=f.maxHp;f.respawnAt=0;const spawn=getCenterSpawnPos(Math.floor(hash(f.id+now)*20));f.x=spawn.x;f.y=spawn.y;this.sendToIsland(f);changed=true;}
     continue;
    }
    if(f.mode==='march'){
     const next=f.route[0];
     if(next){if(this.moveToward(f,next,step))f.route.shift();changed=true;}
     if(!f.route.length)f.mode='farm';
     continue;
    }
    const choice=this.chooseTarget(f,isl,claims);f.targetId=choice?.id??null;
    if(!choice){
     const home=pointOnIsland(isl,hash(f.id+'a'),hash(f.id+'b'),.5);if(dist(f,home)>12){this.moveToward(f,home,step*.6);changed=true;}continue;
    }
    claims.set(choice.id,(claims.get(choice.id)||0)+1);
    const target=choice.target,d=dist(f,target);
    if(d>ISLAND_RANGE){
     const stand={x:target.x-Math.sign(target.x-f.x||1)*ISLAND_RANGE*.7,y:target.y+(hash(f.id)-.5)*40};
     this.moveToward(f,stand,step);changed=true;continue;
    }
    if(Math.abs(target.x-f.x)>4)f.facing=target.x>=f.x?1:-1;
    if(now-f.lastAttackAt<1000)continue;
    f.lastAttackAt=now;f.attackSerial++;f.attackTarget={id:choice.id,boss:choice.boss,x:target.x,y:target.y};
    const viewer=available.get(f.id);
    const attack=globalThis.SECT_EQUIPMENT.rollAttack(viewer);
    const pb=globalThis.SECT_LINH_TRANG.combatPB(viewer,globalThis.SECT_PHAP_BAO.bonuses(viewer));
    const speed=globalThis.SECT_EQUIPMENT.speedMultiplier(pb.attackSpeed,globalThis.SECT_TINHLINH?.bonuses(viewer).attackSpeed,globalThis.SECT_DI_HOA?.bonuses(viewer).attackSpeed);
    const raw=Math.max(1,Math.round(attack.damage*speed*(choice.boss?1+pb.bossDamage:1))),dealt=Math.min(target.hp,raw);
    target.hp-=dealt;target.lastHit=++this.hitSerial;target.lastDamage=dealt;f.damage+=dealt;if(choice.boss)f.bossDamage+=dealt;
    if(pb.lifesteal)f.hp=Math.min(f.maxHp,f.hp+Math.floor(dealt*pb.lifesteal));
    this.recentHits.push({serial:this.hitSerial,tier:isl.tier,boss:choice.boss,x:target.x,y:target.y,damage:dealt,critical:!!attack.critical});
    changed=true;
    if(target.hp>0)continue;
    if(choice.boss){
     isl.boss=null;isl.bossReadyAt=now+this.config.bossRespawnSec*1000;isl.bossKills++;this.bossKills++;
     const contributors=[...this.players.values()].filter(q=>q.islandTier===isl.tier&&q.bossDamage>0);
     for(const q of contributors.length?contributors:[f]){q.earned+=this.config.bossReward;awards.push({id:q.id,amount:this.config.bossReward,stoneAmount:this.config.bossStoneReward,kind:'boss',demo:q.demo,tier:isl.tier});q.bossDamage=0;}
     this.note(`🏆 ${f.name} kết liễu ${isl.bossName} tại ${isl.name}!`);
    }else{
     isl.monsters=isl.monsters.filter(m=>m!==target);isl.respawns.push(now+2500);isl.kills++;if(!isl.boss)isl.sinceBoss++;this.totalKills++;f.kills++;f.earned+=this.config.monsterReward;
     awards.push({id:f.id,amount:this.config.monsterReward,stoneAmount:this.config.monsterStoneReward,kind:'monster',demo:f.demo,tier:isl.tier});
    }
   }
   // Quái và boss phản công: mỗi con đánh một đạo hữu còn sống đang đứng gần.
   const nearby=[...this.players.values()].filter(f=>f.islandTier===isl.tier&&f.hp>0&&f.mode==='farm');
   const attackers=[...isl.monsters.filter(m=>m.hp>0).map(m=>({m,boss:false})),...(isl.boss?.hp>0?[{m:isl.boss,boss:true}]:[])];
   for(const {m,boss} of attackers){
    if(now<m.nextAttackAt||!nearby.length)continue;
    const victims=nearby.filter(f=>f.hp>0&&dist(f,m)<=ISLAND_RANGE*1.6);if(!victims.length)continue;
    const victim=victims[Math.floor(this.random()*victims.length)],viewer=available.get(victim.id);
    m.nextAttackAt=now+(boss?1100:1500);
    const base=16+this.difficulty.realmIndex*12+Math.round(Math.sqrt(this.difficulty.medianTuvi)*.13),raw=Math.round(base*(1+(isl.tier-1)*.08)*(boss?1.8:.7));
    const pb=globalThis.SECT_LINH_TRANG.combatPB(viewer,globalThis.SECT_PHAP_BAO.bonuses(viewer));
    const dodged=pb.dodge&&this.random()<pb.dodge,final=dodged?0:globalThis.SECT_EQUIPMENT.receivedDamage(Math.round(raw*(1-pb.damageReduction)),victim.defense);
    victim.hp=Math.max(0,victim.hp-final);victim.lastHitAt=now;if(victim.hp===0){victim.respawnAt=now+8000;victim.mode='dead';}changed=true;
   }
  }
  if(this.recentHits.length>80)this.recentHits.splice(0,this.recentHits.length-80);
  return {awards,changed,started,ended};
 }
 snapshot(now=Date.now()){
  // Không gửi avatar: overlay đã có avatar trong danh sách đạo hữu, và URL rất dài.
  const player=p=>({id:p.id,name:p.name,skin:p.skin,tuvi:p.tuvi,x:Math.round(p.x),y:Math.round(p.y),hp:p.hp,maxHp:p.maxHp,tier:p.islandTier,mode:p.hp<=0?'dead':p.mode,facing:p.facing,kills:p.kills,damage:p.damage,earned:p.earned,demo:!!p.demo,
   lastAttackAt:p.lastAttackAt,attackSerial:p.attackSerial,attackTarget:p.attackTarget||null,respawnAt:p.respawnAt||0});
  const mon=m=>({id:m.id,x:Math.round(m.x),y:Math.round(m.y),hp:m.hp,maxHp:m.maxHp,type:m.type,lastHit:m.lastHit,lastDamage:m.lastDamage});
  return {phase:this.phase,round:this.round,serverNow:now,startsAt:this.startsAt,endsAt:this.endsAt,nextAt:this.nextAt,config:this.config,maxPlayers:ISLAND_MAX_PLAYERS,waitingCount:this.waitingCount,
   totalKills:this.totalKills,bossKills:this.bossKills,feed:this.feed,recentHits:this.recentHits,difficulty:this.difficulty,
   islands:this.islands.map(i=>({tier:i.tier,name:i.name,bossName:i.bossName,x:Math.round(i.x),y:Math.round(i.y),rx:i.rx,ry:i.ry,kills:i.kills,bossKills:i.bossKills,sinceBoss:i.sinceBoss,bossReadyAt:i.bossReadyAt,
    boss:i.boss?{hp:i.boss.hp,maxHp:i.boss.maxHp,x:Math.round(i.boss.x),y:Math.round(i.boss.y),name:i.boss.name,tier:i.boss.tier,lastHit:i.boss.lastHit,lastDamage:i.boss.lastDamage}:null,monsters:i.monsters.map(mon)})),
   players:[...this.players.values()].map(player)};
 }
}
