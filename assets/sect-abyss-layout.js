// Layout and rendering budgets only. All HP, attacks and awards remain server-owned.
function abyssPlayerLayout(index,total){
 const count=Math.max(1,Math.min(50,Math.floor(Number(total)||1))),crowded=count>24;
 const position=typeof SECT_ABYSS_AI!=='undefined'?SECT_ABYSS_AI.initial('fallback_'+index):{x:90+(index*173)%900,y:950+(index*137)%750},x=position.x,y=position.y;
 return {x,y,crowded,scale:count>36?.36:count>24?.38:count>12?.4:.46,nameFont:count>24?16:19,nameWidth:count>24?87:132,hpWidth:count>24?68:88,hpHeight:count>24?7:9};
}
function abyssVisualBudget(total){return total>36?{shots:40,bursts:18,numbers:24,fxScale:.58}:total>24?{shots:56,bursts:26,numbers:32,fxScale:.7}:{shots:100,bursts:55,numbers:70,fxScale:1};}

function abyssNameLines(ctx,text,width){
 const words=String(text||'Đạo hữu').split(/\s+/),lines=[];let line='';
 for(const word of words){const next=line?line+' '+word:word;if(line&&ctx.measureText(next).width>width-6){lines.push(line);line=word;}else line=next;}
 if(line)lines.push(line);const result=lines.length>2?[lines[0],lines.slice(1).join(' ')]:lines;
 return result.map(value=>{let clipped=value;while(clipped.length>1&&ctx.measureText(clipped).width>width-6)clipped=clipped.slice(0,-1);return clipped===value?clipped:clipped.trimEnd()+'…';});
}
