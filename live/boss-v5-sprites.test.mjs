import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const combat=fs.readFileSync(path.join(here,'../assets/sect-combat.js'),'utf8');
const server=fs.readFileSync(path.join(here,'server.mjs'),'utf8');
const overlay=fs.readFileSync(path.join(here,'overlay.html'),'utf8');
const control=fs.readFileSync(path.join(here,'control.html'),'utf8');
const skills=[['thien-loi','Thien_Loi_Lien_Hoan'],['kiem-an','Cuu_Thien_Kiep_An'],['diet-the','Diet_The_Loi_Tran']];
function fixture(){
 const stage={append(){},setAttribute(){},classList:{add(){},remove(){},toggle(){}}};
 const c={URL,Date,Image:class{complete=true;naturalWidth=1024;naturalHeight=768;},performance:{now:()=>1000},document:{currentScript:{src:'https://game.test/assets/sect-combat.js'},body:stage,getElementById:id=>id==='stage'?stage:null,createElement:()=>({setAttribute(){}})},matchMedia:()=>({matches:false}),setInterval(){}};
 vm.createContext(c);vm.runInContext(combat,c);
 const calls=[];const ctx=new Proxy({globalAlpha:1,drawImage(...args){calls.push(args);}},{get(t,k){return k in t?t[k]:()=>{};}});
 return {c,ctx,calls};
}
test('V13.21.1: shipped skills have exactly 12 transparent 256x256 frames each and a bounded 4x3 atlas',()=>{
 for(const [key,prefix] of skills){
  const folder=path.join(here,'../assets/boss-v5-skills',key);
  const found=fs.readdirSync(folder).filter(n=>n.endsWith('.png'));
  assert.equal(found.length,13,key);
  for(let i=1;i<=12;i++){
   const n=`${prefix}_${String(i).padStart(2,'0')}.png`,bytes=fs.readFileSync(path.join(folder,n));
   assert.equal(bytes.toString('hex',0,8),'89504e470d0a1a0a',n);
   assert.equal(bytes.readUInt32BE(16),256,n);
   assert.equal(bytes.readUInt32BE(20),256,n);
   assert.equal(bytes[25],6,'RGBA with alpha: '+n);
  }
  const sheet=fs.readFileSync(path.join(folder,'sprite-atlas-4x3.png'));
  assert.equal(sheet.readUInt32BE(16),1024,key);
  assert.equal(sheet.readUInt32BE(20),768,key);
 }
});
test('V13.21.1: correct frames are drawn from their own 256px cells; warning and impact phases do not overlap',()=>{
 const {c,ctx,calls}=fixture();
 for(const [key] of skills){
  const result=c.drawBossV5SpriteFrame(ctx,key,11,540,1100,245,.7);
  assert.equal(result,true,key);
  const last=calls.at(-1);assert.ok(last[0].src.includes(`/boss-v5-skills/${key}/sprite-atlas-4x3.png`),key);
  assert.deepEqual(last.slice(1,5),[768,512,256,256],key);
  assert.ok(last.slice(5,9).every(Number.isFinite),key);
 }
 for(const [stage,min,max] of [['warning',0,3],['impact',4,11]])for(let t=0;t<1900;t+=125){
  const frame=c.bossV5SpriteFrame(stage,t,1900,false);
  assert.ok(frame>=min&&frame<=max,`${stage} ${frame}`);
 }
 assert.equal(c.bossV5SpriteFrame('warning',1900,1900,false),3);
 assert.equal(c.bossV5SpriteFrame('impact',1150,1150,false),11);
 assert.equal(c.bossV5SpriteFrame('warning',300,1900,true),2);
 assert.equal(c.bossV5SpriteFrame('impact',300,1150,true),7);
});
test('V13.21.1: 1900ms server telegraph and actual impact trigger matching PNG skill; no synthetic damage',()=>{
 const {c,ctx,calls}=fixture();const players=[{id:'a',_battle:{x:350,y:1100}},{id:'b',_battle:{x:650,y:1110}},{id:'c',_battle:{x:750,y:1100}}];
 const perf={visualScale:.8,warningTargets:3,allowHeavy:true};
 for(const [key] of skills){
  calls.length=0;
  const b={bossV5:true,phase:'battle',staggerUntil:0,skillWarning:{key,announcedAt:1000,resolvesAt:2900,targetIds:['a','b']}};
  c.drawBossV5SpriteWarning(ctx,b,players,2000,perf);
  assert.equal(calls.length,2,key);
  assert.ok(calls.every(a=>a[0].src.includes(`/${key}/`)),key);
  calls.length=0;c.drawBossV5SpriteWarning(ctx,b,players,2900,perf);assert.equal(calls.length,0,'must stop warning at the real impact time');
  b.lastSkillImpact={key,at:2900,targetIds:['a','b']};
  c.drawBossSkillImpact(ctx,b,players,3100,perf);assert.equal(calls.length,2,key);
  assert.ok(calls.every(a=>a[0].src.includes(`/${key}/`)),key);
  calls.length=0;c.drawBossSkillImpact(ctx,b,players,4051,perf);assert.equal(calls.length,0,key);
 }
 assert.ok(!combat.includes('bossEngine.giftStrike('));
});
test('V13.21.1: preview buttons are wired through control, server and overlay without changing Boss stats',()=>{
 for(const id of ['bossV5SpriteKind','btnBossV5SpritePreview'])assert.ok(control.includes(id));
 assert.ok(control.includes("send('bossV5SpritePreview'"));
 assert.ok(server.includes("case 'bossV5SpritePreview'"));
 assert.match(server,/broadcast\(\{t:'bossV5SpritePreview',key:keys\[kind\],preview:true\}\)/);
 assert.ok(overlay.includes("case 'bossV5SpritePreview':beginBossV5SpriteDemo(m.key)"));
 assert.equal((overlay.match(/drawBossV5SpriteDemo\(ctx\)/g)||[]).length,2);
 const {c,ctx,calls}=fixture();assert.equal(c.beginBossV5SpriteDemo('kiem-an',1000),true);
 c.drawBossV5SpriteDemo(ctx,2600);assert.equal(calls.length,1);assert.ok(calls[0][0].src.includes('/kiem-an/'));
});
