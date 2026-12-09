import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const nameSource=fs.readFileSync(new URL('../assets/sect-live-nameplates.js',import.meta.url),'utf8');
const overlay=fs.readFileSync(new URL('./overlay.html',import.meta.url),'utf8');
const boss=fs.readFileSync(new URL('../assets/sect-combat.js',import.meta.url),'utf8');
const leaders=fs.readFileSync(new URL('../assets/sect-main-cultivation.js',import.meta.url),'utf8');
function fixture(){
 const env={Date};vm.createContext(env);vm.runInContext(nameSource,env);
 const calls=[],ctx=new Proxy({measureText:s=>({width:Array.from(s).length*10})},{get:(o,k)=>k in o?o[k]:(...a)=>calls.push([k,...a]),set:(o,k,v)=>(o[k]=v,calls.push(['set',k,v]),true)});
 return {env,ctx,calls};
}
test('V13.19: tight clustered names spread within the viewport without dropping users',()=>{
 const {env,ctx}=fixture(),clip={x:20,y:600,w:1020,h:1100};
 const rows=Array.from({length:30},(_,i)=>({v:{id:'p'+i,name:'Đạo Hữu '+i,tuvi:100},x:540+(i%5)*16,y:1050+Math.floor(i/5)*16}));
 const projected=rows.map(r=>{const spec=env.liveNameSpec(ctx,r.v,{width:140,font:22});return {...r,w:spec.width,h:spec.totalHeight,plateHeight:spec.plateHeight,focused:false,rank:null};});
 const placements=env.liveNamePlan(projected,clip,{preferUp:true});
 assert.equal(placements.length,30);assert.equal(new Set(placements.map(p=>p.v.id)).size,30);
 assert.ok(placements.every(p=>p.box.x>=clip.x&&p.box.y>=clip.y&&p.box.x+p.box.w<=clip.x+clip.w&&p.box.y+p.box.h<=clip.y+clip.h));
 const overlap=a=>a.reduce((t,r,i)=>t+a.slice(i+1).reduce((n,q)=>n+Math.max(0,Math.min(r.box.x+r.box.w,q.box.x+q.box.w)-Math.max(r.box.x,q.box.x))*Math.max(0,Math.min(r.box.y+r.box.h,q.box.y+q.box.h)-Math.max(r.box.y,q.box.y)),0),0);
 const originals=projected.map(r=>({...r,box:{x:r.x-r.w/2-2,y:r.y-r.plateHeight/2-2,w:r.w+4,h:r.h+4}}));
 assert.ok(overlap(placements)<overlap(originals)*.55);
});
test('V13.19: focused player stays at anchor and outranks other overlapping names',()=>{
 const {env,ctx}=fixture();const people=[{v:{id:'a',name:'Ưu tiên'},x:400,y:900,focused:true,rank:null},{v:{id:'b',name:'Còn lại'},x:400,y:900,focused:false,rank:null}];
 const rows=people.map(p=>{const spec=env.liveNameSpec(ctx,p.v,{width:160});return {...p,w:spec.width,h:spec.totalHeight,plateHeight:spec.plateHeight};});
 const placed=env.liveNamePlan(rows,{x:20,y:570,w:1040,h:900});
 assert.equal(placed.find(p=>p.v.id==='a').x,400);assert.equal(placed.find(p=>p.v.id==='a').y,900);
 assert.ok(placed.find(p=>p.v.id==='b').y!==900||placed.find(p=>p.v.id==='b').x!==400);
});
test('V13.19: status plate keeps the player name readable on a simple rounded plate',()=>{
 const {env,ctx,calls}=fixture();env.drawLiveName(ctx,{id:'a',name:'Đế Quân',mainRank:0},350,1000);
 const labels=calls.filter(x=>x[0]==='fillText').map(x=>x[1]);
 assert.ok(labels.includes('Đế Quân'));
 assert.ok(!labels.includes('1'));
 assert.ok(calls.some(x=>x[0]==='set'&&x[1]==='fillStyle'&&x[2]==='rgba(0,0,0,.90)'));
});
test('V13.19: main courtyard defers ordinary names until actor effects finish',()=>{
 assert.match(overlay,/const bubbles=\[\],mainNameRows=\[\]/);
 assert.match(overlay,/mainNameRows\.push\(\{v,x:v\.x,y:ty-daoExtra,width:/);
 assert.ok(overlay.indexOf('drawLiveNameBatch(ctx,mainNameRows')>overlay.indexOf('// gift icons rising, petals / hearts'));
 assert.match(overlay,/clip:\{x:30,y:990,w:1020,h:850\},preferUp:true/);
 assert.match(boss,/drawLiveName\(ctx,v,x,y,\{spec:row\.spec,cache:true\}\)/);
 assert.match(leaders,/v\.mainRank===0\?27:25/);
});
