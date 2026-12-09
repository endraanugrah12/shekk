// Lục Đại Linh Trang: stat-only, shared by browser and server.
(()=>{
 const items=Object.freeze([
 {id:'ngocboi',name:'Ngọc Bội',color:'#83e7ac'}, {id:'linhgioi',name:'Linh Giới',color:'#d4a5ff'}, {id:'hothanphu',name:'Hộ Thân Phù',color:'#ffab88'}, {id:'thienthu',name:'Thiên Thư',color:'#8ed8ff'}, {id:'linhhon',name:'Linh Hồn Thạch',color:'#bfadff'}, {id:'thienmenh',name:'Thiên Mệnh Ấn',color:'#ffda85'}]);
 const costs=Object.freeze([0,170,340,680,1020,1700,2550,3740,5440,7650,11050]);
 const integer=(v,max)=>Number.isFinite(Number(v))?Math.max(0,Math.min(max,Math.floor(Number(v)))):0;
 const normalize=s=>Object.fromEntries(items.map(i=>[i.id,integer(s?.[i.id],10)]));
 const bonuses=p=>{const s=normalize(p?.linhTrang);return {attack:s.ngocboi*200+s.thienmenh*300,hp:s.ngocboi*2000+s.linhhon*3000+s.thienmenh*3000,defense:s.hothanphu*100,critChance:s.linhgioi*.01,critDamage:s.linhgioi*.025,damageReduction:s.hothanphu*.005,tuviPct:s.thienthu*.02,healEfficiency:s.linhhon*.005,dodge:s.thienmenh*.005,attackSpeed:s.thienmenh*.005};};
 const parse=text=>{const t=String(text||'').trim().toLowerCase().replace(/[.!。！]+$/,'').trim();if(/^#?linhtrang$/.test(t))return {view:true};const m=/^#?(?:nang)?(ngocboi|linhgioi|hothanphu|thienthu|linhhon|thienmenh)(?:\s+(max))?$/.exec(t);return m?{id:m[1],max:!!m[2]}:null;};
 function plan(state,dust,cmd){const s=normalize(state),id=cmd?.id,item=items.find(i=>i.id===id);if(!item||!Number.isFinite(dust)||dust<0)return {ok:false,message:'Lệnh không hợp lệ.'};let level=s[id],cost=0;if(level===10)return {ok:false,message:item.name+' đã MAX 10★.'};while(level<10&&dust>=cost+costs[level+1]){cost+=costs[++level];if(!cmd.max)break;}if(!cost)return {ok:false,message:item.name+' cần '+costs[level+1].toLocaleString('vi-VN')+' LT.'};s[id]=level;return {ok:true,state:s,dust:dust-cost,cost,message:item.name+' '+level+'/10★ · -'+cost.toLocaleString('vi-VN')+' LT'};}
 // integer hundredths carry: exact 2 percentage points per star, no compounding.
 const carry=p=>integer(p?.linhTrangTuviCarry,99);
 function grant(p,amount){const base=integer(amount,Number.MAX_SAFE_INTEGER-100000000),before=integer(p.tuvi,Number.MAX_SAFE_INTEGER-100000000),star=p.demo||p.bot?0:integer(p.linhTrang?.thienthu,10);if(!base)return 0;const pct=star*2+(p.demo||p.bot?0:integer(p.daoLu?.tuviPct,50)),whole=Math.floor(base/100)*pct,rem=(base%100)*pct+carry(p),extra=whole+Math.floor(rem/100);p.linhTrangTuviCarry=rem%100;const room=Number.MAX_SAFE_INTEGER-100000000-before,gain=base>=room?room:base+Math.min(extra,room-base);p.tuvi=before+gain;return gain;}
 function combatPB(p,pb){const b=bonuses(p);return {...pb,dodge:Math.max(0,Math.min(.5,(pb.dodge||0)+b.dodge)),damageReduction:Math.max(0,Math.min(.5,(pb.damageReduction||0)+b.damageReduction)),attackSpeed:Math.max(0,Math.min(1,(pb.attackSpeed||0)+b.attackSpeed))};}
 function pet(p,b){return {...b,healPct:(b.healPct||0)*(1+bonuses(p).healEfficiency)};}
 const details=(id,n)=>{const fmt=v=>Number(v.toFixed(2)).toLocaleString('vi-VN');return ({ngocboi:['Công +'+fmt(n*200),'HP +'+fmt(n*2000)],linhgioi:['Bạo kích +'+fmt(n)+'%','ST bạo +'+fmt(n*2.5)+'%'],hothanphu:['Thủ +'+fmt(n*100),'Giảm ST +'+fmt(n*.5)+'%'],thienthu:['Tu vi nhận +'+fmt(n*2)+'%'],linhhon:['HP +'+fmt(n*3000),'Hiệu quả hồi +'+fmt(n*.5)+'%'],thienmenh:['Công +'+fmt(n*300)+' · HP +'+fmt(n*3000),'Né +'+fmt(n*.5)+'% · Tốc +'+fmt(n*.5)+'%']})[id]||[];};
 const bonusStones=(p,amount)=>{const base=integer(amount,1000000000);return Math.min(1000000000,base+Math.floor(base*(p?.demo||p?.bot?0:integer(p?.daoLu?.stonePct,20))/100));};
 globalThis.SECT_LINH_TRANG=Object.freeze({items,costs,normalize,bonuses,parse,plan,grant,carry,bonusStones,combatPB,pet,details});
})();
