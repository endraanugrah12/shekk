// Main-arena LIVE hearts open Bí Cảnh Thâm Uyên every 5,000 valid likes.
// Heart count is intentionally per server session and never applies inside side arenas.
export class AbyssHeartGate {
 constructor(goal=5000){this.goal=Math.max(1,Math.floor(Number(goal)||5000));this.hearts=0;this.opened=0;}
 add(amount){const n=Math.max(0,Math.floor(Number(amount)||0));if(this.ready||!n)return this.ready;this.hearts=Math.min(Number.MAX_SAFE_INTEGER,this.hearts+n);return this.ready;}
 get ready(){return this.hearts>=this.goal;}
 consume(){if(!this.ready)return false;this.hearts-=this.goal;this.opened++;return true;}
 reset(){this.hearts=0;}
 snapshot(){return {hearts:Math.min(this.goal,this.hearts),goal:this.goal,opened:this.opened};}
}
