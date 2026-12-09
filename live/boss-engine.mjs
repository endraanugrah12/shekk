import '../assets/sect-linh-trang.js';
import {normalizeBossTopStones} from './boss-rewards.mjs';
import '../assets/sect-tinh-linh.js';
import '../assets/sect-haoquang.js';
import '../assets/sect-phap-bao.js';
import '../assets/sect-equipment.js';
import '../assets/boss-catalog.js';
import '../assets/sect-wing-stats.js';
const rankBonus=(value,first=0)=>Array.from({length:5},(_,i)=>integer(value?.[i],i===0?first:0,0,10000000));
const integer=(v,f,min,max)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Math.floor(Number(v)))):f;
export const BOSS_HP_LIMIT=Number.MAX_SAFE_INTEGER-100000000;
export function nextBossHp(hp){return Math.min(BOSS_HP_LIMIT,Math.ceil(Math.max(1,Number(hp)||1)*1.22));}
// V13.21: authoritative encounter stages, equipment-only dodge checks and a
// visible, timed skill cast. Gift strikes are deliberately not changed.
export function bossPhaseAt(hp,maxHp){const ratio=Math.max(0,Math.min(1,Number(hp)/Math.max(1,Number(maxHp)||1)));return ratio<=.32?3:ratio<=.70?2:1;}
const BOSS_V5_SKILLS={1:{key:'thien-loi',name:'Thiên Lôi Liên Hoàn',targets:2,power:1.25,gap:14000},2:{key:'kiem-an',name:'Cửu Thiên Kiếp Ấn',targets:3,power:1.45,gap:11000},3:{key:'diet-the',name:'Diệt Thế Lôi Trận',targets:4,power:1.65,gap:8500}};
export class BossEngine{
 constructor(){this.state={phase:'idle',id:0,deadline:0,hp:100000,maxHp:100000,reward:1000,topBonus:1000,leaderboard:[],resultUntil:0};this.damage=new Map();this.eventDamage=new Map();this.nextHit=0;this.fighters=new Map();this.members=new Set();this.rewardTotals=new Map();this.rewardReceipts=new Set();this.summaryReceipts=new Set();this.giftReceipts=new Set();this.giftSupport=new Map();this.runId=0;this.finalTopRewards=null;}
 start(options={},now=Date.now()){
  if(this.state.phase!=='idle')return false;
  const floor=integer(options.floor,1,1,Number.MAX_SAFE_INTEGER-1),boss=globalThis.BOSS_CATALOG[(floor-1)%10];
  this.plan=globalThis.BOSS_CATALOG.map((b,i)=>({floor:i+1,hp:integer(options.floors?.[i]?.hp,b.hp,1,1000000000),reward:integer(options.floors?.[i]?.reward,b.reward,0,10000000),topBonus:integer(options.floors?.[i]?.topBonus,b.topBonus,0,10000000),rankBonuses:rankBonus(options.floors?.[i]?.rankBonuses,b.topBonus)}));
  const maxHp=integer(options.hp,100000,1,BOSS_HP_LIMIT),reward=integer(options.reward,1000,0,10000000),topBonus=integer(options.topBonus,1000,0,10000000),seconds=integer(options.seconds,15,1,86400);
  const armorMax=maxHp>=100000?Math.min(100000000,Math.max(600,Math.ceil(maxHp*.12))):0;
  Object.assign(this.state,{phase:'countdown',id:this.state.id+1,deadline:now+seconds*1000,hp:maxHp,maxHp,reward,topBonus,leaderboard:[],resultUntil:0,rankBonuses:rankBonus(options.rankBonuses,topBonus),completedBosses:[],clearedCount:0,eventTopStones:normalizeBossTopStones(options.eventTopStones),stoneBase:integer(options.stoneBase,10,0,1000000),stoneStep:integer(options.stoneStep,10,0,1000000),giftStoneRate:integer(options.giftStoneRate,1,0,1000),requiresJoin:true,arena:'main',hpGrowth:22,floor,bossName:boss.name,bossRealm:["Luyện Khí · Tầng 10","Trúc Cơ · Tầng 10","Kim Đan · Tầng 10","Nguyên Anh · Tầng 10","Hóa Thần · Tầng 10","Luyện Hư · Tầng 10","Hợp Thể · Tầng 10","Đại Thừa · Tầng 10","Độ Kiếp · Tầng 1","Độ Kiếp · Tầng 10"][Math.min(9,floor-1)],bossDamage:50+Math.min(10,floor)*25,lastBossAttackAt:0,bossV5:true,bossPhase:1,phaseChangedAt:0,armorMax,armor:armorMax,armorBreakCount:0,armorBrokenAt:0,staggerUntil:0,skillWarning:null,lastSkillImpact:null,nextSkillAt:0,skillSequence:0,autoAdvance:true,battleDeadline:0,outcome:null,delaySeconds:seconds});this.damage.clear();this.eventDamage.clear();this.fighters.clear();this.members.clear();this.rewardTotals.clear();this.rewardReceipts.clear();this.summaryReceipts.clear();this.giftReceipts.clear();this.giftSupport.clear();this.runId=this.state.id;this.finalTopRewards=null;return true;
 }
 reschedule(seconds,now=Date.now()){if(this.state.phase!=='countdown')return false;this.state.delaySeconds=integer(seconds,15,1,86400);this.state.deadline=now+this.state.delaySeconds*1000;return true;}
 stop(){this.state.phase='idle';this.state.deadline=0;return true;}
 join(v){if(this.state.phase!=='battle')return false;if(!v?.id||this.members.has(v.id))return false;this.members.add(v.id);return true;}
 end(reason='stopped',now=Date.now()){if(this.state.phase==='battle'){this.state.phase='result';this.state.outcome=reason;this.state.resultUntil=now+10000;return true;}if(this.state.phase==='countdown')return this.stop();return false;}
 recordRewards(awards){for(const a of awards){if(!a.receipt||this.summaryReceipts.has(a.receipt))continue;this.summaryReceipts.add(a.receipt);const row=this.rewardTotals.get(a.id)||{id:a.id,name:a.name,amount:0,stones:0,bosses:0,damage:0};row.name=a.name;row.amount+=a.amount;row.stones+=a.stones;row.bosses++;row.damage+=a.damage||0;this.rewardTotals.set(a.id,row);}}
 tick(people,now=Date.now()){
  people=people.filter(v=>this.members.has(v.id));
  const s=this.state;
  if(s.phase==='result'){if(now>=s.resultUntil){this.stop();return{changed:true,awards:[]};}return{changed:false,awards:[]};}
  if(s.phase==='countdown'&&now>=s.deadline){s.phase='battle';s.battleDeadline=now+600000;s.phaseChangedAt=now;s.nextSkillAt=now+12000;this.nextHit=now;}
  if(s.phase==='battle'&&now>=s.battleDeadline){this.end('timeout',now);return{changed:true,awards:[]};}
  if(s.phase!=='battle')return{changed:false,awards:[]};
  if(s.armorMax>0&&s.staggerUntil>0&&now>=s.staggerUntil){s.staggerUntil=0;s.armor=s.armorBreakCount>=3?0:s.armorMax;}
  let revived=false;const present=new Set(people.map(v=>v.id));for(const id of this.fighters.keys())if(!present.has(id))this.fighters.delete(id);
  for(const v of people){const stats=globalThis.SECT_EQUIPMENT.combat(v);let f=this.fighters.get(v.id);if(!f){const maxHp=stats.maxHp;f={id:v.id,hp:maxHp,maxHp,defense:stats.defense,respawnAt:0,lastDamage:0,lastHitAt:0,lastCritAt:0,lastCritDamage:0,lastDodgedAt:0};this.fighters.set(v.id,f);}else if(f.maxHp!==stats.maxHp||f.defense!==stats.defense){f.maxHp=stats.maxHp;f.hp=Math.min(f.hp,f.maxHp);f.defense=stats.defense;revived=true;}
   if(f.hp===0&&now>=f.respawnAt){f.hp=f.maxHp;f.respawnAt=0;revived=true;}f.linhSung=stats.linhSung;if(globalThis.SECT_LINH_SUNG?.heal(f,now)>0)revived=true;}
  if(!people.length&&s.hp>0)return{changed:true,awards:[]};
  if(now<this.nextHit&&s.hp>0){const special=this._processSkill(people,now);return{changed:revived||special.changed,awards:[]};}
  this.nextHit=now+2000;
  for(const v of people){if(s.hp<=0)break;if(this.fighters.get(v.id)?.hp===0)continue;const strike=globalThis.SECT_EQUIPMENT.rollAttack(v),pb=globalThis.SECT_LINH_TRANG.combatPB(v,globalThis.SECT_PHAP_BAO.bonuses(v)),hit=Math.min(s.hp,Math.round(strike.damage*(1+pb.bossDamage)*globalThis.SECT_EQUIPMENT.speedMultiplier(pb.attackSpeed,globalThis.SECT_TINHLINH?.bonuses(v).attackSpeed,globalThis.SECT_DI_HOA?.bonuses(v).attackSpeed)));s.hp-=hit;this._damageArmor(hit,now);const attacker=this.fighters.get(v.id);if(attacker&&pb.lifesteal)attacker.hp=Math.min(attacker.maxHp,attacker.hp+Math.floor(hit*pb.lifesteal));if(strike.critical){const fighter=this.fighters.get(v.id);fighter.lastCritAt=now;fighter.lastCritDamage=hit;}
   const row=this.damage.get(v.id)||{id:v.id,name:v.name,damage:0,demo:!!v.demo};row.name=v.name;row.damage+=hit;this.damage.set(v.id,row);const total=this.eventDamage.get(v.id)||{id:v.id,name:v.name,damage:0,demo:!!v.demo};total.name=v.name;total.damage+=hit;this.eventDamage.set(v.id,total);
  }
  const all=[...this.damage.values()].filter(v=>v.damage>0).sort((a,b)=>b.damage-a.damage||a.id.localeCompare(b.id));s.leaderboard=this.eventRanking().slice(0,5);
  this._syncPhase(now);
  if(s.hp>0){const special=this._processSkill(people,now);if(s.staggerUntil>now||special.pending||special.resolved)return{changed:true,awards:[]};s.lastBossAttackAt=now;for(const f of this.fighters.values()){if(f.hp<=0)continue;const v=people.find(p=>p.id===f.id),pb=globalThis.SECT_LINH_TRANG.combatPB(v,globalThis.SECT_PHAP_BAO.bonuses(v));if(pb.dodge&&Math.random()<pb.dodge){f.lastDamage=0;f.lastDodgedAt=now;continue;}const taken=globalThis.SECT_EQUIPMENT.receivedDamage(Math.round(s.bossDamage*(1-pb.damageReduction)),f.defense);f.lastDamage=Math.min(f.hp,taken);f.hp=Math.max(0,f.hp-taken);f.lastHitAt=now;if(f.hp===0)f.respawnAt=now+5000;}return{changed:true,awards:[]};}
  const awards=all.map((v,i)=>({...v,rank:i<5?i+1:0,amount:s.reward+(s.rankBonuses[i]||0),stones:Math.min(1000000,s.stoneBase+(s.floor-1)*s.stoneStep),floor:s.floor,receipt:this.runId+':'+s.floor+':'+v.id}));
  const completed=[...(s.completedBosses||[]),{floor:s.floor,name:s.bossName,awards:awards.map(a=>({...a}))}].slice(-20);
  const next=s.floor+1,hp=nextBossHp(s.maxHp),clearedCount=(s.clearedCount||0)+1,plan=this.plan,fighters=new Map(this.fighters),seconds=s.delaySeconds,members=new Set(this.members),totals=new Map(this.rewardTotals),receipts=new Set(this.rewardReceipts),summaryReceipts=new Set(this.summaryReceipts),giftReceipts=new Set(this.giftReceipts),giftSupport=new Map(this.giftSupport),eventDamage=new Map(this.eventDamage),runId=this.runId,stoneBase=s.stoneBase,stoneStep=s.stoneStep,giftStoneRate=s.giftStoneRate,eventDeadline=s.battleDeadline;
  this.stop();this.start({...plan[Math.min(next-1,9)],hp,floor:next,seconds,floors:plan,stoneBase,stoneStep,giftStoneRate},now);
  this.members=members;this.rewardTotals=totals;this.rewardReceipts=receipts;this.summaryReceipts=summaryReceipts;this.giftReceipts=giftReceipts;this.giftSupport=giftSupport;this.eventDamage=eventDamage;this.runId=runId;this.fighters=fighters;s.completedBosses=completed;s.clearedCount=clearedCount;s.phase='battle';s.deadline=0;s.battleDeadline=eventDeadline;s.nextSkillAt=now+12000;s.phaseChangedAt=now;s.leaderboard=this.eventRanking().slice(0,5);this.nextHit=now+2000;
  return{changed:true,awards};
 }
 // Refresh stage immediately after HP falls; no server-side damage bonuses are
 // granted solely for entering a stage.
 _syncPhase(now){const s=this.state;if(s.phase!=='battle'||s.hp<=0)return;const stage=bossPhaseAt(s.hp,s.maxHp);if(s.bossPhase!==stage){s.bossPhase=stage;s.phaseChangedAt=now;s.nextSkillAt=Math.min(s.nextSkillAt||now+12000,now+3500);}}
 _damageArmor(hit,now){const s=this.state;if(s.phase!=='battle'||!s.armorMax||s.armorBreakCount>=3||s.staggerUntil>now||s.armor<=0||!(hit>0))return;
  s.armor=Math.max(0,s.armor-Math.max(1,Math.ceil(hit*.65)));
  if(s.armor===0){s.armorBreakCount++;s.armorBrokenAt=now;s.staggerUntil=now+5000;s.skillWarning=null;s.nextSkillAt=Math.max(s.nextSkillAt||0,s.staggerUntil+1800);}
 }
 // Announce on one tick, resolve only after 1900ms; never infer a successful
 // dodge from the browser animation. All targets must still be enrolled/alive.
 _processSkill(people,now){const s=this.state;if(s.phase!=='battle'||s.hp<=0||s.staggerUntil>now)return{changed:false,pending:false,resolved:false};
  const pending=s.skillWarning;
  if(pending){if(now<pending.resolvesAt)return{changed:false,pending:true,resolved:false};
   let hitCount=0,dodgeCount=0;
   const byId=new Map(people.map(p=>[p.id,p]));
   for(const id of pending.targetIds){const f=this.fighters.get(id),v=byId.get(id);if(!v||!f||f.hp<=0||!this.members.has(id))continue;
    const pb=globalThis.SECT_LINH_TRANG.combatPB(v,globalThis.SECT_PHAP_BAO.bonuses(v));
    if(pb.dodge&&Math.random()<pb.dodge){f.lastDamage=0;f.lastDodgedAt=now;dodgeCount++;continue;}
    const taken=globalThis.SECT_EQUIPMENT.receivedDamage(Math.round(s.bossDamage*pending.power*(1-(pb.damageReduction||0))),f.defense);
    f.lastDamage=Math.min(f.hp,taken);f.hp=Math.max(0,f.hp-taken);f.lastHitAt=now;if(f.hp===0)f.respawnAt=now+5000;hitCount++;
   }
   s.lastBossAttackAt=now;s.lastSkillImpact={name:pending.name,key:pending.key,at:now,targetIds:[...pending.targetIds],hitCount,dodgeCount};s.skillWarning=null;
   s.nextSkillAt=now+(BOSS_V5_SKILLS[s.bossPhase]||BOSS_V5_SKILLS[1]).gap;
   return{changed:true,pending:false,resolved:true};
  }
  if(now<(s.nextSkillAt||Infinity))return{changed:false,pending:false,resolved:false};
  const alive=people.filter(v=>this.members.has(v.id)&&(this.fighters.get(v.id)?.hp||0)>0);
  if(!alive.length)return{changed:false,pending:false,resolved:false};
  const skill=BOSS_V5_SKILLS[s.bossPhase]||BOSS_V5_SKILLS[1];const seq=++s.skillSequence,count=Math.min(skill.targets,alive.length);const targetIds=[];
  for(let i=0;i<count;i++){const idx=Math.floor((i+.5)*alive.length/count+seq+Math.max(0,s.floor-1))%alive.length;const id=alive[idx].id;if(!targetIds.includes(id))targetIds.push(id);}
  s.skillWarning={key:skill.key,name:skill.name,power:skill.power,announcedAt:now,resolvesAt:now+1900,targetIds};
  return{changed:true,pending:true,resolved:false};
 }
 // Deterministic support: 1 xu -> 5000 boss HP, never more than remaining HP.
 giftStrike(v,coins,receipt='',now=Date.now()){
  const s=this.state;
  if(s.phase!=='battle'||s.hp<=0)return {damage:0,floor:s.floor||1};
  const key=String(receipt||'');
  if(key&&this.giftReceipts.has(key))return {damage:0,floor:s.floor};
  const amount=Math.max(0,Math.min(1000000,Math.floor(Number(coins)||0)));
  if(!amount)return {damage:0,floor:s.floor};
  if(key){this.giftReceipts.add(key);if(this.giftReceipts.size>5000)this.giftReceipts.delete(this.giftReceipts.values().next().value);}
  const damage=Math.min(s.hp,amount*5000),floor=s.floor;
  s.hp-=damage;this._syncPhase(now);
  // Only previously registered players count toward the participant damage leaderboard.
  if(v?.id&&this.members.has(v.id)){
   const row=this.damage.get(v.id)||{id:v.id,name:v.name||'Đạo hữu',damage:0,demo:!!v.demo};
   row.name=v.name||row.name;row.damage+=damage;this.damage.set(v.id,row);const total=this.eventDamage.get(v.id)||{id:v.id,name:v.name||'Đạo hữu',damage:0,demo:!!v.demo};total.name=v.name||total.name;total.damage+=damage;this.eventDamage.set(v.id,total);
  }
  s.leaderboard=this.eventRanking().slice(0,5);
  return {damage,floor,defeated:s.hp===0,coins:amount};
 }
 // Gift damage ranks are separate from normal battle damage. Actual stone grants are recorded once.
 recordGiftSupport(v,coins,damage,stones){
  if(!v?.id||!(damage>0))return;
  const old=this.giftSupport.get(v.id)||{id:v.id,name:v.name||'Đạo hữu',coins:0,damage:0,stones:0};
  old.name=v.name||old.name;old.coins+=Math.max(0,Math.floor(coins||0));old.damage+=Math.max(0,Math.floor(damage));old.stones+=Math.max(0,Math.floor(stones||0));
  this.giftSupport.set(v.id,old);
 }
 eventRanking(){return [...this.eventDamage.values()].filter(v=>v.damage>0).sort((a,b)=>b.damage-a.damage||String(a.id).localeCompare(String(b.id))).map(v=>({...v}));}
 giftRanking(){return [...this.giftSupport.values()].sort((a,b)=>b.damage-a.damage||String(a.id).localeCompare(String(b.id))).map(v=>({...v}));}
 reviveAll(){
  if(this.state.phase!=='battle')return 0;let count=0;for(const f of this.fighters.values())if(f.hp===0){f.hp=f.maxHp;f.respawnAt=0;count++;}return count;
 }
 heal(id,amount){
  if(this.state.phase!=='battle')return 0;const f=this.fighters.get(id);if(!f||f.hp<=0)return 0;
  const gain=Math.max(0,Math.floor(Number(amount)||0)),before=f.hp;f.hp=Math.min(f.maxHp,f.hp+gain);return f.hp-before;
 }
 finalRanking(){return this.eventRanking().filter(r=>!r.demo&&!String(r.id).startsWith('sim_')).slice(0,5);}
 snapshot(){return{...this.state,skillWarning:this.state.skillWarning?{...this.state.skillWarning,targetIds:[...this.state.skillWarning.targetIds]}:null,lastSkillImpact:this.state.lastSkillImpact?{...this.state.lastSkillImpact,targetIds:[...this.state.lastSkillImpact.targetIds]}:null,memberIds:[...this.members],rewardSummary:[...this.rewardTotals.values()].sort((a,b)=>b.damage-a.damage||String(a.id).localeCompare(String(b.id))).map(a=>({...a})),fighters:[...this.fighters.values()].map(f=>({...f})),leaderboard:this.state.phase==='result'?this.finalRanking():this.eventRanking().slice(0,5),finalTopRewards:this.finalTopRewards||[],finalGiftRewards:this.finalRanking().map(r=>({id:r.id,stones:this.giftSupport.get(r.id)?.stones||0})),giftLeaderboard:this.giftRanking().slice(0,5),giftTotals:this.giftRanking().reduce((out,r)=>({coins:out.coins+r.coins,damage:out.damage+r.damage,stones:out.stones+r.stones}),{coins:0,damage:0,stones:0})};}
}
