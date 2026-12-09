// Server-authoritative 5 minute pair event; no persistent player data in package.
export function songTuConfig(c={}){
 const clamp=(v,d,min,max)=>Number.isFinite(Number(v))&&v!==null&&v!==''?Math.max(min,Math.min(max,Math.round(Number(v)))):d;
 return {enabled:c.enabled===true,auto:c.auto===true,camera:c.camera===true,intervalMin:clamp(c.intervalMin,30,5,240),durationMin:clamp(c.durationMin,5,1,20),reward:clamp(c.reward,200,0,1000000),finishPoints:clamp(c.finishPoints,500,0,1000000),finishStones:clamp(c.finishStones,200,0,1000000),chestLimit:clamp(c.chestLimit,3,0,20)};
}
export class SongTu {
 constructor(now=Date.now(),config={}){this.phase='idle';this.config=songTuConfig(config);this.nextAt=this.enabled&&this.config.auto?now+this.config.intervalMin*60000:0;this.endsAt=0;this.seats=new Map();this.resultUntil=0;this.pending=false;this.reward=this.config.reward;}
 get enabled(){return this.config.enabled;}
 configure(config,now=Date.now()){const old=this.config;this.config=songTuConfig({...old,...config});if(!this.enabled){if(this.phase!=='demo'||config.enabled===false)this.stop(now);return;}if(this.phase==='idle'&&(old.enabled!==this.enabled||old.auto!==this.config.auto||old.intervalMin!==this.config.intervalMin))this.schedule(now);}
 schedule(now){this.nextAt=this.enabled&&this.config.auto?now+this.config.intervalMin*60000:0;}
 stop(now=Date.now()){this.phase='idle';this.pending=false;this.endsAt=0;this.resultUntil=0;this.seats.clear();this.demoPairs=[];this.schedule(now);}
 requestStart(free,now=Date.now()){if(!this.enabled||this.phase!=='idle')return false;if(!free){this.pending=true;return false;}return this.start(now);}
 canAuto(now){return this.enabled&&this.config.auto&&this.phase==='idle'&&this.nextAt>0&&now>=this.nextAt;}
 start(now=Date.now()){if(!this.enabled||this.phase!=='idle')return false;this.pending=false;this.reward=this.config.reward;this.runConfig={...this.config};this.phase='active';this.endsAt=now+this.config.durationMin*60000;this.seats.clear();return true;}
 startDemo(count,level,actors=[],now=Date.now()){
  if(this.phase!=='idle'||this.pending)return false;
  count=[1,5,10,25].includes(Number(count))?Number(count):1;
  level=Math.max(0,Math.min(10,Math.floor(Number(level)||0)));
  const skins=['kiemtu','tientu','matu','yeutu'],available=actors.filter(v=>v?.demo===true);
  this.demoPairs=Array.from({length:count},(_,i)=>{const lv=level||i%10+1;const members=Array.from({length:2},(_,j)=>{const n=i*2+j,v=available[n];return {id:'songtu_demo_'+n,name:String(v?.name||'Diễn Luyện '+(n+1)).slice(0,18),skin:skins.includes(v?.skin)?v.skin:skins[n%4],demo:true,tuvi:0,daoLu:{level:lv}};});return {ids:members.map(v=>v.id),members,level:lv,ready:2,ticks:0,completed:false};});
  this.phase='demo';this.endsAt=0;this.demoStartedAt=now;return true;
 }
 // One lotus per solo or consenting couple; no relationship required to enter.
 reconcile(index,online,now){
  const old=this.seats, people=new Map();
  for(const s of old.values())for(const id of s.ids)if(online(id))people.set(id,s);
  const next=new Map(),used=new Set();
  for(const [id,s] of people){if(used.has(id))continue;const p=index.get(id),other=p?.ids.find(x=>x!==id);
   if(!other||!people.has(other)||index.get(other)!==p)continue;
   const key=JSON.stringify([...p.ids].sort());const prior=old.get(key);
   next.set(key,prior&&prior.joinedAt===p.joinedAt?prior:{ids:[...p.ids],joinedAt:p.joinedAt,ready:new Set(p.ids),ticks:0,nextTick:Math.max(s.nextTick||0,people.get(other).nextTick||0,now+10000),completed:false});
   used.add(id);used.add(other);
  }
  for(const [id,s] of people){if(used.has(id)||next.size>=25)continue;const key=JSON.stringify([id]);next.set(key,s.ids.length===1?s:{ids:[id],ready:new Set([id]),ticks:0,nextTick:Math.max(s.nextTick||0,now+10000),completed:false});}
  this.seats=next;
 }
 join(id,pair,online,now=Date.now()){
  if(this.phase!=='active'||now>=this.endsAt)return 'Tiên Duyên Cốc chưa mở hoặc đã kết thúc.';
  if(!id||!online(id))return 'Đạo hữu chưa có mặt trên sân.';
  if([...this.seats.values()].some(s=>s.ids.includes(id)))return 'Bạn đã đăng ký tu luyện.';
  const other=pair?.ids.includes(id)?pair.ids.find(x=>x!==id):null;
  const otherKey=other?JSON.stringify([other]):null,solo=otherKey&&this.seats.get(otherKey);
  if(solo&&online(other)){
   this.seats.delete(otherKey);const key=JSON.stringify([...pair.ids].sort());
   this.seats.set(key,{ids:[...pair.ids],joinedAt:pair.joinedAt,ready:new Set(pair.ids),ticks:0,nextTick:Math.max(solo.nextTick,now+10000),completed:false});
   return 'Cặp đạo lữ đã bắt đầu song tu!';
  }
  if(this.seats.size>=25)return 'Tiên Duyên Cốc đã đủ 25 đài sen.';
  this.seats.set(JSON.stringify([id]),{ids:[id],ready:new Set([id]),ticks:0,nextTick:now+10000,completed:false});
  return 'Đã vào Tiên Duyên Cốc độc tu!';
 }
 valid(s,index,online){const p=index.get(s.ids[0]);return s.ids.length===2&&!!p&&p.joinedAt===s.joinedAt&&s.ids.every(id=>index.get(id)===p&&online(id));}
 tick(now,index,online,award,finish){
  if(this.phase==='result'){if(now>=this.resultUntil){this.phase='idle';this.schedule(now);this.seats.clear();return true;}return false;}
  if(this.phase!=='active')return false;
  this.reconcile(index,online,Math.min(now,this.endsAt));
  for(const s of this.seats.values()){
   // Never grant missed intervals in a burst after a stalled process.
   if(s.nextTick<=Math.min(now,this.endsAt)){award(s.ids);s.ticks++;s.nextTick=now+10000;}
  }
  if(now>=this.endsAt){for(const s of this.seats.values())if(s.ready.size===2&&s.ticks>=Math.ceil((this.runConfig?.durationMin||this.config.durationMin)*6*.8)&&this.valid(s,index,online)){s.completed=finish(s.ids)!==false;}this.phase='result';this.resultUntil=now+10000;return true;}
  return false;
 }
 snapshot(online){if(this.phase==='demo')return {config:{...this.config},phase:'demo',pending:false,reward:0,nextAt:this.nextAt,endsAt:0,resultUntil:0,pairs:this.demoPairs, demoStartedAt:this.demoStartedAt};return {config:{...this.config},pending:this.pending,reward:this.reward,phase:this.phase,nextAt:this.nextAt,endsAt:this.endsAt,resultUntil:this.resultUntil,pairs:[...this.seats.values()].map(s=>({ids:s.ids.map(id=>online(id)?.id||''),ready:s.ready.size,ticks:s.ticks,completed:s.completed}))};}
}
