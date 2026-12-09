import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=name=>fs.readFileSync(new URL('../assets/'+name,import.meta.url),'utf8');
const make=()=>{
 const c={Image:class {complete=true;naturalWidth=768;naturalHeight=512;set src(v){this.uri=v;}},URL,URLSearchParams,
  performance:{now:()=>2500},location:{search:'?graphics=high'},matchMedia:()=>({matches:false}),
  document:{currentScript:{src:'https://game.test/assets/sect-ranks.js'},getElementById:()=>null},setInterval(){}};
 c.globalThis=c;vm.createContext(c);
 for(const file of ['sect-wing-stats.js','sect-ranks.js'])vm.runInContext(source(file),c,{filename:file});
 return c;
};
test('50 realms have 500 actual cultivation stages',()=>{
 const c=make();
 assert.equal(vm.runInContext('SECT_REALMS.length',c),50);
 assert.equal(vm.runInContext('SECT_REALM_COLORS.length',c),50);
 for(let i=0;i<50;i++){
  const tv=i*i*10000;
  assert.equal(c.sectRealm(tv).index,i);
  assert.equal(c.sectRealm(tv).tier,1);
  assert.equal(c.sectRealm(tv+((2*i+1)*1000*9)).tier,10);
 }
 assert.equal(c.sectRealm(16000000).tier,1);
 assert.equal(c.sectRealm(25000000).tier,10);
 assert.equal(c.SECT_WINGS.level(14440000),19);
});
test('new wing 19 renders two moving half-images with extra halo, and dense scene skips halo',()=>{
 const c=make(),calls={images:0,gradients:0};
 const ctx={save(){},restore(){},translate(){},scale(){},rotate(){},drawImage(){calls.images++;},
  createRadialGradient(){calls.gradients++;return {addColorStop(){}};},fillRect(){},globalAlpha:1};
 const player={id:'t',tuvi:15210000};
 c.drawSectWings(ctx,player,100,200,1,1,0);
 assert.equal(calls.images,2);
 assert.equal(calls.gradients,1);
 player._renderSimple=true;
 c.drawSectWings(ctx,player,100,200,1,1,0);
 assert.equal(calls.images,4);
 assert.equal(calls.gradients,1);
});
