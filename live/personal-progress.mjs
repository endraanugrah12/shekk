import {randomInt} from 'node:crypto';
import {normalizeInventory} from './equipment-spin.mjs';
export const BANDS=Object.freeze(['Luyện Khí – Nguyên Anh','Hóa Thần – Đại Thừa','Độ Kiếp – Thiên Tiên','Chân Tiên – Thái Ất Kim Tiên','Đại La Kim Tiên – Tiên Đế']);
export function dailyQuests(band=0){return [{id:'meditate',name:'Chuyên tâm tu luyện',description:`Có mặt trên sân đủ ${10+band*3} phút`,target:600+band*180,reward:20+band*5,unit:'giây'},{id:'hearts',name:'Tiếp dẫn linh khí',description:`Thả ${50+band*25} tim ở bất kỳ sân nào`,target:50+band*25,reward:10+band*5,unit:'tim'},{id:'monsters',name:'Trừ ma vệ đạo',description:`Gây sát thương ${5+band*3} lần lên quái hoặc boss Ma Uyên`,target:5+band*3,reward:20+band*5,unit:'đòn'}];}
export function weeklyQuests(band=0){return [{id:'meditate',name:'Đạo tâm bền vững',description:'Tích lũy thời gian trên sân trong tuần',target:7200+band*1800,reward:120+band*30,unit:'giây'},{id:'monsters',name:'Chiến ý bất diệt',description:'Gây sát thương quái hoặc boss Ma Uyên trong tuần',target:150+band*50,reward:100+band*25,unit:'đòn'},{id:'dailies',name:'Chuyên cần tiên môn',description:'Hoàn thành 12 nhiệm vụ ngày trong tuần',target:12,reward:100+band*25,unit:'nhiệm vụ'}];}
export const QUESTS=Object.freeze(dailyQuests().map(Object.freeze));
export const SALVAGE_VALUES=Object.freeze({'Trắng':1,'Lam':3,'Tím':8,'Vàng':20,'Đỏ':50});
export const CHESTS=Object.freeze({lam:{quality:'Lam',cost:60},tim:{quality:'Tím',cost:180},vang:{quality:'Vàng',cost:540},do:{quality:'Đỏ',cost:1620}});
const integer=(n,max=1e9)=>Number.isFinite(Number(n))?Math.max(0,Math.min(max,Math.floor(Number(n)))):0;
export const dailyKey=(now=Date.now())=>new Date(now+7*3600000).toISOString().slice(0,10);
export function weekKey(now=Date.now()){const local=new Date(now+7*3600000);local.setUTCDate(local.getUTCDate()-(local.getUTCDay()+6)%7);return local.toISOString().slice(0,10);}
const validKey=k=>typeof k==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(k);
const bandAt=tuvi=>Math.floor(Math.min(19,Math.floor(Math.sqrt(integer(tuvi,Number.MAX_SAFE_INTEGER)/10000)))/4);
function period(value,key,band,definitions){
 const old=validKey(value?.key)?value.key:key,reset=key>old,b=reset||!validKey(value?.key)?band:integer(value?.band,4),quests=definitions(b);
 return {key:reset?key:old,band:b,progress:Object.fromEntries(quests.map(q=>[q.id,reset?0:integer(value?.progress?.[q.id],q.target)])),claimed:reset?[]:quests.filter(q=>Array.isArray(value?.claimed)&&value.claimed.includes(q.id)).map(q=>q.id)};
}
export function normalize(value={},now=Date.now(),tuvi=0){
 const band=bandAt(tuvi),legacy=validKey(value?.day)&&value?.version!==2;
 let progress=value?.progress;
 if(legacy){const old=dailyQuests(0),next=dailyQuests(band);progress=Object.fromEntries(old.map((q,i)=>[q.id,Math.ceil(integer(value?.progress?.[q.id],q.target)/q.target*next[i].target)]));}
 const daily=period({key:value?.day,band:legacy?band:value?.band,progress,claimed:value?.claimed},dailyKey(now),band,dailyQuests),weekly=period(value?.weekly,weekKey(now),band,weeklyQuests);
 return {version:2,day:daily.key,band:daily.band,dust:integer(value?.dust),progress:daily.progress,claimed:daily.claimed,weekly};
}

export function state(player,now=Date.now()){return player.personal=normalize(player.personal,now,player.tuvi);}
const pendingNotices=new WeakMap();
function claim(player,p,scope,q,periodState){
 if(periodState.progress[q.id]<q.target||periodState.claimed.includes(q.id))return 0;
 periodState.claimed.push(q.id);const reward=Math.min(globalThis.SECT_LINH_TRANG?.bonusStones(player,q.reward)??q.reward,1e9-p.dust);p.dust+=reward;
 const notices=pendingNotices.get(player)||[];notices.push({key:`${scope}:${scope==='daily'?p.day:p.weekly.key}:${q.id}`,name:q.name,scope,reward});pendingNotices.set(player,notices);return reward;
}
export function takeNotices(player){const notices=pendingNotices.get(player)||[];pendingNotices.delete(player);return notices;}
export function advance(player,id,amount,now=Date.now()){
 if(player.demo)return 0;const q=dailyQuests(0).find(q=>q.id===id);if(!q)return 0;const p=state(player,now),daily=dailyQuests(p.band).find(q=>q.id===id),n=integer(amount);let reward=0;
 p.progress[id]=Math.min(daily.target,p.progress[id]+n);const wasClaimed=p.claimed.includes(id);reward+=claim(player,p,'daily',daily,p);
 if(!wasClaimed&&p.claimed.includes(id))p.weekly.progress.dailies=Math.min(12,p.weekly.progress.dailies+1);
 for(const w of weeklyQuests(p.weekly.band)){if(w.id===id)p.weekly.progress[id]=Math.min(w.target,p.weekly.progress[id]+n);reward+=claim(player,p,'weekly',w,p.weekly);}
 return reward;
}
export function view(player,now=Date.now()){
 const p=state(player,now);return {id:player.id,name:player.name,day:p.day,band:p.band,bandLabel:BANDS[p.band],dust:p.dust,quests:dailyQuests(p.band).map(q=>({...q,progress:p.progress[q.id],claimed:p.claimed.includes(q.id)})),weekly:{key:p.weekly.key,band:p.weekly.band,bandLabel:BANDS[p.weekly.band],quests:weeklyQuests(p.weekly.band).map(q=>({...q,progress:p.weekly.progress[q.id],claimed:p.weekly.claimed.includes(q.id)}))},chests:CHESTS};
}
export function salvagePlan(player){
 const inventory=normalizeInventory(player.equipmentInventory,player.equipment),items=[];let dust=0;
 for(const [id,n]of Object.entries(inventory)){if(n<=1)continue;const item=globalThis.SECT_EQUIPMENT.byId[id],count=n-1,reward=count*SALVAGE_VALUES[item.quality];items.push({id,name:item.name,quality:item.quality,count,dust:reward});dust+=reward;}
 return {fingerprint:JSON.stringify(Object.entries(inventory).sort(([a],[b])=>a.localeCompare(b))),items,dust,count:items.reduce((n,i)=>n+i.count,0)};
}
export function salvage(player,preview,now=Date.now()){
 if(player.demo)return {ok:false,message:'Nhân vật bot không phân giải đồ.'};const current=salvagePlan(player);
 if(!preview||now-preview.createdAt>30000||now<preview.createdAt)return {ok:false,message:'Lượt xem trước đã hết hạn. Gõ #phangiai để xem lại.'};
 if(current.fingerprint!==preview.fingerprint)return {ok:false,message:'Kho đồ đã thay đổi. Gõ #phangiai để xem trước lại.'};
 if(!current.count)return {ok:false,message:'Chưa có đồ trùng để phân giải.'};const p=state(player,now);if(p.dust+current.dust>1e9)return {ok:false,message:'Linh Thạch đã đạt giới hạn, hãy đổi rương trước.'};
 const inventory=normalizeInventory(player.equipmentInventory,player.equipment);for(const item of current.items)inventory[item.id]=1;
 player.equipmentInventory=inventory;p.dust+=current.dust;return {ok:true,message:`Đã phân giải ${current.count} bản dư, nhận ${current.dust.toLocaleString('vi-VN')} Linh Thạch.`,...current};
}
export function exchange(player,key,{now=Date.now(),random=randomInt}={}){
 const chest=Object.hasOwn(CHESTS,key)?CHESTS[key]:null;if(!chest)return {ok:false,message:'Gõ #doido lam / #doidoi hiem / #doido vang / #doido do để chọn rương.'};if(player.demo)return {ok:false,message:'Nhân vật bot không đổi rương.'};const p=state(player,now);if(p.dust<chest.cost)return {ok:false,message:`Cần ${chest.cost} Linh Thạch để đổi rương ${chest.quality}.`};
 const pool=globalThis.SECT_EQUIPMENT.items.filter(i=>i.quality===chest.quality),item=pool[random(pool.length)],equipment=globalThis.SECT_EQUIPMENT.normalize(player.equipment),inventory=normalizeInventory(player.equipmentInventory,equipment);
 if((inventory[item.id]||0)>=1e6)return {ok:false,message:'Món đồ này đã đầy kho.'};
 const qualities=['Trắng','Lam','Tím','Vàng','Đỏ'],old=globalThis.SECT_EQUIPMENT.byId[equipment[item.slot]],equipped=!old||qualities.indexOf(item.quality)>qualities.indexOf(old.quality);
 inventory[item.id]=(inventory[item.id]||0)+1;if(equipped)equipment[item.slot]=item.id;p.dust-=chest.cost;player.equipment=equipment;player.equipmentInventory=inventory;
 return {ok:true,itemId:item.id,equipped,message:`Đổi rương ${chest.quality}: nhận ${item.name}${equipped?' · đã trang bị':' · đã lưu kho'}.`};
}
export class CombatQuestTracker{
 constructor(){this.round=-1;this.serials=new Map();}
 update(fighters,viewers,round,now=Date.now()){
  if(this.round!==round){this.round=round;this.serials.clear();}let reward=0;
  for(const p of fighters){const serial=integer(p.attackSerial),previous=this.serials.get(p.id)||0;this.serials.set(p.id,serial);const v=viewers.get(p.id);if(v&&!v.demo&&serial>previous&&p.damage>0)reward+=advance(v,'monsters',serial-previous,now);}
  return reward;
 }
}
export const PERSONAL=Object.freeze({normalize,state,advance,view,takeNotices,salvagePlan,salvage,exchange});
