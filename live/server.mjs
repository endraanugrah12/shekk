import '../assets/sect-linh-trang.js';
import {SongTu} from './song-tu.mjs';
import {DaoLu,tier} from './dao-lu.mjs';
import '../assets/sect-tinh-linh.js';
import {VoiceEngine,voicePriority,normalizeVoiceText} from './voice-engine-v3.mjs';
import {SessionTitles,sanitizeStats} from './session-titles.mjs';
import {grantBossAwards,settleBossEventTop} from './boss-rewards.mjs';
import '../assets/sect-haoquang.js';
import '../assets/sect-phap-bao.js';
const LT=globalThis.SECT_LINH_TRANG;
const HQ=globalThis.SECT_HAOQUANG;
import '../assets/sect-di-hoa.js';
import '../assets/sect-linh-sung.js';
import {phapBaoCommand} from './phap-bao-command.mjs';
import {FortuitousEncounter,encounterView} from './fortuitous-encounter.mjs';
import {FactionWar,grantWarRewards,parseFactionChoice} from './faction-war.mjs';
import {PERSONAL,CombatQuestTracker} from './personal-progress.mjs';
import {TtsMaintenance,TTS_SWEEP_INTERVAL_MS} from './tts-maintenance.mjs';
import {SurvivalEvent} from './survival-event.mjs';
import {LuanVo} from './luan-vo.mjs';
import {PvpDuel,parsePvpCommand,findPvpOpponent,pvpSeasonEnd,PVP_MIN_MATCHES} from './pvp-duel.mjs';
import {applyWeeklyAward,weeklyTitle} from './pvp-weekly-awards.mjs';
import {BossAuto} from './boss-auto.mjs';
import {AbyssEvent,ABYSS_DEFAULTS,abyssConfig} from './abyss-event.mjs';
import {AbyssHeartGate} from './abyss-heart-gate.mjs';
import {IslandHunt,ISLAND_DEFAULTS,islandConfig} from './island-hunt.mjs';
import {ScheduledClockPause} from './scheduled-clock-pause.mjs';
import {rollEquipment,rollSmallStone,normalizeInventory} from './equipment-spin.mjs';
import {stableTikTokId,dailyEligibility,dailySpinGiftKey} from './daily-checkin.mjs';
import '../assets/sect-equipment.js';
// Tiên Môn · Sân Chính — live server
// Runs on the streaming PC. Serves the overlay + control panel, listens to a TikTok LIVE room,
// keeps the list of seated viewers, generates Vietnamese voice lines with Edge TTS and pushes
// everything to the overlay over WebSocket.
//
//   cd live && npm install && node server.mjs        → http://localhost:3000/live/control.html
//
import http from 'node:http';
import {BossEngine} from './boss-engine.mjs';
import {SpiritTree,TREE_DEFAULTS,treeConfig} from './spirit-tree.mjs';
import {TreasureEvent,TREASURE_DEFAULTS,treasureConfig} from './treasure-event.mjs';
import {ForgeHall,FORGE_DEFAULTS,forgeConfig,weaponLevel} from './forge-hall.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');            // repo root: serves /assets, /live
const SESSION_TITLE_FILE=path.join(__dirname,'session-titles-runtime.json');
let sessionTitles;try{sessionTitles=new SessionTitles(JSON.parse(fs.readFileSync(SESSION_TITLE_FILE,'utf8')));}catch{sessionTitles=new SessionTitles();}
function publishSessionTitles(){const state=sessionTitles.view(),byId=new Map(state.free.map(p=>[p.id,p]));for(const v of viewers.values())v.sessionTitle=byId.get(v.id)||null;try{fs.writeFileSync(SESSION_TITLE_FILE+'.tmp',JSON.stringify(sessionTitles.data()));fs.renameSync(SESSION_TITLE_FILE+'.tmp',SESSION_TITLE_FILE);}catch(e){addLog('Lỗi lưu danh hiệu phiên: '+e.message);}broadcast({t:'sessionTitles',state});}

const TTS_DIR = path.join(__dirname, 'tts');
fs.mkdirSync(TTS_DIR, { recursive: true });
for (const f of fs.readdirSync(TTS_DIR)) { if(/^(?:tts_\d+_\d+|boss-voice-[\w-]+)\.mp3$/.test(f))try { fs.unlinkSync(path.join(TTS_DIR, f)); } catch {} }
const PORT = +process.env.PORT || 8000;

/* ------------------------------------------------------------------ state */
let voiceGeneration=0;
const settings = {
  auraMode:'balanced',auraEnabled:true,auraSize:100,auraOpacity:100,renderMode:'smooth',avatarEnabled:true,daoNameEnabled:true,winterEnabled:true,combatSound:true,combatVolume:45,bossCameraMode:"medium",breakthroughVoice:true,breakthroughSound:true,breakthroughVolume:70,bossVoice:false,treeVoice:true,treasureVoice:true,welcomeVoice:true,spinEnabled:true,
  giftTuviRate:20,heartTuviRate:1,
  title: 'Tiên Môn · Sân Chính',
  subtitle: 'Tĩnh tâm tu luyện · Vấn đạo phi thăng',
  voice: 'vi-VN-NamMinhNeural',      // or vi-VN-HoaiMyNeural
  voiceVolume:85,
  pitch: -5,                        // Hz
  rate: 0,                         // %
  music: true, musicMode:"alternate", musicVolume:25, musicFade:true, musicDuck:true, mo: true, moBpm: 52,
  autoChant: true, chantEveryMin: 3,
  seatMode: '60',                    // Main arena has a fixed 60-seat limit
  joinOnEnter: false,                // also seat viewers who only enter the room
  gifts: { readAll: true, minDiamonds: 1 },
};
const VOICE_SETTINGS_FILE=path.join(__dirname,'voice-v1327-settings.json');
try{const v=JSON.parse(fs.readFileSync(VOICE_SETTINGS_FILE,'utf8'));if(['vi-VN-NamMinhNeural','vi-VN-HoaiMyNeural'].includes(v.voice))settings.voice=v.voice;for(const [k,min,max] of [['pitch',-50,50],['rate',-50,50],['voiceVolume',0,100]])if(Number.isFinite(v[k]))settings[k]=Math.max(min,Math.min(max,v[k]));}catch{}
const MUSIC_SETTINGS_FILE=path.join(__dirname,'music-v13263-settings.json');
try{const m=JSON.parse(fs.readFileSync(MUSIC_SETTINGS_FILE,'utf8'));if(['first','second','alternate','random'].includes(m.musicMode))settings.musicMode=m.musicMode;if(Number.isFinite(m.musicVolume))settings.musicVolume=Math.max(0,Math.min(100,m.musicVolume));for(const k of ['music','musicFade','musicDuck'])if(typeof m[k]==='boolean')settings[k]=m[k];}catch{}
const AURA_SETTINGS_FILE=path.join(__dirname,"aura-settings.json");
try{const a=JSON.parse(fs.readFileSync(AURA_SETTINGS_FILE,"utf8"));if(["low","balanced","high"].includes(a.auraMode))settings.auraMode=a.auraMode;settings.auraEnabled=a.auraEnabled!==false;settings.auraSize=Math.max(50,Math.min(110,Number(a.auraSize)||100));settings.auraOpacity=Math.max(10,Math.min(100,Number(a.auraOpacity)||100));}catch{}
const RENDER_MODE_FILE=path.join(__dirname,'render-v1320-settings.json');
try{const persisted=JSON.parse(fs.readFileSync(RENDER_MODE_FILE,'utf8'));if(['auto','smooth','quality'].includes(persisted.renderMode))settings.renderMode=persisted.renderMode;if(typeof persisted.daoNameEnabled==='boolean')settings.daoNameEnabled=persisted.daoNameEnabled;if(typeof persisted.avatarEnabled==='boolean')settings.avatarEnabled=persisted.avatarEnabled;if(typeof persisted.winterEnabled==='boolean')settings.winterEnabled=persisted.winterEnabled;}catch{}
const conversionFile=path.join(__dirname,'gift-conversion.json');
try{const o=JSON.parse(fs.readFileSync(conversionFile,'utf8'));for(const k of ['giftTuviRate','heartTuviRate'])if(Number.isFinite(o[k]))settings[k]=Math.max(0,Math.min(1000000,Math.floor(o[k])));}catch{}
const EVENT_VOICE_FILE=path.join(__dirname,'event-voice-settings.json');
try{const flags=JSON.parse(fs.readFileSync(EVENT_VOICE_FILE,'utf8'));for(const key of ['treeVoice','treasureVoice','welcomeVoice','spinEnabled'])if(typeof flags[key]==='boolean')settings[key]=flags[key];}catch{}
const ENCOUNTER_FILE=path.join(__dirname,'encounter-settings.json');
let encounterInitial={};try{encounterInitial=JSON.parse(fs.readFileSync(ENCOUNTER_FILE,'utf8'));}catch{}
const encounters=new FortuitousEncounter(encounterInitial);
function publishEncounters(){broadcast({t:'encounterState',encounters:encounters.snapshot()});}
const TREE_CONFIG_FILE=path.join(__dirname,'spirit-tree-settings.json');
let initialTreeSettings=TREE_DEFAULTS;
try{initialTreeSettings=treeConfig({...TREE_DEFAULTS,...JSON.parse(fs.readFileSync(TREE_CONFIG_FILE,'utf8'))});}catch{}
const spiritTree=new SpiritTree(initialTreeSettings);
function publishTree(){const state=spiritTree.snapshot();broadcast({t:'spiritTree',tree:state});announceEventVoice('tree',state);}
function persistTree(){try{fs.writeFileSync(TREE_CONFIG_FILE,JSON.stringify(spiritTree.config,null,2));}catch(e){addLog('Không lưu được cài đặt Linh Thụ: '+e.message);}}
const TREASURE_FILE=path.join(__dirname,'treasure-settings.json');
let treasureSettings=TREASURE_DEFAULTS;
try{treasureSettings=treasureConfig({...TREASURE_DEFAULTS,...JSON.parse(fs.readFileSync(TREASURE_FILE,'utf8'))});}catch{}
const treasure=new TreasureEvent(treasureSettings);
function publishTreasure(){const state=treasure.snapshot();broadcast({t:'treasure',treasure:state});announceEventVoice('treasure',state);}
function persistTreasure(){try{fs.writeFileSync(TREASURE_FILE,JSON.stringify(treasure.config,null,2));}catch(e){addLog('Không lưu được Bí Cảnh: '+e.message);}}
const FORGE_CONFIG_FILE=path.join(__dirname,'forge-settings.json');
let forgeInitial=FORGE_DEFAULTS;try{forgeInitial=forgeConfig({...FORGE_DEFAULTS,...JSON.parse(fs.readFileSync(FORGE_CONFIG_FILE,'utf8'))});}catch{}
const forgeHall=new ForgeHall(forgeInitial);
function publishForge(){broadcast({t:'forge',forge:forgeHall.snapshot()});}
function saveForgeConfig(){try{fs.writeFileSync(FORGE_CONFIG_FILE,JSON.stringify(forgeHall.config,null,2));}catch(e){addLog('Không lưu cấu hình Thần Binh Các: '+e.message);}}
const ABYSS_FILE=path.join(__dirname,'abyss-settings.json');
let initialAbyss=ABYSS_DEFAULTS;try{initialAbyss=abyssConfig({...ABYSS_DEFAULTS,...JSON.parse(fs.readFileSync(ABYSS_FILE,'utf8'))});}catch{}
const abyss=new AbyssEvent(initialAbyss);
const abyssHeartGate=new AbyssHeartGate(5000);
// Đảo Săn Boss: 10 đảo nổi, bot và đạo hữu săn quái + boss (xem island-hunt.mjs).
const ISLAND_FILE=path.join(__dirname,'island-settings.json');
let initialIsland=ISLAND_DEFAULTS;try{initialIsland=islandConfig({...ISLAND_DEFAULTS,...JSON.parse(fs.readFileSync(ISLAND_FILE,'utf8'))});}catch{}
const island=new IslandHunt(initialIsland);
function publishIsland(){broadcast({t:'island',island:island.snapshot()});}
function persistIsland(){try{fs.writeFileSync(ISLAND_FILE,JSON.stringify(island.config,null,2));}catch(e){addLog('Không lưu được Đảo Săn Boss: '+e.message);}}
function publishAbyssHeartGate(){broadcast({t:'abyssHeartGate',gate:abyssHeartGate.snapshot()});}
function chargeAbyssHeartGate(count){
 if(abyss.phase==='active'||abyssHeartGate.ready)return;
 abyssHeartGate.add(count);publishAbyssHeartGate();
 if(abyssHeartGate.ready){
  addLog('❤️ Đủ 5.000 tim: Thâm Uyên đã sẵn sàng, chờ sân trống để tự mở.');
  openAbyssWithHearts();
 }
}

function openAbyssWithHearts(){
 if(!abyssHeartGate.ready||!eventFree()||!viewers.size)return false;
 if(!abyss.start([...viewers.values()]))return false;
 abyssHeartGate.consume();publishAbyssHeartGate();publishAbyss();
 addLog('❤️ Đủ 5.000 tim tại sân chính! Bí Cảnh Thâm Uyên mở tự động, '+abyss.players.size+' đạo hữu đã nhập cảnh.');
 return true;
}
let abyssDefeatVoiceKey='';
function publishAbyss(){
 const state=abyss.snapshot();broadcast({t:'abyss',abyss:state});
 const defeat=state.bossDefeat;if(!defeat||defeat.key===abyssDefeatVoiceKey)return;
 abyssDefeatVoiceKey=defeat.key;
 if(state.phase==='active'&&state.config.bossDefeatVoice!==false&&Date.now()<defeat.expiresAt)
  say('Đạo hữu '+spoken(defeat.name)+' đã kết liễu Thâm Uyên Ma Chủ!',{tag:'abyssBossDefeat',eventId:state.round,token:defeat.key,expiresAt:defeat.expiresAt,maxSeconds:5});
}
function persistAbyss(){try{fs.writeFileSync(ABYSS_FILE,JSON.stringify(abyss.config,null,2));}catch(e){addLog('Không lưu được Bí Cảnh Thâm Uyên: '+e.message);}}
// Independent durable daily ledger survives restarts and player seat rotation.
const DAILY_CHECKIN_FILE=path.join(__dirname,'daily-checkin-data.json');
let dailyCheckinLedger={};try{const parsed=JSON.parse(fs.readFileSync(DAILY_CHECKIN_FILE,'utf8'));if(parsed&&typeof parsed==='object'&&!Array.isArray(parsed))dailyCheckinLedger=parsed;}catch{}
function persistDailyCheckin(){
 const tmp=DAILY_CHECKIN_FILE+'.tmp';fs.writeFileSync(tmp,JSON.stringify(dailyCheckinLedger));fs.renameSync(tmp,DAILY_CHECKIN_FILE);
}
function claimDailyWheel(v,accountId){
 if(!v||v.demo||String(v.id).startsWith('sim_'))return {ok:false,reason:'identity'};
 const eligibility=dailyEligibility(dailyCheckinLedger,accountId);
 if(!eligibility.ok)return eligibility;
 // The free wheel uses the 30-xu equipment pool and the same 25-stone base.
 // It never charges coins and does not invoke the paid-gift handler.
 const spin=rollEquipment(v,30,{enabled:true,giftKey:dailySpinGiftKey(accountId,eligibility.day)});
 if(!spin)return {ok:false,reason:'spin'};
 dailyCheckinLedger[accountId]=eligibility.day;
 try{persistDailyCheckin();}catch(e){delete dailyCheckinLedger[accountId];addLog('Điểm danh: không thể lưu lượt: '+e.message);return {ok:false,reason:'save'};}
 const personal=PERSONAL.state(v);const granted=Math.max(0,Math.min(LT.bonusStones(v,spin.stoneReward||0),1000000000-personal.dust));personal.dust+=granted;HQ.grant(v,2);
 spin.stoneReward=granted;spin.stoneBalance=personal.dust;spin.freeDaily=true;spin.day=eligibility.day;
 saveCultivation();broadcast({t:'cultivation',viewers:[pub(v)]});broadcast({t:'equipmentSpin',player:{id:v.id,name:v.name},...spin});
 addLog('Điểm danh '+v.name+': 1 lượt quay miễn phí, +'+granted+' Linh Thạch, vật phẩm '+spin.itemId);
 return {ok:true,day:eligibility.day,stoneReward:granted};
}
const CULTIVATION_FILE=path.join(__dirname,'cultivation-data.json');
/* Lưu cảnh giới (tu vi, hệ, sát thương tim/quà, danh hiệu) theo ID người xem → còn nguyên ở buổi LIVE sau.
   Có 2 bản sao lưu: .bak (cập nhật mỗi phút) và .session.bak (chụp lúc mở máy chủ). File chính hỏng thì tự đọc lại từ bản sao lưu. */
const readProfiles=f=>{try{const o=JSON.parse(fs.readFileSync(f,'utf8'));return o&&typeof o==='object'&&!Array.isArray(o)?o:null;}catch{return null;}};
const BAK_FILE=CULTIVATION_FILE+'.bak',SESSION_BAK_FILE=CULTIVATION_FILE+'.session.bak';
let cultivationProfiles=readProfiles(CULTIVATION_FILE);
if(!cultivationProfiles){
 cultivationProfiles=readProfiles(BAK_FILE)||readProfiles(SESSION_BAK_FILE)||{};
 if(fs.existsSync(CULTIVATION_FILE))console.warn('cultivation-data.json bị lỗi, đã khôi phục từ bản sao lưu.');
}else{try{fs.copyFileSync(CULTIVATION_FILE,SESSION_BAK_FILE);}catch{}}
let lastSave={at:0,count:Object.keys(cultivationProfiles).length,ok:true},lastBak=0;
const divineWeaponName=value=>String(typeof value==='string'?value:value?.name||'').trim().slice(0,60);
function saveCultivation(){
 for(const v of viewers.values())if(!v.demo)cultivationProfiles[v.id]={...cultivationProfiles[v.id],linhTrang:LT.normalize(v.linhTrang),linhTrangTuviCarry:LT.carry(v),tinhLinh:globalThis.SECT_TINHLINH.normalize(v.tinhLinh),auraLevel:HQ.level(v),auraStone:HQ.balance(v),auraEnabled:v.auraEnabled!==false,auraPvpDay:v.auraPvpDay||null,auraPvpCount:v.auraPvpCount||0,auraTuviCarry:v.auraTuviCarry||0,encounters:v.encounters||{},personal:PERSONAL.state(v),pvpWeeklyClaims:cultivationProfiles[v.id]?.pvpWeeklyClaims||{},pvpWeeklyTitle:v.pvpWeeklyTitle||cultivationProfiles[v.id]?.pvpWeeklyTitle||null,linhSungId:(globalThis.SECT_LINH_SUNG?.petOf(v)||1),linhSungStar:(globalThis.SECT_LINH_SUNG?.starOf(v)||1),linhSungOwned:Array.isArray(v.linhSungOwned)?v.linhSungOwned:[1],diHoaStar:(globalThis.SECT_DI_HOA?.tierOf(v)??1),phapBaoTier:(globalThis.SECT_PHAP_BAO?.tierOf(v)??1),tuvi:v.tuvi,joinedAt:v.joinedAt,skin:v.skin,divineWeapon:divineWeaponName(v.divineWeapon),forgePoints:v.forgePoints||0,forgeHeartRemainder:v.forgeHeartRemainder||0,forgeLevel:v.forgeLevel||0,equipment:globalThis.SECT_EQUIPMENT.normalize(v.equipment),equipmentInventory:normalizeInventory(v.equipmentInventory,v.equipment),spinGiftKeys:(v.spinGiftKeys||[]).slice(-100),interactionDamage:v.interactionDamage||0,bossTitleRank:v.bossTitleRank||0,abyssTitleTop1:!!v.abyssTitleTop1,name:v.name,fullName:v.fullName||v.name,lastSeenAt:Date.now()};
 try{
  if(Date.now()-lastBak>60000&&readProfiles(CULTIVATION_FILE)){fs.copyFileSync(CULTIVATION_FILE,BAK_FILE);lastBak=Date.now();}
  fs.writeFileSync(CULTIVATION_FILE+'.tmp',JSON.stringify(cultivationProfiles));fs.renameSync(CULTIVATION_FILE+'.tmp',CULTIVATION_FILE);
  lastSave={at:Date.now(),count:Object.keys(cultivationProfiles).length,ok:true};
 }catch(e){lastSave={...lastSave,ok:false};console.warn('Không lưu được tu vi:',e.message);}
 try{broadcast({t:'saved',saved:lastSave},'control');}catch{}
 return lastSave.ok;
}
let flushing=false;
function flushAndExit(){if(flushing)return;flushing=true;try{saveCultivation();}catch{}process.exit(0);}
for(const sig of ['SIGINT','SIGTERM','SIGHUP','SIGBREAK'])try{process.on(sig,flushAndExit);}catch{}
const bossEngine=new BossEngine();const bossControl=bossEngine.state;
const BOSS_AUTO_FILE=path.join(__dirname,'boss-auto-settings.json');
let initialBossAuto={};try{initialBossAuto=JSON.parse(fs.readFileSync(BOSS_AUTO_FILE,'utf8'));}catch{}
const bossAuto=new BossAuto(initialBossAuto);
const LUAN_VO_FILE=path.join(__dirname,'luan-vo-settings.json'),LUAN_TITLE_FILE=path.join(__dirname,'luan-vo-title.json');
let luanConfig={},luanChampion='';try{luanConfig=JSON.parse(fs.readFileSync(LUAN_VO_FILE,'utf8'));}catch{}try{luanChampion=String(JSON.parse(fs.readFileSync(LUAN_TITLE_FILE,'utf8')).id||'');}catch{}
const luanVo=new LuanVo(luanConfig,Math.random,id=>viewers.get(id),()=>viewers.values());let luanVoiceKey='';
function saveLuanTitle(id){luanChampion=id;try{fs.writeFileSync(LUAN_TITLE_FILE,JSON.stringify({id}));}catch{addLog('Không lưu được danh hiệu Luận Võ.');}}
function publishLuanVo(){const state=luanVo.snapshot();broadcast({t:'luanVo',luanVo:state});const key=state.id+':'+state.phase;if(key===luanVoiceKey)return;luanVoiceKey=key;if(!state.config.voice)return;const line=state.phase==='countdown'?'Tiên Môn Luận Võ sắp khai mở! Đạo hữu chuẩn bị tranh tài.':state.phase==='register'?'Luận võ mở đăng ký! Gõ hashtag pê ca để tham gia.':state.phase==='result'&&state.outcome==='completed'?(state.players.find(p=>p.id===state.podium[0]?.id)?.bot?'Trận biểu diễn kết thúc! '+spoken(state.players.find(p=>p.id===state.podium[0]?.id)?.name||'võ giả')+' giành chiến thắng.':'Chúc mừng '+spoken(luanVo.players.get(luanChampion)?.name||'đạo hữu')+' đoạt ngôi Luận Võ Quán Quân!'):null;if(line)say(line,{tag:'luanVo',maxSeconds:5,eventId:state.id,phase:state.phase});}
function startLuanVo(){if(!eventFree('luanVo')){addLog('Luận Võ chờ các sự kiện khác kết thúc.');return;}if(luanVo.start()){saveLuanTitle('');broadcast({t:'luanTitle',id:''});publishLuanVo();}}

const SURVIVAL_FILE=path.join(__dirname,'survival-settings.json'),SURVIVAL_TITLE_FILE=path.join(__dirname,'survival-title.json');
let survivalConfig={},survivalChampion='';try{survivalConfig=JSON.parse(fs.readFileSync(SURVIVAL_FILE,'utf8'));}catch{}try{survivalChampion=JSON.parse(fs.readFileSync(SURVIVAL_TITLE_FILE,'utf8')).id||'';}catch{}
if(survivalConfig.durationSec===180)survivalConfig.durationSec=300;
const survival=new SurvivalEvent(survivalConfig,()=>viewers.values());let survivalVoiceKey='',survivalFinalVoiceKey='';
function saveSurvivalTitle(id){survivalChampion=id;try{fs.writeFileSync(SURVIVAL_TITLE_FILE,JSON.stringify({id}));}catch{addLog('Không lưu được danh hiệu Sinh Tồn.');}}
function publishSurvival(){const state=survival.snapshot();broadcast({t:'survival',survival:state});if(state.phase==='battle'&&state.finaleStartedAt&&survivalFinalVoiceKey!==String(state.id)){survivalFinalVoiceKey=String(state.id);if(state.config.voice)say('Chung cuộc Sinh Tồn! Chỉ còn '+state.contenders+' võ giả tranh ngôi chí tôn!',{tag:'survival',eventId:state.id,phase:'battle',cue:'finale',maxSeconds:5});}const key=state.id+':'+state.phase;if(key===survivalVoiceKey)return;survivalVoiceKey=key;if(!state.config.voice)return;const line=state.phase==='countdown'?'Loạn Đấu Sinh Tồn sắp mở! Chư vị chuẩn bị giao chiến.':state.phase==='register'?'Sinh Tồn tự lấy người trên sân. Gõ hashtag loạn đấu để giữ suất!':state.phase==='result'&&state.ranking.length?(state.ranking[0].bot?'Trận biểu diễn kết thúc! '+spoken(state.ranking[0].name)+' đứng đầu.':'Chúc mừng '+spoken(state.ranking[0].name)+' đứng đầu Loạn Đấu Sinh Tồn!'):null;if(line)say(line,{tag:'survival',eventId:state.id,phase:state.phase,maxSeconds:5});}
function startSurvival(testing=false){if(!eventFree('survival')){addLog('Sinh Tồn chờ sân trống.');return;}if(testing)fillDemo(16);if(survival.start(Date.now(),testing)){if(!testing){saveSurvivalTitle('');broadcast({t:'survivalTitle',id:''});}publishSurvival();}}
function publishBossAuto(){broadcast({t:'bossAuto',bossAuto:bossAuto.snapshot()});}
// One clock owner for all automatic schedules. While an event runs, other
// schedules stop counting rather than becoming overdue and opening in a burst.
const FACTION_AUTO_FILE=path.join(__dirname,'faction-war-settings.json');let factionAutoConfig={};try{factionAutoConfig=JSON.parse(fs.readFileSync(FACTION_AUTO_FILE,'utf8'));}catch{}
const factionWar=new FactionWar(Math.random,factionAutoConfig);
function publishFaction(){broadcast({t:'factionWar',factionWar:factionWar.snapshot()});}
const scheduledClockPause=new ScheduledClockPause();
const SONG_TU_FILE=path.join(__dirname,'song-tu-settings.json');
let songTuInitial={};try{songTuInitial=JSON.parse(fs.readFileSync(SONG_TU_FILE,'utf8'));}catch{}
// Migrate only the old standard reward; retain other operator settings.
const songTuNeedsMigration=songTuInitial.rewardSchema!==3;
if(songTuNeedsMigration&&[50,100].includes(Number(songTuInitial.reward)))songTuInitial.reward=200;
const songTu=new SongTu(Date.now(),songTuInitial);
function saveSongTuConfig(){try{fs.writeFileSync(SONG_TU_FILE+'.tmp',JSON.stringify({...songTu.config,rewardSchema:3},null,2));fs.renameSync(SONG_TU_FILE+'.tmp',SONG_TU_FILE);}catch(e){addLog('Không lưu được cấu hình Tiên Duyên Cốc: '+e.message);}}
function scheduledEntries(){return [
 {key:"songTu",enabled:songTu.enabled&&songTu.config.auto,target:songTu.nextAt,setTarget:v=>{songTu.nextAt=v;}},
 {key:'factionWar',enabled:factionWar.config.enabled,target:factionWar.nextAt,setTarget:v=>{factionWar.nextAt=v;}},
 {key:'survival',enabled:survival.config.enabled,target:survival.nextAt,setTarget:v=>{survival.nextAt=v;}},
 {key:'luanVo',enabled:luanVo.config.enabled,target:luanVo.nextAt,setTarget:v=>{luanVo.nextAt=v;}},
 {key:'boss',enabled:bossAuto.config.enabled,target:bossAuto.nextAt,setTarget:v=>{bossAuto.nextAt=v;}},
 {key:'tree',enabled:spiritTree.config.enabled,target:spiritTree.nextAt,setTarget:v=>{spiritTree.nextAt=v;}},
 {key:'treasure',enabled:treasure.config.enabled,target:treasure.nextAt,setTarget:v=>{treasure.nextAt=v;}},
 {key:'abyss',enabled:abyss.config.autoEnabled,target:abyss.nextAt,setTarget:v=>{abyss.nextAt=v;}},
 {key:'forge',enabled:forgeHall.config.enabled,target:forgeHall.nextAt,setTarget:v=>{forgeHall.nextAt=v;}}
];}
function syncScheduledClocks(now=Date.now()){
 const active=typeof pvp!=='undefined'&&pvp.busy?'pvp':factionWar.busy?'factionWar':survival.busy?'survival':luanVo.busy?'luanVo': bossControl.phase!=='idle'?'boss':spiritTree.phase!=='idle'?'tree':treasure.phase!=='idle'?'treasure':abyss.phase!=='idle'?'abyss':forgeHall.phase!=='idle'?'forge':typeof songTu!=='undefined'&&songTu.phase!=='idle'?'songTu':null;
 return scheduledClockPause.sync(now,active,scheduledEntries());
}
function activityState(){syncScheduledClocks();return [
 {key:"songTu",name:"Tiên Duyên Cốc",phase:songTu.phase,enabled:songTu.enabled,manual:!songTu.config.auto,pending:songTu.pending,nextAt:songTu.nextAt,pausedRemainingMs:scheduledClockPause.remaining("songTu"),endsAt:songTu.phase==="result"?songTu.resultUntil:songTu.endsAt},
 {key:'factionWar',name:'Tiên Ma Đại Chiến',phase:factionWar.phase,enabled:factionWar.config.enabled,nextAt:factionWar.nextAt,pausedRemainingMs:scheduledClockPause.remaining('factionWar'),endsAt:factionWar.phase==='result'?factionWar.resultUntil:factionWar.deadline},
 {key:'survival',name:'Loạn Đấu Sinh Tồn',phase:survival.phase,enabled:survival.config.enabled,nextAt:survival.nextAt,endsAt:survival.deadline,pausedRemainingMs:scheduledClockPause.remaining('survival')},
 {key:'pvp',name:'Tỉ Thí 1v1',phase:pvp.phase,enabled:true,nextAt:0,endsAt:pvp.deadline},
 {key:'luanVo',pausedRemainingMs:scheduledClockPause.remaining('luanVo'),name:'Tiên Môn Luận Võ',phase:luanVo.phase,enabled:luanVo.config.enabled,nextAt:luanVo.nextAt,endsAt:luanVo.deadline},
 {key:'boss',pausedRemainingMs:scheduledClockPause.remaining('boss'),name:'Boss Thiên Kiếp',phase:bossControl.phase,enabled:bossAuto.config.enabled,nextAt:bossAuto.nextAt,endsAt:bossControl.phase==='countdown'?bossControl.deadline:bossControl.phase==='battle'?bossControl.battleDeadline:bossControl.phase==='result'?bossControl.resultUntil:0},
 {key:'tree',pausedRemainingMs:scheduledClockPause.remaining('tree'),name:'Linh Thụ Giáng Thế',phase:spiritTree.phase,enabled:spiritTree.config.enabled,nextAt:spiritTree.nextAt,endsAt:spiritTree.phase==='growth'?spiritTree.deadline:spiritTree.phase==='result'?spiritTree.resultUntil:0},
 {key:'treasure',pausedRemainingMs:scheduledClockPause.remaining('treasure'),name:'Bí Cảnh Tầm Bảo',phase:treasure.phase,enabled:treasure.config.enabled,nextAt:treasure.nextAt,endsAt:treasure.phase==='choose'?treasure.deadline:treasure.phase==='result'?treasure.resultUntil:0},
 {key:'abyss',pausedRemainingMs:scheduledClockPause.remaining('abyss'),name:'Bí Cảnh Thâm Uyên',phase:abyss.phase,enabled:abyss.config.autoEnabled||abyssHeartGate.ready,nextAt:abyss.nextAt,endsAt:abyss.phase==='active'?abyss.endsAt:0,heartReady:abyssHeartGate.ready},
 {key:'forge',pausedRemainingMs:scheduledClockPause.remaining('forge'),name:'Thần Binh Các',phase:forgeHall.phase,enabled:forgeHall.config.enabled,nextAt:tiktokState.status==='connected'?forgeHall.nextAt:0,endsAt:forgeHall.phase==='active'?forgeHall.endsAt:0}
 ].filter(r=>r.key!=='songTu'||r.enabled);}
function eventFree(except){return (except==="songTu"||typeof songTu==="undefined"||songTu.phase==="idle")&&(except==='factionWar'||typeof factionWar==='undefined'||!factionWar.busy)&&(except==='survival'||!survival.busy)&&(except==='luanVo'||!luanVo.busy)&&(typeof pvp==='undefined'||!pvp.busy)&&(except==='boss'||bossControl.phase==='idle')&&(except==='tree'||spiritTree.phase==='idle')&&(except==='treasure'||treasure.phase==='idle')&&(except==='forge'||forgeHall.phase==='idle')&&(except==='abyss'||abyss.phase==='idle')&&(except==='island'||typeof island==='undefined'||island.phase==='idle');}
// A charged heart gate has priority over every other scheduled event.
// Manual event starts still obey the existing eventFree() concurrency lock.
function autoEventFree(except){syncScheduledClocks();return tiktokState.status==='connected'&&!abyssHeartGate.ready&&eventFree(except);}


function controlBoss(action,seconds=15,options={}){
 const ok=action==='start'?bossEngine.start({...options,seconds}):action==='reschedule'?bossEngine.reschedule(seconds):bossEngine.end();
 if(ok){if(action!=='reschedule')bossAuto.reset();publishBossState();publishBossAuto();}
}

const breakthroughSeen=new Map(),tierSeen=new Map();
const welcomedIds=new Set(Object.keys(cultivationProfiles));let welcomeSequence=0;
// V13.22 ranked duels are saved separately from cultivation profiles.
const PVP_DATA_FILE=path.join(__dirname,'pvp-ladder-data.json');
let initialPvp={};
for(const file of [PVP_DATA_FILE,PVP_DATA_FILE+'.bak']){
 try{const value=JSON.parse(fs.readFileSync(file,'utf8'));if(value&&typeof value==='object'&&!Array.isArray(value)){initialPvp=value;break;}}catch{}
}
const pvp=new PvpDuel(initialPvp);
let pvpWeekNotice='';
function persistPvp(){
 const tmp=PVP_DATA_FILE+'.tmp';
 try{
  if(fs.existsSync(PVP_DATA_FILE)){
    try{const previous=JSON.parse(fs.readFileSync(PVP_DATA_FILE,'utf8'));if(previous?.players)fs.copyFileSync(PVP_DATA_FILE,PVP_DATA_FILE+'.bak');}catch{}
  }
  fs.writeFileSync(tmp,JSON.stringify(pvp.data(),null,2),'utf8');fs.renameSync(tmp,PVP_DATA_FILE);pvp.pendingSave=false;return true;
 }
 catch(e){addLog('Không lưu được xếp hạng PvP: '+e.message);return false;}
}
// Archive first, then credit individual profiles. Profile marker + wallet are written
// together to cultivation-data.json; this prevents double credit if the process
// crashes after credit but before the PvP ledger's paidAt field is saved.
function settlePvpWeeklyRewards(){
 let applied=0,recordChanged=false;
 for(const award of pvp.pendingAwards()){
  if(!award?.id||/^sim_|^bot_|^demo_/i.test(award.id)){pvp.markRewardPaid(award.season,award.id);recordChanged=true;continue;}
  const profile=cultivationProfiles[award.id],online=viewers.get(award.id);
  if(!profile&&!online)continue; // Keep the award pending until the real account returns.
  const persisted=profile||{},wallet=online?PERSONAL.state(online):PERSONAL.normalize(persisted.personal||{},Date.now(),persisted.tuvi||0);
  if(persisted.pvpWeeklyClaims&&Object.hasOwn(persisted.pvpWeeklyClaims,award.season)){
   if(pvp.markRewardPaid(award.season,award.id)){recordChanged=true;}
   continue;
  }
  const originalWallet=wallet.dust,oldClaims=persisted.pvpWeeklyClaims,oldTitle=persisted.pvpWeeklyTitle,oldOnlineTitle=online?.pvpWeeklyTitle;
  const result=applyWeeklyAward(persisted,wallet,award);
  if(!result.ok)continue;
  if(!profile)cultivationProfiles[award.id]=persisted;
  persisted.personal=wallet;
  if(online)online.pvpWeeklyTitle=persisted.pvpWeeklyTitle;
  if(!saveCultivation()){
   wallet.dust=originalWallet;
   if(oldClaims===undefined)delete persisted.pvpWeeklyClaims;else persisted.pvpWeeklyClaims=oldClaims;
   if(oldTitle===undefined)delete persisted.pvpWeeklyTitle;else persisted.pvpWeeklyTitle=oldTitle;
   if(online)online.pvpWeeklyTitle=oldOnlineTitle;
   continue;
  }
  if(pvp.markRewardPaid(award.season,award.id)){recordChanged=true;applied++;}
  if(online)broadcast({t:'cultivation',viewers:[pub(online)]});
  addLog('🏆 Thưởng PvP mùa '+award.season+': '+award.name+' hạng '+award.rank+' +'+result.granted+' Linh Thạch.');
 }
 if(recordChanged)persistPvp();
 if(applied)publishPvp();
 return applied;
}
function publishPvp(){broadcast({t:'pvpDuel',pvp:pvp.snapshot()});}
function pvpHonorNotice(){
 const latest=pvp.latestHonor();
 broadcast({t:'pvpHonor',season:latest?.season||'',winners:(latest?.winners||[]).slice(0,10).map(({name,rank,stones,title})=>({name,rank,stones,title})),until:Date.now()+10000});
}
function pvpNotice(message){broadcast({t:'pvpNotice',text:message,until:Date.now()+5500});addLog('⚔ PvP: '+message);}
const daoLu=new DaoLu(path.join(__dirname,"dao-lu-data.json"));

const viewers = new Map();           // id -> { id, name, skin, avatar, coins, joinedAt, lastAt, lastText, lastTextAt, demo }
const startedAt = Date.now();
let tiktok = null, tiktokState = { status: 'idle', uniqueId: '', error: '' };
const log = [];
function addLog(s){ const line = `[${new Date().toLocaleTimeString('vi-VN')}] ${s}`; log.push(line); if (log.length > 300) log.shift(); broadcast({ t:'log', line }, 'control'); console.log(line); }

function capacity(){return 60;}

/* skins: sprites that exist in /assets. Walking strips exist for man / woman / granny. */
// A comment changes the outfit only when it IS the keyword (≤ 3 words), so "Đạo hữu hữu lễ" never reads as "nam".
const SKIN_WORDS = [
 ['kiemtu',['kiếm tu','kiem tu','nam']],['tientu',['tiên tu','tien tu','tiên tử','tien tu','nữ','nu']],
 ['matu',['ma tu']],['yeutu',['yêu tu','yeu tu']]
];
function skinFromText(t){
  const w = String(t).toLowerCase().normalize('NFC').replace(/[^\p{L}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
  if (!w || w.split(' ').length > 3) return null;
  for (const [skin, words] of SKIN_WORDS) if (words.some(k => w === k || w.startsWith(k + ' '))) return skin;
  return null;
}
const DEFAULT_SKINS = ['kiemtu','tientu','matu','yeutu'];

const daoOnline=id=>[...viewers.values()].find(v=>!v.demo&&v.daoAccount===id);
function daoView(v){const d=daoLu.view(v.daoAccount,daoOnline);if(!d)return null;const partner=daoOnline(d.partner);return {...d,partnerAccount:d.partner,partner:partner?.name||daoLu.index.get(v.daoAccount)?.names?.[d.partner]||'Đạo lữ (vắng mặt)'};}
function publicDao(v){const d=daoView(v);if(!d)return null;const {partnerAccount,...safe}=d;return safe;}
function refreshDao(){for(const v of viewers.values())v.daoLu=daoView(v);}
function publishDao(){refreshDao();broadcast({t:'cultivation',viewers:[...viewers.values()].map(pub)});}
function bindDao(v,id){if(v&&!v.demo&&id&&v.daoAccount!==id){for(const w of viewers.values())if(w!==v&&w.daoAccount===id){delete w.daoAccount;w.daoLu=null;}v.daoAccount=id;daoLu.remember(id,v.name);publishDao();}}
function daoNotice(text){broadcast({t:'daoLuNotice',text});addLog('Tiên Duyên: '+text);}
function daoAward(v,n,kind,receipt){if(!v?.daoAccount||v.demo)return;const old=daoLu.view(v.daoAccount,daoOnline)?.level;if(daoLu.add(v.daoAccount,n,kind,receipt)){refreshDao();const d=v.daoLu;if(d&&d.level>old){const line=v.name+' và '+d.partner+' đạt Tiên Duyên cấp '+d.level+'!';daoNotice(line);say(line,{tag:'daoLu',maxSeconds:5});publishDao();}}}
function daoChat(v,text){const m=/^#(ketduyen|dongyduyen|dongy|tuchoiduyen|giaiduyen|daolu|nangtienduyen|songtu|topdaolu)(?:\s+(.+))?$/iu.exec(text.trim());if(!m)return false;const cmd=m[1].toLowerCase(),arg=m[2]||'',id=v?.daoAccount;if(!id||v?.demo){daoNotice('Hãy nhập môn và dùng tài khoản TikTok thật.');return true;}let msg='';
 if(cmd==='topdaolu'){daoLu.rollWeek();broadcast({t:'daoWeekly',week:daoLu.week,rows:daoLu.leaderboard().map(w=>({rank:w.rank,names:w.ids.map((id,i)=>daoOnline(id)?.name||w.names[i]),points:w.points,stones:w.stones,tuvi:w.tuvi}))});return true;}
 if(cmd==='ketduyen'){const q=arg.trim().replace(/^@/,'').toLowerCase();const matched=findPvpOpponent([...viewers.values()].filter(w=>!w.demo&&w.daoAccount&&w.daoAccount!==id),q,v.id);const candidates=matched.player?[matched.player]:[];if(candidates.length!==1)msg='Không tìm thấy tên duy nhất. Dùng #ketduyen @tên TikTok.';else{const w=candidates[0];msg=daoLu.invite(id,w.daoAccount)?v.name+' mời '+w.name+' kết duyên. Người được mời gõ #dongyduyen trong 60 giây.':'Không thể mời: đã có đạo lữ, lời mời hoặc đang chờ 24 giờ.';}}
 else if(cmd==='dongyduyen'||cmd==='dongy'){msg=daoLu.accept(id,daoOnline)?'♡ '+v.name+' đã kết duyên thành công!':'Không có lời mời hợp lệ hoặc không lưu được.';}
 else if(cmd==='tuchoiduyen'){msg=daoLu.reject(id)?'Đã từ chối lời kết duyên.':'Không có lời mời.';}
 else if(cmd==='giaiduyen'){msg=arg.toLowerCase()==='xacnhan'?(daoLu.split(id)?'Đã giải duyên. Hai người chờ 24 giờ để kết duyên lại.':'Không có đạo lữ hoặc không lưu được.'):'Gõ #giaiduyen xacnhan để hủy quan hệ và điểm Tiên Duyên.';}
 else if(cmd==='songtu'){msg=songTu.join(id,daoLu.index.get(id),daoOnline);publishSongTu();}
 else {const d=daoView(v);msg=d?`${v.name} ♡ ${d.partner} · ${d.title} · Cấp ${d.level}/10\nĐiểm ${d.points}/${d.level===10?40000:tier(d.points).level<10?[0,500,1500,3000,5000,8000,12000,18000,26000,40000][d.level]:40000} · +${d.attack} Công / +${d.hp} HP / +${d.tuviPct}% Tu vi · ${d.active?'Đang cộng hưởng':'Chờ đạo lữ vào sân'}`:'Chưa kết duyên. Gõ #ketduyen @tên TikTok.';}
 if(cmd==='daolu'||cmd==='nangtienduyen'){const d=daoView(v),other=d?daoOnline(daoLu.view(id,daoOnline).partner):null;const portrait=w=>w?{name:w.name,avatar:w.avatar||'',present:true}:null;broadcast({t:'daoLuCard',self:portrait(v),other:portrait(other),data:d?{...publicDao(v),next:[0,500,1500,3000,5000,8000,12000,18000,26000,40000][Math.min(d.level,9)]}:null});return true;}
 if((cmd==='dongyduyen'||cmd==='dongy')&&msg.includes('thành công')){for(const x of daoLu.index.get(id)?.ids||[]){const w=daoOnline(x);if(w)daoLu.remember(x,w.name);}say(msg,{tag:'daoLu',maxSeconds:5});}daoNotice(msg);publishDao();return true;
}
function pub(v){
 const previousTuvi=tierSeen.get(v.id);tierSeen.set(v.id,Number(v.tuvi)||0);

 const realm=Math.min(29,Math.floor(Math.sqrt(Math.max(0,Number(v.tuvi)||0)/10000))),previous=breakthroughSeen.get(v.id);breakthroughSeen.set(v.id,realm);
 if(previous!==undefined&&realm>previous&&!survival.busy&&!luanVo.busy&&bossControl.phase==='idle'){
  const event={t:'directBreakthrough',id:v.id,name:v.name,tuvi:v.tuvi,realm,previousTuvi};broadcast(event);
  if(settings.breakthroughVoice){const generation=voiceGeneration;prepareBossVoice('breakthrough').then(url=>{if(generation===voiceGeneration&&url&&settings.breakthroughVoice)broadcast({t:'directBreakthroughVoice',id:v.id,url,expiresAt:Date.now()+5000});});}
 }

 if(previousTuvi!==undefined&&previous===realm&&!survival.busy&&!luanVo.busy&&bossControl.phase==='idle'){
  const tierAt=tv=>Math.min(10,Math.floor((tv-realm*realm*10000)/((2*realm+1)*1000))+1);
  const tier=tierAt(Number(v.tuvi)||0);if(tier>tierAt(previousTuvi))broadcast({t:'smallTier',id:v.id,name:v.name,tuvi:v.tuvi,tier});
 }

 return { daoLu:publicDao(v),linhTrang:LT.normalize(v.linhTrang),tinhLinh:globalThis.SECT_TINHLINH.normalize(v.tinhLinh),sessionTitle:v.sessionTitle||null, auraLevel:HQ.level(v),auraStone:HQ.balance(v),auraEnabled:v.auraEnabled!==false,linhSungId:(globalThis.SECT_LINH_SUNG?.petOf(v)||1),linhSungStar:(globalThis.SECT_LINH_SUNG?.starOf(v)||1),linhSungOwned:Array.isArray(v.linhSungOwned)?v.linhSungOwned:[1],diHoaStar:(globalThis.SECT_DI_HOA?.tierOf(v)??1),phapBaoTier:(globalThis.SECT_PHAP_BAO?.tierOf(v)??1),encounter:encounterView(v),spiritDust:PERSONAL.state(v).dust,pvpWeeklyTitle:weeklyTitle(v.pvpWeeklyTitle),id:v.id, name:v.name,survivalChampion:v.id===survivalChampion,luanVoChampion:v.id===luanChampion, skin:v.skin, divineWeapon:divineWeaponName(v.divineWeapon),forgePoints:v.forgePoints||0,forgeHeartRemainder:v.forgeHeartRemainder||0,forgeLevel:v.forgeLevel||0,equipment:globalThis.SECT_EQUIPMENT.normalize(v.equipment),equipmentInventory:normalizeInventory(v.equipmentInventory,v.equipment), avatar:v.avatar||'', coins:v.coins,interactionDamage:v.interactionDamage||0,bossTitleRank:v.bossTitleRank||0,abyssTitleTop1:!!v.abyssTitleTop1, tuvi:v.tuvi||0, joinedAt:v.joinedAt, demo:!!v.demo }; }
function snapshot(){ return { t:'state', songTu:songTuPublicSnapshot(), sessionTitles:sessionTitles.view(), encounters:encounters.snapshot(), settings, viewers:[...viewers.values()].map(pub), cap: capacity(), startedAt, tiktok: tiktokState,factionWar:factionWar.snapshot(),survival:survival.snapshot(),survivalChampion,luanVo:luanVo.snapshot(),luanChampion,pvp:pvp.snapshot(), bossAuto:bossAuto.snapshot(),activities:activityState(),boss:bossEngine.snapshot(),tree:spiritTree.snapshot(),treasure:treasure.snapshot(),forge:forgeHall.snapshot(),abyss:abyss.snapshot(),island:island.snapshot(),abyssHeartGate:abyssHeartGate.snapshot(),kicked:kickedList(),saved:lastSave }; }

const kicked = new Map();   // id -> tên: đạo hữu bị mời ra khỏi sân, không tự vào lại cho đến khi được cho phép
function kickedList(){ return [...kicked].map(([id, name]) => ({ id, name })); }
const personalPreviews=new Map();
function announcePersonal(v){const entries=PERSONAL.takeNotices(v);if(entries.length)broadcast({t:'questComplete',id:v.id,name:v.name,entries});}

function handlePersonalChat(v,text){
 const command=text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLowerCase().trim().replace(/\s+/g,' ');
 if(!/^#(?:nhiemvu|phangiai|doido|doidoi)(?: |$)/.test(command))return;
 let mode=command==='#nhiemvu tuan'?'weekly':'quests',result=null;
 if(command==='#phangiai'){
  const plan=PERSONAL.salvagePlan(v);personalPreviews.set(v.id,{...plan,createdAt:Date.now()});mode='salvage';result=plan;
 }else if(command==='#phangiai xacnhan'){
  result=PERSONAL.salvage(v,personalPreviews.get(v.id));personalPreviews.delete(v.id);mode='result';
 }else if(command==='#doidoi hiem'){result=PERSONAL.exchange(v,'tim');mode='result';}
 else if(command.startsWith('#doido ')){const key=command.split(' ')[1]||'';result=PERSONAL.exchange(v,key==='tim'?'':key);mode='result';}
 if(result?.ok){saveCultivation();broadcast({t:'cultivation',viewers:[pub(v)]});}
 broadcast({t:'personalProgress',mode,result,player:PERSONAL.view(v),until:Date.now()+10000});return true;
}
const MAIN_SEAT_LIMIT=60;
function seatReplacement(demo=false){
 // An incoming demonstration must never displace a real cultivator.
 return [...viewers.values()].filter(v=>!demo||v.demo).sort((a,b)=>Number(!!b.demo)-Number(!!a.demo)||(Number(a.lastAt)||0)-(Number(b.lastAt)||0)||String(a.id).localeCompare(String(b.id)))[0]||null;
}
function seat(id, name, opts = {}){
  if (!id || kicked.has(id)) return { v:null, isNew:false };
  let v = viewers.get(id),replacementIndex=-1;
  if (v){
    v.lastAt = Date.now();
    if (name) { v.fullName=String(name).slice(0,100); v.name = String(name).slice(0, 18); }
    if (opts.avatar) v.avatar = opts.avatar;
    return { v, isNew:false };
  }
  if(viewers.size>=MAIN_SEAT_LIMIT){
    const quiet=seatReplacement(!!opts.demo);if(!quiet)return {v:null,isNew:false};
    // Save before freeing the seat; automatic rotation is not a kick or a ban.
    replacementIndex=[...viewers.keys()].indexOf(quiet.id);saveCultivation();personalPreviews.delete(quiet.id);viewers.delete(quiet.id);refreshDao();broadcast({t:'leave',id:quiet.id,cap:capacity(),reason:'seat-replaced'});
  }
  v = { linhTrang:LT.normalize(cultivationProfiles[id]?.linhTrang),linhTrangTuviCarry:LT.carry(cultivationProfiles[id]),tinhLinh:globalThis.SECT_TINHLINH.normalize(cultivationProfiles[id]?.tinhLinh),sessionTitle:sessionTitles.view().free.find(p=>p.id===id)||null, auraLevel:HQ.level(cultivationProfiles[id]),auraStone:HQ.balance(cultivationProfiles[id]),auraEnabled:cultivationProfiles[id]?.auraEnabled!==false,auraPvpDay:cultivationProfiles[id]?.auraPvpDay||null,auraPvpCount:cultivationProfiles[id]?.auraPvpCount||0,auraTuviCarry:cultivationProfiles[id]?.auraTuviCarry||0,linhSungId:(globalThis.SECT_LINH_SUNG?.petOf(cultivationProfiles[id])||1),linhSungStar:(globalThis.SECT_LINH_SUNG?.starOf(cultivationProfiles[id])||1),linhSungOwned:Array.isArray(cultivationProfiles[id]?.linhSungOwned)?cultivationProfiles[id].linhSungOwned:[1],diHoaStar:(globalThis.SECT_DI_HOA?.tierOf(cultivationProfiles[id])??1),phapBaoTier:Math.max(1,(globalThis.SECT_PHAP_BAO?.tierOf(cultivationProfiles[id])??1)),encounters:{...cultivationProfiles[id]?.encounters},personal:PERSONAL.normalize(cultivationProfiles[id]?.personal,Date.now(),cultivationProfiles[id]?.tuvi),id, fullName:String(name||cultivationProfiles[id]?.fullName||id).slice(0,100), name: (name||id).slice(0, 18), skin: opts.skin || cultivationProfiles[id]?.skin || DEFAULT_SKINS[viewers.size % DEFAULT_SKINS.length],
        avatar: opts.avatar || '',pvpWeeklyTitle:cultivationProfiles[id]?.pvpWeeklyTitle||null,divineWeapon:divineWeaponName(cultivationProfiles[id]?.divineWeapon),forgePoints:Math.max(0,Number(cultivationProfiles[id]?.forgePoints)||0),forgeHeartRemainder:Math.max(0,Number(cultivationProfiles[id]?.forgeHeartRemainder)||0),forgeLevel:Math.max(0,Number(cultivationProfiles[id]?.forgeLevel)||0),equipment:globalThis.SECT_EQUIPMENT.normalize(cultivationProfiles[id]?.equipment),equipmentInventory:normalizeInventory(cultivationProfiles[id]?.equipmentInventory,cultivationProfiles[id]?.equipment),spinGiftKeys:cultivationProfiles[id]?.spinGiftKeys||[],interactionDamage:0,bossTitleRank:cultivationProfiles[id]?.bossTitleRank||0,abyssTitleTop1:!!cultivationProfiles[id]?.abyssTitleTop1, coins: 0, tuvi: opts.demo?0:Math.max(0,Number(cultivationProfiles[id]?.tuvi)||0), joinedAt: cultivationProfiles[id]?.joinedAt||Date.now(), lastAt: Date.now(), demo: !!opts.demo };
  if(replacementIndex>=0){const entries=[...viewers];entries.splice(replacementIndex,0,[id,v]);viewers.clear();for(const [key,value]of entries)viewers.set(key,value);}else viewers.set(id,v);
  if(abyss.phase==='active'){abyss.addPlayer(v);publishAbyss();}
  if(typeof island!=='undefined'&&island.phase==='active'){island.addPlayer(v);publishIsland();}
  broadcast({ t:'join', v: pub(v), cap: capacity(),seatIndex:replacementIndex });
  if(!v.demo){const returning=welcomedIds.has(id);welcomedIds.add(id);saveCultivation();if(settings.welcomeVoice)say(returning?`Mừng đạo hữu ${spoken(v.name)} trở lại, tiếp tục tu luyện!`:`Hoan nghênh đạo hữu ${spoken(v.name)} gia nhập tiên môn!`,{tag:'welcome',id,token:'welcome_'+(++welcomeSequence),maxSeconds:5});}
  return { v, isNew:true };
}

/* ------------------------------------------------------------- events in */
function onChat(id, name, text, avatar, accountId=''){
  text = String(text || '').slice(0, 120);
  // Cẩm nang là hướng dẫn công khai: không yêu cầu vào sân hoặc sửa dữ liệu người chơi.
  if(/^#camnang\s*[.!。！]*$/iu.test(text.trim())){
    broadcast({t:'cultivationHandbook',name:String(name||'Đạo hữu').slice(0,18),until:Date.now()+30000});
    return;
  }
  // Read-only wallet lookup: do not seat, save, or mutate a viewer.
  if(/^#lt\s*[.!。！]*$/iu.test(text.trim())){
    if(!id||kicked.has(id))return;
    const player=viewers.get(id)||(Object.hasOwn(cultivationProfiles,id)?cultivationProfiles[id]:null);
    const balance=PERSONAL.normalize(player?.personal,Date.now(),player?.tuvi).dust;
    const label=String(player?.name||name||'Đạo hữu').slice(0,18);
    broadcast({t:'stoneBalanceNotice',id,text:'✦ LINH THẠCH ✦\n'+label+'\nHiện có: '+balance.toLocaleString('vi-VN')+' Linh Thạch',balance});return;
  }
  if(/^#(?:ketduyen|dongyduyen|dongy|tuchoiduyen|giaiduyen|daolu|nangtienduyen|songtu|topdaolu)(?:\s|$)/i.test(text.trim())){const v=viewers.get(id);if(kicked.has(id))return;if(v)bindDao(v,accountId);if(!/^#dongy$/i.test(text.trim())||daoLu.invites.has(v?.daoAccount)){daoChat(v,text);return;}}
  const pvpCommand=typeof parsePvpCommand==='function'?parsePvpCommand(text):null;
  if(pvpCommand?.kind==='topvp'){
    broadcast({t:'pvpRanking',season:pvp.ledger.season,leaderboard:pvp.leaderboard(),until:Date.now()+9000});return;
  }
  if(pvpCommand?.kind==='vinhdanh'){pvpHonorNotice();return;}
  if(pvpCommand?.kind==='muapvp'){pvpNotice('Mùa PvP '+pvp.ledger.season+(pvp.ledger.preseason?' (tuần làm quen, không thưởng)':'')+' · Chốt Chủ Nhật, mở mùa mới Thứ Hai 00:00 (VN) · tối thiểu '+PVP_MIN_MATCHES+' trận để nhận thưởng.');return;}
  if(pvpCommand?.kind==='luatpvp'){
    pvpNotice('Tỉ Thí 1v1: #tithi @Tên, #chapnhan (30 giây), #topvp, #muapvp, #vinhdanh. Mỗi mùa 7 ngày, thưởng Top 10 nếu đủ 10 trận.');return;
  }
  if(pvpCommand&&!viewers.has(id)){
    pvpNotice('Hãy gõ #tuluyen để gia nhập Tiên Môn trước khi Tỉ Thí.');return;
  }
  const factionChoice=typeof factionWar!=='undefined'&&factionWar.busy?parseFactionChoice(text):null;
  const factionJoining=factionChoice&&factionWar.phase==='prepare'&&!factionWar.testing;
  const joining=/^#?(?:tuluyen|tu\s+(?:luyện|luyen))$/iu.test(text.normalize('NFC').trim());
  const pbCommand=phapBaoCommand(text);
  const linhTrangCommand=LT.parse(text);
  const tinhLinhCommand=globalThis.SECT_TINHLINH?.parse(text);
  const auraCommand=/^#(haoquang|nanghaoquang(?: max)?|tatquang|batquang|tophaoquang)$/i.exec(text.trim())?.[1]?.toLowerCase();
  const linhSungCommand=/^#?(?:linhsung|danhsachlinhsung|nanglinhsung(?:\s+max)?|sung[1-6]|mosung[2-6])\s*[.!。！]*$/i.test(text.trim())?text.trim().toLowerCase().replace(/^#/,'').replace(/[.!。！]+$/,'').trim().replace(/\s+/g,' '):null;
  const tranPhapCommand=(/^#?(tranphap|nangtranphap(?:\s+max)?)\s*[.!。！]*$/i.exec(text.trim())?.[1]||'').toLowerCase().replace(/\s+/g,' ')||null;
  const bossJoining=/^#boss$/i.test(text.trim())&&bossControl.phase==='battle';
  if(!viewers.has(id)&&!joining&&!factionJoining&&!bossJoining&&!/^#ren$/i.test(text.trim())&&!/^#diemdanh$/i.test(text.trim())&&!linhTrangCommand&&!tinhLinhCommand&&!auraCommand&&!pbCommand&&!tranPhapCommand&&!linhSungCommand)return;
  const want = factionChoice?null:skinFromText(text);
  const { v, isNew } = seat(id, name, { avatar, skin: want || undefined });
  if (!v) return;
  bindDao(v,accountId);
  if(pvpCommand){
    let message='';const now=Date.now();
    if(pvpCommand.kind==='tithi'){
      if(!eventFree())message='Sân đang có sự kiện, hãy tỉ thí sau khi kết thúc.';
      else{
        const found=findPvpOpponent(viewers.values(),pvpCommand.target,v.id);
        if(!found.player){const saved=findPvpOpponent(Object.entries(cultivationProfiles).filter(([id])=>!kicked.has(id)).map(([id,p])=>({...p,id})),pvpCommand.target,v.id);message=found.reason==='ambiguous'||saved.reason==='ambiguous'?'Trùng tên đối thủ. Dùng #tithi @username TikTok.':saved.player?'Đối thủ đã nhập môn nhưng hiện không có trên sân. Mời họ gõ #tuluyen để trở lại.':'Không tìm thấy đối thủ. Dùng #tithi @username TikTok hoặc tên nhân vật.';}
        else{const result=pvp.invitePlayer(v,found.player,now);message=result.message||'Đang có lời mời hoặc trận Tỉ Thí khác.';}
      }
    }else if(pvpCommand.kind==='chapnhan'){
      if(!eventFree())message='Đang có sự kiện, chưa thể nhận lời tỉ thí.';
      else{const r=pvp.accept(v.id,id=>viewers.get(id),now);message=r.message||(r.reason==='left'?'Đối thủ đã rời sân.':'Bạn không có lời mời Tỉ Thí hợp lệ.');}
    }else if(pvpCommand.kind==='tuchoi'||pvpCommand.kind==='huytithi'){
      const r=pvp.reject(v.id,now);message=r.message||'Không có lời mời Tỉ Thí cần hủy.';
    }else if(pvpCommand.kind==='pvp'){
      const r=pvp.rank(v.id);message=v.name+' · PvP mùa '+pvp.ledger.season+': '+(r?`${r.rating} điểm · ${r.wins} thắng / ${r.losses} thua / ${r.draws} hòa`:'Chưa có trận xếp hạng.');
    }else message='Lệnh PvP không hợp lệ. Gõ #luatpvp xem hướng dẫn.';
    if(message)pvpNotice(message);
    publishPvp();return;
  }
  if(/^#boss$/i.test(text.trim())&&bossControl.phase!=='idle'){const ok=bossEngine.join(v);publishBossState();broadcast({t:'bossJoin',id:v.id,text:ok?v.name+' đã tham chiến Thiên Kiếp · tự theo các tầng tiếp!':bossControl.phase==='battle'?'Đạo hữu đã đăng ký lượt boss này.':'Chờ boss xuất hiện rồi gõ #boss để tham chiến.'});return;}
  if(linhTrangCommand){
    if(linhTrangCommand.view){broadcast({t:'playerInfo',player:pub(v),tab:5,until:Date.now()+8000});return;}
    const wallet=PERSONAL.state(v),old=LT.normalize(v.linhTrang),oldDust=wallet.dust;let result={ok:false,message:'Chờ sự kiện kết thúc để nâng Linh Trang.'};
    if(v.demo||v.bot)result.message='Nhân vật thử không thể nâng Linh Trang.';
    else if(eventFree()){result=LT.plan(old,oldDust,linhTrangCommand);if(result.ok){v.linhTrang=result.state;wallet.dust=result.dust;if(saveCultivation()===false){v.linhTrang=old;wallet.dust=oldDust;if(cultivationProfiles[v.id])Object.assign(cultivationProfiles[v.id],{linhTrang:old,personal:wallet});result={ok:false,message:'Lỗi lưu dữ liệu, đã hoàn tác.'};}else broadcast({t:'cultivation',viewers:[pub(v)]});}}
    broadcast({t:'linhTrangNotice',id:v.id,text:v.name+': '+result.message+' · Còn '+wallet.dust.toLocaleString('vi-VN')+' LT',success:result.ok,player:pub(v)});return;
  }
  if(tinhLinhCommand){
    const api=globalThis.SECT_TINHLINH,old=api.normalize(v.tinhLinh),wallet=PERSONAL.state(v),oldDust=wallet.dust;let message=api.describe(old),success=false;
    if(tinhLinhCommand!=='xemtinhlinh'&&!(tinhLinhCommand==='tinhlinh'&&old.level)){
      if(v.demo||v.bot)message='Nhân vật thử không thể nhận Tinh Linh.';
      else if(!eventFree())message='Chờ sự kiện kết thúc để thay đổi Tinh Linh.';
      else {const result=api.plan(old,oldDust,tinhLinhCommand);message=result.message;if(result.ok){v.tinhLinh=result.state;wallet.dust=result.dust;if(saveCultivation()===false){v.tinhLinh=old;wallet.dust=oldDust;if(cultivationProfiles[v.id])Object.assign(cultivationProfiles[v.id],{tinhLinh:old,personal:wallet});message='Lỗi lưu dữ liệu, đã hoàn tác.';}else{success=true;broadcast({t:'cultivation',viewers:[pub(v)]});}}}
    }
    const current=api.normalize(v.tinhLinh),fmt=n=>n.toLocaleString('vi-VN'),spent=oldDust-wallet.dust;
    const price=current.level===10?'Đã đạt cấp tối đa':(current.level?'Nâng tiếp: ':'Nhận Tinh Linh: ')+fmt(api.costs[current.level+1])+' Linh Thạch';
    const summary=(success&&spent>0?'Đã dùng '+fmt(spent)+' Linh Thạch · ':'')+price+' · Hiện có: '+fmt(wallet.dust)+' Linh Thạch';
    broadcast({t:'tinhLinhNotice',id:v.id,text:v.name+': '+message+' · '+summary,bubble:current.level===10?'Tinh Linh tối đa':(current.level?'Nâng: ':'Nhận: ')+fmt(api.costs[current.level+1])+' LT',success,player:pub(v)});return;
  }
  if(auraCommand){
    let text=HQ.describe(v),success=false;const w=PERSONAL.state(v),old={auraLevel:v.auraLevel,auraStone:v.auraStone,auraEnabled:v.auraEnabled},oldDust=w.dust;
    if(auraCommand.startsWith('nanghaoquang')){if(!eventFree())text='Chờ sự kiện kết thúc để nâng Hào Quang.';else{success=HQ.upgrade(v,w,auraCommand.endsWith('max'))>0;text=success?'Tiến hóa '+HQ.describe(v):'Chưa đủ Linh Thạch hoặc đã tối đa. '+HQ.describe(v);}}
    else if(auraCommand==='tatquang'||auraCommand==='batquang'){v.auraEnabled=auraCommand==='batquang';text='Đã '+(v.auraEnabled?'bật':'tắt')+' Hào Quang (giữ chỉ số).';}
    else if(auraCommand==='tophaoquang'){text='Top Hào Quang: '+[...viewers.values()].filter(x=>!x.demo&&HQ.level(x)>0).sort((a,b)=>HQ.level(b)-HQ.level(a)).slice(0,5).map((x,i)=>`${i+1}. ${x.name} Bậc ${HQ.level(x)}`).join(' · ');}
    if(success||v.auraEnabled!==old.auraEnabled){if(!saveCultivation()){Object.assign(v,old);w.dust=oldDust;if(cultivationProfiles[v.id])Object.assign(cultivationProfiles[v.id],old,{personal:w});success=false;text='Lỗi lưu, đã hoàn tác.';}else{broadcast({t:'cultivation',viewers:[pub(v)]});if(success&&[5,8,10].some(l=>old.auraLevel<l&&HQ.level(v)>=l)&&settings.breakthroughVoice)say(`${spoken(v.name)} tiến hóa Hào Quang ${HQ.names[HQ.level(v)]}!`,{tag:'say'});}}
    broadcast({t:'auraNotice',id:v.id,text:v.name+': '+text+(success?' · Cấp '+(old.auraLevel||0)+' → '+HQ.level(v)+' · Đã dùng: '+(oldDust-w.dust).toLocaleString('vi-VN')+' LT':'')+' · Hiện có: '+w.dust.toLocaleString('vi-VN')+' LT',success,player:pub(v)});return;
  }
  if(linhSungCommand){
    const api=globalThis.SECT_LINH_SUNG,wallet=PERSONAL.state(v),oldDust=wallet.dust;
    const old={linhSungId:v.linhSungId,linhSungStar:v.linhSungStar,linhSungOwned:[...(v.linhSungOwned||[1])]};
    let success=false,message='',result;
    if(linhSungCommand==='danhsachlinhsung'){broadcast({t:'petCollection',player:pub(v),until:Date.now()+8000});return;}
    if(linhSungCommand.startsWith('nanglinhsung'))result=api.upgrade(v,wallet,linhSungCommand.endsWith('max'));
    else if(linhSungCommand.startsWith('mosung'))result=api.unlock(v,Number(linhSungCommand.slice(6)),wallet);
    else if(linhSungCommand.startsWith('sung'))result=api.choose(v,Number(linhSungCommand.slice(4)));
    if(result){message=result.message;if(result.ok){if(saveCultivation()===false){Object.assign(v,old);wallet.dust=oldDust;if(cultivationProfiles[v.id])Object.assign(cultivationProfiles[v.id],old,{personal:wallet});message='Lỗi lưu dữ liệu, đã hoàn tác.';}else{success=true;broadcast({t:'cultivation',viewers:[pub(v)]});}}}
    const fmt=n=>n.toLocaleString('vi-VN'),pet=api.bonuses(v),next=api.nextCost(v),spent=oldDust-wallet.dust;
    const locked=api.names.map((name,i)=>({name,id:i+1})).find(p=>!v.linhSungOwned?.includes(p.id)&&p.id>1);
    const summary=[pet.name+' '+pet.star+'/9★ · HP +'+Math.round(pet.hpPct*100)+'% · Hồi '+Math.round(pet.healPct*1000)/10+'% HP',spent>0?'Đã dùng: '+fmt(spent)+' LT':'',next?'Nâng tiếp: '+fmt(next)+' LT':'Đã đạt 9★',locked?'Mở #mosung'+locked.id+': '+fmt(api.unlockPrices[locked.id])+' LT':'Đã sở hữu đủ 6 Linh Sủng','Hiện có: '+fmt(wallet.dust)+' LT'].filter(Boolean).join(' · ');
    broadcast({t:'linhSungNotice',id:v.id,text:v.name+': '+(message?message+' · ':'')+summary,success,player:pub(v)});addLog('Linh Sủng: '+v.name+': '+message);return;
  }
  if(tranPhapCommand||pbCommand){
    const formation=!!tranPhapCommand,cmd=tranPhapCommand||pbCommand,label=formation?'Trận Pháp':'Pháp Bảo',api=formation?globalThis.SECT_DI_HOA:globalThis.SECT_PHAP_BAO,field=formation?'diHoaStar':'phapBaoTier',wallet=PERSONAL.state(v),before=v[field],oldDust=wallet.dust,oldLevel=api.tierOf(v),fmt=n=>n.toLocaleString('vi-VN');
    let success=false,message='',result;
    if(cmd.startsWith('nang')){
      if(v.demo||v.bot)message='Nhân vật thử không thể nâng '+label+'.';
      else {
        do {result=api.upgrade(v,wallet);if(!result.ok)break;success=true;}while(cmd.endsWith('max')&&api.tierOf(v)<(formation?9:12));
        if(success){if(saveCultivation()===false){v[field]=before;wallet.dust=oldDust;if(cultivationProfiles[v.id])Object.assign(cultivationProfiles[v.id],{[field]:before,personal:wallet});success=false;message='Lỗi lưu dữ liệu, đã hoàn tác.';}else{message='Nâng '+label+' thành công: '+oldLevel+' → '+api.tierOf(v)+' · Đã dùng: '+fmt(oldDust-wallet.dust)+' LT';broadcast({t:'cultivation',viewers:[pub(v)]});}}
        else message=result?.message||'Không thể nâng cấp.';
      }
    }
    const stats=api.bonuses(v),desc=formation?api.describe(v):label+' '+stats.tier+'/12 · '+stats.name+' · Công +'+Math.round(stats.attackPct*100)+'% · HP +'+Math.round(stats.hpPct*100)+'% · '+(api.nextCost(v)?'Nâng tiếp: '+fmt(api.nextCost(v))+' LT':stats.tier===0?'Nhận miễn phí':'Đã đạt tối đa');
    broadcast({t:formation?'tranPhapNotice':'phapBaoNotice',id:v.id,text:[v.name,message,desc,(success?'Còn lại: ':'Hiện có: ')+fmt(wallet.dust)+' LT'].filter(Boolean).join(' · '),success,player:pub(v)});
    addLog(label+': '+v.name+' '+message);return;
  }
  if(/^#diemdanh$/i.test(text.trim())){
   const result=claimDailyWheel(v,accountId);
   const message=result.ok?'Điểm danh thành công! '+v.name+' nhận 1 vòng quay miễn phí và +'+result.stoneReward+' Linh Thạch.':result.reason==='claimed'?'Đạo hữu đã nhận lượt quay hôm nay. Hãy trở lại sau 00:00 giờ Việt Nam.':result.reason==='identity'?'Điểm danh chỉ áp dụng tài khoản TikTok thật có mã người dùng xác thực.':result.reason==='save'?'Không thể lưu điểm danh, vui lòng thử lại.':'Không thể quay, vui lòng thử lại.';
   broadcast({t:'dailyCheckinNotice',text:message,until:Date.now()+6000});
   if(result.ok){if(v.daoAccount&&daoLu.checkin(v.daoAccount,result.day)){publishDao();settleDaoAwards();}broadcast({t:'chat',id,name:v.name,text});}
   return;
  }
  if(factionChoice){const result=factionWar.register(v,factionChoice);if(result.ok)publishFaction();broadcast({t:'factionNotice',text:result.message});return;}
  if(/^#ren$/i.test(text.trim())){if(forgeHall.join(v)){saveCultivation();publishForge();broadcast({t:'cultivation',viewers:[pub(v)]});}else broadcast({t:'forgeNotice',text:forgeHall.phase==='active'?'Thần Binh Các đã đủ 20 vị trí hoặc đạo hữu đã gia nhập.':'Thần Binh Các chưa mở, xin chờ thông báo!'});}
  if (!isNew && want && want !== v.skin){ v.skin = want; saveCultivation(); broadcast({ t:'skin', id, skin: want }); }
  if(/^xem\s*toi$/i.test(text.trim())){broadcast({t:'cameraFocus',id:v.id,name:v.name,until:Date.now()+5000});}
  if(/^#?thong\s*tin$/i.test(text.trim()))broadcast({t:'playerInfo',player:pub(v),until:Date.now()+14000});
  if(/^#(?:loandau|sinhton)$/i.test(text.trim())){const joined=survival.join(v);if(joined)publishSurvival();broadcast({t:'survivalCheer',text:joined?v.name+' giữ suất Sinh Tồn!':'Sinh Tồn chưa nhận đăng ký hoặc đạo hữu đã có suất.'});}
  if(/^#pk$/i.test(text.trim())){const result=luanVo.join(v);if(result==='ok')publishLuanVo();broadcast({t:'luanNotice',id:v.id,text:result==='ok'?v.name+' đã đăng ký Luận Võ!':result==='full'?'Luận Võ đã đủ 16 người.':result==='joined'?'Đạo hữu đã có tên đăng ký.':'Luận Võ chưa mở đăng ký.'});}
  const isPersonalCommand=handlePersonalChat(v,text);
  if(/^#?boss$/i.test(text.trim())&&abyss.focusBoss(v.id))publishAbyss();
  if(/^#homdo$/i.test(text.trim()))broadcast({t:'playerInventory',player:pub(v),until:Date.now()+10000});
  if(/^(linh|nuoi|nuôi|linh thu|linh thụ|#linhthu)$/iu.test(text.trim())&&spiritTree.contribute(v.id,v.name,'chat'))publishTree();
  const chest=/^(?:ruong|rương)\s*([123])$/iu.exec(text.trim())||/^([123])$/.exec(text.trim());
  if(chest&&treasure.choose(v.id,v.name,Number(chest[1])))publishTreasure();
  if(!isPersonalCommand){v.lastText=text;v.lastTextAt=Date.now();}
  broadcast({ t:'chat', id, name: v.name, text });
}

let giftVisualSequence=0;
function onGift(id, name, giftName, count, diamonds, avatar, giftKey='',accountId=''){
  giftName = String(giftName || 'quà').slice(0, 30); count = Math.max(1, Math.min(9999, +count || 1));
  const { v } = seat(id, name, { avatar });
  if (!v) return;
  bindDao(v,accountId);
  const coins = Math.max(1, (diamonds || 1) * (count || 1));
  if(giftKey)daoAward(v,coins*10,"points",giftKey);
  // Every arena grants cultivation once; event-specific gift effects remain below.
  const giftTuviGain=awardInteractionTuvi(v,coins*settings.giftTuviRate);
  broadcast({t:'giftCelebration',token:giftKey||'gift_'+Date.now()+'_'+(++giftVisualSequence),id:v.id,name:v.name,giftName,count,coins,tuviGain:giftTuviGain});
  // Independent Boss support: awards Tu Vi as before; damage is applied once per gift receipt.
  // During an exclusive event other than Boss, do not damage Boss.
  if(bossControl.phase==='battle'&&typeof bossEngine.giftStrike==='function'){
    const strike=bossEngine.giftStrike(v,coins,giftKey);
    if(strike.damage>0){
      // Reward the verified gift sender, not the pet or the player who last hit the Boss.
      // This is separate from the existing per-floor stones granted on Boss defeat.
      let stones=0;
      if(!v.demo){
        const wallet=PERSONAL.state(v);
        const before=wallet.dust;
        const rate=Math.max(0,Math.min(1000,Math.floor(Number(bossControl.giftStoneRate)||0)));
        stones=Math.min(Math.max(0,1000000000-before),LT.bonusStones(v,coins*rate));
        wallet.dust=before+stones;
        if(stones&&saveCultivation()===false){wallet.dust=before;stones=0;addLog('Không lưu được Linh Thạch quà Boss cho '+v.name);}
        if(stones)broadcast({t:'cultivation',viewers:[pub(v)]});
      }
      bossEngine.recordGiftSupport(v,coins,strike.damage,stones);
      broadcast({t:'bossGiftThunder',id:v.id,name:v.name,damage:strike.damage,coins,stones,floor:strike.floor,token:giftKey||'bossgift_'+Date.now()+'_'+(++giftVisualSequence)});
      publishBossState();
    }
  }
  if(typeof factionWar!=='undefined'&&factionWar.busy)return;
 if(survival.busy){const n=survival.giftRevive(v.id,coins,Date.now(),giftKey);if(n)publishSurvival();broadcast({t:'survivalCheer',text:v.name+(n?' +'+n+' lượt hồi sinh!':' tặng quà cổ vũ!')});return;}
  if(luanVo.busy){broadcast({t:'luanCheer',id:v.id,name:v.name,kind:'gift',amount:coins});return;}
  // Quà vẫn cộng tu vi ở mọi sân; phiên rèn xử lý điểm rèn riêng,
  // không đưa quà qua các cơ chế vòng quay, boss hay Linh Thụ bên dưới.
  if(forgeHall.phase==='active'){
    if(forgeHall.contribute(v,'gift',coins)){saveCultivation();publishForge();broadcast({t:'cultivation',viewers:[pub(v)]});}
    return;
  }
  if(abyss.phase==='active'){
    // In addition to the cultivation above, Ma Uyen gifts revive the fallen team.
    // Keep the existing event routing for loot, boss and tree handlers.
    const revived=abyss.reviveAll();
    publishAbyss();
    broadcast({t:'abyssRevive',name:v.name,count:revived});
    addLog('🎁 '+v.name+' hồi sinh '+revived+' đạo hữu trong Thâm Uyên.');
    return;
  }
  // 15-29 xu: separate stone-only wheel. Reuses persisted receipt keys and dust wallet.
  const smallSpin=rollSmallStone(v,coins,{enabled:settings.spinEnabled,giftKey});
  if(smallSpin){
   const personal=PERSONAL.state(v);
   const granted=Math.max(0,Math.min(LT.bonusStones(v,smallSpin.stoneReward),1000000000-personal.dust));
   personal.dust+=granted;smallSpin.stoneReward=granted;smallSpin.stoneBalance=personal.dust;
   saveCultivation();broadcast({t:'cultivation',viewers:[pub(v)]});
   broadcast({t:'equipmentSpin',player:{id:v.id,name:v.name},...smallSpin});
   addLog('Vạn Bảo Luân 15 xu: '+v.name+' nhận +'+granted+' Linh Thạch (×'+smallSpin.stoneMultiplier+')');
  }
  const spin=rollEquipment(v,coins,{enabled:settings.spinEnabled,giftKey});
  if(spin){const personal=PERSONAL.state(v);const granted=Math.max(0,Math.min(LT.bonusStones(v,spin.stoneReward||0),1000000000-personal.dust));personal.dust+=granted;spin.stoneReward=granted;spin.stoneBalance=personal.dust;saveCultivation();broadcast({t:'cultivation',viewers:[pub(v)]});broadcast({t:'equipmentSpin',player:{id:v.id,name:v.name},...spin});addLog('Vạn Bảo Luân: '+v.name+' nhận '+globalThis.SECT_EQUIPMENT.byId[spin.itemId].name+' +'+granted+' Linh Thạch (×'+spin.stoneMultiplier+')'+(spin.equipped?' · đã trang bị':' · đã lưu kho'));}
  v.coins += coins;
  if(spiritTree.contribute(v.id,v.name,'gift',coins))publishTree();
  if(bossControl.phase==='battle'){const revived=bossEngine.reviveAll();if(revived){publishBossState();broadcast({t:'bossRevive',name:v.name,count:revived});}}
  const prayer = (v.lastText && Date.now() - v.lastTextAt < 90_000 && v.lastText.length > 6) ? v.lastText : pickPrayer();
  const tier = coins >= 99 ? 3 : coins >= 10 ? 2 : 1;
  const line = `Đạo hữu ${spoken(v.name)} trợ lực tiên môn bằng ${giftName}${count > 1 ? ', ' + count + ' lần' : ''}. ${prayer}.`;
  broadcast({ t:'gift', id, name: v.name, giftName, count, coins, total: v.coins, tier, prayer, celebrated:true });
  if (settings.gifts.readAll || coins >= settings.gifts.minDiamonds) say(line, { tag:'gift', id });
}

let interactionSaveTimer=null;
function awardInteractionTuvi(v,amount){
 const gain=LT.grant(v,amount);
 broadcast({t:'cultivation',viewers:[pub(v)]});clearTimeout(interactionSaveTimer);interactionSaveTimer=setTimeout(saveCultivation,500);return gain;
}
function onLike(id,name,n,avatar,accountId=""){
 // Ignore malformed/empty like batches: they must not create a seat or award free tu vi.
 const incoming=Number(n);if(!Number.isFinite(incoming)||incoming<=0)return;
 const count=Math.min(100000,Math.floor(incoming));if(count<1)return;
 const {v}=seat(id,name,{avatar});if(!v)return;
 bindDao(v,accountId);daoAward(v,count,"heart");
 if(PERSONAL.advance(v,'hearts',count)){saveCultivation();}announcePersonal(v);
 // Hearts grant cultivation in every arena, exactly once per accepted batch.
 const heartGain=awardInteractionTuvi(v,count*settings.heartTuviRate);
 broadcast({t:'heartTuviFloat',id:v.id,gain:heartGain});
 if(typeof factionWar!=='undefined'&&factionWar.busy)return;
 if(survival.busy){broadcast({t:'survivalCheer',text:v.name+' thả tim cổ vũ!'});chargeAbyssHeartGate(count);return;}
 if(luanVo.busy){broadcast({t:'luanCheer',id:v.id,name:v.name,kind:'heart',amount:count});chargeAbyssHeartGate(count);return;}
 if(forgeHall.phase==='active'){
   if(forgeHall.contribute(v,'heart',count)){saveCultivation();publishForge();broadcast({t:'cultivation',viewers:[pub(v)]});}
   chargeAbyssHeartGate(count);
   return;
 }
 if(abyss.phase==='active'){
   // Every like restores one real HP to the sender if they are alive.
   // Death still requires a gift or the 10-second auto-resurrection.
   const healed=abyss.heal(v.id,count);
   if(healed)publishAbyss();
   broadcast({t:'abyssHeal',id:v.id,name:v.name,healed,hearts:count});
   return;
 }
 if(bossControl.phase==='battle'){if(bossEngine.heal(id,count)>0)publishBossState();}
 if(spiritTree.contribute(v.id,v.name,'heart',count))publishTree();broadcast({t:'like',id,n:count});
 // Hearts charge the waiting gate during other events too; Ma Uyen keeps its own healing route.
 chargeAbyssHeartGate(count);
}

function pickPrayer(){
  const P = ['Linh khí hội tụ, tiên lộ rộng mở', 'Chúc đạo hữu đạo tâm vững bền, sớm ngày đột phá', 'Công pháp tinh tiến, vấn đạo trường sinh', 'Chư vị đồng tâm, tiên môn hưng thịnh', 'Một niệm nhập đạo, vạn pháp quy tâm'];
  return P[Math.floor(Math.random() * P.length)];
}
const spoken = s => String(s).replace(/[_@.]+/g, ' ').replace(/[^\p{L}\p{N}\s]/gu, '').trim() || 'ẩn danh';

/* ------------------------------------------------------------------ TTS */
const bossVoiceLines={treeStart:'Linh Thụ giáng thế! Gõ linh, nuôi, hoặc thả tim, tặng quà để góp linh lực!',treeResult:'Linh Thụ viên mãn! Đạo hữu tham gia đã nhận thưởng tu vi!',treeFail:'Linh Thụ hết giờ! Chưa đủ linh lực, hẹn chư vị lần sau!',treasureStart:'Bí Cảnh Tầm Bảo khai mở! Gõ một, hai, hoặc ba để chọn rương. Chỉ chọn một lần!',treasureResult:'Bí Cảnh kết thúc! Rương đã mở, phần thưởng tu vi đã được ban phát!',breakthrough:'Thiên lôi giáng thế! Chúc mừng đạo hữu đột phá thành công!',countdown:'Boss Thiên Kiếp sắp xuất hiện! Chư vị chuẩn bị nghênh chiến!',battle:'Boss Thiên Kiếp đã giáng lâm! Chư vị đồng tâm diệt ma!',result:'Thiên Kiếp đã phá! Chúc mừng chư vị, phần thưởng đã được ban phát!'};
const voiceEngine=new VoiceEngine({create:()=>new MsEdgeTTS(),format:OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3});
const bossVoiceJobs=new Map();let bossVoiceTransition='';
const signedVoice=(n,suffix)=>`${n>=0?'+':''}${n}${suffix}`;
function voiceStatus(state,message){broadcast({t:'voiceStatus',state,message,queued:ttsQueue.length},'control');}
function prepareBossVoice(phase){
 const text=bossVoiceLines[phase];if(!text)return Promise.resolve(null);
 const voice=settings.voice,pitch=signedVoice(settings.pitch,'Hz'),rate=signedVoice(Math.max(settings.rate,25),'%'),key=`boss-voice-${voice}-${settings.pitch}-${settings.rate}-${phase}.mp3`,target=path.join(TTS_DIR,key),url=`/live/tts/${key}`;
 if(fs.existsSync(target)&&fs.statSync(target).size>1000)return Promise.resolve(url);
 if(bossVoiceJobs.has(key))return bossVoiceJobs.get(key);
 const job=voiceEngine.generate(text,voice,pitch,rate,90).then(data=>{fs.writeFileSync(target,data);return url;}).catch(e=>{addLog('Giọng AI Boss lỗi: '+e.message);return null;});bossVoiceJobs.set(key,job);job.finally(()=>bossVoiceJobs.delete(key));return job;
}
const eventVoiceTransitions=new Map();
function announceEventVoice(kind,state){
 const key=(state.id??state.serial??0)+':'+state.phase;if(eventVoiceTransitions.get(kind)===key)return;eventVoiceTransitions.set(kind,key);
 if(!settings[kind+'Voice'])return;
 const phase=state.phase==='result'?(kind==='tree'?(state.success?'treeResult':'treeFail'):'treasureResult'):state.phase==='growth'?'treeStart':state.phase==='choose'?'treasureStart':null;if(!phase)return;
 const voice=settings.voice,generation=voiceGeneration;prepareBossVoice(phase).then(url=>{if(generation===voiceGeneration&&url&&settings[kind+'Voice']&&settings.voice===voice&&eventVoiceTransitions.get(kind)===key)broadcast({t:'eventVoice',kind,key,url,expiresAt:Date.now()+5000});});
}
function warmEventVoices(){for(const kind of ['tree','treasure'])if(settings[kind+'Voice'])for(const phase of (kind==='tree'?['treeStart','treeResult','treeFail']:['treasureStart','treasureResult']))prepareBossVoice(phase);}

async function warmBossVoice(){let ready=0;for(const phase of ['countdown','battle','result']){if(!settings.bossVoice)return;if(await prepareBossVoice(phase))ready++;}if(settings.bossVoice&&ready===3)addLog('Giọng AI Boss Thiên Kiếp đã sẵn sàng.');}
function publishBossState(){
 const top=settleBossEventTop(bossEngine,viewers,cultivationProfiles,saveCultivation);
 if(Array.isArray(top)&&top.length){broadcast({t:'cultivation',viewers:[...viewers.values()].map(pub)});addLog('Thiên Kiếp kết thúc · Đã cộng Linh Thạch Top sự kiện: '+top.reduce((n,a)=>n+a.stones,0));}
 const state=bossEngine.snapshot();broadcast({t:'boss',boss:state});
 const transition=`${state.id}:${state.phase}`;if(transition===bossVoiceTransition)return;bossVoiceTransition=transition;
 if(!settings.bossVoice||!bossVoiceLines[state.phase]||(state.phase==='result'&&state.outcome==='timeout'))return;
 const voice=settings.voice,generation=voiceGeneration;
 prepareBossVoice(state.phase).then(url=>{
  if(generation!==voiceGeneration||!url||!settings.bossVoice||settings.voice!==voice||bossVoiceTransition!==transition)return;
  broadcast({t:'bossVoice',url,encounter:state.id,phase:state.phase,expiresAt:Date.now()+7000});
 });
}

const ttsMaintenance=new TtsMaintenance(TTS_DIR);
setInterval(()=>{ttsMaintenance.sweep().then(result=>{if(result.deleted)addLog(`Đã dọn ${result.deleted} tệp TTS cũ; giữ câu đang phát và chờ đọc.`);}).catch(e=>addLog('Dọn TTS: '+e.message));},TTS_SWEEP_INTERVAL_MS).unref();
const ttsQueue = []; let ttsBusy = false, ttsSeq = 0;
function esc(s){ return String(s).replace(/[<>&"']/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c])); }
const recentVoice=new Map();
function say(text, meta = {}){text=normalizeVoiceText(text);if(!text)return;const now=Date.now(),tag=meta.tag||'tts',key=tag+':'+text;for(const [k,t] of recentVoice)if(now-t>6000)recentVoice.delete(k);if(tag!=='say'&&tag!=='preview'&&recentVoice.has(key))return;const priority=tag==='preview'?80:voicePriority(tag);const item={text,meta,epoch:voiceGeneration,priority,until:Math.min(Number(meta.expiresAt)||now+30000,now+30000)};if(ttsQueue.length>=15){const low=ttsQueue.reduce((a,b)=>a.priority<=b.priority?a:b);if(low.priority>=priority){voiceStatus('busy','Hàng chờ đầy, bỏ qua câu ưu tiên thấp');return;}ttsQueue.splice(ttsQueue.indexOf(low),1);}if(recentVoice.size>=200)recentVoice.delete(recentVoice.keys().next().value);recentVoice.set(key,now);ttsQueue.push(item);ttsQueue.sort((a,b)=>b.priority-a.priority);pumpTTS();}
async function pumpTTS(){
 if(ttsBusy||!ttsQueue.length)return;ttsBusy=true;const {text,meta,epoch,until,priority}=ttsQueue.shift();
 try{if(epoch!==voiceGeneration||Date.now()>=until)return;voiceStatus('working','Đang tạo giọng…');const audio=await voiceEngine.generate(text,settings.voice,signedVoice(settings.pitch,'Hz'),signedVoice(meta.maxSeconds&&meta.maxSeconds<=5?Math.max(25,settings.rate):settings.rate,'%'),priority);if(epoch!==voiceGeneration||Date.now()>=until)return;const file=`tts_${Date.now()}_${++ttsSeq}.mp3`;fs.writeFileSync(path.join(TTS_DIR,file),audio);const url=`/live/tts/${file}`;if(meta.tag==='preview')broadcast({t:'voicePreview',url},'control');else broadcast({t:'tts',url,text,...meta,expiresAt:until},'overlay');voiceStatus('ready',meta.tag==='preview'?'Đã tạo giọng thử; bấm phát thử nếu trình duyệt chặn.':'Đã tạo giọng và gửi overlay');}
 catch(e){if(epoch===voiceGeneration){addLog('TTS lỗi: '+(e?.message||e));voiceStatus('error','Edge TTS lỗi: '+(e?.message||e));}}finally{ttsBusy=false;setTimeout(pumpTTS,50);}
}

const CHANTS = ['Tĩnh tâm ngưng thần, dẫn khí nhập thể. Chuyên cần tu luyện, từng bước vấn đạo trường sinh.', 'Tiên lộ dài xa, đạo tâm làm gốc. Chớ vội cầu thành, hãy vững vàng tinh tiến.', 'Linh khí hội tụ, công pháp vận chuyển. Chư vị đạo hữu, cùng nhau tu luyện, sớm ngày đột phá cảnh giới.', 'Kiếm Tu ngự kiếm, Tiên Tu tấu cầm, Ma Tu chuyển pháp, Yêu Tu dẫn linh. Bốn hệ đồng hành, tiên môn hưng thịnh.'];
let chantIdx = 0, chantTimer = null;
function chant(){ const text = CHANTS[chantIdx++ % CHANTS.length]; broadcast({ t:'chant', text }); say(text, { tag:'chant' }); }
function scheduleChant(){ clearInterval(chantTimer); if (settings.autoChant) chantTimer = setInterval(chant, Math.max(1, settings.chantEveryMin) * 60_000); }
scheduleChant();

/* --------------------------------------------------------------- TikTok */
let TikTokLib = null;
let ttGeneration=0, ttWanted='', ttRetry=null, ttFailures=0, ttDrops=0, ttRoom='', ttPaused=null;
const ttReceipts=new Map();
function ttPublish(status,error='',retryAt=0){tiktokState={status,uniqueId:ttWanted,error,roomId:ttRoom,retryAt,drops:ttDrops,attempt:ttFailures};broadcast({t:'tiktok',...tiktokState});}
function ttOffline(){
 if(!ttPaused)ttPaused=new Map(scheduledEntries().filter(e=>e.target>0).map(e=>[e.key,scheduledClockPause.remaining(e.key)??Math.max(0,e.target-Date.now())]));
 factionWar.connected(false);survival.connected(false);luanVo.connected(false);bossAuto.connected(false);spiritTree.connected('');treasure.connected('');
 publishFaction();publishBossAuto();publishTree();publishTreasure();
}
function ttClose(conn){if(conn)try{Promise.resolve(conn.disconnect()).catch(()=>{});}catch{}}
function ttLost(conn,g,error){
 if(g!==ttGeneration||!ttWanted||(conn&&tiktok!==conn))return;
 const wasConnected=tiktokState.status==='connected';if(wasConnected)ttDrops++;
 const old=tiktok;tiktok=null;ttGeneration++;ttClose(old);ttOffline();if(wasConnected)saveCultivation();
 const delay=[3000,5000,10000,20000,30000][Math.min(ttFailures++,4)];
 const token=ttGeneration;ttPublish('reconnecting',String(error).slice(0,300),Date.now()+delay);addLog('TikTok: '+error+' · thử lại sau '+delay/1000+' giây');
 clearTimeout(ttRetry);ttRetry=setTimeout(()=>{if(token===ttGeneration&&ttWanted)attemptTikTok(token);},delay);
}
setInterval(()=>{if(tiktokState.status==='connected'&&tiktok&&(tiktok.isConnected===false||tiktok.state?.isConnected===false))ttLost(tiktok,ttGeneration,'Giám sát: kết nối đã đóng');},15000).unref();
function ttAcceptGift(key){if(!key)return true;const now=Date.now();if(ttReceipts.has(key))return false;ttReceipts.set(key,now);for(const [k,t] of ttReceipts){if(now-t<21600000&&ttReceipts.size<=50000)break;ttReceipts.delete(k);}return true;}

async function connectTikTok(uniqueId){
  uniqueId = String(uniqueId || '').trim().replace(/^.*tiktok\.com\/@?/i, '').replace(/^@/, '').replace(/\/.*$/, '');
  if (!uniqueId) return;
  if(ttWanted===uniqueId&&['connected','connecting','reconnecting'].includes(tiktokState.status))return;
  disconnectTikTok();
  ttWanted=uniqueId;ttDrops=0;ttFailures=0;attemptTikTok(++ttGeneration);
}
async function attemptTikTok(g){
  const uniqueId=ttWanted;let conn,timeout;ttPublish('connecting');
  try {
    TikTokLib ||= await import('tiktok-live-connector');
    const { TikTokLiveConnection, WebcastEvent, ControlEvent } = TikTokLib;
    if(g!==ttGeneration)return;
    conn = new TikTokLiveConnection(uniqueId, {
      enableExtendedGiftInfo: false,
      fetchRoomInfoOnConnect: false,
      processInitialData: false,
    });
    const uid = u => u?.displayId || u?.uniqueId || (u?.id ? String(u.id) : '') || (u?.userId ? String(u.userId) : '');
    const av = u => [u?.profilePictureUrl,u?.avatarUrl,u?.profilePicture,u?.profilePicture?.url,u?.profilePicture?.urls,u?.profilePicture?.urlList,u?.avatarThumb,u?.avatarThumb?.urlList,u?.avatarThumb?.url].flat().find(x=>typeof x==='string'&&/^https?:\/\//i.test(x))||'';
    const nm = u => u?.nickname || u?.displayId || u?.uniqueId || 'ẩn danh';

    conn.on(WebcastEvent.CHAT, d => {
      if(g!==ttGeneration||tiktok!==conn||tiktokState.status!=='connected')return;
      const id = uid(d.user);
      if(tiktok===conn&&id&&/^#vinhdanhphien$/i.test(String(d.content??d.comment??'').trim())){if(viewers.has(id)&&sessionTitles.checkin(id,nm(d.user)))publishSessionTitles();return;}
      if (id) onChat(id, nm(d.user), d.content ?? d.comment ?? '', av(d.user), stableTikTokId(d.user));
    });
    conn.on(WebcastEvent.GIFT, d => {
      if(g!==ttGeneration||tiktok!==conn||tiktokState.status!=='connected')return;
      const id = uid(d.user);
      if (!id) return;
      const type = d.gift?.type ?? d.giftDetails?.giftType ?? d.extendedGiftInfo?.type;
      if (type === 1 && !d.repeatEnd) return;                       // streak still running
      const gname = d.gift?.name || d.giftDetails?.giftName || d.extendedGiftInfo?.name || 'quà';
      const dia = d.gift?.diamondCount ?? d.giftDetails?.diamondCount ?? d.extendedGiftInfo?.diamond_count ?? 1;
      const receipt=d.groupId||d.msgId||d.common?.msgId;const giftKey=receipt?String(id)+':'+String(receipt)+':'+String(d.giftId||gname):'';
      if(!ttAcceptGift(giftKey?ttRoom+':'+giftKey:''))return;
      if(tiktok===conn&&sessionTitles.gift(id,nm(d.user),Number(dia)*Number(d.repeatCount||1),giftKey))publishSessionTitles();
      onGift(id, nm(d.user), gname, d.repeatCount || 1, dia, av(d.user),giftKey,stableTikTokId(d.user));
      addLog(`🎁 ${nm(d.user)} tặng ${gname} x${d.repeatCount || 1}`);
    });
    conn.on(WebcastEvent.MEMBER, d => {
      const id = uid(d.user);
      // Players join through a like, a gift, or the tuluyen / Tu luyện chat command.
    });
    conn.on(WebcastEvent.LIKE, d => {
      if(g!==ttGeneration||tiktok!==conn||tiktokState.status!=='connected')return;
      const id = uid(d.user);
      if(id)onLike(id,nm(d.user),d.likeCount??1,av(d.user),stableTikTokId(d.user));
    });
    conn.on(ControlEvent.DISCONNECTED, () => ttLost(conn,g,'Mất kết nối TikTok'));
    conn.on(ControlEvent.ERROR, e => {if(g===ttGeneration)addLog('TikTok lỗi: '+String(e?.info||e?.message||e));});
    conn.on(WebcastEvent.STREAM_END||'streamEnd',()=>{if(g!==ttGeneration||tiktok!==conn)return;sessionTitles.end();publishSessionTitles();disconnectTikTok();addLog('TikTok: LIVE đã kết thúc; dừng thử lại.');});
    tiktok=conn;
    const pending=Promise.resolve(conn.connect());
    pending.then(()=>{if(g!==ttGeneration)ttClose(conn);},()=>{});
    const st=await Promise.race([pending,new Promise((_,reject)=>{timeout=setTimeout(()=>reject(new Error('Quá 25 giây kết nối')),25000);})]);
    if(g!==ttGeneration||tiktok!==conn){ttClose(conn);return;}
    const room=String(st?.roomId||'');const same=!!room&&room===ttRoom;
    if(room){sessionTitles.start(room);publishSessionTitles();}else{addLog('TikTok: chưa xác định mã phòng LIVE');}
    ttRoom=room;ttFailures=0;ttPublish('connected');
    factionWar.connected(true);survival.connected(true);luanVo.connected(true);bossAuto.connected(true);forgeHall.nextAt=Date.now()+forgeHall.config.intervalMin*60000;spiritTree.connected(room||uniqueId);treasure.connected(room||uniqueId);
    if(same&&ttPaused)for(const e of scheduledEntries())if(e.enabled&&ttPaused.has(e.key))e.setTarget(Date.now()+ttPaused.get(e.key));
    ttPaused=null;publishFaction();publishBossAuto();publishForge();publishTree();publishTreasure();addLog(`✅ Đã kết nối live @${uniqueId}`);
  } catch(e){if(g===ttGeneration)ttLost(conn,g,String(e?.message||e));}finally{clearTimeout(timeout);}
}
function disconnectTikTok(){
 ++ttGeneration;clearTimeout(ttRetry);ttWanted='';const old=tiktok;tiktok=null;ttClose(old);ttOffline();ttPaused=null;ttRoom='';ttFailures=0;ttPublish('idle');
}

/* ------------------------------------------------------------- test data */
const DEMO_NAMES = ['Diệu Hạnh','Minh Tâm','Thiện Đức','Huệ An','Tịnh Nhã','Quảng Trí','Chơn Như','Pháp Hỷ','Nguyên Thanh','Tâm Đăng','Diệu Liên','Trí Hải','Phước Lộc','Hạnh Nguyện','Như Ý','Bảo Châu','Thanh Lương','Từ Tâm','An Lạc','Giác Hoa','Tuệ Minh','Liên Hương','Thu Hà','Ngọc Lan','Đức Anh','Hải Đăng','Mai Anh','Phương Thảo','Trung Kiên','Quang Huy','Bảo Ngọc','Diệu Linh'];
function fillDemo(n){
  const have = [...viewers.values()].filter(v => v.demo).length;
  for (let i = have; i < n && viewers.size < MAIN_SEAT_LIMIT; i++){
    const name = DEMO_NAMES[i % DEMO_NAMES.length] + (i >= DEMO_NAMES.length ? ' ' + (Math.floor(i / DEMO_NAMES.length) + 1) : '');
    seat('demo_' + i, name, { demo: true, skin: DEFAULT_SKINS[i % 4] });
  }
}
function kickViewer(id){
  const v = viewers.get(id); if (!v) return;
  saveCultivation(); viewers.delete(id); publishDao(); broadcast({ t:'leave', id, cap: capacity() });
  if (!v.demo && !id.startsWith('bot_') && !id.startsWith('demo_')){ kicked.set(id, v.name); broadcast({ t:'kicked', list: kickedList() }); }
  addLog(`Đã mời đạo hữu ${v.name} ra khỏi sân`);
}
function allowBack(id){
  const list = id ? [id] : [...kicked.keys()];
  for (const k of list){ const n = kicked.get(k); if (kicked.delete(k)) addLog(`Cho phép đạo hữu ${n} vào lại sân`); }
  broadcast({ t:'kicked', list: kickedList() });
}
function clearSeats(){ saveCultivation(); viewers.clear();refreshDao(); broadcast(snapshot()); addLog('Đã giải tán đệ tử khỏi sân tu luyện'); }

/* ------------------------------------------------------------- control */
function onControl(m){
  switch (m.cmd){
    case 'songTuDemoStart':if(tiktokState.status==='connected'||tiktokState.status==='connecting'||!eventFree('songTu')||!songTu.startDemo(m.count,m.level,[...viewers.values()])){addLog('DEMO chỉ mở khi ngắt TikTok, sân trống và không có lịch chờ Song Tu.');break;}publishSongTu();broadcast({t:'activities',activities:activityState()});break;
    case 'songTuDemoStop':if(songTu.phase==='demo'){songTu.stop();publishSongTu();broadcast({t:'activities',activities:activityState()});}break;
    case 'songTuSettings':songTu.configure(m.config||{});saveSongTuConfig();publishSongTu();broadcast({t:'activities',activities:activityState()});break;
    case 'songTuStart':if(!songTu.enabled){addLog('Hãy bật Tiên Duyên Cốc trước.');break;}if(songTu.requestStart(eventFree('songTu'))){daoNotice('Tiên Duyên Cốc mở! Mọi đạo hữu gõ #songtu.');}else if(songTu.pending)addLog('Tiên Duyên Cốc chờ sân trống.');publishSongTu();break;
    case 'songTuStop':songTu.stop();publishSongTu();broadcast({t:'activities',activities:activityState()});addLog('Tiên Duyên Cốc đã đóng. Giữ thưởng đã nhận, không phát thưởng hoàn thành sớm.');break;
    case 'sessionTitleEnd':sessionTitles.end();publishSessionTitles();break;
    case 'sessionTitleStart':if(tiktokState.status==='connected'&&tiktokState.roomId){sessionTitles.start(String(tiktokState.roomId));publishSessionTitles();}break;
    case 'sessionTitleStats':sessionTitles.stats=sanitizeStats(m.stats);publishSessionTitles();break;
    case 'connect': if(songTu.phase==='demo'){songTu.stop();publishSongTu();} connectTikTok(m.uniqueId); break;
    case 'disconnect': disconnectTikTok(); addLog('Đã ngắt kết nối TikTok'); break;
    case 'pvpDemo': {
      if(!eventFree()||pvp.phase!=='idle'){pvpNotice('Sân chưa trống để thử Tỉ Thí 1v1.');break;}
      const a=seat('sim_pvp_a','Võ Giả A',{demo:true}).v,b=seat('sim_pvp_b','Võ Giả B',{demo:true}).v;
      if(a&&b){pvp.invitePlayer(a,b,Date.now());pvp.accept(b.id,id=>viewers.get(id),Date.now());publishPvp();pvpNotice('Trận PvP mô phỏng, không cộng điểm xếp hạng và không thưởng.');}
      break;
    }
    case 'pvpCancel':{pvp.reset();publishPvp();pvpNotice('Đã đóng Tỉ Thí, không tính kết quả bị hủy.');break;}
    case 'top5Showcase':if(eventFree('top5Showcase')){broadcast({t:'top5Showcase'});addLog('Phát cảnh vinh danh Top 1–5 tu vi, không thay đổi dữ liệu.');}else addLog('Cảnh Top 1–5 đang chờ sân trống.');break;
    case 'pvpRanking':broadcast({t:'pvpRanking',season:pvp.ledger.season,leaderboard:pvp.leaderboard(),until:Date.now()+9000});break;
    case 'pvpHonor':pvpHonorNotice();break;
    case 'chat': { const n = String(m.name || 'Khách').slice(0, 18); onChat('sim_' + n, n, String(m.text || 'Đạo hữu hữu lễ').slice(0, 120)); break; }
    case 'like': {const name=String(m.name||'Khách').slice(0,18);onLike('sim_'+name,name,clamp(m.n,1,100000));break;}
    case 'gift': { const n = String(m.name || 'Khách').slice(0, 18); onGift('sim_' + n, n, String(m.gift || 'Linh thạch').slice(0, 30), clamp(m.count, 1, 99), clamp(m.diamonds, 1, 50000)); break; }
    case 'fill': fillDemo(clamp(m.n, 1, 100)); addLog(`Đổ người mẫu: ${viewers.size} người`); break;
    case 'clear': clearSeats(); break;
    case 'saveNow': saveCultivation(); addLog(`Đã lưu dữ liệu cảnh giới của ${lastSave.count} đạo hữu`); break;
    case 'kick': kickViewer(String(m.id || '')); break;
    case 'unkick': allowBack(m.id ? String(m.id) : ''); break;
    case 'bell': broadcast({ t:'bell' }); break;
    case 'mo': broadcast({ t:'mo1' }); break;
    case 'chant': chant(); break;
    case 'voiceClear':voiceGeneration++;ttsQueue.length=0;recentVoice.clear();voiceStatus('ready','Đã dừng và xóa hàng chờ');broadcast({t:'voiceClear'});addLog('Đã dừng giọng đọc và xóa hàng chờ.');break;
    case 'voicePreview': say('Chư vị đạo hữu, tiên môn đã mở. Chúc chư vị tu luyện thuận lợi.',{tag:'preview'});break;
    case 'say': if (m.text) say(String(m.text).slice(0, 400), { tag:'say' }); break;
    case 'encounterSettings':encounters.configure(m.config||{});try{fs.writeFileSync(ENCOUNTER_FILE,JSON.stringify(encounters.config,null,2));}catch{addLog('Không lưu được cài đặt kỳ ngộ.');}publishEncounters();break;
    case 'encounterPreview':{const scene=abyss.phase==='active'?'abyss':'main',target=scene==='abyss'?[...abyss.players.values()].find(p=>p.hp>0):[...viewers.values()][0];broadcast({t:'encounter',...encounters.preview(target?.name||'Đạo hữu thử nghiệm',{grade:m.grade,kind:m.kind}),id:target?.id||'',scene});addLog('Thử kỳ ngộ · Không cộng thưởng hoặc thay đổi cơ duyên.');break;}
    case 'settings':
      const oldVoice=[settings.voice,settings.pitch,settings.rate].join('|');applySettings(m.settings || {});if(oldVoice!==[settings.voice,settings.pitch,settings.rate].join('|')){voiceGeneration++;ttsQueue.length=0;recentVoice.clear();broadcast({t:'voiceClear'});}try{fs.writeFileSync(VOICE_SETTINGS_FILE,JSON.stringify(Object.fromEntries(['voice','pitch','rate','voiceVolume'].map(k=>[k,settings[k]]))));}catch(e){addLog('Không lưu được cấu hình giọng: '+e.message);}try{fs.writeFileSync(MUSIC_SETTINGS_FILE,JSON.stringify(Object.fromEntries(['music','musicMode','musicVolume','musicFade','musicDuck'].map(k=>[k,settings[k]]))));}catch{}try{fs.writeFileSync(AURA_SETTINGS_FILE,JSON.stringify({auraMode:settings.auraMode,auraEnabled:settings.auraEnabled,auraSize:settings.auraSize,auraOpacity:settings.auraOpacity}));}catch{}if(settings.breakthroughVoice)prepareBossVoice('breakthrough');if(settings.bossVoice)warmBossVoice();warmEventVoices();
      scheduleChant(); broadcast({ t:'settings', settings, cap: capacity() }); break;
    case 'survivalSettings':survival.configure(m.config||{});try{fs.writeFileSync(SURVIVAL_FILE,JSON.stringify(survival.config,null,2));}catch{addLog('Không lưu được lịch Sinh Tồn.');}publishSurvival();break;
    case 'factionAutoSettings':factionWar.configure(m.config||{});try{fs.writeFileSync(FACTION_AUTO_FILE,JSON.stringify({...factionWar.config,rewards:factionWar.rewards},null,2));}catch{addLog('Không lưu được lịch Tiên Ma.');}publishFaction();break;
    case 'factionCamera':if(['auto','wide','close'].includes(m.mode)){factionWar.cameraMode=m.mode;publishFaction();}break;
    case 'factionStart':if(!eventFree('factionWar')){addLog('Tiên Ma chờ sự kiện khác kết thúc.');break;}if(factionWar.prepare([...viewers.values()])){publishFaction();addLog('Tiên Ma điểm danh 30s · Gõ tiên hoặc ma để ưu tiên phe và giữ suất.');}break;
    case 'factionTest':if(!eventFree('factionWar')){addLog('Tiên Ma chờ sân trống trước khi thử.');break;}if(factionWar.prepareDemo([...viewers.values()],Date.now())){publishFaction();addLog('Đang thử Tiên Ma với 60 nhân vật mẫu · Không phát thưởng.');}break;
    case 'factionStop':if(factionWar.stop()){publishFaction();addLog('Đã hủy Tiên Ma · Không phát thưởng.');}break;
    case 'survivalStart':startSurvival();break;
    case 'survivalTest':startSurvival(true);break;
    case 'survivalBegin':if(survival.begin())publishSurvival();break;
    case 'survivalStop':if(survival.stop()){publishSurvival();addLog('Đã hủy Sinh Tồn · Không phát thưởng.');}break;
    case 'luanVoSettings':luanVo.configure(m.config||{});try{fs.writeFileSync(LUAN_VO_FILE,JSON.stringify(luanVo.config,null,2));}catch{addLog('Không lưu được cấu hình Luận Võ.');}publishLuanVo();break;
    case 'luanVoStart':startLuanVo();break;
    case 'luanVoMatchStats':if(luanVo.busy){const id=String(m.id||'');if(!id||luanVo.rounds.some(r=>r.matches.some(x=>x.id===id&&x.b&&x.winner))){luanVo.statsMatchId=id;luanVo.bracketView=false;publishLuanVo();}}break;
    case 'luanVoBracket':if(luanVo.busy&&luanVo.rounds.length){luanVo.bracketView=!luanVo.bracketView;luanVo.statsMatchId='';publishLuanVo();}break;
    case 'luanVoBegin':if(luanVo.begin())publishLuanVo();break;
    case 'luanVoStop':if(luanVo.stop()){publishLuanVo();addLog('Đã hủy Luận Võ, không phát thưởng.');}break;
    case 'luanVoTestJoin':if(luanVo.phase==='register'){for(const v of viewers.values())if(v.demo)luanVo.join(v);publishLuanVo();}break;
    case 'bossAutoSettings':bossAuto.configure(m.config||{});try{fs.writeFileSync(BOSS_AUTO_FILE,JSON.stringify(bossAuto.config,null,2));}catch{addLog('Không lưu được lịch boss.');}publishBossAuto();break;
    case 'abyssSettings':abyss.configure(m.config||{});persistAbyss();publishAbyss();addLog('Đã lưu cấu hình Bí Cảnh Thâm Uyên.');break;
    case 'abyssStart':if(!eventFree('abyss')){addLog('Thâm Uyên chờ sự kiện khác kết thúc.');break;}if(abyss.start([...viewers.values()])){abyssHeartGate.reset();publishAbyssHeartGate();publishAbyss();addLog('🜏 Bí Cảnh Thâm Uyên mở 5 phút!');}break;
    case 'islandSettings':island.configure(m.config||{});persistIsland();publishIsland();addLog('Đã lưu cấu hình Đảo Săn Boss.');break;
    case 'islandStart':if(!eventFree('island')){addLog('Đảo Săn Boss chờ sự kiện khác kết thúc.');break;}if(island.start([...viewers.values()])){publishIsland();addLog('🏝 Đảo Săn Boss mở '+Math.round(island.config.durationSec/60*10)/10+' phút · '+island.players.size+' đạo hữu ra đảo.');}break;
    case 'islandStop':if(island.stop()){publishIsland();addLog('Đã đóng Đảo Săn Boss.');}break;
    case 'abyssStop':if(abyss.stop()){awardAbyssChampion();publishAbyss();addLog('Đã đóng Bí Cảnh Thâm Uyên.');}break;
    case 'forgeSettings':forgeHall.configure(m.config||{});saveForgeConfig();publishForge();addLog('Đã lưu cấu hình Thần Binh Các.');break;
    case 'forgeStart':if(!eventFree('forge')){addLog('Thần Binh Các chờ sự kiện khác kết thúc.');break;}if(forgeHall.start(Date.now())){publishForge();addLog('⚒ Thần Binh Các mở sân. Gõ #ren để tham gia!');}break;
    case 'forgeStop':if(forgeHall.stop(Date.now())){publishForge();addLog('Thần Binh Các đóng, trở lại sân chính.');}break;
    case 'treasureSettings': treasure.configure(m.config||{});persistTreasure();publishTreasure();addLog('Đã lưu cấu hình Bí Cảnh Tầm Bảo.');break;
    case 'treasureStart':
      if(!eventFree('treasure')){addLog('Bí Cảnh cần chờ Boss/Linh Thụ kết thúc.');break;}
      if(treasure.start()){publishTreasure();addLog('🎁 Bí Cảnh Tầm Bảo bắt đầu: gõ 1, 2, 3 để chọn rương.');}
      else addLog('Bí Cảnh đang diễn ra hoặc đang hiện kết quả.');break;
    case 'treasureStop':if(treasure.stop()){publishTreasure();addLog('Đã hủy Bí Cảnh, không phát thưởng.');}break;
    case 'treeSettings': spiritTree.configure(m.config||{});persistTree();publishTree();addLog('Đã lưu thiết lập Linh Thụ Giáng Thế.');break;
    case 'treeStart':
      if(!eventFree('tree')){addLog('Không thể mở Linh Thụ khi Boss đang diễn ra.');break;}
      if(spiritTree.start()){publishTree();addLog('🌳 Đã bật thủ công Linh Thụ Giáng Thế.');}
      else addLog('Linh Thụ chưa sẵn sàng; hãy chờ hết màn kết quả.');
      break;
    case 'treeStop':
      if(spiritTree.stop()){publishTree();addLog('Đã hủy Linh Thụ thủ công (không phát thưởng).');}
      break;
    case 'bossStart': if(!eventFree('boss')){addLog('Linh Thụ đang diễn ra; chờ kết thúc trước khi mở Boss.');break;}controlBoss('start',m.seconds,{hp:m.hp,eventTopStones:m.eventTopStones??bossAuto.config.eventTopStones,stoneBase:m.stoneBase,stoneStep:m.stoneStep,giftStoneRate:m.giftStoneRate,reward:m.reward,topBonus:m.topBonus,rankBonuses:Array.isArray(m.rankBonuses)?m.rankBonuses.slice(0,5):undefined,floor:1,autoAdvance:true,floors:Array.isArray(m.floors)?m.floors.slice(0,10):[]}); break;
    case 'bossReschedule': controlBoss('reschedule',m.seconds); break;
    case 'bossThunderPreview': broadcast({t:'bossThunderPreview',name:String(m.name||'Đạo hữu').slice(0,22),preview:true,damage:5000,stones:0}); addLog('Đã gửi hiệu ứng Thiên Phạt DEMO tới overlay, không trừ HP hoặc Linh Thạch.');break;
    case 'bossSkillPreview':{const kind=clamp(m.kind,0,3);broadcast({t:'bossSkillPreview',kind,preview:true});addLog('Đang thử kỹ năng '+['Kiếm','Tiên','Ma','Yêu'][kind]+' · không thay đổi HP, Linh Thạch hoặc phần thưởng.');break;}
    case 'bossV5SpritePreview':{const keys=['thien-loi','kiem-an','diet-the'],kind=clamp(m.kind,0,2);broadcast({t:'bossV5SpritePreview',key:keys[kind],preview:true});addLog('Thử sprite Boss Thiên Kiếp '+(kind+1)+'/3, không ảnh hưởng HP, Linh Thạch hay thưởng.');break;}
    case 'backupNow':{const ok=saveCultivation();try{if(!ok)throw Error('Chưa lưu được dữ liệu hiện tại');const dir=path.join(__dirname,'backups');fs.mkdirSync(dir,{recursive:true});const date=new Date().toISOString().replace(/[-:]/g,'').replace(/T/,'_').replace(/\.\d+Z/,'Z');const dst=path.join(dir,'cultivation_'+date+'.json');fs.copyFileSync(CULTIVATION_FILE,dst);const backups=fs.readdirSync(dir).filter(n=>/^cultivation_\d{8}_\d{6}Z\.json$/.test(n)).sort();for(const old of backups.slice(0,-10))fs.unlinkSync(path.join(dir,old));addLog('Đã sao lưu dữ liệu nhân vật vào live/backups/'+path.basename(dst));broadcast({t:'backupStatus',ok:true,filename:path.basename(dst)},'control');}catch(e){addLog('Sao lưu lỗi: '+e.message);broadcast({t:'backupStatus',ok:false,error:String(e.message||e).slice(0,100)},'control');}break;}
    case 'bossStop': controlBoss('stop'); break;
    case 'bots': setBots(!!m.on, +m.n || 12, m.pace); break;
  }
}

// Only known keys, right types, sane ranges: the panel is local, but nothing from the socket is trusted blindly.
const SETTING_RULES = {
 auraMode:v=>["low","balanced","high"].includes(v)?v:"balanced",auraEnabled:Boolean,auraSize:v=>clamp(v,50,110),auraOpacity:v=>clamp(v,10,100),
  avatarEnabled:Boolean,daoNameEnabled:Boolean,winterEnabled:Boolean,renderMode:v=>['auto','smooth','quality'].includes(v)?v:'auto',bossVoice:Boolean,treeVoice:Boolean,treasureVoice:Boolean,welcomeVoice:Boolean,spinEnabled:Boolean,breakthroughVoice:Boolean,breakthroughSound:Boolean,breakthroughVolume:v=>clamp(v,0,100),combatSound:Boolean,combatVolume:v=>clamp(v,0,100),bossCameraMode:v=>["wide","medium","close"].includes(v)?v:"wide",
  giftTuviRate:v=>clamp(v,0,1000000),heartTuviRate:v=>clamp(v,0,1000000),
  title: v => String(v).slice(0, 40), subtitle: v => String(v).slice(0, 60),
  voice: v => ['vi-VN-NamMinhNeural', 'vi-VN-HoaiMyNeural'].includes(v) ? v : settings.voice,
  voiceVolume:v=>clamp(v,0,100),
  pitch: v => clamp(v, -50, 50), rate: v => clamp(v, -50, 50), moBpm: v => clamp(v, 20, 120), chantEveryMin: v => clamp(v, 1, 60),
  music: Boolean, musicMode:v=>["first","second","alternate","random"].includes(v)?v:"alternate",musicVolume:v=>clamp(v,0,100),musicFade:Boolean,musicDuck:Boolean, mo: Boolean, autoChant: Boolean, joinOnEnter: () => false,
  seatMode: () => '60',
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, Math.round(+v || 0)));
function applySettings(o){if('renderMode'in o||'winterEnabled'in o||'avatarEnabled'in o||'daoNameEnabled'in o)try{fs.writeFileSync(RENDER_MODE_FILE,JSON.stringify({daoNameEnabled:'daoNameEnabled'in o?!!o.daoNameEnabled:settings.daoNameEnabled,avatarEnabled:'avatarEnabled'in o?!!o.avatarEnabled:settings.avatarEnabled,renderMode:'renderMode'in o?(['auto','smooth','quality'].includes(o.renderMode)?o.renderMode:'auto'):settings.renderMode,winterEnabled:'winterEnabled'in o?!!o.winterEnabled:settings.winterEnabled}));}catch{addLog('Không lưu được chế độ đồ họa.');}if('treeVoice'in o||'treasureVoice'in o||'welcomeVoice'in o||'spinEnabled'in o)try{fs.writeFileSync(EVENT_VOICE_FILE,JSON.stringify({spinEnabled:'spinEnabled'in o?!!o.spinEnabled:settings.spinEnabled,welcomeVoice:'welcomeVoice'in o?!!o.welcomeVoice:settings.welcomeVoice,treeVoice:'treeVoice'in o?!!o.treeVoice:settings.treeVoice,treasureVoice:'treasureVoice'in o?!!o.treasureVoice:settings.treasureVoice}));}catch{addLog('Không lưu được bật/tắt giọng sự kiện.');} for(const [k,fn]of Object.entries(SETTING_RULES))if(k in o)settings[k]=fn(o[k]);if('giftTuviRate'in o||'heartTuviRate'in o)try{fs.writeFileSync(conversionFile,JSON.stringify({giftTuviRate:settings.giftTuviRate,heartTuviRate:settings.heartTuviRate}));}catch{addLog('Không lưu được tỷ lệ quà/tim.');} }

/* ----------------------------------------------------------------- bots */
let botTimer = null;
const BOT_LINES = ['Đạo hữu hữu lễ', 'Linh khí nơi đây thật dồi dào', 'Tĩnh tâm tu luyện', 'Cùng nhau vấn đạo phi thăng', 'kiếm tu', 'tiên tu', 'ma tu', 'yêu tu', 'đánh', 'tuyệt chiêu', 'Chúc tông môn ngày càng hưng thịnh'];
function setBots(on, n, pace){
  clearInterval(botTimer); botTimer = null;
  if (on){
    n = clamp(n, 1, MAIN_SEAT_LIMIT);
    for (let i = 0; i < n; i++) seat('bot_' + i, DEMO_NAMES[(i + 7) % DEMO_NAMES.length] + ' ·bot', { demo: true });
    const every = { slow: 4000, mid: 1800, fast: 700 }[pace] || 1800;
    botTimer = setInterval(() => {
      const ids = [...viewers.keys()].filter(id => id.startsWith('bot_')); if (!ids.length) return;
      const id = ids[Math.floor(Math.random() * ids.length)], v = viewers.get(id), r = Math.random();
      if (r < .62) onChat(id, v.name, BOT_LINES[Math.floor(Math.random() * BOT_LINES.length)]);
      else if(r<.9)onLike(id,v.name,1+Math.floor(Math.random()*4));
      else if (r < .985) onGift(id, v.name, 'Hoa hồng', 1 + Math.floor(Math.random() * 3), 1);
      else onGift(id, v.name, 'Đèn hoa sen', 1, 99);
    }, every);
    addLog(`🤖 Bật ${n} bot, nhịp ${pace}`);
  } else {
    for (const id of [...viewers.keys()]) if (id.startsWith('bot_')) { viewers.delete(id); broadcast({ t:'leave', id }); }
    addLog('🤖 Tắt bot');
  }
  broadcast({ t:'bots', on }, 'control');
}

/* -------------------------------------------------------------- server */
// Security notes (this file is meant to be shared publicly):
//  • listens on 127.0.0.1 only; nothing is reachable from the LAN or internet unless HOST is changed on purpose
//  • Host header must be localhost/127.0.0.1 (blocks DNS-rebinding pages from talking to the server)
//  • WebSocket only accepts pages served by this server (Origin check), so other sites open in the
//    same browser cannot send control commands
//  • static files: only /assets and /live, no dot-files, no node_modules, no server source, no path escapes
//  • no TikTok password, cookie or session is ever used or stored; only public room events are read
const HOST = process.env.HOST || '127.0.0.1';
const MIME = { '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.css':'text/css', '.json':'application/json',
  '.ttf':'font/ttf', '.woff2':'font/woff2', '.png':'image/png', '.jpg':'image/jpeg', '.webp':'image/webp', '.mp3':'audio/mpeg', '.svg':'image/svg+xml', '.ico':'image/x-icon' };
const ALLOWED_HOSTS = new Set([`localhost:${PORT}`, `127.0.0.1:${PORT}`, `[::1]:${PORT}`]);
const okHost = h => ALLOWED_HOSTS.has(String(h || '').toLowerCase());
const SEP = path.sep;
function resolveStatic(urlPath){
  let p = urlPath === '/' ? '/live/control.html' : urlPath;
  if (!/^\/(assets|live)\//.test(p)) return null;
  if (p.split('/').some(seg => seg.startsWith('.') || seg === 'node_modules')) return null;
  if (p.includes('session-titles-runtime.json')) return null;
  if (/\.(mjs|json|md|log)$/i.test(p) && !p.startsWith('/assets/')) return null;      // never serve server code / package files
  const file = path.normalize(path.join(ROOT, p));
  if (!file.startsWith(ROOT + SEP)) return null;
  return file;
}
const server = http.createServer((req, res) => {
  if (!okHost(req.headers.host)) { res.writeHead(421).end('wrong host'); return; }
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return; }
  let p; try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  const file = resolveStatic(p);
  if (!file) { res.writeHead(404).end('not found'); return; }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': p.startsWith('/live/tts/') ? 'no-store' : 'no-cache', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' });
    if (req.method === 'HEAD') { res.end(); return; }
    fs.createReadStream(file).pipe(res);
  });
});
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 64 * 1024,
  verifyClient: ({ origin, req }) => {
    if (!okHost(req.headers.host)) return false;
    if (!origin) return true;                                   // OBS / non-browser clients send no Origin
    try { return okHost(new URL(origin).host); } catch { return false; }
  } });
function broadcast(msg, only){ const s = JSON.stringify(msg); for (const c of wss.clients) if (c.readyState === 1 && (!only || c.role === only)) {if(c.bufferedAmount>8*1024*1024){c.terminate();continue;}c.send(s,err=>{if(err)c.terminate();});} }
wss.on('connection', (ws, req) => {
  ws.isAlive=true;ws.on('pong',()=>{ws.isAlive=true;});ws.on('error',()=>ws.terminate());
  ws.role = new URL(req.url, 'http://x').searchParams.get('role') === 'control' ? 'control' : 'overlay';
  ws.send(JSON.stringify(snapshot()));
  if (ws.role === 'control') ws.send(JSON.stringify({ t:'logs', lines: log }));
  ws.on('message', buf => {
    try{const m=JSON.parse(buf);
      // Overlays can only protect their own current/queued temporary speech files.
      if(ws.role==='overlay'){
        if(m?.t==='voicePlaybackError')broadcast({t:'voiceStatus',state:'error',message:'Overlay: '+String(m.message||'Lỗi phát âm thanh').slice(0,160),queued:ttsQueue.length},'control');
        if(m?.t==='ttsLease')ttsMaintenance.protect(ws,m.urls);
        if(m?.t==='renderStats')broadcast({t:'renderStats',fps:clamp(m.fps,0,144),drawMs:clamp(m.drawMs,0,500),target:clamp(m.target,0,144),quality:clamp(m.quality,0,2),players:clamp(m.players,0,100)},'control');
        return;
      }
      if(m?.t==='ctl')onControl(m);
    }catch(e){addLog('Lệnh lỗi: '+e.message);}
  });
});
setInterval(()=>{for(const c of wss.clients){if(c.isAlive===false){c.terminate();continue;}c.isAlive=false;try{c.ping();}catch{c.terminate();}}},15000).unref();
server.listen(PORT, HOST, () => addLog(`Server chạy tại http://localhost:${PORT}  ·  Bảng điều khiển: http://localhost:${PORT}/live/control.html  ·  Overlay: http://localhost:${PORT}/live/overlay.html`));
// Award only while seated in this running session; no offline score generation.
setInterval(()=>{if(songTu.phase!=='idle'||factionWar.busy||survival.busy||luanVo.busy||pvp.busy||['battle','result'].includes(bossControl.phase)||abyss.phase==='active'||(typeof island!=='undefined'&&island.phase==='active')||!viewers.size)return;for(const v of viewers.values()){const carry=(v.auraTuviCarry||0)+2*HQ.bonuses(v).tuviPct;const bonus=Math.floor(carry+1e-8);v.auraTuviCarry=carry-bonus;LT.grant(v,2);v.tuvi=Math.min(Number.MAX_SAFE_INTEGER-100000000,(v.tuvi||0)+bonus);}broadcast({t:'cultivation',viewers:[...viewers.values()].map(pub)});},10000);
setInterval(()=>{for(const [id,preview]of personalPreviews)if(Date.now()-preview.createdAt>30000)personalPreviews.delete(id);let rewarded=false;for(const v of viewers.values())if(PERSONAL.advance(v,'meditate',10))rewarded=true;if(rewarded){saveCultivation();broadcast({t:'cultivation',viewers:[...viewers.values()].map(pub)});}for(const v of viewers.values())announcePersonal(v);},10000);
setInterval(saveCultivation,10000);
// Durable award receipt and wallet share the same profile save; retry after restart.
function settleDaoAwards(){
 if(!daoLu.rollWeek())return;const paid=[],staged=new Map(),existing=[];
 for(const a of daoLu.awards){const v=daoOnline(a.id);if(!v)continue;const oldProfile=cultivationProfiles[v.id];const profile=cultivationProfiles[v.id]??={};const claims=profile.daoWeeklyClaims||{};if(claims[a.season]){if(!staged.has(v.id)||staged.get(v.id).oldClaims[a.season])existing.push(a);continue;}
  if(!staged.has(v.id))staged.set(v.id,{v,oldTv:v.tuvi||0,oldPersonal:structuredClone(v.personal),oldProfile:structuredClone(oldProfile),oldClaims:{...claims}});
  const wallet=PERSONAL.state(v),old=wallet.dust,oldTv=v.tuvi||0;wallet.dust=Math.min(1e9,old+Math.max(0,Number(a.stones)||0));v.tuvi=Math.min(Number.MAX_SAFE_INTEGER-100000000,oldTv+Math.max(0,Number(a.tuvi)||0));profile.daoWeeklyClaims={...claims,[a.season]:{stones:wallet.dust-old,tuvi:v.tuvi-oldTv,kind:a.kind||'weekly'}};paid.push(a);
 }
 if(paid.length&&!saveCultivation()){for(const [id,x] of staged){x.v.tuvi=x.oldTv;x.v.personal=x.oldPersonal;if(x.oldProfile===undefined)delete cultivationProfiles[id];else cultivationProfiles[id]=x.oldProfile;}return;}
 if(paid.length||existing.length)daoLu.markPaidBatch([...paid,...existing]);
 if(paid.length){for(const x of staged.values())addLog(x.v.name+' nhận '+(PERSONAL.state(x.v).dust-(x.oldPersonal?.dust||0))+' LT, '+(x.v.tuvi-x.oldTv)+' Tu vi Tiên Duyên.');broadcast({t:'cultivation',viewers:[...staged.values()].map(x=>pub(x.v))});}
}
setInterval(settleDaoAwards,10000);
// Per-pair observed online time; no catch-up or accrual while a partner is absent.
const daoMeditation=new Map();setInterval(()=>{refreshDao();const live=new Set();for(const p of daoLu.pairs){const key=JSON.stringify([...p.ids,p.joinedAt]);if(eventFree()&&p.ids.every(daoOnline)){live.add(key);const seconds=(daoMeditation.get(key)||0)+10;if(seconds>=60){daoLu.meditate(p.ids[0]);daoMeditation.set(key,0);}else daoMeditation.set(key,seconds);}}for(const key of daoMeditation.keys())if(!live.has(key))daoMeditation.delete(key);publishDao();},10000);
setInterval(()=>syncScheduledClocks(),200);
// PvP 1v1 server-authoritative combat and atomic season ladder persistence.
setInterval(()=>{
 const now=Date.now(),res=pvp.tick(now);
 let archived=true;
 if(res.save&&!persistPvp()){archived=false;addLog('PvP sẽ thử lưu lại khi cập nhật tiếp theo.');}
 if(res.seasonChanged){
  pvpNotice('Đã chốt mùa PvP '+pvp.rolloverEvent.previous+'! Bắt đầu mùa '+pvp.rolloverEvent.active+'; ELO trở về 1.000.');
  pvpHonorNotice();
 }
 if(archived&&pvp.pendingAwards().length)settlePvpWeeklyRewards();
 if(res.finished){const outcome=pvp.result;const winner=pvp.fighters.find(v=>v.id===outcome?.winner);const av=viewers.get(winner?.id);if(av&&!av.demo&&outcome?.ranked){const day=new Date(Date.now()+25200000).toISOString().slice(0,10);if(av.auraPvpDay!==day){av.auraPvpDay=day;av.auraPvpCount=0;}if(av.auraPvpCount<5){HQ.grant(av,2);av.auraPvpCount++;saveCultivation();broadcast({t:"cultivation",viewers:[pub(av)]});}}pvpNotice(winner?winner.name+' thắng Tỉ Thí! '+(outcome.ranked?'Đã cộng điểm PvP.':'Trận giao hữu, không cộng điểm.'):'Tỉ Thí kết thúc hòa!');}
 if(res.changed||pvp.busy||pvp.phase==='invite')publishPvp();
},250);

// Poll the pending heart gate independently of LIVE likes; also runs after manual stop/end.
setInterval(()=>{if(abyssHeartGate.ready)openAbyssWithHearts();},250);

const personalCombatTracker=new CombatQuestTracker();
setInterval(()=>{
 const outcome=abyss.tick([...viewers.values()],Date.now(),tiktokState.status==='connected'&&autoEventFree('abyss'));
 const personalRewarded=personalCombatTracker.update(abyss.players.values(),viewers,abyss.round);
 if(personalRewarded&&!outcome.awards.length){saveCultivation();broadcast({t:'cultivation',viewers:[...viewers.values()].map(pub)});}
 if(outcome.awards.length){const winners=new Set(outcome.awards.filter(a=>a.kind==='boss').map(a=>a.id));for(const p of daoLu.pairs)if(p.ids.every(id=>winners.has(daoOnline(id)?.id))){daoAward(daoOnline(p.ids[0]),100,'points');daoLu.task(p.ids[0],'abyss');}let rewarded=0;for(const a of outcome.awards){const v=viewers.get(a.id);if(v&&!v.demo){
    LT.grant(v,a.amount);
    const stone=Math.max(0,Math.floor(Number(a.stoneAmount)||0));
    if(stone){const wallet=PERSONAL.state(v);wallet.dust=Math.min(1000000000,wallet.dust+LT.bonusStones(v,stone));}
    if(a.kind==='boss')HQ.grant(v,8);
    rewarded++;
  }}
  if(rewarded){saveCultivation();broadcast({t:'cultivation',viewers:[...viewers.values()].map(pub)});}}
 for(const v of viewers.values())announcePersonal(v);
 if(outcome.started){abyssHeartGate.reset();publishAbyssHeartGate();addLog('🜏 Bí Cảnh Thâm Uyên tự động khai mở.');}
 if(outcome.ended){awardAbyssChampion();addLog('🜏 Kết thúc Thâm Uyên: '+abyss.totalKills+' quái đã bị tiêu diệt.');}
 if(outcome.changed||abyss.phase==='active')publishAbyss();
},1000);

// Đảo Săn Boss chạy nhịp 250ms để nhân vật đi lại mượt; thưởng tu vi theo cùng cách Thâm Uyên.
setInterval(()=>{
 const outcome=island.tick([...viewers.values()],Date.now(),tiktokState.status==='connected'&&autoEventFree('island'));
 if(outcome.awards.length){let rewarded=0;for(const a of outcome.awards){const v=viewers.get(a.id);if(!v||v.demo||a.demo)continue;
   LT.grant(v,a.amount);
   const stone=Math.max(0,Math.floor(Number(a.stoneAmount)||0));
   if(stone){const wallet=PERSONAL.state(v);wallet.dust=Math.min(1000000000,wallet.dust+LT.bonusStones(v,stone));}
   rewarded++;}
  if(rewarded){saveCultivation();broadcast({t:'cultivation',viewers:[...viewers.values()].map(pub)});}}
 if(outcome.started)addLog('🏝 Đảo Săn Boss tự động khai mở.');
 if(outcome.ended)addLog('🏝 Kết thúc Đảo Săn Boss: '+island.totalKills+' quái, '+island.bossKills+' boss bị hạ.');
 if(outcome.changed||island.phase==='active')publishIsland();
},250);

// Award the real title once at the end of a round; preserve it if no one scored.
function awardAbyssChampion(){
 const ranking=[...abyss.players.values()].filter(p=>!p.demo&&(p.earned>0||p.kills>0)).sort((a,b)=>b.earned-a.earned||b.kills-a.kills||b.damage-a.damage||(a.joinedAt||0)-(b.joinedAt||0)||String(a.id||a.name).localeCompare(String(b.id||b.name)));
 const champion=ranking[0];
 if(!champion)return false;
 for(const p of Object.values(cultivationProfiles))p.abyssTitleTop1=false;
 for(const v of viewers.values())v.abyssTitleTop1=false;
 const live=viewers.get(champion.id);if(live)live.abyssTitleTop1=true;
 const profile=cultivationProfiles[champion.id]||{tuvi:live?.tuvi||0,joinedAt:live?.joinedAt||Date.now(),name:champion.name,skin:live?.skin||champion.skin||'kiemtu'};
 profile.abyssTitleTop1=true;cultivationProfiles[champion.id]=profile;
 saveCultivation();
 broadcast({t:'cultivation',viewers:[...viewers.values()].map(pub)});
 broadcast({t:'chant',heading:'✦ THÂM UYÊN TÔN DANH ✦',variant:'abyss-title',text:`🏆 ${champion.name} đoạt danh hiệu Thâm Uyên Chi Chủ · +100 sát thương!`});
 addLog('🏆 '+champion.name+' đoạt danh hiệu Thâm Uyên Chi Chủ (+100 sát thương).');
 return true;
}
setInterval(()=>{const result=forgeHall.tick(Date.now(),tiktokState.status==='connected'&&autoEventFree('forge'));if(result.changed){publishForge();if(result.started)addLog('⚒ Thần Binh Các tự động khai mở; gõ #ren!');if(result.ended)addLog('⚒ Thần Binh Các kết thúc, trở về sân chính.');}},1000);

setInterval(()=>{
 const previousBossPhase=bossControl.phase;const result=bossEngine.tick([...viewers.values()]);if(!result.changed){if(bossControl.phase==='result'&&bossEngine.finalTopRewards===null)publishBossState();return;}if(previousBossPhase!=='idle'&&bossControl.phase==='idle'){bossAuto.reset();publishBossAuto();}
 if(result.awards.length){const granted=grantBossAwards(result.awards,viewers,cultivationProfiles,bossEngine.rewardReceipts);bossEngine.recordRewards(granted);
  if(granted.length){const winners=new Set(granted.map(a=>a.id));for(const p of daoLu.pairs)if(p.ids.every(id=>winners.has(daoOnline(id)?.id))){daoAward(daoOnline(p.ids[0]),50,'points');daoLu.task(p.ids[0],'boss');}for(const p of Object.values(cultivationProfiles))p.bossTitleRank=0;for(const v of viewers.values())v.bossTitleRank=0;for(const a of granted){const v=viewers.get(a.id)||cultivationProfiles[a.id];if(v){v.bossTitleRank=a.rank;HQ.grant(v,8+(a.rank===1?5:a.rank<=3?3:0));}}
  saveCultivation();broadcast({t:'cultivation',viewers:[...viewers.values()].map(pub)});broadcast({t:'bossReward',awards:granted});addLog('Boss Thiên Kiếp bị hạ · Đã cộng tu vi và Linh Thạch một lần.');}}

 publishBossState();
},200);

// Linh Thụ: tự mở theo lịch khi đã kết nối LIVE, Boss đang nghỉ; vẫn hỗ trợ mở thủ công.
setInterval(()=>{
 const now=Date.now();
 const result=spiritTree.tick(now,autoEventFree('tree'));
 if(result.started)addLog('🌳 Linh Thụ Giáng Thế: bắt đầu! Bình luận LINH, thả tim để nuôi cây.');
 if(result.finished){
  for(const award of result.awards){const v=viewers.get(award.id);if(v&&!v.demo){LT.grant(v,award.amount);}}
  if(result.awards.length){saveCultivation();broadcast({t:'cultivation',viewers:[...viewers.values()].map(pub)});}
  addLog(result.success?`Linh Thụ viên mãn: thưởng ${result.awards.filter(a=>!viewers.get(a.id)?.demo).length} đạo hữu, mỗi người ${spiritTree.config.reward} tu vi.`:'Linh Thụ chưa đủ linh lực, không phát thưởng.');
 }
 if(result.changed||spiritTree.active)publishTree();
},1000);



// Tầm Bảo: máy chủ quyết định rương trúng, chỉ công bố lúc kết quả. Không cộng thưởng cho tài khoản mô phỏng.
setInterval(()=>{
 const outcome=treasure.tick(Date.now(),autoEventFree('treasure'));
 if(outcome.started)addLog('🎁 Bí Cảnh Tầm Bảo tự động mở.');
 if(outcome.finished){let count=0;
  for(const a of outcome.awards){const v=viewers.get(a.id);if(v&&!v.demo){LT.grant(v,a.amount);count++;}}
  if(count){saveCultivation();broadcast({t:'cultivation',viewers:[...viewers.values()].map(pub)});}
  addLog(`Bí Cảnh kết thúc: phân bổ ${treasure.chestRewards.join(" / ")} tu vi, ${count} đạo hữu nhận thưởng.`);
 }
 if(outcome.changed||treasure.active)publishTreasure();
},1000);

setInterval(()=>{
 if(bossAuto.tick(Date.now(),autoEventFree('boss'),options=>bossEngine.start({...options,...options.floors?.[options.floor-1]}))){publishBossState();publishBossAuto();addLog('⚔ Boss Thiên Kiếp tự động bắt đầu đếm ngược.');}
 broadcast({t:'activities',activities:activityState()});
},1000);

setInterval(()=>{
 const result=luanVo.tick(Date.now(),autoEventFree('luanVo'));
 if(result.started){saveLuanTitle('');broadcast({t:'luanTitle',id:''});}
 if(result.finished){
  saveLuanTitle(result.champion);broadcast({t:'luanTitle',id:result.champion});
  for(const a of result.awards){const v=viewers.get(a.id);if(v)LT.grant(v,a.amount);else if(!a.demo){const p=cultivationProfiles[a.id]||{tuvi:0,joinedAt:Date.now()};LT.grant(p,a.amount);cultivationProfiles[a.id]=p;}}
  saveCultivation();broadcast({t:'cultivation',viewers:[...viewers.values()].map(pub)});broadcast({t:'luanVoReward',awards:result.awards});addLog('Tiên Môn Luận Võ kết thúc · đã phát thưởng một lần.');
 }
 if(result.changed)publishLuanVo();
},200);

setInterval(()=>{const outcome=survival.tick(Date.now(),autoEventFree('survival'));if(outcome.started){saveSurvivalTitle('');broadcast({t:'survivalTitle',id:''});}
 if(outcome.finished){if(!survival.testing){saveSurvivalTitle(outcome.champion);broadcast({t:'survivalTitle',id:outcome.champion});}for(const a of outcome.awards){if(a.demo)continue;const v=viewers.get(a.id);const target=v||cultivationProfiles[a.id]||{tuvi:0,name:a.name,joinedAt:Date.now()};LT.grant(target,a.amount);const wallet=PERSONAL.state(target);wallet.dust=Math.min(1000000000,wallet.dust+(a.stones||0));if(!v)cultivationProfiles[a.id]=target;}saveCultivation();broadcast({t:'cultivation',viewers:[...viewers.values()].map(pub)});broadcast({t:'survivalReward',awards:outcome.awards.filter(a=>!a.demo)});addLog('Loạn Đấu Sinh Tồn kết thúc · đã chốt thưởng một lần.');}
 if(outcome.changed)publishSurvival();},200);

setInterval(()=>{const now=Date.now();if(factionWar.autoTick([...viewers.values()],now,autoEventFree('factionWar'))){publishFaction();addLog('Tiên Ma tự động mở điểm danh 30s · Gõ tiên hoặc ma.');}const result=factionWar.tick(factionWar.testing?factionWar.demoUsers||[]:[...viewers.values()],Date.now());if(result.finished){const receipts=grantWarRewards(result.awards,viewers,cultivationProfiles);factionWar.awards=receipts;saveCultivation();broadcast({t:'cultivation',viewers:[...viewers.values()].map(pub)});addLog('Tiên Ma kết thúc · Đã cộng Linh Thạch cho '+receipts.length+' đạo hữu.');}if(result.changed)publishFaction();},250);


function songTuPublicSnapshot(){return {...songTu.snapshot(daoOnline),leaderboard:daoLu.leaderboard().map(({names,points,rank})=>({names,points,rank}))};}
function publishSongTu(){broadcast({t:'songTu',songTu:songTuPublicSnapshot()});}
if(songTuNeedsMigration)saveSongTuConfig();
setInterval(()=>{
 const now=Date.now();
 if(typeof songTu==='undefined')return;
 if((songTu.pending&&eventFree('songTu')||songTu.enabled&&songTu.config.auto&&tiktokState.status==='connected'&&[...viewers.values()].some(v=>!v.demo&&v.daoAccount)&&autoEventFree('songTu')&&songTu.canAuto(now))&&songTu.start(now)){daoNotice('Tiên Duyên Cốc mở! Mọi đạo hữu gõ #songtu.');}
 let changed=false;
 songTu.tick(now,daoLu.index,daoOnline,ids=>{for(const id of ids){const v=daoOnline(id);if(v){v.daoLu=daoView(v);LT.grant(v,songTu.reward);}}changed=true;},ids=>{const receipt='songtu:'+songTu.endsAt+':'+JSON.stringify([...ids].sort());if(daoLu.finish(ids[0],receipt,songTu.runConfig||songTu.config)){refreshDao();changed=true;return true;}return false;});
 if(changed){settleDaoAwards();saveCultivation();publishDao();}
 if(songTu.phase!=='idle'||songTu.lastPhase!==songTu.phase)publishSongTu();songTu.lastPhase=songTu.phase;
},1000);

// Kỳ ngộ uses real seated cultivators; combat eligibility requires recent damage.
setInterval(()=>{
 const now=Date.now();let candidates=[];
 if(abyss.phase==='active')candidates=[...abyss.players.values()].filter(p=>p.hp>0).map(p=>({v:viewers.get(p.id),mode:'abyss',damage:p.damage||0,round:abyss.round}));
 else if(eventFree())candidates=[...viewers.values()].map(v=>({v,mode:'main'}));
 const result=encounters.tick(candidates,now);if(!result){if(encounters.progressChanged)broadcast({t:'cultivation',viewers:[...viewers.values()].map(pub)});return;}
 const {v,event}=result,personal=PERSONAL.state(v,now),oldTuvi=Number(v.tuvi)||0;
 const stones=Math.min(LT.bonusStones(v,event.stones),Math.max(0,1000000000-personal.dust)),tuvi=LT.grant(v,event.tuvi);
 personal.dust+=stones;globalThis.SECT_HAOQUANG?.grant(v,Math.max(5,Math.min(20,Math.floor(stones/10))));saveCultivation();
 broadcast({t:'cultivation',viewers:[pub(v)]});broadcast({t:'encounter',...event,stones,tuvi});publishEncounters();
 addLog('✦ Kỳ ngộ · '+v.name+' gặp '+event.title+' ['+event.grade.quality+'] · +'+tuvi+' tu vi · +'+stones+' Linh Thạch.');
},10000);
