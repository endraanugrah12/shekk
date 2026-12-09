// V13.23 shared aura rules. No effect for legacy level 0.
(()=>{
const names=['','Thanh Linh','Huyền Linh','Tử Linh','Kim Linh','Xích Viêm','Băng Phách','Thiên Lôi','Long Hồn','Hỗn Độn','Vô Cực Thần Quang'];
const attack=[0,300,600,975,1425,1950,2550,3300,4200,5250,6750],hp=[0,3000,6000,9750,14250,19500,25500,33000,42000,52500,67500],crit=[0,.005,.01,.015,.02,.025,.03,.04,.05,.06,.08],dodge=[0,.005,.01,.015,.02,.025,.03,.035,.04,.045,.05],stone=[0,10,20,40,60,100,150,220,300,450,600],dust=[0,500,1000,2000,3500,5000,8000,12000,18000,25000,40000];
const level=p=>Math.max(0,Math.min(10,Math.floor(Number(p?.auraLevel)||0))), balance=p=>Math.max(0,Math.min(1e9,Math.floor(Number(p?.auraStone)||0)));
const bonuses=p=>{const l=level(p);return {level:l,name:names[l],attack:attack[l],hp:hp[l],critChance:crit[l],dodge:dodge[l],attackPct:({5:.03,9:.06,10:.08})[l]||0,hpPct:l===8?.05:0,critDamage:l===7?.05:0,damageReduction:({3:.02,4:.03,6:.04,9:.05,10:.06})[l]||0,tuviPct:l===1?.01:l===2?.02:0};};
const grant=(p,n)=>{if(p&&!p.demo&&!p.bot)p.auraStone=Math.min(1e9,balance(p)+Math.max(0,Math.floor(n)||0));};
const upgrade=(p,w,max=false)=>{if(!p||p.demo||p.bot||!w||!Number.isFinite(w.dust))return 0;let n=0;while(level(p)<10){const i=level(p)+1;if(w.dust<dust[i])break;w.dust-=dust[i];p.auraLevel=i;n++;if(!max)break;}return n;};
const describe=p=>{const b=bonuses(p),l=b.level;return (l?`Hào Quang ${b.name} ${l}/10 · Công +${b.attack} · HP +${b.hp} · Bạo +${b.critChance*100}% · Né +${b.dodge*100}%`:'Chưa có Hào Quang')+(l<10?` · Nâng tiếp: ${dust[l+1].toLocaleString('vi-VN')} Linh Thạch`:' · Tối đa');};
globalThis.SECT_HAOQUANG={names,level,balance,bonuses,grant,upgrade,describe,stone,dust};
})();
