// Shared server/browser cultivation wings; one new wing every two realms, including five new wings from realms 41–50.
(()=>{
 const thresholds=Object.freeze([40000,160000,360000,640000,1000000,1440000,1960000,2560000,3240000,4000000,4840000,5760000,6760000,7840000,9000000,10240000,11560000,12960000,14440000,16000000,17640000,19360000,21160000,23040000]);
 const bonuses=Object.freeze([0,100,200,300,400,500,600,700,850,1000,1150,1300,1500,1750,2000,2300,2600,2900,3250,3600,4000,4400,4850,5350,5900]);
 const level=value=>{const tv=Math.max(0,Number(value)||0);let n=0;while(n<thresholds.length&&tv>=thresholds[n])n++;return n;};
 const names=Object.freeze(['Băng Phách Thiên Dực','Thái Hư Kim Dực','Tử Tiêu Thần Dực','Cửu Thiên Phượng Dực','Hỗn Độn Sáng Thế Dực','Thái Sơ Thánh Dực','Vô Thượng Đạo Dực','Vĩnh Hằng Thần Dực','Bất Hủ Sáng Thế Dực','Vạn Đạo Chí Cao Dực']);
 const colors=Object.freeze(['#38bdf8','#eab308','#c084fc','#ef4444','#a6f9d1','#25b975','#2589ed','#b35ce8','#ed4141','#d6ac40']);
 const qualities=Object.freeze(['Thiên phẩm','Thánh phẩm','Thần phẩm','Đế phẩm','Chí Tôn','Chí Thánh','Đạo phẩm','Vĩnh Hằng','Bất Hủ','Chí Cao']);
 const meta=n=>n>=15&&n<=24?{name:names[n-15],color:colors[n-15],quality:qualities[n-15]}:null;
 // A small permanent-by-cultivation (derived, never saved) reward for each completed tier.
 // All 50 realms have 10 tiers; realm i begins at 10,000*i² tu vi (zero-based).
 // The last realm uses the 99,000 tu vi per tier and caps at tier 10.
 const TIER_ATTACK=2,TIER_HP=15;
 const tierProgress=value=>{
  const input=Number(value),tv=Number.isFinite(input)?Math.max(0,input):0;
  const realmIndex=Math.min(49,Math.floor(Math.sqrt(tv/10000)));
  const base=10000*realmIndex*realmIndex;
  const step=(realmIndex*2+1)*1000;
  const tier=Math.min(10,Math.floor((tv-base)/step)+1);
  const completed=realmIndex*10+tier-1;
  return {realmIndex,tier,completed};
 };
 const tierBonus=value=>{
  const info=tierProgress(value);
  return {...info,attack:info.completed*TIER_ATTACK,hp:info.completed*TIER_HP};
 };
 globalThis.SECT_TIER_BONUS=Object.freeze({attackPerTier:TIER_ATTACK,hpPerTier:TIER_HP,progress:tierProgress,bonus:tierBonus});
 const bonus=value=>bonuses[level(value)],titleBonus=()=>0;
 globalThis.SECT_WINGS=Object.freeze({level,bonus,meta,titleBonus,thresholds,bonuses,damage:(value,rank=0,interactionDamage=0)=>Math.max(25,Math.round(40+Math.sqrt(Math.max(0,Number(value)||0))))+bonus(value)});
})();
