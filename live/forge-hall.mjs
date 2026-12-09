// Thần Binh Các: server-authoritative forging, ranking, schedule and capped 20 seats.
export const FORGE_DEFAULTS={enabled:false,intervalMin:30,durationSec:180,noticeSec:30,heartPerPoint:10,giftRate:10,requirements:[50,150,350,700,1200,2000,3000,4500]};
export function forgeConfig(c={}){const num=(v,a,b,d)=>Number.isFinite(+v)?Math.max(a,Math.min(b,Math.round(+v))):d;return {enabled:!!c.enabled,intervalMin:num(c.intervalMin,5,240,30),durationSec:num(c.durationSec,30,1200,180),noticeSec:num(c.noticeSec,5,120,30),heartPerPoint:num(c.heartPerPoint,1,100000,10),giftRate:num(c.giftRate,0,1000,10),requirements:Array.from({length:8},(_,i)=>num(c.requirements?.[i],1,10000000,FORGE_DEFAULTS.requirements[i]))};}
export function weaponLevel(v){const level=Number(v?.forgeLevel)||0;if(level>=1)return Math.min(9,Math.floor(level));const str=String(v?.divineWeapon||'');const m=/(?:\b|^)([1-9])\s*(?:\*|★|sao)(?!\w)/i.exec(str);return m?Number(m[1]):str.trim()?1:0;}
export class ForgeHall{
 constructor(config=FORGE_DEFAULTS,now=Date.now()){this.config=forgeConfig(config);this.phase='idle';this.endsAt=0;this.nextAt=now+this.config.intervalMin*60000;this.participants=new Map();}
 configure(o){const before=this.config;this.config=forgeConfig({...before,...o});if(this.phase==='idle')this.nextAt=Date.now()+this.config.intervalMin*60000;}
 start(now=Date.now()){if(this.phase==='active')return false;this.phase='active';this.endsAt=now+this.config.durationSec*1000;this.participants.clear();return true;}
 stop(now=Date.now()){if(this.phase!=='active')return false;this.phase='idle';this.endsAt=0;this.participants.clear();this.nextAt=now+this.config.intervalMin*60000;return true;}
 join(v){if(this.phase!=='active'||!v||this.participants.has(v.id)||this.participants.size>=20)return false;const level=weaponLevel(v);if(!level){v.forgeLevel=1;v.divineWeapon='Thần Binh 1★';}else v.forgeLevel=level;v.forgePoints=Math.max(0,Math.floor(Number(v.forgePoints)||0));v.forgeHeartRemainder=Math.max(0,Math.floor(Number(v.forgeHeartRemainder)||0))%this.config.heartPerPoint;this.participants.set(v.id,v);return true;}
 contribute(v,kind,amount){if(this.phase!=='active'||!this.participants.has(v?.id))return false;const units=Math.max(0,Math.floor(Number(amount)||0));let points=0;
  if(kind==='heart'){
   const hearts=(v.forgeHeartRemainder||0)+units;
   points=Math.floor(hearts/this.config.heartPerPoint);
   v.forgeHeartRemainder=hearts%this.config.heartPerPoint;
  }else if(kind==='gift')points=units*this.config.giftRate;
  if(!points)return kind==='heart'&&units>0;v.forgePoints=Math.min(1000000000,(v.forgePoints||0)+points);while(v.forgeLevel<9){const need=this.config.requirements[v.forgeLevel-1];if(v.forgePoints<need)break;v.forgePoints-=need;v.forgeLevel++;v.divineWeapon=`Thần Binh ${v.forgeLevel}★`;}return true;}
 tick(now=Date.now(),canStart=true){if(this.phase==='active'&&now>=this.endsAt){this.stop(now);return {changed:true,ended:true};}if(this.phase==='idle'&&this.config.enabled&&canStart&&now>=this.nextAt){this.start(now);return {changed:true,started:true};}return {changed:false};}
 snapshot(){const participants=[...this.participants.values()].sort((a,b)=>weaponLevel(b)-weaponLevel(a)||(b.forgePoints||0)-(a.forgePoints||0)||String(a.id).localeCompare(String(b.id))).map((v,i)=>({id:v.id,name:v.name,avatar:v.avatar||'',level:weaponLevel(v),points:v.forgePoints||0,need:weaponLevel(v)<9?this.config.requirements[weaponLevel(v)-1]:0,position:i+1}));return {phase:this.phase,endsAt:this.endsAt,nextAt:this.nextAt,now:Date.now(),config:this.config,participants};}
}
