// Tiên Môn V13.22 · lightweight 9:16 1v1 duels; rendering only, server owns HP/ranking.
let pvpDuelView={phase:'idle',fighters:[],leaderboard:[],season:''};
const pvpArenaImage=new Image();pvpArenaImage.src='/assets/van-canh/battle.webp';
function applyPvpDuel(state){
 if(!state)return;
 pvpDuelView=state;
 const active=['countdown','battle','result'].includes(state.phase);
 document.body.classList.toggle('pvp-duel-active',active);
 if(state.phase==='invite'&&state.invite){
  const left=Math.max(0,Math.ceil((state.invite.expiresAt-Date.now())/1000));
  showPvpNotice(`${state.invite.from.name} ⚔ ${state.invite.to.name} · Gõ #chapnhan (${left}s)`,2800);
 }
}
function pvpPanel(ctx,x,y,w,h,edge='#d6ab67'){
 ctx.save();const g=ctx.createLinearGradient(x,y,x,y+h);g.addColorStop(0,'#263b40f7');g.addColorStop(.5,'#080d13f5');g.addColorStop(1,'#14242cf5');ctx.fillStyle=g;ctx.beginPath();ctx.roundRect(x,y,w,h,16);ctx.fill();ctx.strokeStyle=edge;ctx.lineWidth=2;ctx.stroke();ctx.strokeStyle='rgba(255,231,180,.28)';ctx.lineWidth=1;ctx.beginPath();ctx.roundRect(x+6,y+6,w-12,h-12,12);ctx.stroke();ctx.restore();
}
function pvpText(ctx,s,x,y,size=24,color='#fff1d8',align='center',maxWidth=900){
 ctx.save();ctx.font=`800 ${size}px "TienMon VN",sans-serif`;ctx.textAlign=align;ctx.textBaseline='middle';ctx.lineJoin='round';ctx.strokeStyle='rgba(3,10,20,.97)';ctx.lineWidth=Math.max(3,Math.round(size*.16));ctx.strokeText(String(s||''),x,y,maxWidth);ctx.fillStyle=color;ctx.fillText(String(s||''),x,y,maxWidth);ctx.restore();
}
function pvpFighter(ctx,A,p,x,y,flip,now){
 if(!p)return;
 const phase=pvpDuelView.phase,hit=pvpDuelView.lastHit;
 const attacked=phase==='battle'&&hit?.attacker===p.id&&Date.now()-hit.at<640;
 const d=attacked?Math.sin(Math.PI*(Date.now()-hit.at)/640)*33:0;
 const px=x+(flip?-d:d),by=y+Math.sin(now/500+(flip?1:0))*3;
 ctx.save();ctx.globalAlpha=.5;ctx.fillStyle='#0b1421';ctx.beginPath();ctx.ellipse(px,by,95,20,0,0,Math.PI*2);ctx.fill();ctx.restore();
 const image=A[p.skin]||A.kiemtu;
 ctx.save();ctx.translate(px,by);if(flip)ctx.scale(-1,1);
 globalThis.SECT_HAOQUANG_ART?.draw(ctx,p,0,0,.88,'back');
 if(typeof drawSectWings==='function')drawSectWings(ctx,p,0,0,.88,1,0);
 if(typeof drawSectArt==='function')drawSectArt(ctx,image,0,0,.88);
 else if(image?.complete&&image.naturalWidth)ctx.drawImage(image,-image.naturalWidth*.37,-image.naturalHeight*.75,image.naturalWidth*.74,image.naturalHeight*.74);
 globalThis.SECT_HAOQUANG_ART?.draw(ctx,p,0,0,.88,'front');

 ctx.restore();
 const hp=Math.max(0,Math.min(1,p.hp/Math.max(1,p.stats?.maxHp||1)));
 const col=flip?'#ffae91':'#8df0e3',boxX=x-216;
 pvpPanel(ctx,boxX,535,432,122,col);
 if(typeof drawLiveName==='function')drawLiveName(ctx,p,x,568,{font:27,width:360,cache:true,titles:false});else pvpText(ctx,p.name,x,568,33,'#ffffff','center',408);if(typeof drawSectPlayerTitles==='function')drawSectPlayerTitles(ctx,p,x,505,360);
 ctx.save();ctx.fillStyle='rgba(0,0,0,.90)';ctx.beginPath();ctx.roundRect(boxX+20,611,392,10,5);ctx.fill();if(hp>0){ctx.fillStyle=hp<.3?'#ce6678':flip?'#c7a45b':'#54b78a';ctx.beginPath();ctx.roundRect(boxX+22,613,388*hp,6,3);ctx.fill();}ctx.restore();
 pvpText(ctx,`${Math.round(hp*100)}% HP · ${Math.floor(p.hp).toLocaleString('vi-VN')}`,x,642,17,'#deeffb','center',390);
 pvpText(ctx,`Công ${p.stats.attack.toLocaleString('vi-VN')}  ·  Thủ ${p.stats.defense.toLocaleString('vi-VN')}`,x,1294,18,'#d6e5f5','center',425);
 if(hit?.defender===p.id&&Date.now()-hit.at<1000){
  const age=(Date.now()-hit.at)/1000;
  ctx.save();ctx.globalAlpha=Math.max(0,1-age);
  pvpText(ctx,hit.dodge?'NÉ TRÁNH':(hit.crit?'BẠO KÍCH  ':'')+'−'+hit.damage.toLocaleString('vi-VN'),x,830-age*85,hit.crit?31:28,hit.dodge?'#65f9ad':hit.crit?'#ff4545':'#ffffff','center',380);
  ctx.restore();
 }
}
function drawPvpDuel(ctx,A,now){
 const s=pvpDuelView;if(!['countdown','battle','result'].includes(s.phase))return;
 if(pvpArenaImage.complete&&pvpArenaImage.naturalWidth)ctx.drawImage(pvpArenaImage,0,0,1080,1920);
 else if(A.hall?.complete&&A.hall.naturalWidth)ctx.drawImage(A.hall,0,0,1080,1920);
 else {ctx.fillStyle='#151e3f';ctx.fillRect(0,0,1080,1920);}
 ctx.save();ctx.fillStyle='rgba(6,8,26,.29)';ctx.fillRect(0,0,1080,1920);ctx.restore();
 // Cheap reusable magical circle, no sprite allocation per frame.
 ctx.save();ctx.translate(540,1060);ctx.strokeStyle='rgba(111,210,255,.38)';ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(0,0,355,125,0,0,Math.PI*2);ctx.stroke();ctx.rotate(now/24000);ctx.strokeStyle='rgba(238,188,107,.35)';ctx.setLineDash([28,42]);ctx.beginPath();ctx.ellipse(0,0,320,112,0,0,Math.PI*2);ctx.stroke();ctx.restore();
 pvpPanel(ctx,74,76,932,205,'#e8be78');pvpText(ctx,'⚔ TIÊN MÔN · TỈ THÍ 1V1 ⚔',540,130,40,'#ffe5a7','center',840);
 const secs=Math.max(0,Math.ceil((s.deadline-Date.now())/1000));
 pvpText(ctx,s.phase==='countdown'?`CHUẨN BỊ  ${secs}s`:s.phase==='battle'?`CÒN LẠI  ${secs}s`:'TRẬN ĐẤU KẾT THÚC',540,213,29,'#c9efff');
 pvpText(ctx,s.result?.ranked===false||s.phase!=='result'&&s.fighters.some(p=>/^sim_|^bot_/.test(p.id))?'TRẬN GIAO HỮU · KHÔNG TÍNH ĐIỂM':`MÙA TUẦN ${s.season}${s.preseason?' · LÀM QUEN':' · XẾP HẠNG ELO'}`,540,266,18,'#ded8f8');
 if(s.fighters.length===2){
  pvpFighter(ctx,A,s.fighters[0],305,1135,false,now);
  pvpFighter(ctx,A,s.fighters[1],775,1135,true,now);
  pvpPanel(ctx,485,790,110,76,'#cba560');pvpText(ctx,'VS',540,828,43,'#ffe9a8');
 }
 if(s.phase==='result'&&s.result){
  pvpPanel(ctx,175,1372,730,130,'#efd19b');
  const winner=s.fighters.find(f=>f.id===s.result.winner);
  pvpText(ctx,winner?`✦ ${winner.name} CHIẾN THẮNG ✦`:'✦ HÒA · BẤT PHÂN THẮNG BẠI ✦',540,1430,34,'#ffe6a9','center',660);
  pvpText(ctx,s.result.ranked?'Đã cập nhật điểm PvP':'Trận thử hoặc đấu lặp: không cộng điểm',540,1480,20,'#b7e8ec');
 }else if(s.phase==='battle')pvpText(ctx,'Tự chiến đấu · Né · Bạo kích · Tuyệt kỹ',540,1416,23,'#dce9ff');
 pvpPanel(ctx,96,1556,888,252,'#a0cde0');pvpText(ctx,`BẢNG XẾP HẠNG PvP · ${s.season}`,540,1595,27,'#ffe6ab');
 const rank=(s.leaderboard||[]).slice(0,5);
 if(!rank.length)pvpText(ctx,'Chưa có trận xếp hạng · Gõ #tithi @TênNgườiChơi',540,1678,22,'#e9f1fa');
 else rank.forEach((p,i)=>{const x=i<3?150:590,y=1645+(i<3?i: i-3)*47;const label=`${i+1}. ${p.name} · ${p.rating} điểm`;pvpText(ctx,label,x,y,20,i===0?'#ffe19e':'#edf4ff','left',360);});
 pvpText(ctx,'#topvp: xem TOP 10 · #pvp: xem điểm cá nhân',540,1842,19,'#b8d9f1');
}
function pvpToastNode(id,y){let el=document.getElementById(id);if(!el){el=document.createElement('div');el.id=id;Object.assign(el.style,{position:'absolute',left:'90px',top:y,width:'900px',zIndex:'132',boxSizing:'border-box',padding:'18px 22px',background:'rgba(8,15,32,.96)',border:'2px solid #dbbd74',borderRadius:'18px',font:'bold 25px "TienMon VN",sans-serif',color:'#fff3d9',textAlign:'center',whiteSpace:'pre-line',overflowWrap:'anywhere',pointerEvents:'none',boxShadow:'0 12px 30px #000b'});document.getElementById('stage')?.append(el);}return el;}
function showPvpNotice(message,duration=5000){const el=pvpToastNode('pvpToast','330px');el.textContent=String(message||'').slice(0,240);el.hidden=false;const key=(Number(el.dataset.token)||0)+1;el.dataset.token=String(key);setTimeout(()=>{if(el.dataset.token===String(key))el.hidden=true;},duration);}
function showPvpRanking(s){
 const el=pvpToastNode('pvpRankingPanel','520px');
 const lines=[`⚔ XẾP HẠNG TỈ THÍ · MÙA ${s.season||''}`, ...((s.leaderboard||[]).slice(0,10).map((p,i)=>`${i+1}. ${p.name} · ${p.rating} điểm · ${p.wins}T/${p.losses}B`))];
 if(lines.length===1)lines.push('Chưa có trận xếp hạng PvP');
 el.textContent=lines.join('\n');el.style.fontSize='22px';el.hidden=false;
 const key=(Number(el.dataset.token)||0)+1;el.dataset.token=String(key);setTimeout(()=>{if(el.dataset.token===String(key))el.hidden=true;},Math.max(1000,Math.min(12000,Number(s.until)-Date.now()||9000)));
}

// Weekly history pop-up on the main arena (and on demand via #vinhdanh).
function showPvpHonor(payload){
 const panel=pvpToastNode('pvpHonorPanel','410px'),lines=[`🏆 VINH DANH PvP TUẦN ${payload.season||'—'}`];
 const prizes=(payload.winners||[]).slice(0,10);
 if(!prizes.length)lines.push('Chưa có người đủ điều kiện nhận thưởng mùa trước.');
 else for(const w of prizes)lines.push(`TOP ${w.rank} · ${String(w.name||'Đạo hữu').slice(0,18)} · +${w.stones} Linh Thạch`);
 panel.textContent=lines.join('\n');panel.style.fontSize='21px';panel.hidden=false;
 const token=(Number(panel.dataset.token)||0)+1;panel.dataset.token=String(token);
 setTimeout(()=>{if(panel.dataset.token===String(token))panel.hidden=true;},10000);
}
