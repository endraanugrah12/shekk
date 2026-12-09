import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const asset=path.resolve(import.meta.dirname,'../assets');
const meta=JSON.parse(fs.readFileSync(path.join(asset,'linh-sung/sprites.json'),'utf8'));
test('six pets each have 32 independent RGBA frames with aligned 256px cells',()=>{
 assert.equal(meta.sheets.length,7);
 for(let i=1;i<=6;i++){
  const s=meta.sheets[i-1];assert.equal(s.frames,32);assert.equal(s.cols,8);assert.equal(s.rows,4);
  for(let frame=0;frame<32;frame++){
   const p=path.join(asset,'linh-sung',s.framesDir,String(frame).padStart(2,'0')+'.png');
   const bytes=fs.readFileSync(p);assert.equal(bytes.toString('hex',0,8),'89504e470d0a1a0a');
   assert.equal(bytes.readUInt32BE(16),256);assert.equal(bytes.readUInt32BE(20),256);
   // PNG color type 6 = RGBA, 4 = grayscale + alpha.
   assert.equal(bytes[25],6);
  }
 }
});
test('shared healing effect has 16 independent 256px RGBA frames',()=>{
 const s=meta.sheets[6];assert.equal(s.frames,16);assert.equal(s.cols,4);
 for(let i=0;i<16;i++){
  const bytes=fs.readFileSync(path.join(asset,'linh-sung',s.framesDir,String(i).padStart(2,'0')+'.png'));
  assert.equal(bytes.readUInt32BE(16),256);assert.equal(bytes.readUInt32BE(20),256);assert.equal(bytes[25],6);
 }
});
test('render uses 32-frame pet atlas and shared healing atlas with fixed anchor',()=>{
 const js=fs.readFileSync(path.join(asset,'sect-linh-sung-art.js'),'utf8');
 let calls=[];
 class Img{constructor(){this.complete=true;this.naturalWidth=2048;this.naturalHeight=1024;this.src='';}}
 const c={globalAlpha:1,save(){},restore(){},drawImage(...args){calls.push(args);}};
 const ctx={Image:Img,document:{currentScript:{src:'http://localhost/assets/sect-linh-sung-art.js'}},URL,matchMedia:()=>({matches:false}),SECT_LINH_SUNG:{bonuses:()=>({id:2})},Date};
 ctx.globalThis=ctx;vm.runInNewContext(js,ctx);
 ctx.SECT_LINH_SUNG_ART.draw(c,{linhSungId:2},0,0,1,1000);
 assert.equal(calls.length,1);assert.match(calls[0][0].src,/pet_02\.png/);
 assert.equal(calls[0][3],256);assert.equal(calls[0][4],256);
 calls=[];ctx.SECT_LINH_SUNG_ART.draw(c,{linhSungId:2,lastLinhSungHealAt:Date.now()-400},0,0,1,1000);
 assert.equal(calls.length,2);assert.match(calls[0][0].src,/heal_common\.png/);assert.match(calls[1][0].src,/pet_02\.png/);
});
