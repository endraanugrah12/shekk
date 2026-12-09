import {classSkill,skillTargets} from './survival-skills.mjs';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const ratio=p=>p.hp/Math.max(1,p.maxHp);
const shieldAt=(p,now)=>p.shieldUntil>now?Math.max(0,p.shield||0):0;
export function expectedHit(caster,victim,multiplier=1){const raw=Math.round(Math.max(0,caster.stats?.attack||0)*multiplier),defense=Math.max(0,victim.stats?.defense||0);return Math.max(1,Math.round(raw*Math.max(.2,100/(100+defense))));}
function scoreTarget(p,q,alive,now){
 const normal=expectedHit(p,q),effective=q.hp+shieldAt(q,now),turns=effective/normal,spec=classSkill(p.skin),ready=p.skillReadyAt<=now+1000;
 let score=40-distance(p,q)*.22+(turns<=1?160:turns<=spec.multiplier?80:turns<=3?25:0);
 if(ready&&(spec.id==='kiemtu'||spec.id==='yeutu')){const hits=skillTargets(p,q,alive);score+=(hits.length-1)*(spec.id==='kiemtu'?60:65);}
 if(spec.id==='matu'&&ratio(p)<=.7){const actual=Math.max(0,Math.min(q.hp,expectedHit(p,q,spec.multiplier)-shieldAt(q,now))),heal=Math.min(p.maxHp-p.hp,p.maxHp*.15,actual*.35);score+=heal/p.maxHp*240;if(!actual)score-=75;}
 if(ratio(p)<.3&&expectedHit(q,p)>=p.hp)score-=25;
 return score;
}
export function chooseTacticalTarget(p,alive,now,maxRange=Infinity){
 const enemies=alive.filter(q=>q.id!==p.id&&q.hp>0&&!q.reviveAt&&distance(p,q)<=maxRange);if(!enemies.length)return null;
 const close=enemies.filter(q=>distance(p,q)<=260),pool=close.length?close:enemies;let best=null,bestScore=-Infinity;
 for(const q of pool){const score=scoreTarget(p,q,alive,now);if(score>bestScore||(score===bestScore&&String(q.id).localeCompare(String(best.id))<0)){best=q;bestScore=score;}}
 const held=pool.find(q=>q.id===p.target);if(held&&scoreTarget(p,held,alive,now)>=bestScore-18)return held;
 return best;
}
export function decideClassSkill(p,target,alive,now,timeLeft=Infinity){
 const no=reason=>({cast:false,reason}),yes=reason=>({cast:true,reason});
 if(p.hp<=0||p.reviveAt)return no('Chờ hồi sinh');if(now<p.skillReadyAt)return no('Hồi chiêu');
 const spec=classSkill(p.skin),hp=ratio(p),inRange=target&&target.hp>0&&!target.reviveAt&&distance(p,target)<=155;
 const threat=alive.filter(q=>q.id!==p.id&&q.hp>0&&distance(p,q)<=155&&(q.target===p.id||distance(p,q)<=120)).reduce((sum,q)=>sum+expectedHit(q,p),0);
 if(spec.id==='tientu')return hp<=.8||(hp<=.92&&threat>=p.maxHp*.15)?yes('Hồi máu và dựng khiên'):no('Giữ hồi máu');
 if(!inRange)return no('Chờ vào tầm');
 const normal=expectedHit(p,target),skill=expectedHit(p,target,spec.multiplier),effective=target.hp+shieldAt(target,now),hits=skillTargets(p,target,alive);
 if(spec.id==='matu'){
  const actual=Math.max(0,Math.min(target.hp,skill-shieldAt(target,now))),drain=Math.min(p.maxHp-p.hp,p.maxHp*.15,Math.floor(actual*.35));
  if(drain>0&&(hp<=.7||(hp<=.9&&threat>=p.maxHp*.15)))return yes('Hút máu khi yếu');
  if(effective>normal&&effective<=skill)return yes('Kết liễu');
  if(actual<=0)return no('Tránh hút vào khiên');
  if(effective<=normal)return no('Kết liễu bằng đòn thường');
  if(timeLeft<=5000||now-p.skillReadyAt>=5000)return yes('Dồn sát thương');
  return no('Giữ hút máu');
 }
 if(hits.length>=2)return yes(spec.id==='kiemtu'?'Xuyên '+hits.length+' mục tiêu':'Đánh lan '+hits.length+' mục tiêu');
 if(effective<=normal)return no('Kết liễu bằng đòn thường');
 if(effective<=skill)return yes('Kết liễu');
 if(hp<=.3||threat>=p.hp*.5||timeLeft<=5000||now-p.skillReadyAt>=3000)return yes('Dồn sát thương');
 return no(spec.id==='kiemtu'?'Chờ đường xuyên':'Chờ đám đông');
}
