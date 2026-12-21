'use strict';
const album=$('#library'),viewer=$('#viewer'),art=$('#art'),caption=$('#caption'),more=$('#more');
let closeTimer,seen=-1,selected=null,deck=[],currentURL=null;
const christmasPhotos=['暖冬搭档','人生无限公司','雪夜兜风','时光机','圣诞全家福','为爱而生','第二人生','卜卜的圣诞节'].map((title,i)=>({url:'art/photos/'+i+'.webp',title}));
// Each concert print has a permanent branch and a separately framed miniature.
const concertPhotos=[
 [9251,'彩带雨里的蓝贝斯',[24,.570,-.082,63]],
 [9250,'逆光中的贝斯',[-176,.510,.069,60]],
 [9249,'金色纸花',[124,.930,-.077,66]],
 [9247,'雨中的五把伞',[-40,.738,.058,70]],
 [9246,'25 号舞台的蓝贝斯',[-108,.762,-.064,62]],
 [9245,'后台侧影',[-92,.246,-.052,57]],
 [9238,'举手迎光',[148,.438,.104,61]],
 [9237,'鼓点落下',[80,.750,-.086,64]],
 [9236,'星光下的侧影',[-112,.918,.071,62]],
 [9235,'双吉他合奏',[16,.906,.075,67]],
 [9233,'并肩弹唱',[-174,.813,-.065,61]],
 [9232,'舞台边的五个人',[-48,.633,-.087,66]],
 [9231,'雨中的红吉他',[48,.768,.087,58]],
 [9230,'蓝光里的合奏',[-15,.939,-.064,63]],
 [9229,'橙色月亮下的鼓点',[-177,.606,-.074,60]],
 [9228,'在蓝色星球前挥手',[135,.723,.071,67]],
 [9227,'拥抱',[-12,.367,.046,68]],
 [9226,'纸雪纷飞',[69,.588,-.072,61]],
 [9225,'掌心的光',[78,.210,.064,56]],
 [9223,'赤色逆光',[-75,.786,-.070,59]]
].map(([id,title,spot])=>{
 const path='art/photos/concert/'+id;
 return {url:path+'.jpg',mini:path+'-mini.webp',title,spot};
});
const winterPhotos=[
 [133443,'星海倒影',[-90,.438,-.069,58],[.36,1,1]],
 [133607,'光落在身后',[150,.618,.073,59],[.57,1,1.08]],
 [133703,'橙色应援海',[90,.942,-.055,60],[.5,1,1.18]],
 [133833,'红色跑车上的五月天',[-150,.75,.068,60],[.52,1,1]],
 [133914,'蓝调时分的粉月',[66,.39,-.081,54],[.56,1,1]]
].map(([id,title,spot,framing])=>({url:'art/photos/concert/'+id+'.webp',title,spot,framing}));
const presets=[...christmasPhotos,...concertPhotos,...winterPhotos];
let photos=presets;bindPhotos(photos);
function notice(s){let t=$('#toast');t.textContent=s;t.hidden=false;clearTimeout(closeTimer);closeTimer=setTimeout(()=>t.hidden=true,4400)}
let leaving=null;
function cancelWaveExit(){
 if(!leaving)return;
 leaving.fade.onfinish=null;
 leaving.fade.cancel();leaving.card.cancel();leaving=null;
}
function waveExit(direction){
 if(leaving||viewer.hidden)return;
 function finish(){
  closeOverlay();

 }
 if(reduce||!viewer.animate){finish();return}
 const options={duration:handOn?135:190,easing:'cubic-bezier(.2,.65,.35,1)',fill:'forwards'};
 const card=viewer.querySelector('.viewer-content').animate(
  [{transform:'none'},{transform:'translateX('+direction*22+'vw) rotate('+direction*10+'deg) scale(.76)'}],options);
 const fade=viewer.animate([{opacity:1},{opacity:0}],options);
 leaving={card,fade};
 fade.onfinish=finish;
}
function closeOverlay(){
 stopPhotoMagic();
 cancelWaveExit();
 viewer.hidden=album.hidden=true;$('#night').inert=false;art.replaceChildren();canvas.focus({preventScroll:true});
}
for(const box of [album,viewer]){
 box.querySelector('.close').onclick=closeOverlay;
 box.onclick=e=>{if(e.target===box)closeOverlay()}
}
function drawAlbum(){
 $('#photos').replaceChildren(...photos.map(({url,mini,title},i)=>{
  const btn=document.createElement('button'),pic=new Image();
  // Keep the full width of group portraits when showing the framed crop.
  if(mini)btn.style.aspectRatio='336 / 398';
  pic.alt=title;
  pic.loading='lazy';
  pic.src=mini||url;
  btn.append(pic);
  btn.onclick=()=>showPhoto(i);
  return btn;
 }));
 $('#reset').hidden=photos===presets;
 $('#desc').textContent=photos===presets?'轻触照片，或开启手势，用拇指和食指捏合抽取。':'已选 '+photos.length+' 张照片，捏合时从这里抽取。';
}
$('#album').onclick=()=>{drawAlbum();album.hidden=false;$('#night').inert=true;album.querySelector('.close').focus()};
$('#pick').onclick=()=>pickPhoto();
$('#add').onclick=()=>$('#file').click();
$('#file').onchange=async e=>{
 const fs=[...e.target.files];e.target.value='';const items=[];
 for(const f of fs){
  if(!f.type.startsWith('image/'))continue;
  const url=URL.createObjectURL(f),pic=new Image();pic.src=url;
  try{await pic.decode();items.push({url,title:'Merry Christmas'})}catch{URL.revokeObjectURL(url)}
 }
 if(!items.length){notice('未能读取照片，请选择 JPG、PNG 或 WebP 图片');return}
 photos=photos===presets?items:photos.concat(items);seen=-1;deck=[];bindPhotos(photos);drawAlbum()
};
$('#reset').onclick=()=>{if(photos!==presets)photos.forEach(o=>URL.revokeObjectURL(o.url));photos=presets;deck=[];seen=-1;bindPhotos(photos);drawAlbum()};
function showMedia(node,label,toy){
 cancelWaveExit();
 const wasHidden=viewer.hidden;
 album.hidden=true;viewer.hidden=false;$('#night').inert=true;
 viewer.classList.toggle('charm',toy);art.replaceChildren(node);caption.textContent=label;
 more.textContent=toy?'下一个挂件':'换一张';more.hidden=!toy&&photos.length===1;
 if(wasHidden)viewer.querySelector('.close').focus({preventScroll:true});
 if(!toy)startPhotoMagic(!wasHidden && handOn);
 else if(!reduce)$('#frame').animate([{transform:'translateY(14vh) rotate(9deg) scale(.36)',opacity:.1},{transform:'translateY(-1vh) rotate(-3deg) scale(1.025)',opacity:1},{transform:'none'}],{duration:handOn?210:540,easing:'cubic-bezier(.17,.7,.29,1)'});
 if(!track.paused && bell?.state==='running') photoChime()
}
// Keep just the next full-resolution image ready while viewing the current one.
let upcomingPhoto = null;
function prepareNextPhoto(){
 const nextPhoto = photos[deck[deck.length - 1]];
 if(!handOn || !nextPhoto || photos !== presets){
  upcomingPhoto = null;
  return;
 }
 if(upcomingPhoto && upcomingPhoto.photo === nextPhoto)return;
 const image = new Image();
 image.fetchPriority = 'low';
 image.src = nextPhoto.url;
 upcomingPhoto = {photo:nextPhoto, image};
 if(image.decode)image.decode().catch(()=>{});
}
function showPhoto(i){
 const photo = photos[i];
 seen = i;
 selected = null;
 const prepared = upcomingPhoto && upcomingPhoto.photo === photo;
 const full = prepared ? upcomingPhoto.image : new Image();
 full.alt = photo.title;
 full.fetchPriority = 'high';
 if(!prepared || (full.complete && !full.naturalWidth))full.src = photo.url;
 let image = full;
 if(photo.mini && !full.complete && handOn){
  const preview = new Image();
  preview.alt = photo.title;
  preview.src = photo.mini;
  image = preview;
  full.onload = ()=>{
   if(preview.parentNode === art)art.replaceChild(full,preview);
  };
 }
 deck = deck.filter(j=>j!==i);
 showMedia(image,photo.title,false);
 prepareNextPhoto();
}
function pickPhoto(){
 if(!deck.length){
  deck=photos.map((_,i)=>i);
  for(let k=deck.length-1;k>0;k--){let j=Math.floor(Math.random()*(k+1));[deck[j],deck[k]]=[deck[k],deck[j]]}
  if(deck.length>1&&deck.at(-1)===seen)deck.unshift(deck.pop())
 }
 showPhoto(deck.pop())
}
function showToy(q){if(q.img){selected=q;showMedia(q.img,q.name,true)}}
function next(d=1){
 if(selected)showToy(toys[(selected.i+d+toys.length)%toys.length]);
 else if(d===1)pickPhoto();else showPhoto((seen+photos.length-1)%photos.length)
}
more.onclick=()=>next();
$('#replay').onclick=replay;
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'){if(!album.hidden||!viewer.hidden)closeOverlay();else if(handOn)off();return}
 if(!album.hidden)return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){let d=e.key==='ArrowLeft'?-1:1;if(!viewer.hidden)next(d);else {spin=0;target+=d*.42}}
 if((e.key==='Enter'||e.key===' ')&&e.target===canvas){e.preventDefault();if(viewer.hidden)pickPhoto()}
});
const full=$('#full');
if(!document.fullscreenEnabled&&!document.webkitFullscreenEnabled)full.hidden=true;
full.onclick=async()=>{
 try {
 if(document.fullscreenElement||document.webkitFullscreenElement)await(document.exitFullscreen||document.webkitExitFullscreen).call(document);
 else{const root=document.documentElement;await(root.requestFullscreen||root.webkitRequestFullscreen).call(root)}
 }catch{notice('请在浏览器中单独打开网页以使用全屏')}
};
document.onfullscreenchange=()=>{let label=document.fullscreenElement?'退出全屏':'全屏';full.title=label;full.setAttribute('aria-label',label)};
const handBtn=$('#gesture'),handbox=$('#handbox'),hint=$('#status');
// Keep the tracker's video source detached from the page.
const video=document.createElement('video');
video.muted=true;
video.playsInline=true;
video.disablePictureInPicture=true;
let handOn=false,epoch=0,trackerPromise,stream,raf;
let phase='正在加载手势…';
window.addEventListener('hands-progress',e=>{
 phase=e.detail;
 if(handOn&&stream)hint.textContent=phase
});
function prepareTracker(){
 if(!trackerPromise){
  phase='正在加载手势…';
  const task=trackerPromise=initHands();
  task.catch(()=>{if(trackerPromise===task)trackerPromise=null});
 }
 return trackerPromise
}
function warmHandsWhenVisible(){
 if(document.hidden || !navigator.mediaDevices?.getUserMedia)return;
 document.removeEventListener('visibilitychange',warmHandsWhenVisible);
 prepareTracker();
}
if(document.hidden)document.addEventListener('visibilitychange',warmHandsWhenVisible);
else warmHandsWhenVisible();
function toggleHand(active){
 handOn=active;setGestureRendering(active);handBtn.setAttribute('aria-pressed',active);handBtn.setAttribute('aria-label',active?'关闭手势':'开启手势');
 handbox.hidden=!active;
 handbox.classList.remove('tracking');
}
function off(){
 ++epoch;if(mobileDevice)clearTimeout(raf);else cancelAnimationFrame(raf);
 stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;toggleHand(false)
}
handbox.querySelector('button').onclick=off;
handBtn.onclick=async()=>{
 if(handOn){off();return}
 if(!navigator.mediaDevices?.getUserMedia){notice('请在浏览器中打开网页并允许相机访问，也可以点树顶星星抽照片');return}
 let id=++epoch;
 toggleHand(true);hint.textContent='请允许使用相机';
 let stage='camera';
 try{
  const early=prepareTracker();
  const cam=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:mobileDevice?352:640},height:{ideal:mobileDevice?264:480},frameRate:mobileDevice?{ideal:24,max:30}:{ideal:30}},audio:false});
  if(id!==epoch){cam.getTracks().forEach(t=>t.stop());return}
  stream=cam;video.srcObject=stream;await video.play();if(id!==epoch)return;
  stream.getVideoTracks()[0].onended=()=>{if(epoch===id)off()};
  hint.textContent=phase;stage='tracking';
  const tracker=await early;if(id!==epoch)return;
  tracker.reset();hint.textContent='请露出整只手';
  const pinch=new Pinch(),gestures=new PhotoGestures();let prevT=-1,prevVideo=-1;
  function schedule(){
   if(!mobileDevice){raf=requestAnimationFrame(frame);return}
   const gap=album.hidden?(tracker.inWorker?33:65):150;
   const delay=Math.max(2,gap-(performance.now()-prevT));
   raf=setTimeout(()=>frame(performance.now()),delay)
  }
  async function frame(now){
   if(epoch!==id)return;
   const interval=mobileDevice?0:30;
   if(album.hidden&&video.readyState>=2&&prevVideo!==video.currentTime&&now-prevT>=interval){
    prevT=now;prevVideo=video.currentTime;
    try{
     const pts=await tracker.read(video);if(id!==epoch)return;
     now=performance.now();
     const w=video.videoWidth,h=video.videoHeight;
     const blocked = !album.hidden || drag || leaving;
     // Track releases during exits, but only consume a pinch on the tree.
     const fire = pinch.sample(pts,w,h,now,viewer.hidden && !blocked);
     if(blocked || viewer.hidden){
      gestures.reset();
      if(fire)pickPhoto();
     }else{
      const direction=gestures.sample(pts,w,h,now);
      if(direction)waveExit(direction);
     }
     handbox.classList.toggle('tracking',!!pts&&!pinch.tooSmall);
     const text=!album.hidden?'先关闭照片集':leaving?'返回圣诞树':
      pinch.tooSmall?'手再靠近一点':!viewer.hidden?'左右挥手返回':
      !pts?'请露出整只手':'捏合抽一张照片';
     if(hint.textContent!==text)hint.textContent=text;
    }catch{if(epoch!==id)return;off();trackerPromise=null;notice('手势识别暂停了，请重新开启或点树顶星星抽照片');return}
   }
   schedule()
  }
  schedule()
 }catch(err){
  if(epoch!==id)return;
  off();
  if(stage==='tracking'){trackerPromise=null;notice('手势模型加载失败，请重试或点树顶星星抽照片')}
  else notice(err.name==='NotAllowedError'?'未获得相机权限，请在浏览器中允许访问。也可以点树顶星星抽照片。':'未能打开相机，可以点树顶星星抽照片。')
 }
};
window.addEventListener('pagehide',off);document.addEventListener('visibilitychange',()=>{if(document.hidden&&handOn)off()});

