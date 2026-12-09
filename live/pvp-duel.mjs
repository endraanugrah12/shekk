// Tiên Môn V13.22 · Consent-based, server-authoritative PvP 1v1.
// No gift damage, no resource rewards, no ladder credit for demo opponents.
import {fullPowerStats} from './luan-vo.mjs';

const limit=(n,lo,hi,fallback=lo)=>Number.isFinite(Number(n))?Math.max(lo,Math.min(hi,Number(n))):fallback;
const cleanName=s=>String(s||'Đạo hữu').replace(/[\r\n\t]/g,' ').trim().slice(0,18);
// Weekly PvP season: Monday 00:00 through next Monday 00:00 in Asia/Ho_Chi_Minh (UTC+7).
const HOUR=3600000,DAY=24*HOUR,WEEK=7*DAY,VIETNAM_OFFSET=7*HOUR;
export function pvpSeason(now=Date.now()){
 const d=new Date(now+VIETNAM_OFFSET),daysBack=(d.getUTCDay()+6)%7;
 return new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()-daysBack)).toISOString().slice(0,10);
}
export function pvpSeasonEnd(season){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(String(season)))return 0;
 const value=Date.parse(season+'T00:00:00Z');return Number.isFinite(value)?value+WEEK-VIETNAM_OFFSET:0;
}
export const PVP_MIN_MATCHES=10;
export const PVP_WEEKLY_PRIZES=Object.freeze([300,200,150,60,60,60,60,60,60,60]);
export const PVP_WEEKLY_TITLES=Object.freeze(['Thiên Hạ Đệ Nhất','Kiếm Đạo Chí Tôn','Chiến Thần Tiên Môn','Thiên Kiêu PvP']);
export function parsePvpCommand(input){
 const s=String(input||'').normalize('NFC').trim();
 const match=/^#(tithi|chapnhan|tuchoi|huytithi|topvp|pvp|luatpvp|muapvp|vinhdanh)(?:\s+(.+))?$/iu.exec(s);
 if(!match)return null;
 const kind=match[1].toLowerCase();
 const target=String(match[2]||'').trim().replace(/^@/,'').trim();
 if(kind==='tithi'&&(!target||target.length>100))return {kind:'invalid'};
 if(kind!=='tithi'&&target)return {kind:'invalid'};
 return {kind,target};
}
const normalizeName=name=>String(name??'').normalize('NFC').replace(/[\u200B-\u200D\uFEFF]/g,'').trim().replace(/^@\s*/,'').replace(/\s+/g,' ').toLocaleLowerCase('vi-VN');
const foldName=name=>normalizeName(name).normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/g,'d');
export function findPvpOpponent(players,query,ownId){
 const name=normalizeName(query);if(!name)return {reason:'not_found'};
 const pool=[...players].filter(v=>v&&String(v.id)!==String(ownId));
 const keys=v=>[v.id,v.daoAccount,v.tiktokUsername].map(normalizeName).filter(Boolean);
 const names=v=>[v.name,v.fullName].map(normalizeName).filter(Boolean);
 const stages=[v=>keys(v).includes(name),v=>names(v).includes(name),v=>names(v).some(n=>foldName(n)===foldName(name))];
 for(const match of stages){const found=pool.filter(match);if(found.length)return found.length===1?{player:found[0]}:{reason:'ambiguous'};}
 return {reason:'not_found'};
}
const safeStats=v=>{
 const raw=fullPowerStats(v);
 return {...(raw.tinhLinh?{tinhLinh:raw.tinhLinh}:{}),maxHp:Math.round(limit(raw.maxHp,100,100000000)),attack:Math.round(limit(raw.attack,1,100000000)),defense:Math.round(limit(raw.defense,0,100000000)),critChance:limit(raw.critChance,0,.8),critMultiplier:limit(raw.critMultiplier,1,5),auraDodge:limit(raw.phapBao?.dodge,0,.5),auraReduction:limit(raw.phapBao?.damageReduction,0,.5),speedMultiplier:globalThis.SECT_EQUIPMENT.speedMultiplier(raw.phapBao?.attackSpeed,raw.tinhLinh?.attackSpeed,raw.diHoa?.attackSpeed)};
};
const isDemo=p=>!!(p.demo||p.bot||/^sim_|^bot_/i.test(String(p.id)));
const pairKey=(a,b)=>[String(a),String(b)].sort().join('|');
const dayKey=now=>new Date(now+7*3600000).toISOString().slice(0,10);
const weeklyKey=key=>/^\d{4}-\d{2}-\d{2}$/.test(String(key||''))&&pvpSeasonEnd(key)>0;
const validPlayers=value=>value&&typeof value==='object'&&!Array.isArray(value)?value:{};
function rankFull(players){
 return Object.entries(validPlayers(players)).filter(([id,p])=>p&&!/^sim_|^bot_|^demo_/i.test(id)&&Number(p.played)>0)
  .map(([id,p])=>({id,name:cleanName(p.name),rating:Math.floor(limit(p.rating,0,9999,1000)),wins:Math.floor(limit(p.wins,0,1000000,0)),losses:Math.floor(limit(p.losses,0,1000000,0)),draws:Math.floor(limit(p.draws,0,1000000,0)),played:Math.floor(limit(p.played,0,1000000,0))}))
  .sort((a,b)=>b.rating-a.rating||b.wins-a.wins||a.losses-b.losses||a.name.localeCompare(b.name,'vi')||a.id.localeCompare(b.id));
}
function normalizeLedger(value,now){
 const raw=validPlayers(value),season=pvpSeason(now),isWeek=weeklyKey(raw.season),
  history=Array.isArray(raw.history)?raw.history.slice(0,30):[],awards=validPlayers(raw.awards);
 // V13.22 used YYYY-MM. Preserve the former monthly ladder as historical (NO weekly prizes).
 let migrated=!isWeek&&!!raw.season;
 if(!isWeek&&/^\d{4}-\d{2}$/.test(String(raw.season))&&Object.keys(validPlayers(raw.players)).length){
  if(!history.some(h=>h.season===raw.season))history.unshift({season:raw.season,legacy:true,finalizedAt:now,rankings:rankFull(raw.players).slice(0,10)});
  migrated=true;
 }
 // A midweek migration starts with a non-reward warm-up. The first FULL 7-day
 // prize season begins next Monday, instead of awarding a shortened Friday–Sunday week.
 const weekday=new Date(now+VIETNAM_OFFSET).getUTCDay();
 return {ledger:{season:isWeek?raw.season:season,preseason:isWeek?!!raw.preseason:weekday!==1,players:isWeek?validPlayers(raw.players):{},pairs:isWeek?validPlayers(raw.pairs):{},history:history.slice(0,30),awards},migrated};
}
export class PvpDuel {
 constructor(data={},random=Math.random,now=Date.now()){
  const normalized=normalizeLedger(data,now);
  this.ledger=normalized.ledger;this.random=random;this.phase='idle';this.id=0;this.invite=null;this.fighters=[];this.deadline=0;this.battleUntil=0;this.result=null;this.lastHit=null;this.tickStep=0;this.ranked=false;this.pendingSave=normalized.migrated;this.recent=[];this.rolloverEvent=null;
  this.rollover(now);
 }
 get busy(){return ['countdown','battle','result'].includes(this.phase);}
 rollover(now=Date.now()){
  const active=pvpSeason(now),previous=this.ledger.season;
  if(previous===active)return false;
  // Never award a season in the future when the computer's clock is set backwards.
  if(previous>active)return false;
  const rankings=rankFull(this.ledger.players),qualified=this.ledger.preseason?[]:rankings.filter(p=>p.played>=PVP_MIN_MATCHES),
   winners=qualified.slice(0,10).map((p,i)=>({...p,rank:i+1,stones:PVP_WEEKLY_PRIZES[i],title:PVP_WEEKLY_TITLES[Math.min(i,3)]}));
  const endAt=pvpSeasonEnd(previous);
  if(!this.ledger.awards[previous])this.ledger.awards[previous]={season:previous,endedAt:endAt,createdAt:now,grants:Object.fromEntries(winners.map(w=>[w.id,{...w,paidAt:0,expiresAt:endAt+WEEK}]))};
  if(!this.ledger.history.some(h=>h.season===previous))this.ledger.history.unshift({season:previous,legacy:false,preseason:!!this.ledger.preseason,finalizedAt:now,rankings:rankings.slice(0,10),winners:winners.map(({id,name,rank,rating,played,stones,title})=>({id,name,rank,rating,played,stones,title}))});
  this.ledger.history=this.ledger.history.slice(0,30);
  this.ledger.season=active;this.ledger.preseason=false;this.ledger.players={};this.ledger.pairs={};
  this.rolloverEvent={previous,active,winners:winners.length,cancelled:['invite','countdown','battle'].includes(this.phase)};
  if(this.phase!=='idle')this.reset();
  this.pendingSave=true;return true;
 }
 rank(id){return this.ledger.players[String(id)]||null;}
 leaderboard(now=Date.now()){this.rollover(now);return rankFull(this.ledger.players).slice(0,10);}
 pendingAwards(){
  const out=[];
  for(const season of Object.keys(this.ledger.awards).sort())for(const grant of Object.values(this.ledger.awards[season].grants||{}))if(!grant.paidAt)out.push({...grant,season});
  return out;
 }
 markRewardPaid(season,id,now=Date.now()){
  const grant=this.ledger.awards[season]?.grants?.[String(id)];if(!grant||grant.paidAt)return false;
  grant.paidAt=now;this.pendingSave=true;return true;
 }
 latestHonor(){return this.ledger.history.find(h=>!h.legacy)||null;}
 data(){return JSON.parse(JSON.stringify(this.ledger));}
 invitePlayer(from,to,now=Date.now()){
  this.rollover(now);
  if(this.phase!=='idle')return {ok:false,reason:'busy'};
  if(!from?.id||!to?.id||from.id===to.id)return {ok:false,reason:'invalid'};
  this.invite={from:{id:String(from.id),name:cleanName(from.name)},to:{id:String(to.id),name:cleanName(to.name)},expiresAt:now+30000,fromPlayer:from,toPlayer:to};
  this.phase='invite';this.id++;this.deadline=this.invite.expiresAt;this.result=null;this.lastHit=null;
  return {ok:true,message:`${this.invite.from.name} thách đấu ${this.invite.to.name}! ${this.invite.to.name} gõ #chapnhan trong 30 giây.`};
 }
 reject(id,now=Date.now()){
  if(this.phase!=='invite'||now>=this.deadline||![this.invite?.from.id,this.invite?.to.id].includes(String(id)))return {ok:false,reason:'missing'};
  const name=this.invite.to.name;this.reset();return {ok:true,message:`Lời mời Tỉ Thí với ${name} đã hủy.`};
 }
 accept(id,resolve,now=Date.now()){
  if(this.phase!=='invite'||now>=this.deadline||this.invite?.to.id!==String(id))return {ok:false,reason:'missing'};
  const a=resolve(this.invite.from.id),b=resolve(this.invite.to.id);
  if(!a||!b)return {ok:false,reason:'left'};
  const pair=this.ledger.pairs[pairKey(a.id,b.id)]||{};
  this.ranked=!isDemo(a)&&!isDemo(b)&&!(pair.day===dayKey(now)&&Number(pair.count)>=3)&&!(Number(pair.lastAt)>now-300000);
  this.fighters=[a,b].map((v,i)=>({id:String(v.id),name:cleanName(v.name),tinhLinh:v.tinhLinh,auraLevel:v.auraLevel||0,auraEnabled:v.auraEnabled!==false,skin:v.skin||'kiemtu',tuvi:Number(v.tuvi)||0,forgeLevel:v.forgeLevel||0,equipment:v.equipment||{},diHoaStar:v.diHoaStar||1,phapBaoTier:v.phapBaoTier||1,linhSungId:v.linhSungId||1,linhSungStar:v.linhSungStar||1,stats:safeStats(v),hp:0,damage:0,attacks:0,nextAttack:now+3000+350+i*270}));
  this.fighters.forEach(f=>{f.hp=f.stats.maxHp;});this.phase='countdown';this.deadline=now+3000;this.battleUntil=this.deadline+70000;this.tickStep=0;this.invite=null;
  return {ok:true,message:`Tỉ Thí bắt đầu: ${a.name} VS ${b.name}${this.ranked?' · đấu xếp hạng':' · trận giao hữu (không cộng điểm)'}.`};
 }
 strike(attacker,defender,now){
  attacker.attacks++;
  const skill=attacker.attacks%5===0;
  const dodgeChance=limit((defender.skin==='yeutu'?.12:.07)+(defender.stats.auraDodge||0),0,.5);
  const dodge=this.random()<dodgeChance;
  const crit=!dodge&&this.random()<limit(attacker.stats.critChance,0,.8);
  const raw=Math.round((1-limit(defender.stats.auraReduction,0,.5))*attacker.stats.attack*(skill?1.45:1)*(crit?limit(attacker.stats.critMultiplier,1,5):1));
  const equipment=globalThis.SECT_EQUIPMENT;
  const value=equipment?.receivedDamage?equipment.receivedDamage(raw,defender.stats.defense):Math.max(1,Math.round(raw*Math.max(.2,100/(100+defender.stats.defense))));
  const damage=dodge?0:Math.min(defender.hp,Math.max(1,Math.round(limit(value,1,1e9,1))));
  defender.hp-=damage;attacker.damage+=damage;
  this.lastHit={attacker:attacker.id,defender:defender.id,damage,crit,dodge,skill,at:now,seq:++this.tickStep};
 }
 finish(now,reason='hp'){
  if(this.phase!=='battle')return false;
  const [a,b]=this.fighters;
  let winner=null;
  if(a.hp===0&&b.hp>0)winner=b.id;else if(b.hp===0&&a.hp>0)winner=a.id;
  else if(a.hp===0&&b.hp===0)winner=null;
  else {const diff=a.hp/a.stats.maxHp-b.hp/b.stats.maxHp;winner=Math.abs(diff)>0.000001?(diff>0?a.id:b.id):a.damage===b.damage?null:a.damage>b.damage?a.id:b.id;}
  this.result={winner,reason,at:now,ranked:this.ranked,changes:[]};
  if(this.ranked){this.settle(now);this.pendingSave=true;}
  this.recent.unshift({id:this.id,winner,players:this.fighters.map(f=>({id:f.id,name:f.name})),at:now,ranked:this.ranked});this.recent=this.recent.slice(0,5);
  this.phase='result';this.deadline=now+8000;return true;
 }
 settle(now){
  const [a,b]=this.fighters,entry=f=>{
   const id=f.id;const old=this.ledger.players[id]||{};
   return this.ledger.players[id]={name:f.name,rating:Math.floor(limit(old.rating,100,9999,1000)),wins:Math.floor(limit(old.wins,0,1000000,0)),losses:Math.floor(limit(old.losses,0,1000000,0)),draws:Math.floor(limit(old.draws,0,1000000,0)),played:Math.floor(limit(old.played,0,1000000,0)),lastAt:now};
  };
  const pa=entry(a),pb=entry(b),ra=pa.rating,rb=pb.rating,expA=1/(1+10**((rb-ra)/400)),scoreA=this.result.winner===a.id?1:this.result.winner===b.id?0:.5;
  // Keep an ELO-like leaderboard bounded, without purchasable advantages.
  const deltaA=Math.round(24*(scoreA-expA)),deltaB=-deltaA;
  pa.rating=Math.max(100,Math.min(9999,ra+deltaA));pb.rating=Math.max(100,Math.min(9999,rb+deltaB));
  for(const [p,f] of [[pa,a],[pb,b]]){p.played++;if(!this.result.winner)p.draws++;else if(this.result.winner===f.id)p.wins++;else p.losses++;this.result.changes.push({id:f.id,name:f.name,delta:p===pa?deltaA:deltaB,rating:p.rating});}
  const key=pairKey(a.id,b.id),prev=this.ledger.pairs[key]||{},day=dayKey(now);
  this.ledger.pairs[key]={day,count:(prev.day===day?Math.floor(limit(prev.count,0,3,0)):0)+1,lastAt:now};
 }
 tick(now=Date.now()){
  const before=this.phase,changedSeason=this.rollover(now);
  if(this.phase==='invite'&&now>=this.deadline)this.reset();
  if(this.phase==='countdown'&&now>=this.deadline){this.phase='battle';this.deadline=this.battleUntil;}
  if(this.phase==='battle'){
   const [a,b]=this.fighters;
   if(now>=this.battleUntil)this.finish(now,'timeout');
   else{
    for(const [attacker,defender] of [[a,b],[b,a]]){
     if(this.phase!=='battle'||attacker.hp<=0||defender.hp<=0)break;
     if(now>=attacker.nextAttack){this.strike(attacker,defender,now);attacker.nextAttack=now+Math.round((1050+(attacker.skin==='kiemtu'?-130:attacker.skin==='matu'?130:0))/limit(attacker.stats.speedMultiplier,1,2));}
    }
    if(this.phase==='battle'&&(a.hp<=0||b.hp<=0))this.finish(now,'hp');
   }
  }
  if(this.phase==='result'&&now>=this.deadline)this.reset();
  return {changed:changedSeason||before!==this.phase,finished:!changedSeason&&before==='battle'&&this.phase==='result',save:this.pendingSave,seasonChanged:changedSeason};
 }
 reset(){this.phase='idle';this.invite=null;this.fighters=[];this.deadline=0;this.battleUntil=0;this.lastHit=null;this.ranked=false;this.result=null;}
 snapshot(now=Date.now()){
  return {id:this.id,phase:this.phase,deadline:this.deadline,seasonEndsAt:pvpSeasonEnd(this.ledger.season),preseason:!!this.ledger.preseason,previousSeason:this.latestHonor()?{season:this.latestHonor().season,winners:(this.latestHonor().winners||[]).map(({name,rank,stones,title})=>({name,rank,stones,title}))}:null,pendingRewardCount:this.pendingAwards().length,invite:this.invite?{from:this.invite.from,to:this.invite.to,expiresAt:this.invite.expiresAt}:null,fighters:this.fighters.map(f=>({...f,stats:{...f.stats},equipment:{...f.equipment}})),result:this.result?{...this.result,changes:this.result.changes.map(c=>({...c}))}:null,lastHit:this.lastHit?{...this.lastHit}:null,season:this.ledger.season,leaderboard:this.leaderboard(now),recent:this.recent};
 }
}
