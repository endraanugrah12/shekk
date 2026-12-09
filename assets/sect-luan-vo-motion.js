// Visual choreography only; combat is authoritative on the server.
(()=>{
 const clamp=n=>Math.max(0,Math.min(1,n));
 function pose(player,match,time,phase,reduced=false){
  if(reduced||!['battle','roundResult','finisher'].includes(phase))return {dx:0,dy:0,tilt:0,frame:1,moving:false,alpha:1};
  if(match.winner){const lost=match.loser===player.id,t=clamp((time-match.finishedAt)/1000);return {dx:lost?-20*t:24,dy:lost?16*t:0,tilt:lost?-.38*t:0,frame:lost?4:3,moving:false,alpha:lost?1-.5*t:1};}
  const u=((Math.max(0,time-(match.lastHitAt||match.startedAt)))%1000)/1000,reach=({kiemtu:112,tientu:72,matu:92,yeutu:105})[player.skin]||95;
  let dx,frame,moving;if(u<.4){dx=reach*(1-u/.4);frame=u<.12?3:4;moving=u>.17;}else if(u<.74){dx=-25*Math.sin((u-.4)/.34*Math.PI);frame=1;moving=true;}else{dx=reach*((u-.74)/.26);frame=2;moving=true;}
  const side=player.skin==='matu'||player.skin==='yeutu'?-1:1;return {dx,dy:Math.sin(u*Math.PI*2)*12*side,tilt:u<.16?.065:Math.sin(u*Math.PI*2)*.025,frame,moving,alpha:1};
 }
 function finisherCandidate(state,seen,viewedId,wallTime){const matches=state.rounds?.at(-1)?.matches||[],fresh=matches.filter(m=>m.b&&m.winner&&m.finishedAt&&!seen.has(m.id)&&wallTime-m.finishedAt>=0&&wallTime-m.finishedAt<1800);return fresh.find(m=>m.id===viewedId)||fresh.find(m=>matches.length===1)||(!viewedId?fresh[0]:null)||null;}
 globalThis.LUAN_VO_MOTION=Object.freeze({pose,finisherCandidate});
})();
