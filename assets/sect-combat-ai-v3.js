// V13.20: deterministic visual battlefield AI. Rewards/HP still come from BossEngine.
const BOSS_AI_ROLES={kiemtu:{name:'Kiếm Tu',depth:-68,pace:1.16},tientu:{name:'Tiên Tu',depth:72,pace:.92},matu:{name:'Ma Tu',depth:2,pace:1.07},yeutu:{name:'Yêu Tu',depth:34,pace:1.20}};
function bossAIRole(skin){return BOSS_AI_ROLES[skin]||BOSS_AI_ROLES.kiemtu;}
function bossAITarget(player,index,count,time){
 const role=bossAIRole(player?.skin),columns=8,col=index%columns,row=Math.floor(index/columns),rows=Math.ceil(count/columns),seed=index*2.399;
 const x=100+col*125+Math.sin(time/2400+seed)*22;
 const y=810+(row/Math.max(1,rows-1))*710+Math.cos(time/2700+seed)*24+role.depth;
 return {x:Math.max(65,Math.min(1015,x)),y:Math.max(800,Math.min(1560,y)),pace:role.pace,role:role.name};
}
// Move away from a telegraphed strike, but mark success only when the server confirms a dodge.
function bossAIAvoidWarning(actor,warnings,endsAt,now,id){
 if(!Array.isArray(warnings)||now>=endsAt||endsAt-now>2000)return null;
 const warning=warnings.find(w=>w.id===id)||warnings.find(w=>Math.hypot(actor.x-w.x,actor.y-w.y)<w.r+18);
 if(!warning||Math.hypot(actor.x-warning.x,actor.y-warning.y)>warning.r+30)return null;
 const sign=(actor.x-warning.x)>=0?1:-1;
 return {x:Math.max(65,Math.min(1015,actor.x+sign*90)),y:Math.max(800,Math.min(1560,actor.y+42))};
}
