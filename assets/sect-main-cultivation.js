// Transparent martial-sect UI artwork; live names and ranks remain separate from the artwork.
const mainWuxiaSkin=new Image();mainWuxiaSkin.src=new URL('top-five-wuxia-ui.png',document.currentScript.src).href;
const MAIN_WUXIA_RECTS={badge:{x:20,y:53,w:1496,h:387},info:{x:309,y:507,w:919,h:450}};
function drawMainGraphicSkin(c,type,x,y,w,h){
 const r=MAIN_WUXIA_RECTS[type];if(!r||!mainWuxiaSkin.complete||!mainWuxiaSkin.naturalWidth)return false;
 c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(mainWuxiaSkin,r.x,r.y,r.w,r.h,x-w/2,y-h/2,w,h);c.restore();return true;
}
// Main courtyard presentation only. Cultivation and progression remain server-authoritative.
const MAIN_LEADER_PLACES=[[.5,.566,.86],[.29,.546,.65],[.115,.568,.63],[.71,.546,.65],[.885,.568,.63]];
function mainTierProgress(value){
 const n=Number(value),tv=Number.isFinite(n)?Math.max(0,n):0,r=sectRealm(tv),base=SECT_REALMS[r.index][1],step=r.index<SECT_REALMS.length-1?(SECT_REALMS[r.index+1][1]-base)/10:FINAL_REALM_TU_VI_MOI_TANG;
 const start=base+(r.tier-1)*step,next=start+step,capped=r.index===SECT_REALMS.length-1&&r.tier===10&&tv>=next;
 return {...r,start,next,ratio:Math.max(0,Math.min(1,(tv-start)/step)),capped,label:capped?'VIÊN MÃN':r.tier<10?'Tầng '+(r.tier+1):SECT_REALMS[r.index+1]?.[0]||'Viên mãn'};
}
function updateMainCultivators(people,now,dt,reduced=false){
 const list=[...people],top=sectTop(list),step=Math.max(0,Math.min(.05,Number(dt)||0));
 trackMainRankChanges(list,top,now);
 for(const v of list){const rank=top.indexOf(v),place=rank<0?null:MAIN_LEADER_PLACES[rank],seat=v.seat||{x:540,y:1500,scale:.3,gap:130};
  const target=place?{x:place[0]*1080,y:place[1]*1920,scale:place[2],gap:180}:seat,key=target.x+':'+target.y;
  v.mainLeader=rank>=0;v.mainRank=rank;v.mainGap=target.gap;v.mainTarget=target;
  if(!Number.isFinite(v.x))v.x=540;if(!Number.isFinite(v.y))v.y=2000;
  if(v._mainInstant||reduced){v.x=target.x;v.y=target.y;v.state='sit';v.sitT=1;v.mainScale=target.scale;v._mainInstant=false;}
  else{
   if(v.mainTargetKey!==key&&Math.hypot(v.x-target.x,v.y-target.y)>5){v.state='walk';v.sitT=0;}
   if(v.state==='walk'){
    // First follow the open centre aisle, then turn into the destination row.
    const row=Math.abs(target.y-v.y)>3,wx=row?540:target.x,wy=target.y,dx=wx-v.x,dy=wy-v.y,distance=Math.hypot(dx,dy),speed=(210+100*Math.max(0,Math.min(1,(v.y-1250)/465)))*step;
    if(distance>0){const move=Math.min(distance,speed);v.x+=dx/distance*move;v.y+=dy/distance*move;if(Math.abs(dx)>1)v.flip=dx<0;}
    if(Math.abs(v.y-target.y)<3&&Math.abs(v.x-target.x)<3){v.x=target.x;v.y=target.y;v.state='sitting';v.sitT=0;v.flip=false;}
   }else if(v.state==='sitting'){v.sitT=(v.sitT||0)+step;if(v.sitT>=.9)v.state='sit';}
   const perspective=.15+.17*Math.max(0,Math.min(1,(v.y-1250)/465)),desired=v.state==='walk'?Math.min(target.scale,perspective*1.25):target.scale;
   v.mainScale=(Number.isFinite(v.mainScale)?v.mainScale:desired)+(desired-(Number.isFinite(v.mainScale)?v.mainScale:desired))*Math.min(1,step*7);
  }
  v.mainTargetKey=key;v.fade=Math.min(1,(v.fade||0)+step*2);v.glow=Math.max(0,(v.glow||0)-step*.45);v.bow=Math.max(0,(v.bow||0)-step*.7);
 }
}
function drawMainLinhKhi(c,v,x,y,s,now,total,reduced=false){
 if(v.state==='walk')return;
 const prominent=v.mainLeader||(typeof playerCamera!=='undefined'&&playerCamera?.id===v.id&&Date.now()<playerCamera.until)||v.glow>.2;
 const count=prominent?7:total<=36?4:total<=64?2:0,color=sectRealmColor(v.tuvi),t=reduced?0:now/1000+(v.phase||0),strength=.16+Math.min(29,sectRealm(v.tuvi).index)*.008;
 c.save();c.strokeStyle=color;c.fillStyle=color;c.globalAlpha*=strength;c.lineWidth=Math.max(1,2*s);c.beginPath();c.ellipse(x,y-3*s,88*s,23*s,0,0,Math.PI*2);c.stroke();
 if(prominent){c.globalAlpha*=.8;c.beginPath();c.ellipse(x,y-3*s,105*s,30*s,0,0,Math.PI*2);c.stroke();}
 if(!reduced){c.globalAlpha=Math.min(.55,strength*2);for(let i=0;i<count;i++){const k=(t*.25+i/Math.max(1,count))%1,a=i*2.399+t*.35;c.beginPath();c.arc(x+Math.cos(a)*(72-45*k)*s,y-(12+150*k)*s,Math.max(.8,(2.5-1.5*k)*s),0,Math.PI*2);c.fill();}}
 c.restore();
}
function drawMainStanding(c,A,v,s,now,walking){
 const im=A[v.skin]||A.kiemtu;c.save();if(v.flip)c.scale(-1,1);
 drawEquipmentSetAura(c,v,0,0,s,'back');drawSectWings(c,v,0,0,s,1,1);
 drawWithEquipmentSetGlow(c,v,s,()=>walking?drawSectWalk(c,im,now,0,0,s,v.phase||0):drawSectArt(c,{...im,_frame:1},0,0,s));
 drawEquipmentSetAura(c,v,0,0,s,'front');globalThis.SECT_LINH_SUNG_ART?.draw(c,v,0,0,s,now);c.restore();
}
function drawMainCultivator(c,A,v,x,y,s,now,total,reduced=false){
 c.save();c.fillStyle='rgba(9,15,27,.19)';c.beginPath();c.ellipse(x,y+2*s,68*s,14*s,0,0,Math.PI*2);c.fill();c.restore();
 drawMainLinhKhi(c,v,x,y,s,now,total,reduced);
 const lift=typeof directAscensionLift==='function'?directAscensionLift(v):0;
 if(lift>0||sectAttackFrame(v,now)>0||v.state==='sit'){drawSectActor(c,A,v,x,y,s);return;}
 c.save();c.translate(x,y);
 if(v.state==='walk')drawMainStanding(c,A,v,s,now,!reduced);
 else{const k=Math.max(0,Math.min(1,(v.sitT||0)/.9));c.save();c.globalAlpha*=1-k;drawMainStanding(c,A,v,s,now,false);c.restore();c.save();c.globalAlpha*=k;drawSectActor(c,A,v,0,3*s*Math.sin(k*Math.PI),s);c.restore();}
 c.restore();
}
function drawMainProgress(c,v,x,y,width,now,reduced=false){
 const p=mainTierProgress(v.tuvi),w=Math.max(46,Math.min(156,Number(width)||110)),near=p.ratio>=.9&&!p.capped,color=near?'#ffd566':sectRealmColor(v.tuvi),prominent=v.mainLeader&&v.state!=='walk',h=prominent?6:4;
 c.save();c.fillStyle='rgba(8,16,32,.9)';c.fillRect(x-w/2-1,y-1,w+2,h+2);c.fillStyle=color;c.fillRect(x-w/2,y,w*p.ratio,h);c.strokeStyle=near?'#ffdc86':'#d9e7ff55';c.lineWidth=1;c.strokeRect(x-w/2-1,y-1,w+2,h+2);
 if(near&&!reduced){c.globalAlpha*=.45+.25*Math.sin(now/230);c.fillStyle='#fff3bd';c.fillRect(x-w/2,y,Math.max(1,w*p.ratio),1);}
 if(prominent){c.globalAlpha=1;c.font='600 10px "TienMon VN",sans-serif';c.textAlign='center';c.fillStyle=color;c.strokeStyle='#071021';c.lineWidth=3;const text=p.capped?p.label:p.label+' · '+Math.floor(p.ratio*100)+'%';c.strokeText(text,x,y+h+12,w+12);c.fillText(text,x,y+h+12,w+12);}
 c.restore();
}

function mainPlaquePath(c,w,h,cut=9){
 c.beginPath();c.moveTo(-w/2+cut,-h/2);c.lineTo(w/2-cut,-h/2);c.lineTo(w/2,0);c.lineTo(w/2-cut,h/2);c.lineTo(-w/2+cut,h/2);c.lineTo(-w/2,0);c.closePath();
}
function drawMainRankBadge(c,v,x,y){
 if(v.state==='walk'||!v.mainLeader||!Number.isInteger(v.mainRank)||v.mainRank<0||v.mainRank>4)return;
 const rank=v.mainRank,color=SECT_ROLE_COLORS[rank],w=rank===0?204:190,h=rank===0?48:44;
 if(drawMainGraphicSkin(c,'badge',x,y,rank===0?220:204,rank===0?54:48)){
  c.save();c.textAlign='center';c.textBaseline='middle';c.font='800 '+(rank===0?15:13)+'px "TienMon VN",sans-serif';c.fillStyle=color;c.strokeStyle='#120c24';c.lineWidth=2;const label='TOP '+(rank+1)+' · '+SECT_ROLES[rank];c.strokeText(label,x,y+7,140);c.fillText(label,x,y+7,140);
  c.fillStyle=color;c.globalAlpha*=.7;c.fillRect(x-23,y+(rank===0?21:19),46,1);c.restore();return;
 }

 c.save();c.translate(x,y);c.shadowColor=color;c.shadowBlur=rank===0?7:3;
 const metal=c.createLinearGradient(0,-h/2,0,h/2);metal.addColorStop(0,'#fff3d3');metal.addColorStop(.25,color);metal.addColorStop(.55,'#6f5946');metal.addColorStop(1,color);
 mainPlaquePath(c,w,h);c.fillStyle=metal;c.fill();c.shadowBlur=0;
 mainPlaquePath(c,w-5,h-5,8);const bg=c.createLinearGradient(0,-h/2,0,h/2);bg.addColorStop(0,'#28304c');bg.addColorStop(.45,'#101625');bg.addColorStop(1,'#1b142e');c.fillStyle=bg;c.fill();
 mainPlaquePath(c,w-12,h-12,6);c.strokeStyle=color+'70';c.lineWidth=.8;c.stroke();
 // Side flourishes and the rank seal are drawn as vectors, so they stay crisp when zoomed.
 c.strokeStyle=color;c.lineWidth=1.3;for(const side of [-1,1]){c.beginPath();c.moveTo(side*(w/2-8),0);c.quadraticCurveTo(side*(w/2-20),-3,side*(w/2-25),-h/2+5);c.moveTo(side*(w/2-8),0);c.quadraticCurveTo(side*(w/2-20),3,side*(w/2-25),h/2-5);c.stroke();}
 c.save();c.translate(-w/2+31,0);c.rotate(Math.PI/4);c.fillStyle='#0d1427';c.strokeStyle=color;c.lineWidth=1.5;c.fillRect(-12,-12,24,24);c.strokeRect(-12,-12,24,24);c.restore();
 c.textAlign='center';c.textBaseline='middle';c.font='800 15px "TienMon VN",sans-serif';c.fillStyle=color;c.fillText(String(rank+1).padStart(2,'0'),-w/2+31,1);
 c.font='700 9px "TienMon VN",sans-serif';c.fillStyle='#dce5f4';c.fillText(rank===0?'TOP 1 · TIÊN MÔN':'TOP '+(rank+1)+' · CAO TẦNG',15,-9,w-77);
 c.font='800 '+(rank===0?17:15)+'px "TienMon VN",sans-serif';c.fillStyle=color;c.fillText(SECT_ROLES[rank],15,9,w-76);
 c.beginPath();c.moveTo(-4,-h/2-3);c.lineTo(0,-h/2-7);c.lineTo(4,-h/2-3);c.lineTo(0,-h/2+1);c.closePath();c.fillStyle=color;c.fill();
 const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(!reduced){c.save();mainPlaquePath(c,w-4,h-4);c.clip();const t=(performance.now()/6500+rank*.17)%1,px=-w/2+t*w,shine=c.createLinearGradient(px-20,0,px+20,0);shine.addColorStop(0,'#ffffff00');shine.addColorStop(.5,'#ffffff13');shine.addColorStop(1,'#ffffff00');c.fillStyle=shine;c.fillRect(px-20,-h/2,40,h);c.restore();}
 c.restore();
}
function drawMainLeaderInfo(c,v,x,nameY,realmY,progressY,now,reduced=false){
 const extra=typeof liveDaoNameHeight==='function'?liveDaoNameHeight(v,27):0;nameY-=extra;
 const color=SECT_ROLE_COLORS[v.mainRank]||'#ffe071',w=v.mainRank===0?200:188;
 if(typeof drawLiveName==='function')drawLiveName(c,v,x,nameY+4,{font:v.mainRank===0?27:25,width:w,cache:true,titles:false});
 else {c.save();c.font='900 25px "TienMon VN",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(v.name,x,nameY+4,w-12);c.restore();}
 c.save();c.textAlign='center';c.textBaseline='middle';c.font='600 14px "TienMon VN",sans-serif';c.fillStyle=sectRealmColor(v.tuvi);c.fillText(sectRealmLabel(v.tuvi),x,realmY,w-16);c.restore();
 drawMainProgress(c,v,x,progressY-4,w-30,now,reduced);
}

let mainPreviousRanks=null,mainRankEffects=new Map(),mainRankNotice=null;
function resetMainRankVisuals(){mainPreviousRanks=null;mainRankEffects.clear();mainRankNotice=null;}
function trackMainRankChanges(list,top,now){
 const next=new Map(top.map((v,i)=>[v.id,i]));
 if(mainPreviousRanks===null||list.length&&list.every(v=>v._mainInstant)){mainPreviousRanks=next;return;}
 const promoted=[];
 for(const [rank,v]of top.entries()){const before=mainPreviousRanks.get(v.id);if(before===undefined||rank<before){const e={id:v.id,name:v.name,from:before??5,to:rank,start:now,until:now+3500};mainRankEffects.set(v.id,e);promoted.push(e);}}
 mainPreviousRanks=next;
 for(const [id,e]of mainRankEffects)if(now>=e.until||!list.some(v=>v.id===id))mainRankEffects.delete(id);
 if(promoted.length){promoted.sort((a,b)=>a.to-b.to);mainRankNotice={start:now,until:now+3500,events:promoted.slice(0,3)};}
 if(mainRankEffects.size>6)mainRankEffects=new Map([...mainRankEffects].sort((a,b)=>a[1].to-b[1].to).slice(0,6));
}
function drawMainRankEffects(c,people,now,reduced=false){
 if(typeof sectCombat!=='undefined'&&sectCombat.active)return;
 const list=[...people],effects=[...mainRankEffects.values()].filter(e=>now<e.until).sort((a,b)=>a.to-b.to).slice(0,2);
 for(const e of effects){const v=list.find(v=>v.id===e.id);if(!v||!v.mainTarget)continue;const age=now-e.start,fade=Math.min(1,Math.max(0,(e.until-now)/650)),color=SECT_ROLE_COLORS[e.to],s=v.mainScale||.3;
  c.save();c.globalAlpha*=fade;c.strokeStyle=color;c.fillStyle=color;c.lineWidth=2;
  if(!reduced&&v.state==='walk'){c.globalAlpha*=.28;c.setLineDash([5,10]);c.lineDashOffset=-age/45;c.beginPath();c.moveTo(v.x,v.y);c.quadraticCurveTo((v.x+v.mainTarget.x)/2+45,(v.y+v.mainTarget.y)/2,v.mainTarget.x,v.mainTarget.y);c.stroke();c.setLineDash([]);c.globalAlpha=fade;}
  c.beginPath();c.ellipse(v.x,v.y-3,75*s+(reduced?0:Math.sin(age/240)*5),22*s,0,0,Math.PI*2);c.stroke();
  if(!reduced){for(let j=0;j<6;j++){const a=j*Math.PI/3+age/1100;c.beginPath();c.arc(v.x+Math.cos(a)*55*s,v.y-75*s+Math.sin(a)*38*s,1.5,0,Math.PI*2);c.fill();}}
  if(v.mainLeader&&v.state==='sit'){const y=v.y-273*s-110;c.font='800 15px "TienMon VN",sans-serif';c.textAlign='center';c.fillStyle=color;c.strokeStyle='#11152a';c.lineWidth=3;c.strokeText('↑ TOP '+(e.to+1),v.x,y,170);c.fillText('↑ TOP '+(e.to+1),v.x,y,170);}
  c.restore();
 }
 const n=mainRankNotice;if(!n||now>=n.until)return;
 const fade=Math.min(1,(n.until-now)/500),x=220,y=588,w=640,h=86;c.save();c.globalAlpha*=fade;
 const bg=c.createLinearGradient(x,y,x,y+h);bg.addColorStop(0,'#292139f2');bg.addColorStop(1,'#0d1323f5');c.fillStyle=bg;c.strokeStyle='#cda558';c.lineWidth=1.5;c.beginPath();c.roundRect(x,y,w,h,9);c.fill();c.stroke();
 c.textAlign='center';c.font='700 14px "TienMon VN",sans-serif';c.fillStyle='#e5c98f';c.fillText('CAO TẦNG ĐỔI NGÔI',540,y+23,w-30);
 c.font='800 23px "TienMon VN",sans-serif';c.fillStyle=SECT_ROLE_COLORS[n.events[0].to];const text=n.events.length===1?n.events[0].name+' · TOP '+(n.events[0].to+1)+' · '+SECT_ROLES[n.events[0].to]:n.events.map(e=>e.name+' → TOP '+(e.to+1)).join('   •   ');c.fillText(text,540,y+58,w-35);c.restore();
}
