export const NAMES=['Vạn Giới Chí Tôn','Hỗn Độn Thần Đế','Cửu Thiên Tiên Tôn','Thiên Mệnh Đạo Quân','Thanh Vân Tiên Quân'];
export const COLORS=['#ffd365','#ff8980','#d6a0ff','#91d9ff','#8ce9b2'];
export const DEFAULTS=[1000,800,600,400,200].map(attack=>({attack,hp:attack*10}));
export function sanitizeStats(rows){return DEFAULTS.map((d,i)=>Object.fromEntries(['attack','hp'].map(k=>[k,Number.isFinite(Number(rows?.[i]?.[k]))&&rows?.[i]?.[k]!=null?Math.max(0,Math.min(1000000,Math.floor(Number(rows[i][k])))):d[k]])));}
// Gift totals are display-only, independent of free achievement titles.
const giftRow=({id,name,score,at,rank})=>({id,name,score,at,...(rank==null?{}:{rank})});
export class SessionTitles{
 constructor(saved={}){this.room=String(saved.room||'');this.gifts=new Map((saved.gifts||[]).map(([id,p])=>[id,giftRow(p)]));this.free=new Map(saved.free||[]);this.receipts=new Set(saved.receipts||[]);this.stats=sanitizeStats(saved.stats);this.history=Array.isArray(saved.history)?saved.history.slice(-30).map(h=>({...h,gifts:(h.gifts||[]).map(giftRow)})):[];}
 data(){return {room:this.room,gifts:[...this.gifts],free:[...this.free],receipts:[...this.receipts],stats:this.stats,history:this.history};}
 start(room){room=String(room||'');if(!room||room===this.room)return false;this.end();this.room=room;return true;}
 end(){if(this.room){this.history.push({room:this.room,endedAt:Date.now(),gifts:this.giftRanking(),free:this.ranking(this.free)});this.history=this.history.slice(-30);}this.room='';this.gifts.clear();this.free.clear();this.receipts.clear();}
 gift(id,name,coins,key){if(!this.room||!id||!Number.isFinite(coins)||coins<=0||key&&this.receipts.has(key))return false;if(key)this.receipts.add(key);const old=this.gifts.get(id);this.gifts.set(id,{id,name,score:Math.min(Number.MAX_SAFE_INTEGER,(old?.score||0)+Math.floor(coins)),at:old?.at||Date.now()});return true;}
 checkin(id,name,now=Date.now()){if(!this.room||!id)return false;const old=this.free.get(id);if(old&&now-old.last<300000)return false;this.free.set(id,{id,name,score:(old?.score||0)+1,at:old?.at??now,last:now});return true;}
 ranking(map){return [...map.values()].sort((a,b)=>b.score-a.score||a.at-b.at||String(a.id).localeCompare(String(b.id))).slice(0,5).map((p,i)=>({...p,rank:i+1,title:NAMES[i],color:COLORS[i]}));}
 giftRanking(){return this.ranking(this.gifts).map(giftRow);}
 view(){return {room:this.room,gifts:this.giftRanking(),free:this.ranking(this.free).map((p,i)=>({...p,...this.stats[i]})),stats:this.stats};}
}
