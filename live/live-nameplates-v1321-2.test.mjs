import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const names=fs.readFileSync(new URL('../assets/sect-live-nameplates.js',import.meta.url),'utf8');
const boss=fs.readFileSync(new URL('../assets/sect-combat.js',import.meta.url),'utf8');
function fixture(){
 const env={Date};vm.createContext(env);vm.runInContext(names,env);
 const calls=[],ctx=new Proxy({measureText:t=>({width:Array.from(String(t)).length*10})},{get(o,k){return k in o?o[k]:(...a)=>{calls.push([k,...a]);};},set(o,k,v){o[k]=v;calls.push(['set',k,v]);return true;}});
 return {env,ctx,calls};
}
test('V13.21.2: shared name plate uses a dark rounded base and a readable player name',()=>{
 const {env,ctx,calls}=fixture();env.drawLiveName(ctx,{id:'p',name:'Vân Tiêu',mainRank:0},500,900);
 assert.ok(calls.some(x=>x[0]==='set'&&x[1]==='fillStyle'&&x[2]==='rgba(0,0,0,.90)'));
 assert.ok(calls.some(x=>x[0]==='fillText'&&x[1]==='Vân Tiêu'));
 assert.ok(!calls.some(x=>x[0]==='fillText'&&x[1]==='1'));
 assert.ok(calls.some(x=>x[0]==='set'&&x[1]==='shadowBlur'&&x[2]===0));
});
test('V13.21.2: 50 crowded players retain names but redundant realm subtitles collapse',()=>{
 const {env,ctx,calls}=fixture();const rows=Array.from({length:50},(_,i)=>({v:{id:'p'+i,name:'Vân Tiêu'+i,tuvi:100},x:90+(i%8)*125,y:650+Math.floor(i/8)*110,subline:'Luyện Khí · Tầng 1'}));
 env.drawLiveNameBatch(ctx,rows,{clip:{x:20,y:540,w:1040,h:1120}});
 const texts=calls.filter(x=>x[0]==='fillText').map(x=>x[1]);
 assert.equal(texts.filter(s=>String(s).startsWith('Vân Tiêu')).length,50);
 assert.equal(texts.filter(s=>String(s).includes('Luyện Khí')).length,0);
});
test('V13.21.2: Boss name planner includes HP/realm footprint in collision bounds',()=>{
 const {env,ctx}=fixture();vm.runInContext(boss.slice(boss.indexOf('// Screen-space text')),env);
 const rows=Array.from({length:40},(_,i)=>{const v={id:'p'+i,name:'Vân Tiêu'+i},spec=env.liveNameSpec(ctx,v,{font:22,width:150});return {v,rank:0,x:535+(i%4)*8,y:850+Math.floor(i/4)*8,w:spec.width,spec};});
 const out=env.bossNamePlacement(rows);
 assert.equal(out.length,40);
 assert.ok(out.every(r=>r.box.w>0&&r.box.h>=80));
 assert.ok(out.filter((r,i)=>r.x!==rows[i].x||r.y!==rows[i].y).length>25);
});
test('V13.21.2: boss HP value is drawn inside the bar rather than on a free-floating third line',()=>{
 const calls=[],env={Date};vm.createContext(env);
 vm.runInContext(boss.slice(boss.indexOf('function drawBossPlayerHp(ctx,f,x,y){'),boss.indexOf('// Smart auto-director')),env);
 const ctx=new Proxy({},{get:(o,k)=>(...a)=>calls.push([k,...a]),set:(o,k,v)=>(o[k]=v,true)});
 env.drawBossPlayerHp(ctx,{hp:80000,maxHp:100000,lastHitAt:0},400,960);
 const text=calls.find(x=>x[0]==='fillText'&&x[1]==='80k / 100k');assert.ok(text);
 assert.equal(text[2],400);assert.equal(text[3],967);
 assert.ok(!calls.some(x=>x[0]==='fillText'&&x[3]===982));
});
