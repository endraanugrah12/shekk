// Damage UI only: never calculates a new critical hit.
function drawSectCritBadge(c,damage,x,y,size=17){
 const value=Math.max(0,Math.round(Number(damage)||0));if(!value)return;
 const text='BẠO KÍCH -'+value.toLocaleString('vi-VN');size=Math.round(size*1.2);
 c.save();c.textAlign='center';c.textBaseline='middle';c.font='900 '+size+'px "TienMon VN",sans-serif';
 const w=Math.min(420,c.measureText(text).width+22),h=size+17;
 c.fillStyle='rgba(2,2,6,.92)';c.strokeStyle='#f04444';c.lineWidth=1.5;
 c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,7);c.fill();c.stroke();
 c.fillStyle='#ff6767';c.shadowBlur=0;c.strokeStyle='#08090e';c.lineWidth=3;c.strokeText(text,x,y,Math.max(5,w-12));c.fillText(text,x,y,Math.max(5,w-12));c.restore();
}
