/* Tiên Môn V13.29.35: compact seven-color title ink, readable dark backing and
   lightweight border shine. Ornate SVG utility retained for the Top 1–5 arrival scene.
   Visual-only: rank, combat, sound and player records are unchanged. */
(function(g){
'use strict';
const themes=[
 ['#FFF2B6','#F3C85A','#C99A28'],
 ['#93F5FF','#4ED7F1','#1B9DD9'],
 ['#F7FAFF','#BFD4FF','#7E96D8'],
 ['#FFD4C1','#FF8F68','#D96556'],
 ['#D8FFE2','#68E7B0','#2FB58C'],
 ['#F0C6FF','#D58AF7','#9A63DA'],
 ['#FFEFCF','#E8B86B','#B9893A'],
 ['#D8FFF8','#74E6D0','#2FA9B8']
];
const layers=new Map();let scope=null;let titleCurveId=0;
// Frame hues are based on the player's current cultivation rank, not a purchased title.
const rankColors=[
 ['#ffe6a2','#d69c36','#4e2b0f'],  // 1: gold
 ['#e5b3ff','#a565da','#33174e'],  // 2: amethyst
 ['#b3f3ff','#319fdb','#143652'],  // 3: azure
 ['#ffbbb1','#e45e52','#501e27'],  // 4: crimson
 ['#baffda','#46b88d','#164836']   // 5: jade
];
const SVG_NS='http://www.w3.org/2000/svg';
function svgNode(name,attrs={}){
 const el=document.createElementNS(SVG_NS,name);
 for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));
 return el;
}
// Reusable self-contained SVG decoration. No external PNG and no innerHTML.
function mountRankFrame(container,rank){
 if(!container||!Number.isInteger(rank)||rank<0||rank>=5)return null;
 const old=container.querySelector?.(':scope > .tm-rank-frame');if(old)return old;
 const [light,edge,dark]=rankColors[rank];
 container.style.setProperty('--rank-light',light);
 container.style.setProperty('--rank-edge',edge);
 container.style.setProperty('--rank-dark',dark);
 const svg=svgNode('svg',{class:'tm-rank-frame',viewBox:'0 0 340 68',preserveAspectRatio:'none','aria-hidden':'true',focusable:'false'});
 const defs=svgNode('defs');
 const shadeId='tm-rank-shade-'+(++titleCurveId);
 const shadow=svgNode('linearGradient',{id:shadeId,x1:'0',x2:'0',y1:'0',y2:'1'});
 shadow.append(svgNode('stop',{offset:'0%','stop-color':'#1e1a32','stop-opacity':'.96'}));
 shadow.append(svgNode('stop',{offset:'100%','stop-color':'#080e20','stop-opacity':'.94'}));
 defs.append(shadow);svg.append(defs);
 const plaque=svgNode('path',{class:'tm-rank-plaque',d:'M 82 12 Q 101 8 114 6 L 226 6 Q 240 8 258 12 L 279 34 L 258 56 Q 240 60 226 62 L 114 62 Q 97 60 82 56 L 61 34 Z',fill:'url(#'+shadeId+')'});
 svg.append(plaque);
 // Mirrored ornamented wings sit outside the text-safe central plaque.
 for(const mirror of [false,true]){
  const wing=svgNode('g',{class:'tm-rank-wing',transform:mirror?'translate(340 0) scale(-1 1)':''});
  wing.append(svgNode('path',{d:'M 78 18 C 51 4 23 9 5 18 C 24 17 39 25 46 33 C 26 31 15 40 4 49 C 30 45 51 48 72 43',fill:'none'}));
  wing.append(svgNode('path',{d:'M 80 25 C 57 16 35 18 16 27 M 78 34 C 55 31 36 36 15 43 M 76 44 C 55 49 40 56 26 61',fill:'none'}));
  wing.append(svgNode('path',{d:'M 70 16 L 47 10 L 58 25 L 40 31 L 66 35',fill:'none'}));
  svg.append(wing);
 }
 svg.append(svgNode('path',{class:'tm-rank-filigree',d:'M 84 17 Q 96 15 112 12 L 228 12 Q 244 15 256 17 M 84 51 Q 96 53 112 56 L 228 56 Q 244 53 256 51',fill:'none'}));
 for(const pos of [64,276]){
  svg.append(svgNode('path',{class:'tm-rank-gem',d:`M ${pos} 24 L ${pos+9} 34 L ${pos} 44 L ${pos-9} 34 Z`}));
  svg.append(svgNode('circle',{class:'tm-rank-glint',cx:pos,cy:34,r:'2.4'}));
 }
 container.prepend(svg);
 return svg;
}

function makeCurvedTitle(chip){
 const id=++titleCurveId,arcId='tm-title-arc-'+id,shineId='tm-title-shine-'+id;
 const svg=svgNode('svg',{class:'tm-title-svg',viewBox:'0 0 336 52',preserveAspectRatio:'xMidYMid meet','aria-hidden':'true'});
 const defs=svgNode('defs');
 const path=svgNode('path',{id:arcId,d:'M 12 28 L 324 28'});defs.append(path);
 const grad=svgNode('linearGradient',{id:shineId,gradientUnits:'userSpaceOnUse',x1:'0',y1:'0',x2:'86',y2:'0'});
 for(const [off,col,alpha] of [['0%','#FFFFFF','0'],['36%','#FFFFFF','0'],['50%','#FFFDF2','.98'],['63%','#FFF1C5','.22'],['100%','#FFFFFF','0']]){
  grad.append(svgNode('stop',{offset:off,'stop-color':col,'stop-opacity':alpha}));
 }
 const anim=svgNode('animate',{attributeName:'gradientTransform',type:'translate',begin:'indefinite',
  values:'translate(-480,0);translate(480,0);translate(480,0)',keyTimes:'0;0.29;1',dur:'7.5s',repeatCount:'indefinite'});
 grad.append(anim);defs.append(grad);svg.append(defs);
 function addText(cls,fill){
  const t=svgNode('text',{class:'tm-title-arc-text '+cls,'text-anchor':'middle'});
  if(fill)t.setAttribute('fill',fill);
  const tp=svgNode('textPath',{href:'#'+arcId,startOffset:'50%'});
  t.append(tp);svg.append(t);return {t,tp};
 }
 const base=addText('tm-title-base');
 const sheen=addText('tm-title-sheen','url(#'+shineId+')');
 sheen.t.style.setProperty('--title-sheen-url','url(#'+shineId+')');
 chip.append(svg);return {svg,base:base.tp,sheen:sheen.tp,baseEl:base.t,sheenEl:sheen.t,anim};
}

function begin(kind){
 scope=kind;
 for(const l of layers.values())if(l.kind===kind){l.used=0;l.occupied=[];l.geometry=null;}
}
function end(kind){
 for(const l of layers.values())if(l.kind===kind){
  for(let i=l.used;i<l.nodes.length;i++)l.nodes[i].root.hidden=true;
  l.el.classList.toggle('tm-dense',l.used>24);
  l.el.classList.toggle('tm-sweep-active',l.used>0&&l.used<=10);
 }
 scope=null;
}
function layer(canvas){
 let l=layers.get(canvas);if(l)return l;
 const parent=canvas.parentElement;if(!parent)return null;
 const el=document.createElement('div');
 el.className='tm-title-layer'+(canvas.id==='playerInfoCanvas'?' tm-info-layer':'');
 el.setAttribute('aria-hidden','true');parent.append(el);
 l={el,nodes:[],used:0,kind:scope,geometry:null,occupied:[]};layers.set(canvas,l);return l;
}
function rectOverlap(a,b){
 const w=Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x));
 const h=Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
 return w*h;
}
function choosePosition(l,x,y,w,h,canvasW,canvasH,mode){
 if(mode!=='stack')return {x,y};
 const trials=[[0,0],[0,-h-6],[-Math.min(44,w*.25),0],[Math.min(44,w*.25),0],
               [-Math.min(44,w*.25),-h-6],[Math.min(44,w*.25),-h-6]];
 let best=null;
 for(const [dx,dy] of trials){
  const px=Math.max(w/2+4,Math.min(canvasW-w/2-4,x+dx));
  const py=Math.max(h+4,Math.min(canvasH-4,y+dy));
  const box={x:px-w/2,y:py-h,w,h};
  let overlap=0;for(const occupied of l.occupied)overlap+=rectOverlap(box,occupied);
  const cost=overlap*20+Math.abs(px-x)*.9+Math.abs(py-y)*1.25;
  if(!best||cost<best.cost)best={x:px,y:py,box,cost};
  if(cost<.001)break;
 }
 if(best)l.occupied.push(best.box);
 return best||{x,y};
}
function drawStack(c,titles,x,y,width=234,size=27,options={}){
 if(!Array.isArray(titles)||!titles.length||!scope||!c.canvas?.parentElement||typeof c.getTransform!=='function')return false;
 const cv=c.canvas,l=layer(cv);if(!l)return false;
 const q=l.geometry||(l.geometry={sx:cv.clientWidth/cv.width,sy:cv.clientHeight/cv.height,
  left:cv.offsetLeft,top:cv.offsetTop,w:cv.clientWidth,h:cv.clientHeight});
 if(!q.w||!q.h)return false;
 const m=c.getTransform();const scale=Math.hypot(m.a*q.sx,m.b*q.sy);
 let px=(m.a*x+m.c*y+m.e)*q.sx,py=(m.b*x+m.d*y+m.f)*q.sy;
 if(px<0||px>q.w||py<0||py>q.h)return true;
 // Use natural HTML text widths instead of stretching a fixed-width SVG row.
 // This makes short badges (e.g. "Vạn Kiếm") hug the glyphs while long titles stay legible.
 const rank=Number.isInteger(options.rank)&&options.rank>=0&&options.rank<5?options.rank:null;
 const font=Math.max(12,Math.min(20,Math.round(size*scale)));
 const rowH=Math.ceil(font*1.1)+4, gap=4;
 const maxAllowed=Math.max(1,Math.floor((py-6+gap)/(rowH+gap)));
 const selected=titles.filter(t=>t&&t[0]).slice(0,options.mode==='single'?1:Math.min(3,maxAllowed));
 if(!selected.length)return true;
 const mode=options.mode==='single'?'single':'stack';
 const maxW=Math.max(50,Math.min(240,q.w-8));
 const requestedW=Math.max(70,Math.min(232,width*scale*1.55));
 const limit=Math.round(Math.min(maxW,requestedW));
 // Cache glyph width per text + font to avoid repeated measurement on every frame.
 if(!drawStack.measureCtx)drawStack.measureCtx=document.createElement('canvas').getContext('2d');
 if(!drawStack.measureCache)drawStack.measureCache=new Map();
 const mc=drawStack.measureCtx,cache=drawStack.measureCache;
 const widths=selected.map(([label])=>{
  const text=String(label),key=font+'|'+text;
  let measured=cache.get(key);
  if(measured===undefined){
   if(mc){mc.font='900 '+font+'px "TienMon VN",system-ui,sans-serif';measured=mc.measureText(text).width;}
   else measured=text.length*font*.7;
   if(cache.size>512)cache.clear();
   cache.set(key,measured);
  }
  return Math.min(limit,Math.max(30,Math.ceil(measured+10))); // 4px padding each side + border
 });
 const w=Math.max(...widths);
 const h=selected.length*rowH+(selected.length-1)*gap;
 const pos=choosePosition(l,px,py,w,h,q.w,q.h,mode);
 px=Math.min(q.w-w/2-3,Math.max(w/2+3,pos.x));
 py=pos.y;
 let n=l.nodes[l.used++];
 if(!n){
  const root=document.createElement('div');root.className='tm-title-hd';
  l.el.append(root);n={root,rows:[],key:null,pos:null,font:null,width:null};l.nodes.push(n);
 }
 const root=n.root;root.hidden=false;root.classList.toggle('tm-title-single',mode==='single');
 root.classList.toggle('tm-title-top5',rank!==null);
 if(rank!==null)root.dataset.topRank=String(rank+1);else delete root.dataset.topRank;
 root.classList.remove('tm-title-sparkle');
 const key=String(rank)+'|'+selected.map(([label,theme])=>String(theme)+'|'+String(label)).join('\u001f');
 if(n.key!==key){
  n.key=key;
  for(let i=0;i<selected.length;i++){
   let item=n.rows[i];
   if(!item){
    const chip=document.createElement('div'),ink=document.createElement('span');
    chip.className='tm-title-chip';ink.className='tm-title-text';chip.append(ink);root.append(chip);
    item={chip,ink};n.rows[i]=item;
   }
   const [label,theme]=selected[i],colors=themes[theme]||themes[6];
   item.chip.hidden=false;item.ink.textContent=String(label);
   item.chip.style.setProperty('--title-light',colors[0]);
   item.chip.style.setProperty('--title-edge',colors[2]);
   if(rank!==null){const rc=rankColors[rank];item.chip.style.setProperty('--rank-edge',rc[1]);}
   else item.chip.style.removeProperty('--rank-edge');
  }
  for(let i=selected.length;i<n.rows.length;i++)n.rows[i].chip.hidden=true;
 }
 const transform=`translate3d(${Math.round(q.left+px)}px,${Math.round(q.top+py)}px,0) translate(-50%,${mode==='single'?'-50%':'-100%'})`;
 if(n.pos!==transform){n.pos=transform;root.style.transform=transform;}
 const fs=font+'px',ws=limit+'px';
 if(n.font!==fs){n.font=fs;root.style.fontSize=fs;}
 if(n.width!==ws){n.width=ws;root.style.maxWidth=ws;root.style.width='max-content';}
 return true;
}

function draw(c,text,theme,x,y,width=190,size=27){
 return drawStack(c,[[text,theme]],x,y,width,size,{mode:'single'});
}
// Canvas fallback for a renderer without an HTML title layer.
function paint(c,text,theme,x,y,width=234,size=27){
 if(draw(c,text,theme,x,y,width,size))return true;
 const t=themes[theme]||themes[6];c.save();
 c.font=`800 ${size}px "TienMon VN",sans-serif`;
 c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=3;
 c.strokeStyle='#07101C';c.strokeText(text,x,y,width);
 const rainbow=['#ffa4c6','#ffc18b','#fff1a2','#a6ffc9','#92eeff','#b2c4ff','#ecb5ff'];
 const gradient=c.createLinearGradient(x-width/2,y,x+width/2,y);
 rainbow.forEach((col,i)=>gradient.addColorStop(i/(rainbow.length-1),col));
 c.fillStyle=gradient;c.shadowBlur=0;c.fillText(text,x,y,width);c.restore();return true;
}
g.SECT_TITLE_HD={begin,end,paint,draw,drawStack,mountRankFrame,themes};
})(globalThis);
