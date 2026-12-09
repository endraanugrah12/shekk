// Tiên Môn V13.21.2: readable vector nameplates + collision-managed screen-space labels for 9:16 LIVE.
// Cosmetic only: never changes player stats, rewards, team membership or server state.
const LIVE_ROLE_NAME_COLORS=['#FFD65A','#FF829B','#C6A0FF','#75DBFF','#78EDAA'];
let liveRoleNameRanks=new Map(),liveRoleNameRefreshAt=-Infinity;
function liveRoleNameRank(v){
 if(typeof visitors!=='undefined'&&typeof sectTop==='function'){
  const now=Date.now();
  if(now-liveRoleNameRefreshAt>=250||now<liveRoleNameRefreshAt){
   liveRoleNameRanks=new Map(sectTop(visitors.values()).map((p,i)=>[p.id,i]));
   liveRoleNameRefreshAt=now;
  }
  return liveRoleNameRanks.has(v.id)?liveRoleNameRanks.get(v.id):null;
 }
 return Number.isInteger(v.mainRank)&&v.mainRank>=0&&v.mainRank<5?v.mainRank:null;
}
function liveRoleNameColor(v){const rank=liveRoleNameRank(v);return rank===null?null:LIVE_ROLE_NAME_COLORS[rank];}
function liveNameFocus(v){return typeof playerCamera!=='undefined'&&playerCamera?.id===v.id&&Date.now()<playerCamera.until;}
function liveRankInk(rank,focused=false){return LIVE_ROLE_NAME_COLORS[rank]||(focused?'#fff0a8':'#ffffff');}
function liveNameColor(v,focused=liveNameFocus(v)){return liveRankInk(liveRoleNameRank(v),focused);}
// Shorten by whole Unicode code points; never change the player's stored name.
function liveNameTrim(c,value,width){
 const label=String(value||'Đạo hữu');if(c.measureText(label).width<=width)return label;
 const chars=Array.from(label);while(chars.length&&c.measureText(chars.join('')+'…').width>width)chars.pop();
 return chars.length?chars.join('')+'…':'…';
}
// V13.29.41: bounded 64px circular avatars; never fetch inside an unbounded frame loop.
const liveAvatarCache=new Map(),LIVE_AVATAR_LIMIT=160;
function liveAvatarSlot(v){return typeof visitors!=='undefined'&&typeof document!=='undefined'&&(typeof settings==='undefined'||settings.avatarEnabled!==false)&&!v.bot&&!v.demo;}
function liveAvatarUrl(v){const u=(typeof visitors!=='undefined'&&visitors.get(v.id)?.avatar)||v.avatar||'';return typeof u==='string'&&/^https?:\/\//i.test(u)?u:'';}
function liveAvatarImage(url){
 if(!url||typeof Image==='undefined'||typeof document==='undefined')return null;
 let entry=liveAvatarCache.get(url);if(entry)return entry.canvas||null;
 entry={canvas:null};liveAvatarCache.set(url,entry);if(liveAvatarCache.size>LIVE_AVATAR_LIMIT)liveAvatarCache.delete(liveAvatarCache.keys().next().value);
 const im=new Image();im.referrerPolicy='no-referrer';im.onload=()=>{if(liveAvatarCache.get(url)!==entry)return;const w=im.naturalWidth,h=im.naturalHeight;if(!w||!h)return;const a=document.createElement('canvas');a.width=a.height=64;const c=a.getContext('2d');if(!c)return;const d=Math.min(w,h);c.beginPath();c.arc(32,32,32,0,Math.PI*2);c.clip();c.drawImage(im,(w-d)/2,(h-d)/2,d,d,0,0,64,64);entry.canvas=a;};im.onerror=()=>{};im.src=url;return null;
}
function liveAvatarPaint(c,s,left,y){if(!s.avatarSlot)return;const x=left+4,d=22;if(s.avatarImage){c.drawImage(s.avatarImage,x,y-d/2,d,d);return;}c.fillStyle='#29333d';c.beginPath();c.arc(x+11,y,11,0,Math.PI*2);c.fill();c.fillStyle='#a4afbb';c.beginPath();c.arc(x+11,y-3,3.4,0,Math.PI*2);c.fill();c.beginPath();c.ellipse(x+11,y+5,6,4,0,0,Math.PI*2);c.fill();}
function liveDaoHeart(v){return !!((typeof visitors!=='undefined'&&visitors.get(v.id)||v).daoLu);}
function liveDaoName(v){if(typeof settings!=='undefined'&&settings.daoNameEnabled===false)return '';const d=(typeof visitors!=='undefined'&&visitors.get(v.id)||v).daoLu;return typeof d?.partner==='string'?d.partner:'';}
function liveDaoNameHeight(v,font=21){return liveDaoName(v)?Math.round(font*.8)+5:0;}
function liveNameSpec(c,v,options={}){
 const focused=options.focused??liveNameFocus(v),rank=liveRoleNameRank(v);
 const crowded=!!options.crowded,fontSize=Math.max(15,Math.min(27,Number(options.font)||(focused?25:22)));
 const maxWidth=Math.max(76,Math.min(360,Number(options.width)||(focused?220:crowded?142:160)));
 const pvpRank=Number(v.pvpWeeklyTitle?.expiresAt)>Date.now()?Number(v.pvpWeeklyTitle?.rank)||0:0;
 const avatarSlot=liveAvatarSlot(v),avatarUrl=avatarSlot?liveAvatarUrl(v):'',avatarImage=liveAvatarImage(avatarUrl);
 const partner=liveDaoName(v),daoHeart=liveDaoHeart(v)&&!partner,left=6+(avatarSlot?26:0),right=6+(pvpRank?14:0)+(daoHeart?14:0);
 // Shrink the font gently for long names; ellipsis is a last resort, never squeeze text horizontally.
 let font=fontSize,name='',available=maxWidth-left-right;
 for(;font>=Math.min(16,fontSize);font--){c.font='900 '+font+'px "TienMon VN",sans-serif';if(c.measureText(String(v.name||'Đạo hữu')).width<=available){name=String(v.name||'Đạo hữu');break;}}
 if(!name){font=Math.min(16,fontSize);c.font='900 '+font+'px "TienMon VN",sans-serif';name=liveNameTrim(c,v.name,available);}
 const mainWidth=Math.ceil(c.measureText(name).width)+left+right;const partnerFont=Math.max(12,Math.round(font*.8));c.font='800 '+partnerFont+'px "TienMon VN",sans-serif';const partnerText=partner?'♡ '+liveNameTrim(c,partner,Math.max(10,maxWidth-12-c.measureText('♡  ♡').width))+' ♡':'';const width=Math.max(76,Math.min(maxWidth,Math.max(mainWidth,Math.ceil(c.measureText(partnerText).width)+12)));const partnerHeight=partnerText?partnerFont+5:0;
 const plateHeight=Math.max(24,font+5),subline=(options.subline?String(options.subline):''),subHeight=subline?15:0;
 const color=v.sessionTitle?.color||(focused?'#FFE39C':'#BED4ED');
 return {partnerText,partnerFont,partnerHeight,daoHeart,avatarSlot,avatarUrl,avatarImage,focused,rank,font,name,width,plateHeight,subline,subHeight,totalHeight:plateHeight+partnerHeight+subHeight+(subline?3:0),color,accent:options.accent||null,pvpRank};
}
function liveNamePaint(c,v,x,y,s){
 const w=s.width,h=s.plateHeight,top=Math.round(y-h/2),left=Math.round(x-w/2),r=Math.min(7,Math.floor(h/2));
 c.save();c.globalAlpha=1;c.globalCompositeOperation='source-over';c.shadowBlur=0;c.textAlign='center';c.textBaseline='middle';
 // V13.28.1: unify all nameplates for clearer LIVE readability.
 // No separate Top 1-5 outer frame or badge; keep a simple rounded dark plate.
 c.fillStyle='rgba(0,0,0,.90)';
 c.beginPath();c.roundRect(left,top,w,h,r);c.fill();
 liveAvatarPaint(c,s,left,y);
 if(s.pvpRank){c.font='900 15px "TienMon VN",sans-serif';c.fillStyle='#FFE39B';c.fillText('✦',left+w-9,y);}
 if(s.daoHeart){c.font='900 14px sans-serif';c.fillStyle='#f39ac1';c.fillText('♥',left+w-9-(s.pvpRank?14:0),y);}
 if(s.accent){c.fillStyle=s.accent;c.beginPath();c.roundRect(left+w-5,top+9,2.5,Math.max(6,h-18),1.3);c.fill();}
 c.font='900 '+s.font+'px "TienMon VN",sans-serif';c.lineJoin='round';c.lineWidth=1.8;c.strokeStyle='#000000';
 c.strokeText(s.name,x+(s.avatarSlot?13:0)-(s.pvpRank?7:0)-(s.daoHeart?7:0),y);c.fillStyle=liveRankInk(s.rank,s.focused);c.fillText(s.name,x+(s.avatarSlot?13:0)-(s.pvpRank?7:0)-(s.daoHeart?7:0),y);
 // Same bold font face at weights 800–900: a thin ink stroke adds real visual weight.
 c.strokeStyle=c.fillStyle;c.lineWidth=.55;c.strokeText(s.name,x+(s.avatarSlot?13:0)-(s.pvpRank?7:0)-(s.daoHeart?7:0),y);
 if(s.partnerText){const py=top+h;c.fillStyle='rgba(0,0,0,.90)';c.beginPath();c.roundRect(left,py-2,w,s.partnerHeight+2,5);c.fill();c.font='800 '+s.partnerFont+'px "TienMon VN",sans-serif';c.fillStyle='#FF7EB6';c.fillText(s.partnerText,x,py+s.partnerHeight/2);}
 if(s.subline){
  const sy=top+h+(s.partnerHeight||0)+3,sh=s.subHeight;
  c.fillStyle='rgba(0,0,0,.90)';
  c.beginPath();c.roundRect(left+5,sy,w-10,sh,5);c.fill();
  c.font='700 11px "TienMon VN",sans-serif';c.fillStyle=s.focused?'#ffe39c':'#cfe1f5';
  c.fillText(liveNameTrim(c,s.subline,w-19),x,sy+sh/2);
 }
 c.restore();
}
const liveNamePlateCache=new Map(),LIVE_NAME_CACHE_LIMIT=175;
const LIVE_NAMEPLATE_SUPERSAMPLE=4; // V13.29.38 HD Graphics V2: 4x UI supersampling for nameplates.
function liveNameCached(c,v,x,y,s){
 if(typeof document==='undefined'||typeof document.createElement!=='function'){liveNamePaint(c,v,x,y,s);return;}
 const key=JSON.stringify([s.partnerText,s.partnerFont,s.partnerHeight,s.daoHeart,s.avatarSlot,s.avatarUrl,!!s.avatarImage,s.name,s.font,s.width,s.plateHeight,s.subline,s.subHeight,s.rank,s.focused,s.accent,s.pvpRank,s.color]);
 let image=liveNamePlateCache.get(key);
 if(image){liveNamePlateCache.delete(key);liveNamePlateCache.set(key,image);}
 if(!image){
  const canvas=document.createElement('canvas');if(!canvas?.getContext){liveNamePaint(c,v,x,y,s);return;}
  const width=Math.ceil(s.width+6),height=Math.ceil(s.totalHeight+8),context=canvas.getContext('2d');
  if(!context){liveNamePaint(c,v,x,y,s);return;}
  canvas.width=width*LIVE_NAMEPLATE_SUPERSAMPLE;canvas.height=height*LIVE_NAMEPLATE_SUPERSAMPLE;
  const ink=canvas.getContext('2d');ink.scale(LIVE_NAMEPLATE_SUPERSAMPLE,LIVE_NAMEPLATE_SUPERSAMPLE);
  // The subline extends downward, so the bitmap anchor is based on the main plate centre.
  liveNamePaint(ink,v,width/2,4+s.plateHeight/2,s);
  image={canvas,width,height};liveNamePlateCache.set(key,image);
  if(liveNamePlateCache.size>LIVE_NAME_CACHE_LIMIT)liveNamePlateCache.delete(liveNamePlateCache.keys().next().value);
 }
 c.save();c.globalAlpha=1;c.globalCompositeOperation='source-over';c.drawImage(image.canvas,Math.round(x-image.width/2),Math.round(y-s.plateHeight/2-4),image.width,image.height);c.restore();
}
function drawLiveName(c,v,x,y,options={}){
 c.save();const spec=options.spec||liveNameSpec(c,v,options);c.restore();
 x=Math.round(x);y=Math.round(y);
 if(options.cache!==false)liveNameCached(c,v,x,y,spec);else liveNamePaint(c,v,x,y,spec);
 if(options.titles!==false&&globalThis.SECT_TITLE_HD&&typeof drawSectPlayerTitles==='function'&&c.canvas?.id)drawSectPlayerTitles(c,v,x,y-spec.plateHeight/2-12,225);

 return {x,y,w:spec.width,h:spec.totalHeight};
}
// Pure collision planner. Stable priority: camera focus, ranked names, then visual Y and player ID.
// All players keep a name: no arbitrary hiding at 35/50/60 participants.
function liveNamePlan(items,clip,options={}){
 const placed=[],result=[],area={x:clip.x,y:clip.y,w:clip.w,h:clip.h};
 const priority=(r)=>Number(!!r.focused)*100+(r.rank!==null?20-r.rank:0);
 const sorted=[...items].sort((a,b)=>priority(b)-priority(a)||a.y-b.y||String(a.v.id).localeCompare(String(b.v.id)));
 const deltaY=options.preferUp?[0,-45,45,-90,90,-135,135,-180,180]:[0,45,-45,90,-90,135,-135,180,-180];
 const deltaX=[0,-42,42,-84,84,-126,126];
 for(const row of sorted){
  let best=null;
  search: for(const dy of deltaY)for(const dx of deltaX){
   const halfW=row.w/2,topHalf=row.plateHeight/2,below=row.h-topHalf;
   const x=Math.round(Math.max(area.x+halfW+4,Math.min(area.x+area.w-halfW-4,row.x+dx)));
   const y=Math.round(Math.max(area.y+topHalf+4,Math.min(area.y+area.h-below-4,row.y+dy)));
   const box={x:x-halfW-2,y:y-topHalf-2,w:row.w+4,h:row.h+4};
   let overlap=0;
   for(const other of placed)overlap+=Math.max(0,Math.min(box.x+box.w,other.x+other.w)-Math.max(box.x,other.x))*Math.max(0,Math.min(box.y+box.h,other.y+other.h)-Math.max(box.y,other.y));
   // V13.20: avoid real HP/progression bars as well as other names.
   for(const bar of options.obstacles||[])if(bar.playerId!==row.v.id)
    overlap+=1.8*Math.max(0,Math.min(box.x+box.w,bar.x+bar.w)-Math.max(box.x,bar.x))*Math.max(0,Math.min(box.y+box.h,bar.y+bar.h)-Math.max(box.y,bar.y));
   const cost=overlap*22+Math.abs(y-row.y)*1.3+Math.abs(x-row.x)*.8;
   if(!best||cost<best.cost)best={x,y,box,cost};
   if(cost===0)break search;
  }
  placed.push(best.box);result.push({...row,x:best.x,y:best.y,box:best.box});
 }
 return result;
}
function drawLiveNameBatch(c,rows,view={}){
 const z=Math.max(.2,Number(view.zoom)||1),clip=view.clip||{x:20,y:400,w:1040,h:1220},list=[];
 c.save();c.beginPath();c.rect(clip.x,clip.y,clip.w,clip.h);c.clip();
 for(const row of rows){
  const v=row.v;if(!v)continue;
  const x=(view.sx??0)+(row.x-(view.cx??0))*z,y=(view.sy??0)+(row.y-(view.cy??0))*z;
  if(x<clip.x-80||x>clip.x+clip.w+80||y<clip.y-70||y>clip.y+clip.h+70)continue;
  const focused=liveNameFocus(v),rank=liveRoleNameRank(v),crowded=rows.length>=35;
  // At 35+ actors a second line makes clustered names unreadable. Retain full realm
  // on camera focus and Top 1–5; everyone else keeps a full-size name only.
  const showRealm=!crowded||focused;
  const options={focused,rank:rank===null?null:rank+1,font:focused?27:crowded?22:24,width:focused?230:row.width||(crowded?148:176),subline:showRealm?row.subline:'',accent:row.accent,crowded,cache:true};
  const spec=liveNameSpec(c,v,options);
  list.push({v,x,y,w:spec.width,h:spec.totalHeight,plateHeight:spec.plateHeight,spec,focused,rank});
 }
 for(const row of liveNamePlan(list,clip,{preferUp:!!view.preferUp,obstacles:view.obstacles||[]}))drawLiveName(c,row.v,row.x,row.y,{spec:row.spec,cache:true});
 c.restore();
}
