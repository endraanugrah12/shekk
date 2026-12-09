// CẨM NANG TIÊN MÔN · hướng dẫn 8 giây, không ảnh hưởng logic game.
// Hai trang: nâng cấp/trang bị và tu luyện/sự kiện; chỉ dùng lệnh đã kiểm tra trong server.
const CULTIVATION_HANDBOOK_PAGES=[
 {title:'NÂNG CẤP & TRANG BỊ',groups:[
  {title:'PHÁP BẢO · TRẬN PHÁP',rows:[['#phapbao','Xem pháp bảo'],['#nangphapbao [max]','Nâng pháp bảo bằng Linh Thạch'],['#tranphap','Xem trận pháp 1–9★'],['#nangtranphap [max]','Nâng trận pháp bằng Linh Thạch']]},
  {title:'LINH SỦNG · TRANG BỊ',rows:[['#linhsung','Xem linh sủng đang dùng'],['#nanglinhsung [max]','Nâng 1–9★ / max bằng LT'],['#danhsachlinhsung','Xem bộ sưu tập 6 linh sủng'],['#mosung2 … #mosung6','Mở khóa bằng Linh Thạch'],['#sung1 … #sung6','Trang bị linh sủng đã sở hữu']]}
 ],note:'Hào Quang: #haoquang · #nanghaoquang [max] · #batquang · #tatquang · #tophaoquang'},
 {title:'TU LUYỆN & SỰ KIỆN',groups:[
  {title:'TU LUYỆN · NHIỆM VỤ',rows:[['tuluyen','Vào sân tu luyện'],['thongtin','Xem bảng thông tin nhân vật'],['#diemdanh','Nhận lượt quay miễn phí mỗi ngày'],['#homdo','Xem kho đồ'],['#nhiemvu','Xem nhiệm vụ ngày'],['#nhiemvu tuan','Xem nhiệm vụ tuần'],['#phangiai','Xem trước phân giải'],['#phangiai xacnhan','Xác nhận phân giải']]},
  {title:'SỰ KIỆN · HOẠT ĐỘNG',rows:[['#boss','Đăng ký đánh Boss'],['#pk','Đăng ký Luận Võ'],['#loandau','Đăng ký Sinh Tồn'],['#ren','Vào Thần Binh Các'],['#doidoi hiem','Đổi rương hiếm bằng Linh Thạch'],['xemtoi','Tìm vị trí nhân vật']]}
 ],note:'Đạo lữ: #ketduyen @tên · #dongyduyen · #daolu · #songtu · #topdaolu · #giaiduyen xacnhan'}
];
const cultivationHandbookQueue=[];
let cultivationHandbookCurrent=null, cultivationHandbookToken=0, cultivationHandbookTimer=0;
const handbookBox=document.createElement('section');handbookBox.id='cultivationHandbook';handbookBox.hidden=true;
handbookBox.setAttribute('aria-live','polite');handbookBox.setAttribute('aria-label','Cẩm nang các lệnh Tiên Môn');
document.getElementById('stage').append(handbookBox);
const handbookCss=document.createElement('style');handbookCss.textContent=`
#cultivationHandbook{position:absolute;left:70px;top:360px;width:940px;min-height:640px;box-sizing:border-box;z-index:130;pointer-events:none;padding:24px 28px 20px;border:3px solid #d4a95e;border-radius:20px;background:linear-gradient(150deg,rgba(16,23,39,.98),rgba(22,13,30,.98));box-shadow:0 15px 60px #000d,inset 0 0 0 1px #fff2bb1a;color:#fff4dd;font:600 23px/1.3 'TienMon VN',sans-serif}
#cultivationHandbook[hidden]{display:none!important}
#cultivationHandbook .hb-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;border-bottom:2px solid #d4a95e77;padding-bottom:10px;margin-bottom:14px}
#cultivationHandbook .hb-head strong{font-size:38px;color:#ffe1a0}
#cultivationHandbook .hb-head span{font-size:20px;color:#b7e2e7}
#cultivationHandbook .hb-title{font-size:29px;color:#e3bfff;text-align:center;margin:0 0 15px}
#cultivationHandbook .hb-grid{display:grid;grid-template-columns:1fr 1fr;gap:18px;align-items:start}
#cultivationHandbook .hb-group{min-width:0;background:#0e1725;border:1px solid #7c7090;border-radius:12px;padding:13px 14px}
#cultivationHandbook .hb-group h3{font-size:22px;color:#9ee2c9;margin:0 0 10px}
#cultivationHandbook .hb-entry{border-top:1px solid #ffffff19;padding:7px 0;display:flex;flex-direction:column;gap:3px}
#cultivationHandbook .hb-entry b{font-size:21px;color:#ffd18a;overflow-wrap:anywhere}
#cultivationHandbook .hb-entry span{font-size:19px;color:#eff5ff;line-height:1.25}
#cultivationHandbook .hb-note{font-size:19px;color:#cceacb;text-align:center;border-top:1px solid #d4a95e55;margin-top:13px;padding-top:12px}
#cultivationHandbook .hb-foot{text-align:center;color:#f2c976;font-size:20px;margin-top:10px}
#stage.luan-vo-active #cultivationHandbook,#stage.faction-active #cultivationHandbook,#stage.survival-active #cultivationHandbook{visibility:visible!important}
body.sect-in-combat #stage > #cultivationHandbook{display:block!important}
`;document.head.append(handbookCss);
function renderCultivationHandbook(){
 const active=cultivationHandbookCurrent;if(!active)return;
 const page=CULTIVATION_HANDBOOK_PAGES[Date.now()-active.startedAt<4000?0:1];
 const node=(tag,text,cls)=>{const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n;};
 handbookBox.replaceChildren();
 const head=node('div','','hb-head');head.append(node('strong','✦ CẨM NANG TIÊN MÔN'),node('span',active.name+' · '+(page===CULTIVATION_HANDBOOK_PAGES[0]?'1 / 2':'2 / 2')));
 handbookBox.append(head,node('h2',page.title,'hb-title'));
 const grid=node('div','','hb-grid');for(const group of page.groups){const panel=node('div','','hb-group');panel.append(node('h3',group.title));for(const [command,desc] of group.rows){const entry=node('div','','hb-entry');entry.append(node('b',command),node('span',desc));panel.append(entry);}grid.append(panel);}
 handbookBox.append(grid,node('div',page.note,'hb-note'),node('div','Tự đóng sau '+Math.max(0,Math.ceil((active.until-Date.now())/1000))+' giây','hb-foot'));
}
function nextCultivationHandbook(){clearInterval(cultivationHandbookTimer);cultivationHandbookCurrent=cultivationHandbookQueue.shift()||null;if(!cultivationHandbookCurrent){handbookBox.hidden=true;return;}
 cultivationHandbookCurrent.startedAt=Date.now();cultivationHandbookCurrent.until=Date.now()+8000;handbookBox.hidden=false;renderCultivationHandbook();
 cultivationHandbookTimer=setInterval(()=>{if(!cultivationHandbookCurrent)return;if(Date.now()>=cultivationHandbookCurrent.until){nextCultivationHandbook();return;}renderCultivationHandbook();},500);
}
function showCultivationHandbook(event){const name=String(event?.name||'Đạo hữu').slice(0,18);if(cultivationHandbookCurrent?.name===name||cultivationHandbookQueue.some(x=>x.name===name))return;if(cultivationHandbookQueue.length>=3)return;
 cultivationHandbookQueue.push({name});if(!cultivationHandbookCurrent)nextCultivationHandbook();
}
