// Render-only budgets: no character stats, attacks or server tick rates are changed.
const mainNameTextures=new Map();
const MAIN_UI_SUPERSAMPLE=4; // V13.29.38 HD Graphics V2: 4x UI supersampling for courtyard labels.
function mainRenderSimple(v,total,now){
 if(total<36||v.mainLeader||v.glow>.2||(v.attackUntil||0)>now)return false;
 if(typeof directAscensionLift==='function'&&directAscensionLift(v)>0)return false;
 return !(typeof playerCamera!=='undefined'&&playerCamera?.id===v.id&&Date.now()<playerCamera.until);
}
function drawMainNameLayer(c,v,x,nameY,realmY,labelScale,realmFs,gap,av,reduced){
 const extra=typeof liveDaoNameHeight==='function'?liveDaoNameHeight(v,21):0;nameY-=extra;
 const style=v.skin==='master'||v.coins>=99?'gold':'';
 // Keep two label lines readable without growing into the neighbouring seat.
 gap=Math.max(86,Math.min(gap,180));
 if(!v._renderSimple||typeof document==='undefined'||!document.createElement){if(typeof drawLiveName==='function')drawLiveName(c,v,x,nameY,{font:21,width:gap});else tag(v.name,x,nameY,labelScale,style,av,gap,c);drawSectRealm(c,v.tuvi,x,realmY,realmFs,gap);return;}
 const label=sectRealmLabel(v.tuvi),key=JSON.stringify([typeof liveDaoName==='function'&&liveDaoName(v),typeof liveDaoHeart==='function'&&liveDaoHeart(v),v.name,style,typeof liveRoleNameColor==='function'&&liveRoleNameColor(v),typeof liveNameFocus==='function'&&liveNameFocus(v),v.avatar||'',!!av,typeof liveAvatarSlot==='function'&&liveAvatarSlot(v),typeof liveAvatarUrl==='function'&&!!liveAvatarImage(liveAvatarUrl(v)),labelScale,realmFs,gap,label,realmY-nameY,!!reduced,v.pvpWeeklyTitle?.rank||0,v.pvpWeeklyTitle?.expiresAt||0]);
 let texture=mainNameTextures.get(key);
 if(texture){mainNameTextures.delete(key);mainNameTextures.set(key,texture);}
 if(!texture){
  const canvas=document.createElement('canvas');if(!canvas?.getContext){if(typeof drawLiveName==='function')drawLiveName(c,v,x,nameY,{font:21,width:gap});else tag(v.name,x,nameY,labelScale,style,av,gap,c);drawSectRealm(c,v.tuvi,x,realmY,realmFs,gap);return;}
  const width=Math.ceil(Math.max(80,Math.min(220,gap+30))),height=Math.ceil(Math.max(64,realmY-nameY+realmFs+44));canvas.width=width*MAIN_UI_SUPERSAMPLE;canvas.height=height*MAIN_UI_SUPERSAMPLE;
  const b=canvas.getContext('2d');if(!b){if(typeof drawLiveName==='function')drawLiveName(c,v,x,nameY,{font:21,width:gap});else tag(v.name,x,nameY,labelScale,style,av,gap,c);drawSectRealm(c,v.tuvi,x,realmY,realmFs,gap);return;}b.scale(MAIN_UI_SUPERSAMPLE,MAIN_UI_SUPERSAMPLE);if(typeof drawLiveName==='function')drawLiveName(b,v,width/2,22,{font:21,width:gap,cache:false,titles:false});else tag(v.name,width/2,22,labelScale,style,av,gap,b,false);drawSectRealm(b,v.tuvi,width/2,22+realmY-nameY,realmFs,gap);
  texture={canvas,width,height};mainNameTextures.set(key,texture);if(mainNameTextures.size>160)mainNameTextures.delete(mainNameTextures.keys().next().value);
 }
 c.drawImage(texture.canvas,x-texture.width/2,nameY-22,texture.width,texture.height);
}
