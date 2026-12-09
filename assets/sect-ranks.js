// Four class atlases: 8 walking frames and 6 attack frames; source rectangles are integer pixels.
const sectMotionData={"version":1,"grid":{"columns":4,"rows":4},"clips":{"walk":{"frames":[0,1,2,3,4,5,6,7],"fps":10,"loop":true},"attack":{"frames":[8,9,10,11,12,13],"fps":8,"loop":false}},"characters":[{"id":"kiem_tu","name":"Kiếm Tu","file":"kiem_tu.png","width":1254,"height":1254,"frames":[{"x":0,"y":0,"w":314,"h":314},{"x":314,"y":0,"w":313,"h":314},{"x":627,"y":0,"w":313,"h":314},{"x":940,"y":0,"w":314,"h":314},{"x":0,"y":314,"w":314,"h":313},{"x":314,"y":314,"w":313,"h":313},{"x":627,"y":314,"w":313,"h":313},{"x":940,"y":314,"w":314,"h":313},{"x":0,"y":627,"w":314,"h":313},{"x":314,"y":627,"w":313,"h":313},{"x":627,"y":627,"w":313,"h":313},{"x":940,"y":627,"w":314,"h":313},{"x":0,"y":940,"w":314,"h":314},{"x":314,"y":940,"w":313,"h":314}]},{"id":"tien_tu","name":"Tiên Tu","file":"tien_tu.png","width":1254,"height":1254,"frames":[{"x":0,"y":0,"w":314,"h":314},{"x":314,"y":0,"w":313,"h":314},{"x":627,"y":0,"w":313,"h":314},{"x":940,"y":0,"w":314,"h":314},{"x":0,"y":314,"w":314,"h":313},{"x":314,"y":314,"w":313,"h":313},{"x":627,"y":314,"w":313,"h":313},{"x":940,"y":314,"w":314,"h":313},{"x":0,"y":627,"w":314,"h":313},{"x":314,"y":627,"w":313,"h":313},{"x":627,"y":627,"w":313,"h":313},{"x":940,"y":627,"w":314,"h":313},{"x":0,"y":940,"w":314,"h":314},{"x":314,"y":940,"w":313,"h":314}]},{"id":"ma_tu","name":"Ma Tu","file":"ma_tu.png","width":1254,"height":1254,"frames":[{"x":0,"y":0,"w":314,"h":314},{"x":314,"y":0,"w":313,"h":314},{"x":627,"y":0,"w":313,"h":314},{"x":940,"y":0,"w":314,"h":314},{"x":0,"y":314,"w":314,"h":313},{"x":314,"y":314,"w":313,"h":313},{"x":627,"y":314,"w":313,"h":313},{"x":940,"y":314,"w":314,"h":313},{"x":0,"y":627,"w":314,"h":313},{"x":314,"y":627,"w":313,"h":313},{"x":627,"y":627,"w":313,"h":313},{"x":940,"y":627,"w":314,"h":313},{"x":0,"y":940,"w":314,"h":314},{"x":314,"y":940,"w":313,"h":314}]},{"id":"yeu_tu","name":"Yêu Tu","file":"yeu_tu.png","width":1254,"height":1254,"frames":[{"x":0,"y":0,"w":314,"h":314},{"x":314,"y":0,"w":313,"h":314},{"x":627,"y":0,"w":313,"h":314},{"x":940,"y":0,"w":314,"h":314},{"x":0,"y":314,"w":314,"h":313},{"x":314,"y":314,"w":313,"h":313},{"x":627,"y":314,"w":313,"h":313},{"x":940,"y":314,"w":314,"h":313},{"x":0,"y":627,"w":314,"h":313},{"x":314,"y":627,"w":313,"h":313},{"x":627,"y":627,"w":313,"h":313},{"x":940,"y":627,"w":314,"h":313},{"x":0,"y":940,"w":314,"h":314},{"x":314,"y":940,"w":313,"h":314}]}]};
const sectMotionImages=sectMotionData.characters.map(character=>{const image=new Image();image.src=new URL('characters-25d/'+character.file,document.currentScript.src).href;return image;});
function drawSectMotion(ctx,kind,clip,frame,x,y,s,ay=1){
 const image=sectMotionImages[kind],data=sectMotionData.characters[kind],indices=sectMotionData.clips[clip]?.frames;
 if(!image?.complete||!image.naturalWidth||!indices)return false;
 const index=clip==='walk'?((Math.floor(frame)%indices.length)+indices.length)%indices.length:Math.max(0,Math.min(indices.length-1,Math.floor(frame)));
 const rect=data.frames[indices[index]];
 ctx.drawImage(image,rect.x,rect.y,rect.w,rect.h,x-130*s,y-260*s*ay,260*s,260*s);return true;
}
function sectMotionArt(im,actor,now=performance.now()){
 if(actor?.attackStart===undefined||now>=actor.attackUntil)return im;
 const age=Math.max(0,now-actor.attackStart),steps=[0,180,360,540,700,840];
 let frame=0;for(let i=1;i<steps.length;i++)if(age>=steps[i])frame=i;
 return {...im,_motionClip:'attack',_motionFrame:frame};
}
function drawSectWalk(ctx,im,now,x,y,s,offset=0){
 const kind=im?._sectCell||0;
 if(drawSectMotion(ctx,kind,'walk',Math.floor(now/100+offset),x,y,s))return true;
 if(typeof sectWalkAtlas!=='undefined'&&sectWalkAtlas.complete&&sectWalkAtlas.naturalWidth){const cw=sectWalkAtlas.naturalWidth/6,ch=sectWalkAtlas.naturalHeight/4;ctx.drawImage(sectWalkAtlas,(Math.floor(now/105+offset)%6)*cw,kind*ch,cw,ch,x-130*s,y-260*s,260*s,260*s);return true;}
 return drawSectArt(ctx,im,x,y,s);
}


// Ranking is independent of gifts. Names are always inserted with textContent.
const SECT_ROLES=['Tông Chủ','Phó Tông Chủ','Trưởng Lão','Đường Chủ','Hương Chủ'];
function sectTop(people){return [...people].filter(v=>Number.isFinite(v.tuvi)&&v.tuvi>0).sort((a,b)=>b.tuvi-a.tuvi||(a.joinedAt||0)-(b.joinedAt||0)||String(a.id||a.name).localeCompare(String(b.id||b.name))).slice(0,5)}
function renderSect(people,rankId){
 const top=sectTop(people),council=document.getElementById('sectCouncil'),rank=document.getElementById(rankId);
 council.replaceChildren();rank.replaceChildren();
 for(let i=0;i<5;i++){
  const v=top[i],li=document.createElement('li'),a=document.createElement('span'),b=document.createElement('span');
  a.textContent=SECT_ROLES[i];a.style.color=SECT_ROLE_COLORS[i];b.textContent=v?v.name:'Chưa có';if(v){const sub=document.createElement('small');sub.className='sect-realm';sub.textContent=sectRealmLabel(v.tuvi);sub.style.color=sectRealmColor(v.tuvi);b.append(sub);}li.append(a,b);council.append(li);
  const row=document.createElement('li'),name=document.createElement('span'),score=document.createElement('span');name.textContent=v?v.name:'Trống';if(v){const sub=document.createElement('small');sub.className='sect-realm';sub.textContent=sectRealmLabel(v.tuvi);sub.style.color=sectRealmColor(v.tuvi);name.append(sub);}score.textContent=v?`${v.tuvi} TV`:'—';row.append(name,score);rank.append(row);
 }
 const slots=[0,1,2,3,4],roleIndex=[0,1,2,3,4];
 document.querySelectorAll('.sect-role').forEach((el,i)=>{const v=top[roleIndex[i]];el.replaceChildren();const role=document.createElement('span');role.textContent=SECT_ROLES[i];role.style.color=SECT_ROLE_COLORS[i];const player=document.createElement('span');player.textContent=v?' · '+v.name:' · Trống';player.style.color='#f6f0fa';el.append(role,player);const realm=document.createElement('small');realm.className='sect-realm';realm.textContent=v?sectRealmLabel(v.tuvi):'Chưa có người giữ chức';realm.style.color=v?sectRealmColor(v.tuvi):'#c7bacf';el.append(realm);el.title=v?`${v.tuvi} tu vi`: 'Chưa có người giữ chức';});
 return top;
}

const SECT_REALMS=[["Luyện Khí",0],["Trúc Cơ",10000],["Kim Đan",40000],["Nguyên Anh",90000],["Hóa Thần",160000],["Luyện Hư",250000],["Hợp Thể",360000],["Đại Thừa",490000],["Độ Kiếp",640000],["Nhân Tiên",810000],["Địa Tiên",1000000],["Thiên Tiên",1210000],["Chân Tiên",1440000],["Huyền Tiên",1690000],["Kim Tiên",1960000],["Thái Ất Kim Tiên",2250000],["Đại La Kim Tiên",2560000],["Tiên Vương",2890000],["Tiên Hoàng",3240000],["Tiên Đế",3610000],["Tiên Tôn",4000000],["Đạo Quân",4410000],["Đạo Tôn",4840000],["Đạo Tổ",5290000],["Hỗn Nguyên",5760000],["Hỗn Nguyên Đại La",6250000],["Thiên Đạo",6760000],["Đại Đạo",7290000],["Hồng Mông",7840000],["Hồng Mông Chí Tôn",8410000],["Thái Sơ Huyền Tôn",9000000],["Vô Cực Đạo Chủ",9610000],["Hư Vô Thần Quân",10240000],["Vạn Pháp Thần Tổ",10890000],["Bất Diệt Thánh Đế",11560000],["Vạn Giới Chúa Tể",12250000],["Vĩnh Hằng Thần Chủ",12960000],["Siêu Thoát Thiên Tôn",13690000],["Khởi Nguyên Đạo Tổ",14440000],["Chí Cao Sáng Thế",15210000],["Thái Sơ Chí Thánh",16000000],["Hỗn Độn Thần Đế",16810000],["Vô Thượng Đạo Tổ",17640000],["Vạn Cổ Chí Tôn",18490000],["Vĩnh Hằng Đạo Chủ",19360000],["Hồng Mông Thánh Chủ",20250000],["Bất Hủ Sáng Thế",21160000],["Vô Cực Siêu Thoát",22090000],["Chư Thiên Chúa Tể",23040000],["Vạn Đạo Chí Cao",24010000]];
// Final realm 50 has 99,000 tu vi/tier (24.01m to 25m).
// Original 1–30 thresholds and all existing character data are untouched.
const FINAL_REALM_TU_VI_MOI_TANG=99000;
function sectRealm(value){
 const tv=Math.max(0,Number(value)||0);let i=0;
 while(i<SECT_REALMS.length-1&&tv>=SECT_REALMS[i+1][1])i++;
 const step=i<SECT_REALMS.length-1?(SECT_REALMS[i+1][1]-SECT_REALMS[i][1])/10:FINAL_REALM_TU_VI_MOI_TANG;
 return {name:SECT_REALMS[i][0],tier:Math.min(10,Math.floor((tv-SECT_REALMS[i][1])/step)+1),index:i};
}
function sectRealmLabel(tv){const r=sectRealm(tv);return `${r.name} · Tầng ${r.tier}`;}
function drawSectRealm(ctx,tv,x,y,fs,maxWidth){
 ctx.save();ctx.font=`500 ${fs}px "TienMon VN",system-ui,sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';
 const text=sectRealmLabel(tv),w=Math.min(maxWidth||Infinity,ctx.measureText(text).width+fs*.8),h=fs*1.5;
 ctx.fillStyle='rgba(27,12,51,.9)';ctx.fillRect(x-w/2,y-h/2,w,h);ctx.fillStyle=sectRealmColor(tv);ctx.fillText(text,x,y,w-fs*.5);ctx.restore();
}

function setupSectArt(A){
 const map={kiemtu:0,tientu:1,matu:2,yeutu:3,man:0,woman:1,granny:2,monk:0,nun:1,child:3,master:2};
 for(const [k,cell]of Object.entries(map))A[k]={_sectCell:cell,atlas:A.atlas,naturalWidth:195,naturalHeight:260};
 for(const key of ['lotus','halo','bell','incense','petal','mo','banner','scroll'])A[key]={_sectFx:key,naturalWidth:220,naturalHeight:220};
}

function drawAbyssChampionAura(ctx,v,x,y,s,ay=1){
 if(!v?.abyssTitleTop1)return false;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const t=performance.now()/1000;
 const lift=(reduced?0:Math.sin(t*2.2+(x+y)*.001)*4)*s;
 const coreY=y-130*s*ay+lift;
 ctx.save();
 ctx.globalCompositeOperation='lighter';
 let g=ctx.createRadialGradient(x,coreY,10,x,coreY,150*s);
 g.addColorStop(0,'rgba(236,145,255,.28)');
 g.addColorStop(.45,'rgba(185,88,255,.18)');
 g.addColorStop(1,'rgba(128,36,220,0)');
 ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(x,coreY,125*s,148*s,0,0,Math.PI*2);ctx.fill();
 ctx.strokeStyle='rgba(226,154,255,.58)';ctx.lineWidth=Math.max(2,3*s);
 ctx.shadowColor='rgba(191,88,255,.9)';ctx.shadowBlur=reduced?6:18;
 for(let i=0;i<2;i++){
  ctx.save();ctx.translate(x,y-26*s*ay);ctx.rotate((reduced?0:t*(i?-.7:.9))+i*Math.PI/2);
  ctx.scale(1,.45);ctx.beginPath();ctx.arc(0,0,78*s+(i*18*s),0,Math.PI*2);ctx.stroke();ctx.restore();
 }
 if(!reduced){
  for(let i=0;i<6;i++){
   const ang=t*1.6+i*Math.PI/3;const px=x+Math.cos(ang)*(52+18*Math.sin(t+i))*s,py=coreY-25*s+Math.sin(ang*1.2)*(60*s);
   const pg=ctx.createRadialGradient(px,py,1,px,py,14*s);pg.addColorStop(0,'rgba(255,255,255,.9)');pg.addColorStop(.45,'rgba(226,153,255,.75)');pg.addColorStop(1,'rgba(226,153,255,0)');
   ctx.fillStyle=pg;ctx.beginPath();ctx.arc(px,py,12*s,0,Math.PI*2);ctx.fill();
  }
 }
 ctx.restore();
 return true;
}

function drawSectArt(ctx,im,x,y,s,ay=1){
 if(im?._sectCell!==undefined){if((im._motionClip||im._frame>0)&&drawSectMotion(ctx,im._sectCell,im._motionClip||'walk',im._motionFrame||0,x,y,s,ay))return true;const atlas=im.atlas;if(!atlas?.naturalWidth)return true;const cw=atlas.naturalWidth/5,ch=atlas.naturalHeight/4;ctx.drawImage(atlas,(im._frame||0)*cw,im._sectCell*ch,cw,ch,x-130*s,y-260*s*ay,260*s,260*s);return true;}
 if(!im?._sectFx)return false;
 ctx.save();ctx.translate(x,y-220*s*ay+110*s);ctx.scale(s,s);const colors={halo:'#e7baff',bell:'#a6e8ff',incense:'#8affdf',petal:'#ffb5e9',lotus:'#d7a7ff',mo:'#b1cbff',banner:'#ffe29b',scroll:'#ffda80'};const col=colors[im._sectFx]||'#d7a7ff';
 const glow=ctx.createRadialGradient(0,0,1,0,0,105);glow.addColorStop(0,col);glow.addColorStop(.3,col+'99');glow.addColorStop(1,col+'00');ctx.fillStyle=glow;ctx.fillRect(-110,-110,220,220);
 ctx.strokeStyle=col;ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,0,80,im._sectFx==='halo'?80:35,0,0,Math.PI*2);ctx.stroke();
 for(let i=0;i<8;i++){const a=i*Math.PI/4;ctx.save();ctx.rotate(a);ctx.beginPath();ctx.moveTo(0,-65);ctx.lineTo(9,-85);ctx.lineTo(0,-100);ctx.lineTo(-9,-85);ctx.closePath();ctx.stroke();ctx.restore();}ctx.restore();return true;
}

function drawSectLeaders(ctx,A,people,t){
 const top=sectTop(people),places=[[.5,.566,.86],[.29,.546,.65],[.115,.568,.63],[.71,.546,.65],[.885,.568,.63]];
 top.forEach((v,i)=>{const [x,y,s]=places[i],px=x*1080,py=y*1920+Math.sin(t*1.2+i)*2;drawAbyssChampionAura(ctx,v,px,py,s);drawSectActor(ctx,A,v,px,py,s);drawSectPlayerTitles(ctx,v,px,py-260*s-(v.abyssTitleTop1?75:35),180);if(typeof drawMainRankBadge==='function'){drawMainRankBadge(ctx,{mainLeader:true,mainRank:i},px,py+24);sectBoardText(ctx,v.name||'Đạo hữu',px,py+54,180,i,16,'center');}});
 return new Set(top);
}

// Columns: meditation, ready, wind-up, strike, recover. Each actor owns its timer.
const SECT_ATTACK_MS=[240,300,420,300];
function startSectAttack(v,now=performance.now()){
 if(!v || (v.attackUntil||0)>now)return false;
 v.attackStart=now;v.attackUntil=now+SECT_ATTACK_MS.reduce((a,b)=>a+b,0);return true;
}
function sectAttackFrame(v,now=performance.now()){
 if(v.attackStart===undefined||now>=v.attackUntil)return 0;
 let age=Math.max(0,now-v.attackStart);
 for(let i=0;i<4;i++){if(age<SECT_ATTACK_MS[i])return i+1;age-=SECT_ATTACK_MS[i];}
 return 0;
}
function drawSectActor(ctx,A,v,x,y,s,ay=1){
 if(v._combatActive || (typeof sectCombat!=='undefined' && sectCombat.active))return true;
 const ascending=typeof directAscensionLift==='function'?directAscensionLift(v):0;
 y-=ascending;const im=A[v.skin]||A.kiemtu,frame=ascending>0?1:sectAttackFrame(v);
 const reduce=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 const lunge=!reduce&&frame===3?10*s:0;
 drawEquipmentSetAura(ctx,v,x+lunge,y,s,'back');
 drawSectWings(ctx,v,x+lunge,y,s,ay);
 const drawn=drawWithEquipmentSetGlow(ctx,v,s,()=>drawSectArt(ctx,sectMotionArt({...im,_frame:frame},v),x+lunge,y,s,ay));drawEquipmentSetAura(ctx,v,x+lunge,y,s,'front');globalThis.SECT_LINH_SUNG_ART?.draw(ctx,v,x+lunge,y,s,performance.now());return drawn;
}

const SECT_REALM_COLORS=["#E6EDF5","#72E59A","#FFE071","#68CAFF","#C79AFF","#67EFE0","#FFAE67","#FFA7D9","#FF6687","#A9E5FF","#8AF2D2","#B8C5FF","#E2B6FF","#E79DEB","#FFEAA0","#FFD280","#FFBB9E","#F8A9CB","#E1D5FF","#FFF1B3","#FFD4A3","#FFB0DF","#E9B9FF","#98DDFB","#A8F1F3","#A2FFD4","#F6E58F","#FFC49C","#FF96BC","#FFF4CF","#64DBFF","#F2D18E","#B3A2FF","#FFE19B","#FFB08C","#A3F7CC","#DDE8FF","#D7B0FF","#FFC791","#FFDFA9","#A8F4FF","#F5B5FF","#FFF0A1","#FFB899","#B4FFE6","#DCC1FF","#FFD9A0","#B9D8FF","#FFABC9","#FFF4D1"];
function sectRealmColor(tv){return SECT_REALM_COLORS[sectRealm(tv).index];}
function drawSectNameEffect(ctx,x,y,w,h){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const t=performance.now();ctx.save();const r=h/2;
 function path(){ctx.beginPath();ctx.moveTo(x-w/2+r,y-h/2);ctx.arcTo(x+w/2,y-h/2,x+w/2,y+h/2,r);ctx.arcTo(x+w/2,y+h/2,x-w/2,y+h/2,r);ctx.arcTo(x-w/2,y+h/2,x-w/2,y-h/2,r);ctx.arcTo(x-w/2,y-h/2,x+w/2,y-h/2,r);ctx.closePath();}
 path();ctx.shadowColor='#cfb8ed';ctx.shadowBlur=3+Math.sin(t/900)*1.5;ctx.strokeStyle='rgba(228,211,247,.28)';ctx.lineWidth=1;ctx.stroke();ctx.shadowBlur=0;path();ctx.clip();const xx=x-w/2+((t/4200)%1)*(w+60)-60;const g=ctx.createLinearGradient(xx,0,xx+45,0);g.addColorStop(0,'#ffffff00');g.addColorStop(.5,'#ffffff22');g.addColorStop(1,'#ffffff00');ctx.fillStyle=g;ctx.fillRect(xx,y-h/2,45,h);ctx.restore();
}

const SECT_ROLE_COLORS=['#FFE071','#78D9FF','#C9A0FF','#FFB16A','#7AE5AA'];

const BOSS_TITLE_NAMES=['Vạn Cổ Sát Đế','Cửu Thiên Chiến Tôn','Vô Song Kiếm Thánh','Phá Quân Chân Nhân','Trấn Yêu Linh Quân'];
const ABYSS_TITLE_TOP1_NAME='Thâm Uyên Chi Chủ';
function sectTitlePaint(c,text,theme,x,y,width=234,size=27){
 if(globalThis.SECT_TITLE_HD)return SECT_TITLE_HD.paint(c,text,theme,x,y,width,size);
 c.save();c.font=`700 ${size}px Georgia, serif`;c.textAlign='center';c.textBaseline='middle';c.fillStyle='#f7c8ff';c.fillText(text,x,y,width);c.restore();return true;
}
function drawAbyssTop1Badge(c,active,x,y,width=234){return !!active&&sectTitlePaint(c,ABYSS_TITLE_TOP1_NAME,5,x,y,Math.max(216,width),27);}
function drawBossTitleBadge(c,rank,x,y,width=234){return Number.isInteger(rank)&&rank>=1&&rank<=5&&sectTitlePaint(c,BOSS_TITLE_NAMES[rank-1],rank-1,x,y,Math.max(216,width),27);}

const sectWingBase=new URL('wings/',document.currentScript.src);
const sectWingImages=Array.from({length:24},(_,i)=>{const im=new Image();im.src=new URL((i+1)+'.png',sectWingBase).href;return im;});
function drawSectWings(ctx,v,x,y,s,ay=1,frame=sectAttackFrame(v)){
 const wingLevel=SECT_WINGS.level(v.tuvi);const im=sectWingImages[wingLevel-1];if(!im?.complete||!im.naturalWidth)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const phase=performance.now()/1000*5.2+String(v.id||v.name||'').split('').reduce((n,c)=>n+c.charCodeAt(0),0)%17;
 const flap=reduced?0:Math.sin(phase),spread=reduced?1:.86+.14*Math.cos(phase);
 const advanced=wingLevel>=15;
 let mode='performance';try{const q=new URLSearchParams(location.search).get('graphics');if(q==='balance'||q==='high')mode=q;}catch(_){ }
 const tier=Number(globalThis.liveRenderDirector?.tier)||0;
 const dense=!!v._renderSimple||tier>=2;
 const inInfo=ctx.canvas?.id==='playerInfoCanvas';
 const logicalWidth=advanced?(inInfo?435:(dense?490:(mode==='high'?620:mode==='balance'?575:540))):340;
 const meta=SECT_WINGS.meta(wingLevel);
 const hue=(performance.now()/35)%360;
 const supreme=wingLevel===19||wingLevel===24;
 const newWing=wingLevel>=20;
 const hScale=advanced?1.20:1;
 // Root positions of the replacement artwork, measured from its top edge.
 const rootY=advanced?.70:.72; // Wings 20–24 align vertically with wing 15.
 const w=logicalWidth*s,h=w*im.naturalHeight/im.naturalWidth*hScale,half=im.naturalWidth/2;
 // Each half pivots at the shoulder root, so feathers flap while roots stay attached.
 const shoulderY=y-(frame===0?118:142)*s*ay;
 ctx.save();ctx.translate(x,shoulderY+(advanced&&!reduced?Math.sin(phase*.34)*1.6*s:0));ctx.globalAlpha=.96;ctx.shadowColor=supreme?`hsl(${reduced?45:hue},95%,70%)`:(meta?.color||sectRealmColor(v.tuvi));ctx.shadowBlur=dense?0:s*(supreme?(mode==='high'?24:mode==='balance'?18:10):newWing?(mode==='high'?16:mode==='balance'?12:8)*([.75,.85,.95,1.05,1.15][wingLevel-20])*(reduced?1:1+.18*Math.sin(phase*.34)):advanced?6:10+3*Math.sin(phase));
 if(supreme&&!dense){ctx.save();ctx.shadowBlur=0;const radius=w*.42;const g=ctx.createRadialGradient(0,-h*.18,0,0,-h*.18,radius);g.addColorStop(0,`hsla(${reduced?45:hue},95%,65%,.22)`);g.addColorStop(.65,`hsla(${reduced?190:(hue+100)%360},95%,65%,.13)`);g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(-radius,-h*.18-radius,radius*2,radius*2);ctx.restore();}
 for(let side=0;side<2;side++){
  ctx.save();ctx.rotate((side?1:-1)*flap*(advanced?.082:.095));ctx.scale(advanced?(reduced?1:.95+.05*Math.cos(phase*((supreme||newWing)?.42:.68))):spread,advanced?(1+(reduced?0:.016*Math.sin(phase*.68))):1);
  ctx.drawImage(im,side*half,0,half,im.naturalHeight,side?0:-w/2,-h*rootY,w/2,h);
  ctx.restore();
 }
 ctx.restore();
}

function drawSectPlayerTitles(c,v,x,y,width=234){
 if(!v)return;
 const stored=typeof visitors!=='undefined'&&typeof visitors.get==='function'?visitors.get(v.id):null;
 if(stored)v={...stored,...v};
 const titles=[];if(v.abyssTitleTop1)titles.push([ABYSS_TITLE_TOP1_NAME,5]);
 if(v.bossTitleRank>=1&&v.bossTitleRank<=5)titles.push([BOSS_TITLE_NAMES[v.bossTitleRank-1],v.bossTitleRank-1]);
 if(v.luanVoChampion)titles.push(['Luận Võ Quán Quân',6]);if(v.survivalChampion)titles.push(['Sinh Tồn Chí Tôn',7]);
 if(v.daoLu?.weeklyTitle)titles.push([v.daoLu.weeklyTitle,6]);
 if(Number(v.pvpWeeklyTitle?.expiresAt)>Date.now()&&v.pvpWeeklyTitle.title)titles.push([v.pvpWeeklyTitle.title,6]);
 if(v.sessionTitle?.title)titles.push([v.sessionTitle.title,4]);
 // Display a compact stack above the nameplate. Keep high-priority titles visible;
 // rotate extra titles every 4 seconds rather than stacking unreadable lines.
 const unique=[],seen=new Set();
 for(const item of titles){if(!seen.has(item[0])){unique.push(item);seen.add(item[0]);}}
 const rank=typeof liveRoleNameRank==='function'?liveRoleNameRank(v):
  (Number.isInteger(v.mainRank)&&v.mainRank>=0&&v.mainRank<5?v.mainRank:null);
 const highlighted=rank!==null||!!(v.mainLeader||v.isMe||(typeof liveNameFocus==='function'&&liveNameFocus(v)));
 const limit=highlighted?3:2;
 const visible=unique.length<=limit?unique:unique.slice(0,limit-1).concat(
  unique.slice(limit-1)[Math.floor(Date.now()/4000)% (unique.length-limit+1)]);
 if(!visible.length)return;
 if(globalThis.SECT_TITLE_HD?.drawStack){
  SECT_TITLE_HD.drawStack(c,visible,x,y,Math.max(216,width),27,{rank,highlighted});return;
 }
 visible.forEach(([text,theme],i)=>sectTitlePaint(c,text,theme,x,y-i*37,Math.max(216,width),24));
}

function sectBoardText(ctx,text,x,y,maxWidth,rank=0,fontSize=26,align='left'){
 const colors=['#fff09b','#d9f7ff','#ffcf9f','#fff8ef','#fff8ef'];
 ctx.save();ctx.textAlign=align;ctx.font=`800 ${fontSize}px "TienMon VN",sans-serif`;ctx.lineWidth=3;ctx.strokeStyle='#160823';ctx.strokeText(text,x,y,maxWidth);
 ctx.fillStyle=colors[rank]||'#fff8ef';ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=rank<3?5:0;ctx.fillText(text,x,y,maxWidth);ctx.restore();
}

// One ranking slot alternates every ten seconds; activity slot is reserved.
const sectBoardCycleStarted=performance.now();
function updateSectBoardCycle(now=performance.now()){
 const stage=document.getElementById('stage');if(!stage)return;
 const ranking=Math.floor((now-sectBoardCycleStarted)/10000)%2===1;
 stage.setAttribute('data-board-view',ranking?'ranking':'council');
 const council=document.getElementById('sectCouncil'),rank=document.getElementById('merit')||document.getElementById('board');
 if(council)council.setAttribute('aria-hidden',String(ranking));if(rank)rank.setAttribute('aria-hidden',String(!ranking));
}
updateSectBoardCycle();setInterval(updateSectBoardCycle,1000);
