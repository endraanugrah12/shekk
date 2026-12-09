// Once-per-Vietnam-calendar-day daily wheel claims, keyed by stable TikTok account ID.
import {randomInt} from 'node:crypto';
export function vietnamDay(now=Date.now()) {return new Date(now+7*3600000).toISOString().slice(0,10);}
export function stableTikTokId(user) {
 const raw=user?.userId??user?.id??user?.secUid??user?.sec_uid;
 if(raw===undefined||raw===null)return '';
 const id=String(raw).trim();return id&&id!=='0'&&id!=='undefined'&&id!=='null'&&id.length<=256?id:'';
}
export function dailyEligibility(ledger,accountId,now=Date.now()) {
 const id=String(accountId||'').trim(),day=vietnamDay(now);
 if(!id||id.length>256||id.startsWith('sim_'))return {ok:false,reason:'identity',day};
 if(ledger[id]===day)return {ok:false,reason:'claimed',day};
 return {ok:true,day};
}
export function dailySpinGiftKey(accountId,day){return 'daily:'+String(accountId)+':'+day;}
