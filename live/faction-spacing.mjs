// Rectangular foot space matches the 2.5D sprite footprint; faction arena only.
export function factionSpawn(team,slot){return {x:(team==='tien'?-1:1)*(420-Math.floor(slot/8)*88),y:(slot%8-3.5)*108};}
export function separateFactionBodies(moves,dt=1){
 const limit=Math.max(0,55*Math.min(1,dt)),targets=moves.map(m=>({m,x:m.x,y:m.y}));
 for(let pass=0;pass<12;pass++){const shifts=targets.map(()=>({x:0,y:0}));for(let i=0;i<targets.length;i++)for(let j=i+1;j<targets.length;j++){
  const a=targets[i],b=targets[j],dx=a.x-b.x,dy=a.y-b.y,ox=80-Math.abs(dx),oy=96-Math.abs(dy);if(ox<=0||oy<=0)continue;
  // Resolve along the cheaper axis; deterministic fallback also separates exact duplicates.
  if(ox/80<oy/96){const push=Math.min(12,ox/2+.2)*(dx===0?(i%2?1:-1):Math.sign(dx));shifts[i].x+=push;shifts[j].x-=push;}
  else{const push=Math.min(12,oy/2+.2)*(dy===0?(i%2?1:-1):Math.sign(dy));shifts[i].y+=push;shifts[j].y-=push;}
 }
 targets.forEach((t,i)=>{let x=Math.max(-440,Math.min(440,t.x+shifts[i].x)),y=Math.max(-420,Math.min(420,t.y+shifts[i].y)),dx=x-t.m.p.x,dy=y-t.m.p.y,d=Math.hypot(dx,dy);if(d>limit){x=t.m.p.x+dx/d*limit;y=t.m.p.y+dy/d*limit;}t.x=x;t.y=y;});
 }
 for(const t of targets){t.m.x=t.x;t.m.y=t.y;}return moves;
}

const fraction=n=>n-Math.floor(n),sample=random=>{const n=Number(random());return Number.isFinite(n)?Math.max(0,Math.min(.999999,n)):.5;};
export function randomFactionRespawn(player,players,boss,random=Math.random){
 const living=[...players].filter(q=>q.id!==player.id&&q.hp>0&&q.online!==false),seed=(player.index||0)*.173+(player.deaths||0)*.317,xSeed=sample(random)+seed,ySeed=sample(random)+seed*.713,valid=[];let fallback=null;
 for(let i=0;i<64;i++){const x=-410+fraction(xSeed+i*.61803398875)*820,y=-390+fraction(ySeed+i*.41421356237)*780;
  const overlaps=living.some(q=>Math.abs(x-q.x)<90&&Math.abs(y-q.y)<110),enemyDistance=Math.min(999,...living.filter(q=>q.team!==player.team).map(q=>Math.hypot(x-q.x,y-q.y))),bossDistance=boss?Math.hypot(x-boss.x,y-boss.y):999,bodyDistance=Math.min(999,...living.map(q=>Math.hypot(x-q.x,y-q.y))),score=Math.min(enemyDistance,240)+Math.min(bodyDistance,180)+Math.min(bossDistance,250)-(overlaps?1000:0);
  const candidate={x,y};if(!overlaps&&enemyDistance>=150&&bossDistance>=200)valid.push(candidate);if(!fallback||score>fallback.score)fallback={...candidate,score};
 }const best=valid.length?valid[Math.floor(sample(random)*valid.length)]:fallback;return {x:best.x,y:best.y};
}
export function factionPatrolGoal(p,now,random=Math.random){
 if(!Number.isFinite(p.patrolX)||!Number.isFinite(p.patrolY)||now>=p.patrolUntil||Math.hypot(p.x-p.patrolX,p.y-p.patrolY)<65){p.patrolIndex=(p.patrolIndex||0)+1;const a=(p.index||0)*2.399963+p.patrolIndex*2.13+sample(random)*.6,r=.7+sample(random)*.3;p.patrolX=Math.cos(a)*365*r;p.patrolY=Math.sin(a)*345*r;p.patrolUntil=now+14000;}
 return {id:null,x:p.patrolX,y:p.patrolY,hp:1};
}

export function factionApproachGoal(p,target,people,now){
 if(!target||!target.id)return target;
 if(p.flankTarget!==target.id){p.flankUntil=0;p.flankTarget=target.id;}
 if(p.flankUntil>now&&Math.hypot(p.x-p.flankX,p.y-p.flankY)>30)return {x:p.flankX,y:p.flankY};
 if((p.stuckFor||0)<1.5)return target;
 const angle=Math.atan2(target.y-p.y,target.x-p.x),others=people.filter(q=>q!==p&&q.id!==target.id);let best=null;
 for(const turn of [.65,-.65,1.2,-1.2,1.8,-1.8,2.4,-2.4]){const a=angle+turn,x=Math.max(-420,Math.min(420,p.x+Math.cos(a)*130)),y=Math.max(-400,Math.min(400,p.y+Math.sin(a)*130));let clearance=2;
  for(const t of [.25,.5,.75,1]){const sx=p.x+(x-p.x)*t,sy=p.y+(y-p.y)*t;for(const q of others)clearance=Math.min(clearance,Math.max(Math.abs(sx-q.x)/80,Math.abs(sy-q.y)/96));}
  const score=clearance*100-Math.hypot(target.x-x,target.y-y)*.06-Math.abs(turn)*3;if(!best||score>best.score)best={x,y,score};
 }p.flankX=best.x;p.flankY=best.y;p.flankUntil=now+2200;p.stuckFor=0;return best;
}
