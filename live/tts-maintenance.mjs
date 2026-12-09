import fs from 'node:fs/promises';
import path from 'node:path';
export const TTS_SWEEP_INTERVAL_MS=5*60_000;
export const TTS_RETENTION_MS=5*60_000;
const TEMP_TTS=/^tts_\d+_\d+\.mp3$/;
export function ttsFileName(url){const match=/^\/live\/tts\/(tts_\d+_\d+\.mp3)$/.exec(String(url||''));return match?.[1]||null;}
export class TtsMaintenance{
 constructor(directory){this.directory=directory;this.leases=new Map();this.running=false;}
 protect(owner,urls,now=Date.now()){
  if(!Array.isArray(urls))return;
  this.leases.set(owner,{until:now+120_000,files:new Set(urls.slice(0,200).map(ttsFileName).filter(Boolean))});
 }
 protected(name,now){for(const [owner,lease]of this.leases){if(lease.until<=now){this.leases.delete(owner);continue;}if(lease.files.has(name))return true;}return false;}
 async sweep(now=Date.now()){
  if(this.running)return {deleted:0,failed:0,skipped:true};this.running=true;let deleted=0,failed=0;
  try{
   // Expire stale leases even if the folder is empty.
   this.protected('',now);
   const files=await fs.readdir(this.directory);
   for(const name of files){if(!TEMP_TTS.test(name)||this.protected(name,now))continue;
    try{const file=path.join(this.directory,name),stat=await fs.lstat(file);if(!stat.isFile()||stat.isSymbolicLink()||now-stat.mtimeMs<TTS_RETENTION_MS||this.protected(name,now))continue;await fs.unlink(file);deleted++;}
    catch(e){if(e.code!=='ENOENT')failed++;}
   }
  }finally{this.running=false;}
  return {deleted,failed,skipped:false};
 }
}
// Only publish complete, non-empty audio; a premature close is not a valid MP3.
export function collectTtsAudio(stream,timeoutMs=60000){
 return new Promise((resolve,reject)=>{const chunks=[];let done=false;
  const finish=(error)=>{if(done)return;done=true;clearTimeout(timer);stream.off('data',onData);stream.off('end',onEnd);stream.off('close',onClose);if(error){reject(error);try{stream.destroy();}catch{}}else resolve(Buffer.concat(chunks));};
  const onData=chunk=>chunks.push(Buffer.from(chunk)),onEnd=()=>finish(chunks.some(c=>c.length)?null:new Error('TTS trả về âm thanh rỗng')),onClose=()=>{if(!done)finish(new Error('Luồng TTS đóng trước khi đọc xong'));};
  const timer=setTimeout(()=>finish(new Error('TTS quá thời gian tạo âm thanh')),timeoutMs);
  stream.on('data',onData);stream.once('end',onEnd);stream.once('close',onClose);stream.once('error',error=>finish(error));
 });
}
