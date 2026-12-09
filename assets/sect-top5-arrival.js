/* Visual-only Top 5 showcase; no reward, damage or player data writes. */
(function(){'use strict';
 const host=document.getElementById('top5Arrival');if(!host)return;
 const graphicLevel=new URLSearchParams(location.search).get('graphics')||'performance';
 host.dataset.fx=graphicLevel==='high'?'high':graphicLevel==='balance'?'balance':'performance';
 const colors=['#ffe09a','#a5dcff','#ef9aff','#82e2bd','#ffb587'];
 const skins={kiemtu:'kiem_tu',tientu:'tien_tu',matu:'ma_tu',yeutu:'yeu_tu',man:'kiem_tu',woman:'tien_tu',granny:'ma_tu',monk:'kiem_tu',nun:'tien_tu',child:'yeu_tu',master:'ma_tu'};
 const roles=['Tông Chủ','Phó Tông Chủ','Trưởng Lão','Đường Chủ','Hương Chủ'];
 let timer=null,lastAuto=0,lastIds=[],pending=null,initialized=false,active=false;
 const atlasMeta={};let animationId=null,lastDraw=0,drawTargets=[];
 // These are precisely the character atlases used by the game; one image per class, shared between five positions.
 const atlasPaths={kiem_tu:'/assets/characters-25d/kiem_tu.png',tien_tu:'/assets/characters-25d/tien_tu.png',ma_tu:'/assets/characters-25d/ma_tu.png',yeu_tu:'/assets/characters-25d/yeu_tu.png'};
 const atlasFrameColumns=[314,313,313,314],atlasFrameRows=[314,313,313,314];
 function framesFor(i){const col=i%4,row=Math.floor(i/4);return {x:atlasFrameColumns.slice(0,col).reduce((a,b)=>a+b,0),y:atlasFrameRows.slice(0,row).reduce((a,b)=>a+b,0),w:atlasFrameColumns[col],h:atlasFrameRows[row]};}
 function loadAtlas(cls){if(atlasMeta[cls])return atlasMeta[cls];const img=new Image();const entry={img,loaded:false};img.onload=()=>{entry.loaded=true;};img.onerror=()=>{entry.failed=true;};img.src=atlasPaths[cls];atlasMeta[cls]=entry;return entry;}
 function stopAnimation(){if(animationId!==null){cancelAnimationFrame(animationId);animationId=null;}drawTargets=[];lastDraw=0;}
 function advanceSprites(now){
  if(!active){stopAnimation();return;}
  if(now-lastDraw>=90){lastDraw=now;
   const t=(now-(host._showStart||now))/1000;
   for(const entry of drawTargets){const ctx=entry.canvas.getContext('2d');if(!ctx)continue;ctx.clearRect(0,0,entry.canvas.width,entry.canvas.height);
    const a=loadAtlas(entry.cls);if(!a.loaded)continue;
    const cycle=t+entry.rank*.35;
    // Opening march, brief sword/spell flourish, and calm idle for the rest of the 18-second ceremony.
    const frame=t<2.7?Math.floor(cycle*8)%8:((cycle%6.4)<1.1?8+Math.min(5,Math.floor((cycle%6.4)*6)):Math.floor(cycle*2)%4);
    const f=framesFor(frame);
    const cw=entry.canvas.width,ch=entry.canvas.height;
    // Keep the same foot anchor across frames while preserving full character proportions.
    const scale=Math.min((cw-18)/f.w,(ch-18)/f.h);const dw=f.w*scale,dh=f.h*scale;
    ctx.drawImage(a.img,f.x,f.y,f.w,f.h,(cw-dw)/2,ch-dh-6,dw,dh);
   }
  }
  animationId=requestAnimationFrame(advanceSprites);
 }
 function beginAnimation(){if(animationId!==null)cancelAnimationFrame(animationId);lastDraw=0;host._showStart=performance.now();animationId=requestAnimationFrame(advanceSprites);}
 // Avoid fetching portraits of random people: the scene always uses the actual player's chosen class.
 function busy(){return Boolean((typeof sectCombat!=='undefined'&&sectCombat.active)||(typeof abyssState!=='undefined'&&abyssState.phase==='active')||(typeof factionWarView!=='undefined'&&factionWarView.phase!=='idle')||(typeof survivalView!=='undefined'&&survivalView.phase!=='idle')||(typeof luanVoView!=='undefined'&&luanVoView.phase!=='idle')||(typeof pvpDuelView!=='undefined'&&['countdown','battle','result'].includes(pvpDuelView.phase))||(typeof forgeState!=='undefined'&&forgeState.phase==='active')||(typeof treasureState!=='undefined'&&treasureState.phase!=='idle')||(typeof treeState!=='undefined'&&treeState.phase!=='idle'));}
 function close(){stopAnimation();if(active)window.dispatchEvent(new CustomEvent('tienmon:top5-end'));host.classList.remove('active');host.classList.remove('out');active=false;document.body.classList.remove('top5-showcase-active');}
 function run(rows,force=false){
  if(!rows?.length)return false;
  if(busy()){if(force)pending={rows,until:Date.now()+45000};return false;}
  if(active){if(force)pending={rows,until:Date.now()+45000};return false;}
  clearTimeout(timer);stopAnimation();host.replaceChildren();
  const celestial=document.createElement('div');celestial.className='t5-celestial';celestial.setAttribute('aria-hidden','true');
  for(const cls of ['t5-halo-outer','t5-halo-inner','t5-sun','t5-stair','t5-flare','t5-fog','t5-moon','t5-dao-seal','t5-clouds']){const part=document.createElement('div');part.className=cls;celestial.append(part);}
  host.append(celestial);
  const stars=document.createElement('div');stars.className='t5-stars';host.append(stars);
  // Six fixed-position light pillars; no frame loop, Canvas allocation or image decoding.
  const beams=document.createElement('div');beams.className='t5-beams';beams.setAttribute('aria-hidden','true');
  for(let i=0;i<5;i++){const beam=document.createElement('i');beam.style.setProperty('--i',String(i));beam.style.setProperty('--beam-delay',String(.35+i*.38)+'s');beams.append(beam);}host.append(beams);
  const title=document.createElement('div');title.className='t5-heading';title.textContent='✦ NGŨ ĐẠI CHÍ TÔN ✦';host.append(title);
  const sub=document.createElement('div');sub.className='t5-sub';sub.textContent='TOP 1–5 TU VI · TIÊN MÔN GIÁNG LÂM';host.append(sub);
  const gate=document.createElement('div');gate.className='t5-doors';host.append(gate);
  const cards=document.createElement('div');cards.className='t5-cards';host.append(cards);
  for(let i=0;i<5;i++){
   const v=rows[i],card=document.createElement('div');card.className='t5-card'+(i===0?' first':'');card.style.setProperty('--tone',colors[i]);card.style.setProperty('--delay',String(.35+i*.38)+'s');
   const island=document.createElement('div');island.className='t5-island';card.append(island);const portal=document.createElement('div');portal.className='t5-portal';card.append(portal);
   const sigil=document.createElement('div');sigil.className='t5-sigil';card.append(sigil);
   const rune=document.createElement('div');rune.className='t5-rune';card.append(rune);
   const burst=document.createElement('div');burst.className='t5-burst';card.append(burst);
   if(i===0){const crown=document.createElement('div');crown.className='t5-crown';crown.textContent='♛';card.append(crown);}
   if(v){const cls=skins[String(v.skin||'').toLowerCase()]||'kiem_tu';const canvas=document.createElement('canvas');canvas.className='t5-char t5-actual-sprite';canvas.width=314;canvas.height=314;canvas.setAttribute('aria-label','Nhân vật thật: '+String(v.name||'')+' – '+cls);card.append(canvas);drawTargets.push({canvas,cls,rank:i});loadAtlas(cls);}
   const rank=document.createElement('div');rank.className='t5-rank tm-title-feature';
   rank.style.setProperty('--rank-edge',colors[i]);
   if(globalThis.SECT_TITLE_HD?.mountRankFrame)SECT_TITLE_HD.mountRankFrame(rank,i);
   const rankLabel=document.createElement('span');rankLabel.className='t5-rank-label';rankLabel.textContent=v?.title||('TOP '+(i+1)+' TU VI');rank.append(rankLabel);
   const marker=document.createElement('small');marker.className='t5-rank-marker';marker.textContent='TOP '+(i+1);rank.append(marker);card.append(rank);
   const name=document.createElement('div');name.className='t5-name';name.textContent=v?String(v.name||'Đạo hữu').slice(0,24):'Chưa có';card.append(name);
   const realm=document.createElement('div');realm.className='t5-realm';realm.textContent=v&&typeof sectRealmLabel==='function'?sectRealmLabel(v.tuvi):roles[i];card.append(realm);
   const pts=document.createElement('div');pts.className='t5-pts';pts.textContent=v?(Math.floor(Number(v.tuvi)||0).toLocaleString('vi-VN')+' TV'):roles[i];card.append(pts);
   cards.append(card);
  }
  const footer=document.createElement('div');footer.className='t5-footer';footer.textContent='✦ Vinh Danh Ngũ Đại Cao Thủ ✦';host.append(footer);
  const note=document.createElement('div');note.className='t5-footnote';note.textContent='Thứ hạng tính theo tu vi hiện tại · Không cộng thưởng';host.append(note);
  const progress=document.createElement('div');progress.className='t5-progress';progress.append(document.createElement('i'));host.append(progress);
  host.classList.remove('out');host.classList.add('active');document.body.classList.add('top5-showcase-active');active=true;beginAnimation();window.dispatchEvent(new CustomEvent('tienmon:top5-start'));
  timer=setTimeout(()=>{host.classList.add('out');timer=setTimeout(close,750);},17250);
  return true;
 }
 // Display an already-earned title when available. Never grant or update a title here.
 function displayTitle(v){
  if(v.abyssTitleTop1)return 'Thâm Uyên Chi Chủ';
  const bossTitles=['Vạn Cổ Sát Đế','Cửu Thiên Chiến Tôn','Vô Song Kiếm Thánh','Phá Quân Chân Nhân','Trấn Yêu Linh Quân'];
  if(Number.isInteger(v.bossTitleRank)&&v.bossTitleRank>=1&&v.bossTitleRank<=5)return bossTitles[v.bossTitleRank-1];
  if(v.luanVoChampion)return 'Luận Võ Quán Quân';
  if(v.survivalChampion)return 'Sinh Tồn Chí Tôn';
  if(v.pvpWeeklyTitle?.title&&Number(v.pvpWeeklyTitle.expiresAt)>Date.now())return String(v.pvpWeeklyTitle.title).slice(0,38);
  return v.sessionTitle?.title?String(v.sessionTitle.title).slice(0,38):'';
 }
 function valid(rows){return (Array.isArray(rows)?rows:[]).filter(v=>v&&Number(v.tuvi)>0).slice(0,5).map(v=>({id:v.id,name:v.name,skin:v.skin,tuvi:Number(v.tuvi)||0,title:displayTitle(v)}));}
 function sync(rows,source){
  const next=valid(rows),ids=next.map(v=>String(v.id));
  if(!initialized){initialized=true;lastIds=ids;return;}
  const newcomer=ids.some(id=>!lastIds.includes(id));lastIds=ids;
  if(source!=='join'||!newcomer||next.length<5||Date.now()-lastAuto<180000)return;
  if(busy()||active)return;lastAuto=Date.now();run(next);
 }
 function show(rows){const eligible=valid(rows);return run(eligible,true);}
 // Manual requests wait at most 45s for an idle courtyard.
 setInterval(()=>{if(active&&busy()){clearTimeout(timer);close();}if(!pending)return;if(Date.now()>pending.until){pending=null;return;}if(!busy()&&!active){const p=pending;pending=null;run(p.rows,true);}},1200);
 globalThis.SECT_TOP5_ARRIVAL={sync,show,busy,close};
})();
