import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../assets/sect-combat.js',import.meta.url),'utf8');
const start=source.indexOf('function drawBossTelegraphs(ctx,b,now,perf){');
const end=source.indexOf('// Screen-space information is below the fixed Boss HP panel',start);
const definition=source.slice(start,end);

test('Boss Thiên Kiếp: no red target rings; warning text remains',()=>{
 assert.ok(start>=0 && end>start);
 assert.ok(!definition.includes('ctx.arc('),'target circles must be removed');
 const sandbox={};vm.createContext(sandbox);vm.runInContext(definition,sandbox);
 const metrics={arcs:0,text:[]};
 const ctx={globalAlpha:1,save(){},restore(){},beginPath(){},arc(){metrics.arcs++;},stroke(){},fill(){},strokeText(str){metrics.text.push(str);},fillText(str){metrics.text.push(str);}};
 const b={bossV5:true,phase:'battle',telegraphs:[{id:'p1',x:300,y:920,r:90}],telegraphEndsAt:2000,_telegraphName:'Thiên Lôi Liên Hoàn'};
 const saved=JSON.stringify(b);
 sandbox.drawBossTelegraphs(ctx,b,1500,{});
 assert.equal(metrics.arcs,0);
 assert.ok(metrics.text.some(s=>s.includes('CẢNH BÁO')));
 assert.equal(JSON.stringify(b),saved,'drawing should never alter target/gameplay state');
});
test('Boss Thiên Kiếp: targeting and dodge logic still present',()=>{
 assert.match(source,/function updateBossTelegraphs\(/);
 assert.match(source,/bossAIAvoidWarning\(/);
 assert.match(source,/function drawBossV5SpriteWarning\(/);
 assert.match(source,/drawBossSkillImpact\(/);
});
