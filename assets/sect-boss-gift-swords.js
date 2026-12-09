// Thiên Phạt V2: 30 transparent PNG frames; damage and Linh Thạch come from the server.
const thienPhatImages=Array.from({length:30},(_,i)=>{
 const img=new Image();img.src='/assets/thien-phat/ThienPhat_'+String(i+1).padStart(2,'0')+'.png';return img;
});
const thienPhatQueue=[];
const thienPhatAssetsReady=()=>thienPhatImages.some(im=>im.complete&&im.naturalWidth>0);
const thienPhatSeen=new Set();
const thienPhatCanvas=document.createElement('canvas');thienPhatCanvas.id='thienPhatCanvas';thienPhatCanvas.width=1080;thienPhatCanvas.height=1920;
thienPhatCanvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:120;pointer-events:none;';
thienPhatCanvas.setAttribute('aria-hidden','true');document.getElementById('stage')?.append(thienPhatCanvas);
let thienPhatActive=false;
function enqueueBossGiftThunder(m){
 if(!m||!(Number(m.damage)>0))return;
 const token=String(m.token||'');if(token&&thienPhatSeen.has(token))return;
 if(token){thienPhatSeen.add(token);if(thienPhatSeen.size>256)thienPhatSeen.delete(thienPhatSeen.values().next().value);}
 // Limit visual workload only. All approved gifts are handled independently on the server.
 if(thienPhatQueue.length>=5)thienPhatQueue.shift();
 thienPhatQueue.push({start:performance.now(),name:String(m.name||'Đạo hữu').slice(0,22),damage:Math.floor(m.damage),stones:Math.max(0,Math.floor(m.stones||0)),preview:!!m.preview});
 if(!thienPhatActive){thienPhatActive=true;requestAnimationFrame(drawBossGiftThunder);}
}
function drawBossGiftThunder(now){
 const c=thienPhatCanvas.getContext('2d');c.clearRect(0,0,1080,1920);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 for(let i=thienPhatQueue.length-1;i>=0;i--){
  const o=thienPhatQueue[i],age=now-o.start;
  if(age>=1950){thienPhatQueue.splice(i,1);continue;}
  const idx=reduced?(age<850?3:age<1300?20:28):Math.min(29,Math.floor(age/65));
  const im=thienPhatImages[idx];
  c.save();c.globalAlpha=Math.min(1,(1950-age)/280);if(im?.complete&&im.naturalWidth){
   const scale=0.78;const w=512*scale,h=768*scale;
   // All frames share the same impact anchor (256,682). Boss impact is (540,785).
   c.drawImage(im,540-256*scale,785-682*scale,w,h);
  }
  // Even while sprite files are loading, show a lightweight visible lightning fallback.
  if(!im?.complete||!im.naturalWidth){
   c.strokeStyle='#ffe6a0';c.shadowColor='#7dd8ff';c.shadowBlur=30;
   c.lineWidth=8;c.beginPath();c.moveTo(540,360);
   for(let k=1;k<=7;k++)c.lineTo(540+(k%2?24:-26),360+k*65);
   c.stroke();c.shadowBlur=0;
  }
  if(age>=500){
   const fade=Math.min(1,(age-500)/180)*Math.min(1,(1950-age)/340);
   c.globalAlpha=Math.max(0,fade);c.textAlign='center';c.lineJoin='round';c.lineWidth=6;
   c.font='bold 26px "TienMon VN",sans-serif';c.strokeStyle='#10121f';c.fillStyle='#ffe9aa';
   const name=o.name+' · THIÊN PHẠT'+(o.preview?' (DEMO)':'');c.strokeText(name,540,825,600);c.fillText(name,540,825,600);
   c.font='bold 37px "TienMon VN",sans-serif';c.fillStyle='#ff5757';
   const damage='-'+o.damage.toLocaleString('vi-VN')+' HP';c.strokeText(damage,540,866,600);c.fillText(damage,540,866,600);
   // Rewards are deliberately displayed only in the 10-second final summary.

  }
  c.restore();
 }
 if(thienPhatQueue.length)requestAnimationFrame(drawBossGiftThunder);else{thienPhatActive=false;c.clearRect(0,0,1080,1920);}
}
