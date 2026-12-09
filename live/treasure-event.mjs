// Bí Cảnh Tầm Bảo: lựa chọn duy nhất, phần thưởng tu vi 1 lần, chạy thủ công / tùy chọn tự động.
export const TREASURE_DEFAULTS=Object.freeze({enabled:false,everyMin:20,durationSec:90,revealSec:10,rewards:[500,1000,2000],rewardMode:"fixed",totalReward:5000,allowEmpty:true});
const bound=(x,min,max)=>Math.max(min,Math.min(max,Math.round(Number(x)||0)));
export function treasureConfig(v={}){return {enabled:!!v.enabled,everyMin:bound(v.everyMin??20,2,180),durationSec:bound(v.durationSec??90,15,600),revealSec:bound(v.revealSec??10,5,30),rewards:Array.from({length:3},(_,i)=>bound(v.rewards?.[i]??TREASURE_DEFAULTS.rewards[i],0,1000000)),rewardMode:v.rewardMode==="random"?"random":"fixed",totalReward:bound(v.totalReward??5000,0,3000000),allowEmpty:v.allowEmpty!==false};}
export class TreasureEvent{
 constructor(config=TREASURE_DEFAULTS,random=Math.random){this.config=treasureConfig(config);this.random=random;this.session='';this.nextAt=0;this.serial=0;this.reset();}
 reset(){this.phase='idle';this.deadline=0;this.resultUntil=0;this.picks=new Map();this.winning=0;this.awards=[];this.chestRewards=[0,0,0];}
 get active(){return this.phase==='choose';}
 configure(c,now=Date.now()){const was=this.config;this.config=treasureConfig({...was,...c});if(!this.config.enabled||!this.session)this.nextAt=0;else if(!was.enabled||was.everyMin!==this.config.everyMin)this.nextAt=now+this.config.everyMin*60000;}
 connected(s,now=Date.now()){if(this.session===s)return;this.session=s;this.nextAt=s&&this.config.enabled?now+this.config.everyMin*60000:0;}
 start(now=Date.now()){if(this.phase!=='idle')return false;this.reset();this.phase='choose';this.serial++;this.deadline=now+this.config.durationSec*1000;this.winning=1+Math.min(2,Math.floor(Math.max(0,this.random())*3));
  if(this.config.rewardMode==='random'){
   const total=this.config.totalReward;
   const pool=[0,1,2].sort(()=>0.5-this.random());
   // Nếu bật rương trống: chọn 1 hoặc 2 rương có thưởng (tổng luôn đúng).
   const count=this.config.allowEmpty?(total>1&&this.random()>=0.5?2:1):Math.min(3,total);
   let remaining=total;
   this.chestRewards=[0,0,0];
   for(let i=0;i<count;i++){
    const amount=i===count-1?remaining:1+Math.floor(this.random()*(remaining-(count-i-1)));
    this.chestRewards[pool[i]]=amount;remaining-=amount;
   }
  }else{this.chestRewards=this.config.rewards.slice();}
  this.nextAt=this.config.enabled&&this.session?now+this.config.everyMin*60000:0;return true;}
 stop(now=Date.now()){if(this.phase==='idle')return false;this.reset();this.nextAt=this.config.enabled&&this.session?now+this.config.everyMin*60000:0;return true;}
 choose(id,name,chest,now=Date.now()){if(!this.active||now>=this.deadline||!id||!Number.isInteger(chest)||chest<1||chest>3||this.picks.has(id))return false;this.picks.set(id,{id,name:String(name||'Đạo hữu').slice(0,18),chest});return true;}
 snapshot(){const counts=[0,0,0];for(const p of this.picks.values())counts[p.chest-1]++;return {phase:this.phase,serial:this.serial,deadline:this.deadline,resultUntil:this.resultUntil,counts,participants:this.picks.size,winning:this.phase==='result'?this.winning:0,chestRewards:this.phase==='result'?this.chestRewards.slice():null,awards:this.phase==='result'?this.awards.map(p=>({name:p.name,chest:p.chest,amount:p.amount})).slice(0,15):[],config:this.config,nextAt:this.nextAt};}
 tick(now=Date.now(),canStart=true){if(this.phase==='idle'){if(this.config.enabled&&this.session){if(!this.nextAt)this.nextAt=now+this.config.everyMin*60000;else if(now>=this.nextAt&&canStart){this.start(now);return {changed:true,started:true};}}return {changed:false};}
 if(this.phase==='choose'&&now>=this.deadline){this.phase='result';this.resultUntil=now+this.config.revealSec*1000;this.awards=[...this.picks.values()].filter(p=>this.config.rewardMode==='random'?this.chestRewards[p.chest-1]>0:p.chest===this.winning).map(p=>({...p,amount:this.chestRewards[p.chest-1]}));return {changed:true,finished:true,awards:this.awards};}
 if(this.phase==='result'&&now>=this.resultUntil){this.reset();this.nextAt=this.config.enabled&&this.session?now+this.config.everyMin*60000:0;return {changed:true};}return {changed:false};}
}
