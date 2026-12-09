// Trận Pháp Trận Pháp 1–9★, nâng bằng Linh Thạch. Chỉ số là bonus tại cấp hiện tại, không cộng dồn các cấp.
(()=>{
 const crit=[0,.03,.06,.09,.12,.15,.18,.21,.25,.30];
 const speed=[0,.01,.02,.03,.04,.05,.06,.07,.08,.10];
 const costs=[0,0,100,250,500,900,1500,2500,4000,6000];
 const tierOf=p=>{const n=Number(p?.diHoaStar);return Number.isFinite(n)&&n>=1?Math.max(1,Math.min(9,Math.floor(n))):1;};
 const bonuses=p=>{const star=tierOf(p);return {star,critDamage:crit[star],attackSpeed:speed[star]};};
 const nextCost=p=>costs[tierOf(p)+1]||0;
 const upgrade=(p,wallet)=>{
  if(!p||p.demo)return {ok:false,message:'Nhân vật thử nghiệm không thể nâng Trận Pháp.'};
  const star=tierOf(p);if(star>=9)return {ok:false,message:'Trận Pháp đã đạt 9★ tối đa.'};
  const cost=costs[star+1];if(!wallet||!Number.isFinite(wallet.dust)||wallet.dust<cost)return {ok:false,message:'Cần '+cost.toLocaleString('vi-VN')+' Linh Thạch để nâng Trận Pháp lên '+(star+1)+'★.'};
  wallet.dust-=cost;p.diHoaStar=star+1;
  return {ok:true,star:p.diHoaStar,cost,message:'Trận Pháp lên '+p.diHoaStar+'★! Sát thương bạo +'+Math.round(crit[p.diHoaStar]*100)+'%, tốc đánh +'+Math.round(speed[p.diHoaStar]*100)+'%.'};
 };
 const describe=p=>{const b=bonuses(p);return 'Trận Pháp '+b.star+'/9★ · Sát thương bạo +'+Math.round(b.critDamage*100)+'% · Tốc đánh +'+Math.round(b.attackSpeed*100)+'%'+(b.star<9?' · Nâng tiếp '+nextCost(p).toLocaleString('vi-VN')+' Linh Thạch.':' · Đã tối đa.');};
 globalThis.SECT_DI_HOA=Object.freeze({tierOf,bonuses,nextCost,upgrade,describe,crit:Object.freeze(crit),speed:Object.freeze(speed),costs:Object.freeze(costs)});
})();
