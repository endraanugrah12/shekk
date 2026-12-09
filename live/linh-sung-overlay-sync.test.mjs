import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const overlay=fs.readFileSync(new URL('./overlay.html',import.meta.url),'utf8');
const start=overlay.indexOf('function addVisitor(p, instant, seatIndex=-1){');
const end=overlay.indexOf('function removeVisitor(',start);
function stage(){
 const visitors=new Map([['player1',{id:'player1',name:'Before',linhSungId:1,linhSungStar:1,linhSungOwned:[1]}]]);
 const c={sessionTitleView:{free:[],gifts:[]},visitors,order:['player1'],reseat(){},Math};vm.createContext(c);vm.runInContext(overlay.slice(start,end),c);return {c,visitors};
}
test('existing player updates pet appearance, star and ownership immediately on cultivation broadcast',()=>{
 const {c,visitors}=stage();const p={id:'player1',name:'After',linhSungId:6,linhSungStar:9,linhSungOwned:[1,6],tuvi:100};c.addVisitor(p,true);
 assert.equal(visitors.get('player1').linhSungId,6);assert.equal(visitors.get('player1').linhSungStar,9);assert.deepEqual(Array.from(visitors.get('player1').linhSungOwned),[1,6]);
});
test('new viewer retains full pet fields from server',()=>{
 const {c,visitors}=stage();c.addVisitor({id:'player2',name:'New',linhSungId:3,linhSungStar:4,linhSungOwned:[1,3]},true);
 assert.equal(visitors.get('player2').linhSungId,3);assert.equal(visitors.get('player2').linhSungStar,4);
});

test('visitor updates keep pet fields and use current session titles instead of stale payload titles',()=>{
 const {c,visitors}=stage(); c.sessionTitleView={free:[{id:'player1',rank:1,attack:1000}],gifts:[{id:'player1',rank:2}]};
 const p={id:'player1',name:'A',linhSungId:6,linhSungStar:9,linhSungOwned:[1,6]}; c.addVisitor(p,true);
 assert.equal(visitors.get('player1').sessionTitle.attack,1000); assert.equal(visitors.get('player1').giftSessionTitle,null);
 c.sessionTitleView={free:[],gifts:[]}; c.addVisitor({...p,sessionTitle:{attack:1000},giftSessionTitle:{rank:2}},true);
 assert.equal(visitors.get('player1').sessionTitle,null); assert.equal(visitors.get('player1').giftSessionTitle,null); assert.equal(visitors.get('player1').linhSungStar,9);
});
