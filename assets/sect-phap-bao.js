// Pháp Bảo Tiến Hóa 12 bậc · game-wide shared stat source.
// A missing tier means no artifact (bots and legacy isolated stat tests).
(()=>{
 const names=["Thanh Linh Kiếm", "Cửu Long Thần Ấn", "Hỗn Độn Chung", "Cửu Diệp Tiên Liên", "Hàn Băng Thần Cung", "Huyết Ma Châu", "Linh Lung Bảo Tháp", "Tử Tiêu Lôi Châu", "Thái Hư Thần Kính", "Nhật Nguyệt Thần Luân", "Thiên Đạo Cổ Quyển", "Hỗn Nguyên Vô Cực Luân"];
 const upgradeCosts=[0, 0, 100, 250, 500, 900, 1500, 2500, 4000, 6500, 10000, 16000, 25000];
 const unlocks=["Công +3%", "Máu +3%", "Bạo kích +2%", "Phòng thủ +3%", "Tốc đánh +3%", "Hút máu +3%", "Sát thương Boss +4%", "Xuyên giáp +3%", "Né tránh +3%", "Sát thương bạo kích +5%", "Giảm sát thương +5%", "Sát thương kỹ năng +10%"];
 const tierOf=player=>{const n=Number(player?.phapBaoTier);return Number.isFinite(n)?Math.max(0,Math.min(12,Math.floor(n))):0;};
 const bonuses=player=>{
   const tier=tierOf(player);return Object.freeze({tier,name:names[tier-1]||'',attackPct:tier*.03,
     hpPct:tier>=2?.03:0,critChance:tier>=3?.02:0,defensePct:tier>=4?.03:0,
     attackSpeed:tier>=5?.03:0,lifesteal:tier>=6?.03:0,bossDamage:tier>=7?.04:0,
     armorPierce:tier>=8?.03:0,dodge:Math.min(.5,(tier>=9?.03:0)+(globalThis.SECT_HAOQUANG?.bonuses(player).dodge||0)),critDamage:tier>=10?.05:0,
     damageReduction:Math.min(.5,(tier>=11?.05:0)+(globalThis.SECT_HAOQUANG?.bonuses(player).damageReduction||0)),skillDamage:tier>=12?.10:0});
 };
 const nextCost=player=>upgradeCosts[tierOf(player)+1]||0;
 // A mutation is performed only after the caller validates the durable wallet.
 const upgrade=(player,personal)=>{
   if(!player||player.demo)return {ok:false,message:'Nhân vật thử nghiệm không nâng pháp bảo.'};
   const tier=tierOf(player);if(tier>=12)return {ok:false,message:'Pháp bảo đã đạt bậc 12 tối đa.'};
   const cost=upgradeCosts[tier+1];if(!personal||!Number.isFinite(personal.dust)||personal.dust<cost)
     return {ok:false,message:'Thiếu '+Math.max(0,cost-(personal?.dust||0)).toLocaleString('vi-VN')+' Linh Thạch. Cần '+cost.toLocaleString('vi-VN')+' Linh Thạch để lên bậc '+(tier+1)+'.'};
   personal.dust-=cost;player.phapBaoTier=tier+1;
   return {ok:true,tier:player.phapBaoTier,cost,balance:personal.dust,message:'Tiến hóa thành công: '+names[tier]+' · bậc '+(tier+1)+'!'};
 };
 const describe=player=>{const b=bonuses(player),n=b.tier;
   if(!n)return 'Chưa có pháp bảo.';
   const unlocked=unlocks.slice(0,n).join(' · ');
   return 'Pháp bảo '+n+'/12 · '+b.name+' · '+unlocked+'. '+(n<12?'Nâng tiếp: '+nextCost(player).toLocaleString('vi-VN')+' Linh Thạch.':'Đã đạt tối đa.');
 };
 globalThis.SECT_PHAP_BAO=Object.freeze({names:Object.freeze(names),upgradeCosts:Object.freeze(upgradeCosts),unlocks:Object.freeze(unlocks),tierOf,bonuses,nextCost,upgrade,describe});
})();
