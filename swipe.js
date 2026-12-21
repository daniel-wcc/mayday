'use strict';
// Photo gestures are separate from the renderer. No camera position controls rotation.
class PhotoGestures {
 constructor(){this.reset()}
 reset(){
  this.trail=[];this.last=-Infinity;
 }
 sample(pts,w,h,now){
  if(!pts||!w||!h)return;
  const distance=(a,b)=>Math.hypot((pts[a].x-pts[b].x)*w,(pts[a].y-pts[b].y)*h);
  const palm=Math.max(distance(5,17),.82*distance(0,9));
  if(!(palm>.04*w))return;
  // Keep a short tracking dropout, but never join two separate appearances.
  if(now-this.last>240)this.trail=[];
  this.last=now;
  // Ignore a held pinch. A relaxed palm or a sideways wrist flick is enough.
  if(distance(4,8)<.36*palm){this.trail=[];return}
  const knuckles=[5,9,13,17,6,10,14,18];
  const avg=key=>knuckles.reduce((sum,i)=>sum+pts[i][key],0)/knuckles.length;
  const p={x:1-avg('x'),y:avg('y'),t:now};
  this.trail=this.trail.filter(q=>now-q.t<=335);
  const last=this.trail[this.trail.length-1];
  if(last&&Math.abs(last.x-p.x)>.31)this.trail=[];
  const threshold=typeof mobileDevice!=="undefined"&&mobileDevice?Math.min(.078,Math.max(.045,.4*palm/w)):Math.min(.09,Math.max(.055,.48*palm/w));
  for(const q of this.trail){
   const dx=p.x-q.x;
   const dy=(p.y-q.y)*h/w;
   if(now-q.t>=25&&Math.abs(dx)>=threshold&&Math.abs(dx)>Math.abs(dy)){
    this.trail=[];return Math.sign(dx)
   }
  }
  this.trail.push(p)
 }
}
