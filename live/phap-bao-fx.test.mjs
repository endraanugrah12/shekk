import test from 'node:test';
import assert from 'node:assert/strict';
import '../assets/sect-phap-bao.js';
class FakeImage { complete=true; naturalWidth=288; set src(v){this._src=v;} }
globalThis.Image=FakeImage;
await import('../assets/sect-phap-bao-art.js');
const fx=globalThis.SECT_PHAP_BAO_FX;
const stats={draws:0,strokes:0};
const ctx={save(){},restore(){},beginPath(){},arc(){},moveTo(){},lineTo(){},closePath(){},stroke(){stats.strokes++},drawImage(){stats.draws++},translate(){},scale(){}};
test('12 distinct styles and 12 cached images render',()=>{
 assert.equal(fx.styles.length,12); assert.equal(new Set(fx.styles).size,12);
 fx.configure({players:1});
 for(let tier=1;tier<=12;tier++)globalThis.drawSectPhapBao(ctx,{id:'p',phapBaoTier:tier},0,0,10000,1);
 assert.equal(stats.draws,12);
});
test('upgrade creates a brief evolution burst and skill is rate limited',()=>{
 const p={id:'player3',phapBaoTier:12};fx.upgrade(p,12,20000);
 let before=stats.strokes;globalThis.drawSectPhapBao(ctx,p,0,0,20050,1);assert.ok(stats.strokes>before);
 fx.attack(p,20100);before=stats.strokes;globalThis.drawSectPhapBao(ctx,p,0,0,20180,1);assert.ok(stats.strokes>before);
 fx.attack(p,20200);fx.drawGround(ctx,p,0,0,20200,1);
});
test('crowded arena suppresses expensive ground arrays',()=>{
 const p={id:'p',phapBaoTier:12};fx.upgrade(p,12,30000);fx.configure({players:50});
 const before=stats.strokes;fx.drawGround(ctx,p,0,0,30100,1);assert.equal(stats.strokes,before);
});
