'use strict';
// Hysteresis ensures that pinching once draws once, regardless of how long it is held.
class Pinch {
 constructor(){this.locked=false;this.count=0;this.release=0;this.last=-Infinity}
 sample(points,width,height,now,canDraw=true){
  this.tooSmall=false;this.gap=0;
  if(!points||!width||!height){this.count=this.release=0;return false}
  const distance=(a,b)=>Math.hypot((points[a].x-points[b].x)*width,(points[a].y-points[b].y)*height);
  const palm=Math.max(distance(5,17),.82*distance(0,9));
  if(!Number.isFinite(palm)||palm<.04*width){this.tooSmall=true;this.count=this.release=0;return false}
  const gap=this.gap=distance(4,8)/palm;
  if(gap>.57){this.count=0;if(gap>.75 || ++this.release>=2)this.locked=false}
  else{
   this.release=0;
   if(gap<.36&&!this.locked&&now-this.last>=230){
    if(++this.count>=2 && canDraw){this.locked=true;this.count=0;this.last=now;return true}
   }else this.count=0
  }
  return false
 }
}
