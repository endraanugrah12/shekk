// V13.25 procedural Canvas lightning. No image loads, no per-frame blur.
(()=>{
const colors=['#52ff9a','#42cfff','#c47aff','#ffd34f','#ff653e','#a2efff','#9074ff','#ffba45','#df55f6','#ffe68a'];
const profiles=[ [1,1.7,0.7],[1,2.1,1],[2,2.2,1.3],[2,2.5,.8],[2,2.7,1.5],[2,2.3,1.1],[3,3,1.9],[3,3.4,1.2],[3,3.6,2],[4,3.8,1.7] ];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const reduced=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
const hash=(n)=>{let v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};
const seedOf=p=>{let h=0;for(const ch of String(p.id||p.name||'preview'))h=(Math.imul(h,31)+ch.charCodeAt(0))|0;return h%10007;};
function stroke(c,pts,col,alpha,mode,front){
 c.beginPath();for(let i=0;i<pts.length;i+=2){if(i===0)c.moveTo(pts[i],pts[i+1]);else c.lineTo(pts[i],pts[i+1]);}
 c.lineCap='round';c.lineJoin='round';
 if(mode!=='low'){c.globalAlpha=alpha*.13;c.strokeStyle=col;c.lineWidth=7;c.stroke();}
 c.globalAlpha=alpha*(front?.48:.38);c.strokeStyle=col;c.lineWidth=mode==='low'?2.6:3.4;c.stroke();
 c.globalAlpha=alpha*.92;c.strokeStyle='#fff9ff';c.lineWidth=mode==='low'?.85:1.2;c.stroke();
}
// V13.25: depth-split helical arcs and continuous travelling sparks.
function render(c,l,t,seed,mode,front,alpha,strike,meditate){
 const [base,speed,jag]=profiles[l-1],n=mode==='low'?1:mode==='high'?Math.min(4,base+1):Math.min(2,base),hz=mode==='low'?8:mode==='high'?24:12;
 const tick=Math.floor(t*hz),mix=t*hz-tick,steps=mode==='low'?16:mode==='high'?36:24;
 const noise=k=>((1-mix)*hash(seed+k+tick*37)+mix*hash(seed+k+(tick+1)*37)-.5);
 const motion=meditate?.65:1;
 for(let k=0;k<n;k++){
  const direction=k%2?-1:1,phase=t*speed*motion*direction+seed*.012+k*Math.PI;
  const col=l===10?['#ffe58a','#93eaff','#d3a3ff','#fff1bb'][k%4]:l===9&&k%2?'#ff637f':colors[l-1];
  const pts=[],depth=[]; const turns=1.1+l*.065;
  for(let j=0;j<=steps;j++){
   const q=j/steps,a=phase+direction*q*Math.PI*2*turns,z=Math.sin(a);
   const r=(meditate?39:47)+4*Math.sin(q*Math.PI)+noise(k*97+j*11)*6*jag;
   pts.push([Math.cos(a)*r,38-q*76+z*7+noise(k*131+j*17)*4*jag]);depth.push(z);
  }
  const opacity=alpha*(front?1:.61)*(.84+.16*Math.sin(phase)**2);
  // Split at interpolated depth crossings so both passes meet exactly.
  let part=[];
  const visible=z=>(z>=0)===front;
  function flush(){if(part.length>=4)stroke(c,part,col,opacity,mode,front);part=[];}
  for(let j=0;j<steps;j++){
   const p=pts[j],q=pts[j+1],v=visible(depth[j]),w=visible(depth[j+1]);
   if(v&&!part.length)part.push(...p);
   if(v===w){if(v)part.push(...q);continue;}
   const f=depth[j]/(depth[j]-depth[j+1]),cross=[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f];
   if(v){part.push(...cross);flush();}else part.push(...cross,...q);
  }flush();
  if(mode!=='low'&&l>=3){for(let b=0;b<(mode==='high'?2:1);b++){
   const j=Math.min(steps-1,Math.floor((.25+b*.4)*steps));if(!visible(depth[j]))continue;
   const [x,y]=pts[j],sign=x<0?-1:1;stroke(c,[x,y,x+sign*5,y-5,x+sign*8,y-10],col,opacity*.55,mode,front);
  }}
  // Sparks interpolate along exactly the same polyline, including back passes.
  const count=mode==='low'?1:mode==='high'?4:2;
  for(let m=0;m<count;m++){
   const u=((t*(.44+.025*l)*(meditate?.65:1)+m/count+k*.23)%1+1)%1*steps;
   const j=Math.min(steps-1,Math.floor(u)),f=u-j,z=depth[j]+(depth[j+1]-depth[j])*f;
   if(!visible(z))continue;
   const x=pts[j][0]+(pts[j+1][0]-pts[j][0])*f,y=pts[j][1]+(pts[j+1][1]-pts[j][1])*f;
   c.globalAlpha=opacity*.28;c.fillStyle=col;c.beginPath();c.arc(x,y,mode==='low'?2.4:4.1,0,Math.PI*2);c.fill();
   c.globalAlpha=opacity*.9;c.fillStyle=col;c.beginPath();c.arc(x,y,2.1,0,Math.PI*2);c.fill();
   c.globalAlpha=opacity;c.fillStyle='#fff9ef';c.beginPath();c.arc(x,y,1,0,Math.PI*2);c.fill();
  }
 }
}
function draw(c,p,x,y,s,layer){
 if(layer==='front')globalThis.SECT_TINHLINH_ART?.draw(c,p,x,y,s);
 const l=globalThis.SECT_HAOQUANG?.level(p);if(!l||p.auraEnabled===false||!Number.isFinite(s)||s<=0)return;
 const cfg=typeof settings!=='undefined'?settings:{},tier=typeof liveRenderDirector!=='undefined'?liveRenderDirector.tier:0;
 if(cfg.auraEnabled===false)return;
 const mode=tier>=2||p._renderSimple?'low':tier>=1&&cfg.auraMode==='high'?'balanced':cfg.auraMode||'balanced';
 const now=performance.now(),t=reduced?.matches?0:now/1000,seed=seedOf(p);
 const attack=Number(p.attackUntil)>now&&Number.isFinite(p.attackStart),recent=Number(p.lastAttackAt)>0&&Date.now()-Number(p.lastAttackAt)>=0&&Date.now()-Number(p.lastAttackAt)<250;
 const strike=reduced?.matches?0:attack?Math.sin(Math.PI*clamp((now-p.attackStart)/Math.max(1,p.attackUntil-p.attackStart),0,1)):recent?.65:0;
 const upgrade=reduced?.matches?0:clamp((Number(p._auraUpgradeUntil||0)-now)/2000,0,1);
 const med=p.state==='sit'||p.state==='sitting'||p.state==='meditating';
 const size=clamp(Number(cfg.auraSize)||100,50,110)/100,opacity=clamp(Number(cfg.auraOpacity)||100,10,100)/100;
 const scale=s*size*(.82+l*.017)*(1+.06*strike+.10*upgrade)*(med?.94:1);
 const alpha=c.globalAlpha*opacity*clamp((mode==='low'?.72:mode==='high'?.97:.88)*(1+.13*strike+.15*upgrade),0,1);
 c.save();try{c.translate(x,y-92*s);c.scale(scale,scale);c.beginPath();c.rect(-66,-47,132,94);c.clip();render(c,l,t,seed,mode,layer==='front',alpha,strike,med);}finally{c.restore();}
}
function icon(c,l,x,y,size){if(!l)return;c.save();try{c.translate(x,y);c.scale(size/136,size/136);render(c,l,reduced?.matches?0:performance.now()/1000,17,'balanced',false,c.globalAlpha*.65,0,false);render(c,l,reduced?.matches?0:performance.now()/1000,17,'balanced',true,c.globalAlpha,0,false);}finally{c.restore();}}
globalThis.SECT_HAOQUANG_ART={draw,icon};
})();
