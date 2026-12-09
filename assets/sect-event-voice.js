let eventVoiceKind='';
function stopEventVoice(){eventVoiceKind='';if(typeof liveVoiceQueue!=='undefined')liveVoiceQueue.cancel(meta=>meta.tag==='event');}
function playEventVoice(event){if(!['tree','treasure'].includes(event.kind)||!settings[event.kind+'Voice']||!event.url||event.expiresAt<=Date.now())return;eventVoiceKind=event.kind;queueTTS(event.url,null,{...event,tag:'event',maxSeconds:5,voiceKey:event.kind+':'+event.key});}
