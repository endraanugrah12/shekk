// Reuses the existing 35 equipment icons; one quality every ten seconds.
const VAN_BAO_QUALITIES=['Trắng','Lam','Tím','Vàng','Đỏ'];
function vanBaoItemsFor(index){const slots=['weapon','shield','head','robe','pants','glove','boot'],quality=VAN_BAO_QUALITIES[((index%5)+5)%5];return slots.map(slot=>SECT_EQUIPMENT.items.find(item=>item.slot===slot&&item.quality===quality)).filter(Boolean);}
(()=>{
 const stage=document.getElementById('stage');if(!stage||typeof SECT_EQUIPMENT==='undefined')return;
 const assetBase=document.currentScript.src,root=document.createElement('section');root.id='vanBaoLuan';root.setAttribute('aria-label','Vạn Bảo Luân · giới thiệu trang bị');
 const header=document.createElement('div');header.className='vb-header';const title=document.createElement('strong');title.textContent='✦ Vạn Bảo Luân';const badge=document.createElement('span');badge.className='vb-quality';header.append(title,badge);
 const viewport=document.createElement('div');viewport.className='vb-viewport';const track=document.createElement('div');track.className='vb-track';viewport.append(track);
 const dots=document.createElement('div');dots.className='vb-dots';const dotEls=VAN_BAO_QUALITIES.map(q=>{const dot=document.createElement('span');dot.title=q;dots.append(dot);return dot;});const note=document.createElement('div');note.className='vb-note';note.textContent='#diemdanh: quay miễn phí mỗi ngày · 15 xu: Linh Thạch · 30 xu+: trang bị + Linh Thạch';root.append(header,viewport,dots,note);stage.append(root);
 let current=-1;const start=performance.now();
 function update(){const index=Math.floor((performance.now()-start)/10000)%5;if(index===current)return;current=index;const items=vanBaoItemsFor(index);badge.textContent=VAN_BAO_QUALITIES[index];root.style.setProperty('--vb-color',items[0]?.color||'#d9e2ef');track.replaceChildren();
  for(let repeat=0;repeat<2;repeat++){const group=document.createElement('div');group.className='vb-group';if(repeat)group.setAttribute('aria-hidden','true');for(const item of items){const cell=document.createElement('div');cell.className='vb-item';const image=document.createElement('img');image.src=new URL('equipment/'+item.file,assetBase).href;image.alt=item.name;image.width=76;image.height=76;const label=document.createElement('span');label.textContent=({weapon:'Vũ khí',shield:'Khiên',head:'Mũ',robe:'Áo',pants:'Quần',glove:'Găng',boot:'Chân'})[item.slot];cell.append(image,label);group.append(cell);}track.append(group);}
  dotEls.forEach((dot,i)=>dot.classList.toggle('active',i===index));
 }
 update();setInterval(update,1000);
})();
