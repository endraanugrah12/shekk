// Kỳ ngộ V13.11: compact, accessible, lightweight notice. Gameplay and reward logic unchanged.
const encounterNotices=[],encounterNoticeKeys=new Set();let encounterNoticeBusy=false;
const encounterNoticeStyle=document.createElement('style');encounterNoticeStyle.textContent=`
#encounterNotice{--encounter-color:#e1b5ff;position:absolute;z-index:160;left:50%;top:9%;width:min(72%,640px);max-width:calc(100% - 28px);transform:translateX(-50%);box-sizing:border-box;padding:13px 18px 14px;text-align:center;color:#fff7e9;background:linear-gradient(145deg,#101b2ff5,#1c1229f5);border:1.5px solid var(--encounter-color);border-radius:17px;box-shadow:0 10px 28px #000a,0 0 17px color-mix(in srgb,var(--encounter-color) 20%,transparent);pointer-events:none;font-family:'TienMon VN',sans-serif;overflow:hidden}
#encounterNotice::before{content:'';position:absolute;inset:4px;border:1px solid #ffffff22;border-radius:12px;pointer-events:none}
#encounterNotice::after{content:'';position:absolute;height:2px;left:14%;right:14%;top:0;background:linear-gradient(90deg,transparent,var(--encounter-color),transparent);pointer-events:none}
#encounterNotice[hidden]{display:none}
#encounterNotice .en-top{font-size:13px;letter-spacing:2px;font-weight:800;color:var(--encounter-color);margin-bottom:5px}
#encounterNotice .en-heading{display:flex;gap:10px;align-items:center;justify-content:center;min-width:0}
#encounterNotice .en-symbol{display:grid;place-items:center;flex:none;width:43px;height:43px;border-radius:13px;font-size:27px;color:var(--encounter-color);border:1px solid var(--encounter-color);background:#03080d80}
#encounterNotice .en-title{text-align:left;min-width:0}
#encounterNotice h2{font-size:22px;line-height:1.18;margin:0;color:#fff4d8;font-weight:850;text-wrap:balance}
#encounterNotice .en-grade{font-size:12px;margin-top:4px;color:var(--encounter-color);font-weight:800;letter-spacing:.5px}
#encounterNotice .encounter-player{font-size:19px;font-weight:850;margin-top:7px;overflow-wrap:anywhere}
#encounterNotice p{font-size:14px;line-height:1.4;margin:5px 0 8px;color:#dce7f0;max-height:45px;overflow:hidden}
#encounterNotice .en-rewards{display:flex;gap:7px;justify-content:center;flex-wrap:wrap}
#encounterNotice .en-reward{border:1px solid #e6bc665c;background:#141d2ccc;color:#ffe5a0;border-radius:9px;padding:5px 10px;font-size:16px;font-weight:900}
#encounterNotice footer{font-size:12px;color:#bdccd9;margin-top:9px}
#encounterNotice .en-progress{position:absolute;bottom:0;left:0;width:100%;height:3px;background:var(--encounter-color);transform-origin:left}
@media(prefers-reduced-motion:no-preference){#encounterNotice:not([hidden]){animation:encounterReveal .32s ease-out}#encounterNotice:not([hidden]) .en-progress{animation:encounterTime 5s linear forwards}@keyframes encounterReveal{from{opacity:0;translate:0 10px}to{opacity:1;translate:0 0}}@keyframes encounterTime{from{transform:scaleX(1)}to{transform:scaleX(0)}}}
@media(max-width:580px){#encounterNotice{width:94%;top:7%;padding:10px 13px}#encounterNotice h2{font-size:18px}#encounterNotice .en-symbol{width:36px;height:36px;font-size:23px}#encounterNotice .en-reward{font-size:13px}}
`;document.head.append(encounterNoticeStyle);
const encounterNotice=document.createElement('section');encounterNotice.id='encounterNotice';encounterNotice.hidden=true;encounterNotice.setAttribute('role','status');encounterNotice.setAttribute('aria-live','polite');document.body.append(encounterNotice);
function queueFortuitousEncounter(event){
 if(!event?.key||encounterNoticeKeys.has(event.key))return;
 startEncounterActorEffect(event);encounterNoticeKeys.add(event.key);if(encounterNoticeKeys.size>100)encounterNoticeKeys.delete(encounterNoticeKeys.values().next().value);
 if(encounterNotices.length>=4)encounterNotices.shift();encounterNotices.push({...event,expiresAt:Date.now()+20000});showNextFortuitousEncounter();
}
function showNextFortuitousEncounter(){
 if(encounterNoticeBusy)return;let event;while(encounterNotices.length){const next=encounterNotices.shift();if(next.expiresAt>Date.now()){event=next;break;}}if(!event)return;
 encounterNoticeBusy=true;encounterNotice.replaceChildren();
 const grade=event.grade?.id||'lam';const colors={lam:'#80e9ff',tim:'#d7a0ff',vang:'#ffe071'};
 encounterNotice.style.setProperty('--encounter-color',colors[grade]||'#80e9ff');
 const element=(parent,tag,text,cls)=>{const el=document.createElement(tag);el.textContent=text;if(cls)el.className=cls;parent.append(el);return el;};
 element(encounterNotice,'div',event.preview?'✦ XEM THỬ KỲ NGỘ ✦':'✦ THIÊN CƠ BAN DUYÊN ✦','en-top');
 const heading=element(encounterNotice,'div','','en-heading');
 element(heading,'span',({spring:'♨',stones:'◆',manual:'▣'})[event.kind]||'✦','en-symbol');
 const content=element(heading,'div','','en-title');
 element(content,'h2',event.title||'Thiên cơ hé mở');
 element(content,'div',(event.grade?.quality||'Lam')+' · '+(event.grade?.name||'Thường'),'en-grade');
 element(encounterNotice,'div',event.name||'Đạo hữu','encounter-player');
 if(event.story)element(encounterNotice,'p',event.story);
 const rewards=element(encounterNotice,'div','','en-rewards');
 if(event.preview){element(rewards,'span','Xem thử · Không cộng thưởng','en-reward');}
 else{
  if(event.tuvi>0)element(rewards,'span','✧ +'+Number(event.tuvi).toLocaleString('vi-VN')+' tu vi','en-reward');
  if(event.stones>0)element(rewards,'span','◆ +'+Number(event.stones).toLocaleString('vi-VN')+' Linh Thạch','en-reward');
  if(!rewards.children.length)element(rewards,'span','Ví thưởng đã đạt giới hạn','en-reward');
 }
 element(encounterNotice,'footer',event.preview?'Bản xem trước · Tự đóng sau 5 giây':'Đã nhận thưởng · Cơ duyên sử dụng: '+(Number(event.fortuneSpent)||0));
 element(encounterNotice,'div','','en-progress');encounterNotice.hidden=false;
 setTimeout(()=>{encounterNotice.hidden=true;encounterNoticeBusy=false;showNextFortuitousEncounter();},5000);
}
