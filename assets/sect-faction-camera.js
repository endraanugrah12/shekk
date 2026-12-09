// Camera math is separate from combat. Bounds always cover the clipped battlefield.
(()=>{
 const viewport=Object.freeze({x:45,y:570,w:990,h:900}),world=Object.freeze({x:0,y:0,w:1080,h:1920}),point=p=>({x:540+p.x*.9,y:1060+p.y*.75});
 function clamp(view){const zoom=Math.max(1,Math.min(1.3,Number(view.zoom)||1)),hx=viewport.w/(2*zoom),hy=viewport.h/(2*zoom);return {...view,zoom,x:Math.max(hx,Math.min(1080-hx,Number.isFinite(view.x)?view.x:540)),y:Math.max(hy,Math.min(1920-hy,Number.isFinite(view.y)?view.y:1020))};}
 const create=()=>({x:540,y:1020,zoom:1,last:0,cue:null,cueUntil:0,wideUntil:0,label:'Toàn cảnh'});
 function step(state,s,clock,now,reduced=false,manual=null){let target={x:540,y:1020,zoom:1,label:'Toàn cảnh'};const alive=s.players.filter(p=>p.online&&p.hp>0),focus=s.phase==='battle'&&manual&&clock<manual.until?s.players.find(p=>p.id===manual.id):null;
  if(focus){const p=point(focus);target={x:p.x,y:p.y-35,zoom:1.3,label:'Theo '+focus.name};}
  else if(s.cameraMode!=='wide'&&!reduced&&s.phase==='battle'){
   if(state.cue&&clock>=state.cueUntil){state.cue=null;state.wideUntil=clock+1800;}
   if(!state.cue&&clock>=state.wideUntil){
    if(s.boss&&(s.boss.hp/s.boss.maxHp<=.35||s.cameraMode==='close'))state.cue={boss:true};
    else{let best=null,bestScore=-Infinity;for(const p of alive){const q=alive.find(q=>q.id===p.target&&q.team!==p.team);if(!q||Math.hypot(q.x-p.x,q.y-p.y)>190||clock-p.lastAttackAt>1500)continue;const score=(1-Math.min(p.hp/p.maxHp,q.hp/q.maxHp))*80+(p.lastUltimate?30:0)+(p.lastCritical?20:0)+Math.min(20,p.kills||0);if(score>bestScore){bestScore=score;best={a:p.id,b:q.id};}}if(best)state.cue=best;else if(s.boss)state.cue={boss:true};}
    if(state.cue)state.cueUntil=clock+4000;
   }
   if(state.cue?.boss&&s.boss){const p=point(s.boss);target={x:p.x,y:p.y-35,zoom:s.cameraMode==='close'?1.3:1.18,label:'Tranh boss'};}
   else if(state.cue?.a){const a=alive.find(p=>p.id===state.cue.a),b=alive.find(p=>p.id===state.cue.b);if(a&&b){const p=point({x:(a.x+b.x)/2,y:(a.y+b.y)/2});target={x:p.x,y:p.y-35,zoom:s.cameraMode==='close'?1.3:1.22,label:'Giao chiến · '+a.name+' / '+b.name};}else{state.cue=null;state.wideUntil=clock+1500;}}
   else if(s.cameraMode==='close')target={x:540,y:1020,zoom:1.2,label:'Cận chiến'};
  }
  target=clamp(target);const dt=state.last?Math.max(0,Math.min(.1,(now-state.last)/1000)):1;state.last=now;const blend=reduced?1:1-Math.exp(-dt*3.5);for(const k of ['x','y','zoom'])state[k]+=(target[k]-state[k])*blend;const safe=clamp(state);Object.assign(state,safe,{label:target.label});return {...safe,label:target.label,focus:focus?.id||null};
 }
 globalThis.SECT_FACTION_CAMERA=Object.freeze({viewport,world,point,clamp,create,step});
})();
