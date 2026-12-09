// V13.20 + SHEKK 4K 10-ISLAND MAP: deterministic visual battlefield AI. Rewards/HP still come from BossEngine.
const BOSS_AI_ROLES={kiemtu:{name:'Kiếm Tu',depth:-68,pace:1.16},tientu:{name:'Tiên Tu',depth:72,pace:.92},matu:{name:'Ma Tu',depth:2,pace:1.07},yeutu:{name:'Yêu Tu',depth:34,pace:1.20}};
function bossAIRole(skin){return BOSS_AI_ROLES[skin]||BOSS_AI_ROLES.kiemtu;}
function bossSpawnPos(index=0,count=1){
 const map=globalThis.SHEKK_10_ISLANDS_MAP;
 if(map?.getCenterSpawnPos)return map.getCenterSpawnPos(index,map.MAP_WIDTH||3840,map.MAP_HEIGHT||2160);
 const angle=index*2.39996,r=0.03+(index%5)*0.025;
 return {x:(0.5+Math.cos(angle)*r)*3840,y:(0.525+Math.sin(angle)*r*0.72)*2160};
}
function bossAITarget(player,index,count,time,bossTierOrName,actorState){
 const role=bossAIRole(player?.skin),seed=index*2.399,map=globalThis.SHEKK_10_ISLANDS_MAP;
 const W=map?.MAP_WIDTH||3840,H=map?.MAP_HEIGHT||2160;
 const tierOrName=bossTierOrName||(typeof sectCombat!=='undefined'?(sectCombat.floor||sectCombat.bossName):1)||1;
 if(map?.getBossCanvasPos&&map?.nextBridgeWaypoint){
  const fromX=Number.isFinite(actorState?.x)?actorState.x:bossSpawnPos(index,count).x;
  const fromY=Number.isFinite(actorState?.y)?actorState.y:bossSpawnPos(index,count).y;
  const wp=map.nextBridgeWaypoint(fromX,fromY,tierOrName,W,H);
  const bPos=map.getBossCanvasPos(tierOrName,W,H);
  const nearIsland=Math.hypot(wp.x-bPos.x,wp.y-bPos.y)<45;
  if(!nearIsland){
   return {x:Math.max(120,Math.min(W-120,wp.x+Math.cos(seed)*26)),y:Math.max(120,Math.min(H-120,wp.y+Math.sin(seed)*20)),pace:role.pace*1.25,role:role.name};
  }
  const orbitR=(player?.skin==='tientu'?220:player?.skin==='kiemtu'?125:165)+(index%3)*26;
  const angle=seed+Math.sin(time/4200+seed)*0.22;
  return {
   x:Math.max(120,Math.min(W-120,bPos.x+Math.cos(angle)*orbitR)),
   y:Math.max(120,Math.min(H-120,bPos.y+Math.sin(angle)*(orbitR*0.58)+role.depth*0.35)),
   pace:role.pace,
   role:role.name
  };
 }
 const columns=8,col=index%columns,row=Math.floor(index/columns),rows=Math.ceil(count/columns);
 const x=100+col*125+Math.sin(time/2400+seed)*22;
 const y=810+(row/Math.max(1,rows-1))*710+Math.cos(time/2700+seed)*24+role.depth;
 return {x:Math.max(65,Math.min(1015,x)),y:Math.max(800,Math.min(1560,y)),pace:role.pace,role:role.name};
}
// Move away from a telegraphed strike, but mark success only when the server confirms a dodge.
function bossAIAvoidWarning(actor,warnings,endsAt,now,id){
 if(!Array.isArray(warnings)||now>=endsAt||endsAt-now>2000)return null;
 const warning=warnings.find(w=>w.id===id)||warnings.find(w=>Math.hypot(actor.x-w.x,actor.y-w.y)<w.r+18);
 if(!warning||Math.hypot(actor.x-warning.x,actor.y-warning.y)>warning.r+30)return null;
 const map=globalThis.SHEKK_10_ISLANDS_MAP,W=map?.MAP_WIDTH||3840,H=map?.MAP_HEIGHT||2160;
 const sign=(actor.x-warning.x)>=0?1:-1;
 return {x:Math.max(120,Math.min(W-120,actor.x+sign*95)),y:Math.max(120,Math.min(H-120,actor.y+42))};
}
