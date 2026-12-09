// Presentation only: awards and event mechanics remain on the server.
const giftCelebrationQueue=[],giftCelebrationSeen=new Set();let giftCelebrationCurrent=null,giftCelebrationRunning=false;
const GIFT_CELEBRATION_THEMES=[
 {min:0,color:'#9acaff',title:'LINH LỄ TIÊN MÔN',duration:3000},
 {min:30,color:'#67e7ff',title:'ĐẠO HỮU TRỢ LỰC',duration:3500},
 {min:99,color:'#d49aff',title:'TỬ KHÍ ĐÔNG LAI',duration:4000},
 {min:199,color:'#ffe083',title:'KIM QUANG TRI ÂN',duration:4500},
 {min:299,color:'#ff8d83',title:'HỒNG ÂN TIÊN MÔN',duration:5000}
];
function giftCelebrationTier(coins){let tier=0;for(let i=1;i<5;i++)if(coins>=GIFT_CELEBRATION_THEMES[i].min)tier=i;return tier;}
function normalizeGiftCelebration(m){
 const positive=n=>Math.max(0,Math.min(Number.MAX_SAFE_INTEGER,Math.floor(Number(n)||0)));
 return {id:String(m.id||''),name:String(m.name||'Đạo hữu').slice(0,30),giftName:String(m.giftName||'Quà tiên môn').slice(0,40),count:Math.max(1,positive(m.count)),coins:positive(m.coins),tuviGain:positive(m.tuviGain),token:String(m.token||''),tier:giftCelebrationTier(positive(m.coins))};
}
const giftCelebrationCanvas=document.createElement('canvas');giftCelebrationCanvas.id='giftCelebrationCanvas';giftCelebrationCanvas.width=1080;giftCelebrationCanvas.height=1920;giftCelebrationCanvas.setAttribute('aria-hidden','true');giftCelebrationCanvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:12;pointer-events:none;';document.getElementById('stage')?.append(giftCelebrationCanvas);
function enqueueGiftCelebration(message){
 const e=normalizeGiftCelebration(message);if(e.token&&giftCelebrationSeen.has(e.token))return false;
 if(e.token){giftCelebrationSeen.add(e.token);if(giftCelebrationSeen.size>256)giftCelebrationSeen.delete(giftCelebrationSeen.values().next().value);}
 // Coalesce queued streaks from the same donor, without re-awarding any cultivation.
 const same=giftCelebrationQueue.find(v=>v.id===e.id&&v.giftName===e.giftName);
 if(same){same.count=Math.min(Number.MAX_SAFE_INTEGER,same.count+e.count);same.coins=Math.min(Number.MAX_SAFE_INTEGER,same.coins+e.coins);same.tuviGain=Math.min(Number.MAX_SAFE_INTEGER,same.tuviGain+e.tuviGain);same.tier=Math.max(same.tier,e.tier);}
 else{if(giftCelebrationQueue.length>=24)giftCelebrationQueue.shift();giftCelebrationQueue.push(e);}
 if(!giftCelebrationRunning){giftCelebrationRunning=true;requestAnimationFrame(giftCelebrationFrame);}return true;
}
function giftCelebrationBannerY(){
 const guide=document.getElementById('guide')?.getBoundingClientRect?.(),stage=document.getElementById('stage')?.getBoundingClientRect?.();
 if(guide?.height>0&&stage?.height>0)return Math.max(1200,Math.min(1630,(guide.top-stage.top)/stage.height*1920-225));
 return 1490;
}
function giftCelebrationTarget(e){
 if(typeof survivalView!=='undefined'&&survivalView.phase!=='idle'){
  const p=survivalView.players?.find(v=>v.id===e.id);if(!p)return null;const raw=survivalPoint(p),cam=survivalCameraState;return {x:540+(raw.x-cam.x)*cam.zoom,y:1035+(raw.y-32-cam.y)*cam.zoom,scale:.35};
 }
 if(typeof luanVoView!=='undefined'&&luanVoView.phase!=='idle')return null;
 if(typeof abyssState!=='undefined'&&abyssState.phase==='active'){const a=abActors.get(e.id);return a?{x:a.x,y:a.y-65,scale:.4}:null;}
 if(typeof forgeState!=='undefined'&&forgeState?.phase==='active')return null;
 const v=typeof visitors!=='undefined'?visitors.get(e.id):null;if(!v)return null;
 if(typeof sectCombat!=='undefined'&&sectCombat.active){const a=v._battle;if(!a)return null;const cam=bossCameraView();return {x:540+(a.x-540)*cam.zoom,y:1050+(a.y-80-cam.y)*cam.zoom,scale:.5};}
 const s=v.mainScale||v.seat?.scale||.3,lift=typeof directAscensionLift==='function'?directAscensionLift(v):0;return {x:v.x,y:v.y-110*s-lift,scale:s};
}
function giftCelebrationText(c,text,x,y,font,color,width=560){c.save();c.font=font+'px "TienMon VN",sans-serif';c.textAlign='center';c.textBaseline='middle';c.strokeStyle='#080e1d';c.lineWidth=3;c.strokeText(String(text),x,y,width);c.fillStyle=color;c.fillText(String(text),x,y,width);c.restore();}
function drawGiftCelebration(c,e,now,target=null,reduced=false,bannerY=1490){
 const theme=GIFT_CELEBRATION_THEMES[e.tier],age=Math.max(0,now-e.start),fade=Math.max(0,Math.min(1,age/180,(theme.duration-age)/350));if(!fade)return;
 c.save();c.globalAlpha=fade;
 if(typeof drawMainGraphicSkin!=='function'||!drawMainGraphicSkin(c,'badge',540,bannerY+105,880,210)){
  c.fillStyle='#121426f2';c.strokeStyle=theme.color;c.lineWidth=2;c.beginPath();c.roundRect(155,bannerY+55,770,140,16);c.fill();c.stroke();
 }
 giftCelebrationText(c,theme.title,540,bannerY+88,'800 14',theme.color);
 giftCelebrationText(c,e.name,540,bannerY+116,'800 32','#fff1c8');
 giftCelebrationText(c,e.giftName+(e.count>1?' ×'+e.count:'')+'  ·  '+e.coins.toLocaleString('vi-VN')+' xu',540,bannerY+146,'700 20','#eff2ff');
 giftCelebrationText(c,e.tuviGain>0?'+'+e.tuviGain.toLocaleString('vi-VN')+' tu vi  ·  Đa tạ đạo hữu!':'Đa tạ đạo hữu trợ lực tiên môn!',540,bannerY+171,'700 16',theme.color);
 // A light sweep stays inside the plaque; no full-screen flashes.
 if(!reduced){const k=(age/2400)%1;c.save();c.globalAlpha*=.18;c.beginPath();c.rect(250,bannerY+75,580,105);c.clip();const sx=250+k*580,g=c.createLinearGradient(sx-25,0,sx+25,0);g.addColorStop(0,theme.color+'00');g.addColorStop(.5,theme.color+'88');g.addColorStop(1,theme.color+'00');c.fillStyle=g;c.fillRect(sx-25,bannerY+75,50,105);c.restore();}
 if(target&&Number.isFinite(target.x)&&Number.isFinite(target.y)){
  const tx=Math.max(55,Math.min(1025,target.x)),ty=Math.max(620,Math.min(1760,target.y)),travel=Math.min(1,age/1100),sx=540,sy=bannerY+102,cx=(sx+tx)/2+(tx<540?-75:75),cy=Math.min(sy,ty)-110;
  if(!reduced&&age<1250){const count=8+e.tier*3;for(let i=0;i<count;i++){const k=Math.max(0,travel-i*.025),x=(1-k)*(1-k)*sx+2*(1-k)*k*cx+k*k*tx,y=(1-k)*(1-k)*sy+2*(1-k)*k*cy+k*k*ty;c.globalAlpha=fade*(1-i/count)*.75;c.fillStyle=i%3?theme.color:'#fff5cc';c.beginPath();c.arc(x,y,i===0?5:2,0,Math.PI*2);c.fill();}}
  if(age>=900){const k=Math.min(1,(age-900)/1800),scale=Math.max(.3,Math.min(.9,target.scale||.4)),radius=(64+e.tier*14)*scale;c.globalAlpha=fade*(.6-.3*k);c.strokeStyle=theme.color;c.lineWidth=e.tier>=3?2.5:1.5;c.beginPath();c.ellipse(tx,ty+55*scale,radius+(reduced?0:k*25),radius*.32,0,0,Math.PI*2);c.stroke();
   if(!reduced){for(let j=0;j<6+e.tier*2;j++){const a=j*2.399+age/700,r=radius*(.6+.4*Math.sin(age/800+j));c.globalAlpha=fade*.6;c.fillStyle=j%2?theme.color:'#ffe9b2';c.beginPath();c.arc(tx+Math.cos(a)*r,ty-35*scale+Math.sin(a)*r*.65,1.5,0,Math.PI*2);c.fill();}}
   if(e.tuviGain>0&&age<2700){c.globalAlpha=fade;giftCelebrationText(c,'+'+e.tuviGain.toLocaleString('vi-VN')+' tu vi',Math.max(100,Math.min(980,tx+75)),ty-45-(reduced?0:k*24),'800 17',theme.color,190);}
  }
 }
 c.restore();
}
function giftCelebrationChime(tier){
 const audio=typeof AC!=='undefined'?AC:null,options=typeof settings!=='undefined'?settings:{};if(!audio||audio.state!=='running'||options.combatSound===false||typeof muted!=='undefined'&&muted)return;
 const volume=Math.max(0,Math.min(100,Number(options.combatVolume??45)))/100;if(!volume)return;
 for(const [i,f]of (tier>=3?[523.25,659.25,783.99,1046.5]:[659.25,987.77]).entries()){const o=audio.createOscillator(),g=audio.createGain(),at=audio.currentTime+i*.085;o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(.07*volume,at+.02);g.gain.exponentialRampToValueAtTime(.0001,at+.5);o.connect(g);g.connect(typeof sfx!=='undefined'&&sfx?sfx:master);o.start(at);o.stop(at+.55);o.onended=()=>{o.disconnect();g.disconnect();};}
}
function giftCelebrationFrame(now){
 const c=giftCelebrationCanvas.getContext('2d');c.clearRect(0,0,1080,1920);
 if(giftCelebrationCurrent&&now-giftCelebrationCurrent.start>=GIFT_CELEBRATION_THEMES[giftCelebrationCurrent.tier].duration)giftCelebrationCurrent=null;
 if(!giftCelebrationCurrent&&giftCelebrationQueue.length){giftCelebrationCurrent={...giftCelebrationQueue.shift(),start:now};giftCelebrationChime(giftCelebrationCurrent.tier);}
 if(giftCelebrationCurrent){const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;drawGiftCelebration(c,giftCelebrationCurrent,now,giftCelebrationTarget(giftCelebrationCurrent),reduced,giftCelebrationBannerY());}
 if(giftCelebrationCurrent||giftCelebrationQueue.length)requestAnimationFrame(giftCelebrationFrame);else giftCelebrationRunning=false;
}
