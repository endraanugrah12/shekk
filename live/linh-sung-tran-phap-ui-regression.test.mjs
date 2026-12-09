import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const overlay=fs.readFileSync(new URL('./overlay.html',import.meta.url),'utf8');
const index=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const info=fs.readFileSync(new URL('../assets/sect-player-info.js',import.meta.url),'utf8');
test('LIVE overlay loads pet stats before renderer and info panel',()=>{
 const stats=overlay.indexOf('src="/assets/sect-linh-sung.js"');
 const art=overlay.indexOf('src="/assets/sect-linh-sung-art.js"');
 const infoIdx=overlay.indexOf('src="/assets/sect-player-info.js"');
 assert.ok(stats>0&&art>stats&&infoIdx>art);
});
test('LIVE cultivation sync includes both stars and pet selection',()=>{
 const event=overlay.slice(overlay.indexOf("case 'cultivation':"),overlay.indexOf("case 'join':"));
 for(const field of ['diHoaStar','linhSungId','linhSungStar','linhSungOwned']) assert.ok(event.includes('v.'+field+'='),field);
});
test('LIVE equipment panel shows pet and formation without overlap',()=>{
 assert.match(info,/infoTranPhapRow\(c,v\);infoLinhSungBadge\(c,v\);/);
 assert.match(info,/infoPanel\(c,35,y,380,79,true\)/);
 assert.match(info,/infoPanel\(c,x,y,380,79,true\)/);
 assert.match(info,/const x=425,y=851/);
 assert.match(info,/TRẬN PHÁP /);
 assert.match(info,/LINH SỦNG /);
});
test('standalone hall loads images and draws floor formation and pet',()=>{
 assert.match(index,/src="assets\/sect-linh-sung-art.js"/);
 assert.match(index,/SECT_DI_HOA_ART\?\.draw\(ctx,v,0,breathe,s,now\)/);
 assert.match(index,/SECT_LINH_SUNG_ART\?\.draw\(ctx,v,0,breathe,s\*1\.05,now\)/);
});
