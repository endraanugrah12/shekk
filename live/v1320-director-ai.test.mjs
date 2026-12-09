import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {BossEngine} from './boss-engine.mjs';
const file=(rel)=>fs.readFileSync(new URL('../assets/'+rel,import.meta.url),'utf8');
function run(source,env={}){vm.createContext(env);vm.runInContext(source,env);return env;}
test('V13.20: four schools have distinct safe formations for 50 concurrent disciples',()=>{
 const e=run(file('sect-combat-ai-v3.js'));
 const schools=['kiemtu','tientu','matu','yeutu'];
 for(const skin of schools){
  const points=Array.from({length:50},(_,i)=>e.bossAITarget({skin},i,50,2400));
  assert.ok(points.every(p=>p.x>=65&&p.x<=1015&&p.y>=800&&p.y<=1560&&p.pace>0));
  assert.ok(points.every(p=>p.role));
 }
 const k=e.bossAITarget({skin:'kiemtu'},8,50,2400),t=e.bossAITarget({skin:'tientu'},8,50,2400);
 assert.ok(k.y<t.y,'sword disciple fights ahead of the healer/support');
});
test('V13.20: warning dodge movement is bounded and never claims success by itself',()=>{
 const e=run(file('sect-combat-ai-v3.js'));
 const a={x:500,y:1100},warn=[{id:'p',x:500,y:1085,r:90}];
 const g=e.bossAIAvoidWarning(a,warn,3000,2400,'p');
 assert.ok(g&&g.x>=65&&g.x<=1015&&g.y>=800&&g.y<=1560);
 assert.equal(e.bossAIAvoidWarning(a,warn,3000,3000,'p'),null);
 assert.equal(e.bossAIAvoidWarning({x:900,y:1500},warn,3000,2400,'q'),null);
 assert.equal('confirmed' in g,false);
});
test('V13.20: auto quality falls back after sustained costly frames without changing FPS cap permanently',()=>{
 let t=0;const e=run(file('sect-live-director.js'),{performance:{now:()=>t}});
 const start=vm.runInContext('liveRenderDirector',e);assert.equal(start.begin(1000,50,true,'auto'),true);t=40;start.end();
 for(let i=1;i<=36;i++){if(start.begin(1000+i*42,50,true,'auto')){t+=40;start.end();}}
 assert.ok(start.tier>=1);assert.ok(start.fps<=30);assert.ok(start.drawMs>=30);
 const status=start.status(50);assert.equal(status.players,50);assert.ok(Number.isFinite(status.drawMs));
});
test('V13.20: quality presets, preview and stats stay visual-only',()=>{
 let t=0;const e=run(file('sect-live-director.js'),{performance:{now:()=>t}});
 const d=vm.runInContext('liveRenderDirector',e);
 assert.equal(d.begin(1000,10,false,'quality'),true);assert.equal(d.tier,0);
 assert.equal(d.begin(1010,50,true,'smooth'),false);assert.equal(d.tier,2);
 e.beginLiveSkillDemo(99,1200);assert.equal(vm.runInContext('liveSkillDemo.kind',e),3);assert.equal(vm.runInContext('liveSkillDemo.until',e),3400);
 const s=file('sect-combat-ai-v3.js');assert.doesNotMatch(s,/\.damage\s*[+\-]?=|\.hp\s*[+\-]?=/);
});
test('V13.20: actual server-confirmed dodge has a timestamp, never claims false successes',()=>{
 const e=new BossEngine(),p={id:'dodge-1',name:'Tiên Tu',tuvi:0,phapBaoTier:9};
 e.start({hp:1000000000,seconds:1},0);e.tick([],1000);e.join(p);
 const rand=Math.random;try{Math.random=()=>0;e.tick([p],1000);}finally{Math.random=rand;}
 const f=e.snapshot().fighters[0];assert.equal(f.lastDodgedAt,1000);assert.equal(f.lastDamage,0);assert.equal(f.hp,f.maxHp);
 const fight=file('sect-combat.js');assert.match(fight,/fighter\?\.lastDodgedAt/);assert.match(fight,/NÉ TRÁNH/);
});
test('V13.20: settings, demo and backup controls are wired, while durable data is excluded from updates',()=>{
 const server=fs.readFileSync(new URL('./server.mjs',import.meta.url),'utf8');
 const ctrl=fs.readFileSync(new URL('./control.html',import.meta.url),'utf8');
 const overlay=fs.readFileSync(new URL('./overlay.html',import.meta.url),'utf8');
 for(const key of ['renderMode','bossSkillPreview','backupNow','renderStats'])assert.ok(server.includes(key)&&ctrl.includes(key),key);
 for(const id of ['btnSkillPreview','btnBackupNow','renderStats','renderMode'])assert.match(ctrl,new RegExp(`id="${id}"`));
 assert.match(overlay,/sect-live-director\.js/);assert.match(overlay,/sect-combat-ai-v3\.js/);
 assert.match(overlay,/drawLiveSkillDemo\(ctx,now\)/);
 assert.match(server,/\.tmp'\,JSON\.stringify\(cultivationProfiles\)/);
});
