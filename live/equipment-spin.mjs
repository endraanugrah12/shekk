import {randomInt} from 'node:crypto';
import '../assets/sect-equipment.js';
export const SPIN_WEIGHTS=Object.freeze([50,30,15,4,1]);
// Additional Linh Thach for each successful real spin. Keeps the existing equipment reward.
export function spinStoneReward(coins){const n=Number(coins);return n>=299?400:n>=199?175:n>=99?75:n>=30?25:0;}
// A single multiplier is rolled per accepted gift receipt. 2x 70%, 3x 25%, 5x 5%.
export function rollStoneMultiplier(random=randomInt){const roll=random(100);return roll<70?2:roll<95?3:5;}
// Linh Thạch-only wheel for gifts worth 15-29 xu; never grants equipment.
// Deduplication uses the same persisted receipt list as the equipment wheel.
export function rollSmallStone(player,coins,{enabled=true,giftKey='',random=randomInt}={}){
 const n=Number(coins);
 if(!enabled||player.demo||!Number.isFinite(n)||n<15||n>=30)return null;
 const keys=Array.isArray(player.spinGiftKeys)?player.spinGiftKeys.filter(k=>typeof k==='string').slice(-100):[];
 if(giftKey&&keys.includes(giftKey))return null;
 const stoneBase=10,stoneMultiplier=rollStoneMultiplier(random);
 if(giftKey){keys.push(giftKey);player.spinGiftKeys=keys.slice(-100);}
 return{stoneOnly:true,coins:n,stoneBase,stoneMultiplier,stoneReward:stoneBase*stoneMultiplier};
}
export function normalizeInventory(value,equipment={}){const result={};for(const [id,count] of Object.entries(value&&typeof value==='object'?value:{}))if(Object.hasOwn(globalThis.SECT_EQUIPMENT.byId,id)&&Number.isFinite(Number(count))&&Number(count)>0)result[id]=Math.min(1000000,Math.floor(Number(count)));for(const id of Object.values(globalThis.SECT_EQUIPMENT.normalize(equipment)))if(!result[id])result[id]=1;return result;}
export function rollEquipment(player,coins,{enabled=true,giftKey='',random=randomInt}={}){
 if(!enabled||player.demo||!Number.isFinite(Number(coins))||Number(coins)<30)return null;
 const keys=Array.isArray(player.spinGiftKeys)?player.spinGiftKeys.filter(k=>typeof k==='string').slice(-100):[];if(giftKey&&keys.includes(giftKey))return null;
 const sample=random(100),qualityIndex=Number(coins)>=299?4:Number(coins)>=199?3:Number(coins)>=99?2:sample<50?0:sample<80?1:sample<95?2:sample<99?3:4;
 const qualities=['Trắng','Lam','Tím','Vàng','Đỏ'],pool=globalThis.SECT_EQUIPMENT.items.filter(i=>i.quality===qualities[qualityIndex]),item=pool[random(pool.length)];
 const equipment=globalThis.SECT_EQUIPMENT.normalize(player.equipment),inventory=normalizeInventory(player.equipmentInventory,equipment),old=equipment[item.slot],oldItem=globalThis.SECT_EQUIPMENT.byId[old];
 const equipped=!oldItem||qualities.indexOf(item.quality)>qualities.indexOf(oldItem.quality);if(equipped)equipment[item.slot]=item.id;
 inventory[item.id]=Math.min(1000000,(inventory[item.id]||0)+1);player.equipment=equipment;player.equipmentInventory=inventory;if(giftKey){keys.push(giftKey);player.spinGiftKeys=keys.slice(-100);}
 const stoneBase=spinStoneReward(coins),stoneMultiplier=rollStoneMultiplier(random);
 return{itemId:item.id,equipped,duplicate:inventory[item.id]>1,coins:Number(coins),guaranteed:Number(coins)>=99,stoneBase,stoneMultiplier,stoneReward:stoneBase*stoneMultiplier};
}
