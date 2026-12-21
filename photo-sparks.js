'use strict';
const photoSparks = $('#photo-sparks');
let sparkRequest, photoEntrance;

function stopPhotoMagic(){
 cancelAnimationFrame(sparkRequest);
 photoEntrance?.cancel();
 photoSparks.hidden = true;
}

function startPhotoMagic(switching){
 stopPhotoMagic();
 if(reduce) return;
 const frame = $('#frame');
 if(switching){
  photoEntrance = frame.animate([
   {transform:'scale(.96)',opacity:.7},
   {transform:getComputedStyle(frame).transform,opacity:1}
  ],{duration:135,easing:'ease-out'});
  return;
 }
 const sourceY = Y + S * 406;
 const bounds = frame.getBoundingClientRect();
 const offset = sourceY - (bounds.top + bounds.height/2);
 const from = 'translateY('+offset+'px) scale(.025) rotate(13deg)';
 const settledTransform = getComputedStyle(frame).transform;
 photoEntrance = frame.animate([
  {transform:from,opacity:0,easing:'cubic-bezier(.22,.72,.28,1)'},
  {transform:'translateY(-5px) scale(1.02) rotate(-3deg)',opacity:1,offset:.78},
  {transform:settledTransform,opacity:1}
 ],{delay:handOn?0:145,duration:handOn?245:615,fill:'backwards'});

 const g = photoSparks.getContext('2d');
 const density = min(D,1.5);
 photoSparks.width = W*density;
 photoSparks.height = H*density;
 photoSparks.hidden = false;
 g.scale(density,density);
 g.globalCompositeOperation = 'lighter';
 const start = performance.now();
 const scale = min(W/540,H/840,1.5);
 const sparks = Array.from({length:mobileDevice?Math.round((gestureRendering?90:150)*phoneQuality):390},(_,i)=>({
  angle:i*2.39996, radius:.68+Math.random()*.52,
  delay:Math.random()*.23, life:1.05+Math.random()*.83,
  size:.6+Math.random()**3*2.1, warm:i%9===0
 }));
 let lastDraw=0;
 function paint(now){
  if(mobileDevice&&now-lastDraw<31){sparkRequest=requestAnimationFrame(paint);return}
  lastDraw=now;
  const seconds = (now-start)/1000;
  g.clearRect(0,0,photoSparks.width/density,photoSparks.height/density);
  if(seconds>2.12){photoSparks.hidden=true;return}
  const flash = 1-smooth((seconds-.1)/.38);
  glow(g,cold,X,sourceY,170*scale,flash);
  glow(g,ice,X,sourceY,205*scale,flash,9*scale);
  glint(g,X,sourceY,35*scale,flash);
  // A single point opens into curling trails, then the last flecks drift down.
  const rx = min(W*.56,max(frame.offsetWidth*.77,220*scale));
  const ry = min(H*.49,max(frame.offsetHeight*.62,260*scale));
  for(const p of sparks){
   const age = seconds-p.delay;
   if(age<=0 || age>=p.life)continue;
   const progress = age/p.life;
   const reach = (1-(1-progress)**4)*p.radius;
   const angle = p.angle-reach*.86;
   const x = X+rx*reach*cos(angle);
   const y = sourceY+ry*reach*sin(angle)-scale*(125*reach-92*progress**2);
   const light = (1-smooth((progress-.42)/.58))*(.68+.32*sin(17*age+p.angle));
   const r = p.size*scale;
   glow(g,p.warm?honey:cold,x,y,6*r,light*.72);
   if(p.size>2.15)glint(g,x,y,3.3*r,light,p.warm);
   else dot(g,x,y,r,p.warm?lightColor('#ffe5a9'):lightColor('#e8f8ff'),light);
  }
  sparkRequest = requestAnimationFrame(paint);
 }
 sparkRequest = requestAnimationFrame(paint);
}
