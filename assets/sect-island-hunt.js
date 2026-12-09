// Đảo Săn Boss — phần vẽ của overlay 9:16 (1080×1920).
// Bản đồ 4K 3840×2160 được nhìn qua một camera dọc: kéo chuột để di chuyển, lăn chuột / véo để phóng to,
// nhấp đúp để về Chánh Điện. Không ai chạm vào thì camera tự chuyển giữa các đảo đang có boss/đông người.
(()=>{
 const base=document.currentScript?.src||location.href,url=f=>new URL(f,base).href;
 const W=1080,H=1920;
 const mapImg=new Image();mapImg.src=url('shekk-10-islands-map.jpg');
 const bossAtlas=new Image();bossAtlas.src=url('ten-bosses.png');
 const wolfAtlas=new Image();wolfAtlas.src=url('abyss-wolf-sprite.png');
 let mapMod=null,cam=null;
 import(url('shekk-10-islands-map.js')).then(m=>{mapMod=m;}).catch(()=>{});
 const ISLAND_COLORS=['#d8b56a','#7fd0ff','#78e08a','#ff8a4d','#c58bff','#9fe8ff','#ff9fd0','#8fd0ff','#d09bff','#ffb06b'];
 const SHOT_MS=6500,MANUAL_HOLD_MS=12000;

 const view={round:-1,actors:new Map(),monsters:new Map(),floaters:[],slashes:[],hitSerial:0,attackSerials:new Map(),
  shot:{until:0,count:0,recent:[]},manualUntil:0,hintUntil:0,lastNow:0,state:null,bound:false};
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const active=()=>!!view.state&&view.state.phase==='active';

 function ensureCamera(){
  if(cam||!mapMod)return cam;
  // Canvas giả: camera chỉ cần kích thước; sự kiện chuột do module này tự gắn và chỉ chạy khi sự kiện đang mở.
  cam=new mapMod.ShekkMapCamera({width:W,height:H},{});
  return cam;
 }
 function update(state){
  if(!state)return;
  const entering=state.phase==='active'&&(view.round!==state.round||!view.state||view.state.phase!=='active');
  view.state=state;view.recvAt=performance.now();
  if(entering){
   view.round=state.round;view.actors.clear();view.monsters.clear();view.floaters.length=0;view.slashes.length=0;view.attackSerials.clear();
   view.hitSerial=0;view.shot={until:0,count:0,recent:[]};view.manualUntil=0;view.hintUntil=performance.now()+9000;
   if(cam){cam.focusCenter(.95);cam.x=cam.tx;cam.y=cam.ty;cam.zoom=cam.tz;}
  }
  const now=performance.now();
  for(const h of state.recentHits||[]){
   if(h.serial<=view.hitSerial)continue;view.hitSerial=h.serial;
   view.floaters.push({x:h.x,y:h.y,value:h.damage,critical:h.critical,boss:h.boss,t0:now});
  }
  if(view.floaters.length>60)view.floaters.splice(0,view.floaters.length-60);
 }

 // ---------- camera tự động ----------
 function islandScore(isl,players){
  const n=players.filter(p=>p.tier===isl.tier&&p.mode!=='dead').length;
  return (isl.boss?4:0)+n*.35+isl.monsters.length*.05+Math.random()*.8;
 }
 function pickShot(now){
  const s=view.state,shot=view.shot;shot.count++;shot.until=now+SHOT_MS;
  if(shot.count%4===0){cam.focusCenter(.95);shot.recent.push(0);if(shot.recent.length>3)shot.recent.shift();return;}
  const candidates=s.islands.filter(i=>!shot.recent.includes(i.tier));
  const list=(candidates.length?candidates:s.islands).map(i=>({i,score:islandScore(i,s.players)})).sort((a,b)=>b.score-a.score);
  const isl=list[0].i;shot.recent.push(isl.tier);if(shot.recent.length>3)shot.recent.shift();
  cam.focusIsland(isl.tier,1.25);
 }
 function stepCamera(now,dt){
  if(!ensureCamera())return false;
  if(now>=view.manualUntil&&now>=view.shot.until)pickShot(now);
  const manual=now<view.manualUntil,k=1-Math.exp(-dt/(manual?.1:.75));
  cam.x+=(cam.tx-cam.x)*k;cam.y+=(cam.ty-cam.y)*k;cam.zoom+=(cam.tz-cam.zoom)*k;
  return true;
 }

 // ---------- điều khiển chuột / cảm ứng ----------
 function bind(canvas){
  if(view.bound||!canvas?.addEventListener)return;view.bound=true;
  const pts=new Map();let lastPinch=0;
  const scaleOf=()=>{const r=canvas.getBoundingClientRect();return {r,k:W/(r.width||W)};};
  const manual=()=>{view.manualUntil=performance.now()+MANUAL_HOLD_MS;view.hintUntil=view.manualUntil;};
  canvas.addEventListener('pointerdown',e=>{
   if(!active()||!ensureCamera())return;
   canvas.setPointerCapture?.(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});lastPinch=0;manual();canvas.style.cursor='grabbing';
  });
  canvas.addEventListener('pointermove',e=>{
   const p=pts.get(e.pointerId);if(!p||!active()||!cam)return;
   const {r,k}=scaleOf();
   if(pts.size===1)cam.panBy((e.clientX-p.x)*k,(e.clientY-p.y)*k);
   p.x=e.clientX;p.y=e.clientY;
   if(pts.size===2){const [a,b]=[...pts.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(lastPinch)cam.zoomAt(d/lastPinch,((a.x+b.x)/2-r.left)*k,((a.y+b.y)/2-r.top)*k);lastPinch=d;}
   manual();
  });
  const up=e=>{pts.delete(e.pointerId);lastPinch=0;canvas.style.cursor='';};
  canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
  canvas.addEventListener('wheel',e=>{
   if(!active()||!ensureCamera())return;e.preventDefault();
   const {r,k}=scaleOf();cam.zoomAt(e.deltaY>0?.9:1.11,(e.clientX-r.left)*k,(e.clientY-r.top)*k);manual();
  },{passive:false});
  canvas.addEventListener('dblclick',()=>{if(!active()||!ensureCamera())return;cam.focusCenter(.95);view.manualUntil=0;view.shot.until=performance.now()+SHOT_MS;});
 }

 // ---------- vẽ ----------
 function label(ctx,text,x,y,{size=22,color='#fff',stroke='#101528',width=0,weight=800}={}){
  ctx.save();ctx.font=`${weight} ${size}px "TienMon VN",sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
  ctx.lineWidth=Math.max(3,size/5);ctx.strokeStyle=stroke;ctx.fillStyle=color;
  if(width){ctx.strokeText(text,x,y,width);ctx.fillText(text,x,y,width);}else{ctx.strokeText(text,x,y);ctx.fillText(text,x,y);}
  ctx.restore();
 }
 function bar(ctx,x,y,w,h,ratio,fill,back='rgba(8,10,22,.82)'){
  ctx.save();ctx.fillStyle=back;ctx.fillRect(x-w/2-1,y-1,w+2,h+2);ctx.fillStyle=fill;ctx.fillRect(x-w/2,y,w*clamp(ratio,0,1),h);
  ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=1;ctx.strokeRect(x-w/2-1,y-1,w+2,h+2);ctx.restore();
 }
 function drawMonster(ctx,m,sx,sy,z,now,flipSign){
  const st=view.monsters.get(m.id)||{flash:0};if(st.lastHit!==m.lastHit){st.lastHit=m.lastHit;st.flash=now;}view.monsters.set(m.id,st);
  const s=clamp(.55*z+.2,.5,1.1),cw=wolfAtlas.naturalWidth/8||192,ch=wolfAtlas.naturalHeight/4||256,dw=cw*.62*s,dh=ch*.62*s;
  ctx.save();ctx.fillStyle='rgba(9,10,24,.28)';ctx.beginPath();ctx.ellipse(sx,sy,dw*.4,dh*.1,0,0,Math.PI*2);ctx.fill();
  if(wolfAtlas.complete&&wolfAtlas.naturalWidth){
   const hit=now-st.flash<160,col=hit?3:Math.floor(now/140+m.id)%6,row=hit?2:0;
   ctx.translate(sx,sy);ctx.scale(flipSign,1);if(hit)ctx.filter='brightness(1.6)';
   ctx.drawImage(wolfAtlas,col*cw,row*ch,cw,ch,-dw/2,-dh*.93,dw,dh);
  }else{ctx.fillStyle='#8a3fb8';ctx.beginPath();ctx.arc(sx,sy-20,18*s,0,Math.PI*2);ctx.fill();}
  ctx.restore();
  bar(ctx,sx,sy-dh*.93-12,Math.max(46,70*s),6,m.hp/m.maxHp,'#ea659d');
 }
 function drawBoss(ctx,isl,sx,sy,z,now){
  const b=isl.boss,st=view.monsters.get('boss'+isl.tier)||{flash:0};if(st.lastHit!==b.lastHit){st.lastHit=b.lastHit;st.flash=now;}view.monsters.set('boss'+isl.tier,st);
  const idx=clamp(isl.tier-1,0,9),cw=bossAtlas.naturalWidth/5||396,ch=bossAtlas.naturalHeight/2||396,size=clamp(330*z,230,520),color=ISLAND_COLORS[idx];
  ctx.save();ctx.globalCompositeOperation='lighter';const g=ctx.createRadialGradient(sx,sy-size*.35,10,sx,sy-size*.35,size*.62);g.addColorStop(0,color+'66');g.addColorStop(1,color+'00');ctx.fillStyle=g;ctx.fillRect(sx-size,sy-size*1.1,size*2,size*1.4);ctx.restore();
  ctx.save();ctx.fillStyle='rgba(9,10,24,.35)';ctx.beginPath();ctx.ellipse(sx,sy,size*.34,size*.07,0,0,Math.PI*2);ctx.fill();
  if(bossAtlas.complete&&bossAtlas.naturalWidth){
   const bob=Math.sin(now/520+isl.tier)*size*.012;if(now-st.flash<150)ctx.filter='brightness(1.5)';
   ctx.drawImage(bossAtlas,(idx%5)*cw,Math.floor(idx/5)*ch,cw,ch,sx-size/2,sy-size*.93+bob,size,size);
  }
  ctx.restore();
  const w=clamp(size*.8,180,340);
  label(ctx,b.name,sx,sy-size-18,{size:clamp(26*z,22,34),color:'#ffd978',width:w+60});
  bar(ctx,sx,sy-size-2,w,12,b.hp/b.maxHp,'#f2455f');
 }
 function drawPlayer(ctx,p,a,sx,sy,z,now,hooks){
  const s=clamp(.3*z+.05,.26,.55),dead=p.mode==='dead';
  ctx.save();if(dead)ctx.globalAlpha=.35;
  const moving=a.moving&&!dead;
  if(hooks?.drawFighter&&hooks.drawFighter(ctx,p,sx,sy,s,now,moving,a.facing)){}
  else{ctx.fillStyle='#3a2a66';ctx.beginPath();ctx.arc(sx,sy-60*s*2,34*s*2,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#bd91fd';ctx.lineWidth=3;ctx.stroke();}
  ctx.restore();
  const top=sy-290*s;
  label(ctx,p.name||'Đạo hữu',sx,top-16,{size:clamp(19*z,16,24),color:p.demo?'#d7e5ff':'#fff0c4',width:170});
  bar(ctx,sx,top,clamp(110*z,80,130),6,p.hp/Math.max(1,p.maxHp),dead?'#555':'#4fe38a');
  if(dead)label(ctx,'Hồi sinh sau '+Math.max(0,Math.ceil(((p.respawnAt||0)-(view.state.serverNow+(now-view.recvAt)))/1000))+'s',sx,top+22,{size:16,color:'#ffb3b3'});
 }
 function drawIslandPlate(ctx,isl,sx,sy,z,players){
  const n=players.filter(p=>p.tier===isl.tier&&p.mode!=='dead').length,color=ISLAND_COLORS[clamp(isl.tier-1,0,9)];
  const y=sy+isl.ry*z+34*z;
  ctx.save();ctx.font='800 22px "TienMon VN",sans-serif';const text=`${isl.name} · ${n} người`,w=ctx.measureText(text).width+34;
  ctx.fillStyle='rgba(13,12,30,.78)';ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(sx-w/2,y-18,w,36,18);ctx.fill();ctx.stroke();ctx.restore();
  label(ctx,text,sx,y+1,{size:22,color,stroke:'#0d0c1e'});
  if(!isl.boss){const wait=isl.sinceBoss<view.state.config.bossEveryKills;label(ctx,wait?`Boss gọi sau ${Math.max(0,view.state.config.bossEveryKills-isl.sinceBoss)} quái`:'Boss sắp xuất hiện',sx,y+30,{size:17,color:'#dfe8ff',weight:700});}
 }
 function drawMinimap(ctx,state){
  const mw=300,mh=169,x=W-mw-24,y=150;
  ctx.save();ctx.fillStyle='rgba(8,9,22,.8)';ctx.strokeStyle='rgba(224,190,120,.8)';ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(x-6,y-6,mw+12,mh+12,12);ctx.fill();ctx.stroke();
  ctx.save();ctx.beginPath();ctx.roundRect(x,y,mw,mh,8);ctx.clip();
  if(mapImg.complete&&mapImg.naturalWidth)ctx.drawImage(mapImg,x,y,mw,mh);
  const fx=mw/mapMod.MAP_WIDTH,fy=mh/mapMod.MAP_HEIGHT;
  for(const i of state.islands){ctx.fillStyle=i.boss?'#ff4e6a':ISLAND_COLORS[clamp(i.tier-1,0,9)];ctx.beginPath();ctx.arc(x+i.x*fx,y+i.y*fy,i.boss?6:4,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#0d0c1e';ctx.lineWidth=1.5;ctx.stroke();}
  ctx.fillStyle='#ffffff';for(const p of state.players){if(p.mode==='dead')continue;ctx.fillRect(x+p.x*fx-1,y+p.y*fy-1,2.5,2.5);}
  if(cam){const vw=W/cam.zoom,vh=H/cam.zoom;ctx.strokeStyle='#ffe49a';ctx.lineWidth=2;ctx.strokeRect(x+(cam.x-vw/2)*fx,y+(cam.y-vh/2)*fy,vw*fx,vh*fy);}
  ctx.restore();ctx.restore();
 }
 function fmtClock(ms){const s=Math.max(0,Math.ceil(ms/1000));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');}
 function drawHud(ctx,state,now){
  const remain=state.endsAt-(state.serverNow+(now-view.recvAt));
  ctx.save();ctx.fillStyle='rgba(12,10,30,.82)';ctx.strokeStyle='#d9a3e8';ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(40,30,W-80,100,22);ctx.fill();ctx.stroke();ctx.restore();
  label(ctx,'🏝 ĐẢO SĂN BOSS',W/2-110,66,{size:44,color:'#ffe4ad'});
  label(ctx,fmtClock(remain),W/2+250,66,{size:46,color:'#fff'});
  label(ctx,`Quái hạ ${state.totalKills} · Boss hạ ${state.bossKills} · ${state.players.length}/${state.maxPlayers} đạo hữu`+(state.waitingCount?` · ${state.waitingCount} chờ`:''),W/2,106,{size:22,color:'#f6c9ff',weight:700});
  // Bảng xếp hạng nhỏ
  const top=[...state.players].filter(p=>p.earned>0).sort((a,b)=>b.earned-a.earned||b.kills-a.kills).slice(0,3);
  ctx.save();ctx.fillStyle='rgba(12,10,30,.8)';ctx.strokeStyle='rgba(193,118,238,.8)';ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(24,150,W-300-72,top.length?44+top.length*34:78,14);ctx.fill();ctx.stroke();ctx.restore();
  label(ctx,'⚔ TOP SĂN BOSS',24+(W-372)/2,172,{size:22,color:'#ffe9ab'});
  if(!top.length)label(ctx,'Chưa có ai',24+(W-372)/2,208,{size:20,color:'#c9c2e4',weight:600});
  top.forEach((p,i)=>{
   ctx.save();ctx.font='800 21px "TienMon VN",sans-serif';ctx.textBaseline='middle';ctx.fillStyle=['#ffc763','#d1dfff','#e2ad87'][i];ctx.fillText(`${i+1}.`,40,206+i*34);
   ctx.fillStyle='#fff';ctx.fillText(String(p.name||'').slice(0,16),70,206+i*34);ctx.textAlign='right';ctx.fillStyle='#baffdf';ctx.fillText('+'+p.earned.toLocaleString('vi-VN'),W-300-72+10,206+i*34);ctx.restore();
  });
  // Dòng sự kiện
  const feed=(state.feed||[]).slice(0,3);
  feed.forEach((line,i)=>label(ctx,line,W/2,H-150-i*34,{size:23,color:i?'#e6dcff':'#ffe4ad',weight:i?600:800,width:W-90}));
  if(now<view.hintUntil)label(ctx,'Kéo để di chuyển bản đồ · lăn chuột để phóng to · nhấp đúp để về Chánh Điện',W/2,H-60,{size:21,color:'#fff4cf',weight:700,width:W-60});
 }

 // hooks: {drawFighter(ctx,player,x,y,scale,now,moving,facing)->bool}
 function draw(ctx,now,hooks={}){
  const state=view.state;if(!state||state.phase!=='active'||!mapMod)return false;
  const dt=clamp((now-(view.lastNow||now))/1000,0,.1);view.lastNow=now;
  if(!stepCamera(now,dt))return false;
  ctx.clearRect(0,0,W,H);ctx.fillStyle='#0b1020';ctx.fillRect(0,0,W,H);
  if(mapImg.complete&&mapImg.naturalWidth)cam.drawMap(ctx,mapImg);
  const z=cam.zoom,toScreen=(x,y)=>cam.worldToScreen(x,y),visible=(p,m=260)=>p.x>-m&&p.x<W+m&&p.y>-m*1.6&&p.y<H+m;
  // diễn họa mượt vị trí đạo hữu giữa hai lần server cập nhật
  const k=1-Math.exp(-dt*11);
  for(const p of state.players){
   let a=view.actors.get(p.id);if(!a){a={x:p.x,y:p.y,facing:p.facing||1,moving:false};view.actors.set(p.id,a);}
   const dx=p.x-a.x,dy=p.y-a.y;a.moving=Math.hypot(dx,dy)>6;a.x+=dx*k;a.y+=dy*k;if(Math.abs(dx)>3)a.facing=dx>0?1:-1;else if(p.facing)a.facing=p.facing;
   if(view.attackSerials.get(p.id)!==p.attackSerial){const first=view.attackSerials.has(p.id);view.attackSerials.set(p.id,p.attackSerial);if(first&&p.attackTarget)view.slashes.push({from:p.id,x:p.attackTarget.x,y:p.attackTarget.y,t0:now,boss:p.attackTarget.boss});}
  }
  const drawables=[];
  for(const isl of state.islands){
   const sp=toScreen(isl.x,isl.y);
   for(const m of isl.monsters){const s=toScreen(m.x,m.y);if(visible(s))drawables.push({y:s.y,fn:()=>drawMonster(ctx,m,s.x,s.y,z,now,m.x>isl.x?-1:1)});}
   if(isl.boss){const s=toScreen(isl.boss.x,isl.boss.y);if(visible(s,380))drawables.push({y:s.y,fn:()=>drawBoss(ctx,isl,s.x,s.y,z,now)});}
   if(visible(sp,420))drawables.push({y:sp.y+9999,fn:()=>drawIslandPlate(ctx,isl,sp.x,sp.y,z,state.players)});
  }
  for(const p of state.players){const a=view.actors.get(p.id),s=toScreen(a.x,a.y);if(visible(s))drawables.push({y:s.y,fn:()=>drawPlayer(ctx,p,a,s.x,s.y,z,now,hooks)});}
  drawables.sort((a,b)=>a.y-b.y);for(const d of drawables)d.fn();
  // vệt chém
  for(let i=view.slashes.length-1;i>=0;i--){
   const sl=view.slashes[i],age=now-sl.t0;if(age>240){view.slashes.splice(i,1);continue;}
   const a=view.actors.get(sl.from);if(!a)continue;const from=toScreen(a.x,a.y),to=toScreen(sl.x,sl.y);
   ctx.save();ctx.globalAlpha=1-age/240;ctx.strokeStyle=sl.boss?'#ffd27a':'#d9b8ff';ctx.lineWidth=5*z+2;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(from.x,from.y-90*z);ctx.lineTo(to.x,to.y-70*z);ctx.stroke();ctx.restore();
  }
  // số sát thương
  for(let i=view.floaters.length-1;i>=0;i--){
   const f=view.floaters[i],age=(now-f.t0)/900;if(age>=1){view.floaters.splice(i,1);continue;}
   const s=toScreen(f.x,f.y);if(!visible(s))continue;
   ctx.save();ctx.globalAlpha=1-age*age;label(ctx,(f.critical?'💥 ':'')+Number(f.value).toLocaleString('vi-VN'),s.x,s.y-140*z-age*70,{size:f.boss?34:f.critical?30:24,color:f.boss?'#ffd978':f.critical?'#ff6a6a':'#ffffff'});ctx.restore();
  }
  drawMinimap(ctx,state);drawHud(ctx,state,now);
  return true;
 }
 globalThis.SECT_ISLAND_HUNT=Object.freeze({update,draw,bind,active,view});
})();
