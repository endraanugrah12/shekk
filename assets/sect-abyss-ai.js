// Shared Ma Uyen map and targeting geometry, used by server and browser.
(()=>{
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),hash=s=>{let n=[...String(s)].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,7);n=Math.imul(n^(n>>>16),0x45d9f3b);return (n^(n>>>16))>>>0;};
 const bounds={left:70,right:1010,top:840,bottom:1740};
 function point(target,boss=false){return boss?{x:540,y:730}:{x:32+Number(target.x)*10.16,y:820+Number(target.y)*9};}
 function spawn(monsters,random=Math.random){let best=null,bestDistance=-1;for(let i=0;i<24;i++){const candidate={x:8+random()*84,y:8+random()*84},p=point(candidate),distance=monsters.length?Math.min(...monsters.map(m=>{const q=point(m);return Math.hypot(p.x-q.x,p.y-q.y);})):Infinity;if(distance>bestDistance){best=candidate;bestDistance=distance;}if(!monsters.length)break;}return best||{x:50,y:50};}
 function initial(id,others=[]){let best=null,score=-1;for(let i=0;i<16;i++){const p={x:110+hash(id+'x'+i)%860,y:940+hash(id+'y'+i)%740},distance=others.length?Math.min(...others.map(o=>Math.hypot(p.x-o.x,p.y-o.y))):Infinity;if(distance>score){best=p;score=distance;}if(!others.length)break;}return best;}
 function range(skin){return ({kiemtu:105,tientu:155,matu:125,yeutu:145})[skin]||125;}
 function choose(p,monsters,boss,claims=new Map(),preferBoss=false){
  if(p.bossOnly)return boss?.hp>0?{target:boss,id:'boss',boss:true}:null;
  const locked=p.targetId==='boss'?boss:monsters.find(m=>m.id===p.targetId);if(locked?.hp>0)return {target:locked,id:p.targetId,boss:p.targetId==='boss'};
  if(preferBoss&&boss?.hp>0)return {target:boss,id:'boss',boss:true};let best=null,score=Infinity;
  for(const m of monsters){if(m.hp<=0)continue;const q=point(m),value=Math.hypot(q.x-p.x,q.y-p.y)+(claims.get(m.id)||0)*95-(p.targetId===m.id?55:0)+m.hp/Math.max(1,m.maxHp)*12;if(value<score){score=value;best={target:m,id:m.id,boss:false};}}
  return best||(boss?.hp>0?{target:boss,id:'boss',boss:true}:null);
 }
 function move(p,choice,others,dt,now=0){
  if(p.hp<=0||!choice){p.moving=false;p.combatState=p.hp<=0?'down':'idle';return false;}
  const q=point(choice.target,choice.boss),dx=q.x-p.x,dy=q.y-p.y,distance=Math.hypot(dx,dy),reach=range(p.skin);p.facing=dx>=0?1:-1;
  // Hold a real firing position. Time and nearby allies never rotate an engaged fighter.
  if(distance<=reach+12){p.moving=false;p.combatState='attack';return false;}
  if(!distance){p.moving=false;p.combatState='attack';return false;}
  let steerX=dx/distance,steerY=dy/distance,avoidX=0,avoidY=0;
  for(const other of others){if(other===p||other.hp<=0)continue;const ox=p.x-other.x,oy=p.y-other.y,d=Math.hypot(ox,oy);if(d>0&&d<58){avoidX+=ox/d*(58-d);avoidY+=oy/d*(58-d);}}
  const pressure=Math.hypot(avoidX,avoidY);if(pressure>0){steerX+=avoidX/pressure*.22;steerY+=avoidY/pressure*.22;}
  const length=Math.hypot(steerX,steerY),travel=Math.min(Math.max(0,distance-reach),145*clamp(Number(dt)||0,0,1)),oldX=p.x,oldY=p.y;
  p.x=clamp(p.x+steerX/length*travel,bounds.left,bounds.right);p.y=clamp(p.y+steerY/length*travel,bounds.top,bounds.bottom);
  p.moving=Math.hypot(p.x-oldX,p.y-oldY)>1;p.combatState=p.moving?'approach':'attack';return p.moving;
 }

 globalThis.SECT_ABYSS_AI={bounds,point,spawn,initial,range,choose,move};
})();
