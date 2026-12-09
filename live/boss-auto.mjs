import {normalizeBossTopStones} from "./boss-rewards.mjs";
export class BossAuto {
 constructor(config={}){this.config={enabled:false,everyMin:30,seconds:15,floor:1,eventTopStones:normalizeBossTopStones(),stoneBase:10,stoneStep:10,giftStoneRate:1};this.nextAt=0;this.live=false;this.configure(config,0);}
 configure(data={},now=Date.now()){const before=this.config;const number=(v,a,b,d)=>Number.isFinite(+v)?Math.max(a,Math.min(b,Math.round(+v))):d;
 this.config={...before,enabled:'enabled'in data?!!data.enabled:before.enabled,everyMin:number(data.everyMin,2,240,before.everyMin),seconds:number(data.seconds,1,86400,before.seconds),floor:1,eventTopStones:normalizeBossTopStones(data.eventTopStones,before.eventTopStones),stoneBase:number(data.stoneBase,0,1000000,before.stoneBase??10),stoneStep:number(data.stoneStep,0,1000000,before.stoneStep??10),giftStoneRate:number(data.giftStoneRate,0,1000,before.giftStoneRate??1)};
 if(Array.isArray(data.floors))this.config.floors=data.floors.slice(0,10).map(v=>({hp:number(v?.hp,1,1000000000,100000),reward:number(v?.reward,0,10000000,1000),topBonus:number(v?.topBonus,0,10000000,1000),rankBonuses:Array.from({length:5},(_,i)=>number(v?.rankBonuses?.[i],0,10000000,0))}));
 if(!this.config.enabled||!this.live)this.nextAt=0;else if(!before.enabled||before.everyMin!==this.config.everyMin||!this.nextAt)this.reset(now);
 }
 connected(live,now=Date.now()){if(this.live===!!live)return;this.live=!!live;this.reset(now);}
 reset(now=Date.now()){this.nextAt=this.live&&this.config.enabled?now+this.config.everyMin*60000:0;}
 tick(now,canStart,start){if(this.nextAt&&now>=this.nextAt&&canStart&&start({...this.config,autoAdvance:true})){this.reset(now);return true;}return false;}
 snapshot(){return {config:this.config,nextAt:this.nextAt};}
}
