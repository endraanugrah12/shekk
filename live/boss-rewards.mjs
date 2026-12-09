import '../assets/sect-linh-trang.js';
import {PERSONAL} from './personal-progress.mjs';
const amount=(n,max)=>Number.isFinite(Number(n))?Math.max(0,Math.min(max,Math.floor(Number(n)))):0;
export function grantBossAwards(awards,viewers,profiles,seen=new Set()){
 const granted=[];for(const a of awards){
  if(!a.receipt||seen.has(a.receipt)||a.demo||String(a.id).startsWith('sim_'))continue;
  const v=viewers.get(a.id)||profiles[a.id]||{id:a.id,name:a.name,tuvi:0,joinedAt:Date.now()};
  if(v.demo)continue;const wallet=PERSONAL.state(v),before=amount(v.tuvi,Number.MAX_SAFE_INTEGER-100000000),tv=globalThis.SECT_LINH_TRANG.grant(v,amount(a.amount,20000000)),stones=Math.min(globalThis.SECT_LINH_TRANG.bonusStones(v,amount(a.stones,1000000)),1e9-wallet.dust);
  wallet.dust+=stones;if(!viewers.has(a.id))profiles[a.id]=v;seen.add(a.receipt);granted.push({...a,amount:tv,stones});
 }return granted;
}

// Separate, once-per-event reward; never changes per-floor title or Tu Vi.
export const BOSS_EVENT_TOP_STONES=Object.freeze([500,400,100,100,100]);
export function normalizeBossTopStones(value, fallback=BOSS_EVENT_TOP_STONES){return Array.from({length:5},(_,i)=>{const n=value?.[i];return n!==null&&n!==undefined&&n!==""&&Number.isFinite(Number(n))?amount(n,1000000):fallback[i];});}
export function settleBossEventTop(engine,viewers,profiles,save){
 if(engine.state.phase!=='result'||engine.finalTopRewards!==null)return null;
 const awards=engine.finalRanking().map((r,i)=>({...r,rank:i+1,amount:0,stones:normalizeBossTopStones(engine.state.eventTopStones)[i],receipt:engine.runId+':final-top:'+r.id}));
 const prior=awards.map(a=>{const v=viewers.get(a.id);return {id:a.id,v,personal:v?structuredClone(v.personal):undefined,tuvi:v?.tuvi,carry:v?.linhTrangTuviCarry,has:Object.hasOwn(profiles,a.id),profile:structuredClone(profiles[a.id])};});
 const seen=new Set(engine.rewardReceipts),granted=grantBossAwards(awards,viewers,profiles,seen);
 if(granted.some(a=>a.stones>0)&&save()===false){
  for(const b of prior){if(b.v){b.v.personal=b.personal;b.v.tuvi=b.tuvi;b.v.linhTrangTuviCarry=b.carry;}if(b.has)profiles[b.id]=b.profile;else delete profiles[b.id];}
  return false;
 }
 engine.rewardReceipts=seen;engine.finalTopRewards=granted.map(a=>({id:a.id,rank:a.rank,stones:a.stones}));return engine.finalTopRewards;
}
