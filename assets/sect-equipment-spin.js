let equipmentSpins=[],equipmentSpinActive=null,equipmentSpinCanvas=null;const spinIcons=new Map(),spinBase=document.currentScript.src;
function enqueueEquipmentSpin(event){if(!event.stoneOnly&&!SECT_EQUIPMENT.byId[event.itemId])return;equipmentSpins.push({...event,start:0});}
function drawEquipmentSpin(){
 if(!equipmentSpinActive&&equipmentSpins.length){equipmentSpinActive=equipmentSpins.shift();equipmentSpinActive.start=performance.now();}
 if(!equipmentSpinActive){if(equipmentSpinCanvas)equipmentSpinCanvas.hidden=true;return;}
 if(!equipmentSpinCanvas){equipmentSpinCanvas=document.createElement('canvas');equipmentSpinCanvas.id='equipmentSpinCanvas';equipmentSpinCanvas.width=820;equipmentSpinCanvas.height=930;document.getElementById('stage').append(equipmentSpinCanvas);}equipmentSpinCanvas.hidden=false;positionEquipmentSpin();
 const e=equipmentSpinActive,age=performance.now()-e.start;if(age>5700){equipmentSpinActive=null;return;}
 if(e.stoneOnly){
  const c=equipmentSpinCanvas.getContext('2d'),p=matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.min(1,age/3600),cx=410,cy=432,r=266,step=Math.PI*2/10;
  c.clearRect(0,0,820,930);const bg=c.createLinearGradient(0,0,820,930);bg.addColorStop(0,'#25384af5');bg.addColorStop(1,'#111b2ff5');c.fillStyle=bg;c.strokeStyle='#8dedce';c.lineWidth=3;c.beginPath();c.roundRect(3,3,814,924,25);c.fill();c.stroke();
  const text=(t,y,size=27,col='#b9ffe9')=>{c.font=`800 ${size}px "TienMon VN",sans-serif`;c.textAlign='center';c.fillStyle=col;c.fillText(t,410,y,770);};
  text('VẠN BẢO LUÂN · LINH THẠCH',65,32);text(e.player.name,115,29,'#fff6cb');text('Quà '+e.coins+' xu · Vòng Linh Thạch',155,22,'#c8dfea');
  const values=[2,2,2,2,2,2,2,3,3,5],colors=['#368e96','#408e92','#307c87','#368f8c','#357783','#387b8d','#419d9d','#8a60bb','#a070d4','#d0a84a'];
  const index=values.findIndex((v,i)=>v===e.stoneMultiplier&&(v===5||v===3&&i===7||v===2&&i===0));const rot=(5*Math.PI*2+Math.PI*1.5-(index+.5)*step)*(1-Math.pow(1-p,4));
  for(let i=0;i<10;i++){const a=rot+i*step;c.beginPath();c.moveTo(cx,cy);c.arc(cx,cy,r,a,a+step);c.closePath();c.fillStyle=colors[i];c.fill();c.strokeStyle='#d3fff799';c.lineWidth=2;c.stroke();c.save();c.translate(cx+Math.cos(a+step/2)*175,cy+Math.sin(a+step/2)*175);c.rotate(a+step/2+Math.PI/2);c.textAlign='center';c.font='800 37px "TienMon VN",sans-serif';c.fillStyle='#fff8e6';c.fillText('×'+values[i],0,0);c.restore();}
  c.beginPath();c.moveTo(cx,cy-r+25);c.lineTo(cx-24,cy-r-25);c.lineTo(cx+24,cy-r-25);c.closePath();c.fillStyle='#fff0ba';c.fill();c.beginPath();c.arc(cx,cy,47,0,Math.PI*2);c.fillStyle='#31494b';c.fill();c.strokeStyle='#d8ffe6';c.stroke();text(p<1?'QUAY':'NHẬN',cy+8,21);
  if(p<1){text('Đang quay Linh Thạch…',755,30);text('Ô ×2: 70% · ×3: 25% · ×5: 5%',809,22,'#d9e5f7');}
  else{text('TRÚNG LINH THẠCH ×'+e.stoneMultiplier,758,36,'#ffe19a');text(Number(e.stoneBase||10)+' × '+e.stoneMultiplier+' = +'+Number(e.stoneReward||0)+' LINH THẠCH',809,30);text('Không quay trang bị ở mốc này',851,22,'#d5e6f0');}
  text('Số dư Linh Thạch: '+Number(e.stoneBalance||0).toLocaleString('vi-VN'),895,23,'#b9ffe9');return;
 }
 const item=SECT_EQUIPMENT.byId[e.itemId],pool=SECT_EQUIPMENT.items.filter(i=>i.quality===item.quality),target=pool.findIndex(i=>i.id===item.id),c=equipmentSpinCanvas.getContext('2d'),cx=410,cy=430,r=258,step=Math.PI*2/7,p=matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.min(1,age/3600),spin=5*Math.PI*2+Math.PI*1.5-(target+.5)*step,rotation=spin*(1-Math.pow(1-p,4));
 c.clearRect(0,0,820,930);const bg=c.createLinearGradient(0,0,820,930);bg.addColorStop(0,'#302343f5');bg.addColorStop(1,'#111c2df5');c.fillStyle=bg;c.strokeStyle='#d8ba74';c.lineWidth=3;c.beginPath();c.roundRect(3,3,814,924,25);c.fill();c.stroke();
 const text=(t,y,size=27,col='#ffe2a0')=>{c.font=`800 ${size}px "TienMon VN",sans-serif`;c.textAlign='center';c.fillStyle=col;c.fillText(t,410,y,755);};text('VÒNG QUAY TRANG BỊ',65,34);text(e.player.name,114,30);text(e.freeDaily?'#DIEMDANH · MIỄN PHÍ MỖI NGÀY':'Quà '+e.coins+' xu · 1 lượt quay',154,21,'#b7c9e0');
 for(let i=0;i<7;i++){const a=rotation+i*step;c.beginPath();c.moveTo(cx,cy);c.arc(cx,cy,r,a,a+step);c.closePath();c.fillStyle=i%2?'#392950':'#22374e';c.fill();c.strokeStyle=item.color+'aa';c.lineWidth=2;c.stroke();let im=spinIcons.get(pool[i].id);if(!im){im=new Image();im.src=new URL('equipment/'+pool[i].file,spinBase).href;spinIcons.set(pool[i].id,im);}const angle=a+step/2,x=cx+Math.cos(angle)*173,y=cy+Math.sin(angle)*173;if(im.complete&&im.naturalWidth)c.drawImage(im,x-43,y-43,86,86);}
 c.fillStyle='#ffe4a4';c.beginPath();c.moveTo(cx,cy-r+25);c.lineTo(cx-21,cy-r-22);c.lineTo(cx+21,cy-r-22);c.closePath();c.fill();c.beginPath();c.arc(cx,cy,50,0,Math.PI*2);c.fillStyle='#6b443a';c.fill();c.strokeStyle='#ffe4a4';c.stroke();text(p<1?'QUAY':'NHẬN',cy+9,21);
 if(p<1){text('Đang quay… · Linh Thạch ×2 / ×3 / ×5',760,25);text(e.coins>=99?'Bảo đảm 100% '+(e.coins>=299?'Đỏ':e.coins>=199?'Vàng':'Tím')+' · Ngẫu nhiên 1 trong 7 loại':'Trắng 50% · Lam 30% · Tím 15% · Vàng 4% · Đỏ 1%',811,17,e.coins>=99?item.color:'#bcc8db');}else{text(item.name,751,34,item.color);const s=item.stats;let bonus=s.attack?'Công +'+s.attack:s.hp?'HP +'+s.hp.toLocaleString('vi-VN'):'Thủ +'+s.defense;text(bonus,797,26,item.color);text(e.equipped?'ĐÃ TỰ TRANG BỊ':e.duplicate?'ĐỒ TRÙNG · ĐÃ LƯU KHO':'ĐÃ LƯU VÀO KHO',836,21);text('✦ LINH THẠCH '+Number(e.stoneBase||0)+' ×'+(e.stoneMultiplier||1)+' = +'+Number(e.stoneReward||0).toLocaleString('vi-VN'),866,23,'#a8f7d5');}
 text('Số dư: '+Number(e.stoneBalance||0).toLocaleString('vi-VN')+' · Hệ số ×2 70% · ×3 25% · ×5 5%',897,18,'#a9b9cd');
}

// Anchor the compact wheel above Van Bao Luan in stage coordinates, independent of OBS scaling.
let equipmentSpinPositionKey='';
function positionEquipmentSpin(){
 if(!equipmentSpinCanvas)return;const stage=document.getElementById('stage'),box=document.getElementById('vanBaoLuan');if(!stage||!box||!box.offsetWidth)return;
 const sw=stage.clientWidth||1080,w=Math.min(box.offsetWidth*.86,sw*.36),h=w*930/820,gap=12,left=Math.max(12,Math.min(sw-w-12,box.offsetLeft+(box.offsetWidth-w)/2)),top=Math.max(12,box.offsetTop-h-gap),key=[left,top,w].join(':');
 if(key===equipmentSpinPositionKey)return;equipmentSpinPositionKey=key;
 Object.assign(equipmentSpinCanvas.style,{left:left+'px',right:'auto',top:top+'px',bottom:'auto',width:w+'px',height:'auto'});
}
