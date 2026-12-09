// Bảng lệnh gọn cho LIVE dọc 1080x1920: né khu vực tên nhân vật phía dưới.
// Chỉ thay đổi UI, không can thiệp lệnh hoặc xử lý chiến đấu.
const MAIN_HELP_PAGES = [
  {title:'Nhập môn & nhân vật',rows:[
    ['Thả tim / tuluyen','Vào sân tu luyện'],
    ['Tu luyện','Gia nhập sân'],
    ['#thongtin','Xem chỉ số'],
    ['#lt','Xem Linh Thạch'],
    ['#camnang','Xem toàn bộ lệnh nâng cấp']
  ],note:'Đổi phái: kiem tu · tien tu · ma tu · yeu tu'},
  {title:'Nhân vật & nhiệm vụ',rows:[
    ['#homdo','Xem kho đồ'],
    ['#diemdanh','Quay miễn phí 1 lần/ngày'],
    ['#nhiemvu','Nhiệm vụ ngày'],
    ['#nhiemvu tuan','Nhiệm vụ tuần'],
    ['#phangiai','Xem trước đồ trùng']
  ],note:'Hào quang: #haoquang · #camnang'},
  {title:'Phân giải & sự kiện',rows:[
    ['#phangiai xacnhan','Xác nhận trong 30s'],
    ['#doidoi hiem','Đổi rương Tím'],
    ['boss / #boss','Đánh boss Ma Uyên'],
    ['#pk','Vào Tiên Môn Luận Võ']
  ],note:'Đổi rương: Lam 60 · Tím 180 · Vàng 540 · Đỏ 1620 LT'},
  {title:'Sự kiện & quà tặng',rows:[
    ['#loandau','Vào Loạn Đấu Sinh Tồn'],
    ['#ren','Vào Thần Binh Các'],
    ['tiên / ma','Chọn phe khi điểm danh Tiên Ma'],
    ['Quà từ 30 xu','1 lượt quay trang bị']
  ],note:'99 xu: Tím · 199 xu: Vàng · 299 xu: Đỏ'},
  {title:'Tỉ Thí 1v1 · Xếp hạng PvP',rows:[
    ['#tithi @Tên','Thách đấu người chơi'],
    ['#chapnhan','Đồng ý Tỉ Thí'],
    ['#tuchoi','Từ chối lời mời'],
    ['#topvp','Xem Top 10 PvP']
  ],note:'#pvp · #camnang xem toàn bộ lệnh'}
];
const mainHelp=document.createElement('aside');
mainHelp.id='mainCommandGuide';
mainHelp.setAttribute('aria-label','Cách Tu Luyện — hướng dẫn lệnh cho người xem');
document.getElementById('stage').append(mainHelp);
const mainHelpStyle=document.createElement('style');
mainHelpStyle.textContent=`
#mainCommandGuide{position:absolute;z-index:5;box-sizing:border-box;left:4px;top:calc(25.5% + 12px);width:38%;height:238px;max-height:238px;overflow:hidden;padding:9px 10px 8px;border:2px solid #d8b66e;border-radius:9px;background:linear-gradient(145deg,#161c30f5,#0b1626f7);box-shadow:inset 0 0 0 1px #263249,0 4px 12px #060a1699;color:#f7f4ed;font-family:'TienMon VN',sans-serif;pointer-events:none;contain:layout paint}
#mainCommandGuide .help-heading{display:flex;align-items:center;justify-content:space-between;gap:6px;padding-bottom:5px;border-bottom:1px solid #bda16b50}
#mainCommandGuide strong{font-size:23px;letter-spacing:.3px;color:#fff0b2;line-height:1.15}
#mainCommandGuide .help-page{font-size:16px;color:#e4dccd;font-variant-numeric:tabular-nums}
#mainCommandGuide .help-topic{color:#9bd6df;font-size:19px;font-weight:800;margin:5px 0}
#mainCommandGuide dl{display:grid;grid-template-columns:minmax(0,1.04fr) minmax(0,1fr);gap:4px 6px;margin:0;align-items:center}
#mainCommandGuide dt{margin:0;color:#ffe0a0;font:800 17px/1.15 'TienMon VN',sans-serif;white-space:normal;overflow-wrap:anywhere}
#mainCommandGuide dd{margin:0;color:#f1f5fb;font-size:16px;line-height:1.15;white-space:normal;overflow-wrap:anywhere}
#mainCommandGuide .help-note{margin-top:5px;border-top:1px solid #94a1b177;padding-top:4px;font-size:13px;font-weight:700;color:#e5edf7;line-height:1.2}
#mainCommandGuide{display:flex;flex-direction:column}
#mainCommandGuide .help-heading{flex:none}
#mainCommandGuide .help-window{flex:1;min-height:0;overflow:hidden;position:relative}
#mainCommandGuide .help-slide{position:absolute;inset:0;overflow:hidden}
#mainCommandGuide .help-slide.enter{animation:helpSlideIn .55s ease both}
#mainCommandGuide .help-slide.leave{animation:helpSlideOut .55s ease both}
@keyframes helpSlideIn{from{transform:translateY(100%)}to{transform:translateY(0)}}
@keyframes helpSlideOut{from{transform:translateY(0)}to{transform:translateY(-100%)}}
@media(prefers-reduced-motion:reduce){#mainCommandGuide .help-slide{animation:none!important}}
`;document.head.append(mainHelpStyle);
let mainHelpPage=0;
const helpNode=(tag,value,cls)=>{const el=document.createElement(tag);if(value!==undefined)el.textContent=value;if(cls)el.className=cls;return el;};
const helpHeading=helpNode('div',undefined,'help-heading'),helpCounter=helpNode('span','1 / '+MAIN_HELP_PAGES.length,'help-page'),helpWindow=helpNode('div',undefined,'help-window');
helpHeading.append(helpNode('strong','✦ CÁCH TU LUYỆN'),helpCounter);mainHelp.append(helpHeading,helpWindow);
function buildMainHelp(page){
 const slide=helpNode('div',undefined,'help-slide'),list=helpNode('dl');
 for(const [command,description]of page.rows)list.append(helpNode('dt',command),helpNode('dd',description));
 slide.append(helpNode('div',page.title,'help-topic'),list,helpNode('div',page.note,'help-note'));return slide;
}
let helpCurrent=buildMainHelp(MAIN_HELP_PAGES[0]);helpWindow.append(helpCurrent);
setInterval(()=>{
 mainHelpPage=(mainHelpPage+1)%MAIN_HELP_PAGES.length;helpCounter.textContent=(mainHelpPage+1)+' / '+MAIN_HELP_PAGES.length;
 const outgoing=helpCurrent,incoming=buildMainHelp(MAIN_HELP_PAGES[mainHelpPage]);outgoing.className='help-slide leave';incoming.className='help-slide enter';
 helpWindow.replaceChildren(outgoing,incoming);helpCurrent=incoming;
 setTimeout(()=>{if(helpCurrent===incoming){helpWindow.replaceChildren(incoming);incoming.className='help-slide';}},600);
},9000);
