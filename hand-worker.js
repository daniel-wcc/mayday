'use strict';
const base=new URL('./vision/',self.location.href),url=s=>new URL(s,base).href;
let detector,width=0,height=0,rgb;
async function initialize(){
 // Fetch both graphs and weights while the JS runtime and WASM start.
 const nativeFetch=self.fetch.bind(self),pending=new Map();
 for(const model of ['detector','landmark']){
  for(const path of ['model.json','group1-shard1of1.bin']){
   const key=url(model+'/'+path);
   pending.set(key,nativeFetch(key,{cache:'force-cache'}).then(r=>r.ok?r:null,()=>null));
  }
 }
 self.fetch=async(resource,opts)=>{
  const key=typeof resource==='string'?resource:resource.url;
  if(pending.has(key)){
   const task=pending.get(key);pending.delete(key);
   const response=await task;if(response)return response;
  }
  return nativeFetch(resource,opts)
 };
 importScripts(url('tf.js'),url('wasm.js'),url('detect.js'));
 tf.wasm.setWasmPaths(url(''));tf.wasm.setThreadsCount(1);
 try{if(!await tf.setBackend('wasm'))throw Error('wasm')}catch{await tf.setBackend('cpu')}
 await tf.ready();
 self.postMessage({type:'progress',text:'正在准备手势模型…'});
 detector=await handPoseDetection.createDetector(handPoseDetection.SupportedModels.MediaPipeHands,{runtime:'tfjs',modelType:'lite',maxHands:1,detectorModelUrl:url('detector/model.json'),landmarkModelUrl:url('landmark/model.json')});
 self.fetch=nativeFetch;pending.clear();
 self.postMessage({type:'progress',text:'正在启动识别…'});
 const blank=tf.zeros([240,320,3],'int32');try{await detector.estimateHands(blank,{flipHorizontal:false})}finally{blank.dispose();detector.reset()}
 self.postMessage({type:'ready'});
}
let chain=Promise.resolve();
self.onmessage=e=>{const m=e.data;chain=chain.then(async()=>{
 if(m.type==='init'){await initialize();return}
 if(m.type==='reset'){detector.reset();width=height=0;return}
 if(m.type!=='frame')return;
 if(width!==m.width||height!==m.height){width=m.width;height=m.height;detector.reset()}
 const rgba=new Uint8ClampedArray(m.pixels);if(rgb?.length!==width*height*3)rgb=new Int32Array(width*height*3);
 for(let i=0,j=0;i<rgba.length;i+=4){rgb[j++]=rgba[i];rgb[j++]=rgba[i+1];rgb[j++]=rgba[i+2]}
 const input=tf.tensor3d(rgb,[height,width,3],'int32');
 try{const hands=await detector.estimateHands(input,{flipHorizontal:false});const pts=hands[0]?.keypoints;
 const result=pts?.length===21&&pts.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y))?pts.map(p=>({x:p.x/width,y:p.y/height})):null;
 if(pts&&!result)detector.reset();self.postMessage({type:'result',id:m.id,points:result});}finally{input.dispose()}
 }).catch(err=>self.postMessage({type:'error',id:m.id,message:String(err?.message||err)}));};
