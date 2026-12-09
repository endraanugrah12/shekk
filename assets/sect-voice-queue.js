(function(g){
 class SectVoiceQueue{
  constructor(options={}){this.options=options;this.pending=[];this.current=null;this.seen=new Set();this.timer=0;this.resumeAt=0;}
  valid(item){try{return Date.now()<item.until&&(!this.options.valid||this.options.valid(item.meta));}catch{return false;}}
  notify(){try{this.options.onChange?.(this.urls());}catch{}}
  urls(){return [this.current?.item.url,...this.pending.map(i=>i.url)].filter(Boolean);}
  enqueue(url,onStart,meta={}){
   if(!url)return false;const tag=meta.tag||'tts',now=Date.now(),until=Math.min(Number(meta.expiresAt)||now+30000,now+45000),key=meta.voiceKey||meta.token&&tag+':'+meta.token||tag+':'+url,item={url,onStart,meta,until,key,priority:meta.priority??({boss:90,event:90,abyssBossDefeat:100,survival:85,luanVo:85,breakthrough:70,gift:60,welcome:40,chant:10}[tag]||50)};
   if(!this.valid(item)||this.seen.has(key))return false;this.seen.add(key);if(this.seen.size>300)this.seen.delete(this.seen.values().next().value);
   if(this.pending.length>=60){const lowest=this.pending.reduce((a,b)=>a.priority<=b.priority?a:b);if(lowest.priority>item.priority)return false;this.pending.splice(this.pending.indexOf(lowest),1);}this.pending.push(item);this.pending.sort((a,b)=>b.priority-a.priority);this.notify();this.pump();return true;
  }
  pump(){
   if(this.current)return;if(Date.now()<this.resumeAt){if(!this.timer)this.timer=setTimeout(()=>{this.timer=0;this.pump();},Math.max(0,this.resumeAt-Date.now()));return;}
   const audio=this.options.audio?.();if(!audio?.context||!audio.output||audio.context.state&&audio.context.state!=='running')return;
   this.pending=this.pending.filter(i=>this.valid(i));const item=this.pending.shift();if(!item){this.options.onBusy?.(false);this.notify();return;}
   let el,source,gain;const active={item,finish:null};this.current=active;let timer=0,done=false;
   const finish=()=>{if(done)return;done=true;clearTimeout(timer);if(el){el.onloadedmetadata=el.onplay=el.onended=el.onerror=null;try{el.pause();el.removeAttribute('src');el.load();}catch{}}try{source?.disconnect();}catch{}try{gain?.disconnect();}catch{}if(this.current===active)this.current=null;this.options.onBusy?.(this.pending.some(i=>this.valid(i)));this.resumeAt=Date.now()+200;this.notify();this.pump();};active.finish=finish;
   try{el=new Audio(item.url);source=audio.context.createMediaElementSource(el);gain=audio.context.createGain();gain.gain.value=audio.volume??1;source.connect(gain);gain.connect(audio.output);el.preload='auto';
    const seconds=Math.max(1,Math.min(25,Number(item.meta.maxSeconds)||(['boss','event','breakthrough','welcome','survival','luanVo','abyssBossDefeat'].includes(item.meta.tag)?12:20))),endAt=Math.min(item.until,Date.now()+seconds*1000);
    timer=setTimeout(finish,Math.max(0,endAt-Date.now()));el.onloadedmetadata=()=>{if(done)return;const remaining=(endAt-Date.now())/1000-.08;if(remaining<=.1){finish();return;}if(Number.isFinite(el.duration))el.playbackRate=Math.min(item.meta.maxSeconds?3:1.35,Math.max(1,el.duration/remaining));};el.onplay=()=>{if(done)return;if(!this.valid(item)){finish();return;}try{item.onStart?.();}catch{}};el.onended=finish;el.onerror=()=>{try{this.options.onError?.('Không tải được âm thanh');}catch{}finish();};this.options.onBusy?.(true);this.notify();Promise.resolve(el.play()).catch(e=>{try{this.options.onError?.(e?.message||'Trình duyệt chặn phát giọng');}catch{}finish();});
   }catch{finish();}
  }
  prune(){const before=this.pending.length;this.pending=this.pending.filter(i=>this.valid(i));if(this.current&&!this.valid(this.current.item))this.current.finish();else if(before!==this.pending.length)this.notify();if(!this.current&&this.pending.length)this.pump();}
  cancel(predicate){this.pending=this.pending.filter(i=>!predicate(i.meta));if(this.current&&predicate(this.current.item.meta))this.current.finish();this.notify();}
  clear(){this.pending=[];if(this.current)this.current.finish();else{this.options.onBusy?.(false);this.notify();}}
 }
 g.SectVoiceQueue=SectVoiceQueue;
})(globalThis);
