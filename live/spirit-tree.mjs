// Linh Thụ Giáng Thế — có thể bật lịch tự động hoặc khởi động thủ công.
// Không sửa cơ chế boss/PK, thưởng một lần và giới hạn đóng góp từng nguồn.
export const TREE_DEFAULTS=Object.freeze({enabled:false,everyMin:15,durationSec:180,goal:600,reward:500});
const clamp=(n,a,b)=>Math.min(b,Math.max(a,Math.round(Number(n)||0)));
export function treeConfig(input={}){return {enabled:!!input.enabled,everyMin:clamp(input.everyMin,2,180),durationSec:clamp(input.durationSec,30,600),goal:clamp(input.goal,20,1000000),reward:clamp(input.reward,0,1000000)};}
export class SpiritTree {
 constructor(config=TREE_DEFAULTS){this.config=treeConfig(config);this.reset();this.nextAt=0;this.sessionKey='';this.lastRun=0;}
 reset(){this.phase='idle';this.id=0;this.deadline=0;this.progress=0;this.contributors=new Map();this.level=0;this.resultUntil=0;}
 get active(){return this.phase==='growth';}
 snapshot(){return {phase:this.phase,id:this.id,progress:this.progress,goal:this.config.goal,level:this.level,deadline:this.deadline,nextAt:this.nextAt,config:this.config,participants:this.contributors.size,top:[...this.contributors.values()].sort((a,b)=>b.points-a.points).slice(0,3).map(x=>({name:x.name,points:x.points})),success:this.progress>=this.config.goal};}
 configure(data,now=Date.now()){
  const wasEnabled=this.config.enabled;
  const priorEvery=this.config.everyMin;
  this.config=treeConfig({...this.config,...data});
  if(!this.config.enabled||!this.sessionKey)this.nextAt=0;
  else if(!wasEnabled||priorEvery!==this.config.everyMin||!this.nextAt)this.nextAt=now+this.config.everyMin*60000;
 }
 connected(session,now=Date.now()){
  if(this.sessionKey===session)return;
  this.sessionKey=session;
  this.nextAt=(session&&this.config.enabled)?now+this.config.everyMin*60000:0;
 } // Khi ngắt LIVE, dừng lịch nhưng không hủy sự kiện đang diễn ra.
 start(now=Date.now()){
  if(this.phase!=='idle')return false;
  this.id++;this.phase='growth';this.progress=0;this.level=0;this.contributors.clear();this.deadline=now+this.config.durationSec*1000;
  // Một lần mở thủ công cũng đặt lại lịch, tránh mở tiếp ngay sau khi kết thúc.
  this.nextAt=(this.config.enabled&&this.sessionKey)?now+this.config.everyMin*60000:0;
  return true;
 }
 stop(now=Date.now()){
  if(this.phase==='idle')return false;
  this.reset();this.nextAt=(this.config.enabled&&this.sessionKey)?now+this.config.everyMin*60000:0;return true;
 }
 contribute(id,name,kind,n=1,now=Date.now()){
  if(!this.active||!id||now>=this.deadline)return false;
  let row=this.contributors.get(id);if(!row){row={id,name:String(name||'Đạo hữu').slice(0,18),points:0,chatAt:-Infinity,heart:0,gift:0};this.contributors.set(id,row);}row.name=String(name||row.name).slice(0,18);
  let points=0;
  if(kind==='chat'){if(now-row.chatAt<5000)return false;row.chatAt=now;points=5;}
  else if(kind==='heart'){const allowed=Math.max(0,200-row.heart);const take=Math.min(allowed,clamp(n,0,100000));row.heart+=take;points=take;}
  else if(kind==='gift'){const allowed=Math.max(0,300-row.gift);const take=Math.min(allowed,clamp(n,0,100000));row.gift+=take;points=take;}
  if(!points)return false;row.points+=points;this.progress=Math.min(this.config.goal,this.progress+points);this.level=Math.min(5,Math.floor(5*this.progress/this.config.goal));return true;
 }
 tick(now=Date.now(),canStart=true){
  if(this.phase==='idle'){
   if(!this.config.enabled||!this.sessionKey)return {changed:false};
   if(!this.nextAt){this.nextAt=now+this.config.everyMin*60000;return {changed:true};}
   if(now>=this.nextAt&&canStart){this.start(now);return {changed:true,started:true};}
   return {changed:false};
  }
  if(this.phase==='growth'&&(this.progress>=this.config.goal||now>=this.deadline)){
   const success=this.progress>=this.config.goal;this.phase='result';this.resultUntil=now+9000;this.deadline=now;
   const awards=success?[...this.contributors.values()].filter(x=>x.points>0).map(x=>({id:x.id,amount:this.config.reward,points:x.points})):[];
   return {changed:true,finished:true,success,awards};
  }
  if(this.phase==='result'&&now>=this.resultUntil){this.phase='idle';if(this.config.enabled&&this.sessionKey)this.nextAt=now+this.config.everyMin*60000;else this.nextAt=0;return {changed:true};}
  return {changed:false};
 }
}
