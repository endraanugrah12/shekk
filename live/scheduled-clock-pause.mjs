// Freeze scheduled *start* clocks while another event occupies the arena.
// Active event deadlines are never frozen. Manual starts keep existing controls.
export class ScheduledClockPause {
 constructor(){this.busy=false;this.entries=new Map();}
 sync(now, activeKey, schedules){
  const active=!!activeKey;
  if(active){
   // Each idle event retains the remaining seconds it had when the arena became occupied.
   for(const {key,target,enabled} of schedules){
    if(key===activeKey||!enabled||!(target>0)){this.entries.delete(key);continue;}
    const previous=this.entries.get(key);
    if(!previous||previous.target!==target)this.entries.set(key,{target,remaining:Math.max(0,target-now)});
   }
   for(const key of this.entries.keys())if(!schedules.some(s=>s.key===key&&s.key!==activeKey&&s.enabled&&s.target>0))this.entries.delete(key);
   this.busy=true;
  }else if(this.busy){
   for(const schedule of schedules){
    const entry=this.entries.get(schedule.key);
    if(entry&&schedule.enabled&&schedule.target===entry.target&&schedule.target>0){
     schedule.setTarget(now+entry.remaining);
    }
   }
   this.entries.clear();this.busy=false;
  }
  return this;
 }
 remaining(key){return this.busy?this.entries.get(key)?.remaining:null;}
}
