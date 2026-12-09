import test from 'node:test';import assert from 'node:assert/strict';import{readFileSync}from'node:fs';
const server=readFileSync(new URL('./server.mjs',import.meta.url),'utf8');
const overlay=readFileSync(new URL('./overlay.html',import.meta.url),'utf8');
test('camnang recognized before viewer joining guard',()=>{assert.ok(server.indexOf("/^#camnang")>0);assert.ok(server.indexOf("/^#camnang")<server.indexOf('if(!viewers.has(id)'));});
test('camnang broadcast with 30s duration',()=>assert.match(server,/t:'cultivationHandbook'.*Date\.now\(\)\+30000/));
test('overlay receives guide event',()=>assert.match(overlay,/case 'cultivationHandbook': showCultivationHandbook\(m\)/));
test('guide six pages and dynamic duration',()=>{assert.match(overlay,/sect-handbook.js/);assert.match(overlay,/startedAt\)\/5000/);assert.match(overlay,/Date\.now\(\)\+CULTIVATION_HANDBOOK_PAGES.length\*5000/);});
test('core upgrade commands listed',()=>{for(const c of ['#nangphapbao','#nangtranphap','#nanglinhsung','#danhsachlinhsung','#boss','#pk'])assert.ok(readFileSync(new URL('../assets/sect-handbook.js',import.meta.url),'utf8').includes(c));});
