// Trận pháp 1-9 sao. Xoay trên mặt đất theo phối cảnh elip, luôn vẽ trước nhân vật.
(()=>{
 const images=Array.from({length:9},(_,i)=>{const im=new Image();im.src=new URL('di-hoa/di_hoa_'+String(i+1).padStart(2,'0')+'.png',document.currentScript.src).href;return im;});
 const reducedMotion=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 function draw(c,p,x,y,s=1,now=0){
  const star=Math.max(1,Math.min(9,globalThis.SECT_DI_HOA?.tierOf(p)||1));
  const im=images[star-1];if(!im?.complete||!im.naturalWidth)return;
  const factor=Math.max(.14,Math.min(1.8,Number(s)||1));
  const width=(star>=7?245:220)*factor;
  const clock=Number(now)||performance.now();
  const angle=reducedMotion?0:(clock/12000+star*.08)*Math.PI*2;
  const opacity=reducedMotion?.86:(.82+Math.sin(clock/560+star)*.07);
  c.save();
  c.globalAlpha*=opacity;
  // Cùng độ cao chân sprite; phẳng theo trục Y, không che thân nhân vật.
  c.translate(x,y-width*.025);
  c.save();c.globalAlpha*=.27;c.fillStyle='#25130b';c.beginPath();c.ellipse(0,0,width*.44,width*.135,0,0,Math.PI*2);c.fill();c.restore();
  c.scale(1,.36);
  c.rotate(angle);
  c.drawImage(im,-width/2,-width/2,width,width);
  c.restore();
 }
 globalThis.SECT_DI_HOA_ART=Object.freeze({draw});
})();
