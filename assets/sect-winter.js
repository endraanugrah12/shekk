/* Reusable decorative background layer; only enabled in the main courtyard. */
(function(g){
let layer=null,flakes=[],mist2=null,cloud2=null,lastKey='';
function profile(mode,renderMode,count){if(renderMode==='smooth'||mode==='performance'||count>=35)return 'performance';return mode==='ultra'?'high':'balance';}
function update(active,mode,renderMode,count){
 const canvas=document.getElementById('c');if(!canvas?.parentElement)return false;
 if(!active){if(layer)layer.hidden=true;lastKey='';return false;}
 const level=profile(mode,renderMode,count),total={performance:20,balance:40,high:65}[level];
 if(!layer){layer=document.createElement('div');layer.id='tmWinterScene';layer.setAttribute('aria-hidden','true');canvas.parentElement.insertBefore(layer,canvas);const mist=document.createElement('div');mist.className='tm-winter-mist';layer.append(mist);const cloud=document.createElement('div');cloud.className='tm-huyen-cloud';layer.append(cloud);cloud2=document.createElement('div');cloud2.className='tm-huyen-cloud second';layer.append(cloud2);mist2=document.createElement('div');mist2.className='tm-winter-mist second';layer.append(mist2);}
 if(lastKey!==level){
  while(flakes.length<total){const i=flakes.length,n=document.createElement('span');n.className='tm-snow-flake';n.textContent=i%4===0?'❄':'•';for(const [k,v] of Object.entries({'--x':(i*37.19%100).toFixed(2)+'%','--size':(7+i*7%15)+'px','--alpha':String(.26+(i%5)*.10),'--duration':(15+i*3.17%13)+'s','--delay':-(i*5.37%23)+'s','--drift':(24+i*13%65)+'px','--turn':(i%2?1:-1)*(i%4===0?140:0)+'deg'}))n.style.setProperty(k,v);layer.insertBefore(n,mist2);flakes.push(n);}
  flakes.forEach((n,i)=>n.hidden=i>=total);mist2.hidden=level==='performance';cloud2.hidden=level==='performance';layer.dataset.level=level;lastKey=level;
 }
 layer.hidden=false;return true;
}
g.SECT_WINTER={update,profile};
})(globalThis);
