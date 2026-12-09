// Linh Sủng sprite runtime V13.7 – 32-frame pets + shared 16-frame heal effect.
// All atlases have fixed 256×256 cells and a stable center anchor.
(()=>{
  const src=document.currentScript?.src||new URL('assets/sect-linh-sung-art.js',document.baseURI).href;
  const petSheets=Array.from({length:6},(_,i)=>{
    const im=new Image();im.src=new URL('linh-sung/pet_'+String(i+1).padStart(2,'0')+'.png',src).href;return im;
  });
  const healSheet=new Image();healSheet.src=new URL('linh-sung/heal_common.png',src).href;
  const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ready=(im)=>!!(im?.complete&&im.naturalWidth&&im.naturalHeight);
  const frameDraw=(c,im,frame,cols,x,y,w,h)=>{
    if(!ready(im))return false;
    const idx=Math.max(0,Math.floor(frame));
    c.drawImage(im,(idx%cols)*256,Math.floor(idx/cols)*256,256,256,x-w/2,y-h/2,w,h);
    return true;
  };
  const healElapsed=(p,now)=>{
    const t=Number(p?.lastLinhSungHealAt)||0;
    if(!t)return Infinity;
    const clock=t>1e11?Date.now():now;
    const dt=clock-t;return dt>=0&&dt<1500?dt:Infinity;
  };
  function draw(c,p,x,y,s=1,now=0){
    const b=globalThis.SECT_LINH_SUNG?.bonuses(p);if(!b)return;
    const pet=petSheets[b.id-1];
    const fac=Math.max(.12,Math.min(1.1,Number(s)||1));
    const elapsed=healElapsed(p,now);
    const isHealing=Number.isFinite(elapsed);
    const simple=!!p?._renderSimple;
    // Choose fixed animation regions; no independent tight-crop per frame = no anchor jitter.
    let frame;
    if(reduced)frame=isHealing?24:0;
    else if(simple)frame=isHealing?24:Math.floor(now/250+b.id)%8;
    else if(isHealing)frame=elapsed<360?16+Math.min(5,Math.floor(elapsed/60)):elapsed<1100?22+Math.min(5,Math.floor((elapsed-360)/124)):28+Math.min(3,Math.floor((elapsed-1100)/100));
    else if(p?._combatActive||p?.moving||p?._moving)frame=8+Math.floor(now/110+b.id)%8;
    else frame=Math.floor(now/170+b.id*3)%8;
    const width=112*fac;
    const px=x+82*fac,py=y-92*fac+(reduced||simple?0:Math.sin(now/510+b.id)*2*fac);
    c.save();
    c.globalAlpha*=Number(p?.hp)===0?.25:.95;
    if(isHealing&&ready(healSheet)){
      const effectFrame=reduced||simple?9:Math.min(15,Math.floor(elapsed/90));
      c.globalAlpha*=.8;
      frameDraw(c,healSheet,effectFrame,4,x,y-42*fac,140*fac,110*fac);
      c.globalAlpha/= .8;
    }
    if(!frameDraw(c,pet,frame,8,px,py,width,width)){
      // Graceful fallback while atlas is loading or on older cache.
      const fallback=globalThis.SECT_LINH_SUNG_ART_FALLBACK?.[b.id-1];
      if(ready(fallback))c.drawImage(fallback,px-width/2,py-width/2,width,width);
    }
    c.restore();
  }
  globalThis.SECT_LINH_SUNG_ART=Object.freeze({draw,pets:petSheets,healing:healSheet,frameCount:32,healFrameCount:16});
})();
