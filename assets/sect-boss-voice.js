let bossVoicePhase='';
function stopBossVoice(){bossVoicePhase='';if(typeof liveVoiceQueue!=='undefined')liveVoiceQueue.cancel(meta=>meta.tag==='boss');}
function playBossVoice(event){if(!settings.bossVoice||!event.url||event.expiresAt<=Date.now())return;bossVoicePhase=event.phase;queueTTS(event.url,null,{...event,tag:'boss',maxSeconds:5,voiceKey:'boss:'+event.encounter+':'+event.phase});}
