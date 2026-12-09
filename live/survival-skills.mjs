// Class abilities reuse each fighter's captured, full-power character stats.
export const SURVIVAL_SKILLS=Object.freeze({
 kiemtu:Object.freeze({id:'kiemtu',name:'Vạn Kiếm Quy Tông',color:'#8adfff',icon:'K',cooldownMs:10000,multiplier:1.6}),
 tientu:Object.freeze({id:'tientu',name:'Thiên Liên Đại Trận',color:'#ffe19b',icon:'T',cooldownMs:12000,multiplier:1,healRatio:.15,shieldRatio:.2,shieldMs:3000}),
 matu:Object.freeze({id:'matu',name:'Huyết Ngục Tỏa Hồn',color:'#de9eff',icon:'M',cooldownMs:10000,multiplier:1.6,drainRatio:.35,drainCapRatio:.15}),
 yeutu:Object.freeze({id:'yeutu',name:'Cửu Vĩ Thiên Hỏa',color:'#ffad80',icon:'Y',cooldownMs:12000,multiplier:1.35,splashMultiplier:.75})
});
export const classSkill=skin=>SURVIVAL_SKILLS[skin]||SURVIVAL_SKILLS.kiemtu;
export function skillTargets(caster,primary,alive){
 if(!primary)return [];const spec=classSkill(caster.skin),result=[{id:primary.id,x:primary.x,y:primary.y,multiplier:spec.multiplier}];
 const extras=alive.filter(q=>q.id!==caster.id&&q.id!==primary.id&&q.hp>0);
 if(spec.id==='kiemtu'){
  const dx=primary.x-caster.x,dy=primary.y-caster.y,len=Math.hypot(dx,dy);if(!len)return result;
  const along=q=>((q.x-caster.x)*dx+(q.y-caster.y)*dy)/len,side=q=>Math.abs((q.x-caster.x)*dy-(q.y-caster.y)*dx)/len;
  extras.filter(q=>along(q)>len+10&&along(q)<=280&&side(q)<=38).sort((a,b)=>along(a)-along(b)||String(a.id).localeCompare(String(b.id))).slice(0,2).forEach(q=>result.push({id:q.id,x:q.x,y:q.y,multiplier:spec.multiplier}));
 }else if(spec.id==='yeutu'){
  const dist=q=>Math.hypot(q.x-primary.x,q.y-primary.y);
  extras.filter(q=>dist(q)<=105).sort((a,b)=>dist(a)-dist(b)||String(a.id).localeCompare(String(b.id))).slice(0,3).forEach(q=>result.push({id:q.id,x:q.x,y:q.y,multiplier:spec.splashMultiplier}));
 }
 return result;
}
