// Thần Binh follows its owner; back/front passes provide real orbit depth.
const DIVINE_ORBIT_STYLES=Object.freeze([
 {color:'#a5ddff',glow:5},{color:'#65dfff',glow:7},{color:'#438fff',glow:9},
 {color:'#a678ff',glow:11},{color:'#e07aff',glow:13},{color:'#ffe477',glow:15},
 {color:'#ffad52',glow:17},{color:'#ff657b',glow:19},{color:'#fff0ad',glow:22}
].map(Object.freeze));
const divineOrbitSprites=new Map();
function divineOrbitLevel(player){
 const level=Number(player?.forgeLevel)||0;if(level>=1)return Math.min(9,Math.floor(level));
 const name=String(player?.divineWeapon||'').trim(),match=/([1-9])\s*(?:★|\*|sao)/i.exec(name);
 return match?Number(match[1]):name?1:0;
}
function divineOrbitTexture(level){
 let entry=divineOrbitSprites.get(level);if(entry)return entry.texture;
 entry={texture:null};divineOrbitSprites.set(level,entry);
 const img=new Image();img.onload=()=>{const canvas=document.createElement('canvas');canvas.width=160;canvas.height=184;const c=canvas.getContext('2d'),style=DIVINE_ORBIT_STYLES[level-1];c.shadowColor=style.color;c.shadowBlur=style.glow;const ratio=Math.min(110/img.naturalWidth,132/img.naturalHeight),w=img.naturalWidth*ratio,h=img.naturalHeight*ratio;c.drawImage(img,80-w/2,92-h/2,w,h);entry.texture=canvas;};img.src='/assets/than-binh/than_binh_'+level+'_sao.png';return null;
}
function drawDivineWeaponOrbit(ctx,player,x,y,scale,layer='back'){
 const level=divineOrbitLevel(player);if(!level||!Number.isFinite(scale)||scale<=0)return;
 const style=DIVINE_ORBIT_STYLES[level-1],texture=divineOrbitTexture(level),reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 const time=reduced?0:performance.now()/1000,seed=String(player.id||player.name||'').split('').reduce((a,c)=>a+c.charCodeAt(0),0)*.113;
 const angle=time*(.85+level*.025)+seed,rx=103+level,ry=34+level*.6,front=Math.sin(angle)>=0;
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);const alpha=ctx.globalAlpha;
 // Thin curved trail is split at the character so it cannot cover the whole sprite.
 ctx.strokeStyle=style.color;ctx.lineWidth=1+level*.13;
 const points=reduced?0:player._renderSimple?4:8+level;
 for(let i=points;i>0;i--){const a=angle-i*.055;if((Math.sin(a)>=0)!==(layer==='front'))continue;ctx.globalAlpha=alpha*(1-i/(points+1))*(.17+level*.025);ctx.beginPath();ctx.ellipse(0,-113,rx,ry,0,a-.07,a);ctx.stroke();}
 if(front===(layer==='front')){
  const px=Math.cos(angle)*rx,py=-113+Math.sin(angle)*ry+(reduced?0:Math.sin(time*2+seed)*5),depth=.82+(Math.sin(angle)+1)*.12;
  ctx.translate(px,py);ctx.rotate(reduced?-.1:Math.sin(angle)*.16);ctx.scale(depth,depth);ctx.globalAlpha=alpha*(reduced?.85:.85+Math.sin(time*2.5+seed)*.12);
  if(texture)ctx.drawImage(texture,-64,-74,128,148);
  if(level>=4){const count=reduced||player._renderSimple?2:Math.min(6,level-2);ctx.fillStyle=style.color;for(let i=0;i<count;i++){const a=time*1.1+seed+i*Math.PI*2/count,px=Math.cos(a)*43,py=Math.sin(a)*56;ctx.globalAlpha=alpha*(.4+.25*Math.sin(a+time));ctx.beginPath();ctx.arc(px,py,1.2+level*.12,0,Math.PI*2);ctx.fill();}}
 }
 ctx.restore();
}
