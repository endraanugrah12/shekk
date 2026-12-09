// V13.30.5: visual-only lotus formations, bounded shared raster cache.
const songTuColors=['#e8edf7','#ffffff','#7dcaff','#55e0ee','#bd92ff','#ff9ed4','#f6d47d','#ffba55','#ff7785','#ffe39a'];
const songTuLotusCache=new Map(),songTuFloat=new Map();
function songTuLevel(v){return Math.max(1,Math.min(10,Math.floor(Number(v?.daoLu?.level)||1)));}
function songTuLotus(level){
 if(songTuLotusCache.has(level))return songTuLotusCache.get(level);
 const b=document.createElement('canvas');b.width=b.height=256;const g=b.getContext('2d');g.translate(128,128);
 const col=songTuColors[level-1],glow=g.createRadialGradient(0,0,12,0,0,126);glow.addColorStop(0,col+'32');glow.addColorStop(.65,col+'20');glow.addColorStop(1,col+'00');g.fillStyle=glow;g.fillRect(-128,-128,256,256);
 g.strokeStyle=col;g.lineWidth=2;for(const r of [70,102,119]){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke();}
 const petals=6+2*Math.floor((level-1)/2);for(let i=0;i<petals;i++){g.save();g.rotate(i*2*Math.PI/petals);g.beginPath();g.moveTo(0,-28);g.quadraticCurveTo(-44,-65,0,-110);g.quadraticCurveTo(44,-65,0,-28);g.fillStyle=col+'30';g.fill();g.stroke();g.restore();}
 if(level===10){g.strokeStyle='#fff4c4';g.lineWidth=4;g.beginPath();g.arc(0,0,91,0,Math.PI*2);g.stroke();}
 songTuLotusCache.set(level,b);return b;
}
function songTuFormation(c,x,y,level,t,quality,still){
 const col=songTuColors[level-1],a=still?0:t*.00024;
 c.save();c.translate(x,y+24);c.scale(1,.36);c.rotate(a);c.drawImage(songTuLotus(level),-98,-98,196,196);c.restore();
 c.save();c.strokeStyle=col;c.lineWidth=2;c.globalAlpha=still?.7:.65+.2*Math.sin(t*.002);c.beginPath();c.moveTo(x-48,y-12);c.quadraticCurveTo(x,y-45,x+48,y-12);c.stroke();
 const count=still?0:quality==='high'?6:quality==='balance'?4:2;
 c.fillStyle=col;for(let k=0;k<count;k++){const u=(t*.00022+k/count)%1,px=x-76+152*((k*.618+u)%1),py=y+20-u*95;c.globalAlpha=(1-u)*.8;c.beginPath();c.ellipse(px,py,3,6,k,0,Math.PI*2);c.fill();}c.restore();
}

// V13.30.9.2: scene-local Hồng Y sprites; never mutate visitor skin or equipment.
const songTuSkinFolders=['kiem_tu','tien_tu','ma_tu','yeu_tu'];
const songTuSkinMap={kiemtu:0,tientu:1,matu:2,yeutu:3,man:0,woman:1,granny:2,monk:0,nun:1,child:3,master:2};
const songTuHongY=new Map();
function songTuFrame(t,quality,still,offset=0){const fps=quality==='high'?15:quality==='balance'?10:6;return still?0:Math.floor(Math.max(0,t)*fps/1000+offset)%8;}
function songTuImages(kind){if(!songTuHongY.has(kind)){const frames=Array.from({length:8},(_,i)=>{const im=new Image();im.src=`/assets/song-tu-hong-y/${songTuSkinFolders[kind]}/songtu_${String(i+1).padStart(2,'0')}.png`;return im;});songTuHongY.set(kind,frames);}return songTuHongY.get(kind);}
function drawSongTuActor(c,A,v,x,y,side,t,quality,still,active,offset,actorSize=108){
 const art=A[v.skin]||A.kiemtu,kind=songTuSkinMap[v.skin]??0;
 const frame=songTuFrame(t,quality,still,offset),frames=active?songTuImages(kind):null;
 const im=frames&&(frames[frame]?.naturalWidth?frames[frame]:frames.find(a=>a.naturalWidth));
 c.save();c.fillStyle='rgba(0,0,0,.24)';c.beginPath();c.ellipse(x,y-2,37*actorSize/108,8*actorSize/108,0,0,Math.PI*2);c.fill();
 c.translate(x,y);c.scale(side,1);
 if(im){const size=actorSize,breath=still?0:Math.sin(frame*Math.PI/4)*.9;c.drawImage(im,-size/2,-size*240/256-breath,size,size+breath);}
 else drawSectArt(c,{...art,_frame:0},0,0,.35*actorSize/108);
 c.restore();
}

let songTuView={phase:'idle',pairs:[]};
const songTuBg=new Image();songTuBg.src='/assets/van-canh/garden.webp';
const songTuDecor=Object.fromEntries(['lotus','supreme','banner','petal1','petal2','petal3'].map(k=>{const im=new Image();im.src='/assets/long-phuong/'+k+'.png';return [k,im];}));
function songTuSlot(i){if(i===0)return {x:540,y:585,size:216,w:420};const k=i-1,r=Math.floor(k/6),col=k%6;return {x:[134,295,459,621,785,946][col]+(r===0?0:(col-2.5)*2),y:[806,956,1115,1275][r],size:112,w:156};}
function songTuOrder(pairs,demo){return [...pairs].sort((a,b)=>Number(b.ready===2)-Number(a.ready===2)||(demo?0:((visitors.get(b.ids[0])?.daoLu?.weekPoints||0)-(visitors.get(a.ids[0])?.daoLu?.weekPoints||0))));}
function songTuRounded(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r);c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r);c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath();}
function songTuPanel(c,x,y,w,h){c.save();songTuRounded(c,x,y,w,h,22);c.fillStyle='#211a2cf2';c.fill();c.strokeStyle='#d6ab78';c.lineWidth=2;c.stroke();c.restore();}
function songTuShort(c,name,width){let v=String(name||'Đạo hữu');if(typeof liveNameTrim==='function')return liveNameTrim(c,v,width);return v.length>12?v.slice(0,11)+'…':v;}
function songTuPairLabel(c,x,y,w,names,level,big,actors=[]){c.save();const f=big?24:15;c.font=`900 ${f}px "TienMon VN",sans-serif`;c.textAlign='center';c.textBaseline='middle';const half=(w-24)/2;const n=names.map((n,i)=>songTuShort(c,n,half-(actors[i]&&typeof liveAvatarSlot==='function'&&liveAvatarSlot(actors[i])?17:0)));songTuRounded(c,x-w/2,y,w,big?38:27,7);c.fillStyle='rgba(12,8,14,.90)';c.fill();for(let i=0;i<2;i++){const v=actors[i],cx=x+(i?1:-1)*w/4,cy=y+(big?19:13),av=v&&typeof liveAvatarSlot==='function'&&liveAvatarSlot(v);c.fillStyle=v&&typeof liveNameColor==='function'?liveNameColor(v):'#fff';c.fillText(n[i]||'…',cx+(av?8:0),cy,half-(av?17:0));if(av){const im=liveAvatarImage(liveAvatarUrl(v)),ax=cx-half/2,sz=14;if(im)c.drawImage(im,ax,cy-sz/2,sz,sz);else{c.fillStyle='#596070';c.beginPath();c.arc(ax+sz/2,cy,sz/2,0,Math.PI*2);c.fill();}}}c.fillStyle='#ffc1db';c.fillText('♡',x,y+(big?19:13));c.fillStyle=songTuColors[level-1];c.font=`900 ${big?22:15}px "TienMon VN",sans-serif`;c.strokeStyle='#311322';c.lineWidth=3;c.strokeText(`Tiên Duyên ${level}★`,x,y+(big?55:41));c.fillText(`Tiên Duyên ${level}★`,x,y+(big?55:41));c.restore();}
function songTuCameraZoom(t,enabled,still){if(!enabled||still)return 1;const u=t%30000;if(u<27000)return 1;return 1+.12*Math.sin(Math.PI*(u-27000)/3000);}
function songTuSupremeAura(c,x,y,t,still){c.save();const a=still?0:t*.001;for(let k=0;k<2;k++){c.strokeStyle=k?'#ffe0a3':'#ff8db5';c.globalAlpha=.65;c.lineWidth=3;c.beginPath();c.ellipse(x,y-40,170,43,0,a+k*Math.PI,a+k*Math.PI+1.25);c.stroke();}c.restore();}
function songTuEnvironment(c,t,still,full){if(still)return;c.save();c.strokeStyle='#fff1d8';c.lineWidth=2;for(const [x,y] of [[87,245],[975,250],[300,244],[810,242]]){c.globalAlpha=.12+.08*Math.sin(t*.002+x);c.beginPath();c.moveTo(x,y+(t*.025)%25);c.lineTo(x-4,y+30+(t*.025)%25);c.stroke();}for(const x of [38,1042]){c.globalAlpha=.13+.06*Math.sin(t*.002+x);c.fillStyle='#ffda92';c.beginPath();c.ellipse(x,300,20,34,0,0,Math.PI*2);c.fill();}if(full&&t%30000<3000){c.globalAlpha=.12*Math.sin(Math.PI*(t%3000)/3000);c.strokeStyle='#ffd89c';c.lineWidth=5;c.beginPath();c.ellipse(540,1020,500,330,0,0,Math.PI*2);c.stroke();}c.restore();}
function songTuPetals(c,t,quality,still){if(still)return;const n=quality==='high'?32:quality==='balance'?20:12;for(let i=0;i<n;i++){const im=songTuDecor['petal'+(i%3+1)];if(!im.naturalWidth)continue;const y=(t*(.025+i%4*.008)+i*173)%1400,x=(i*197+Math.sin(t*.0006+i)*35+1080)%1080;c.save();c.globalAlpha=.5;c.translate(x,y);c.rotate(t*.0004+i);c.drawImage(im,-8,-8,16,16);c.restore();}}
function applySongTu(s){const next=s||{phase:'idle',pairs:[]};if(next.phase==='idle'||next.endsAt!==songTuView.endsAt)songTuFloat.clear();songTuView=next;document.getElementById('stage')?.classList.toggle('song-tu-active',songTuView.phase!=='idle');}
function drawSongTu(c,A,now){
 c.save();c.fillStyle='#160d20';c.fillRect(0,0,1080,1920);if(songTuBg.naturalWidth)c.drawImage(songTuBg,0,0,1080,1920);
 const txt=(s,x,y,size,color='#fff')=>{c.font=`900 ${size}px "TienMon VN",sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(s,x,y);};
 const t=Number.isFinite(now)?now:performance.now(),quality=typeof hdMode==='string'?hdMode:'performance',still=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 const activeKeys=new Set();
 const reward=songTuView.reward??200;
 const demo=songTuView.phase==='demo',result=songTuView.phase==='result',left=Math.max(0,Math.ceil(((result?songTuView.resultUntil:songTuView.endsAt)-Date.now())/1000));
 songTuPanel(c,100,30,880,182);
 txt('LONG PHƯỢNG TIÊN DUYÊN',540,77,43,'#ffe0ac');txt(demo?'DEMO · KHÔNG GIỚI HẠN':result?'TỔNG KẾT':`${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}`,540,135,38);txt(`${songTuView.pairs.length}/25 đài · ${songTuView.pairs.filter(p=>p.ready===2).length} cặp`,540,183,28,'#ffc5e0');
 const ordered=songTuOrder(songTuView.pairs,demo);
 const readyCount=ordered.filter(p=>p.ready===2).length;const zoom=songTuCameraZoom(t,songTuView.config?.camera===true,still||result||!readyCount);
 c.fillStyle='#dca76c';c.fillRect(145,202,790*(demo?1:Math.max(0,Math.min(1,left/((songTuView.config?.durationMin||5)*60)))),4);
 songTuEnvironment(c,t,still,readyCount===25&&!result);
 if(songTuDecor.banner.naturalWidth)c.drawImage(songTuDecor.banner,220,225,640,220);
 txt(demo?'SONG TU CHÍ TÔN · DEMO':'SONG TU CHÍ TÔN',540,330,31,'#fff0c2');
 for(let i=0;i<25;i++){
  const {x,y,size,w}=songTuSlot(i),p=ordered[i],big=i===0;
  if(big){c.save();c.translate(x,y);c.scale(zoom,zoom);c.translate(-x,-y);if(songTuDecor.supreme.naturalWidth)c.drawImage(songTuDecor.supreme,x-255,y-140,510,255);if(p?.ready===2&&!result)songTuSupremeAura(c,x,y,t,still);}
  if(!big&&songTuDecor.lotus.naturalWidth)c.drawImage(songTuDecor.lotus,x-76,y-35,152,76);
  if(!p){txt('♡',x,y-12,big?42:24,'#955376');if(big)c.restore();continue;}
  const key=JSON.stringify(p.ids),level=demo?songTuLevel({daoLu:{level:p.level}}):songTuLevel(visitors.get(p.ids[0])||visitors.get(p.ids[1]));activeKeys.add(key);
  if(p.ready===2&&!result){c.save();c.translate(x,y);c.scale(big?1.35:.65,big?1.35:.65);songTuFormation(c,0,-20,level,t,quality,still);c.restore();const prev=songTuFloat.get(key);if(!prev||prev.ticks!==p.ticks)songTuFloat.set(key,{ticks:p.ticks,at:prev&&p.ticks>prev.ticks?t:-Infinity});}
  const solo=p.ids.length===1;const names=[],actors=[];p.ids.forEach((id,j)=>{const v=demo?p.members[j]:visitors.get(id);names.push(v?.name||'Đang chờ');actors.push(v);if(!v)return;const xx=solo?x:x+(j?1:-1)*(big?95:30);drawSongTuActor(c,A,v,xx,y,j?-1:1,t,quality,still,true,i%8,size);});if(solo){songTuPanel(c,x-w/2,y+(big?18:8),w,big?38:27);txt(songTuShort(c,names[0],w-12),x,y+(big?37:21),big?24:15);txt("ĐỘC TU",x,y+(big?73:49),big?22:15,"#9ee9c8");const prev=songTuFloat.get(key);if(!result&&(!prev||prev.ticks!==p.ticks))songTuFloat.set(key,{ticks:p.ticks,at:prev&&p.ticks>prev.ticks?t:-Infinity});}else songTuPairLabel(c,x,y+(big?18:8),w,names,level,big,actors);
  const pop=songTuFloat.get(key);if(!result&&pop&&t-pop.at<1800&&t>=pop.at){c.save();c.globalAlpha=1-(t-pop.at)/1800;txt(`+${reward} Tu vi`,x,y-size-12-(still?0:(t-pop.at)*.012),big?24:17,'#fff0ac');c.restore();}
  if(result&&p.completed)txt('✦ Hoàn thành Song Tu',x,y+(big?76:48),big?21:13,'#ffe0ac');
  if(big)c.restore();
 }
 songTuPetals(c,t,quality,still);
 for(const key of songTuFloat.keys())if(!activeKeys.has(key))songTuFloat.delete(key);
 songTuPanel(c,18,1490,510,350);songTuPanel(c,552,1490,510,350);
 txt('TIÊN DUYÊN THIÊN BẢNG',273,1525,27,'#ffe0ac');txt('LUẬT SONG TU',807,1525,30,'#ffe0ac');
 const rows=demo?ordered.slice(0,5).map((p,i)=>({names:p.members.map(v=>v.name),points:null,rank:i+1})):(songTuView.leaderboard||[]);
 rows.slice(0,5).forEach((p,i)=>{const names=(p.names||[]).join(' ♡ ');c.font='900 23px "TienMon VN",sans-serif';const label=typeof liveNameTrim==='function'?liveNameTrim(c,names,350):names.slice(0,28);txt(`TOP ${i+1} · ${label}`,273,1610+i*49,23,i===0?'#ffe0ac':'#fff');txt(p.points===null?'Diễn luyện':`${Number(p.points||0).toLocaleString('vi-VN')} điểm tuần`,273,1591+i*49,20,'#f5bfd4');});
 if(!rows.length)txt('Chưa có xếp hạng tuần',273,1610,24);
 const lines=demo?['DEMO KHÔNG GIỚI HẠN','Không phát thưởng','Không lưu dữ liệu','Kết thúc trong bảng điều khiển']:[`Mọi đạo hữu gõ #songtu`,`+${reward} Tu vi / 10 giây`,`10 tim +1 Tiên Duyên`,`1 xu +10 Tiên Duyên`,`+${songTuView.config?.finishPoints??500} điểm / cặp`,`+${songTuView.config?.finishStones??200} LT gốc/người`,`Rương 1–3 theo cấp · giới hạn ngày`];lines.forEach((line,i)=>txt(line,807,1568+i*40,23,i===0?'#ffe0ac':'#fff'));
 c.restore();
}
