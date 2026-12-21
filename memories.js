'use strict';
// Azimuth in degrees, height down the crown, photo tilt, frame height.
// Each band has a pair of photos facing opposite sides of the tree.
const memorySpots=[
 [-57,.354,-.13,86],[110,.350,.11,85],[59,.489,.105,88],[-130,.506,-.105,87],
 [-11,.651,-.078,89],[171,.715,.12,90],[63,.873,-.115,92],[-84,.883,.11,91]
];
let memories=[],waitingPhotos=[];
// Cache a sharp miniature for the rotating frame, leaving the original for the viewer.
function loadMiniature(q,item){
 q.thumb=null;
 const photo=new Image();photo.fetchPriority='low';
 q.item=item;
 q.i=item.i;
 photo.onload=()=>{
  if(q.item!==item)return;
  if(item.mini){q.thumb=photo;return}
  const thumb=buffer(196,232),g=thumb.getContext('2d');
  const [focus,zoom,brightness]=item.framing||[.50,1,1];
  const k=min(photo.naturalWidth/196,photo.naturalHeight/232)/zoom;
  const w=k*196,h=k*232,y=min(photo.naturalHeight-h,max(0,photo.naturalHeight*focus-h/2));
  g.imageSmoothingQuality='high';
  g.filter='brightness('+brightness+')';
  g.drawImage(photo,(photo.naturalWidth-w)/2,y,w,h,0,0,196,232);
  q.thumb=thumb;
 };
 photo.src=item.mini||item.url;
}
function bindPhotos(collection){
 // Interleave the top and bottom slots even for short albums.
 const slots=[0,5,6,3,4,1,7,2];
 const framing=[[.67,1,1.08],[.49,1,1.12],[.614,1.35,1.54],[.56,1,1],[.62,1,1.76],[.55,1,1.05],[.49,1,1.14],[.55,1,1]];
 const curated=collection===presets;
 const items=collection.map((photo,i)=>({...photo,i,framing:curated?(photo.framing||framing[i]):null}));
 const mounted=curated?items:items.slice(0,slots.length);
 memories=mounted.map((item,i)=>{
  const [degrees,t,tilt,frameHeight]=item.spot||memorySpots[slots[i]];
  const height=curated&&!item.spot?frameHeight*.755:frameHeight;
  const q={t,tilt,height,a:degrees*PI/180,card:true,hover:0,behind:true};
  loadMiniature(q,item);return q;
 });
 waitingPhotos=items.slice(mounted.length);
}
function turnPhoto(q,z){
 // Bring the rest of a large album into the rotation only when a slot is hidden.
 if(!waitingPhotos.length)return;
 if(z>0)q.behind=false;
 if(z>-.72||q.behind)return;
 q.behind=true;
 const next=waitingPhotos.shift();
 waitingPhotos.push(q.item);
 loadMiniature(q,next);
}
function drawMemory(g,q,w,h,alpha){
 g.globalAlpha=alpha;g.fillStyle='#fff8ea';g.shadowBlur=11*D*S;g.shadowColor='#020d2d';g.shadowOffsetY=4*D*S;
 g.fillRect(-w/2,-h/2,w,h);g.shadowBlur=0;g.shadowOffsetY=0;
 const tw=w-.084*h,th=.827*h;
 g.drawImage(q.thumb,-tw*.5,-h*.458,tw,th);
 dot(g,0,-h/2,h*.039,'#e4bd68',alpha);
}
