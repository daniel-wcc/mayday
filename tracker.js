'use strict';
// A CSS-sized video can have width/height attributes of zero even while playing.
// Use a real raster as input to the detector, which indexes by .width and .height.
function handInput(){
 const frame=document.createElement('canvas');
 const ctx=frame.getContext('2d',{willReadFrequently:true,alpha:false});
 return source=>{
  const w=source.videoWidth??source.naturalWidth??source.width;
  const h=source.videoHeight??source.naturalHeight??source.height;
  if(!(w>0&&h>0))return null;
  const scale=Math.min(1,(mobileDevice?288:640)/Math.max(w,h));
  const fw=Math.max(1,Math.round(w*scale)),fh=Math.max(1,Math.round(h*scale));
  if(frame.width!==fw||frame.height!==fh){frame.width=fw;frame.height=fh}
  ctx.drawImage(source,0,0,fw,fh);
  return frame
 }
}
async function initHandsOnMain(){
 const url=s=>new URL('./vision/'+s,document.baseURI).href;
 function load(name){
  return new Promise((ok,fail)=>{
   const tag=document.createElement('script');tag.src=url(name);tag.onload=ok;tag.onerror=fail;document.head.append(tag)
  })
 }
 if(!window.tf)await load('tf.js');
 if(!tf.wasm)await load('wasm.js');
 if(!window.handPoseDetection)await load('detect.js');
 tf.wasm.setWasmPaths(url(''));tf.wasm.setThreadsCount(1);
 try{if(!await tf.setBackend('wasm'))throw Error('wasm')}catch{await tf.setBackend('cpu')}
 await tf.ready();
 const detector=await handPoseDetection.createDetector(handPoseDetection.SupportedModels.MediaPipeHands,{
  runtime:'tfjs',modelType:'lite',maxHands:1,detectorModelUrl:url('detector/model.json'),landmarkModelUrl:url('landmark/model.json')
 });
 const raster=handInput();
 let width=0,height=0;
 return {reset:()=>detector.reset(),async read(source){
  const frame=raster(source);
  if(!frame)return;
  if(frame.width!==width||frame.height!==height){
   width=frame.width;height=frame.height;detector.reset()
  }
  const hands=await detector.estimateHands(frame,{flipHorizontal:false});
  const pts=hands[0]?.keypoints;
  if(pts?.length!==21||!pts.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y))){
   if(pts)detector.reset();
   return
  }
  return pts.map(p=>({x:p.x/width,y:p.y/height}));
 }}
}

// Transfer one small frame at a time; fall back to the original local detector.
function initHandsWorker(){
 return new Promise((resolve,reject)=>{
  const worker=new Worker(new URL('hand-worker.js?v=quick6',document.baseURI));
  const raster=handInput();let sequence=0,waiting=null,ready=false,failed=false;
  const timer=setTimeout(()=>fail(Error('worker initialization timed out')),30000);
  function fail(err){
   if(failed)return;failed=true;clearTimeout(timer);worker.terminate();
   if(waiting){clearTimeout(waiting.timeout);waiting.reject(err);waiting=null}
   if(!ready)reject(err);
  }
  worker.onerror=e=>fail(Error(e.message||'hand worker unavailable'));
  worker.onmessage=e=>{
   const m=e.data;
   if(m.type==='progress'){window.dispatchEvent(new CustomEvent('hands-progress',{detail:m.text}));return}
   if(m.type==='error'){fail(Error(m.message));return}
   if(m.type==='ready'){
    clearTimeout(timer);ready=true;
    resolve({inWorker:true,reset(){if(!failed)worker.postMessage({type:'reset'})},read(source){
     if(failed)return Promise.reject(Error('hand worker stopped'));
     if(waiting)return Promise.resolve(null);
     const frame=raster(source);if(!frame)return Promise.resolve(null);
     const data=frame.getContext('2d').getImageData(0,0,frame.width,frame.height);
     const id=++sequence;
     return new Promise((ok,no)=>{
      waiting={id,resolve:ok,reject:no,timeout:setTimeout(()=>fail(Error('hand inference timed out')),8000)};
      try{worker.postMessage({type:'frame',id,width:frame.width,height:frame.height,pixels:data.data.buffer},[data.data.buffer])}catch(err){fail(err)}
     });
    }});return
   }
   if(m.type==='result'&&waiting?.id===m.id){const p=waiting;waiting=null;clearTimeout(p.timeout);p.resolve(m.points)}
  };
  worker.postMessage({type:'init'});
 });
}
async function initHands(){
 if(typeof Worker!=='undefined'){
  try{
   let active=await initHandsWorker();
   return {get inWorker(){return !!active.inWorker},reset(){active.reset()},async read(source){
    try{return await active.read(source)}catch(err){
     if(!active.inWorker)throw err;
     console.warn('Hand worker runtime fallback:',err);active=await initHandsOnMain();active.reset();return active.read(source);
    }
   }};
  }catch(err){console.warn('Hand worker fallback:',err)}
 }
 return initHandsOnMain();
}
