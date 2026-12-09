// V13.20: quality decisions on the overlay only. Server stats and awards are untouched.
const liveRenderDirector={
 last:0,drawBegin:0,drawMs:0,bad:0,good:0,tier:0,fps:45,frames:0,sampleAt:0,measuredFps:0,previousFinished:0,sampledFinish:0,
 begin(now,count,boss=false,mode='auto'){
  const participants=Math.max(0,Number(count)||0),crowded=participants>=35;
  const setting=['auto','smooth','quality'].includes(mode)?mode:'auto';
  this.tier=setting==='smooth'?2:setting==='quality'?0:this.tier;
  const base=setting==='smooth'?30:setting==='quality'?45:boss&&crowded?30:participants>=50?30:45;
  // Sample completed renders only, not skipped RAF callbacks. Keep the simulation clock unchanged.
  this.fps=this.tier>=2?24:this.tier===1?Math.min(base,30):base;
  if(this.last&&now-this.last<1000/this.fps-1)return false;
  if(setting==='auto'&&this.previousFinished!==this.sampledFinish){
   this.sampledFinish=this.previousFinished;
   const budget=1000/this.fps;
   if(this.drawMs>budget*.72){this.bad++;this.good=0;}
   else if(this.drawMs<budget*.43){this.good++;this.bad=Math.max(0,this.bad-1);}
   else{this.bad=Math.max(0,this.bad-1);this.good=0;}
   if(this.bad>=15){this.tier=Math.min(2,this.tier+1);this.bad=0;this.good=0;}
   if(this.good>=180){this.tier=Math.max(0,this.tier-1);this.good=0;this.bad=0;}
  }
  this.fps=this.tier>=2?24:this.tier===1?Math.min(base,30):base;
  this.last=now;this.drawBegin=typeof performance!=='undefined'?performance.now():now;
  this.frames++;
  if(!this.sampleAt)this.sampleAt=now;
  if(now-this.sampleAt>=3000){this.measuredFps=Math.round(this.frames*1000/(now-this.sampleAt));this.frames=0;this.sampleAt=now;}
  return true;
 },
 end(){this.previousFinished++;const t=typeof performance!=='undefined'?performance.now():this.drawBegin;const ms=Math.max(0,t-this.drawBegin);this.drawMs=this.drawMs?this.drawMs*.83+ms*.17:ms;},
 status(players=0){return {fps:this.measuredFps,drawMs:+this.drawMs.toFixed(1),target:this.fps,quality:this.tier,players:Math.max(0,Number(players)||0)};},
 effects(){return this.tier===0?1:this.tier===1?.65:.30;}
};
// Abyss has its own canvas; cap its render rate without changing server ticks.
function ultraAbyssFrameDue(now,last,count,mode='auto'){
 const fps=mode==='smooth'?24:mode==='quality'?45:count>=35?30:45;
 return !last||now-last>=1000/fps-1;
}
const liveSkillDemo={kind:0,until:0,started:0};
function beginLiveSkillDemo(kind,now=performance.now()){
 liveSkillDemo.kind=Math.max(0,Math.min(3,Math.floor(Number(kind)||0)));liveSkillDemo.started=now;liveSkillDemo.until=now+2200;
}
function drawLiveSkillDemo(ctx,now){
 if(now>=liveSkillDemo.until)return;
 const age=now-liveSkillDemo.started,phase=Math.min(1,age/2200),kind=liveSkillDemo.kind;
 ctx.save();ctx.globalAlpha=Math.max(0,Math.min(1,age/170,(2200-age)/410));
 const x=540,y=1020,size=175+Math.sin(phase*Math.PI)*100;
 if(typeof drawClassImpactFrame==='function')drawClassImpactFrame(ctx,kind,age<600?0:age<1200?1:3+Math.min(2,Math.floor((age-1200)/333)),x,y,size,1);
 else{ctx.strokeStyle=['#91e9ff','#ffe29c','#f595ff','#ffb57f'][kind];ctx.lineWidth=7;ctx.beginPath();ctx.arc(x,y,size*.5,0,Math.PI*2);ctx.stroke();}
 ctx.fillStyle='#ffe4ad';ctx.strokeStyle='#08101a';ctx.lineWidth=5;ctx.font='800 26px "TienMon VN",sans-serif';ctx.textAlign='center';ctx.strokeText('THỬ KỸ NĂNG · KHÔNG THƯỞNG',540,1170);ctx.fillText('THỬ KỸ NĂNG · KHÔNG THƯỞNG',540,1170);ctx.restore();
}
