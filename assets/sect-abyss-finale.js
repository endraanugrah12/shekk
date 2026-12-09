// One server-confirmed last hit, one five-second tribute. Existing boss art is reused.
(()=>{
 function voiceValid(state,meta,now=Date.now()){
  return state?.phase==='active'&&state.config?.bossDefeatVoice!==false&&state.round===meta.eventId&&state.bossDefeat?.key===meta.token&&now<Number(meta.expiresAt)&&now<Number(state.bossDefeat.expiresAt);
 }
 function create(doc,{now=()=>Date.now(),schedule=(fn,ms)=>setTimeout(fn,ms),cancel=id=>clearTimeout(id)}={}){
  const card=doc.getElementById('abBossHonor');let round=null,seen='',hideTimer=null,ghostTimer=null,ghost=null,previousBoss=false;
  function clearGhost(){if(ghostTimer!==null)cancel(ghostTimer);ghostTimer=null;ghost?.remove();ghost=null;}
  function hide(){if(hideTimer!==null)cancel(hideTimer);hideTimer=null;if(card)card.hidden=true;}
  function reset(){hide();clearGhost();previousBoss=false;}
  function dissolve(){
   clearGhost();const boss=doc.getElementById('abBoss');if(!boss)return;
   ghost=boss.cloneNode(true);ghost.removeAttribute('id');for(const el of ghost.querySelectorAll('[id]'))el.removeAttribute('id');
   ghost.classList.add('visible','ab-boss-vanish');ghost.setAttribute('aria-hidden','true');
   const smoke=doc.createElement('span');smoke.className='ab-boss-smoke';
   for(let i=0;i<10;i++){const puff=doc.createElement('i');puff.style.setProperty('--x',`${17+i*6}%`);puff.style.setProperty('--drift',`${(i-4.5)*15}px`);puff.style.setProperty('--delay',`${i%3*40}ms`);smoke.append(puff);}
   ghost.append(smoke);boss.parentNode.append(ghost);ghostTimer=schedule(clearGhost,1800);
  }
  function update(state){
   if(round!==state.round){reset();round=state.round;seen='';}
   if(state.phase!=='active'){reset();return;}
   const d=state.bossDefeat,remaining=d?Math.min(5000,Number(d.expiresAt)-now()):0;
   if(d&&d.round===state.round&&d.key!==seen){
    seen=d.key;
    if(remaining>0&&card){
     doc.getElementById('abHonorName').textContent=d.name||'Đạo hữu';
     const reward=Math.max(0,Number(d.reward)||0);doc.getElementById('abHonorReward').textContent=`✦ Thưởng kết liễu: +${reward.toLocaleString('vi-VN')} tu vi ✦`;
     const bar=doc.getElementById('abHonorTime');bar.style.animationDuration=`${remaining}ms`;
     card.hidden=false;hideTimer=schedule(hide,remaining);
     // Reloads can show the remaining tribute, but cannot replay a boss death.
     if(previousBoss)dissolve();
    }
   }
   if(!d||remaining<=0)hide();
   previousBoss=!!state.boss;
  }
  return {update,reset};
 }
 globalThis.SECT_ABYSS_FINALE={create,voiceValid};
})();
