// V13.22.1 · Reward calculations are server-side, immutable/defensive and persisted
// in the same cultivation profile as its grant marker (idempotency across restarts).
export function weeklyTitle(record,now=Date.now()){
 if(!record||typeof record!=='object'||!Number.isFinite(record.expiresAt)||record.expiresAt<=now)return null;
 return {season:String(record.season||''),rank:record.rank,title:String(record.title||'').slice(0,40),expiresAt:record.expiresAt};
}
export function applyWeeklyAward(profile,wallet,award,now=Date.now()){
 if(!profile||typeof profile!=='object'||!wallet||typeof wallet!=='object'||!award||typeof award.season!=='string')return {ok:false,reason:'invalid'};
 const key=award.season,existing=profile.pvpWeeklyClaims;
 if(existing&&Object.hasOwn(existing,key))return {ok:true,already:true,granted:0};
 if(!/^\d{4}-\d{2}-\d{2}$/.test(key)||!Number.isFinite(Number(award.stones))||Number(award.stones)<0||!Number.isInteger(award.rank)||award.rank<1||award.rank>10)return {ok:false,reason:'invalid'};
 const stones=Math.floor(award.stones),current=Math.max(0,Math.min(1e9,Math.floor(Number(wallet.dust)||0)));
 const granted=Math.max(0,Math.min(stones,1e9-current));wallet.dust=current+granted;
 profile.pvpWeeklyClaims={...(existing&&typeof existing==='object'&&!Array.isArray(existing)?existing:{}),[key]:{rank:award.rank,stones:granted,claimedAt:now}};
 const previous=profile.pvpWeeklyTitle;
 if(Number(award.expiresAt)>now&&(!previous||Number(previous.expiresAt)<Number(award.expiresAt)))
  profile.pvpWeeklyTitle={season:key,rank:award.rank,title:String(award.title||'').slice(0,40),expiresAt:award.expiresAt};
 return {ok:true,already:false,granted};
}
