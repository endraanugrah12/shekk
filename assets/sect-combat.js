// === SHEKK 4K (3840x2160) 10-ISLAND MAP & FREE ZOOM/PAN CAMERA ===
const shekk10IslandsMapImage=new Image();
shekk10IslandsMapImage.src=new URL('shekk-10-islands-map.jpg',document.currentScript?.src||location.href).href;
const SHEKK_MAP_W=3840,SHEKK_MAP_H=2160;
const SHEKK_CENTER_SANCTUARY={id:0,name:'Chánh Điện Tịnh Tâm',nx:0.500,ny:0.525,rx:0.185,ry:0.145};
const SHEKK_BOSS_ISLANDS=[
 {tier:1,bossName:'Huyền Thạch Hộ Vệ',islandName:'Đảo Thác Thủy Xa',nx:0.606,ny:0.919,bridge:{nx:0.592,ny:0.725}},
 {tier:2,bossName:'Lôi Đình Bạch Hổ',islandName:'Đảo Võ Đài Cổ',nx:0.361,ny:0.919,bridge:{nx:0.398,ny:0.725}},
 {tier:3,bossName:'Bích Lân Xà Vương',islandName:'Đảo Trúc Lâm Bích Đàm',nx:0.822,ny:0.330,bridge:{nx:0.735,ny:0.375}},
 {tier:4,bossName:'Xích Diễm Phượng Hoàng',islandName:'Đảo Hỏa Diệm Sơn',nx:0.376,ny:0.172,bridge:{nx:0.310,ny:0.240}},
 {tier:5,bossName:'U Minh Ma Tướng',islandName:'Đảo Tử Tinh U Động',nx:0.785,ny:0.860,bridge:{nx:0.715,ny:0.695}},
 {tier:6,bossName:'Hàn Băng Long Vương',islandName:'Đảo Băng Đỉnh',nx:0.644,ny:0.192,bridge:{nx:0.710,ny:0.250}},
 {tier:7,bossName:'Cửu Vĩ Hồ Hậu',islandName:'Đảo Đào Hoa',nx:0.178,ny:0.298,bridge:{nx:0.268,ny:0.375}},
 {tier:8,bossName:'Thái Cổ Kiếm Tôn',islandName:'Đảo Bia Đá Cổ',nx:0.904,ny:0.635,bridge:{nx:0.768,ny:0.545}},
 {tier:9,bossName:'Tử Diễm Hắc Kỳ Lân',islandName:'Đảo Hoàng Mai Đình',nx:0.164,ny:0.827,bridge:{nx:0.262,ny:0.680}},
 {tier:10,bossName:'Vô Thượng Thiên Ma Đế',islandName:'Đảo Huyết Phong Cổ Điện',nx:0.112,ny:0.535,bridge:{nx:0.228,ny:0.530}}
];
function getShekkIslandForBoss(bossTierOrName){
 if(typeof bossTierOrName==='number')return SHEKK_BOSS_ISLANDS.find(b=>b.tier===bossTierOrName)||SHEKK_BOSS_ISLANDS[0];
 const clean=String(bossTierOrName||'').trim().toLowerCase();
 return SHEKK_BOSS_ISLANDS.find(b=>b.bossName.toLowerCase()===clean)||SHEKK_BOSS_ISLANDS[0];
}
function getBossCanvasPos(bossTierOrName,w=SHEKK_MAP_W,h=SHEKK_MAP_H){
 const isl=getShekkIslandForBoss(bossTierOrName);
 return {x:isl.nx*w,y:isl.ny*h,island:isl};
}
function getCenterSpawnPos(index=0,w=SHEKK_MAP_W,h=SHEKK_MAP_H){
 const angle=index*2.39996,r=0.03+(index%5)*0.025;
 return {x:(SHEKK_CENTER_SANCTUARY.nx+Math.cos(angle)*r)*w,y:(SHEKK_CENTER_SANCTUARY.ny+Math.sin(angle)*r*0.72)*h};
}
function nextBridgeWaypoint(fromX,fromY,bossTierOrName,w=SHEKK_MAP_W,h=SHEKK_MAP_H){
 const isl=getShekkIslandForBoss(bossTierOrName);
 const target={x:isl.nx*w,y:isl.ny*h},bridge={x:isl.bridge.nx*w,y:isl.bridge.ny*h};
 const distToTarget=Math.hypot(target.x-fromX,target.y-fromY);
 const distToBridge=Math.hypot(bridge.x-fromX,bridge.y-fromY);
 const bridgeToTarget=Math.hypot(target.x-bridge.x,target.y-bridge.y);
 if(distToTarget>bridgeToTarget+36&&distToBridge>32)return bridge;
 return target;
}
class ShekkMapCamera{
 constructor(canvas,{mapWidth=SHEKK_MAP_W,mapHeight=SHEKK_MAP_H,viewW=1080,viewH=1920,offsetX=0,offsetY=0,minZoom,maxZoom=2.5}={}){
  this.canvas=canvas;this.MW=mapWidth;this.MH=mapHeight;this.W=viewW;this.H=viewH;this.ox=offsetX;this.oy=offsetY;
  this.minZoom=minZoom??Math.max(this.W/this.MW,this.H/this.MH);this.maxZoom=maxZoom;
  this.x=this.MW*SHEKK_CENTER_SANCTUARY.nx;this.y=this.MH*SHEKK_CENTER_SANCTUARY.ny;
  this.zoom=Math.max(this.minZoom,this.W/this.MW,this.H/this.MH);this.tx=this.x;this.ty=this.y;this.tz=this.zoom;
  this.hoverLook=true;this._dragging=false;this._hoverVx=0;this._hoverVy=0;
  this._bindControls();
 }
 setViewport(viewW,viewH,offsetX=0,offsetY=0){
  this.W=viewW;this.H=viewH;this.ox=offsetX;this.oy=offsetY;
  this.minZoom=Math.max(this.W/this.MW,this.H/this.MH);
  this.tz=Math.max(this.minZoom,Math.min(this.maxZoom,this.tz));
  this.zoom=Math.max(this.minZoom,this.zoom);
  this.clampTarget();
 }
 clampTarget(){
  const hw=this.W/this.tz/2,hh=this.H/this.tz/2;
  this.tx=Math.max(hw,Math.min(this.MW-hw,this.tx));
  this.ty=Math.max(hh,Math.min(this.MH-hh,this.ty));
 }
 zoomAt(factor,screenX,screenY){
  const prevZ=this.tz,nextZ=Math.max(this.minZoom,Math.min(this.maxZoom,prevZ*factor));
  const vx=screenX-this.ox,vy=screenY-this.oy;
  const wx=(vx-this.W/2)/prevZ+this.tx,wy=(vy-this.H/2)/prevZ+this.ty;
  this.tz=nextZ;this.tx=wx-(vx-this.W/2)/nextZ;this.ty=wy-(vy-this.H/2)/nextZ;this.clampTarget();
 }
 panBy(dxScreen,dyScreen){this.tx-=dxScreen/this.tz;this.ty-=dyScreen/this.tz;this.clampTarget();}
 focusCenter(zoom){this.tx=this.MW*SHEKK_CENTER_SANCTUARY.nx;this.ty=this.MH*SHEKK_CENTER_SANCTUARY.ny;this.tz=Math.max(this.minZoom,Math.min(this.maxZoom,zoom??this.minZoom));this.clampTarget();}
 focusIsland(bossTierOrName,zoom=1.15){const pos=getBossCanvasPos(bossTierOrName,this.MW,this.MH);this.tx=pos.x;this.ty=pos.y;this.tz=Math.max(this.minZoom,Math.min(this.maxZoom,zoom));this.clampTarget();}
 update(dt=0.016){
  const d=Math.max(0,Math.min(0.05,dt));
  if(this.hoverLook&&!this._dragging&&(this._hoverVx||this._hoverVy)){
   this.tx+=this._hoverVx*d/Math.max(0.3,this.tz);
   this.ty+=this._hoverVy*d/Math.max(0.3,this.tz);
   this.clampTarget();
  }
  const k=1-Math.exp(-d/0.1);this.x+=(this.tx-this.x)*k;this.y+=(this.ty-this.y)*k;this.zoom+=(this.tz-this.zoom)*k;
 }
 worldToScreen(wx,wy){return{x:(wx-this.x)*this.zoom+this.ox+this.W/2,y:(wy-this.y)*this.zoom+this.oy+this.H/2};}
 screenToWorld(sx,sy){return{x:(sx-this.ox-this.W/2)/this.zoom+this.x,y:(sy-this.oy-this.H/2)/this.zoom+this.y};}
 _bindControls(){
  const el=this.canvas;if(!el||typeof el.addEventListener!=='function'||el._shekkCamBound)return;
  el._shekkCamBound=true;const pts=new Map();let lastPinch=0;
  const host=(typeof window!=='undefined'&&window.addEventListener)?window:el;
  if(el.style){el.style.touchAction='none';el.style.cursor='grab';}
  const getBox=()=>el.getBoundingClientRect?.()||{left:0,top:0,width:this.W,height:this.H};
  host.addEventListener('pointerdown',e=>{
   if(e.target?.closest?.('button,input,select,a'))return;
   pts.set(e.pointerId,{x:e.clientX,y:e.clientY});lastPinch=0;this._dragging=true;
   if(el.style)el.style.cursor='grabbing';
  });
  host.addEventListener('pointermove',e=>{
   const rect=getBox();
   if(!this._dragging&&this.hoverLook&&rect.width>0&&rect.height>0){
    const nx=((e.clientX-rect.left)/rect.width)*2-1;
    const ny=((e.clientY-rect.top)/rect.height)*2-1;
    const dead=0.25,speed=820;
    this._hoverVx=Math.abs(nx)>dead?Math.sign(nx)*((Math.abs(nx)-dead)/(1-dead))*speed:0;
    this._hoverVy=Math.abs(ny)>dead?Math.sign(ny)*((Math.abs(ny)-dead)/(1-dead))*speed:0;
   }
   const p=pts.get(e.pointerId);if(!p)return;
   const scaleX=this.W/(rect.width||this.W);
   if(pts.size===1)this.panBy((e.clientX-p.x)*scaleX,(e.clientY-p.y)*scaleX);
   p.x=e.clientX;p.y=e.clientY;
   if(pts.size===2){
    const [a,b]=[...pts.values()],d=Math.hypot(a.x-b.x,a.y-b.y);
    if(lastPinch)this.zoomAt(d/lastPinch,((a.x+b.x)/2-rect.left)*scaleX,((a.y+b.y)/2-rect.top)*scaleX);
    lastPinch=d;
   }
  });
  const up=e=>{pts.delete(e.pointerId);if(!pts.size)this._dragging=false;lastPinch=0;if(el.style)el.style.cursor='grab';};
  host.addEventListener('pointerup',up);host.addEventListener('pointercancel',up);
  host.addEventListener('mouseleave',()=>{this._hoverVx=0;this._hoverVy=0;});
  host.addEventListener('wheel',e=>{
   if(e.target?.closest?.('button,input,select'))return;
   e.preventDefault();
   const rect=getBox();
   const sx=(e.clientX-rect.left)*(this.W/(rect.width||this.W));
   const sy=(e.clientY-rect.top)*(this.H/(rect.height||this.H));
   this.zoomAt(e.deltaY>0?0.92:1.09,sx,sy);
  },{passive:false});
  host.addEventListener('dblclick',e=>{if(!e.target?.closest?.('button,input,select'))this.focusCenter();});
 }
}
globalThis.SHEKK_10_ISLANDS_MAP={MAP_WIDTH:SHEKK_MAP_W,MAP_HEIGHT:SHEKK_MAP_H,CENTER_SANCTUARY:SHEKK_CENTER_SANCTUARY,BOSS_ISLANDS:SHEKK_BOSS_ISLANDS,getIslandForBoss:getShekkIslandForBoss,getBossCanvasPos,getCenterSpawnPos,nextBridgeWaypoint,ShekkMapCamera};

// === HIỂN THỊ BẢN ĐỒ 4K CHUẨN ARENA2D (KHÔNG VIỀN ĐEN, KÉO/CUỘN/NHẤP ĐÚP) ===
let shekkMainHallCam=null;
function ensureShekkZoomControls(cam){
 if(typeof document==='undefined'||document.getElementById('shekkZoomHud'))return;
 const host=document.body||document.getElementById('stage');
 if(!host)return;
 const bar=document.createElement('div');
 bar.id='shekkZoomHud';
 bar.style.cssText='position:fixed;right:16px;bottom:16px;z-index:9999;display:flex;flex-wrap:wrap;gap:6px;background:rgba(12,18,32,0.88);border:1.5px solid #e2b04f;border-radius:12px;padding:6px 10px;box-shadow:0 4px 18px rgba(0,0,0,0.55);user-select:none;';
 const btnStyle='background:#1f2d47;color:#ffe6a5;border:1px solid #8a6c34;border-radius:8px;padding:6px 11px;font:700 15px "TienMon VN",sans-serif;cursor:pointer;';
 const mk=(label,title,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.title=title;b.style.cssText=btnStyle;b.addEventListener('pointerdown',e=>e.stopPropagation());b.addEventListener('click',e=>{e.stopPropagation();fn();});return b;};
 const lookBtn=mk(cam.hoverLook?'👁 Di chuột: BẬT':'👁 Di chuột: TẮT','Bật/tắt di chuột xem xung quanh',()=>{
  cam.hoverLook=!cam.hoverLook;
  if(!cam.hoverLook){cam._hoverVx=0;cam._hoverVy=0;}
  lookBtn.textContent=cam.hoverLook?'👁 Di chuột: BẬT':'👁 Di chuột: TẮT';
 });
 bar.append(
  mk('＋','Phóng to bản đồ',()=>cam.zoomAt(1.18,cam.ox+cam.W/2,cam.oy+cam.H/2)),
  mk('－','Thu nhỏ bản đồ',()=>cam.zoomAt(0.85,cam.ox+cam.W/2,cam.oy+cam.H/2)),
  mk('⌖','Về sân giữa',()=>cam.focusCenter()),
  lookBtn
 );
 host.append(bar);
}
function getShekkSharedCamera(canvas){
 if(!shekkMainHallCam){
  const targetEl=(typeof document!=='undefined'&&(document.getElementById?.('stage')||document.body))||canvas;
  shekkMainHallCam=new ShekkMapCamera(targetEl,{mapWidth:SHEKK_MAP_W,mapHeight:SHEKK_MAP_H,viewW:1080,viewH:1920,offsetX:0,offsetY:0,maxZoom:2.5});
  shekkMainHallCam.focusCenter();
  ensureShekkZoomControls(shekkMainHallCam);
 }
 return shekkMainHallCam;
}
if(typeof document!=='undefined'){
 const bootCam=()=>getShekkSharedCamera(document.getElementById('c')||document.body);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bootCam);
 else setTimeout(bootCam,0);
}
(function installShekkMainHallHook(){
 if(typeof CanvasRenderingContext2D==='undefined'||CanvasRenderingContext2D.prototype._shekk4kHooked)return;
 const origDrawImage=CanvasRenderingContext2D.prototype.drawImage;
 CanvasRenderingContext2D.prototype._shekk4kHooked=true;
 CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
  try{
   if(this.canvas&&this.canvas.id==='shekkWideBg')return origDrawImage.apply(this,[img,...args]);
   const isHallImg=img&&typeof img.src==='string'&&img.src.includes('tien-mon-tien-canh-4k');
   const isHallCache=img&&img._isShekkHallCache===true;
   if(isHallImg||isHallCache){
    const mapImg=(shekk10IslandsMapImage.complete&&shekk10IslandsMapImage.naturalWidth)?shekk10IslandsMapImage:img;
    const cam=getShekkSharedCamera(this.canvas);
    cam.update(0.016);
    this.save();
    this.fillStyle='#0e1624';
    this.fillRect(0,0,1080,1920);
    this.translate(540,960);
    this.scale(cam.zoom,cam.zoom);
    this.translate(-cam.x,-cam.y);
    this.imageSmoothingEnabled=true;
    this.imageSmoothingQuality='high';
    origDrawImage.call(this,mapImg,0,0,SHEKK_MAP_W,SHEKK_MAP_H);
    this.restore();
    return;
   }
  }catch(_e){}
  return origDrawImage.apply(this,[img,...args]);
 };
})();

const classMotionSkillAtlas=new Image();classMotionSkillAtlas.src=new URL('survival-four-skills-atlas.png',document.currentScript.src).href;
const bossTransitionAtlas=new Image();bossTransitionAtlas.src=new URL('boss-transition-sprites.png',document.currentScript.src).href;
const sectWalkAtlas=new Image();sectWalkAtlas.src=new URL('chibi-walk-4-he-phai.png',document.currentScript.src).href;
const bossMotionAtlases=['boss-animation-1.png','boss-animation-2.png'].map(file=>{const im=new Image();im.src=new URL(file,document.currentScript.src).href;return im;});
const bossDamageFrame=new Image();bossDamageFrame.src=new URL('boss-damage-frame.png',document.currentScript.src).href;
const classImpactAtlas=new Image();classImpactAtlas.src=new URL('four-class-skills-ultimate.png',document.currentScript.src).href;
const bossAtlasImage=new Image();bossAtlasImage.src=new URL('ten-bosses.png',document.currentScript.src).href;
const bossHpFrame=new Image();bossHpFrame.src=new URL('boss-hp-frame.png',document.currentScript.src).href;
const bossRewardChest=new Image();bossRewardChest.src=new URL('treasure-chest-3-open.png',document.currentScript.src).href;
const bossArenaImage=new Image();bossArenaImage.src=new URL('boss-battlefield-v2.png',document.currentScript.src).href;
// V13.21.1: the three real server-timed Boss V5 casts use a lightweight
// 4x3 RGBA atlas (12 exact 256px cells). Individual PNG frames are shipped
// beside each atlas for future editing but are not decoded by the overlay.
const bossV5SpriteSpecs={
 'thien-loi':{dir:'thien-loi',size:244},
 'kiem-an':{dir:'kiem-an',size:265},
 'diet-the':{dir:'diet-the',size:287}
};
const bossV5SpriteAtlases=Object.fromEntries(Object.entries(bossV5SpriteSpecs).map(([key,spec])=>{
 const image=new Image();image.src=new URL('boss-v5-skills/'+spec.dir+'/sprite-atlas-4x3.png',document.currentScript.src).href;
 return [key,image];
}));
function bossV5SpriteFrame(stage,elapsed,duration,reduced=false){
 const p=Math.max(0,Math.min(0.999,Number(elapsed)/Math.max(1,Number(duration)||1)));
 return stage==='warning'?(reduced?2:Math.min(3,Math.floor(p*4))):(reduced?7:4+Math.min(7,Math.floor(p*8)));
}
function drawBossV5SpriteFrame(ctx,key,frame,x,groundY,size,alpha=1){
 const img=bossV5SpriteAtlases[key];if(!img||!img.complete||img.naturalWidth<1024||img.naturalHeight<768)return false;
 const cell=Math.max(0,Math.min(11,Math.floor(frame))),s=Math.max(100,Math.min(330,size));
 ctx.save();ctx.globalAlpha*=Math.max(0,Math.min(1,alpha));
 // The floor rune is near y=212 of a 256px tile: put it below the character.
 ctx.drawImage(img,(cell%4)*256,Math.floor(cell/4)*256,256,256,x-s/2,groundY-s*.82,s,s);
 ctx.restore();return true;
}
function drawBossV5SpriteWarning(ctx,b,list,now,perf){
 const cast=b.skillWarning;if(!b.bossV5||b.phase!=='battle'||!cast||now<cast.announcedAt||now>=cast.resolvesAt||(b.staggerUntil||0)>now)return;
 const spec=bossV5SpriteSpecs[cast.key];if(!spec)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const frame=bossV5SpriteFrame('warning',now-cast.announcedAt,cast.resolvesAt-cast.announcedAt,reduced);
 const targetIds=new Set(cast.targetIds||[]),count=4;
 let drawn=0;for(const v of list){if(!targetIds.has(v.id)||!v._battle||drawn>=count)continue;
  const size=spec.size*Math.max(.70,Math.min(1,Number(perf.visualScale)||1));
  drawBossV5SpriteFrame(ctx,cast.key,frame,v._battle.x,v._battle.y-28,size,reduced?.28:.46);
  drawn++;
 }
}
// Visual-only demo: no call to bossEngine and no HP/stone/reward changes.
let bossV5SpriteDemo=null;
function beginBossV5SpriteDemo(key,now=Date.now()){
 if(!bossV5SpriteSpecs[key])return false;
 bossV5SpriteDemo={key,startedAt:now};return true;
}
function drawBossV5SpriteDemo(ctx,now=Date.now()){
 if(!bossV5SpriteDemo)return;
 const age=now-bossV5SpriteDemo.startedAt;
 if(age<0||age>=3200){bossV5SpriteDemo=null;return;}
 const warning=age<1900,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const frame=warning?bossV5SpriteFrame('warning',age,1900,reduced):bossV5SpriteFrame('impact',age-1900,1300,reduced);
 ctx.save();drawBossV5SpriteFrame(ctx,bossV5SpriteDemo.key,frame,540,1110,310,warning?.85:1);
 ctx.fillStyle='#fff2c9';ctx.strokeStyle='#140b27';ctx.lineWidth=5;ctx.textAlign='center';ctx.font='800 24px "TienMon VN",sans-serif';
 const label='THỬ SPRITE BOSS · KHÔNG TRỪ HP / KHÔNG THƯỞNG';ctx.strokeText(label,540,1250,800);ctx.fillText(label,540,1250,800);ctx.restore();
}

// Local visual boss encounter; cultivation and server rewards are untouched.
const sectCombat={active:false,hp:100000,max:100000,shots:[],hits:[],actors:[],lastHit:0,skillBursts:[],phase:'idle',deadline:0,remote:false,memberIds:new Set(),leaderboard:[]};
const combatColors=['#7ceaff','#ffe59b','#dc77ff','#ffad63'];
function stopSectCombat(){
 delete sectCombat._bossMotion;delete sectCombat.camera;bossAutoCameraState=null;delete sectCombat._critSeen;delete sectCombat._critReady;
 delete sectCombat._telegraphStamp;sectCombat.telegraphs=[];sectCombat.telegraphEndsAt=0;sectCombat.spawnAt=0;sectCombat.phase='idle';sectCombat.deadline=0;updateBossNotice();
 sectCombat.active=false;document.body.classList.remove('sect-in-combat');for(const v of sectCombat.actors){v._combatActive=false;delete v._battle;}sectCombat.actors=[];sectCombat.shots=[];sectCombat.hits=[];sectCombat.skillBursts=[];
}
function drawSectCombat(ctx,A,people,now,dt){
 const b=sectCombat;updateBossDeparture();if(!b.active)return;people=[...people].filter(v=>b.memberIds?.has(v.id));
 const perf=bossPerformanceProfile(Math.max(b.actors?.length||0,people.length||0));b.visualScale=perf.visualScale;
 if(!b._mapCam&&ctx?.canvas){const el=(typeof document!=='undefined'&&document.getElementById?.('stage'))||ctx.canvas;b._mapCam=new ShekkMapCamera(el,{mapWidth:SHEKK_MAP_W,mapHeight:SHEKK_MAP_H,viewW:1080,viewH:1460,offsetX:0,offsetY:180,maxZoom:2.5});}
 const cam=b._mapCam;if(cam)cam.update(dt);
 const bossPos=getBossCanvasPos(b.floor||b.bossName,SHEKK_MAP_W,SHEKK_MAP_H);
 const camera=bossCameraView(now);ctx.save();ctx.fillStyle='#121826';ctx.fillRect(0,0,1080,1920);ctx.beginPath();ctx.rect(0,180,1080,1460);ctx.clip();
 if(cam){ctx.translate(cam.ox+cam.W/2,cam.oy+cam.H/2);ctx.scale(cam.zoom,cam.zoom);ctx.translate(-cam.x,-cam.y);}
 drawBossArena(ctx,now,A);
 drawBossAtmosphere(ctx,b,now,perf,camera,bossPos);drawAnimatedFloorBoss(ctx,b,now,bossPos);drawBossTransition(ctx,b,now,bossPos);
 const playerLabels=[],list=[...people];
 // Place the pre-impact sprites behind player sprites; avoid hiding names and HP.
 drawBossV5SpriteWarning(ctx,b,list,Date.now(),perf);for(const v of b.actors)if(!list.includes(v)){v._combatActive=false;delete v._battle;}b.actors=list;
 if(!list.length){ctx.restore();drawAnimatedBossHp(ctx,b,now,dt);drawBossDamageBoard(ctx,b);ctx.save();ctx.fillStyle='#fff';ctx.font='24px "TienMon VN",sans-serif';if(b.phase==='battle')ctx.fillText('Gõ #boss để tham chiến Thiên Kiếp',300,1060);ctx.restore();return;}
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(b.shots.length>perf.maxShots)b.shots.splice(0,b.shots.length-perf.maxShots);
 if(b.hits.length>perf.maxHits)b.hits.splice(0,b.hits.length-perf.maxHits);
 if(b.skillBursts?.length>perf.maxBursts)b.skillBursts.splice(0,b.skillBursts.length-perf.maxBursts);
 list.forEach((v,i)=>{
  v._combatActive=true;const fighter=b.fighters?.get(v.id),knockedOut=fighter?.hp===0;
  if(!v._battle){const sp=getCenterSpawnPos(i,SHEKK_MAP_W,SHEKK_MAP_H);v._battle={x:sp.x,y:sp.y,next:now+200+(i%12)*130};}
  const a=v._battle;
  const plan=typeof bossAITarget==='function'?bossAITarget(v,i,list.length,now,b.floor||b.bossName,a):{x:bossPos.x+Math.cos(i*2.399)*180,y:bossPos.y+Math.sin(i*2.399)*110,pace:1};
  const tx=plan.x,ty=plan.y;
  if(!Number.isFinite(a.moveAt)||now>=a.moveAt){const step=Math.floor(now/3400)+i;a.targetX=Math.max(120,Math.min(SHEKK_MAP_W-120,tx+Math.sin(step*2.399)*55));a.targetY=Math.max(120,Math.min(SHEKK_MAP_H-120,ty+Math.cos(step*1.73)*45));a.moveAt=now+1200+(i%7)*140;}
  const warning=typeof bossAIAvoidWarning==='function'?bossAIAvoidWarning(a,b.telegraphs,b.telegraphEndsAt,Date.now(),v.id):null;
  const goal=warning||{x:a.targetX,y:a.targetY};
  const attacking=sectAttackFrame(v,now)>0;let dx=goal.x-a.x,dy=goal.y-a.y,distance=Math.hypot(dx,dy);a.moving=!knockedOut&&!reduced&&(!attacking||warning)&&b.phase!=='result'&&distance>3;
  if(a.moving){const travel=Math.min(distance,Math.max(0,dt)*(150+(i%5)*14)*(plan.pace||1)*(warning?2.5:1));a.x+=dx/distance*travel;a.y+=dy/distance*travel;a.facing=dx>=0?1:-1;}
  // Real dodge feedback depends on server roll, not visual movement alone.
  a.confirmedDodge=Number(fighter?.lastDodgedAt)||0;

  if(!knockedOut&&b.phase!=='result'&&now>=a.next){startSectAttack(v,now);a.next=now+2000+(i%5)*170;a.fired=false;}
  const f=sectAttackFrame(v,now),im=A[v.skin]||A.kiemtu,kind=im._sectCell||0;
  if(!knockedOut&&b.phase!=='result'&&f===3&&!a.fired){
   a.fired=true;globalThis.SECT_PHAP_BAO_FX?.attack(v,now);a.castCount=(a.castCount||0)+1;const ultimate=a.castCount%5===0;playSectSkillSound(kind,'cast');
   if(perf.allowHeavy||i%2===0)addClassSkillBurst(b,kind,a.x,a.y-97.5,'cast');
   if(perf.allowHeavy||b.shots.length<perf.maxShots)b.shots.push({x:a.x,y:a.y-97.5,sx:a.x,sy:a.y-97.5,tx:bossPos.x+Math.sin(i*2.4)*55,ty:bossPos.y-170+Math.cos(i*1.7)*45,t:0,kind,ultimate,damage:SECT_EQUIPMENT.combat(v).damage});
  }
  const baseScale=list.length>64?.25:list.length>32?.30:.38,scale=baseScale*1.5,labelLift=260*(scale-baseScale),lean=!reduced&&f===3?18:0;
  ctx.save();if(knockedOut)ctx.globalAlpha=.28;ctx.translate(a.x+(bossPos.x>a.x?lean:-lean),a.y);if(a.moving?a.facing<0:a.x>bossPos.x)ctx.scale(-1,1);ctx.rotate(reduced?0:f===2?-.06:f===3?.08:0);
  globalThis.SECT_DI_HOA_ART?.draw(ctx,v,0,0,scale,now);
  drawEquipmentSetAura(ctx,v,0,0,scale,'back');drawSectWings(ctx,v,0,0,scale,1,f||1);
  drawWithEquipmentSetGlow(ctx,v,scale,()=>{if(a.moving){drawSectWalk(ctx,im,now,0,0,scale,i);}else drawSectArt(ctx,sectMotionArt({...im,_frame:f||1},v,now),0,reduced?0:Math.sin(now/180+i)*2,scale);});drawEquipmentSetAura(ctx,v,0,0,scale,'front');if(typeof drawSectPhapBao==='function')drawSectPhapBao(ctx,v,95*scale,-150*scale,now,Math.min(1,scale*2));globalThis.SECT_LINH_SUNG_ART?.draw(ctx,v,0,0,scale,now);
  if(fighter?.lastLinhSungHealAt&&now-fighter.lastLinhSungHealAt<1300&&fighter.lastLinhSungHeal>0){ctx.save();ctx.globalAlpha*=Math.max(0,1-(now-fighter.lastLinhSungHealAt)/1300);ctx.font='bold '+Math.max(12,Math.round(34*scale))+'px "TienMon VN",sans-serif';ctx.textAlign='center';ctx.strokeStyle='#032017';ctx.lineWidth=4;ctx.fillStyle='#76ffb1';const text='+'+fighter.lastLinhSungHeal+' HP';const yy=-210*scale-(now-fighter.lastLinhSungHealAt)*.01;ctx.strokeText(text,0,yy);ctx.fillText(text,0,yy);ctx.restore();}ctx.restore();
  if(a.confirmedDodge>0&&Date.now()-a.confirmedDodge<1150){ctx.save();ctx.font='900 21px "TienMon VN",sans-serif';ctx.textAlign='center';ctx.strokeStyle='#042019';ctx.lineWidth=4;ctx.fillStyle='#72ffc6';ctx.strokeText('NÉ TRÁNH',a.x,a.y-130-labelLift);ctx.fillText('NÉ TRÁNH',a.x,a.y-130-labelLift);ctx.restore();}
  const rank=b.leaderboard.findIndex(e=>e.id===v.id)+1;const lpt=cam?cam.worldToScreen(a.x,a.y-90-labelLift):{x:a.x,y:a.y-90-labelLift};playerLabels.push({v,fighter,rank,x:lpt.x,y:lpt.y});
 });
 updateBossTelegraphs(b,list,Date.now(),perf);drawBossTelegraphs(ctx,b,Date.now(),perf);drawBossSkillImpact(ctx,b,list,Date.now(),perf);
 if(now-b.lastHit<150){ctx.save();ctx.globalAlpha=.10;const g=ctx.createRadialGradient(bossPos.x,bossPos.y-170,15,bossPos.x,bossPos.y-170,170);g.addColorStop(0,'#ffffff');g.addColorStop(1,'#d994ff00');ctx.fillStyle=g;ctx.fillRect(bossPos.x-170,bossPos.y-340,340,340);ctx.restore();}
 for(let i=b.shots.length-1;i>=0;i--){const p=b.shots[i];p.t+=dt;const k=Math.min(1,p.t/.55);p.x=p.sx+((p.tx??bossPos.x)-p.sx)*k;p.y=p.sy+((p.ty??(bossPos.y-170))-p.sy)*k;ctx.save();ctx.strokeStyle=combatColors[p.kind];ctx.fillStyle=combatColors[p.kind];ctx.shadowColor=combatColors[p.kind];ctx.shadowBlur=0;ctx.lineWidth=3;ctx.translate(p.x,p.y);ctx.rotate(Math.atan2((p.ty??(bossPos.y-170))-p.sy,(p.tx??bossPos.x)-p.sx));
 drawClassImpactFrame(ctx,p.kind,classFxFrame('flight',k,reduced),0,0,reduced?72:80+Math.sin(k*Math.PI)*12,1);ctx.restore();
 if(k===1){if(!b.remote)b.hp=Math.max(0,b.hp-p.damage);b.lastHit=now;playSectSkillSound(p.kind,'impact');if(perf.allowHeavy||i%2===0)addClassSkillBurst(b,p.kind,p.tx??bossPos.x,p.ty??(bossPos.y-170),'impact');if(p.ultimate&&perf.allowHeavy)addClassSkillBurst(b,p.kind,p.tx??bossPos.x,p.ty??(bossPos.y-170),'ultimate');b.hits.push({t:0,damage:p.damage,color:combatColors[p.kind]});b.shots.splice(i,1);}}
 drawClassSkillBursts(ctx,b,dt,reduced||!perf.allowHeavy);
 ctx.save();ctx.textAlign='center';ctx.font='800 26px "TienMon VN",sans-serif';ctx.strokeStyle='#14121e';ctx.lineWidth=4;ctx.lineJoin='round';for(let i=b.hits.length-1;i>=0;i--){const h=b.hits[i];h.t+=dt;ctx.globalAlpha=Math.max(0,1-h.t);const hitText=(h.critical?'BẠO KÍCH  -':'-')+h.damage,hitX=bossPos.x+Math.sin(i*3)*65,hitY=(bossPos.y-190)-h.t*75;
 if(h.critical){const tw=ctx.measureText(hitText).width;ctx.fillStyle='rgba(0,0,0,.90)';ctx.beginPath();ctx.roundRect(hitX-tw/2-15,hitY-24,tw+30,43,10);ctx.fill();ctx.strokeStyle='#ff4949';ctx.lineWidth=1.5;ctx.stroke();ctx.fillStyle='#ff6767';ctx.strokeStyle='#08090e';ctx.lineWidth=4;}
 else{ctx.fillStyle='#ffffff';ctx.strokeStyle='#14121e';ctx.lineWidth=4;}
 ctx.strokeText(hitText,hitX,hitY);ctx.fillText(hitText,hitX,hitY);if(h.t>1)b.hits.splice(i,1);}ctx.restore();
 ctx.restore();drawAnimatedBossHp(ctx,b,now,dt);drawBossPhaseAnnounce(ctx,b,Date.now(),perf);
 drawBossPlayerLabels(ctx,playerLabels,{zoom:1,y:1050},list.length);drawBossDamageBoard(ctx,b);drawBossResultChest(ctx,b,now,perf);
 if(b.hp===0&&!b.remote){stopSectCombat();}
}

function drawBossArena(ctx,now,A){
 ctx.save();ctx.fillStyle='#18132c';ctx.fillRect(0,0,SHEKK_MAP_W,SHEKK_MAP_H);
 if(shekk10IslandsMapImage.complete&&shekk10IslandsMapImage.naturalWidth){ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(shekk10IslandsMapImage,0,0,SHEKK_MAP_W,SHEKK_MAP_H);}
 else if(A?.trial?.naturalWidth){ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(A.trial,0,0,SHEKK_MAP_W,SHEKK_MAP_H);}
 else if(A?.hall?.naturalWidth){ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(A.hall,0,0,SHEKK_MAP_W,SHEKK_MAP_H);}
 else{ctx.fillStyle='#ead7ff';ctx.font='36px "TienMon VN",sans-serif';ctx.textAlign='center';ctx.fillText('Đang tải bản đồ 4K 10 đảo Boss…',SHEKK_MAP_W/2,SHEKK_MAP_H/2);}
 ctx.restore();
}

function bossPerformanceProfile(count){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const autoTier=typeof liveRenderDirector!=='undefined'?liveRenderDirector.tier:0;
 if(autoTier>=2)return{visualScale:.68,maxShots:10,maxHits:6,maxBursts:6,allowHeavy:false,mist:false,warningTargets:2};
 if(autoTier>=1)return{visualScale:.78,maxShots:14,maxHits:8,maxBursts:10,allowHeavy:false,mist:false,warningTargets:2};
 if(reduced)return{visualScale:.72,maxShots:14,maxHits:8,maxBursts:10,allowHeavy:false,mist:false,warningTargets:2};
 if(count>=50)return{visualScale:.76,maxShots:12,maxHits:10,maxBursts:8,allowHeavy:false,mist:false,warningTargets:3};
 if(count>=35)return{visualScale:.84,maxShots:20,maxHits:12,maxBursts:20,allowHeavy:true,mist:true,warningTargets:3};
 return{visualScale:1,maxShots:28,maxHits:16,maxBursts:26,allowHeavy:true,mist:true,warningTargets:4};
}
function bossPhaseLevel(b){if(b.bossV5)return Math.max(1,Math.min(3,Number(b.bossPhase)||1));const ratio=b.max>0?Math.max(0,Math.min(1,b.hp/b.max)):1;return ratio<=.30?3:ratio<=.70?2:1;}
function drawBossAtmosphere(ctx,b,now,perf,camera,bossPos={x:1920,y:1134}){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,phase=bossPhaseLevel(b),t=now/1000;
 ctx.save();
 const rune=ctx.createRadialGradient(bossPos.x,bossPos.y,20,bossPos.x,bossPos.y,430);rune.addColorStop(0,'rgba(255,245,225,.18)');rune.addColorStop(.45,phase>=2?'rgba(180,100,255,.14)':'rgba(255,214,160,.12)');rune.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=rune;ctx.fillRect(bossPos.x-430,bossPos.y-430,860,860);
 if(perf.mist&&!reduced&&perf.allowHeavy){ctx.globalAlpha=.18;for(let i=0;i<4;i++){const y=470+i*265+Math.sin(t*.55+i)*18;ctx.fillStyle=i%2?'rgba(150,180,255,.14)':'rgba(255,255,255,.10)';ctx.beginPath();ctx.ellipse(540+Math.sin(t*.3+i)*120,y,560,64,0,0,Math.PI*2);ctx.fill();}}
 if(phase>=2){const top=ctx.createLinearGradient(0,400,0,1400);top.addColorStop(0,'rgba(95,70,160,.30)');top.addColorStop(.55,'rgba(45,20,90,.08)');top.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=top;ctx.fillRect(0,400,1080,1240);}
 if(phase>=3){ctx.fillStyle='rgba(175,42,84,.13)';ctx.fillRect(0,400,1080,1240);ctx.globalAlpha=.45;ctx.strokeStyle='rgba(244,130,172,.45)';ctx.lineWidth=2;for(let i=0;i<5;i++){ctx.beginPath();const sx=80+i*220+Math.sin(t*1.7+i)*25;ctx.moveTo(sx,410);for(let s=0;s<6;s++)ctx.lineTo(sx+Math.sin(s*1.35+i+t*3)*28,y=430+s*105);ctx.stroke();}}
 if(!reduced&&perf.allowHeavy&&phase>=2){ctx.globalAlpha=.65;for(let i=0;i<(phase>=3?5:3);i++){const x=150+i*220+Math.sin(t*2+i)*35;ctx.strokeStyle=phase>=3?'rgba(255,140,170,.32)':'rgba(190,170,255,.28)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x,420);for(let j=0;j<5;j++)ctx.lineTo(x+Math.sin((i+1)*(j+1)+t*10)*18,485+j*95);ctx.stroke();}}
 ctx.fillStyle='rgba(0,0,0,.10)';ctx.fillRect(0,400,1080,60);ctx.fillRect(0,1580,1080,60);
 ctx.restore();
}
function updateBossTelegraphs(b,list,now,perf){
 if(b.phase!=='battle'){b.telegraphs=[];b.telegraphEndsAt=0;delete b._telegraphStamp;return;}
 // V13.21: only telegraph real casts issued by the server. The previous
 // client-predicted rings remain as fallback for pre-V5 snapshots.
 if(b.bossV5){const cast=b.skillWarning;
  if(!cast||now>=cast.resolvesAt||b.staggerUntil>now){b.telegraphs=[];b.telegraphEndsAt=0;return;}
  const chosen=new Set(cast.targetIds||[]),limit=Math.max(4,perf.warningTargets||3);
  b.telegraphs=list.filter(v=>chosen.has(v.id)&&v._battle).slice(0,limit).map(v=>({id:v.id,x:v._battle.x,y:v._battle.y-28,r:cast.key==='diet-the'?108:cast.key==='kiem-an'?88:76}));
  b.telegraphEndsAt=cast.resolvesAt;b._telegraphName=cast.name;b._telegraphStartsAt=cast.announcedAt;
  return;
 }
 const nextStrike=(b.lastBossAttackAt||0)+2000;if(!b.lastBossAttackAt||nextStrike-now>880||nextStrike<=now){if(nextStrike<=now)b.telegraphs=[];return;}
 if(b._telegraphStamp===nextStrike&&Array.isArray(b.telegraphs)&&b.telegraphs.length){b.telegraphEndsAt=nextStrike;return;}
 const alive=list.filter(v=>v?._battle&&((b.fighters?.get(v.id)?.hp??1)>0));if(!alive.length){b.telegraphs=[];return;}
 const count=Math.min(perf.warningTargets||3,alive.length),picks=[];for(let i=0;i<count;i++){const idx=Math.floor((i+.5)*alive.length/count)%alive.length;const v=alive[idx];picks.push({id:v.id,x:v._battle.x,y:v._battle.y-28,r:66+(i%2)*16});}
 b.telegraphs=picks;b.telegraphEndsAt=nextStrike;b._telegraphStamp=nextStrike;
}
// V13.29.45: hide the red concentric target/crosshair circles in Boss Thiên Kiếp.
// This renderer remains purely visual. updateBossTelegraphs() still tracks real
// server target IDs/positions for bossAIAvoidWarning() and damage resolution.
// Keep only the neutral warning text so players are alerted without red reticles.
function drawBossTelegraphs(ctx,b,now,perf){
 if(!Array.isArray(b.telegraphs)||!b.telegraphs.length||!b.telegraphEndsAt||now>=b.telegraphEndsAt)return;
 ctx.save();ctx.textAlign='center';ctx.globalAlpha=.96;
 ctx.font='800 24px "TienMon VN",sans-serif';ctx.lineWidth=4;ctx.strokeStyle='#2b0816';
 const alert='⚡ CẢNH BÁO · '+(b.bossV5?(b._telegraphName||'THIÊN KIẾP'):'THIÊN LÔI').toUpperCase();
 ctx.strokeText(alert,540,446,910);ctx.fillStyle='#ffd7b6';ctx.fillText(alert,540,446,910);
 ctx.restore();
}
// Screen-space information is below the fixed Boss HP panel and above players.
function drawBossPhaseAnnounce(ctx,b,now,perf){
 if(!b.bossV5||b.phase!=='battle')return;
 const age=now-(b.phaseChangedAt||0),stage=bossPhaseLevel(b);
 if(stage===1||age<0||age>2300)return;
 const fade=Math.min(1,age/250,Math.max(0,(2300-age)/650)),text=stage===2?'THIÊN KIẾP · GIAI ĐOẠN II':'THIÊN KIẾP · GIAI ĐOẠN III';
 ctx.save();ctx.globalAlpha=fade;ctx.fillStyle='rgba(18,10,36,.88)';ctx.strokeStyle=stage===3?'#ff769a':'#bba2ff';ctx.lineWidth=2;
 ctx.beginPath();ctx.roundRect(238,480,604,68,14);ctx.fill();ctx.stroke();ctx.textAlign='center';ctx.font='800 29px "TienMon VN",sans-serif';ctx.fillStyle=stage===3?'#ffced8':'#f2e2ff';ctx.fillText(text,540,522,560);ctx.restore();
}
function drawBossSkillImpact(ctx,b,list,now,perf){
 const impact=b.lastSkillImpact,age=now-(impact?.at||0);
 if(!b.bossV5||!impact||age<0||age>1150||b.phase!=='battle')return;
 const spec=bossV5SpriteSpecs[impact.key],targets=new Set(impact.targetIds||[]),fade=Math.max(0,1-age/1150),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const frame=bossV5SpriteFrame('impact',age,1150,reduced);
 let count=0;
 for(const v of list){if(!targets.has(v.id)||!v._battle||count++>=4)continue;
  const x=v._battle.x,y=v._battle.y-30;
  // Keep visuals lightweight and within their own 256px atlas cells.
  if(spec&&drawBossV5SpriteFrame(ctx,impact.key,frame,x,y,spec.size*Math.max(.70,Math.min(1,Number(perf.visualScale)||1)),fade*(reduced?.48:.78)))continue;
  // Fallback while PNG assets are still being decoded.
  ctx.save();ctx.globalAlpha=fade*(reduced?.45:.70);ctx.strokeStyle=impact.key==='diet-the'?'#ff83c2':'#b7d7ff';ctx.lineWidth=3;
  ctx.beginPath();ctx.moveTo(x-20,450);ctx.lineTo(x+8,y-80);ctx.lineTo(x-12,y-40);ctx.lineTo(x,y);ctx.stroke();
  ctx.beginPath();ctx.arc(x,y,44+age*.05,0,Math.PI*2);ctx.stroke();ctx.restore();
 }
}
function drawBossCinematicOverlay(ctx,b,now,perf){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;const age=now-(b.spawnAt||0);if(!(age>=0&&age<=1800))return;
 const p=Math.max(0,Math.min(1,age/1800));ctx.save();ctx.globalAlpha=1-p;ctx.fillStyle='rgba(255,255,255,'+(p<.22?(0.45-p*1.8):0)+')';ctx.fillRect(0,400,1080,1240);
 const width=820-260*p,hh=92;ctx.fillStyle='rgba(20,8,25,'+(.82-.38*p)+')';ctx.strokeStyle='rgba(255,215,150,'+(.95-.35*p)+')';ctx.lineWidth=2;ctx.beginPath();ctx.roundRect((1080-width)/2,515,width,hh,18);ctx.fill();ctx.stroke();
 ctx.textAlign='center';ctx.lineWidth=5;ctx.strokeStyle='#291016';ctx.font='800 '+Math.round(34-4*p)+'px "TienMon VN",sans-serif';ctx.strokeText('THIÊN KIẾP GIÁNG LÂM',540,570);ctx.fillStyle=p<.5?'#ffe7af':'#ffd4c5';ctx.fillText('THIÊN KIẾP GIÁNG LÂM',540,570);
 ctx.font='700 19px "TienMon VN",sans-serif';ctx.strokeText((b.bossName||'Boss Thiên Kiếp')+' · '+(b.bossRealm||'Độ Kiếp'),540,603);ctx.fillStyle='#fff1d0';ctx.fillText((b.bossName||'Boss Thiên Kiếp')+' · '+(b.bossRealm||'Độ Kiếp'),540,603);
 if(!reduced){ctx.globalAlpha=.35*(1-p);ctx.strokeStyle='rgba(185,165,255,.9)';for(let i=0;i<4;i++){ctx.beginPath();const x=270+i*180+Math.sin(now/120+i)*25;ctx.moveTo(x,420);ctx.lineTo(x+Math.sin(now/90+i)*30,520);ctx.lineTo(x-16,615);ctx.stroke();}}
 ctx.restore();
}
function drawBossResultChest(ctx,b,now,perf){
 if(b.phase!=='result'||b.outcome!=='victory')return;const pulse=.96+Math.sin(now/220)*.05;
 ctx.save();ctx.translate(540,1208);ctx.scale(pulse,pulse);const glow=ctx.createRadialGradient(0,0,20,0,0,180);glow.addColorStop(0,'rgba(255,232,150,.40)');glow.addColorStop(1,'rgba(255,215,0,0)');ctx.fillStyle=glow;ctx.beginPath();ctx.arc(0,0,180,0,Math.PI*2);ctx.fill();
 if(bossRewardChest.complete&&bossRewardChest.naturalWidth)ctx.drawImage(bossRewardChest,-96,-92,192,192);else{ctx.fillStyle='#9c6a24';ctx.fillRect(-70,-45,140,90);ctx.fillStyle='#f5d37e';ctx.fillRect(-70,-12,140,18);}ctx.restore();
 ctx.save();ctx.textAlign='center';ctx.lineWidth=5;ctx.strokeStyle='#2f1508';ctx.font='800 30px "TienMon VN",sans-serif';ctx.strokeText('RƯƠNG THIÊN KIẾP V4',540,1320);ctx.fillStyle='#ffe59f';ctx.fillText('RƯƠNG THIÊN KIẾP V4',540,1320);
 ctx.font='700 21px "TienMon VN",sans-serif';ctx.strokeText('Đã chinh phục đủ 10 tầng · phát thưởng toàn đội',540,1354);ctx.fillStyle='#fff8e3';ctx.fillText('Đã chinh phục đủ 10 tầng · phát thưởng toàn đội',540,1354);ctx.restore();
}

function updateBossNotice(){
 const n=document.getElementById('sectBossNotice');if(!n)return;
 n.hidden=sectCombat.phase!=='countdown';if(n.hidden)n.classList.remove('urgent');
 if(!n.hidden){const seconds=Math.max(0,Math.ceil((sectCombat.deadline-performance.now())/1000));n.classList.toggle('urgent',seconds<=5);n.textContent=`⚠ Tầng ${sectCombat.floor||1} · ${sectCombat.bossName||BOSS_CATALOG[0].name} xuất hiện sau ${seconds} giây`;}
}
function beginBossCountdown(seconds=15){
 if(sectCombat.phase!=='idle')return false;
 sectCombat.phase='countdown';sectCombat.deadline=performance.now()+Math.max(1,Math.min(86400,Number(seconds)||15))*1000;updateBossNotice();return true;
}
function updateBossDeparture(){
 if(sectCombat.phase!=='countdown')return;updateBossNotice();
 if(performance.now()<sectCombat.deadline)return;
 Object.assign(sectCombat,{phase:'battle',active:true,hp:sectCombat.remote?sectCombat.hp:sectCombat.max,shots:[],hits:[],lastHit:0,skillBursts:[]});
 document.body.classList.add('sect-in-combat');updateBossNotice();
}
const bossNotice=document.createElement('div');bossNotice.id='sectBossNotice';bossNotice.hidden=true;bossNotice.setAttribute('role','status');bossNotice.setAttribute('aria-live','polite');document.getElementById('stage').append(bossNotice);
setInterval(updateBossDeparture,100);

let appliedBossEncounter=null;
function applyBossControl(state){
 sectCombat.remote=true;if(state){sectCombat.fighters=new Map((state.fighters||[]).map(f=>[f.id,f]));
  if(!sectCombat._critSeen)sectCombat._critSeen=new Map();
  for(const f of state.fighters||[]){const seen=sectCombat._critSeen.get(f.id)||0;if((f.lastCritAt||0)>seen){if(seen>0||sectCombat._critReady)sectCombat.hits.push({t:0,damage:f.lastCritDamage||0,color:'#ff3030',critical:true});sectCombat._critSeen.set(f.id,f.lastCritAt);}}
  sectCombat._critReady=true;sectCombat.memberIds=new Set(state.memberIds||[]);sectCombat.rewardSummary=state.rewardSummary||[];sectCombat.stoneBase=state.stoneBase??10;sectCombat.stoneStep=state.stoneStep??10;sectCombat.completedBosses=state.completedBosses||[];sectCombat.clearedCount=state.clearedCount||0;sectCombat.bossRealm=state.bossRealm;sectCombat.bossDamage=state.bossDamage;sectCombat.bossV5=!!state.bossV5;sectCombat.bossPhase=state.bossPhase||1;sectCombat.phaseChangedAt=state.phaseChangedAt||0;sectCombat.armor=state.armor??0;sectCombat.armorMax=state.armorMax??0;sectCombat.armorBreakCount=state.armorBreakCount||0;sectCombat.staggerUntil=state.staggerUntil||0;sectCombat.skillWarning=state.skillWarning||null;sectCombat.lastSkillImpact=state.lastSkillImpact||null;sectCombat.lastBossAttackAt=state.lastBossAttackAt||0;sectCombat.battleDeadline=state.battleDeadline||0;sectCombat.outcome=state.outcome;sectCombat.resultUntil=state.resultUntil||0;sectCombat.floor=state.floor||1;sectCombat.bossName=state.bossName||BOSS_CATALOG[((state.floor||1)-1)%10].name;sectCombat.hp=state.hp??sectCombat.hp;sectCombat.max=state.maxHp??sectCombat.max;sectCombat.leaderboard=state.leaderboard||[];sectCombat.giftLeaderboard=state.giftLeaderboard||[];sectCombat.giftTotals=state.giftTotals||{coins:0,damage:0,stones:0};}
 if(!state || state.phase==='idle'){stopSectCombat();appliedBossEncounter=null;return;}
 if(state.phase==='result'){appliedBossEncounter=state.id;sectCombat.phase='result';sectCombat.active=true;document.body.classList.add('sect-in-combat');return;}
 if(appliedBossEncounter===state.id && sectCombat.phase==='idle')return; // Already completed locally.
 if(appliedBossEncounter!==state.id){
  if(sectCombat.active&&state.phase==='battle'){delete sectCombat._bossMotion;sectCombat.shots=[];sectCombat.hits=[];sectCombat.skillBursts=[];sectCombat.spawnAt=performance.now();}
  else{stopSectCombat();sectCombat.spawnAt=performance.now();}appliedBossEncounter=state.id;
 }
 if(state.phase==='countdown'){
  if(sectCombat.phase==='battle')return;
  sectCombat.phase='countdown';sectCombat.deadline=performance.now()+Math.max(0,state.deadline-Date.now());updateBossNotice();
 }else if(state.phase==='battle' && !sectCombat.active){sectCombat.phase='countdown';sectCombat.deadline=performance.now();updateBossDeparture();}
}

function drawBossDamageBoardLegacy(ctx,b){
 const box={x:60,y:1470,w:960,h:343};ctx.save();
 if(bossDamageFrame.complete&&bossDamageFrame.naturalWidth)ctx.drawImage(bossDamageFrame,box.x,box.y,box.w,box.h);
 else{ctx.fillStyle='#211135ee';ctx.fillRect(box.x,box.y,box.w,box.h);sectBoardText(ctx,'TOP 5 SÁT THƯƠNG BOSS',540,box.y+85,900,0,29,'center');}
 for(let i=0;i<5;i++){
  const v=b.leaderboard[i],y=box.y+box.h*(.395+i*.121);
  sectBoardText(ctx,v?v.name:'Trống',box.x+box.w*.135,y,box.w*.60,i,28);
  sectBoardText(ctx,v?Number(v.damage).toLocaleString('vi-VN'):'—',box.x+box.w*.94,y,box.w*.23,i,29,'right');
 }
 if(b.phase==='result')sectBoardText(ctx,'THIÊN KIẾP ĐÃ PHÁ · ĐÃ PHÁT THƯỞNG',540,1855,980,0,25,'center');
 ctx.restore();
}

const hpVisual={id:null,max:0,previous:0,current:1,trail:1,hitAt:-10000};
function bossHpFraction(hp,max){return Math.max(0,Math.min(1,Number(hp)/Math.max(1,Number(max)||1)||0));}
function drawAnimatedBossHpLegacy(ctx,b,now,dt){
 const target=bossHpFraction(b.hp,b.max),id=appliedBossEncounter??'local';
 if(hpVisual.id!==id||hpVisual.max!==b.max){Object.assign(hpVisual,{id,max:b.max,previous:b.hp,current:target,trail:target,hitAt:-10000});}
 if(b.hp<hpVisual.previous)hpVisual.hitAt=now;hpVisual.previous=b.hp;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,delta=Math.max(0,Math.min(.1,dt||0));
 hpVisual.current=reduced?target:hpVisual.current+(target-hpVisual.current)*Math.min(1,delta*10);
 if(reduced||target===0)hpVisual.current=target;
 if(reduced)hpVisual.trail=target;else if(now-hpVisual.hitAt>350)hpVisual.trail+=(hpVisual.current-hpVisual.trail)*Math.min(1,delta*2.7);
 hpVisual.trail=Math.max(hpVisual.current,hpVisual.trail);
 const pulse=!reduced&&target>0&&target<=.2?.6+.4*Math.sin(now/140):0,shake=!reduced&&now-hpVisual.hitAt<180?Math.sin(now*.12)*2:0;
 const x=90+shake,y=40,w=900,h=w*682/2048;
 ctx.save();ctx.shadowColor=target<=.2?'#ff215c':'#b95dff';ctx.shadowBlur=reduced?0:12+pulse*16;
 if(bossHpFrame.complete&&bossHpFrame.naturalWidth)ctx.drawImage(bossHpFrame,x,y,w,h);
 else{ctx.fillStyle='#23112f';ctx.fillRect(x,y,w,h);ctx.fillStyle='#ffe4a1';ctx.textAlign='center';ctx.font='bold 38px "TienMon VN",sans-serif';ctx.fillText('BOSS THIÊN KIẾP',540,y+140);}
 ctx.shadowBlur=0;
 const titleBg=ctx.createLinearGradient(0,y+h*.30,0,y+h*.5);titleBg.addColorStop(0,'#1c0b26');titleBg.addColorStop(1,'#27102c');ctx.fillStyle=titleBg;ctx.fillRect(x+w*.225,y+h*.300,w*.55,h*.20);ctx.fillStyle='#ffe5a3';ctx.font='bold 25px "TienMon VN",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(`Tầng ${b.floor||1} · ${b.bossName||BOSS_CATALOG[0].name}`,x+w/2,y+h*.414,w*.54);
 // Replace the entire painted HP interior, including the sample number, with actual game data.
 const bx=x+w*.0905,by=y+h*.562,bw=w*.821,bh=h*.126;
 ctx.fillStyle='#280720';ctx.fillRect(bx,by,bw,bh);
 ctx.fillStyle='#d99550';ctx.fillRect(bx,by,bw*hpVisual.trail,bh);
 const fill=ctx.createLinearGradient(0,by,0,by+bh);fill.addColorStop(0,'#ff507f');fill.addColorStop(.5,'#f0004b');fill.addColorStop(1,'#9c003b');ctx.fillStyle=fill;ctx.fillRect(bx,by,bw*hpVisual.current,bh);
 ctx.save();ctx.beginPath();ctx.rect(bx,by,bw*hpVisual.current,bh);ctx.clip();
 if(!reduced){const pos=bx+((now/2600)%1)*(bw+180)-180;const shine=ctx.createLinearGradient(pos,0,pos+150,0);shine.addColorStop(0,'#ffffff00');shine.addColorStop(.5,'#ffffff70');shine.addColorStop(1,'#ffffff00');ctx.fillStyle=shine;ctx.fillRect(pos,by,150,bh);
  ctx.strokeStyle='#ffb3da88';ctx.lineWidth=1.5;for(let j=0;j<2;j++){ctx.beginPath();for(let i=0;i<=40;i++){const xx=bx+i*bw/40,yy=by+bh*.6+Math.sin(i*.32+now/430+j*2)*bh*.2;i?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy);}ctx.stroke();}}
 ctx.restore();ctx.strokeStyle='#ffb6d7';ctx.lineWidth=1;ctx.strokeRect(bx,by,bw,bh);
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 30px "TienMon VN",sans-serif';ctx.lineWidth=4;ctx.strokeStyle='#560824';const text=`${Math.max(0,Math.floor(b.hp)).toLocaleString('vi-VN')} / ${Math.max(1,Math.floor(b.max)).toLocaleString('vi-VN')} HP`;ctx.strokeText(text,bx+bw/2,by+bh/2,bw-20);ctx.fillStyle='#fff8e9';ctx.fillText(text,bx+bw/2,by+bh/2,bw-20);
 if(pulse>0){ctx.strokeStyle=`rgba(255,46,92,${pulse*.75})`;ctx.lineWidth=3;ctx.strokeRect(bx-2,by-2,bw+4,bh+4);}
 ctx.restore();
}

// Each row is one boss; columns are prepare, wind-up, strike, recover.
function bossMotionFrame(b,now,reduced=false){
 const floor=Math.max(1,Number(b.floor)||1);
 if(!b._bossMotion||b._bossMotion.floor!==floor)b._bossMotion={floor,start:now};
 if(reduced||b.phase==='result')return 0;
 let elapsed=Math.max(0,now-b._bossMotion.start)%2660;
 const durations=[1200,450,360,650];
 for(let i=0;i<4;i++){if(elapsed<durations[i])return i;elapsed-=durations[i];}return 0;
}

function drawAnimatedFloorBoss(ctx,b,now,bossPos){
 if(!bossAtlasImage.naturalWidth)return;
 const pos=bossPos||getBossCanvasPos(b.floor||b.bossName,SHEKK_MAP_W,SHEKK_MAP_H);
 const index=Math.max(0,(b.floor||1)-1)%10,boss=BOSS_CATALOG[index],reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,t=now/1000;
 const breath=reduced?1:1+Math.sin(t*1.7)*.018,bob=reduced?0:Math.sin(t*(index===3?2.6:1.4))*9,tilt=reduced?0:Math.sin(t*1.1)*.018,impact=now-b.lastHit<130;
 ctx.save();ctx.translate(pos.x,pos.y+bob);ctx.strokeStyle=boss.color;ctx.shadowColor=boss.color;ctx.shadowBlur=reduced?8:10+Math.sin(t*2)*3;
 ctx.save();ctx.scale(1,.35);ctx.rotate(reduced?0:t*.25);for(let j=0;j<2;j++){ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,185+j*30,0,Math.PI*2);ctx.stroke();}ctx.restore();
 if(!reduced){for(let i=0;i<14;i++){const a=i*2.399+t*.4,rr=140+Math.sin(t+i)*55;ctx.globalAlpha=.3+.5*Math.abs(Math.sin(t+i));ctx.fillStyle=boss.color;ctx.beginPath();ctx.arc(Math.cos(a)*rr,-80+Math.sin(a)*140,2+i%3,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;}
 ctx.rotate(tilt);ctx.scale(breath,breath);if(impact){ctx.shadowColor='#ffffff';ctx.shadowBlur=12;}
 const frame=bossMotionFrame(b,now,reduced),atlas=bossMotionAtlases[Math.floor(index/5)];
 if(atlas?.complete&&atlas.naturalWidth){
  const cw=atlas.naturalWidth/4,ch=atlas.naturalHeight/5;
  ctx.drawImage(atlas,frame*cw,(index%5)*ch,cw,ch,-235,-460,470,470);
 }else{
  const cw=bossAtlasImage.naturalWidth/5,ch=bossAtlasImage.naturalHeight/2;
  ctx.drawImage(bossAtlasImage,(index%5)*cw,Math.floor(index/5)*ch,cw,ch,-235,-460,470,470);
 }
 if(!reduced&&frame===2){ctx.save();ctx.shadowBlur=8;ctx.globalAlpha=.4;ctx.strokeStyle=boss.color;ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,-80,175+Math.sin(t*13)*15,45,0,0,Math.PI*2);ctx.stroke();ctx.restore();}
 if(!reduced&&(index===1||index===5)){ctx.strokeStyle=boss.color;ctx.lineWidth=2;ctx.beginPath();for(let i=0;i<8;i++){const xx=-180+i*50,yy=-220+Math.sin(i*4+t*9)*40;i?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy);}ctx.stroke();}
 ctx.restore();
}

// Shared animated skills: four class rows, six frames (cast 0–1, flight 1–2, impact 3–5).
function addClassSkillBurst(b,kind,x,y,type){
 if(!b.skillBursts)b.skillBursts=[];
 if(b.skillBursts.length>=80)b.skillBursts.shift();
 b.skillBursts.push({kind:Math.max(0,Math.min(3,kind|0)),x,y,type,age:0,life:type==='ultimate'?1.35:type==='cast'?.3:.7});
}
const CLASS_SKILL_SPECS=[
 {column:0,attack:'Phi kiếm xanh',hit:'Kiếm khí giao nhau',ultimate:'Vạn Kiếm Quy Tông'},
 {column:1,attack:'Sen ánh sáng',hit:'Kim liên nở rộ',ultimate:'Thiên Liên Đại Trận'},
 {column:3,attack:'Huyết nguyệt trảm',hit:'Ma trảo xé rách',ultimate:'Huyết Ngục Tỏa Hồn'},
 {column:4,attack:'Hồ hỏa truy kích',hit:'Hỏa trảo bùng cháy',ultimate:'Cửu Vĩ Thiên Hỏa'}
];
function drawNewSkillCell(ctx,kind,row,x,y,size,alpha=1){
 if(!classImpactAtlas.complete||!classImpactAtlas.naturalWidth)return;
 const spec=CLASS_SKILL_SPECS[Math.max(0,Math.min(3,kind|0))],cw=classImpactAtlas.naturalWidth/5,ch=classImpactAtlas.naturalHeight/3;
 ctx.save();ctx.globalAlpha=Math.max(0,Math.min(1,alpha))*.48;ctx.globalCompositeOperation='screen';
 ctx.drawImage(classImpactAtlas,spec.column*cw,Math.max(0,Math.min(2,row))*ch,cw,ch,x-size/2,y-size/2,size,size);ctx.restore();
}
function drawClassImpactFrame(ctx,kind,frame,x,y,size,alpha=1){
 if(!classMotionSkillAtlas.complete||!classMotionSkillAtlas.naturalWidth){drawNewSkillCell(ctx,kind,frame>=3?1:0,x,y,size,alpha);return;}
 const cw=classMotionSkillAtlas.naturalWidth/6,ch=classMotionSkillAtlas.naturalHeight/4,col=Math.max(0,Math.min(5,frame|0)),row=Math.max(0,Math.min(3,kind|0));
 ctx.save();ctx.globalAlpha*=Math.max(0,Math.min(1,alpha));ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='medium';ctx.drawImage(classMotionSkillAtlas,col*cw,row*ch,cw,ch,x-size/2,y-size/2,size,size);ctx.restore();
} 

function drawClassSkillBursts(ctx,b,dt,reduced){
 if(!b.skillBursts)return;
 const visualScale=Math.max(.35,Math.min(1,Number(b.visualScale)||1));
 const drawLimit=reduced?8:18;let drawn=0;
 for(let i=b.skillBursts.length-1;i>=0;i--){const f=b.skillBursts[i];f.age+=Math.max(0,Math.min(.1,dt));if(f.age>=f.life){b.skillBursts.splice(i,1);continue;}
  if(drawn>=drawLimit)continue;drawn++;
  const progress=f.age/f.life,frame=classFxFrame(f.type,progress,reduced);
  const size=(f.type==='cast'?(reduced?100:80+progress*55):(reduced?190:125+Math.sin(progress*Math.PI)*65))*visualScale;
  if(f.type==='ultimate'){
   const grow=(reduced?280:190+Math.sin(progress*Math.PI)*90)*visualScale;
   ctx.save();ctx.translate(f.x,f.y);if(!reduced)ctx.rotate(Math.sin(progress*Math.PI)*.1);drawClassImpactFrame(ctx,f.kind,frame,0,0,grow,reduced?.5:Math.min(.85,(1-progress)*1.7));ctx.restore();
   if(b.showSkillNames!==false){ctx.save();ctx.textAlign='center';ctx.font='bold 22px "TienMon VN",Arial,sans-serif';ctx.strokeStyle='#150b24';ctx.lineWidth=4;ctx.fillStyle=combatColors[f.kind];const label=CLASS_SKILL_SPECS[f.kind].ultimate;ctx.strokeText(label,f.x,f.y-185,420);ctx.fillText(label,f.x,f.y-185,420);ctx.restore();}
  }else drawClassImpactFrame(ctx,f.kind,frame,f.x,f.y,size,reduced?.45:Math.min(1,(1-progress)*1.7));
 }
}

// Procedural combat sound; no speech service or downloaded audio required.
const sectSoundState={last:-10000,active:0};
function playSectSkillSound(kind,event){
 const ctx=typeof AC!=='undefined'?AC:null,out=typeof sfx!=='undefined'&&sfx?sfx:typeof master!=='undefined'?master:null;
 const options=typeof settings!=='undefined'?settings:{combatSound:true,combatVolume:45};
 if(!ctx||!out||ctx.state!=='running'||options.combatSound===false||(typeof muted!=='undefined'&&muted))return false;
 const volume=Math.max(0,Math.min(100,Number(options.combatVolume??45)))/100;
 const time=performance.now();if(!volume||time-sectSoundState.last<110||sectSoundState.active>=6)return false;
 sectSoundState.last=time;sectSoundState.active++;
 const start=ctx.currentTime,hit=event==='impact',duration=hit?.22:.3;
 const gain=ctx.createGain();gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(volume*(hit?.22:.13),start+.012);gain.gain.exponentialRampToValueAtTime(.0001,start+duration);gain.connect(out);
 const presets=[{type:'triangle',from:hit?780:1350,to:hit?180:430},{type:'sine',from:hit?880:659,to:hit?440:988},{type:'sawtooth',from:hit?150:260,to:hit?55:100},{type:'sine',from:hit?520:420,to:hit?260:1120}];const p=presets[Math.max(0,Math.min(3,kind|0))];
 const osc=ctx.createOscillator();osc.type=p.type;osc.frequency.setValueAtTime(p.from,start);osc.frequency.exponentialRampToValueAtTime(p.to,start+duration);osc.connect(gain);
 osc.onended=()=>{sectSoundState.active=Math.max(0,sectSoundState.active-1);osc.disconnect();gain.disconnect();};osc.start(start);osc.stop(start+duration+.02);return true;
}

function classFxFrame(type,progress,reduced=false){const k=Math.max(0,Math.min(1,Number(progress)||0));if(type==='impact'||type==='ultimate')return reduced?3:3+Math.min(2,Math.floor(k*3));if(type==='flight')return reduced?2:1+Math.min(1,Math.floor(k*2));return reduced?1:Math.min(1,Math.floor(k*2));}

// Compact livestream HUD: live rankings, encounter information and interaction guide.
function bossPanel(ctx,x,y,w,h,title){
 const fill=ctx.createLinearGradient(x,y,x,y+h);fill.addColorStop(0,'#26303ded');fill.addColorStop(1,'#080d13f5');
 ctx.fillStyle=fill;ctx.strokeStyle='#cfac79';ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(x,y,w,h,12);ctx.fill();ctx.stroke();
 ctx.fillStyle='#293e40';ctx.beginPath();ctx.roundRect(x+7,y+7,w-14,42,7);ctx.fill();
 sectBoardText(ctx,title,x+w/2,y+36,w-28,0,23,'center');
}
function drawAnimatedBossHp(ctx,b,now,dt){
 // Reuse the shipped dragon frame; painted sample title/HP are replaced with live data.
 drawAnimatedBossHpLegacy(ctx,b,now,dt);
 ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='800 22px "TienMon VN",sans-serif';ctx.lineWidth=4;ctx.strokeStyle='#150c20';ctx.fillStyle='#ffe4a1';
 const status=bossTimeLabel(b)+' · Tầng sau +22% HP';ctx.strokeText(status,540,365,950);ctx.fillText(status,540,365,950);
 if(b.bossV5&&b.phase==='battle'){
  const ratio=b.armorMax>0?Math.max(0,Math.min(1,(b.armor||0)/b.armorMax)):0,stagger=b.staggerUntil>Date.now(),stage=bossPhaseLevel(b);
  ctx.fillStyle='rgba(10,12,30,.88)';ctx.fillRect(205,385,670,12);
  ctx.fillStyle=stagger?'#66e8c9':stage===3?'#f780bb':'#a9a5ff';ctx.fillRect(205,385,670*ratio,12);
  ctx.strokeStyle='#d5c99d';ctx.lineWidth=1;ctx.strokeRect(205,385,670,12);
  ctx.font='700 18px "TienMon VN",sans-serif';ctx.textBaseline='alphabetic';ctx.textAlign='center';ctx.strokeStyle='#100e20';ctx.fillStyle=stagger?'#75ffda':'#ffedc5';ctx.lineWidth=3;
  const armorText=stagger?'PHÁ GIÁP · BOSS CHOÁNG '+Math.max(0,Math.ceil((b.staggerUntil-Date.now())/1000))+'s':b.armorMax&&b.armorBreakCount<3?'HỘ GIÁP '+Math.round(ratio*100)+'%  ·  GIAI ĐOẠN '+stage:'HỘ GIÁP ĐÃ PHÁ  ·  GIAI ĐOẠN '+stage;
  ctx.strokeText(armorText,540,422,840);ctx.fillText(armorText,540,422,840);
 }ctx.restore();
}

function drawBossDamageBoard(ctx,b){
 if(b.phase==='result'){drawBossRewardSummary(ctx,b);return;}
 const x=130,y=1435,w=820,h=430,rows=(b.leaderboard||[]).slice(0,5);
 ctx.save();bossPanel(ctx,x,y,w,h,'TOP 5 TỔNG SÁT THƯƠNG BOSS · 10 PHÚT');
 ctx.font='600 18px "TienMon VN",sans-serif';ctx.fillStyle='#dfcda9';ctx.textAlign='center';
 ctx.fillText('CỘNG DỒN 10 PHÚT  ·  TẦNG '+(b.floor||1)+'  ·  ĐÃ HẠ '+(b.clearedCount||0)+' BOSS',540,y+75,770);
 const leader=Math.max(1,...rows.map(r=>Number(r.damage)||0));
 const medals=['#ffd369','#c4d4ec','#e8a97c','#9cb4cc','#9cb4cc'];
 for(let i=0;i<5;i++){
  const r=rows[i],ry=y+103+i*56,damage=Math.max(0,Number(r?.damage)||0),width=r?Math.max(8,Math.round(268*damage/leader)):0;
  ctx.fillStyle=i<3?'#241b36':'#171a2a';ctx.strokeStyle=i<3?'#8e704c':'#415068';ctx.lineWidth=1;
  ctx.beginPath();ctx.roundRect(x+16,ry,w-32,50,9);ctx.fill();ctx.stroke();
  ctx.fillStyle=medals[i];ctx.beginPath();ctx.arc(x+43,ry+25,16,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#161323';ctx.textAlign='center';ctx.font='800 18px "TienMon VN",sans-serif';ctx.fillText(String(i+1),x+43,ry+31);
  ctx.fillStyle=r?'#fff0d2':'#8290a5';ctx.textAlign='left';ctx.font='700 22px "TienMon VN",sans-serif';
  ctx.fillText(r?String(r.name||'Đạo hữu'):'Chưa có sát thương',x+70,ry+23,360);
  ctx.fillStyle='#252a3d';ctx.fillRect(x+70,ry+32,268,6);
  if(width){ctx.fillStyle=i===0?'#ffd26b':i===1?'#aebfe9':i===2?'#d49b76':'#7b9cbd';ctx.fillRect(x+70,ry+32,width,6);}
  ctx.fillStyle=r?'#ffe6a5':'#77869c';ctx.textAlign='right';ctx.font='800 22px "TienMon VN",sans-serif';
  ctx.fillText(r?Math.floor(damage).toLocaleString('vi-VN')+' DMG':'—',x+w-26,ry+31,320);
 }
 ctx.fillStyle='#c8bda7';ctx.textAlign='center';ctx.font='600 17px "TienMon VN",sans-serif';
 ctx.fillText('1 tim = 1 HP · Quà 1 xu = 5.000 DMG · Thưởng tổng kết 10s',540,y+h-13,780);
 ctx.restore();
}

function drawBossRewardSummary(ctx,b){
 const rows=b.rewardSummary||[],num=n=>Math.max(0,Number(n)||0),fmt=n=>Math.floor(num(n)).toLocaleString('vi-VN');
 const tv=rows.reduce((n,r)=>n+num(r.amount),0),stones=rows.reduce((n,r)=>n+num(r.stones),0),left=Math.min(10,Math.max(0,Math.ceil(((b.resultUntil||Date.now())-Date.now())/1000)));
 const finalRank=(b.leaderboard||[]).slice(0,5),rewardById=new Map(rows.map(r=>[String(r.id),r])),giftRows=b.giftLeaderboard||[],topById=new Map((b.finalTopRewards||[]).map(r=>[String(r.id),r.stones])),giftById=new Map((b.finalGiftRewards||giftRows).map(r=>[String(r.id),r.stones]));
 const colors=['#ffe09a','#d5e5fa','#efb38c','#b0c9e4','#b0c9e4'];
 function panel(x,y,w,h,fill,stroke,r=16){ctx.fillStyle=fill;ctx.strokeStyle=stroke;ctx.lineWidth=1.5;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();ctx.stroke();}
 function text(t,x,y,w,size=24,color='#f2f6ff',align='left'){ctx.font=`800 ${size}px "TienMon VN",sans-serif`;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(String(t),x,y,w);}
 ctx.save();ctx.globalAlpha=1;ctx.shadowBlur=0;ctx.fillStyle='#050811c9';ctx.fillRect(0,400,1080,1400);
 const bg=ctx.createLinearGradient(0,456,0,1690);bg.addColorStop(0,'#232139');bg.addColorStop(1,'#101726');panel(66,456,948,1234,bg,'#bfa16b',28);
 text('TỔNG KẾT THIÊN KIẾP',540,510,810,39,'#ffe4a7','center');
 text((b.outcome==='timeout'?'HẾT GIỜ':b.outcome==='victory'?'CHIẾN THẮNG':'ĐÃ DỪNG')+'  ·  Tầng hiện tại '+fmt(b.floor||1),540,558,800,23,'#c9d7eb','center');
 const cards=[['BOSS ĐÃ HẠ',fmt(b.clearedCount),'#ffe09a'],['TU VI HẠ BOSS','+'+fmt(tv),'#a5e8ff'],['LINH THẠCH HẠ BOSS','+'+fmt(stones),'#9cf1c0']];
 cards.forEach(([label,value,color],i)=>{const x=90+i*302;panel(x,598,296,112,'#101a2d','#45536b',14);text(label,x+148,626,270,19,'#bdc9dd','center');text(value,x+148,670,270,32,color,'center');});
 text('TOP 5 SÁT THƯƠNG TOÀN SỰ KIỆN',94,749,885,26,'#ffe4a7');
 for(let i=0;i<5;i++){
  const r=finalRank[i],y=780+i*107,earned=r&&rewardById.get(String(r.id));
  panel(90,y,900,98,i===0?'#3a2b22':'#192338',i===0?'#e9bc65':'#35465d',14);
  panel(104,y+13,52,52,i===0?'#d9ad55':'#26354c',colors[i],12);text(String(i+1),130,y+39,42,25,i===0?'#20170a':colors[i],'center');
  text(r?r.name||'Đạo hữu':'Chưa có sát thương',172,y+28,420,i===0?29:26,r?colors[i]:'#91a0b5');
  text(r?fmt(r.damage)+' DMG':'—',968,y+28,370,27,r?'#fff1c9':'#91a0b5','right');
  text(r?'Đã nhận: +'+fmt(earned?.amount)+' Tu Vi  ·  +'+fmt(earned?.stones)+' Linh Thạch':'—',172,y+55,790,22,'#b9d4e9');
  if(r){text('+'+fmt(topById.get(String(r.id)))+' LT Top',172,y+80,370,22,'#ffdf80');text('+'+fmt(giftById.get(String(r.id)))+' LT từ quà',550,y+80,412,22,'#9cf1c0');}
 }
 text('THIÊN PHẠT · TOP 3 QUÀ GÂY SÁT THƯƠNG',94,1340,890,24,'#d9c9ff');
 const gt=b.giftTotals||{};text('Linh Thạch từ quà đã cộng: +'+fmt(gt.stones),94,1375,890,22,'#9cf1c0');
 for(let i=0;i<3;i++){const r=giftRows[i],y=1399+i*57;panel(90,y,900,50,'#182137','#33435b',9);text(String(i+1)+'. '+(r?r.name||'Đạo hữu':'—'),108,y+25,335,22,colors[i]);text(r?fmt(r.damage)+' DMG · +'+fmt(r.stones)+' LT':'—',970,y+25,530,22,'#dce6f4','right');}
 text('Thưởng Top cộng khi kết thúc · Thưởng trận và quà đã cộng',540,1593,880,20,'#b7c5d8','center');
 panel(90,1620,900,48,'#0d1627','#34445d',12);if(left>0){ctx.fillStyle='#b38d49';ctx.beginPath();ctx.roundRect(91,1621,898*left/10,46,11);ctx.fill();}text('KẾT THÚC SAU '+left+' GIÂY',540,1644,840,23,'#ffffff','center');ctx.restore();
}

function bossTimeLabel(b){const seconds=b.phase==='battle'?Math.max(0,Math.ceil(((b.battleDeadline||Date.now()+600000)-Date.now())/1000)):0;if(b.phase==='result')return 'Tổng kết: '+Math.max(0,Math.ceil(((b.resultUntil||Date.now())-Date.now())/1000))+' giây';return b.phase==='battle'?'Thời gian: '+String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0'):'Tổng sự kiện 10:00';}

function drawBossPlayerHp(ctx,f,x,y){
 if(!f)return;ctx.save();const w=106,h=8,ratio=f.maxHp>0?Math.max(0,Math.min(1,f.hp/f.maxHp)):0,r=4;
 // V13.28.2: slim rounded HP bar, visually aligned with the compact rounded nameplate.
 ctx.fillStyle='rgba(0,0,0,.90)';
 ctx.beginPath();ctx.roundRect(x-w/2,y+3,w,h,r);ctx.fill();
 const fillW=Math.max(0,(w-4)*ratio);
 if(fillW>0){
  ctx.fillStyle=ratio>.5?'#54b78a':ratio>.2?'#c7a45b':'#ce6678';
  ctx.beginPath();ctx.roundRect(x-w/2+2,y+4,fillW,h-2,3);ctx.fill();
 }
 const fmt=n=>Number(n)>=10000?(Math.round(Number(n)/100)/10)+'k':String(Math.max(0,Math.round(Number(n)||0)));
 const label=f.hp===0?'Hồi sinh '+Math.max(0,Math.ceil(((f.respawnAt||Date.now())-Date.now())/1000))+'s':fmt(f.hp)+' / '+fmt(f.maxHp);
 ctx.font='800 10px "TienMon VN",sans-serif';ctx.textBaseline='middle';ctx.textAlign='center';ctx.strokeStyle='#05111a';ctx.lineWidth=2.5;ctx.strokeText(label,x,y+7);ctx.fillStyle='#fff';ctx.fillText(label,x,y+7);
 if(f.hp>0&&Date.now()-f.lastHitAt<900){ctx.fillStyle='#ff778b';ctx.font='bold 19px "TienMon VN",sans-serif';ctx.fillText('-'+f.lastDamage,x,y-15-(Date.now()-f.lastHitAt)/35);}ctx.restore();
}

// Smart auto-director for the Heavenly Tribulation arena only.
// Zoom stays inside the safe detail range of the arena image so the scene remains sharp.
let bossAutoCameraState=null;
function bossCameraView(now=performance.now()){
 const b=sectCombat;
 const mode=typeof settings!=='undefined'?settings.bossCameraMode:'wide';
 const manual=typeof playerCamera!=='undefined'&&playerCamera&&playerCamera.until>Date.now();
 const reduced=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 const hpRatio=b.max>0?Math.max(0,Math.min(1,b.hp/b.max)):1;
 const count=b.actors?.length||0;
 const imageZoomCap=1.18;
 const modeCap=mode==='close'?1.30:mode==='medium'?1.24:1.18;
 const maxZoom=Math.min(imageZoomCap,modeCap,count>=45?1.08:count>=35?1.12:1.18);
 let target=1;
 if(b.phase==='battle'||b.phase==='fighting'||b.phase==='active'){
  const crowd=count>=45?.13:count>=35?.08:count>=20?.04:0;
  const lowHp=hpRatio<=.30?.10:hpRatio<=.7?.05:0;
  const enter=Math.max(0,1-Math.min(1,(now-(b.spawnAt||0))/1300));
  const beat=Math.sin(now/5200)*.5+.5;
  target=1.04+beat*.08+lowHp-crowd+enter*.05;
  if(now-b.lastHit<320)target+=.035;
  if(Array.isArray(b.telegraphs)&&b.telegraphs.length)target-=.03;
 }else if(b.phase==='result')target=1.02;
 else target=1.03;
 target=Math.max(1,Math.min(maxZoom,target));
 if(manual)target=1;
 const phaseBias=b.phase==='battle'?-20:0;
 const targetY=1050-(target-1)*300+phaseBias;
 if(!bossAutoCameraState)bossAutoCameraState={zoom:1,y:1050,last:now};
 const state=bossAutoCameraState;const dt=Math.max(0,Math.min(.1,(now-state.last)/1000));state.last=now;
 const blend=reduced?1:1-Math.exp(-dt*2.7);
 state.zoom+=(target-state.zoom)*blend;state.y+=(targetY-state.y)*blend;
 state.zoom=Math.max(1,Math.min(maxZoom,state.zoom));state.y=Math.max(980,Math.min(1088,state.y));
 return {zoom:state.zoom,y:state.y};
}

function drawBossTransition(ctx,b,now,bossPos){
 const pos=bossPos||getBossCanvasPos(b.floor||b.bossName,SHEKK_MAP_W,SHEKK_MAP_H);
 const age=now-(b.spawnAt??-10000);if(age<0||age>1200||!bossTransitionAtlas.complete||!bossTransitionAtlas.naturalWidth||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const cw=bossTransitionAtlas.naturalWidth/6,ch=bossTransitionAtlas.naturalHeight/2,frame=Math.min(5,Math.floor(age/200));ctx.save();
 ctx.globalAlpha=1-age/1400;ctx.drawImage(bossTransitionAtlas,frame*cw,ch,cw,ch,pos.x-290,pos.y-280,580,580);ctx.drawImage(bossTransitionAtlas,frame*cw,0,cw,ch,pos.x-290,pos.y-280,580,580);ctx.restore();
}

let playerCamera=null,playerCameraBuffer=null;
function requestPlayerCamera(message){playerCamera={id:message.id,name:message.name,until:Math.min(Date.now()+5000,Number(message.until)||Date.now()+5000)};}
function drawPlayerCamera(ctx,people,now){
 const c=playerCamera;if(!c||Date.now()>=c.until){playerCamera=null;return;}
 const list=[...people];let v=list.find(v=>v.id===c.id),pos,top=490,bottom=1640;
 if(sectCombat.active){if(v?._battle)pos={x:v._battle.x,y:v._battle.y-50};top=570;}
 else if(v){const leaders=sectTop(list),i=leaders.findIndex(x=>x.id===v.id);if(i>=0){const places=[[.5,.566],[.29,.546],[.115,.568],[.71,.546],[.885,.568]];pos={x:places[i][0]*1080,y:places[i][1]*1920-80};}else pos={x:v.x,y:v.y-60};}
 if(!pos||!Number.isFinite(pos.x)||!Number.isFinite(pos.y))return;
 const canvas=ctx.canvas,w=1080,h=1920,px=canvas.width/w,py=canvas.height/h;if(!px||!py)return;
 if(!playerCameraBuffer)playerCameraBuffer=document.createElement('canvas');
 if(playerCameraBuffer.width!==canvas.width||playerCameraBuffer.height!==canvas.height){playerCameraBuffer.width=canvas.width;playerCameraBuffer.height=canvas.height;}
 const buffer=playerCameraBuffer.getContext('2d');buffer.clearRect(0,0,canvas.width,canvas.height);buffer.drawImage(canvas,0,0);
 const zoom=1.8,viewH=bottom-top,sw=w/zoom,sh=viewH/zoom,sx=Math.max(0,Math.min(w-sw,pos.x-sw/2)),sy=Math.max(0,Math.min(h-sh,pos.y-sh*.6));
 ctx.save();ctx.beginPath();ctx.rect(0,top,w,viewH);ctx.clip();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(playerCameraBuffer,sx*px,sy*py,sw*px,sh*py,0,top,w,viewH);ctx.restore();
 const nameY=sectCombat.active?pos.y-40:pos.y-58;
 const nx=Math.max(100,Math.min(w-100,(pos.x-sx)*zoom)),ny=Math.max(top+38,Math.min(bottom-75,top+(nameY-sy)*zoom));
 drawCameraGoldName(ctx,v?.name||c.name||'Đạo hữu',nx,ny,w-60);

 ctx.save();ctx.fillStyle='#201128e8';ctx.fillRect(180,bottom-45,720,40);sectBoardText(ctx,'CAMERA · '+(v?.name||c.name||'Đạo hữu')+' · '+Math.max(0,Math.ceil((c.until-Date.now())/1000))+'s',540,bottom-16,690,0,24,'center');ctx.restore();
}

function drawCameraGoldName(ctx,name,x,y,maxWidth){
 ctx.save();ctx.font='800 32px "TienMon VN",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
 const text=String(name),width=Math.min(maxWidth,ctx.measureText(text).width+40),cx=Math.max(width/2+12,Math.min(1080-width/2-12,x));
 ctx.fillStyle='#271623ed';ctx.strokeStyle='#d9aa3e';ctx.lineWidth=1.5;ctx.beginPath();ctx.roundRect(cx-width/2,y-23,width,46,12);ctx.fill();ctx.stroke();
 const gold=ctx.createLinearGradient(0,y-18,0,y+18);gold.addColorStop(0,'#fff6bd');gold.addColorStop(.45,'#ffdf70');gold.addColorStop(1,'#d89b24');
 ctx.lineWidth=4;ctx.strokeStyle='#51310b';ctx.strokeText(text,cx,y,width-28);ctx.fillStyle=gold;ctx.shadowColor='#ffc94d';ctx.shadowBlur=12;ctx.fillText(text,cx,y,width-28);ctx.restore();
}


// Screen-space text stays crisp at every boss camera zoom and is drawn above skill effects.
function bossNameEllipsis(ctx,value,width){const text=String(value||'Đệ tử');if(ctx.measureText(text).width<=width)return text;const letters=Array.from(text);while(letters.length&&ctx.measureText(letters.join('')+'…').width>width)letters.pop();return letters.join('')+'…';}
function bossNamePlacement(rows){
 // The shared planner accounts for the COMPLETE plate + realm + HP, not just the name.
 // The legacy path is retained for isolated tests and old embedded overlays.
 if(typeof liveNamePlan==='function'){
  const prepared=rows.map(row=>({...row,h:Math.max(80,Number(row.h)||0),plateHeight:row.spec?.plateHeight||34}));
  return liveNamePlan(prepared,{x:10,y:420,w:1060,h:1190},{preferUp:true});
 }
 const boxes=[],result=[];for(const row of [...rows].sort((a,b)=>Number(b.focused)-Number(a.focused)||(a.rank||99)-(b.rank||99)||a.y-b.y||String(a.v.id).localeCompare(String(b.v.id)))){
  let best=null;for(const dy of [0,-42,42,-84,84,-126,126])for(const dx of [0,-42,42,-84,84]){const x=Math.round(Math.max(row.w/2+8,Math.min(1072-row.w/2,row.x+dx))),y=Math.round(Math.max(435,Math.min(1550,row.y+dy))),box={x:x-row.w/2-3,y:y-22,w:row.w+6,h:81},overlap=boxes.reduce((n,b)=>n+Math.max(0,Math.min(box.x+box.w,b.x+b.w)-Math.max(box.x,b.x))*Math.max(0,Math.min(box.y+box.h,b.y+b.h)-Math.max(box.y,b.y)),0),cost=overlap*20+Math.abs(dy)*2+Math.abs(dx);if(!best||cost<best.cost)best={x,y,box,cost};}
  boxes.push(best.box);result.push({...row,x:best.x,y:best.y});
 }return result;
}
function drawBossPlayerLabels(ctx,labels,camera,count){
 const zoom=camera.zoom>1?camera.zoom:1,clock=Date.now();ctx.save();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.shadowBlur=0;ctx.textBaseline='middle';ctx.textAlign='center';
 const rows=labels.map(row=>{const focused=typeof playerCamera!=='undefined'&&playerCamera?.id===row.v.id&&playerCamera.until>clock,font=focused?27:count>32?22:26,max=focused?252:zoom>1?205:count>32?152:208;ctx.font='800 '+font+'px "TienMon VN",sans-serif';const name=bossNameEllipsis(ctx,row.v.name,max-18),spec=typeof liveNameSpec==='function'?liveNameSpec(ctx,row.v,{focused,font,width:max,rank:row.rank>0&&row.rank<=5?row.rank:undefined}):null,w=spec?.width||Math.max(72,Math.min(max,Math.ceil(ctx.measureText(name).width)+18));return {...row,focused,font,name,spec,w,x:540+(row.x-540)*zoom,y:zoom>1?1050+(row.y-camera.y)*zoom:row.y};}).filter(row=>row.x>=-30&&row.x<=1110&&row.y>=375&&row.y<=1660);
 ctx.beginPath();ctx.rect(0,400,1080,1240);ctx.clip();
 for(const row of bossNamePlacement(rows)){const {v,fighter,x,y,w}=row;
  if(typeof drawLiveName==='function')drawLiveName(ctx,v,x,y,{spec:row.spec,cache:true});
  else {ctx.fillStyle='#07101ff2';ctx.strokeStyle=row.focused?'#f3cb64':(typeof liveRoleNameColor==='function'&&liveRoleNameColor(v))||'#b8d6f2aa';ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(Math.round(x-w/2),y-17,w,34,17);ctx.fill();ctx.stroke();ctx.font='800 '+row.font+'px "TienMon VN",sans-serif';ctx.lineJoin='round';ctx.lineWidth=3;ctx.strokeStyle='#03070d';ctx.strokeText(row.name,x,y);ctx.fillStyle=typeof liveNameColor==='function'?liveNameColor(v,row.focused):row.focused?'#ffe69b':'#ffffff';ctx.fillText(row.name,x,y);
   if(row.rank>0&&row.rank<=5){ctx.font='800 12px "TienMon VN",sans-serif';ctx.fillStyle='#ffe197';ctx.strokeStyle='#080d17';ctx.lineWidth=3;ctx.strokeText('TOP '+row.rank,x,y-24);ctx.fillText('TOP '+row.rank,x,y-24);}}
  drawSectRealm(ctx,v.tuvi,x,y+25,12,Math.min(160,w+12));drawBossPlayerHp(ctx,fighter,x,y+44);
 }ctx.restore();
}
