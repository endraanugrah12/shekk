import test from 'node:test';import assert from 'node:assert/strict';import {rollEquipment,normalizeInventory,rollStoneMultiplier,spinStoneReward,rollSmallStone} from './equipment-spin.mjs';
const rng=(quality=0,slot=0)=>{let n=0;return max=>(n++===0?quality:slot)%max;};
test('requires 30 coins and returns exactly one item for expensive gifts',()=>{const p={};assert.equal(rollEquipment(p,29),null);assert.equal(rollEquipment(p,100,{enabled:false}),null);assert.equal(rollEquipment({demo:true},100),null);assert.ok(rollEquipment(p,30,{random:rng()}));assert.equal(p.equipmentInventory.vu_khi_trang,1);rollEquipment(p,60,{random:rng()});assert.equal(p.equipmentInventory.vu_khi_trang,2);});
test('all rarity boundaries match displayed percentages',()=>{for(const [n,q] of [[0,'trang'],[49,'trang'],[50,'lam'],[79,'lam'],[80,'tim'],[94,'tim'],[95,'vang'],[98,'vang'],[99,'do']])assert.equal(rollEquipment({},30,{random:rng(n)}).itemId,'vu_khi_'+q);});
test('duplicates are kept in inventory, stronger equipment never downgraded',()=>{const p={equipment:{weapon:'vu_khi_do'}};const a=rollEquipment(p,30,{random:rng(0)});assert.equal(a.equipped,false);assert.equal(p.equipment.weapon,'vu_khi_do');assert.equal(p.equipmentInventory.vu_khi_do,1);assert.equal(p.equipmentInventory.vu_khi_trang,1);const b=rollEquipment(p,30,{random:rng(0)});assert.equal(b.duplicate,true);const c=rollEquipment(p,30,{random:rng(99,1)});assert.equal(c.equipped,true);assert.equal(p.equipment.shield,'khien_do');});
test('gift receipts prevent repeat spins and survive save/load',()=>{let p={};assert.ok(rollEquipment(p,30,{giftKey:'msg1',random:rng()}));p=JSON.parse(JSON.stringify(p));assert.equal(rollEquipment(p,30,{giftKey:'msg1',random:rng()}),null);assert.ok(rollEquipment(p,30,{giftKey:'msg2',random:rng()}));assert.equal(p.equipmentInventory.vu_khi_trang,2);});
test('old equipped items seed inventory without granting other items',()=>{assert.deepEqual(normalizeInventory({bad:5,ao_do:-1},{head:'mu_tim'}),{mu_tim:1});});

test('guaranteed gift milestones never deviate from specified rarity',()=>{
 for(const [coins,quality] of [[99,'Tím'],[100,'Tím'],[198,'Tím'],[199,'Vàng'],[200,'Vàng'],[298,'Vàng'],[299,'Đỏ'],[300,'Đỏ'],[9999,'Đỏ']])for(let sample=0;sample<100;sample++){
  const p={},award=rollEquipment(p,coins,{random:rng(sample,sample%7)});assert.equal(globalThis.SECT_EQUIPMENT.byId[award.itemId].quality,quality);assert.equal(award.guaranteed,true);assert.equal(Object.values(p.equipmentInventory).reduce((a,b)=>a+b,0),1);
 }
 for(const coins of [30,60,98])assert.equal(rollEquipment({},coins,{random:rng(0)}).itemId,'vu_khi_trang');
});


test('stone multipliers have exact boundaries and preserve equipment reward',()=>{
 for(const [sample,multiplier] of [[0,2],[69,2],[70,3],[94,3],[95,5],[99,5]])assert.equal(rollStoneMultiplier(()=>sample),multiplier);
 for(const coins of [30,99,199,299])for(const mult of [2,3,5]){
  const sequence=[0,0,mult===2?0:mult===3?70:95];let n=0;const result=rollEquipment({},coins,{random:max=>sequence[n++]%max});
  assert.equal(result.stoneBase,spinStoneReward(coins));assert.equal(result.stoneMultiplier,mult);assert.equal(result.stoneReward,spinStoneReward(coins)*mult);
 }
});
test('one gift receipt cannot be rerolled to farm multiplied stone rewards',()=>{
 const p={};const first=rollEquipment(p,299,{giftKey:'receipt-mult',random:()=>0});assert.equal(first.stoneReward,800);
 assert.equal(rollEquipment(p,299,{giftKey:'receipt-mult',random:()=>99}),null);
});

test('15-29 xu spins stone only and does not alter equipment inventory',()=>{
 for(const c of [15,16,29]){const p={},res=rollSmallStone(p,c,{giftKey:'g'+c,random:()=>0});assert.equal(res.stoneOnly,true);assert.equal(res.stoneReward,20);assert.equal(res.stoneBase,10);assert.equal(p.equipmentInventory,undefined);assert.equal(rollEquipment(p,c),null);assert.equal(rollSmallStone(p,c,{giftKey:'g'+c,random:()=>99}),null);}
 for(const c of [0,14,30,99])assert.equal(rollSmallStone({},c),null);
 assert.equal(rollSmallStone({demo:true},15),null);assert.equal(rollSmallStone({},15,{enabled:false}),null);
 for(const [roll,mult] of [[0,2],[70,3],[95,5]])assert.equal(rollSmallStone({},15,{random:()=>roll}).stoneReward,10*mult);
});

test('increased stone milestones and multiplier totals remain consistent',()=>{
 for(const [coins,base] of [[14,0],[15,0],[29,0],[30,25],[98,25],[99,75],[198,75],[199,175],[298,175],[299,400]])assert.equal(spinStoneReward(coins),base);
 for(const [coins,base] of [[15,10],[29,10]])for(const [roll,mult] of [[0,2],[70,3],[95,5]]){const item=rollSmallStone({},coins,{random:()=>roll});assert.equal(item.stoneBase,base);assert.equal(item.stoneReward,base*mult);}
 for(const [coins,base] of [[30,25],[99,75],[199,175],[299,400]])for(const [roll,mult] of [[0,2],[70,3],[95,5]]){let k=0;const v=[0,0,roll];const item=rollEquipment({},coins,{random:max=>v[k++]%max});assert.equal(item.stoneBase,base);assert.equal(item.stoneReward,base*mult);}
});

test('high stone rewards cover all exact gift boundaries',()=>{
 for(const [coins,expected] of [[15,20],[29,20]])assert.equal(rollSmallStone({},coins,{random:()=>0}).stoneReward,expected);
 for(const [coins,expected] of [[30,50],[98,50],[99,150],[198,150],[199,350],[298,350],[299,800]]){let k=0;const random=()=>[0,0,0][k++%3];assert.equal(rollEquipment({},coins,{random}).stoneReward,expected);}
 for(const [coins,expected] of [[15,50],[30,125],[99,375],[199,875],[299,2000]]){let k=0;const random=()=>[0,0,95][k++%3];const r=coins<30?rollSmallStone({},coins,{random:()=>95}):rollEquipment({},coins,{random});assert.equal(r.stoneReward,expected);}
});
