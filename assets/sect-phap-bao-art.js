// Pháp Bảo V2: lightweight Canvas2D visuals. No new network calls, no per-frame image allocations.
(()=>{
 'use strict';
 const images=Array.from({length:12},(_,i)=>{const im=new Image();im.decoding='async';im.src='/assets/phap-bao/phap_bao_'+String(i+1).padStart(2,'0')+'.png';return im;});
 const colors=['#65edc5','#eec16a','#ab80f5','#ff99d3','#9ceaff','#ff636a','#edc368','#c18aff','#77ead4','#ffd777','#b7efaa','#d6a5ff'];
 const styles=['sword','dragon','bell','lotus','frost','blood','shield','thunder','mirror','sunmoon','script','chaos'];
 const state=new Map(); // upgrade & skill impulses keyed by stable viewer ID
 const reduce=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 let population=0;
 const configure=({players}={})=>{population=Math.max(0,Number(players)||0);};
 const stamp=()=>typeof performance==='object'?performance.now():Date.now();
 const key=p=>String(p?.id||p?.uniqueId||'');
 function upgrade(p,tier,now=stamp()){
   const id=typeof p==='string'?p:key(p);if(!id)return;
   const old=state.get(id)||{};state.set(id,{...old,tier:Math.max(1,Math.min(12,Number(tier)||1)),evolutionAt:now});
   trim(now);
 }
 function attack(p,now=stamp()){
   const id=key(p);if(!id)return;
   const old=state.get(id)||{};
   // Avoid a burst for every attack tick on a busy 50-player arena.
   if(now-(old.skillAt||-1e9)<5000)return;
   state.set(id,{...old,skillAt:now});trim(now);
 }
 function trim(now){if(state.size>140)for(const [id,s] of state)if(now-Math.max(s.evolutionAt||0,s.skillAt||0)>12000)state.delete(id);}
 function circle(ctx,x,y,r,color,alpha=1,width=1){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.strokeStyle=color;ctx.globalAlpha=alpha;ctx.lineWidth=width;ctx.stroke();}
 function line(ctx,x,y,x2,y2,color,alpha=1,width=1){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.strokeStyle=color;ctx.globalAlpha=alpha;ctx.lineWidth=width;ctx.stroke();}
 function glyph(ctx,x,y,r,n,color,turn=0,alpha=.7){ctx.beginPath();for(let i=0;i<n;i++){const a=i*2*Math.PI/n+turn,vx=x+Math.cos(a)*r,vy=y+Math.sin(a)*r;i?ctx.lineTo(vx,vy):ctx.moveTo(vx,vy);}ctx.closePath();ctx.strokeStyle=color;ctx.globalAlpha=alpha;ctx.lineWidth=1;ctx.stroke();}
 function draw(ctx,p,x,y,now=stamp(),scale=1){
   const tier=globalThis.SECT_PHAP_BAO?.tierOf(p)||0;
   if(!tier||!ctx)return;
   const im=images[tier-1];if(!im?.complete||!im.naturalWidth)return;
   const id=key(p),s=id?state.get(id):null,age=now-(s?.evolutionAt||-1e9),skillAge=now-(s?.skillAt||-1e9);
   const minimal=reduce(),crowded=population>=38,mid=population>=22;
   // Only a minority of actors receive idle ornaments when the arena is crowded.
   const seed=id?[...id].reduce((a,c)=>(a*31+c.charCodeAt(0))|0,7):tier;
   const featured=!crowded||Math.abs(seed)%4===0;
   const bob=minimal?0:Math.sin(now/470+seed%31)*2.5*scale;
   const w=Math.min(58,39+tier*1.6)*scale;
   const t=now*.001,turn=minimal?0:t*.7+(seed%7);
   // A gentle elliptical orbit keeps the sprite next to its owner rather than on top of the avatar.
   const ox=minimal?0:Math.cos(t*.8+seed)*Math.min(5,2+scale*3),oy=minimal?0:Math.sin(t*.8+seed)*2;
   x+=ox;y+=bob+oy;
   ctx.save();
   // Evolution: shared short ring burst without allocating gradients or particle objects.
   if(age>=0&&age<1600){const q=age/1600;circle(ctx,x,y,w*(.4+1.3*q),colors[tier-1],(1-q)*.85,Math.max(1,2*scale));if(!minimal&&(!crowded||featured))glyph(ctx,x,y,w*(.6+q),8,colors[tier-1],turn,(1-q)*.7);}
   const color=colors[tier-1];
   if(featured&&!minimal){
     const r=w*.48,alpha=crowded?.27:mid?.38:.52;
     switch(styles[tier-1]){
       case 'sword':line(ctx,x-r,y+r*.65,x+r,y-r*.65,color,alpha,1.2);break;
       case 'dragon':circle(ctx,x,y,r,color,alpha,1);line(ctx,x-r,y,x+r,y,color,alpha*.65,1);break;
       case 'bell':circle(ctx,x,y,r*(1+.12*Math.sin(t*4)),color,alpha,1.5);break;
       case 'lotus':for(let i=0;i<4;i++){const a=turn+i*Math.PI/2;circle(ctx,x+Math.cos(a)*r*.65,y+Math.sin(a)*r*.65,r*.25,color,alpha*.65,.9);}break;
       case 'frost':glyph(ctx,x,y,r,6,color,turn,alpha);break;
       case 'blood':circle(ctx,x,y,r*.8,color,alpha*(.8+.2*Math.sin(t*3)),2);break;
       case 'shield':glyph(ctx,x,y,r,5,color,turn*.35,alpha);break;
       case 'thunder':line(ctx,x-r*.75,y-r*.75,x,y+r*.2,color,alpha,1.5);line(ctx,x,y+r*.2,x+r*.75,y-r*.35,color,alpha,1.5);break;
       case 'mirror':glyph(ctx,x,y,r,4,color,Math.PI/4,alpha);break;
       case 'sunmoon':circle(ctx,x-r*.25,y,r*.65,color,alpha);circle(ctx,x+r*.25,y,r*.65,color,alpha*.7);break;
       case 'script':glyph(ctx,x,y,r,6,color,turn*.3,alpha);break;
       case 'chaos':circle(ctx,x,y,r,color,alpha,1.4);glyph(ctx,x,y,r*1.17,8,color,-turn*.5,alpha*.75);break;
     }
   }
   // Cached PNG draw; the art image is intentionally not duplicated in a trail.
   ctx.globalAlpha=1;ctx.drawImage(im,x-w/2,y-w/2,w,w);
   // Visual-only combat skill pulse. Damage remains authoritative in the existing combat modules.
   if(skillAge>=0&&skillAge<620&&(!crowded||featured)){
      const q=skillAge/620;
      circle(ctx,x,y,w*(.35+q*.85),color,(1-q)*.8,Math.max(1,2*scale));
      if(tier>=6&&!minimal&&!crowded){const r=w*(.35+q);line(ctx,x-r,y,x+r,y,color,(1-q)*.55,1);}
      if(tier>=9&&!minimal&&!crowded)glyph(ctx,x,y,w*(.55+q*.7),tier>=12?8:6,color,turn,(1-q)*.6);
   }
   ctx.restore();
 }
 // A ground array appears only for high-tier upgrades, when the actor is visible in the main scene.
 function drawGround(ctx,p,x,y,now=stamp(),scale=1){
   const tier=globalThis.SECT_PHAP_BAO?.tierOf(p)||0;if(tier<9||population>=38||reduce())return;
   const s=state.get(key(p)),age=now-(s?.evolutionAt||-1e9),skillAge=now-(s?.skillAt||-1e9);
   const progress=age>=0&&age<2200?1-age/2200:skillAge>=0&&skillAge<700?1-skillAge/700:0;
   if(!progress)return;
   ctx.save();ctx.translate(x,y);ctx.scale(1,.34);
   circle(ctx,0,0,65*scale,colors[tier-1],progress*.55,2*scale);
   glyph(ctx,0,0,52*scale,tier===12?12:8,colors[tier-1],now*.0002,progress*.42);
   ctx.restore();
 }
 globalThis.drawSectPhapBao=draw;
 globalThis.SECT_PHAP_BAO_FX=Object.freeze({configure,upgrade,attack,drawGround,styles:Object.freeze(styles)});
})();
