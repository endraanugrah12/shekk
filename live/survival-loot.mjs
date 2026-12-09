export const LOOT_SPECS=Object.freeze({heal:Object.freeze({name:'Linh Dược',color:'#91f5b7',ratio:.25}),shield:Object.freeze({name:'Hộ Thân Phù',color:'#8ddcff',ratio:.2,durationMs:6000}),speed:Object.freeze({name:'Phong Hành Phù',color:'#ffe29a',durationMs:8000,multiplier:1.25})});
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function lootUseful(p,item,now){if(p.hp<=0||p.reviveAt||now-(p.lastPickupAt??-Infinity)<1500)return false;return item.type==='heal'?p.hp<p.maxHp:item.type==='shield'?(p.shield||0)<p.maxHp*.2||(p.shieldUntil||0)-now<2000:(p.speedUntil||0)-now<2000;}
export function choosePickup(p,items,radius,now){let best=null,score=-Infinity;for(const item of items){const d=dist(p,item);if(d>160||Math.hypot(item.x,item.y)>radius-25||item.expiresAt-now<Math.ceil(d/55)*1000||!lootUseful(p,item,now))continue;if(item.type==='heal'&&p.hp/p.maxHp>.75)continue;const value=(item.type==='heal'?150*(1-p.hp/p.maxHp):item.type==='shield'?50:30)-d*.2;if(value>score){score=value;best=item;}}return best;}
export class SurvivalLoot{
 constructor(random=Math.random){this.random=random;this.reset(0,false);}
 reset(now,enabled){this.enabled=!!enabled;this.items=[];this.events=[];this.seq=0;this.nextSpawnAt=now+8000;}
 spawn(now,radius,count=1,origin=null){if(!this.enabled)return;const safe=Math.max(0,radius-30);for(let i=0;i<count&&this.items.length<8;i++){const id=++this.seq,type=['heal','shield','speed'][(id-1)%3];let x,y;
  if(origin){const len=Math.hypot(origin.x,origin.y),scale=len>safe&&len?safe/len:1;x=origin.x*scale;y=origin.y*scale;}
  else{let best=null;for(let k=0;k<8;k++){const angle=(id+k)*2.3999632297+this.random()*.5,r=Math.sqrt(.15+this.random()*.7)*safe,point={x:Math.cos(angle)*r,y:Math.sin(angle)*r},spacing=this.items.length?Math.min(...this.items.map(v=>dist(point,v))):1000;if(!best||spacing>best.spacing)best={...point,spacing};}x=best.x;y=best.y;}
  this.items.push({id:'loot_'+id,type,x,y,bornAt:now,expiresAt:now+20000});
 }}
 tick(now,radius){this.items=this.items.filter(v=>v.expiresAt>now&&Math.hypot(v.x,v.y)<=radius-8);if(this.enabled&&now>=this.nextSpawnAt){this.spawn(now,radius,3);this.nextSpawnAt=now+8000;}}
 collect(players,now){if(!this.enabled)return [];const candidates=[];for(const item of this.items)for(const p of players)if(item.expiresAt>now&&dist(p,item)<=28&&lootUseful(p,item,now))candidates.push({p,item,d:dist(p,item)});candidates.sort((a,b)=>a.d-b.d||a.item.id.localeCompare(b.item.id)||String(a.p.id).localeCompare(String(b.p.id)));const used=new Set(),events=[];
  for(const {p,item}of candidates){if(used.has(item.id)||!lootUseful(p,item,now))continue;let amount=0;if(item.type==='heal'){amount=Math.min(p.maxHp-p.hp,Math.round(p.maxHp*.25));p.hp+=amount;p.healingDone=(p.healingDone||0)+amount;p.lastHeal=amount;p.lastHealAt=now;}
   else if(item.type==='shield'){const shield=Math.round(p.maxHp*.2);amount=Math.max(0,shield-(p.shield||0));p.shieldGranted=(p.shieldGranted||0)+amount;p.shield=Math.max(p.shield||0,shield);p.shieldUntil=Math.max(p.shieldUntil||0,now+6000);}
   else p.speedUntil=now+8000;
   p.pickupsCollected=(p.pickupsCollected||0)+1;p.lastPickupAt=now;p.lastPickupType=item.type;p.lastPickupLabel=item.type==='heal'?'+'+amount+' HP':item.type==='shield'?'Hộ Thân +6s':'Tăng tốc +8s';used.add(item.id);events.push({id:item.id,playerId:p.id,name:p.name,type:item.type,amount,at:now});
  }
  this.items=this.items.filter(v=>!used.has(v.id));this.events.push(...events);this.events=this.events.slice(-12);return events;
 }
 onDefeat(death,now,radius){if(!this.enabled)return;if(death.killer&&this.random()<.25)this.spawn(now,radius,1,death);}
 snapshot(){return {enabled:this.enabled,items:this.items.map(v=>({...v})),events:this.events.map(v=>({...v})),nextSpawnAt:this.nextSpawnAt};}
}
