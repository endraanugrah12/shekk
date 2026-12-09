import {choosePickup} from './survival-loot.mjs';
import {chooseTacticalTarget} from './survival-ai.mjs';
// Position planning only: combat stats, hit chance and damage remain server-owned.
const length=(x,y)=>Math.hypot(x,y);
const seed=id=>{let n=0;for(const c of String(id))n=(n*31+c.charCodeAt(0))>>>0;return n;};
function limit(x,y,max){const d=length(x,y);return d>max?{x:x/d*max,y:y/d*max}:{x,y};}
export function planSurvivalMovement(alive,radius,beat,now=0,items=[],options={}){
 const dt=Math.max(0,Math.min(1,options.dt??1)),byId=new Map(alive.map(p=>[p.id,p])),safe=Math.max(25,radius-28);
 const moves=alive.map(p=>{
  let target=null,nearest=Infinity;for(const q of alive){if(q.id===p.id)continue;const d=length(q.x-p.x,q.y-p.y);if(d<nearest){nearest=d;target=q;}}
  const held=byId.get(p.target);if(options.chooseTarget)target=options.chooseTarget(p,alive,now);else if(p.stats)target=chooseTacticalTarget(p,alive,now);else if(held&&held!==p&&length(held.x-p.x,held.y-p.y)<=nearest*1.3+12)target=held;
  const radial=length(p.x,p.y),outside=radial>safe,boost=p.speedUntil>now?1.25:1,speed=(outside?95:55)*boost*dt*(radius>780&&!outside?1.35:1),tag=seed(p.id),side=tag%2?1:-1;
  const pickup=outside?null:choosePickup(p,items,radius,now),goal=pickup||(options.steeringGoal?options.steeringGoal(p,target,alive,now):target);
  let dx=0,dy=0,mode='idle';const ideal=pickup?0:options.idealDistance?options.idealDistance(p,target):Math.min(safe,({kiemtu:100,tientu:128,matu:114,yeutu:122})[p.skin]||110)+(p.hp/p.maxHp<.3?8:0);
  if(outside){const step=Math.min(95,radial-safe+8);dx=-p.x/radial*step;dy=-p.y/radial*step;mode='zone';}
  else if(goal){const tx=goal.x-p.x,ty=goal.y-p.y,d=length(tx,ty),angle=d?Math.atan2(ty,tx):tag%628/100,ux=Math.cos(angle),uy=Math.sin(angle),approach=Math.max(-36,Math.min(radius>780?65:40,(d-ideal)*.5)),orbit=12+tag%7;
   dx=ux*approach-uy*orbit*side;dy=uy*approach+ux*orbit*side;mode=pickup?'loot':approach< -8?'retreat':approach>8?'approach':'circle';if(pickup){dx=ux*Math.min(55,d);dy=uy*Math.min(55,d);}
  }
  // Nearby bodies push movement sideways instead of all chasing one coordinate.
  if(!outside)for(const q of alive){if(q.id===p.id)continue;const x=p.x-q.x,y=p.y-q.y,d=length(x,y);if(d<78){const angle=d?Math.atan2(y,x):(seed(p.id)>seed(q.id)?0:Math.PI),push=(78-d)/78*18;dx+=Math.cos(angle)*push;dy+=Math.sin(angle)*push;}}
  const desired=limit(dx*boost*dt,dy*boost*dt,speed);let best=null;
  for(const turn of [0,.45,-.45,.9,-.9,1.4,-1.4]){const x=p.x+desired.x*Math.cos(turn)-desired.y*Math.sin(turn),y=p.y+desired.x*Math.sin(turn)+desired.y*Math.cos(turn),r=length(x,y);let cost=Math.abs(turn)*3;
   if(outside)cost+=r*5;else cost+=Math.max(0,r-safe)**2*4;
   if(goal&&!outside){const d=length(x-goal.x,y-goal.y);cost+=Math.abs(d-ideal)*.18+Math.max(0,d-150)*.7;}
   for(const q of alive)if(q.id!==p.id)cost+=Math.max(0,68-length(x-q.x,y-q.y))**2*.025;
   if(!best||cost<best.cost)best={x,y,cost};
  }
  return {p,pickup:pickup?.id||null,target:target?.id||null,x:best.x,y:best.y,speed,outside,mode};
 });
 // Resolve overlaps against proposed positions, independent of iteration order.
 for(let pass=0;pass<3;pass++){const shifts=moves.map(()=>({x:0,y:0}));for(let i=0;i<moves.length;i++)for(let j=i+1;j<moves.length;j++){
   const a=moves[i],b=moves[j],dx=a.x-b.x,dy=a.y-b.y,d=length(dx,dy);if(d>=62)continue;const angle=d?Math.atan2(dy,dx):seed(a.p.id)%628/100,push=Math.min(12,(62-d)/2),x=Math.cos(angle)*push,y=Math.sin(angle)*push;shifts[i].x+=x;shifts[i].y+=y;shifts[j].x-=x;shifts[j].y-=y;
  }
  moves.forEach((m,i)=>{let x=m.x+shifts[i].x,y=m.y+shifts[i].y;const r=length(x,y);if(!m.outside&&r>safe){x=x/r*safe;y=y/r*safe;}const v=limit(x-m.p.x,y-m.p.y,m.speed);m.x=m.p.x+v.x;m.y=m.p.y+v.y;});
 }
 return moves;
}
export function findSurvivalRespawn(players,radius,key){
 const alive=[...players].filter(p=>p.hp>0),safe=Math.max(0,radius-28),rotation=seed(key)%628/100;let best={x:0,y:0,score:-Infinity};
 if(!safe)return {x:0,y:0};
 for(let i=0;i<32;i++){const a=rotation+i*2.3999632297,r=Math.sqrt((i+.5)/32)*safe,x=Math.cos(a)*r,y=Math.sin(a)*r;const spacing=alive.length?Math.min(...alive.map(p=>length(x-p.x,y-p.y))):safe-r;
  if(spacing>best.score)best={x,y,score:spacing};
 }
 return {x:best.x,y:best.y};
}
