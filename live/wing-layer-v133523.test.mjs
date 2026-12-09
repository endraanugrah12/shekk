import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=name=>fs.readFileSync(new URL('../assets/'+name,import.meta.url),'utf8');
const make=()=>{
 const c={Image:class {complete=true;naturalWidth=768;naturalHeight=512;set src(v){this.uri=v;if(v.endsWith("-flap.webp")){this.naturalWidth=2048;this.naturalHeight=768;}}},URL,URLSearchParams,
  performance:{now:()=>2500},location:{search:'?graphics=high'},matchMedia:()=>({matches:false}),
  document:{currentScript:{src:'https://game.test/assets/sect-ranks.js'},getElementById:()=>null},setInterval(){}};
 c.globalThis=c;vm.createContext(c);
 for(const file of ['sect-wing-stats.js','sect-ranks.js'])vm.runInContext(source(file),c,{filename:file});
 return c;
};
test('wings 20–24 share wing 19 flap geometry and keep their own art',()=>{
 const c=make(),calls=[],scales=[],rotations=[],translations=[];
 const ctx={save(){},restore(){},translate(...a){translations.push(a);},scale(...a){scales.push(a);},rotate(...a){rotations.push(a);},drawImage(...args){calls.push(args);},createRadialGradient(){return {addColorStop(){}};},fillRect(){}};
 const sample=(tv,simple,now,reduced)=>{
  calls.length=scales.length=rotations.length=translations.length=0;
  c.performance.now=()=>now;c.matchMedia=()=>({matches:reduced});
  c.drawSectWings(ctx,{id:'test',tuvi:tv,_renderSimple:simple},100,200,1,1,0);
  assert.equal(calls.length,2);
  return {geometry:calls.map(a=>a.slice(1)),scales:[...scales],rotations:[...rotations],translations:[...translations]};
 };
 for(const simple of [false,true])for(const now of [0,250,500,750,1000])for(const reduced of [false,true]){
  const ref=sample(14440000,simple,now,reduced);
  for(const [i,tv] of [[20,16000000],[21,17640000],[22,19360000],[23,21160000],[24,23040000]]){
   assert.deepEqual(sample(tv,simple,now,reduced),ref);
   assert.ok(calls.every(a=>a[0].uri.endsWith(`/${i}.png`)));
   assert.ok(!fs.existsSync(new URL(`../assets/wings/${i}-flap.webp`,import.meta.url)));
  }
 }
});
