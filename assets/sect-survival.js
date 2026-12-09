const survivalLootAtlas=new Image();survivalLootAtlas.src='/assets/survival-loot-icons.png';
const survivalSkillAtlas=new Image();survivalSkillAtlas.src='/assets/survival-four-skills-atlas.png';
const survivalTerrainImage=new Image();survivalTerrainImage.src='/assets/survival-uhd/preview.jpg';
const survivalArenaImage=new Image();survivalArenaImage.src='/assets/van-canh/battle.webp';

// 4608 x 4032 world texture, 4 x 4 tiles with two-pixel gutters. Lazy-load only visible tiles.
const survivalUhdTiles=new Map();
function drawSurvivalUhdTerrain(c,camera){
 const left=camera.x-490/camera.zoom,right=camera.x+490/camera.zoom,top=camera.y-425/camera.zoom,bottom=camera.y+425/camera.zoom;
 const visible=[];const sx=2640/4608,sy=2310/4032;
 for(let row=0;row<4;row++)for(let col=0;col<4;col++){
  const x=-780+col*660,y=-120+row*577.5;
  if(x+660<left||x>right||y+577.5<top||y>bottom)continue;
  const key=row+'-'+col;let img=survivalUhdTiles.get(key);
  if(!img){img=new Image();img.src='/assets/survival-uhd/tile-'+key+'.jpg';survivalUhdTiles.set(key,img);}
  visible.push({img,x,y,row,col});
 }
 // Keep one coherent low-resolution fallback until every visible tile is ready.
 if(!visible.every(t=>t.img.complete&&t.img.naturalWidth)){
  if(survivalTerrainImage.complete&&survivalTerrainImage.naturalWidth)c.drawImage(survivalTerrainImage,-780,-120,2640,2310);return;
 }
 for(const {img,x,y,row,col} of visible){const l=col?2:0,t=row?2:0,r=col<3?2:0,b=row<3?2:0;
  c.drawImage(img,x-l*sx,y-t*sy,(1152+l+r)*sx,(1008+t+b)*sy);
 }
}

let survivalView={phase:'idle',players:[],entries:[],leaders:[],feed:[],ranking:[],radius:1300},survivalBanner={text:'',until:0};const survivalActorPositions=new Map(),survivalAnimations=new Map();const survivalEffects={shots:[],skillBursts:[]};let survivalFxTime=0;
function applySurvival(s){if(!s)return;if(s.id!==survivalView.id||s.phase==='idle'){survivalActorPositions.clear();survivalAnimations.clear();survivalEffects.shots=[];survivalEffects.skillBursts=[];survivalFxTime=0;survivalAutoShot={id:null,until:0,event:null};survivalCameraState={x:540,y:1035,zoom:0.375,last:0};}for(const p of s.players||[]){const old=survivalView.players?.find(v=>v.id===p.id);if(p.lastReviveAt&&old&&p.lastReviveAt>old.lastReviveAt){survivalActorPositions.set(p.id,survivalPoint(p));survivalAnimations.delete(p.id);}}survivalView=s;document.getElementById('stage')?.classList.toggle('survival-active',s.phase!=='idle');}
function survivalAnimation(p,now){let a=survivalAnimations.get(p.id);if(!a){a={seen:0,facing:1};survivalAnimations.set(p.id,a);}if(p.lastAttackAt>a.seen){a.seen=p.lastAttackAt;if(Date.now()-p.lastAttackAt<1600){a.attackUntil=0;startSectAttack(a,now);const from=survivalPoint({x:p.attackFromX,y:p.attackFromY}),to=survivalPoint({x:p.attackToX,y:p.attackToY});if(survivalEffects.shots.length>=220)survivalEffects.shots.shift();survivalEffects.shots.push({sx:from.x,sy:from.y-32,tx:to.x,ty:to.y-32,kind:['kiemtu','tientu','matu','yeutu'].indexOf(p.skin),ultimate:p.lastUltimate&&p.skin!=='tientu',start:now+540,cast:false});if(p.lastUltimate){for(const t of (p.skillTargets||[]).slice(1)){const end=survivalPoint(t);survivalEffects.shots.push({sx:from.x,sy:from.y-32,tx:end.x,ty:end.y-32,kind:['kiemtu','tientu','matu','yeutu'].indexOf(p.skin),ultimate:false,start:now+540,cast:false});}if(p.skin==='tientu')survivalAddBurst(1,from.x,from.y-32,'ultimate');survivalEffects.shots=survivalEffects.shots.slice(-220);}}}return a;}
function survivalAddBurst(kind,x,y,type){const fx=survivalEffects.skillBursts;if(fx.length>=120)fx.shift();fx.push({kind,x,y,type,age:0,life:type==='cast'?.3:type==='ultimate'?1:.65});}
function drawSurvivalSprite(c,kind,frame,x,y,size,alpha=1,angle=0){
 if(!survivalSkillAtlas.complete||!survivalSkillAtlas.naturalWidth){drawClassImpactFrame(c,kind,frame,x,y,size,alpha);return;}
 const cw=survivalSkillAtlas.naturalWidth/6,ch=survivalSkillAtlas.naturalHeight/4,col=Math.max(0,Math.min(5,frame|0)),row=Math.max(0,Math.min(3,kind|0));
 c.save();c.globalAlpha*=Math.max(0,Math.min(1,alpha));c.imageSmoothingEnabled=true;c.imageSmoothingQuality='medium';c.translate(x,y);c.rotate(angle);c.drawImage(survivalSkillAtlas,col*cw,row*ch,cw,ch,-size/2,-size/2,size,size);c.restore();
}
function drawSurvivalEffects(c,now,reduced,camera){const fx=survivalEffects,dt=survivalFxTime?Math.min(.1,Math.max(0,(now-survivalFxTime)/1000)):0;survivalFxTime=now;
 const dense=(survivalView.players?.length||0)>=35,limit=reduced||dense?12:30;let shotsDrawn=0,burstsDrawn=0;
 for(let i=fx.shots.length-1;i>=0;i--){const p=fx.shots[i];if(now<p.start)continue;if(!p.cast){p.cast=true;survivalAddBurst(p.kind,p.sx,p.sy,'cast');}const k=Math.min(1,(now-p.start)/550),x=p.sx+(p.tx-p.sx)*k,y=p.sy+(p.ty-p.sy)*k;if(shotsDrawn<limit&&(!camera||survivalVisible(x,y,camera))&&(++shotsDrawn))drawSurvivalSprite(c,p.kind,reduced?2:1+Math.min(1,Math.floor(k*2)),x,y,64,1,Math.atan2(p.ty-p.sy,p.tx-p.sx));if(k>=1){survivalAddBurst(p.kind,p.tx,p.ty,p.ultimate?'ultimate':'impact');fx.shots.splice(i,1);}}
 for(let i=fx.skillBursts.length-1;i>=0;i--){const p=fx.skillBursts[i];p.age+=dt;if(p.age>=p.life){fx.skillBursts.splice(i,1);continue;}const k=p.age/p.life,cast=p.type==='cast',frame=reduced?(cast?1:3):cast?Math.min(1,Math.floor(k*2)):3+Math.min(2,Math.floor(k*3)),size=cast?64:p.type==='ultimate'?120:90;if(burstsDrawn<limit&&(!camera||survivalVisible(p.x,p.y,camera))&&(++burstsDrawn))drawSurvivalSprite(c,p.kind,frame,p.x,p.y,size,Math.min(1,(1-k)*2));}
}
let survivalCameraState={x:540,y:1035,zoom:0.375,last:0};
let survivalAutoShot={id:null,until:0,event:null};
function survivalCameraTarget(s,clock){
 const mode=s.config?.cameraMode||'auto',wide=0.375;
 let zoom=({wide,near:1.05,close:1.5,auto:wide})[mode]||wide,x=540,y=1035,focus=null,label='';
 const alive=(s.players||[]).filter(p=>p.hp>0);
 if(mode==='auto'&&alive.length){
  const lookup=new Map(alive.map(p=>[p.id,p]));
  if(survivalAutoShot.event!==s.id||clock>=survivalAutoShot.until||!lookup.has(survivalAutoShot.id)){
   let best=null,score=-Infinity;
   for(const p of alive){const q=lookup.get(p.target);if(!q)continue;const d=Math.hypot(p.x-q.x,p.y-q.y);if(d>220)continue;
    const value=(clock-(p.lastAttackAt||0)<1800?5:0)+(p.lastUltimate&&clock-(p.lastAttackAt||0)<1800?3:0)+(p.lastHitAt&&clock-p.lastHitAt<1800?2:0)+(p.kills||0)*.15-d/220;
    if(value>score){score=value;best=p;}}
   survivalAutoShot={id:best?.id??null,until:clock+4000,event:s.id};
  }
  const p=lookup.get(survivalAutoShot.id),q=p&&lookup.get(p.target);
  if(p&&q&&Math.hypot(p.x-q.x,p.y-q.y)<260){const a=survivalPoint(p),b=survivalPoint(q);x=(a.x+b.x)/2;y=(a.y+b.y)/2-30;const nearby=alive.filter(v=>Math.hypot(v.x-(p.x+q.x)/2,v.y-(p.y+q.y)/2)<230);zoom=nearby.length<=2?1.5:nearby.length<=5?1.15:.85;label=alive.length<=2?'Quyết đấu':nearby.length<=2?'PK 1vs1':'Giao tranh';}
  else if(alive.length<=10){const pts=alive.map(survivalPoint),xs=pts.map(p=>p.x),ys=pts.map(p=>p.y);x=(Math.min(...xs)+Math.max(...xs))/2;y=(Math.min(...ys)+Math.max(...ys))/2-25;zoom=Math.max(wide,Math.min(1.5,980/(Math.max(...xs)-Math.min(...xs)+250),850/(Math.max(...ys)-Math.min(...ys)+250)));label='Chung cuộc';}
 }
 if(typeof playerCamera!=='undefined'&&playerCamera&&clock<playerCamera.until){focus=(s.players||[]).find(p=>p.id===playerCamera.id);if(focus){const p=survivalPoint(focus);x=p.x;y=p.y-25;zoom=1.5;}}
 if(mode==='auto'&&s.phase==='battle'&&s.startedAt&&clock-s.startedAt<4500&&!focus){x=540;y=1035;zoom=wide;label='Toàn cảnh khai trận';}const halfX=490/zoom,halfY=425/zoom;return {zoom,x:Math.max(-780+halfX,Math.min(1860-halfX,x)),y:Math.max(-120+halfY,Math.min(2190-halfY,y)),focus:focus?.name||'',label};
}
function drawSurvivalMinimap(c,s,camera,clock){
 const x=78,y=1500,w=235,h=130,cx=x+w/2,cy=y+h/2,r=s.arenaRadius||1300,scale=Math.min((w-14)/(r*2*.9),(h-14)/(r*2*.75));
 const map=(px,py)=>({x:cx+(px-540)*scale,y:cy+(py-1060)*scale});
 luanPanel(c,x-8,y-22,w+16,h+43,'#8cbd99');luanText(c,'MINIMAP',cx,y-7,15,'#d7f6d7');
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.fillStyle='#10252c';c.fillRect(x,y,w,h);if(survivalTerrainImage.complete&&survivalTerrainImage.naturalWidth){c.globalAlpha=.85;c.drawImage(survivalTerrainImage,cx-1320*scale,cy-1180*scale,2640*scale,2310*scale);c.globalAlpha=1;}
 c.strokeStyle='#59736e';c.lineWidth=1;c.beginPath();c.ellipse(cx,cy,r*.9*scale,r*.75*scale,0,0,Math.PI*2);c.stroke();
 c.strokeStyle='#8dffc0';c.lineWidth=2;c.beginPath();c.ellipse(cx,cy,Math.max(0,s.radius)*.9*scale,Math.max(0,s.radius)*.75*scale,0,0,Math.PI*2);c.stroke();
 if(Number.isFinite(s.nextRadius)&&s.nextRadius<s.radius){c.save();c.setLineDash([3,3]);c.strokeStyle='#ffe6a0';c.beginPath();c.ellipse(cx,cy,s.nextRadius*.9*scale,s.nextRadius*.75*scale,0,0,Math.PI*2);c.stroke();c.restore();}
 for(const item of s.drops?.items||[]){const pt=survivalPoint(item),p=map(pt.x,pt.y);c.fillStyle='#ffd36e';c.fillRect(p.x-2,p.y-2,4,4);}
 const leaders=new Set((s.leaders||[]).map(p=>p.id));for(const p of s.players||[]){if(!(p.hp>0)&&!p.reviveAt)continue;const pos=survivalActorPositions.get(p.id)||survivalPoint(p),a=map(pos.x,pos.y);c.fillStyle=p.hp<=0?'#8e9ca2':leaders.has(p.id)?'#ffd16a':clock-(p.lastAttackAt||0)<1500?'#ff7777':'#e5f5eb';c.beginPath();c.arc(a.x,a.y,leaders.has(p.id)?3:2,0,Math.PI*2);c.fill();}
 const a=map(camera.x-490/camera.zoom,camera.y-425/camera.zoom);c.strokeStyle='#78caff';c.lineWidth=1.5;c.strokeRect(a.x,a.y,980/camera.zoom*scale,850/camera.zoom*scale);c.restore();for(const [dx,dy,t] of [[-.55,-.55,'Băng'],[-.55,.55,'Mộc'],[.55,-.55,'Hỏa'],[.55,.55,'U Minh'],[0,0,'Thiên Đài']])luanText(c,t,cx+dx*r*.9*scale,cy+dy*r*.75*scale,11,'#fff');luanText(c,'Bo xanh · Bo tới vàng · Cam lam',cx,y+h+12,11,'#c9e6db');
}
function survivalCameraView(s,clock,now,reduced){const target=survivalCameraTarget(s,clock),state=survivalCameraState,dt=state.last?Math.max(0,Math.min(.1,(now-state.last)/1000)):1;state.last=now;const blend=reduced?1:1-Math.exp(-dt*6);for(const k of ['x','y','zoom'])state[k]+=(target[k]-state[k])*blend;state.x=Math.max(-780+490/state.zoom,Math.min(1860-490/state.zoom,state.x));state.y=Math.max(-120+425/state.zoom,Math.min(2190-425/state.zoom,state.y));return {...state,focus:target.focus,label:target.label};}
const SURVIVAL_LAYOUT={x:540,y:1060,sx:.9,sy:.75,actorScale:.19*1.5};
function survivalVisible(x,y,camera){return Math.abs(x-camera.x)<=490/camera.zoom+180&&Math.abs(y-camera.y)<=425/camera.zoom+180;}
function survivalPoint(p){return {x:SURVIVAL_LAYOUT.x+p.x*SURVIVAL_LAYOUT.sx,y:SURVIVAL_LAYOUT.y+p.y*SURVIVAL_LAYOUT.sy};}
function survivalName(c,p,x,y,w=130){const focus=typeof playerCamera!=='undefined'&&playerCamera&&Date.now()<playerCamera.until&&playerCamera.id===p.id;luanText(c,p.name,x,y,focus?21:16,focus?'#ffe08c':'#edf6ee','center',w);}
function drawSurvival(c,A,now){const s=survivalView;if(s.phase==='idle')return;const clock=Date.now();c.save();c.fillStyle='#0b1924';c.fillRect(0,0,1080,1920);if(survivalArenaImage.complete&&survivalArenaImage.naturalWidth)c.drawImage(survivalArenaImage,0,0,1080,1920);const shade=c.createLinearGradient(0,0,0,1920);shade.addColorStop(0,'#071b3270');shade.addColorStop(.42,'#0b25300f');shade.addColorStop(.74,'#061a2608');shade.addColorStop(1,'#071927d0');c.fillStyle=shade;c.fillRect(0,0,1080,1920);c.restore();
 luanPanel(c,55,65,970,170,'#8cbd99');luanSword(c,124,164,-.45,66);luanSword(c,956,164,.45,66);luanText(c,'LOẠN ĐẤU SINH TỒN',540,126,44,'#d7f6d7','center',760);luanText(c,'VẠN DẶM · NGŨ VỰC TRANH PHONG',540,192,18,'#b9d1c1');
 if(s.phase==='countdown'||s.phase==='register'){
  luanPanel(c,100,300,880,210,'#98b99a');luanText(c,s.phase==='countdown'?'CHIẾN TRƯỜNG SẮP MỞ':'TỰ ĐỘNG CHỌN NGƯỜI TRÊN SÂN',540,355,29,'#e9e6b7');luanText(c,luanClock(s.deadline),540,439,57,'#ffffff');
  luanText(c,'Tối đa 50 người · Thiếu người thật thêm bot đủ 50',540,610,29,'#bcebc9');luanText(c,'Gõ #loandau để ưu tiên giữ suất',540,670,28,'#ffe3a1');luanText(c,'Tự chọn người trên sân · #loandau ưu tiên giữ suất',540,725,23,'#c6d8da');
  luanPanel(c,90,830,900,585,'#8eb895');for(let i=0;i<Math.min(20,s.entries.length);i++){const x=135+i%2*450,y=890+Math.floor(i/2)*47;luanText(c,(i+1)+'. '+s.entries[i].name,x,y,22,'#e4eadb','left',400);}if(!s.entries.length)luanText(c,'Chờ giữ suất · Khi khai chiến tự lấy người thật đang trên sân',540,1060,23,'#a6c5c1');
  luanText(c,'3 lượt hồi sinh · Mỗi 5 xu +1 lượt',540,1500,28,'#f1d397');luanText(c,'Linh hồn chờ 3 giây · Hồi đầy máu · Hết lượt mới bị loại',540,1560,24,'#c1d3cd');luanText(c,s.testing?'ĐANG THỬ NGHIỆM · Người mẫu không nhận thưởng':'Thời gian trận: '+s.runConfig.durationSec+' giây',540,1650,24,'#a5e6c9');
 }else if(s.phase==='result'){
  drawSurvivalResults(c,A,s,clock,now);
 }else{
  luanPanel(c,70,280,940,110,'#9bbda3');luanText(c,'CÒN ĐẤU '+(s.contenders??s.alive)+' / '+s.players.length,305,334,30,'#d0f7d6');luanText(c,luanClock(s.deadline),830,334,37,'#ffe1a5');
  const radius=Math.max(0,s.radius),reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const camera=survivalCameraView(s,clock,now,reduced);c.save();c.beginPath();c.rect(50,610,980,850);c.clip();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.translate(540,1035);c.scale(camera.zoom,camera.zoom);c.translate(-camera.x,-camera.y);
  c.fillStyle='#101e25';c.fillRect(-780,-120,2640,2310);drawSurvivalUhdTerrain(c,camera);
  c.save();c.beginPath();c.rect(-780,-120,2640,2310);c.clip();c.fillStyle='#16394a22';c.beginPath();c.rect(-780,-120,2640,2310);c.ellipse(SURVIVAL_LAYOUT.x,SURVIVAL_LAYOUT.y,radius*SURVIVAL_LAYOUT.sx,radius*SURVIVAL_LAYOUT.sy,0,0,Math.PI*2,true);c.fill('evenodd');c.strokeStyle=s.finaleStartedAt?'#ffbd79':'#9ff6bc';c.lineWidth=s.finaleStartedAt?5:4;c.shadowColor=s.finaleStartedAt?'#ff9c58':'#68e6b6';c.shadowBlur=reduced?0:s.finaleStartedAt?14+Math.sin(now/250)*5:12;c.beginPath();c.ellipse(SURVIVAL_LAYOUT.x,SURVIVAL_LAYOUT.y,radius*SURVIVAL_LAYOUT.sx,radius*SURVIVAL_LAYOUT.sy,0,0,Math.PI*2);c.stroke();c.restore();
  drawSurvivalLoot(c,s,clock,reduced);
  const prominent=new Set([...s.players].sort((a,b)=>b.kills-a.kills||b.damage-a.damage).slice(0,5).map(p=>p.id));const scale=SURVIVAL_LAYOUT.actorScale,nameRows=[];
  for(const p of [...s.players].sort((a,b)=>a.y-b.y)){const target=survivalPoint(p),prior=survivalActorPositions.get(p.id)||target,blend=reduced?1:.15,pt={x:prior.x+(target.x-prior.x)*blend,y:prior.y+(target.y-prior.y)*blend};survivalActorPositions.set(p.id,pt);if(!survivalVisible(pt.x,pt.y,camera))continue;const alive=p.hp>0,age=clock-p.lastAttackAt,anim=survivalAnimation(p,now),frame=alive?sectAttackFrame(anim,now):0,base=A[p.skin]||A.kiemtu,kind=base._sectCell||0,moving=alive&&!reduced&&Math.hypot(target.x-prior.x,target.y-prior.y)>2&&frame===0;const opponent=s.players.find(v=>v.id===p.target);if(moving)anim.facing=target.x>=prior.x?1:-1;else if(opponent)anim.facing=opponent.x>=p.x?1:-1;c.save();c.globalAlpha=alive?1:.2;c.translate(pt.x,pt.y);if(anim.facing<0)c.scale(-1,1);if(!alive)c.rotate(-.3);else if(!reduced)c.rotate(frame===2?-.06:frame===3?.08:0);drawEquipmentSetAura(c,p,0,0,scale,'back');drawSectWings(c,p,0,0,scale,1,frame||1);drawWithEquipmentSetGlow(c,p,scale,()=>{if(moving){drawSectWalk(c,base,now,0,0,scale,kind);}else drawSectArt(c,sectMotionArt({...base,_frame:frame||1},anim,now),0,0,scale);});drawEquipmentSetAura(c,p,0,0,scale,'front');if(frame===3)globalThis.SECT_PHAP_BAO_FX?.attack(p,now);if(typeof drawSectPhapBao==='function')drawSectPhapBao(c,p,90*scale,-145*scale,now,Math.min(1,scale*2));globalThis.SECT_LINH_SUNG_ART?.draw(c,p,0,0,scale,now);c.restore();drawSurvivalRevival(c,A,p,pt,clock,reduced);drawSurvivalPickupBuff(c,p,pt,clock,reduced);if(p.reviveAt){/* Countdown is rendered with the soul effect. */}else if(alive&&(s.players.length<=36||prominent.has(p.id))){luanText(c,'Hồi sinh '+p.revivesLeft+'/3',pt.x,pt.y+55,12,'#a5f4de','center',120);}
   if(alive){c.save();const w=s.players.length>36?45:70,h=6,ratio=Math.max(0,Math.min(1,p.hp/p.maxHp));
   c.fillStyle='rgba(0,0,0,.90)';c.beginPath();c.roundRect(pt.x-w/2-1,pt.y-260*scale-17,w+2,6,3);c.fill();
   if(ratio>0){c.fillStyle=ratio>.5?'#54b78a':ratio>.2?'#c7a45b':'#ce6678';c.beginPath();c.roundRect(pt.x-w/2,pt.y-260*scale-16,w*ratio,4,2);c.fill();}
   for(let life=0;life<3;life++){c.fillStyle=life<p.revivesLeft?'#91ffe0':'#445d58';c.beginPath();c.arc(pt.x-w/2+4+life*8,pt.y-260*scale-4,2,0,Math.PI*2);c.fill();}if(p.revivesLeft>3)luanText(c,"+"+(p.revivesLeft-3),pt.x+w/2,pt.y-260*scale-4,13,"#91ffe0");c.restore();drawSurvivalSkillStatus(c,p,pt,clock,reduced);nameRows.push({v:p,x:pt.x,y:pt.y+18,width:148});if(p.lastDamage>0&&clock-p.lastHitAt<800&&p.lastHitAt&&(s.players.length<=36||prominent.has(p.id))){const y=pt.y-95-(clock-p.lastHitAt)/50;if(p.lastHitCritical)drawSectCritBadge(c,p.lastDamage,pt.x,y,16);else luanText(c,'-'+p.lastDamage,pt.x,y,16,'#ffffff','center',150);}}
  }
  drawSurvivalEffects(c,now,reduced,camera);c.restore();if(typeof drawLiveNameBatch==='function')drawLiveNameBatch(c,nameRows,{sx:540,sy:1035,cx:camera.x,cy:camera.y,zoom:camera.zoom,clip:{x:50,y:610,w:980,h:850}});luanText(c,(camera.focus?'Theo '+camera.focus+' · ':camera.label?camera.label+' · ':'')+'Camera '+camera.zoom.toFixed(2)+'×',1000,1440,14,'#d8e5dc','right',800);
  luanPanel(c,75,400,440,200,'#9bbca1');luanText(c,'TOP HẠ GỤC',295,430,22,'#e7dfad');const top=[...s.players].sort((a,b)=>b.kills-a.kills||b.damage-a.damage).slice(0,5);top.forEach((p,i)=>{luanText(c,(i+1)+'. '+p.name,100,462+i*28,17,'#deeadd','left',300);luanText(c,p.kills,490,462+i*28,18,'#ffe2a2','right',55);});
  luanPanel(c,565,400,440,200,s.finaleStartedAt?'#e0a96f':'#9bbca1');luanText(c,s.finaleStartedAt?'VÕ GIẢ CHUNG CUỘC':'DIỄN BIẾN CHIẾN TRƯỜNG',785,430,18,s.finaleStartedAt?'#ffe0af':'#e7dfad');if(s.finaleStartedAt){(s.finalists||[]).slice(0,10).forEach((p,i)=>luanText(c,(i+1)+'. '+p.name+(p.reviveAt?' · Hồi':''),585+Math.floor(i/5)*210,462+i%5*28,14,'#ffead4','left',195));}else s.feed.slice(-5).forEach((f,i)=>luanText(c,f.killerName+' hạ '+f.name+(f.reviveAt?' · hồi sinh':' · loại'),590,462+i*28,16,'#dce6db','left',390));
  luanPanel(c,340,1480,640,165,'#9dbf9b');luanText(c,'Bo '+Math.round(radius/(s.arenaRadius||1300)*100)+'% · Vật phẩm '+(s.drops?.items.length||0)+' · Chờ hồi '+(s.respawning||0),660,1530,22,'#caf1cc');luanText(c,s.drops?.enabled?'Linh Dược +25% HP · Hộ Thân 6s · Phong Hành 8s':'Vật phẩm đang tắt · Ngoài bo mất HP theo thời gian',660,1590,16,'#e8c1af','center',610);
  drawSurvivalMinimap(c,s,camera,clock);
  drawSurvivalHighlights(c,s,clock,reduced);
  luanText(c,'3 lượt ban đầu · 5 xu +1 lượt hồi sinh',540,1810,22,'#c5d4cb');
 }
 if(clock<survivalBanner.until){luanPanel(c,150,1830,780,58,'#a7c299');luanText(c,survivalBanner.text,540,1859,21,'#e8ebbd','center',730);}
}

function drawSurvivalRevival(c,A,p,pt,clock,reduced){
 const waiting=p.hp<=0&&p.reviveAt>0,reborn=p.hp>0&&p.lastReviveAt>0&&clock-p.lastReviveAt<1500;
 if(!waiting&&!reborn)return;
 c.save();
 if(waiting){
  const duration=survivalView.respawnMs||3000,progress=Math.max(0,Math.min(1,(clock-(p.downAt||p.reviveAt-duration))/duration)),point=survivalPoint({x:p.deathX??p.x,y:p.deathY??p.y}),x=point.x,y=point.y,remaining=Math.max(0,Math.ceil((p.reviveAt-clock)/1000));
  c.save();c.globalAlpha=reduced?.45:.65*(1-progress*.65);c.globalCompositeOperation='screen';
  if(!reduced){c.shadowColor='#8effdf';c.shadowBlur=14;}
  drawSectArt(c,{...(A[p.skin]||A.kiemtu),_frame:1},x,y-(reduced?42:18+progress*70),SURVIVAL_LAYOUT.actorScale*(reduced?.8:1-progress*.22));c.restore();
  c.save();c.translate(x,y-8);c.strokeStyle='#83e6d0';c.lineWidth=2;c.globalAlpha=.7;c.beginPath();c.ellipse(0,0,30,12,0,0,Math.PI*2);c.stroke();
  if(!reduced){const n=survivalView.respawning>15?4:8;c.fillStyle='#d8fff2';for(let i=0;i<n;i++){const a=i*Math.PI*2/n+progress*5,r=18+progress*11;c.beginPath();c.arc(Math.cos(a)*r,Math.sin(a)*r*.4-progress*55,1.8,0,Math.PI*2);c.fill();}}
  c.restore();
  const cy=y-48;c.save();c.fillStyle='#102c30e8';c.strokeStyle='#86f4d7';c.lineWidth=2;c.beginPath();c.arc(x,cy,16,0,Math.PI*2);c.fill();c.beginPath();c.arc(x,cy,16,-Math.PI/2,-Math.PI/2+Math.PI*2*(1-progress));c.stroke();c.restore();
  luanText(c,String(remaining),x,cy,19,'#e4fff1','center',32);
  luanText(c,'CHỜ HỒI SINH',x,y+12,11,'#afffe4','center',115);
 }else{
  const age=Math.max(0,clock-p.lastReviveAt)/1500,fade=1-age,x=pt.x,y=pt.y;
  c.save();c.globalAlpha=fade;c.translate(x,y-6);c.strokeStyle='#b7ffe7';c.lineWidth=2;if(!reduced){c.shadowColor='#63ffd0';c.shadowBlur=16;}
  for(let ring=0;ring<2;ring++){c.save();if(!reduced)c.rotate((ring?-1:1)*age*1.8);c.beginPath();c.ellipse(0,0,36+ring*12+(reduced?0:age*22),14+ring*5,0,0,Math.PI*2);c.stroke();c.restore();}
  if(!reduced){const glow=c.createLinearGradient(0,0,0,-130);glow.addColorStop(0,'#a5ffe680');glow.addColorStop(1,'#a5ffe600');c.fillStyle=glow;c.fillRect(-24,-130,48,130);c.fillStyle='#ecffb9';for(let i=0;i<8;i++){const a=i*Math.PI/4+age*2,r=24+age*55;c.beginPath();c.arc(Math.cos(a)*r,-20+Math.sin(a)*r*.5-age*30,2,0,Math.PI*2);c.fill();}}
  c.restore();c.save();c.globalAlpha=fade;luanText(c,'HỒI SINH',x,y-95-(reduced?0:age*20),16,'#efffc4','center',130);c.restore();
 }
 c.restore();
}


function survivalNumber(value){return Math.max(0,Number(value)||0).toLocaleString('vi-VN');}
function survivalDuration(ms){const sec=Math.max(0,Math.floor((ms||0)/1000));return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');}
function drawSurvivalHighlights(c,s,clock,reduced){
 const fresh=(s.highlights||[]).filter(h=>clock>=h.at&&clock-h.at<3200),h=fresh.sort((a,b)=>b.count-a.count||b.at-a.at)[0];
 if(!h&&!s.finaleStartedAt)return;
 const hot=!!h,title=h?h.label:'CHUNG CUỘC · TRANH NGÔI CHÍ TÔN',subtitle=h?h.name+' · '+h.count+' hạ gục liên tiếp':'Còn '+s.contenders+' võ giả · Tính cả người chờ hồi sinh';
 c.save();if(!reduced&&h)c.globalAlpha=Math.min(1,(clock-h.at+120)/180,(h.at+3200-clock)/400);luanPanel(c,115,1662,850,105,hot?'#edbd79':'#d98f69');luanText(c,title,540,1694,hot?31:25,'#ffe1a5','center',790);luanText(c,subtitle,540,1736,20,'#ecddc2','center',790);c.restore();
}
function drawSurvivalResults(c,A,s,clock,now){
 const rawElapsed=Math.max(0,clock-(s.finishedAt||clock)),elapsed=Math.max(0,rawElapsed-10000),rows=s.ranking||[],first=rows[0],hero=s.players.find(p=>p.id===first?.id),pages=Math.max(1,Math.ceil(rows.length/5)),page=Math.min(pages-1,Math.max(0,Math.floor((elapsed-7000)/4000))),stats=s.summary||{};
 if(rawElapsed<10000){
  luanPanel(c,55,330,970,1060,'#d6bf7e');luanText(c,'TOP 5 · VINH DANH & PHẦN THƯỞNG',540,390,32,'#ffe0a0');
  luanText(c,'Đạo hữu',110,480,26,'#e9efdf','left');luanText(c,'Tu vi',660,480,26,'#a6f5cd','right');luanText(c,'Linh Thạch',970,480,26,'#ffe0a0','right');
  rows.slice(0,5).forEach((p,i)=>{const y=575+i*148;luanPanel(c,80,y-49,920,120,i===0?'#d6bf7e':'#809e92');luanText(c,'#'+p.rank+' '+p.name,110,y,26,'#f4f3e5','left',420);luanText(c,'+'+survivalNumber(p.reward),660,y,29,'#a6f5cd','right',190);luanText(c,'+'+survivalNumber(p.stones),970,y,29,'#ffe0a0','right',260);luanText(c,p.bot?'BOT · Không thưởng':s.testing?'Trận thử':'Hạ '+p.kills+' · Sát thương '+survivalNumber(p.damage),110,y+37,21,'#c5d8db','left',860);});
  luanText(c,'Tu vi gồm tham gia + hạ gục + thưởng hạng',540,1330,23,'#c5d8db');
 }else if(elapsed<7000&&hero){
  luanText(c,'CHIẾN TRƯỜNG ĐÃ PHÂN ĐỊNH',540,315,32,'#eaf0c3');drawLuanCrown(c,540,420);luanText(c,hero.name,540,490,40,'#ffe2a1');luanText(c,hero.bot?'QUÁN QUÂN BOT':s.testing?'ĐỨNG ĐẦU TRẬN THỬ':'SINH TỒN CHÍ TÔN',540,547,25,'#b8f0cd');drawLuanWinnerHalo(c,now);drawEquipmentSetAura(c,hero,540,1020,1.05,'back');drawSectWings(c,hero,540,1020,1.05);drawSectArt(c,{...(A[hero.skin]||A.kiemtu),_frame:1},540,1020,1.05);drawEquipmentSetAura(c,hero,540,1020,1.05,'front');
  luanPanel(c,105,1110,870,350,'#d6bf7e');luanText(c,'THÀNH TÍCH QUÁN QUÂN',540,1154,25,'#ffe1ac');luanText(c,'Sát thương: '+survivalNumber(first.damage),540,1210,27,'#f2f5e6');luanText(c,'Hạ '+first.kills+' · Chết '+first.deaths+' · Hồi sinh '+first.revivesUsed+'/'+(3+(first.giftRevives||0)),540,1265,24,'#bce8cf');luanText(c,'Chuỗi cao nhất: '+(first.maxChain||0)+' · Tuyệt chiêu: '+(first.ultimates||0),540,1320,23,'#d8c1ff');luanText(c,hero.bot?'BOT · KHÔNG NHẬN THƯỞNG':s.testing?'TRẬN THỬ · KHÔNG NHẬN THƯỞNG':'Thưởng: +'+survivalNumber(first.reward)+' tu vi',540,1390,26,'#ffe0a2');
  luanText(c,'Bảng chi tiết '+rows.length+' võ giả mở sau '+Math.ceil((7000-elapsed)/1000)+' giây',540,1570,25,'#e8dfc0');
 }else{
  luanText(c,'CHIẾN TÍCH TOÀN TRƯỜNG',540,300,32,'#ffe3ad');luanText(c,(stats.realPlayers||0)+' người thật · '+(stats.bots||0)+' bot · '+survivalNumber(stats.totalDamage)+' sát thương',540,353,22,'#bce8cf');luanText(c,'Trang '+(page+1)+' / '+pages+' · Tự đổi mỗi 4 giây',540,398,20,'#b6c8cf');
  rows.slice(page*5,page*5+5).forEach((p,i)=>{const y=440+i*223;luanPanel(c,80,y,920,205,p.rank<=3?'#d0b17b':'#809e92');luanText(c,'#'+p.rank+' · '+p.name,115,y+30,26,p.rank<=3?'#ffe0a0':'#e7f0e7','left',820);luanText(c,'Sát thương: '+survivalNumber(p.damage),115,y+76,22,'#f3f6ed','left',450);luanText(c,'Hạ '+p.kills+' · Chết '+p.deaths,600,y+76,22,'#ffc4ab','left',350);luanText(c,'Hồi '+p.revivesUsed+'/'+(3+(p.giftRevives||0))+' · Chuỗi '+(p.maxChain||0),115,y+119,21,'#abf0d1','left',440);luanText(c,'Bạo '+(p.criticals||0)+' · Skill '+(p.ultimates||0),600,y+119,21,'#d8bdff','left',350);luanText(c,'Hồi máu '+survivalNumber(p.healingDone)+' · Chắn '+survivalNumber(p.shieldAbsorbed)+' · Nhặt '+(p.pickupsCollected||0),115,y+142,16,'#a7dbe5','left',760);luanText(c,'Sống sót '+survivalDuration(p.survivedMs),115,y+165,20,'#c5d8db','left',430);luanText(c,p.bot?'BOT · KHÔNG THƯỞNG':s.testing?'THỬ NGHIỆM':'+'+survivalNumber(p.reward)+' TV · +'+survivalNumber(p.stones)+' LT',965,y+165,22,'#ffe0a3','right',390);});
 }
 luanText(c,'Hết giờ: so tỷ lệ HP, hạ gục, sát thương · Thưởng chốt một lần',540,1688,19,'#bcd0c8');luanText(c,'Trở lại sân chính sau '+luanClock(s.deadline),540,1790,25,'#e8dfc3');
}


function drawSurvivalSkillStatus(c,p,pt,clock,reduced){
 if(!p.skillCooldownMs)return;
 const x=pt.x,y=pt.y-260*SURVIVAL_LAYOUT.actorScale+8,color=p.skillColor||'#b7f1e1',left=Math.max(0,p.skillReadyAt-clock),ready=left===0,progress=Math.max(0,Math.min(1,1-left/p.skillCooldownMs));
 c.save();c.fillStyle='#10252be8';c.fillRect(x-24,y-4,34,5);c.fillStyle=color;c.fillRect(x-24,y-4,34*progress,5);c.strokeStyle=color;c.lineWidth=1;c.beginPath();c.arc(x-32,y-2,6,0,Math.PI*2);c.fillStyle=ready?color:'#18252d';c.fill();c.stroke();c.restore();
 luanText(c,p.skillIcon||'K',x-32,y-2,8,ready?'#0d1b2b':color,'center',10);luanText(c,ready?(p.aiHolding?'GIỮ':'SẴN'):Math.ceil(left/1000)+'s',x+22,y-2,9,color,'center',28);
 if(p.shield>0&&clock<p.shieldUntil){drawSurvivalSprite(c,1,3,x,pt.y-36,112,.85);c.save();c.strokeStyle='#93dfff';c.fillStyle='#83dfff12';c.globalAlpha=reduced?.7:.65+Math.sin(clock/160)*.12;c.lineWidth=2;c.beginPath();c.ellipse(x,pt.y-34,35,45,0,0,Math.PI*2);c.fill();c.stroke();c.fillStyle='#91dfff';c.fillRect(x-22,pt.y-260*SURVIVAL_LAYOUT.actorScale-23,44*Math.min(1,p.shield/(p.maxHp*.2)),3);c.restore();}
 if(p.lastHeal>0&&clock-p.lastHealAt>=0&&clock-p.lastHealAt<1000){const u=(clock-p.lastHealAt)/1000;c.save();c.globalAlpha=1-u;luanText(c,(p.lastLinhSungHealAt===p.lastHealAt?'LINH SỦNG ':'')+'+'+p.lastHeal+' HP',x,pt.y-95-(reduced?0:u*28),16,'#9fffc4','center',210);c.restore();}
 if(p.lastShieldDamage>0&&clock-p.lastShieldHitAt>=0&&clock-p.lastShieldHitAt<800&&(survivalView.players.length<=36||p.lastShieldDamage>p.maxHp*.08)){c.save();c.globalAlpha=1-(clock-p.lastShieldHitAt)/800;luanText(c,'Khiên -'+p.lastShieldDamage,x,pt.y-110,12,'#9fdfff','center',130);c.restore();}
 const age=clock-p.skillLastCastAt;if(!p.skillLastCastAt||age<0||age>1100)return;
 c.save();c.globalAlpha=1-age/1100;c.strokeStyle=color;c.lineWidth=2;
 if(p.skin==='yeutu'&&p.skillTargets?.length){const t=survivalPoint(p.skillTargets[0]);c.beginPath();c.ellipse(t.x,t.y-10,105,84,0,0,Math.PI*2);c.stroke();}
 if(p.skin==='matu'&&p.lastHealAt===p.skillLastCastAt&&p.skillTargets?.length){const t=survivalPoint(p.skillTargets[0]),u=reduced?.5:Math.min(1,age/650);c.beginPath();c.moveTo(t.x,t.y-30);c.quadraticCurveTo((t.x+x)/2,(t.y+pt.y)/2-75,x,pt.y-35);c.stroke();c.fillStyle='#c5ffcd';c.beginPath();c.arc(t.x+(x-t.x)*u,t.y-30+(pt.y-t.y)*u-28*Math.sin(u*Math.PI),3,0,Math.PI*2);c.fill();}
 if(p.skin==='kiemtu'&&p.skillTargets?.length>1){const end=survivalPoint(p.skillTargets[p.skillTargets.length-1]);c.beginPath();c.moveTo(x,pt.y-32);c.lineTo(end.x,end.y-32);c.stroke();}
 c.restore();
}


function drawSurvivalLoot(c,s,clock,reduced){
 const specs={heal:{col:0,name:'Linh Dược',color:'#8ef0b0'},shield:{col:1,name:'Hộ Thân',color:'#8ad3ff'},speed:{col:2,name:'Phong Hành',color:'#ffe09a'}};
 for(const item of s.drops?.items||[]){const spec=specs[item.type];if(!spec)continue;const pt=survivalPoint(item),remaining=item.expiresAt-clock;if(remaining<=0)continue;c.save();c.globalAlpha=remaining<3000&&!reduced?.6+.3*Math.sin(clock/120):1;c.fillStyle='#12333a70';c.strokeStyle=spec.color;c.lineWidth=1.5;c.beginPath();c.ellipse(pt.x,pt.y+3,23,9,0,0,Math.PI*2);c.fill();c.stroke();const lift=reduced?0:Math.sin(clock/260+item.bornAt)*3-Math.max(0,1-(clock-item.bornAt)/450)*70;
  if(survivalLootAtlas.complete&&survivalLootAtlas.naturalWidth){const cw=survivalLootAtlas.naturalWidth/3,ch=survivalLootAtlas.naturalHeight;c.drawImage(survivalLootAtlas,spec.col*cw,0,cw,ch,pt.x-25,pt.y-45+lift,50,50);}else{c.fillStyle=spec.color;c.beginPath();c.arc(pt.x,pt.y-15,10,0,Math.PI*2);c.fill();}
  luanText(c,spec.name,pt.x,pt.y+18,11,spec.color,'center',120);c.restore();
 }
}
function drawSurvivalPickupBuff(c,p,pt,clock,reduced){
 if(p.hp<=0)return;
 if(p.speedUntil>clock){c.save();c.strokeStyle='#ffe4a1';c.lineWidth=2;c.globalAlpha=.65;for(let i=0;i<2;i++){c.beginPath();c.moveTo(pt.x-25-i*7,pt.y-8+i*9);c.quadraticCurveTo(pt.x-5,pt.y-20,pt.x+20,pt.y-3+i*9);c.stroke();}c.restore();}
 if(p.lastPickupAt>0&&clock-p.lastPickupAt>=0&&clock-p.lastPickupAt<1200){c.save();const age=(clock-p.lastPickupAt)/1200;c.globalAlpha=1-age;c.strokeStyle=({heal:'#9affbf',shield:'#9cddff',speed:'#ffe3a0'})[p.lastPickupType];c.lineWidth=2;c.beginPath();c.ellipse(pt.x,pt.y,24+(reduced?0:age*25),10+(reduced?0:age*10),0,0,Math.PI*2);c.stroke();luanText(c,p.lastPickupLabel||'Đã nhặt',pt.x,pt.y+50,12,c.strokeStyle,'center',150);c.restore();}
}
