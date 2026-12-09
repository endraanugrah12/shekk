import {dailyKey} from './personal-progress.mjs';
export const ENCOUNTERS=Object.freeze([
 {id:'spring',name:'Linh Tuyền Hội Tụ',icon:'✧',color:'#80e9ff',story:'Linh khí hội tụ, đạo tâm sáng tỏ.',tuvi:300,stones:0,weight:45},
 {id:'stones',name:'Túi Linh Thạch',icon:'◇',color:'#a5ffc3',story:'Một túi linh thạch ẩn dưới vết tích cổ xưa.',tuvi:0,stones:30,weight:40},
 {id:'manual',name:'Bí Kíp Thất Truyền',icon:'✦',color:'#e1b5ff',story:'Tàn quyển tiên nhân hé lộ một tia thiên cơ.',tuvi:500,stones:60,weight:15}
].map(Object.freeze));
export function encounterConfig(input={}){return {enabled:input.enabled!==false,everyMin:Math.max(3,Math.min(30,Math.round(Number(input.everyMin)||5))) };}
export const ENCOUNTER_GRADES=Object.freeze([
 {id:'lam',name:'Thường',quality:'Lam',color:'#80e9ff',multiplier:1,weight:70},
 {id:'tim',name:'Hiếm',quality:'Tím',color:'#d7a0ff',multiplier:2,weight:25},
 {id:'vang',name:'Truyền Thuyết',quality:'Vàng',color:'#ffe071',multiplier:4,weight:5}
].map(Object.freeze));
const integer=(n,max)=>Number.isFinite(Number(n))?Math.max(0,Math.min(max,Math.floor(Number(n)))):0;
export function encounterRecord(value={},now=Date.now()){
 value=value&&typeof value==='object'?value:{};
 const day=dailyKey(now),old=/^\d{4}-\d{2}-\d{2}$/.test(value.day)?value.day:day,fortune=integer(value.fortune,100);
 return {day:old>day?old:day,count:old<day?0:integer(value.count,3),lastAt:integer(value.lastAt,Number.MAX_SAFE_INTEGER),fortune,fortuneMs:fortune===100?0:integer(value.fortuneMs,59999),pityAt:fortune===100?integer(value.pityAt,Number.MAX_SAFE_INTEGER)||now:0};
}
export function encounterView(v,now=Date.now()){const r=encounterRecord(v.encounters,now);return {fortune:r.fortune,count:r.count,cap:3,cooldownUntil:r.lastAt?r.lastAt+900000:0};}
function weightedPick(items,random){let n=random()*items.reduce((s,x)=>s+x.weight,0);for(const item of items){n-=item.weight;if(n<0)return item;}return items.at(-1);}
export class FortuitousEncounter{
 constructor(config={},random=Math.random){this.config=encounterConfig(config);this.random=random;this.nextAt=0;this.presence=new Map();this.sequence=0;this.progressChanged=false;}
 configure(input={}){this.config=encounterConfig({...this.config,...input});this.nextAt=0;this.presence.clear();return this.config;}
 snapshot(){return {config:{...this.config},nextAt:this.nextAt};}
 pick(){return weightedPick(ENCOUNTERS,this.random);}
 grade(){return weightedPick(ENCOUNTER_GRADES,this.random);}
 preview(name='Đạo hữu thử nghiệm',options={}){
  const item=ENCOUNTERS.find(x=>x.id===options.kind)||this.pick(),grade=ENCOUNTER_GRADES.find(x=>x.id===options.grade)||this.grade();
  return {...item,kind:item.id,title:item.name,grade:{...grade},color:grade.color,key:'preview-'+Date.now()+'-'+(++this.sequence),name:String(name).slice(0,40),preview:true,tuvi:0,stones:0,exampleTuvi:item.tuvi*grade.multiplier,exampleStones:item.stones*grade.multiplier};
 }
 tick(candidates,now=Date.now()){
  this.progressChanged=false;
  if(!this.config.enabled){this.presence.clear();this.nextAt=0;return null;}
  const ids=new Set(),ready=[];
  for(const {v,mode,damage=0,round=0} of candidates){
   if(!v?.id||v.demo||String(v.id).startsWith('sim_')||!['main','abyss'].includes(mode)||ids.has(v.id))continue;
   ids.add(v.id);let seen=this.presence.get(v.id);
   if(!seen||now<seen.last||now-seen.last>20000)seen={since:now,last:now,damage,round,hitAt:0};
   const elapsed=Math.max(0,now-seen.last);
   if(mode==='abyss'&&round!==seen.round)seen.hitAt=0;
   if(mode==='abyss'&&round===seen.round&&damage>seen.damage)seen.hitAt=now;
   const active=mode==='main'||seen.hitAt>0&&now-seen.hitAt<=30000,record=encounterRecord(v.encounters,now),oldFortune=record.fortune;
   if(active&&record.count<3&&record.fortune<100){
    const ms=record.fortuneMs+elapsed;record.fortune=Math.min(100,record.fortune+Math.floor(ms/60000));record.fortuneMs=record.fortune===100?0:ms%60000;
    if(record.fortune===100&&!record.pityAt)record.pityAt=now;
   }
   if(oldFortune!==record.fortune||v.encounters?.day!==record.day||v.encounters?.count!==record.count)this.progressChanged=true;
   v.encounters=record;seen.last=now;seen.damage=damage;seen.round=round;this.presence.set(v.id,seen);
   if(now-seen.since>=120000&&record.count<3&&(!record.lastAt||now-record.lastAt>=900000)&&active)ready.push({v,mode,weight:1+record.fortune/5});
  }
  for(const id of this.presence.keys())if(!ids.has(id))this.presence.delete(id);
  if(!this.nextAt){this.nextAt=now+this.config.everyMin*60000;return null;}
  if(now<this.nextAt)return null;
  this.nextAt=now+this.config.everyMin*60000;
  if(!ready.length)return null;
  const due=ready.filter(x=>x.v.encounters.fortune===100).sort((a,b)=>a.v.encounters.pityAt-b.v.encounters.pityAt||String(a.v.id).localeCompare(String(b.v.id)));
  const selected=due[0]||weightedPick(ready,this.random),{v,mode}=selected,item=this.pick(),grade=this.grade(),record=encounterRecord(v.encounters,now),fortuneSpent=record.fortune;
  v.encounters={...record,count:record.count+1,lastAt:now,fortune:0,fortuneMs:0,pityAt:0};
  return {v,event:{...item,kind:item.id,title:item.name,grade:{...grade},color:grade.color,tuvi:item.tuvi*grade.multiplier,stones:item.stones*grade.multiplier,fortuneSpent,scene:mode,id:v.id,name:v.name,key:v.id+':'+now+':'+(++this.sequence),preview:false}};
 }
}
