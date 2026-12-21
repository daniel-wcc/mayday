'use strict';
// One self-hosted stereo performance. Pausing retains the current position.
const musicButton=document.getElementById('music'),track=document.getElementById('hug');
const musicHint=document.getElementById('music-start-hint');
let playbackAttempt=0;
track.volume=.78;
let bell;
function photoChime(){
 const t=bell.currentTime;
 // Soft Ab5 chime, tuned to the music box.
 for(const [mult,amp] of [[1,.018],[2,.0035],[3.02,.0008]]){
  const o=bell.createOscillator(),g=bell.createGain();
  o.frequency.value=830.609*mult;
  g.gain.setValueAtTime(.00001,t);
  g.gain.exponentialRampToValueAtTime(amp,t+.012);
  g.gain.exponentialRampToValueAtTime(.00001,t+1.3/mult**.4);
  o.connect(g).connect(bell.destination);o.start(t);o.stop(t+1.35);
 }
}
// Keep a real activation available until playback succeeds; respect manual pause.
let wantsMusic=true,hasPlayed=false,unlockAttempted=false,gestureSeen=false;
let pendingAuto=false,unlockPending=false;
let giftMusicReady=false;
let giftAudioState='loading',giftAudioURL=null;
async function preloadGiftAudio(){
 if(giftAudioState==='ready'||giftAudioURL)return;
 giftAudioState='loading';window.dispatchEvent(new Event('gift-audio-state'));
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),45000);
 try{
  const res=await fetch(track.dataset.src,{signal:controller.signal,priority:'high'});
  if(!res.ok)throw Error('audio HTTP '+res.status);
  const data=await res.blob();
  if(!data.size||data.type.includes('text/html'))throw Error('invalid audio');
  giftAudioURL=URL.createObjectURL(new Blob([data],{type:'audio/mpeg'}));
  track.src=giftAudioURL;track.load();
  giftAudioState='ready';
 }catch(err){if(giftAudioURL){URL.revokeObjectURL(giftAudioURL);giftAudioURL=null}console.warn('Gift audio preload:',err);giftAudioState='error'}
 finally{clearTimeout(timeout);window.dispatchEvent(new Event('gift-audio-state'))}
}
preloadGiftAudio();
function openGiftMusic(){
 giftMusicReady=true;gestureSeen=true;unlockAttempted=true;enableChime();playMusic(true);
}
const unlockEvents=['pointerup','touchend','click','keydown'];
function musicState(){
 const on=!track.paused&&!track.error&&hasPlayed;
 if(on||!wantsMusic)musicHint.hidden=true;
 musicButton.setAttribute('aria-pressed',String(on));
 musicButton.title=(on?'暂停':'播放')+'《拥抱》· 八音盒版';
 musicButton.setAttribute('aria-label',musicButton.title);
}
function enableChime(){
 try{
  bell??=new (window.AudioContext||window.webkitAudioContext)();
  if(bell.state==='suspended'||bell.state==='interrupted')bell.resume().catch(()=>{});
 }catch{}
}
function disarmMusic(){for(const name of unlockEvents)document.removeEventListener(name,unlockMusic,true)}
function showMusicHint(err){
 if(!giftMusicReady||!wantsMusic||(!track.paused&&hasPlayed))return;
 musicHint.textContent=err?.name==='NotAllowedError'?'轻触开启音乐':'轻触重试音乐';
 musicHint.hidden=false;
}
function playMusic(fromGesture=false){
 if(!giftMusicReady||!wantsMusic||(!track.paused&&hasPlayed&&!track.error))return;
 if(!fromGesture&&(pendingAuto||unlockPending))return;
 if(fromGesture&&unlockPending)return;
 const attempt=++playbackAttempt;
 if(fromGesture)unlockPending=true;else pendingAuto=true;
 // Call play synchronously in the actual user gesture, before any await.
 let result;
 try{
  if(track.error&&fromGesture)track.load();
  track.muted=false;result=track.play();
 }catch(err){result=Promise.reject(err)}
 Promise.resolve(result).then(()=>{
  if(attempt!==playbackAttempt)return;
  hasPlayed=true;musicState();
 },err=>{
  if(attempt!==playbackAttempt||err?.name==='AbortError')return;
  showMusicHint(err);musicState();
 }).finally(()=>{if(fromGesture)unlockPending=false;else pendingAuto=false});
}
function waitingForFirstMusicTap(){return wantsMusic&&!hasPlayed&&!unlockAttempted}
function unlockMusic(e){
 if(!giftMusicReady||musicButton.contains(e.target)||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.button>0||e.isPrimary===false)return;
 if(e.type==='keydown'&&['Escape','Shift','Control','Alt','Meta'].includes(e.key))return;
 gestureSeen=true;unlockAttempted=true;enableChime();
 if(wantsMusic)playMusic(true);
 if(hasPlayed&&!track.paused)disarmMusic();
}
for(const name of unlockEvents)document.addEventListener(name,unlockMusic,{capture:true,passive:true});
track.addEventListener('playing',()=>{hasPlayed=true;musicState();if(gestureSeen)disarmMusic()});
for(const ev of ['play','pause','ended'])track.addEventListener(ev,musicState);
track.addEventListener('error',()=>{showMusicHint(track.error);musicState()});
musicButton.onclick=()=>{
 unlockAttempted=true;gestureSeen=true;enableChime();
 if(!track.paused&&hasPlayed){
  wantsMusic=false;++playbackAttempt;track.autoplay=false;track.pause();disarmMusic();musicState();return;
 }
 wantsMusic=true;musicHint.hidden=true;playMusic(true);
};
track.addEventListener('canplay',()=>{if(!gestureSeen&&track.paused)playMusic()},{once:true});
window.addEventListener('pageshow',()=>{if(!gestureSeen&&track.paused)playMusic()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!gestureSeen&&track.paused)playMusic()});
musicState();
