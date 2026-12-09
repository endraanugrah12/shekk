// Procedural art follows the actual actor position. Five seconds, bounded work, no images/audio.
const encounterActorEffects=new Map();
function startEncounterActorEffect(event){
 if(!event?.key)return;const id=event.id||'preview';encounterActorEffects.delete(id);
 encounterActorEffects.set(id,{...event,born:Date.now()});if(encounterActorEffects.size>4)encounterActorEffects.delete(encounterActorEffects.keys().next().value);
}
function drawEncounterActorEffects(c,actors,scene,total=0){
 const clock=Date.now(),reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 for(const [id,event]of encounterActorEffects){
  const elapsed=clock-event.born;if(elapsed<0||elapsed>=5000){encounterActorEffects.delete(id);continue;}if((event.scene||'main')!==scene)continue;
  const actor=actors.get(id)||(event.preview?{x:540,y:1430,scale:.4}:null);if(!actor||!Number.isFinite(actor.x)||!Number.isFinite(actor.y))continue;
  const scale=Math.max(.65,Math.min(1.4,(actor.scale||actor.mainScale||.4)/.5));
  drawEncounterActorArt(c,event,actor.x,actor.y,scale,elapsed/1000,reduced,total>35);
 }
}
function drawEncounterActorArt(c,event,x,y,scale,t,reduced=false,dense=false){
 const grade=event.grade?.id||'lam',color={lam:'#80e9ff',tim:'#d7a0ff',vang:'#ffe071'}[grade]||'#80e9ff',kind=event.kind||'spring',level={lam:1,tim:2,vang:3}[grade]||1,phase=reduced?0:t;
 c.save();c.translate(x,y-5);c.scale(scale,scale);c.globalAlpha=Math.max(0,Math.min(1,t*4,(5-t)*2));c.shadowBlur=0;c.strokeStyle=color;c.fillStyle=color;c.lineWidth=2;
 // Ground seal and outward ripples remain below the name and face.
 const rings=reduced?1:level;for(let i=0;i<rings;i++){const pulse=reduced?0:(phase*.65+i/rings)%1;c.globalAlpha*=.8;c.beginPath();c.ellipse(0,4,48+pulse*22,14+pulse*8,0,0,Math.PI*2);c.stroke();}
 c.globalAlpha=Math.max(0,Math.min(1,t*4,(5-t)*2));
 if(kind==='spring'){
  c.fillStyle=color+'22';c.beginPath();c.ellipse(0,3,48,15,0,0,Math.PI*2);c.fill();
  const count=reduced?3:dense?5:7+level*2;for(let i=0;i<count;i++){const angle=i/count*Math.PI*2+phase*.8,r=38+8*Math.sin(phase+i),lift=reduced?20:8+((phase*.5+i/count)%1)*65;c.beginPath();c.ellipse(Math.cos(angle)*r,-lift,2.5,6,0,0,Math.PI*2);c.fill();}
 }else if(kind==='stones'){
  const bob=reduced?0:Math.sin(phase*3)*4;c.save();c.translate(38,-28+bob);c.rotate(-.08);c.fillStyle='#263342';c.strokeStyle=color;c.lineWidth=2.5;c.beginPath();c.roundRect(-21,-17,42,33,5);c.fill();c.stroke();c.beginPath();c.moveTo(-21,-5);c.lineTo(21,-5);c.stroke();c.fillStyle=color;c.fillRect(-3,-8,6,9);
  for(let i=0;i<(dense?2:level+2);i++){const a=i*2.2+phase*1.4,px=Math.cos(a)*30,py=-30+Math.sin(a)*12;c.beginPath();c.moveTo(px,py-6);c.lineTo(px+4,py);c.lineTo(px,py+6);c.lineTo(px-4,py);c.closePath();c.fill();}c.restore();
 }else{
  const angle=reduced?-.5:phase*1.7,px=Math.cos(angle)*48,py=-68+Math.sin(angle)*12;c.save();c.translate(px,py);c.rotate(reduced?-.08:Math.sin(phase*2)*.12);c.fillStyle='#29263c';c.strokeStyle=color;c.lineWidth=2.5;c.beginPath();c.roundRect(-20,-23,40,46,4);c.fill();c.stroke();c.beginPath();c.moveTo(-12,-22);c.lineTo(-12,22);c.stroke();c.fillStyle=color;c.font='800 15px "TienMon VN",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('BÍ',3,0);c.restore();
 }
 if(!reduced){const n=dense?4:6+level*2;for(let i=0;i<n;i++){const a=i/n*Math.PI*2+phase*.5,r=54+6*Math.sin(i+phase),px=Math.cos(a)*r,py=-25+Math.sin(a)*20;c.fillStyle=color;c.fillRect(px-1,py-1,2,2);}}
 // Small label follows the effect and stays outside the character's face.
 c.font='800 14px "TienMon VN",sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineWidth=3;c.strokeStyle='#07101f';c.strokeText('Kỳ ngộ · '+(event.grade?.quality||'Lam'),0,35);c.fillStyle=color;c.fillText('Kỳ ngộ · '+(event.grade?.quality||'Lam'),0,35);c.restore();
}
