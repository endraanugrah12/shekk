// Linh Sủng Hộ Mệnh V1: same formula on Node and browser; no paid-gift dependency.
(()=>{
 const names=['Thanh Linh Hồ','Ngọc Liên Thỏ','Bích Lộc Linh Thú','Thiên Vũ Tiên Hạc','Huyền Vũ Linh Quy','Cửu Thiên Thánh Long'];
 const hpByPet=[0,.03,.05,.07,.09,.12,.15];
 const healByPet=[0,.03,.04,.05,.06,.07,.08];
 const starHp=[0,0,.01,.02,.03,.04,.05,.06,.07,.08];
 const starHeal=[0,0,.002,.004,.006,.008,.010,.012,.014,.020];
 const prices=[0,0,120,250,450,800,1300,2100,3300,5000];
 const unlockPrices=[0,0,2500,5000,9000,15000,24000];
 const petOf=p=>{const n=Math.floor(Number(p?.linhSungId)||1);return n>=1&&n<=6?n:1;};
 const starOf=p=>{const n=Math.floor(Number(p?.linhSungStar)||1);return n>=1&&n<=9?n:1;};
 const bonuses=p=>{const id=petOf(p),star=starOf(p);return {id,star,name:names[id-1],hpPct:Math.min(.20,hpByPet[id]+starHp[star]),healPct:Math.min(.10,healByPet[id]+starHeal[star]),cooldownMs:30000};};
 const nextCost=p=>prices[starOf(p)+1]||0;
 const upgrade=(p,w,max=false)=>{if(!p||p.demo||p.bot)return {ok:false,message:'Nhân vật thử nghiệm không thể nâng Linh Sủng.'};const star=starOf(p);if(star>=9)return {ok:false,message:'Linh Sủng đã đạt 9★.'};const cost=nextCost(p);if(!w||!Number.isFinite(w.dust)||w.dust<cost)return {ok:false,message:'Cần '+cost.toLocaleString('vi-VN')+' Linh Thạch.'};let target=star,total=0;do{total+=prices[++target];}while(max&&target<9&&w.dust>=total+prices[target+1]);w.dust-=total;p.linhSungStar=target;return {ok:true,cost:total,message:'Nâng '+star+'★ → '+target+'★ · '+names[petOf(p)-1]};};
 const unlock=(p,id,w)=>{id=Math.floor(Number(id));if(!p||p.demo||p.bot||id<2||id>6)return {ok:false,message:'Không thể mở khóa linh sủng này.'};if(!Array.isArray(p.linhSungOwned))p.linhSungOwned=[1];if(p.linhSungOwned.includes(id))return {ok:false,message:'Đã sở hữu '+names[id-1]+'.'};const cost=unlockPrices[id];if(!w||!Number.isFinite(w.dust)||w.dust<cost)return {ok:false,message:'Mở '+names[id-1]+' cần '+cost.toLocaleString('vi-VN')+' Linh Thạch.'};w.dust-=cost;p.linhSungOwned=[...p.linhSungOwned,id];p.linhSungId=id;return {ok:true,cost,message:'Đã mở và trang bị '+names[id-1]+'.'};};
 const choose=(p,id)=>{id=Math.floor(Number(id));if(!p||p.demo||p.bot||id<1||id>6)return {ok:false,message:'Linh Sủng không hợp lệ.'};if(!Array.isArray(p.linhSungOwned)||!p.linhSungOwned.includes(id))return {ok:false,message:'Chưa mở khóa '+names[id-1]+'.'};p.linhSungId=id;return {ok:true,message:'Đã trang bị '+names[id-1]+'.'};};
 function heal(f,now=Date.now()){const b=f?.stats?.linhSung||f?.linhSung;if(!b||!Number.isFinite(f.hp)||!Number.isFinite(f.maxHp)||f.hp<=0||f.hp>=f.maxHp*.6||now<(f.linhSungReadyAt||0))return 0;const amount=Math.min(f.maxHp-f.hp,Math.max(1,Math.round(f.maxHp*b.healPct)));if(amount<=0)return 0;f.hp+=amount;f.linhSungReadyAt=now+30000;f.lastLinhSungHeal=amount;f.lastLinhSungHealAt=now;f.lastHeal=amount;f.lastHealAt=now;f.healingDone=(f.healingDone||0)+amount;return amount;}
 function describe(p){const b=bonuses(p);return b.name+' '+b.star+'/9★ · HP +'+Math.round(b.hpPct*100)+'% · Hồi '+(b.healPct*100).toFixed(1).replace('.0','')+'% HP khi HP dưới 60% · Hồi chiêu 30s'+(b.star<9?' · Nâng tiếp '+nextCost(p).toLocaleString('vi-VN')+' Linh Thạch.':'.');}
 globalThis.SECT_LINH_SUNG=Object.freeze({names:Object.freeze(names),bonuses,petOf,starOf,nextCost,upgrade,unlock,unlockPrices:Object.freeze(unlockPrices),choose,heal,describe,prices:Object.freeze(prices)});
})();
