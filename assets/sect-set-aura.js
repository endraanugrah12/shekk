// Quality-colored set smoke and subtle costume glow. Purely visual.
const EQUIPMENT_SET_PALETTE=Object.freeze({'Lam':'#79cfff','Tím':'#c49aff','Vàng':'#ffda79','Đỏ':'#ff858e'});
const equipmentSmokeTextures=new Map();
function equipmentSetVisual(player){const set=typeof SECT_EQUIPMENT!=='undefined'?SECT_EQUIPMENT.fullSet(player.equipment):null;return set&&EQUIPMENT_SET_PALETTE[set.quality]?{...set,color:EQUIPMENT_SET_PALETTE[set.quality]}:null;}
function drawEquipmentSetAura(ctx,player,x,y,scale,layer='back'){
 globalThis.SECT_HAOQUANG_ART?.draw(ctx,player,x,y,scale,layer);
 if(typeof drawDivineWeaponOrbit==='function')drawDivineWeaponOrbit(ctx,player,x,y,scale,layer);
 const set=equipmentSetVisual(player);if(!set||!Number.isFinite(scale)||scale<=0)return;
 let texture=equipmentSmokeTextures.get(set.quality);if(!texture){texture=document.createElement('canvas');texture.width=96;texture.height=96;const c=texture.getContext('2d'),g=c.createRadialGradient(48,48,2,48,48,47);g.addColorStop(0,set.color+'66');g.addColorStop(.3,set.color+'44');g.addColorStop(.65,set.color+'20');g.addColorStop(1,set.color+'00');c.fillStyle=g;c.fillRect(0,0,96,96);equipmentSmokeTextures.set(set.quality,texture);}
 const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches,time=reduced?0:performance.now()/1000,seed=String(player.id||player.name||'').split('').reduce((a,c)=>a+c.charCodeAt(0),0)%31;
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);const alpha=ctx.globalAlpha;
 if(layer==='back'){ctx.strokeStyle=set.color+'6b';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,-5,82,22,0,0,Math.PI*2);ctx.stroke();}
 const smokeCount=reduced?3:player._renderSimple?4:10;
 for(let i=0;i<smokeCount;i++){
  const phase=reduced?i/3:(time*.28+i/smokeCount+seed*.013)%1,angle=phase*Math.PI*3+time*.65+seed,front=Math.sin(angle)>0;if((layer==='front')!==front)continue;
  const px=Math.cos(angle)*(62+Math.sin(phase*Math.PI)*18),py=-12-phase*200,size=66+Math.sin(phase*Math.PI)*32;ctx.globalAlpha=alpha*(.4+.35*Math.sin(phase*Math.PI));ctx.drawImage(texture,px-size/2,py-size*.4,size,size*.72);
 }
 if(layer==='front'&&!reduced){ctx.globalAlpha=alpha*.32;ctx.strokeStyle=set.color;ctx.lineWidth=1.5;ctx.beginPath();const a=time*.8+seed;ctx.ellipse(0,-28-Math.sin(a)*6,78,23,a*.04,0,Math.PI*1.4);ctx.stroke();}
 ctx.restore();
}

function drawWithEquipmentSetGlow(ctx,player,scale,draw){
 const set=equipmentSetVisual(player);if(!set||player._renderSimple)return draw();ctx.save();ctx.shadowColor=set.color;ctx.shadowBlur=Math.max(2,Math.min(9,6*scale));ctx.shadowOffsetX=0;ctx.shadowOffsetY=0;try{return draw();}finally{ctx.restore();}
}
