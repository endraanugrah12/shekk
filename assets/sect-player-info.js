// Character sheet rendered from live data and code; no reference-image asset.
let playerInfoState=null,playerInfoCanvas=null,playerInfoCloseTimer=0;
const linhSungCollectionQueue=[];
const INFO_TABS=['Trang Bị','Thuộc Tính','Kỹ Năng','Danh Hiệu','Pháp Bảo','Linh Trang'];
function showPlayerInfo(event){
 if(!event.player?.id)return;clearTimeout(playerInfoCloseTimer);const startedAt=Date.now(),direct=event.tab===5,duration=direct?8000:14000;playerInfoState={player:{...event.player},startedAt,until:startedAt+duration,tab:direct?5:0,manualTab:direct,linhTrangTimeline:true};playerInfoCloseTimer=setTimeout(closePlayerInfo,duration);
 if(!playerInfoCanvas){playerInfoCanvas=document.createElement('canvas');playerInfoCanvas.id='playerInfoCanvas';playerInfoCanvas.width=840;playerInfoCanvas.height=1180;playerInfoCanvas.setAttribute('role','img');playerInfoCanvas.setAttribute('tabindex','0');document.getElementById('stage').append(playerInfoCanvas);
 playerInfoCanvas.addEventListener('click',event=>{const b=playerInfoCanvas.getBoundingClientRect(),x=(event.clientX-b.left)*840/b.width,y=(event.clientY-b.top)*1180/b.height;if(x>752&&y<92){closePlayerInfo();return;}if(y>=105&&y<=167&&playerInfoState&&playerInfoState.mode!=='petCollection'){const tab=Math.floor((x-30)/130);if(tab>=0&&tab<6){playerInfoState.tab=tab;playerInfoState.manualTab=true;playerInfoState.until=Date.now()+8000;clearTimeout(playerInfoCloseTimer);playerInfoCloseTimer=setTimeout(closePlayerInfo,8000);}}});
 playerInfoCanvas.addEventListener('keydown',event=>{if(event.key==='Escape')closePlayerInfo();else if(playerInfoState&&playerInfoState.mode!=='petCollection'&&['ArrowLeft','ArrowRight'].includes(event.key)){playerInfoState.tab=(playerInfoState.tab+(event.key==='ArrowRight'?1:5))%6;playerInfoState.manualTab=true;playerInfoState.until=Date.now()+8000;clearTimeout(playerInfoCloseTimer);playerInfoCloseTimer=setTimeout(closePlayerInfo,8000);}});
 }playerInfoCanvas.hidden=false;playerInfoCanvas.setAttribute('aria-label','Thông tin nhân vật '+event.player.name+'. Có thể bấm 6 mục, gồm Linh Trang. Escape để đóng sớm.');
}
function closePlayerInfo(){
 clearTimeout(playerInfoCloseTimer);playerInfoCloseTimer=0;playerInfoState=null;
 if(playerInfoCanvas)playerInfoCanvas.hidden=true;
 if(linhSungCollectionQueue.length)queueMicrotask(()=>{if(!playerInfoState){const next=linhSungCollectionQueue.shift();if(next)startLinhSungCollection(next);}});
}
// Collection requests are serialized rather than drawn on top of one another.
function showLinhSungCollection(event){
 if(!event?.player?.id)return;
 if(playerInfoState){
  if(linhSungCollectionQueue.some(entry=>entry.player.id===event.player.id))return;
  if(linhSungCollectionQueue.length>=4)return;
  linhSungCollectionQueue.push(event);return;
 }
 startLinhSungCollection(event);
}
function startLinhSungCollection(event){
 showPlayerInfo(event);
 if(!playerInfoState)return;
 playerInfoState.mode='petCollection';
 playerInfoState.until=Date.now()+8000;
 playerInfoCanvas.setAttribute('aria-label','Bộ sưu tập sáu Linh Sủng của '+event.player.name+'. Tự ẩn sau tám giây.');
}
function drawLinhSungCollection(people){
 const state=playerInfoState;if(!state||!playerInfoCanvas)return;
 const c=playerInfoCanvas.getContext('2d');
 const current=people.find(p=>p.id===state.player.id)||state.player;
 const api=globalThis.SECT_LINH_SUNG;
 const names=api?.names||['Thanh Linh Hồ','Ngọc Liên Thỏ','Bích Lộc Linh Thú','Thiên Vũ Tiên Hạc','Huyền Vũ Linh Quy','Cửu Thiên Thánh Long'];
 const owned=new Set(Array.isArray(current.linhSungOwned)?current.linhSungOwned:[1]);owned.add(1);
 const equipped=Math.max(1,Math.min(6,Math.floor(Number(current.linhSungId)||1)));
 const star=Math.max(1,Math.min(9,Math.floor(Number(current.linhSungStar)||1)));
 c.clearRect(0,0,840,1180);infoPanel(c,4,4,832,1172);
 infoPanel(c,97,26,646,76,true);infoText(c,'BỘ SƯU TẬP LINH SỦNG',420,66,29,'#ffdc8d');
 infoPanel(c,761,27,51,54,true);infoText(c,'×',786,53,40,'#ffe6a4');
 infoText(c,current.name||'Đạo hữu',420,143,27,'#fff3cd');
 infoText(c,'Đã mở khóa '+owned.size+'/6 · Đang dùng: '+names[equipped-1]+' '+star+'★',420,182,19,'#b4f6dd','center',775);
 for(let i=0;i<6;i++){
  const id=i+1,x=28+(i%3)*267,y=226+Math.floor(i/3)*389,w=250,h=365;
  const available=owned.has(id),active=equipped===id;
  infoPanel(c,x,y,w,h,active);
  const img=infoLinhSungImage(id);
  if(img?.complete&&img.naturalWidth){c.save();if(!available)c.globalAlpha=.54;c.drawImage(img,x+12,y+18,226,226);c.restore();}
  else infoIcon(c,'wing',x+125,y+128);
  infoText(c,names[i],x+125,y+265,19,available?'#fff0bd':'#b4b3c5','center',229);
  const status=active?'ĐANG TRANG BỊ':available?'ĐÃ SỞ HỮU':'CHƯA MỞ KHÓA';
  infoText(c,status,x+125,y+299,17,active?'#83ffbd':available?'#bff9de':'#ffbd9c','center',230);
  const cost=api?.unlockPrices?.[id]||0;
  infoText(c,active?star+'★ · HP +'+Math.round((api?.bonuses(current).hpPct||0)*100)+'%':available?'Gõ #sung'+id+' để trang bị':'Mở: '+cost.toLocaleString('vi-VN')+' Linh Thạch',x+125,y+331,15,'#ebdef6','center',235);
 }
 infoText(c,'Gõ #mosung2–#mosung6 để mở khóa · #sung1–#sung6 để trang bị',420,1050,18,'#f0d99d','center',785);
 infoText(c,'Linh sủng chưa sở hữu chỉ được xem trước, không cộng chỉ số',420,1089,16,'#d2cce4','center',780);
 infoText(c,'Tự đóng sau '+Math.max(0,Math.ceil((state.until-Date.now())/1000))+' giây',420,1141,17,'#b5cde3');
}

function infoPanel(c,x,y,w,h,red=false){c.save();c.fillStyle=red?'#18292d':'#080d13';c.strokeStyle=red?'#eec479':'#607b75';c.lineWidth=red?2:1.4;c.beginPath();c.roundRect(x,y,w,h,15);c.fill();c.stroke();if(red){c.strokeStyle='rgba(255,226,163,.23)';c.lineWidth=1;c.beginPath();c.roundRect(x+4,y+4,w-8,h-8,11);c.stroke();}c.restore();}
function infoText(c,text,x,y,size=23,color='#fff7de',align='center',width=740){c.font=`700 ${size}px "TienMon VN",sans-serif`;c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=1;c.fillText(String(text),x,y,width);c.shadowBlur=0;}
function infoGem(c,x,y,s=13){c.save();c.translate(x,y);c.fillStyle='#a839d5';c.strokeStyle='#ffe2a0';c.lineWidth=2;c.beginPath();c.moveTo(0,-s);c.lineTo(s*.7,0);c.lineTo(0,s);c.lineTo(-s*.7,0);c.closePath();c.fill();c.stroke();c.strokeStyle='#f6b8ff';c.beginPath();c.moveTo(0,-s*.6);c.lineTo(0,s*.55);c.stroke();c.restore();}
function infoFlourish(c,x,y,flip=1){c.save();c.translate(x,y);c.scale(flip,1);c.strokeStyle='#e6b45c';c.lineWidth=4;c.beginPath();c.moveTo(0,0);c.bezierCurveTo(35,-42,72,20,105,-15);c.bezierCurveTo(120,-33,87,-52,69,-32);c.bezierCurveTo(95,-47,121,-10,94,5);c.stroke();c.lineWidth=1.5;c.strokeStyle='#fff0b7';c.beginPath();c.moveTo(0,5);c.bezierCurveTo(50,-22,78,35,118,-8);c.stroke();c.restore();}
function infoIcon(c,type,x,y){c.save();c.translate(x,y);c.strokeStyle='#e0bafa';c.fillStyle='#a377c344';c.lineWidth=4;c.lineJoin='round';c.beginPath();
 if(type==='wing'){for(const side of [-1,1]){c.moveTo(0,22);c.bezierCurveTo(side*12,-5,side*40,-42,side*50,-36);c.bezierCurveTo(side*44,-4,side*38,10,side*12,25);}c.fill();c.stroke();}
 else if(type==='weapon'){c.moveTo(-25,30);c.lineTo(25,-30);c.lineTo(32,-48);c.lineTo(13,-37);c.lineTo(-32,22);c.closePath();c.fill();c.stroke();c.beginPath();c.moveTo(-34,13);c.lineTo(-12,32);c.moveTo(-30,27);c.lineTo(-43,44);c.stroke();}
 else if(type==='shield'){c.moveTo(0,-40);c.lineTo(34,-24);c.lineTo(27,15);c.lineTo(0,40);c.lineTo(-27,15);c.lineTo(-34,-24);c.closePath();c.fill();c.stroke();}
 else if(type==='head'){c.moveTo(-31,30);c.lineTo(-35,-13);c.lineTo(-17,-35);c.lineTo(0,-14);c.lineTo(17,-35);c.lineTo(35,-13);c.lineTo(31,30);c.lineTo(14,13);c.lineTo(-14,13);c.closePath();c.fill();c.stroke();}
 else if(type==='robe'){c.moveTo(-16,-35);c.lineTo(-39,-20);c.lineTo(-31,2);c.lineTo(-20,-4);c.lineTo(-24,38);c.lineTo(24,38);c.lineTo(20,-4);c.lineTo(31,2);c.lineTo(39,-20);c.lineTo(16,-35);c.quadraticCurveTo(0,-15,-16,-35);c.fill();c.stroke();}
 else if(type==='pants'){c.moveTo(-24,-35);c.lineTo(24,-35);c.lineTo(32,38);c.lineTo(7,38);c.lineTo(0,-2);c.lineTo(-7,38);c.lineTo(-32,38);c.closePath();c.fill();c.stroke();}
 else if(type==='boot'){c.moveTo(-15,-38);c.lineTo(18,-38);c.lineTo(10,9);c.lineTo(32,18);c.lineTo(30,35);c.lineTo(-28,35);c.lineTo(-25,18);c.lineTo(-13,8);c.closePath();c.fill();c.stroke();}
 else{c.moveTo(-28,32);c.lineTo(-34,0);c.lineTo(-24,-15);c.lineTo(-19,-35);c.lineTo(-8,-29);c.lineTo(-4,-40);c.lineTo(7,-35);c.lineTo(11,-23);c.lineTo(22,-20);c.lineTo(30,-3);c.lineTo(10,32);c.closePath();c.fill();c.stroke();}c.restore();}
const infoEquipmentImages=new Map();
function infoEquipmentItem(player,slot){const gear=globalThis.SECT_EQUIPMENT;if(!gear)return null;const id=gear.normalize(player.equipment)[slot];return id?gear.byId[id]:null;}
function infoEquipmentImage(item){if(!item)return null;let image=infoEquipmentImages.get(item.id);if(!image){image=new Image();image.src=new URL('equipment/'+item.file,infoEquipmentAssetBase).href;infoEquipmentImages.set(item.id,image);}return image;}
const infoEquipmentAssetBase=document.currentScript.src;
function infoSlot(c,x,y,label,type,value,item=null){infoPanel(c,x,y,142,142);const image=infoEquipmentImage(item);if(item&&image?.complete&&image.naturalWidth){c.drawImage(image,x,y,142,142);c.fillStyle='#070809ed';c.fillRect(x+7,y+107,128,27);}else infoIcon(c,type,x+71,y+59);infoGem(c,x+71,y-1,11);infoText(c,label,x+71,y+122,20,item?item.color:'#ffe19a','center',132);infoText(c,item?item.name+' · '+infoItemStats(item):value,x+71,y+158,13,item?item.color:'#e5e3eb','center',154);drawEquipmentOrbit(c,item,x+71,y+71);}

// Thần Binh trang bị thật: ảnh trong ô chuyên dụng lấy từ cấp sao server lưu, không đụng ô Vũ Khí thường.
const infoDivineSprites=new Map();
function infoDivineLevel(v){
 const level=Number(v?.forgeLevel)||0;
 if(level>=1)return Math.min(9,Math.floor(level));
 const name=String(v?.divineWeapon||'');
 const match=/([1-9])\s*(?:★|\*|sao)/i.exec(name);
 return match?Number(match[1]):name.trim()?1:0;
}
function infoDivineSprite(level){
 if(!level)return null;
 let img=infoDivineSprites.get(level);
 if(!img){img=new Image();img.src=new URL('than-binh/than_binh_'+level+'_sao.png',infoEquipmentAssetBase).href;infoDivineSprites.set(level,img);}
 return img;
}
function infoDivineSlot(c,x,y,v){
 const lvl=infoDivineLevel(v);
 infoPanel(c,x,y,142,142);
 infoGem(c,x+71,y-1,11);
 if(lvl){
  const img=infoDivineSprite(lvl);
  if(img?.complete&&img.naturalWidth){
   // PNG trong suốt; giữ nguyên bố cục ô trang bị.
   c.save();const divineStyle=DIVINE_ORBIT_STYLES[lvl-1];c.shadowColor=divineStyle.color;c.shadowBlur=divineStyle.glow*(.85+Math.sin(performance.now()/450)*.15);
   const scale=Math.min(126/img.naturalWidth,104/img.naturalHeight);
   const w=img.naturalWidth*scale,h=img.naturalHeight*scale;
   c.drawImage(img,x+71-w/2,y+58-h/2,w,h);c.restore();
  }else infoIcon(c,'weapon',x+71,y+58);
 }else infoIcon(c,'weapon',x+71,y+58);
 infoText(c,'Thần Binh',x+71,y+122,20,'#ffe19a','center',132);
 infoText(c,lvl?'Bạo kích +'+(lvl*2)+'%':'Chưa sở hữu',x+71,y+158,15,lvl?'#ffdf91':'#e5e3eb','center',160);
}
// Character sheet: image and all stats are derived from the live player's actual tier.
const infoPhapBaoSprites=new Map();
function infoPhapBaoData(player){
 const api=globalThis.SECT_PHAP_BAO;
 const tier=api?.tierOf(player)||0;
 return {tier,bonus:api?.bonuses(player)||{},name:api?.names[tier-1]||'Chưa sở hữu',cost:tier&&tier<12?api.nextCost(player):0};
}
function infoPhapBaoSprite(tier){
 if(!tier)return null;
 let image=infoPhapBaoSprites.get(tier);
 if(!image){image=new Image();image.src=new URL('phap-bao/phap_bao_'+String(tier).padStart(2,'0')+'.png',infoEquipmentAssetBase).href;infoPhapBaoSprites.set(tier,image);}
 return image;
}
function infoPhapBaoImage(c,tier,x,y,size){
 const image=infoPhapBaoSprite(tier);
 if(image?.complete&&image.naturalWidth){
  const scale=Math.min(size/image.naturalWidth,size/image.naturalHeight),w=image.naturalWidth*scale,h=image.naturalHeight*scale;
  c.drawImage(image,x+(size-w)/2,y+(size-h)/2,w,h);
 }else infoIcon(c,'weapon',x+size/2,y+size/2);
}
function infoPhapBaoSummary(c,player){
 const pb=infoPhapBaoData(player),fmt=n=>Number(n).toLocaleString('vi-VN');
 infoPanel(c,249,267,343,133,true);
 infoPhapBaoImage(c,pb.tier,257,279,102);
 infoText(c,'PHÁP BẢO · '+pb.tier+'/12',468,284,18,'#ffe4a0','center',229);
 infoText(c,pb.name,473,318,18,'#ffffff','center',218);
 infoText(c,'Công +'+Math.round((pb.bonus.attackPct||0)*100)+'% · '+(pb.tier>=3?'Bạo +2%':'Chưa mở Bạo'),470,348,16,'#a9f4ff','center',220);
 infoText(c,pb.tier===12?'Đã đạt tối đa':pb.tier?'Nâng tiếp: '+fmt(pb.cost)+' Linh Thạch':'Gõ #phapbao để xem',468,376,15,'#ffe2a0','center',229);
}
function infoPhapBaoDetail(c,player){
 const pb=infoPhapBaoData(player),b=pb.bonus,fmt=n=>Number(n).toLocaleString('vi-VN'),pct=n=>Math.round((n||0)*100)+'%';
 infoPanel(c,40,235,760,620);
 infoPanel(c,66,251,708,159,true);
 infoPhapBaoImage(c,pb.tier,79,261,133);
 infoText(c,pb.name,492,283,29,'#fff0b5','center',527);
 infoText(c,'PHÁP BẢO BẬC '+pb.tier+' / 12',492,323,22,'#e9d5ff','center',517);
 infoText(c,pb.tier===12?'ĐÃ TIẾN HÓA TỐI ĐA':pb.tier?'Cần '+fmt(pb.cost)+' Linh Thạch để lên bậc '+(pb.tier+1):'Chưa sở hữu pháp bảo',492,356,19,'#ffe0a0','center',530);
 const dust=Number(player.spiritDust);
 infoText(c,Number.isFinite(dust)?'Linh Thạch hiện có: '+fmt(dust):'Dùng #nangphapbao để tiến hóa',492,386,17,'#a8f3d4','center',530);
 const rows=[['Công',pct(b.attackPct)],['Máu',pct(b.hpPct)],['Bạo kích',pct(b.critChance)],['Phòng thủ',pct(b.defensePct)],['Tốc đánh',pct(b.attackSpeed)],['Hút máu',pct(b.lifesteal)],['Sát thương Boss',pct(b.bossDamage)],['Xuyên giáp',pct(b.armorPierce)],['Né tránh',pct(b.dodge)],['Sát thương bạo',pct(b.critDamage)],['Giảm sát thương',pct(b.damageReduction)],['Sát thương kỹ năng',pct(b.skillDamage)]];
 rows.forEach(([label,value],i)=>{const col=i%2,row=Math.floor(i/2),x=58+col*367,y=424+row*63;
  infoReferenceTile(c,x,y,354,54);infoReferenceText(c,label,x+12,y+27,17,'#ffffff',238);infoReferenceTextRight(c,value,x+340,y+27,21,'#ffe2a0',95);
 });
 infoText(c,'Trận Pháp '+(globalThis.SECT_DI_HOA?.tierOf(player)||1)+'/9★ · ST bạo +'+Math.round((globalThis.SECT_DI_HOA?.bonuses(player).critDamage||0)*100)+'% · Tốc đánh +'+Math.round((globalThis.SECT_DI_HOA?.bonuses(player).attackSpeed||0)*100)+'%',420,834,17,'#ffda9d','center',735);
}
// Hàng ngang Trận Pháp dưới dãy trang bị, sử dụng cấp sao đã lưu trên máy chủ.
const infoTranPhapImages=new Map();
function infoTranPhapImage(star){
 let img=infoTranPhapImages.get(star);
 if(!img){img=new Image();img.src=new URL('di-hoa/di_hoa_'+String(star).padStart(2,'0')+'.png',infoEquipmentAssetBase).href;infoTranPhapImages.set(star,img);}
 return img;
}
// Hai ô nằm ngang ngay dưới 3 ô Linh Dực, Chân, Thần Binh.
function infoTranPhapRow(c,player){
 const api=globalThis.SECT_DI_HOA;
 const b=api?.bonuses(player)||{star:1,critDamage:.03,attackSpeed:.01};
 const star=b.star||1,y=851;
 infoPanel(c,35,y,380,79,true);
 const img=infoTranPhapImage(star);
 if(img?.complete&&img.naturalWidth){
  c.save();c.translate(85,y+40);c.scale(1,.43);
  c.rotate((performance.now()%26000)/26000*Math.PI*2);
  c.drawImage(img,-50,-50,100,100);c.restore();
 }else{c.save();c.strokeStyle='#ffc268';c.lineWidth=3;c.beginPath();c.ellipse(85,y+40,42,15,0,0,Math.PI*2);c.stroke();c.restore();}
 infoText(c,'TRẬN PHÁP '+star+'★ / 9★',142,y+19,17,'#ffe7a0','left',250);
 infoText(c,'ST bạo +'+Math.round(b.critDamage*100)+'% · Tốc đánh +'+Math.round(b.attackSpeed*100)+'%',142,y+44,15,'#b8f4ff','left',258);
 infoText(c,star===9?'Đã tối đa':'Nâng: '+(api?.nextCost(player)||0).toLocaleString('vi-VN')+' Linh Thạch',142,y+66,13,'#efdcad','left',254);
}
const infoLinhSungImages=new Map();
function infoLinhSungImage(id){
 let img=infoLinhSungImages.get(id);
 if(!img){img=new Image();img.src=new URL('linh-sung/linh_sung_'+String(id).padStart(2,'0')+'.png',infoEquipmentAssetBase).href;infoLinhSungImages.set(id,img);}
 return img;
}
function infoLinhSungBadge(c,player){
 const api=globalThis.SECT_LINH_SUNG;const pet=api?.bonuses(player);if(!pet)return;
 const x=425,y=851;
 infoPanel(c,x,y,380,79,true);
 const im=infoLinhSungImage(pet.id);
 if(im?.complete&&im.naturalWidth)c.drawImage(im,x+6,y+3,75,75);
 else infoIcon(c,'wing',x+45,y+38);
 infoText(c,'LINH SỦNG '+pet.star+'★',x+89,y+19,17,'#aaffcf','left',270);
 infoText(c,pet.name,x+89,y+43,15,'#fff0b5','left',275);
 infoText(c,'HP +'+Math.round(pet.hpPct*100)+'% · Hồi '+Math.round(pet.healPct*1000)/10+'%',x+89,y+65,14,'#c5ffe4','left',275);
}
// V13.23.1: dedicated aura row under formation and pet, including level zero.
function infoAuraRow(c,player){
 const api=globalThis.SECT_HAOQUANG;if(!api)return;
 const b=api.bonuses(player),l=b.level,y=937,fmt=n=>Number(n).toLocaleString('vi-VN');
 infoPanel(c,35,y,770,66,true);
 if(l){globalThis.SECT_HAOQUANG_ART?.icon(c,l,73,y+32,62);}
 else infoIcon(c,'wing',73,y+32);
 infoText(c,'HÀO QUANG '+l+'/10 · '+(l?b.name:'Chưa sở hữu'),112,y+13,17,'#ffe7a0','left',677);
 infoText(c,'Công +'+fmt(b.attack)+' · HP +'+fmt(b.hp)+' · Bạo +'+fmt(b.critChance*100)+'% · Né +'+fmt(b.dodge*100)+'%',112,y+34,16,'#b8f4ff','left',677);
 infoText(c,l===10?'Đã tối đa':'Nâng: '+fmt(api.dust[l+1])+' Linh Thạch · #nanghaoquang',112,y+54,15,'#efdcad','left',677);
}
function drawPlayerInfo(A,people){
 if(!playerInfoState)return;if(playerInfoState.mode==='petCollection'){if(Date.now()>=playerInfoState.until){closePlayerInfo();return;}drawLinhSungCollection([...people]);return;}if(playerInfoState.mode==='inventory'){if(Date.now()>=playerInfoState.until){closePlayerInfo();return;}drawPlayerInventory([...people]);return;}if(!advancePlayerInfoTimeline(playerInfoState,Date.now())){closePlayerInfo();return;}const list=[...people],state=playerInfoState,v=list.find(p=>p.id===state.player.id)||state.player,c=playerInfoCanvas.getContext('2d'),tv=Math.max(0,Number(v.tuvi)||0),level=SECT_WINGS.level(tv),f=sectCombat.active?sectCombat.fighters?.get(v.id):null,fmt=n=>Number(n).toLocaleString('vi-VN'),combat=SECT_EQUIPMENT.combat(v),hp=combat.maxHp,damage=combat.damage,skin=({kiemtu:'Kiếm Tu',tientu:'Tiên Tu',matu:'Ma Tu',yeutu:'Yêu Tu'})[v.skin]||'Kiếm Tu',weapon=({kiemtu:'Kiếm',tientu:'Đàn cầm',matu:'Quạt',yeutu:'Trượng'})[v.skin]||'Kiếm',kind=({kiemtu:0,tientu:1,matu:2,yeutu:3})[v.skin]||0;
 c.clearRect(0,0,840,1180);infoPanel(c,4,4,832,1172);c.strokeStyle='#c8a56677';c.lineWidth=1;c.strokeRect(14,14,812,1152);c.save();c.fillStyle='rgba(255,255,255,.012)';c.fillRect(14,14,812,840);c.restore();
 infoPanel(c,115,25,610,66,true);infoFlourish(c,20,51);infoFlourish(c,820,51,-1);infoGem(c,420,24,18);infoText(c,'THÔNG TIN NHÂN VẬT',420,60,30,'#fff1bf','center',590);
 infoPanel(c,761,27,51,54,true);infoText(c,'×',786,53,40,'#ffe6a4');
 for(let i=0;i<6;i++){infoPanel(c,30+i*130,109,123,47,state.tab===i);infoText(c,INFO_TABS[i],91+i*130,134,19,state.tab===i?'#fff1b8':'#ece5ff','center',115);}
 infoText(c,v.name||'Đạo hữu',420,188,31,'#fff3c8','center',610);infoText(c,sectRealmLabel(tv)+'  ✦  '+fmt(tv)+' tu vi',420,216,20,'#ebe6ff','center',710);const activeSet=equipmentSetVisual(v);if(activeSet&&state.tab===0)infoText(c,'BỘ '+activeSet.quality.toUpperCase()+' · 7/7 ĐÃ KÍCH HOẠT',420,228,13,activeSet.color,'center',470);
 if(state.tab===5){drawLinhTrangInfo(c,v,state);return;}
 if(state.tab===0){
 const aura=c.createRadialGradient(420,490,10,420,490,250);aura.addColorStop(0,'#b36bea44');aura.addColorStop(1,'#7d4ab000');c.fillStyle=aura;c.fillRect(170,230,500,500);
 c.save();c.translate(420,660);c.scale(1,.3);for(let j=0;j<3;j++){c.strokeStyle=j?'#c18ce5':'#ffe0a0';c.lineWidth=2;c.beginPath();c.arc(0,0,120+j*24,0,Math.PI*2);c.stroke();}c.restore();
 const preview={...v,_combatActive:false};drawEquipmentSetAura(c,preview,420,650,1.5,'back');drawSectWings(c,preview,420,650,1.5,1,1);drawWithEquipmentSetGlow(c,preview,1.5,()=>drawSectArt(c,{...(A[v.skin]||A.kiemtu),_frame:1},420,650,1.5));drawEquipmentSetAura(c,preview,420,650,1.5,'front');globalThis.SECT_LINH_SUNG_ART?.draw(c,preview,420,650,1.5,performance.now());
 infoSlot(c,35,240,'Vũ Khí','weapon',weapon+' · Theo hệ',infoEquipmentItem(v,'weapon'));infoSlot(c,35,420,'Mũ','head','Chưa trang bị',infoEquipmentItem(v,'head'));infoSlot(c,35,600,'Găng','glove','Chưa trang bị',infoEquipmentItem(v,'glove'));infoSlot(c,663,240,'Khiên','shield','Chưa trang bị',infoEquipmentItem(v,'shield'));infoSlot(c,663,420,'Áo','robe','Chưa trang bị',infoEquipmentItem(v,'robe'));infoSlot(c,663,600,'Quần','pants','Chưa trang bị',infoEquipmentItem(v,'pants'));infoSlot(c,180,685,'Linh Dực','wing',level?level+' sao · +'+fmt(SECT_WINGS.bonus(tv))+' ST':'Chưa sở hữu');
 const wingMeta=SECT_WINGS.meta(level);
 if(level){const wingImage=typeof sectWingImages!=='undefined'?sectWingImages[level-1]:null;if(wingImage?.complete&&wingImage.naturalWidth){c.fillStyle='#101216';c.fillRect(191,697,120,87);c.drawImage(wingImage,level>=15?184:190,level>=15?701:708,level>=15?134:122,level>=15?82:70);}}if(wingMeta){infoText(c,wingMeta.name,250,795,11,wingMeta.color,'center',140);infoText(c,wingMeta.quality,250,810,11,wingMeta.color,'center',140);}infoSlot(c,349,685,'Chân','boot','Chưa trang bị',infoEquipmentItem(v,'boot'));infoDivineSlot(c,518,685,v);infoPhapBaoSummary(c,v);infoTranPhapRow(c,v);infoLinhSungBadge(c,v);infoAuraRow(c,v);const tl=globalThis.SECT_TINHLINH?.bonuses(v);if(tl){infoPanel(c,35,1008,770,57,true);globalThis.SECT_TINHLINH_ART?.icon(c,73,1036,52);infoText(c,'TINH LINH '+tl.level+'/10 · Công +'+fmt(tl.attack)+' · Bạo +'+fmt(tl.critChance*100)+'% · Tốc +'+tl.level+'%',112,1023,16,'#b8f4ff','left',675);infoText(c,tl.level===10?'Đã tối đa':(tl.level?'#nangtinhlinh':'#tinhlinh')+' · '+fmt(globalThis.SECT_TINHLINH.costs[tl.level+1])+' LT',112,1049,16,'#ffdc92','left',675);}
 }else if(state.tab===4){
 infoPhapBaoDetail(c,v);
 }else{
 infoPanel(c,40,235,760,620);const spec=CLASS_SKILL_SPECS[kind],bossTitle=v.bossTitleRank>=1&&v.bossTitleRank<=5?BOSS_TITLE_NAMES[v.bossTitleRank-1]:'Chưa có danh hiệu boss',abyssTitle=v.abyssTitleTop1?'Thâm Uyên Chi Chủ (+100 ST)':'Chưa có danh hiệu Thâm Uyên';
 const rows=state.tab===1?[['Sát thương cơ bản','40'],['Sát thương từ tu vi',fmt(Math.round(40+Math.sqrt(tv))-40)],['Sát thương linh dực','+'+fmt(SECT_WINGS.bonus(tv))],['Thưởng tầng (Công / HP)','+'+fmt(combat.tierBonus.attack)+' / +'+fmt(combat.tierBonus.hp)],['Công từ trang bị','+'+fmt(combat.gear.attack)],['Danh hiệu Thâm Uyên','+'+fmt(combat.abyssTitleBonus||0)],['Tổng sát thương / đòn',fmt(damage)],['HP',f?fmt(f.hp)+' / '+fmt(f.maxHp):fmt(hp)],['HP từ trang bị','+'+fmt(combat.gear.hp)],['Thủ trang bị',fmt(combat.defense)],['Bạo kích',Math.round((Number(combat.critChance)||0)*100)+'%'],['ST bạo kích (tổng)',fmt(Math.round(combat.critMultiplier*1000)/10)+'%'],['Né tránh (trang bị)',fmt(Math.round((combat.phapBao?.dodge||0)*1000)/10)+'%'],['Giảm ST trực tiếp',fmt(Math.round((combat.phapBao?.damageReduction||0)*1000)/10)+'%'],['Giảm ST từ Thủ',fmt(Math.round(SECT_EQUIPMENT.defenseReduction(combat.defense)*1000)/10)+'%'],['Tốc đánh (tổng)','+'+fmt(Math.round((SECT_EQUIPMENT.speedMultiplier(combat.phapBao?.attackSpeed,globalThis.SECT_TINHLINH?.bonuses(v).attackSpeed,combat.diHoa?.attackSpeed)-1)*1000)/10)+'%'],['Hồi máu Linh Sủng','+'+Math.round((combat.linhSung?.healPct||0)*1000)/10+'%']]:state.tab===2?[['Hệ phái',skin],['Đòn đánh',spec.attack],['Hiệu ứng trúng đòn',spec.hit],['Tuyệt kỹ',spec.ultimate],['Sát thương / đòn',fmt(damage)],['Bạo kích',Math.round((Number(combat.critChance)||0)*100)+'%']]:[['Top quà phiên',v.giftSessionTitle?.title||'Chưa có'],['Danh hiệu thành tích phiên',v.sessionTitle?.title||'Chưa có'],['Công / HP danh hiệu phiên','+'+fmt(v.sessionTitle?.attack||0)+' / +'+fmt(v.sessionTitle?.hp||0)],['Danh hiệu Boss',bossTitle],['Danh hiệu Thâm Uyên',abyssTitle],['Thứ hạng Boss',v.bossTitleRank?'Top '+v.bossTitleRank:'Chưa xếp hạng'],['Chức vị hiện tại',(()=>{const rank=sectTop(list).findIndex(p=>p.id===v.id);return rank>=0?SECT_ROLES[rank]:'Đệ tử';})()]];
 // High-contrast model 1: one broad row per stat, readable in a 4-second LIVE view.
  const rowX=50,rowW=740,rowH=state.tab===1?32:51,rowGap=state.tab===1?2:6,rowTop=264;
  rows.forEach(([label,value],i)=>{
   const y=rowTop+i*(rowH+rowGap);
   infoReferenceTile(c,rowX,y,rowW,rowH);
   infoReferenceText(c,label+':',rowX+18,y+rowH/2,state.tab===1?19:23,'#ffffff',465);
   infoReferenceTextRight(c,value,rowX+rowW-18,y+rowH/2,state.tab===1?21:28,'#ffe2a0',220);
  });
  if(state.tab===3){
  infoText(c,'DANH HIỆU ĐANG SỞ HỮU',420,754,18,'#f0d9ff');
  if(v.abyssTitleTop1 && typeof drawAbyssTop1Badge==='function')drawAbyssTop1Badge(c,true,420,811,240);
  else infoText(c,'Hạ Boss và tranh Top 1 Thâm Uyên để nhận danh hiệu',420,805,16,'#e7dcf5','center',700);
 }
 if(state.tab===2)infoText(c,'Sát thương và hiệu ứng kỹ năng phụ thuộc hệ phái, tu vi và trang bị',420,749,16,'#e7dcf5','center',680);
 }
 if(state.tab===1&&v.daoLu)infoText(c,'Tiên Duyên '+v.daoLu.level+'/10 · '+(v.daoLu.active?'+'+fmt(v.daoLu.attack)+' Công / +'+fmt(v.daoLu.hp)+' HP':'Chờ cộng hưởng')+' · +'+v.daoLu.tuviPct+'% Tu vi · +'+v.daoLu.stonePct+'% LT',420,890,16,'#ffc2df','center',760);
 if(state.tab!==0&&globalThis.SECT_HAOQUANG)infoText(c,globalThis.SECT_HAOQUANG.describe(v),420,915,16,'#9fe8ff','center',760);
 // Equipment tab: keep equipment rows and damage footer, omit duplicate summary panels.
 c.save();
 if(state.tab===0){
  infoPanel(c,130,1080,580,46,true);infoGem(c,117,1103,16);infoGem(c,723,1103,16);infoText(c,'Sát thương mỗi đòn: '+fmt(damage),420,1104,25,'#fff0b5','center',550);
  infoText(c,INFO_TABS[state.tab]+' · Chạm vào mục để xem · Tự đóng sau '+Math.max(0,Math.ceil((state.until-Date.now())/1000))+'s',420,1145,13,'#ece4ff','center',760);c.restore();return;
 }
 // Bố cục giống ảnh minh họa: nền đen, tiêu đề vàng, ô xám than, nhãn vàng và giá trị trắng đậm.
 infoReferenceGroup(c,30,941,378,148,'✦ THÔNG TIN CƠ BẢN ✦');
 infoReferenceGroup(c,424,941,386,148,'THUỘC TÍNH');
 const basic=[['Tên',v.name],['Phái',skin],['Cảnh giới',sectRealmLabel(tv)],['Tu vi',fmt(tv)],['Linh sủng',(globalThis.SECT_LINH_SUNG?.bonuses(v).name||'Thanh Linh Hồ')+' '+(globalThis.SECT_LINH_SUNG?.starOf(v)||1)+'★']],stats=[['HP',f?fmt(f.hp)+'/'+fmt(f.maxHp):fmt(hp)],['Công / đòn',fmt(damage)],['Linh dực',level?level+' sao':'Chưa có'],['Thủ',fmt(combat.defense)],['Linh sủng HP', '+'+Math.round((combat.linhSung?.hpPct||0)*100)+'%']];
 for(const [x,w,items,step,rowH,labelW] of [[43,352,basic,21,19,104],[437,360,stats,21,19,112]])items.forEach(([label,value],i)=>{
   const y=979+i*step;
   infoReferenceTile(c,x,y,w,rowH);
   infoReferenceText(c,label+':',x+11,y+rowH/2,15,'#ffffff',labelW-16);
   infoReferenceText(c,value,x+labelW,y+rowH/2,16,'#ffe2a0',w-labelW-12);
  });
  infoPanel(c,130,1103,580,46,true);infoGem(c,117,1126,16);infoGem(c,723,1126,16);infoText(c,'Sát thương mỗi đòn: '+fmt(damage),420,1127,25,'#fff0b5','center',550);infoText(c,INFO_TABS[state.tab]+' · Chạm vào mục để xem · Tự đóng sau '+Math.max(0,Math.ceil((state.until-Date.now())/1000))+'s',420,1163,13,'#ece4ff','center',760);c.restore();
}

function advancePlayerInfoTimeline(state,now){if(now>=state.until)return false;if(!state.manualTab){const age=now-state.startedAt;state.tab=age<4000?0:state.linhTrangTimeline&&age>=8000?5:1;}return true;}

function infoStatColor(label,tv){
 if(/Bạo kích/i.test(label))return '#ff94ad';
 if(/HP/i.test(label))return '#89e5ad';
 if(/Thủ/i.test(label))return '#a1c6ff';
 if(/cánh|linh dực/i.test(label))return '#d1a8ff';
 if(label==='Cảnh giới')return sectRealmColor(tv);
 if(label==='Tu vi'||label==='Sát thương từ tu vi')return '#8edbff';
 if(label==='Tên'||label==='Tổng sát thương / đòn')return '#ffe29b';
 if(/Công|Sát thương|Đòn đánh/i.test(label))return '#ffb693';
 if(label==='Phái'||label==='Hệ phái')return '#8ce3d3';
 if(/Danh hiệu|Thứ hạng|Chức vị|Tuyệt kỹ/i.test(label))return '#f4b8df';
 return '#eef2ff';
}
// Style matched to the supplied dark reference card. Keep all strings as live character data.
function infoReferenceTile(c,x,y,w,h){
 c.save();c.fillStyle='#20242b';c.strokeStyle='#454a52';c.lineWidth=1;c.beginPath();c.roundRect(x,y,w,h,6);c.fill();c.stroke();c.restore();
}
function infoReferenceText(c,text,x,y,size,color,maxWidth){
 c.save();c.textAlign='left';c.textBaseline='middle';c.font=`800 ${size}px "TienMon VN",Arial,sans-serif`;
 c.fillStyle=color;c.shadowColor='rgba(0,0,0,.8)';c.shadowBlur=2;
 c.fillText(String(text??''),x,y,maxWidth);c.restore();
}
function infoReferenceTextRight(c,text,x,y,size,color,maxWidth){
 c.save();c.textAlign='right';c.textBaseline='middle';c.font=`900 ${size}px "TienMon VN",Arial,sans-serif`;
 c.fillStyle=color;c.shadowColor='rgba(0,0,0,.75)';c.shadowBlur=2;
 c.fillText(String(text??''),x,y,maxWidth);c.restore();
}
function infoReferenceGroup(c,x,y,w,h,title){
 c.save();c.fillStyle='#06080b';c.strokeStyle='#d9b66f';c.lineWidth=1.1;
 c.beginPath();c.roundRect(x,y,w,h,10);c.fill();c.stroke();
 c.font='900 20px "TienMon VN",Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffe2a0';
 c.fillText(title,x+w/2,y+27,w-22);c.restore();
}
function infoStatPanel(c,x,y,w,h,color){
 c.save();c.fillStyle='#101216';c.strokeStyle=color+'9a';c.lineWidth=1.4;c.beginPath();c.roundRect(x,y,w,h,7);c.fill();c.stroke();c.fillStyle='#1b1e24';c.beginPath();c.roundRect(x+5,y+5,w-10,h-10,5);c.fill();c.fillStyle=color;c.beginPath();c.roundRect(x+1,y+7,4,h-14,2);c.fill();c.restore();
}

function infoItemStats(item){const s=item.stats;if(!s)return '';return s.attack?'Công +'+s.attack:s.hp?'HP +'+s.hp.toLocaleString('vi-VN'):'Thủ +'+s.defense;}

function showPlayerInventory(event){
 showPlayerInfo(event);if(!playerInfoState)return;playerInfoState.mode='inventory';playerInfoState.until=Date.now()+10000;clearTimeout(playerInfoCloseTimer);playerInfoCloseTimer=setTimeout(closePlayerInfo,10000);playerInfoCanvas.setAttribute('aria-label','Hòm đồ của '+event.player.name+'. Tự đóng sau 10 giây. Escape để đóng.');
}
function drawPlayerInventory(people){
 const state=playerInfoState,v=people.find(p=>p.id===state.player.id)||state.player,c=playerInfoCanvas.getContext('2d'),rank={'Đỏ':4,'Vàng':3,'Tím':2,'Lam':1,'Trắng':0},inventory=v.equipmentInventory||{},equipment=SECT_EQUIPMENT.normalize(v.equipment);
 const owned=SECT_EQUIPMENT.items.filter(item=>Number(inventory[item.id])>0).sort((a,b)=>rank[b.quality]-rank[a.quality]||a.slot.localeCompare(b.slot)),quantity=owned.reduce((sum,item)=>sum+Math.floor(Number(inventory[item.id])),0);
 c.clearRect(0,0,840,1180);infoPanel(c,4,4,832,1172);infoPanel(c,105,24,630,65,true);infoFlourish(c,15,50);infoFlourish(c,825,50,-1);infoGem(c,420,24,17);infoText(c,'HÒM ĐỒ NHÂN VẬT',420,61,31,'#ffe7a6');infoPanel(c,761,27,51,54,true);infoText(c,'×',786,53,40,'#ffe6a4');infoText(c,v.name||'Đạo hữu',420,126,27,'#ffe3a6');infoText(c,owned.length+' loại · '+quantity.toLocaleString('vi-VN')+' món',420,164,19,'#eef4ff');
 if(!owned.length){infoText(c,'Hòm đồ hiện đang trống',420,475,29,'#f4ebff');infoText(c,'Tặng quà từ 30 xu để nhận trang bị',420,530,21,'#fff0be');}
 for(let i=0;i<owned.length;i++){const item=owned[i],x=30+(i%5)*157,y=195+Math.floor(i/5)*130,w=151,h=123;infoStatPanel(c,x,y,w,h,item.color);const image=infoEquipmentImage(item);if(image?.complete&&image.naturalWidth)c.drawImage(image,x+39,y+6,73,73);infoText(c,item.name,x+w/2,y+91,14,item.color,'center',w-10);infoText(c,'×'+Number(inventory[item.id]).toLocaleString('vi-VN'),x+w/2,y+112,14,'#fff2d1','center',w-10);if(equipment[item.slot]===item.id){c.fillStyle='#204a3dee';c.fillRect(x+4,y+4,65,17);infoText(c,'Đang dùng',x+36,y+13,10,'#a7f3c3','center',61);}}
 infoText(c,'Món mạnh hơn tự trang bị · Đồ trùng vẫn được lưu kho',420,1125,17,'#edeaf4');infoText(c,'Tự đóng sau '+Math.max(0,Math.ceil((state.until-Date.now())/1000))+'s · × để đóng',420,1162,15,'#eee6ff');
}

function drawEquipmentOrbit(c,item,x,y){
 if(!item||!['Lam','Tím','Vàng','Đỏ'].includes(item.quality))return;
 const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches,time=typeof performance!=='undefined'?performance.now():Date.now(),angle=reduced?0:time/950;
 c.save();c.translate(x,y);c.strokeStyle=item.color;c.lineWidth=1;c.globalAlpha=.22;c.beginPath();c.arc(0,0,77,0,Math.PI*2);c.stroke();c.globalAlpha=.9;c.lineWidth=2.5;c.shadowColor=item.color;c.shadowBlur=9;
 for(let i=0;i<2;i++){const a=angle+i*Math.PI;c.beginPath();c.arc(0,0,77,a,a+Math.PI*.48);c.stroke();const xx=Math.cos(a+Math.PI*.48)*77,yy=Math.sin(a+Math.PI*.48)*77;c.fillStyle='#fff5d7';c.beginPath();c.arc(xx,yy,2.2,0,Math.PI*2);c.fill();}
 c.restore();
}

const linhTrangInfoImages=new Map();
function drawLinhTrangInfo(c,v,state){const api=globalThis.SECT_LINH_TRANG;if(!api)return;const levels=api.normalize(v.linhTrang),fmt=n=>Number(n.toFixed(2)).toLocaleString('vi-VN'),b=api.bonuses(v);infoText(c,'LỤC ĐẠI LINH TRANG',420,255,29,'#ffe3a1');
 api.items.forEach((item,i)=>{const x=28+i%3*264,y=290+Math.floor(i/3)*338,n=levels[item.id];infoPanel(c,x,y,256,326,n===10);if(!linhTrangInfoImages.has(item.id)){const im=new Image();im.src='/assets/linh-trang/'+item.id+'.png';linhTrangInfoImages.set(item.id,im);}const im=linhTrangInfoImages.get(item.id);if(im.complete&&im.naturalWidth){c.save();c.globalAlpha=n?1:.58;c.drawImage(im,x+52,y+8,152,152);c.restore();}infoText(c,item.name,x+128,y+174,21,item.color,'center',244);infoText(c,n===10?'10★ MAX':n+' / 10 ★',x+128,y+204,23,n?'#fff0ab':'#aeb9ca');api.details(item.id,n).forEach((line,j)=>infoText(c,line,x+128,y+235+j*25,17,'#e6f3ff','center',245));infoText(c,n===10?'Đã tối đa':'#'+item.id+' · '+fmt(api.costs[n+1])+' LT',x+128,y+304,16,'#ffdf92','center',245);});
 infoPanel(c,28,974,784,145);infoText(c,'Công +'+fmt(b.attack)+'  ·  HP +'+fmt(b.hp)+'  ·  Thủ +'+fmt(b.defense),420,1005,23,'#ffe3a1','center',770);infoText(c,'Bạo +'+fmt(b.critChance*100)+'% · ST bạo +'+fmt(b.critDamage*100)+'% · Tu vi +'+fmt(b.tuviPct*100)+'%',420,1040,21,'#b7ecff','center',770);infoText(c,'Linh Thạch: '+fmt(Number(v.spiritDust)||0)+' · Gõ #linhtrang để xem',420,1080,20,'#f1e1b9','center',760);infoText(c,'Tự đóng sau '+Math.max(0,Math.ceil((state.until-Date.now())/1000))+'s',420,1152,17,'#d7e0ef');}
