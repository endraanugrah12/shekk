// Direct courtyard breakthrough, no image files or separate scene.
let directBreakthrough=null,directVoice=null,directVoiceTimer=0;
function showDirectBreakthrough(event){directBreakthrough={...event,until:Date.now()+5000,start:performance.now()};playDirectBreakthroughSound();}
function stopDirectBreakthroughVoice(){if(typeof liveVoiceQueue!=='undefined')liveVoiceQueue.cancel(meta=>meta.tag==='breakthrough');}
function playDirectBreakthroughVoice(event){if(!settings.breakthroughVoice||!event.url||event.expiresAt<=Date.now())return;queueTTS(event.url,null,{...event,tag:'breakthrough',maxSeconds:5,voiceKey:'breakthrough:'+event.id+':'+event.expiresAt});}

function drawDirectBreakthrough(ctx,people,now){
 people=[...people];drawSmallTiers(ctx,people,now);
 const e=directBreakthrough;if(!e||Date.now()>=e.until){directBreakthrough=null;return;}
 if(sectCombat.active)return;
 const list=[...people],v=list.find(v=>v.id===e.id);if(!v)return;
 const leaders=sectTop(list),i=leaders.findIndex(p=>p.id===v.id),places=[[.5,.566],[.29,.546],[.115,.568],[.71,.546],[.885,.568]],x=v.mainTarget?v.x:i>=0?places[i][0]*1080:v.x,y=v.mainTarget?v.y:i>=0?places[i][1]*1920:v.y;
 if(!Number.isFinite(x)||!Number.isFinite(y))return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches||people.length>=35||(typeof liveRenderDirector!=='undefined'&&liveRenderDirector.tier>=1),age=now-e.start;ctx.save();
 const color=sectRealmColor(e.tuvi),progress=Math.min(1,age/5000),fade=Math.min(1,(5000-age)/650);
 ctx.globalAlpha=fade;
 drawAscensionAura(ctx,x,y,age,color,reduced,fade);
 drawAscensionSequence(ctx,x,y,age,color,reduced,fade);
 const glow=ctx.createRadialGradient(x,y-85,8,x,y-85,150);glow.addColorStop(0,'#ffeab155');glow.addColorStop(.55,color+'35');glow.addColorStop(1,color+'00');ctx.fillStyle=glow;ctx.fillRect(x-170,y-250,340,340);
 // Three rotating spirit rings remain under the character's feet.
 ctx.save();ctx.translate(x,y-8);ctx.scale(1,.32);for(let ring=0;ring<3;ring++){const radius=62+ring*25;ctx.strokeStyle=ring===1?color:'#ffe5a0';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,0,radius,radius,0,0,Math.PI*2);ctx.stroke();if(!reduced){for(let mark=0;mark<8;mark++){const angle=mark*Math.PI/4+age/1700*(ring%2?-1:1);ctx.save();ctx.rotate(angle);ctx.fillStyle='#ffe8a9';ctx.fillRect(radius-3,-5,6,10);ctx.restore();}}}ctx.restore();
 if(!reduced&&age>=900&&age<2850){ctx.save();const strike=Math.floor((age-900)/650),strikeAge=(age-900)%650,branch=strike*7+Math.floor(strikeAge/65),startY=Math.max(430,y-620),reach=Math.min(1,strikeAge/160);ctx.globalAlpha=fade*Math.max(.03,1-strikeAge/650);ctx.beginPath();ctx.rect(x-150,startY-10,300,Math.max(0,(y-startY+20)*reach));ctx.clip();ctx.shadowColor='#b8dfff';ctx.shadowBlur=0;ctx.lineJoin='round';
 for(let bolt=0;bolt<3;bolt++){const offset=(bolt-1)*42;for(let layer=0;layer<2;layer++){ctx.strokeStyle=layer?'#eff8ff':color;ctx.lineWidth=layer?2:6;ctx.beginPath();ctx.moveTo(x+offset,startY);for(let j=1;j<=10;j++){const yy=startY+(y-65-startY)*j/10,xx=x+offset*(1-j/10)+Math.sin(j*7.31+branch+bolt)*18;ctx.lineTo(xx,yy);if(j===5||j===7){ctx.lineTo(xx+Math.sin(j+bolt)*35,yy-20);ctx.moveTo(xx,yy);}}ctx.stroke();}}ctx.restore();
 }
 ctx.shadowBlur=0;ctx.globalAlpha=fade;
 if(!reduced){for(let j=0;j<18;j++){const phase=(age/2200+j/18)%1,angle=j*2.399+age/3200,rad=35+phase*110;ctx.globalAlpha=fade*(1-phase);ctx.fillStyle=j%3?color:'#ffe8a5';ctx.beginPath();ctx.arc(x+Math.cos(angle)*rad,y-20-phase*210,1.5+(j%3),0,Math.PI*2);ctx.fill();}
 const pulse=(age%1100)/1100;ctx.globalAlpha=fade*(1-pulse)*.55;ctx.strokeStyle='#ffe8a5';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x,y-8,60+pulse*110,18+pulse*32,0,0,Math.PI*2);ctx.stroke();}
 ctx.restore();
 const scale=v.mainScale||(i>=0?[.86,.65,.63,.65,.63][i]:.4);
 const nameY=y-directAscensionLift(v)-273*scale-22;if(nameY<670||nameY>835)drawCameraGoldName(ctx,e.name,x,nameY,Math.max(180,260*scale));
 drawBreakthroughTicker(ctx,e,now);
}

let directSoundNodes=[],directThunderBuffer=null;
function stopDirectBreakthroughSound(){for(const n of directSoundNodes){try{n.stop();}catch{}try{n.disconnect();}catch{}}directSoundNodes=[];}
function playDirectBreakthroughSound(){
 stopDirectBreakthroughSound();
 const options=typeof settings!=='undefined'?settings:{};
 if(options.breakthroughSound===false||typeof AC==='undefined'||!AC||AC.state!=='running'||(typeof muted!=='undefined'&&muted))return;
 const volume=Math.max(0,Math.min(100,Number(options.breakthroughVolume??70)))/100;if(!volume)return;
 const t=AC.currentTime,bus=AC.createGain();bus.gain.value=volume*.55;bus.connect(typeof sfx!=='undefined'&&sfx?sfx:master);
 if(!directThunderBuffer||directThunderBuffer.sampleRate!==AC.sampleRate){directThunderBuffer=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const data=directThunderBuffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;}
 for(let strike=0;strike<3;strike++){
  const at=t+.9+strike*.65;
  for(const [cutoff,peak,decay] of [[1800,.65,.16],[190,1.1,.85]]){const noise=AC.createBufferSource(),filter=AC.createBiquadFilter(),gain=AC.createGain();noise.buffer=directThunderBuffer;filter.type='lowpass';filter.frequency.value=cutoff;gain.gain.setValueAtTime(.0001,at);gain.gain.linearRampToValueAtTime(peak,at+.012);gain.gain.exponentialRampToValueAtTime(.0001,at+decay);noise.connect(filter);filter.connect(gain);gain.connect(bus);noise.start(at);noise.stop(at+decay+.04);noise.onended=()=>{noise.disconnect();filter.disconnect();gain.disconnect();};directSoundNodes.push(noise);}
  const rumble=AC.createOscillator(),gain=AC.createGain();rumble.frequency.setValueAtTime(95,at);rumble.frequency.exponentialRampToValueAtTime(32,at+.6);gain.gain.setValueAtTime(.25,at);gain.gain.exponentialRampToValueAtTime(.0001,at+.7);rumble.connect(gain);gain.connect(bus);rumble.start(at);rumble.stop(at+.72);rumble.onended=()=>{rumble.disconnect();gain.disconnect();};directSoundNodes.push(rumble);
 }
 for(const [j,freq] of [523.25,659.25,783.99,1046.5].entries()){const at=t+2.8+j*.07,osc=AC.createOscillator(),gain=AC.createGain();osc.type='sine';osc.frequency.value=freq;gain.gain.setValueAtTime(.0001,at);gain.gain.linearRampToValueAtTime(.14,at+.025);gain.gain.exponentialRampToValueAtTime(.0001,at+1.2);osc.connect(gain);gain.connect(bus);osc.start(at);osc.stop(at+1.25);osc.onended=()=>{osc.disconnect();gain.disconnect();if(j===3)bus.disconnect();};directSoundNodes.push(osc);}
}

function drawBreakthroughTicker(ctx,event,now){
 const x=80,y=700,w=920,h=100;ctx.save();
 const bg=ctx.createLinearGradient(x,y,x,y+h);bg.addColorStop(0,'#3b204af0');bg.addColorStop(1,'#21152ef0');ctx.fillStyle=bg;ctx.strokeStyle='#d7b764';ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(x,y,w,h,15);ctx.fill();ctx.stroke();
 const age=now-event.start,title=age<900?'TỤ LINH KẾT ẤN':age<2800?'LÔI KIẾP TẨY TỦY':age<4200?'KHAI THIÊN PHI THĂNG':'ĐỘT PHÁ THÀNH CÔNG';sectBoardText(ctx,title,540,y+35,w-35,0,25,'center');sectBoardText(ctx,event.name+' · '+sectRealmLabel(event.tuvi),540,y+75,w-35,0,29,'center');const wings=SECT_WINGS.level(event.tuvi),before=SECT_WINGS.level(event.previousTuvi??event.tuvi);
 if(wings>before)sectBoardText(ctx,(SECT_WINGS.meta(wings)?.name||'Nhận linh dực')+' '+wings+'★ · +'+SECT_WINGS.bonus(event.tuvi)+' sát thương',540,y+h+30,w-35,0,25,'center');ctx.restore();
}

function directAscensionLift(v){
 if(!directBreakthrough||directBreakthrough.id!==v.id||Date.now()>=directBreakthrough.until||sectCombat.active||matchMedia('(prefers-reduced-motion: reduce)').matches)return 0;
 const age=performance.now()-directBreakthrough.start,p=Math.max(0,Math.min(1,(age-900)/1500)),exit=Math.max(0,Math.min(1,(5000-age)/800));return (v.mainLeader?120:90)*p*p*(3-2*p)*(exit*exit*(3-2*exit));
}
function drawAscensionAura(ctx,x,y,age,color,reduced,fade){
 const grow=Math.min(1,age/850),rise=reduced?0:Math.min(1,age/2500),top=Math.max(590,y-600);ctx.save();ctx.globalAlpha=fade;
 // Celestial light column, locally contained around the ascending cultivator.
 const beam=ctx.createLinearGradient(x-95,0,x+95,0);beam.addColorStop(0,'#fff2bb00');beam.addColorStop(.35,'#ffe9b324');beam.addColorStop(.5,'#fff9e450');beam.addColorStop(.65,color+'24');beam.addColorStop(1,'#fff2bb00');ctx.fillStyle=beam;ctx.fillRect(x-95,top,190,y-top);
 if(!reduced){for(let j=0;j<9;j++){const a=j*2.399+age/2400,xx=x+Math.cos(a)*70;ctx.globalAlpha=fade*.2;ctx.strokeStyle=j%2?color:'#fff1bd';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(xx,y-20);ctx.lineTo(x+Math.cos(a+.3)*45,top+Math.sin(a)*28);ctx.stroke();}}
 // Blooming golden lotus and rotating geometric cultivation formation.
 ctx.globalAlpha=fade;ctx.save();ctx.translate(x,y-12);ctx.scale(grow,.36*grow);ctx.rotate(reduced?0:age/8000);
 for(let j=0;j<(reduced?6:12);j++){ctx.save();ctx.rotate(j*Math.PI/(reduced?3:6));const petal=ctx.createLinearGradient(0,-135,0,0);petal.addColorStop(0,'#ffe9a511');petal.addColorStop(.6,'#ffd86577');petal.addColorStop(1,'#fff2bd22');ctx.fillStyle=petal;ctx.strokeStyle='#f3ce78aa';ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(0,-73,23,67,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore();}
 ctx.strokeStyle='#ffe5a0';ctx.lineWidth=2;for(let layer=0;layer<2;layer++){ctx.beginPath();for(let j=0;j<=6;j++){const angle=j*Math.PI/3+layer*Math.PI/6,xx=Math.cos(angle)*155,yy=Math.sin(angle)*155;if(j===0)ctx.moveTo(xx,yy);else ctx.lineTo(xx,yy);}ctx.stroke();}ctx.restore();
 // Wisps gather at the base instead of obscuring the sprite or name.
 for(let j=0;j<(reduced?2:5);j++){const a=j*2.399+(reduced?0:age/4500),xx=x+Math.cos(a)*105,yy=y+Math.sin(a)*17-8;const mist=ctx.createRadialGradient(xx,yy,3,xx,yy,55);mist.addColorStop(0,'#f8eafa33');mist.addColorStop(1,'#eedbff00');ctx.fillStyle=mist;ctx.fillRect(xx-55,yy-55,110,110);}
 if(!reduced){for(let j=0;j<24;j++){const phase=(age/2900+j/24)%1,angle=j*2.399+age/850,radius=35+phase*70;ctx.globalAlpha=fade*Math.sin(phase*Math.PI)*.75;ctx.fillStyle=j%3?color:'#fff2a8';ctx.beginPath();ctx.arc(x+Math.cos(angle)*radius,y-25-phase*(260+rise*100),j%4===0?3:1.6,0,Math.PI*2);ctx.fill();}}
 if(age>2700){const t=Math.min(1,(age-2700)/1500);ctx.globalAlpha=fade*(1-t)*.6;ctx.strokeStyle='#fff1b8';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(x,y-15,90+t*150,30+t*50,0,0,Math.PI*2);ctx.stroke();}
 ctx.restore();
}

let smallTierEffects=[],smallTierChimeAt=-10000;
function showSmallTier(event){
 if(sectCombat.active)return;const now=performance.now();smallTierEffects=smallTierEffects.filter(e=>e.id!==event.id&&now-e.start<e.duration);if(smallTierEffects.length>=4)smallTierEffects.shift();smallTierEffects.push({...event,start:now,duration:event.tier===10?1500:1000});
 if(now-smallTierChimeAt<600)return;smallTierChimeAt=now;const options=typeof settings!=='undefined'?settings:{};
 if(options.breakthroughSound===false||typeof AC==='undefined'||!AC||AC.state!=='running'||(typeof muted!=='undefined'&&muted))return;
 const osc=AC.createOscillator(),gain=AC.createGain(),at=AC.currentTime;osc.frequency.value=event.tier===10?1046.5:783.99;gain.gain.setValueAtTime(.0001,at);gain.gain.linearRampToValueAtTime(.055*Math.max(0,Math.min(100,Number(options.breakthroughVolume??70)))/100,at+.025);gain.gain.exponentialRampToValueAtTime(.0001,at+.4);osc.connect(gain);gain.connect(typeof sfx!=='undefined'&&sfx?sfx:master);osc.start(at);osc.stop(at+.45);osc.onended=()=>{osc.disconnect();gain.disconnect();};
}
function drawSmallTiers(ctx,people,now){
 smallTierEffects=smallTierEffects.filter(e=>now-e.start<e.duration);if(sectCombat.active)return;
 const top=sectTop(people),places=[[.5,.566],[.29,.546],[.115,.568],[.71,.546],[.885,.568]],reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 for(const e of smallTierEffects){const v=people.find(v=>v.id===e.id);if(!v)continue;const i=top.findIndex(v=>v.id===e.id),x=v.mainTarget?v.x:i>=0?places[i][0]*1080:v.x,y=v.mainTarget?v.y:i>=0?places[i][1]*1920:v.y;if(!Number.isFinite(x)||!Number.isFinite(y))continue;
 const p=(now-e.start)/e.duration,alpha=Math.min(1,(1-p)*3),color=e.tier===10?'#ffe29b':sectRealmColor(e.tuvi);ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle=color;ctx.lineWidth=e.tier===10?3:2;ctx.beginPath();ctx.ellipse(x,y-5,45+(reduced?0:p*35),14+(reduced?0:p*10),0,0,Math.PI*2);ctx.stroke();
 if(!reduced){for(let j=0;j<8;j++){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x+Math.sin(j*2.399+p)*45,y-p*90-j*4,2,0,Math.PI*2);ctx.fill();}}
 ctx.font='800 20px "TienMon VN",sans-serif';ctx.textAlign='center';ctx.strokeStyle='#1b1029';ctx.lineWidth=4;ctx.fillStyle=color;const label=e.tier===10?'Đại viên mãn · Tầng 10':'Tầng '+e.tier+' ↑',yy=y-(i>=0?240*[.86,.65,.63,.65,.63][i]:150)-(reduced?0:p*18);ctx.strokeText(label,x,yy,280);ctx.fillText(label,x,yy,280);ctx.restore();}
}

function drawAscensionSequence(c,x,y,age,color,reduced,fade){
 c.save();c.globalAlpha*=fade;
 // Gathering: particles spiral inward before the first lightning strike.
 if(!reduced&&age<900){const k=Math.max(0,age/900);c.fillStyle='#fff0b6';c.strokeStyle=color;c.lineWidth=1.3;for(let j=0;j<16;j++){const a=j*2.399+k*2.8,r=140*(1-k)+18,px=x+Math.cos(a)*r,py=y-60+Math.sin(a)*r*.4;c.globalAlpha=fade*(.3+.5*k);c.beginPath();c.moveTo(px,py);c.lineTo(x+Math.cos(a+.12)*(r+12),y-60+Math.sin(a+.12)*(r+12)*.4);c.stroke();c.beginPath();c.arc(px,py,1.7,0,Math.PI*2);c.fill();}}
 // A celestial gate opens behind the ascension. It stays local and translucent.
 if(age>=2800&&age<4450){const k=Math.max(0,Math.min(1,(age-2800)/550)),f=Math.max(0,Math.min(1,(4450-age)/450));c.globalAlpha=fade*f*.55;c.strokeStyle='#ffe4a1';c.lineWidth=3;c.save();c.translate(x,y-190);c.scale(k,1);for(let i=0;i<2;i++){c.beginPath();c.ellipse(0,0,68+i*12,135+i*13,0,0,Math.PI*2);c.stroke();}if(!reduced){for(let j=0;j<10;j++){const a=j*Math.PI/5+age/5000;c.save();c.translate(Math.cos(a)*80,Math.sin(a)*148);c.rotate(a);c.fillStyle=j%2?color:'#fff0b6';c.fillRect(-2,-5,4,10);c.restore();}}c.restore();}
 // Three outward shockwaves signal completion; no full-screen white flash.
 if(!reduced&&age>=3000){for(let j=0;j<3;j++){const k=(age-3000-j*230)/1100;if(k<0||k>1)continue;c.globalAlpha=fade*(1-k)*.55;c.strokeStyle=j%2?color:'#ffe8ac';c.lineWidth=2.5-k;c.beginPath();c.ellipse(x,y-6,48+k*165,15+k*48,0,0,Math.PI*2);c.stroke();}}
 c.restore();
}
