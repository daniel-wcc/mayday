'use strict';
const $=q=>document.querySelector(q), canvas=$('#tree'), ctx=canvas.getContext('2d');
const {sin,cos,PI,pow,abs,min,max,sqrt}=Math,TAU=2*PI;
// Touch devices use fewer expensive glow layers while keeping all ornaments.
const mobileDevice=matchMedia('(pointer: coarse)').matches||Math.min(screen.width,screen.height)<600;
const ornaments=mobileDevice?$('#ornaments'):null;
const ornamentContext=ornaments?.getContext('2d');
let ornamentTop=0,ornamentScale=1;
let lastPaint=0;
let gestureRendering=false;
let modalPainted=false;
function setGestureRendering(active){
 gestureRendering=mobileDevice&&active;
 if(gestureRendering)phoneQuality=Math.min(phoneQuality,.70);
 else{qualitySampleStart=0;slowFrames=0}
}
let phoneQuality=1, slowFrames=0, qualitySampleStart=0;
function samplePhoneFrames(now,gap){
 if(!qualitySampleStart||gap>400){
  qualitySampleStart=now;
  slowFrames=0;
  return;
 }
 if(gap>(gestureRendering?65:44))slowFrames++;
 if(now-qualitySampleStart<1400)return;
 if(slowFrames>=8)phoneQuality=max(.42,phoneQuality-.19);
 else if(slowFrames<=1&&now-born>INTRO_MS+ASCENT_MS)phoneQuality=min(gestureRendering?.70:1,phoneQuality+.06);
 qualitySampleStart=now;
 slowFrames=0;
}
let seed=5525;
function random(){return ((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
function jitter(){return random()+random()+random()-1.5}
function sat(t){return max(0,min(1,t))}
function smooth(t){t=sat(t);return t*t*(3-2*t)}
function buffer(w,h=w){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
function glowTexture(rgb){
 const c=buffer(120),g=c.getContext('2d'),l=g.createRadialGradient(60,60,0,60,60,60);
 for(let [t,a] of [[0,1],[.075,.83],[.19,.43],[.37,.19],[.66,.049],[1,0]])l.addColorStop(t,'rgba('+rgb+','+a+')');
 g.fillStyle=l;g.fillRect(0,0,120,120);return c
}
let cold=glowTexture(lightRGB('135,201,255')),ice=glowTexture(lightRGB('215,243,255')),honey=glowTexture(lightRGB('255,175,68')),sun=glowTexture(lightRGB('255,227,166'));
function glow(g,tex,x,y,r,a=1,ry=r){g.globalAlpha=sat(a);g.drawImage(tex,x-r,y-ry,2*r,2*ry);g.globalAlpha=1}
function glint(g,x,y,r,a=1,warm=false){
 glow(g,warm?honey:cold,x,y,r*1.42,.49*a);
 g.fillStyle=warm?lightColor('#fff1c2'):lightColor('#f1fcff');g.globalAlpha=sat(a);
 g.beginPath();g.moveTo(x,y-r);g.quadraticCurveTo(x+r*.06,y-r*.06,x+.72*r,y);
 g.quadraticCurveTo(x+.06*r,y+r*.06,x,y+r);g.quadraticCurveTo(x-r*.06,y+r*.06,x-.72*r,y);g.quadraticCurveTo(x-.06*r,y-r*.06,x,y-r);g.fill();g.globalAlpha=1;
}
function dot(g,x,y,r,col,a=1){g.fillStyle=col;g.globalAlpha=sat(a);g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.globalAlpha=1}
function star(g,x,y,r,time){
 g.save();g.translate(x,y);g.globalCompositeOperation='lighter';
 glow(g,honey,0,0,r*4,.45);glow(g,sun,0,0,r*2.1,.56);
 glow(g,sun,0,0,r*5,.62,r*.092);glow(g,sun,0,0,r*.055,.61,r*2.55);
 for(let i=0;i<14;i++){g.rotate(PI/7);glow(g,sun,0,0,r*(1.4+.73*sin(i*37+time)),.37,r*.021)}
 g.globalCompositeOperation='source-over';g.rotate(.055*sin(time*1.5));
 let p=Array.from({length:10},(_,i)=>[r*sin(i*PI/5)*(i%2?.464:1),-r*cos(i*PI/5)*(i%2?.464:1)]);
 for(let i=0;i<10;i++){let c=g.createLinearGradient(0,0,...p[i-i%2]);c.addColorStop(0,lightColor('#fffffa'));c.addColorStop(.61,i%2?lightColor('#ffeb96'):lightColor('#fffcec'));c.addColorStop(1,i%2?lightColor('#f4a843'):lightColor('#ffdc79'));
 g.beginPath();g.moveTo(0,0);g.lineTo(...p[i]);g.lineTo(...p[(i+1)%10]);g.closePath();g.fillStyle=c;g.fill();g.strokeStyle=lightColor('#ffedbc');g.lineWidth=1;g.stroke()}
 glow(g,sun,0,0,r*.66,.7);g.restore()
}
// Camera-facing ornament textures, keyed from the front views of the actual toys.
// Positions share a cylindrical coordinate system with the photographs.
const toys=[
 ['bubu','卜卜',-12,.166,102],['ashin','阿信',26,.310,101],['rabbit','兔子',-145,.342,99],
 ['monster','怪兽',14,.787,94],['elephant','大象',-10,.480,95],['masa','玛莎',-34,.851,98],
 ['blue','蓝卜',157,.203,99],['banana','香蕉哥',-132,.671,94],
 ['ming','冠佑',-68,.538,102],['rose','玫瑰',116,.819,93],['stone','石头',-138,.863,104],
 ['orb1','橙色星球',-75,.697,65],['orb2','黄色星球',112,.640,67],['orb3','绿色星球',135,.529,70],
 ['orb4','蓝色星球',168,.890,70],['orb5','粉色星球',48,.676,70]
].map(([id,name,degrees,t,height],i)=>({id,name,a:degrees*PI/180,t,height,i,tilt:(random()-.5)*.16,hover:0}));
async function loadToy(q){
 const img=new Image();img.fetchPriority='low';img.src='art/toys/'+q.id+'.webp';await img.decode();
 let w=img.width,h=img.height,c=buffer(w,h),g=c.getContext('2d');if(q.id.startsWith('orb')){
  g.beginPath();g.arc(w*.5,h*.5,w*.49,0,TAU);g.clip();g.drawImage(img,0,0);
  q.img=c;return;
 }
 g.drawImage(img,0,0);
 const im=g.getImageData(0,0,w,h),d=im.data,alpha=new Uint8Array(w*h);
 const member=['ming','masa','stone','monster','ashin'].includes(q.id);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 let k=y*w+x,i=k*4,r=d[i],b=d[i+2],v=d[i+1],l=(r+v+b)/3,ch=max(r,b,v)-min(r,b,v),f=y/h;
 let a=0;
 if(member)a=max((202-l)/11,(ch-12)/12);
 else if(q.id==='bubu') a=f>.92?(ch-48)/18:max((ch-39)/18,(117-l)/20);
 else if(q.id==='blue')a=max((b-r-5)/21,(115-l)/21);
 else if(q.id==='rabbit')a=f>.87?max((ch-20)/9,(185-l)/18):(250-l)/7;
 else if(q.id==='elephant')a=f>.85?max((ch-11)/8,(236-l)/9):max((ch-14)/10,(245-l)/12);
 else a=max((ch-22)/15,(188-l)/18);
 alpha[k]=255*sat(a);
 }
 // Flood the surround only. Enclosed white irises and bright clothing remain opaque.
 const outside=new Uint8Array(w*h),queue=new Int32Array(w*h);let start=0,end=0;
 function visit(k){if(!outside[k]&&alpha[k]<228){outside[k]=1;queue[end++]=k}}
 for(let j=0;j<h;j++){visit(j*w);visit(j*w+w-1)}
 for(let j=0;j<w;j++){visit(j);visit((h-1)*w+j)}
 while(start<end){let j=queue[start++];if(j%w>0)visit(j-1);if(j%w<w-1)visit(j+1);if(j>=w)visit(j-w);if(j<w*h-w)visit(j+w)}
 for(let j=0;j<alpha.length;j++)if(outside[j])d[j*4+3]=alpha[j];
 g.putImageData(im,0,0);q.img=c;
}
const toyReady=Promise.allSettled(toys.map(loadToy));
let W,H,S,X,Y,D,side,sky,snowfield;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let skySeed=seed,skyPainted=false;
function size(){
 W=innerWidth;H=innerHeight;D=min(devicePixelRatio||1,mobileDevice?1:2);canvas.width=W*D;canvas.height=H*D;
 const mob=W<=H;X=W/2;
 let head=max(36,H*.095),foot=$('nav').getBoundingClientRect().top;
 let space=foot-head-max(15,.051*H);
 S=min(space/760,W/(mob?614:870));S=max(.23,S);Y=head+max(0,space-S*760)*.59;
 side=min(1,W/(S*865));
 if(ornamentContext){
  ornamentTop=max(0,Math.floor(Y-40*S));
  const height=min(H-ornamentTop,Math.ceil(795*S));
  ornamentScale=min(devicePixelRatio||1,2,sqrt(640000/max(1,W*height)));
  ornaments.style.top=ornamentTop+'px';
  ornaments.style.height=height+'px';
  ornaments.width=Math.ceil(W*ornamentScale);
  ornaments.height=Math.ceil(height*ornamentScale);
 }
 snowfield=null;
 paintSky();
}
function paintSky(){
 const keepSeed=seed;seed=skySeed;
 sky=buffer(canvas.width,canvas.height);let g=sky.getContext('2d');g.scale(D,D);
 for(let j=0;j<W*H/3850;j++){
 let x=random()*W,y=random()*.83*H,r=pow(random(),6)*1.13+.25;
 if(r>1.2)glow(g,ice,x,y,r*4,.19);
 dot(g,x,y,r*.8,j%9?lightColor('#deefff'):lightColor('#ffde98'),random()*.67+.16)}
 if(skyPainted)seed=keepSeed;else skyPainted=true;
}
size();
let resizeFrame;
window.addEventListener('resize',()=>{
 cancelAnimationFrame(resizeFrame);
 resizeFrame=requestAnimationFrame(size);
});
document.fonts.ready.then(()=>{if(!mobileDevice)size()});
const stars=Array.from({length:14},(_,i)=>({x:random(),y:random()*.585,r:1.4+random()**3*8,k:random()*40}));
const flakes=Array.from({length:520},()=>({x:random(),y:random(),d:.18+random()**3,s:random()*60}));
const snowSource=["#91bbff", "#bbeeff", "#67b6f8", "#def5ff", "#ffefd3", "#aad8fa"],snowPalette=snowSource.map(lightColor);
const sparkles=[],lights=[];
const boughs=buffer(1640,1540),bg=boughs.getContext('2d');bg.scale(2,2);bg.translate(410,25);
const radius=t=>345*t**.96+2;
function scatter(x,y,r,col,opacity){
 bg.fillStyle=col;bg.globalAlpha=sat(opacity);
 bg.fillRect(x-r/2,y-r/2,r,r);
}
function fir(){
 bg.save();bg.setTransform(1,0,0,1,0,0);bg.clearRect(0,0,boughs.width,boughs.height);bg.restore();
 bg.globalCompositeOperation='source-over';
 for(let i=0;i<105;i++){
 let t=i/105,rad=radius(t);
 let l=bg.createRadialGradient(0,0,0,0,0,1);l.addColorStop(0,lightColor('#06142ace'));l.addColorStop(.64,lightColor('#0d2c52a0'));l.addColorStop(1,lightColor('#113e6400'));
 bg.save();bg.translate(0,t*665+28);bg.scale(rad*1.08,24+32*t);bg.fillStyle=l;bg.fillRect(-1,-1,2,2);bg.restore()}
 bg.globalCompositeOperation='lighter';
 // Needle sprays in tiers, with irregular radial offsets and upturned tips.
 for(let layer=0;layer<16;layer++){
 let t=(layer+1)/16;
 const count=Math.floor((18+31*t)*(mobileDevice?.62:1));
 for(let k=0;k<count;k++){
 let a=(k+random()*.9)*TAU/count,depth=cos(a),rad=radius(t)*(.83+random()*.22),
 y0=680*t+depth*t*30+jitter()*23,dir=sin(a),yd=38+30*t+random()*22;
 const b= (.25+.75*smooth(t*2.7))*(.35+(depth+1)*.39)*(.68+.58*random());
 for(let m=0;m<17;m++){
 let u=.21+m*.047,xx=dir*rad*u,yy=y0-yd*(1-u)**1.6+8*sin(u*4.3);
 let spread=10+(1-u)*26;
 if(m%3===0)glow(bg,cold,xx,yy,10+random()*24,.034*b);
 for(let z=0;z<(mobileDevice?6:11);z++){
 let off=random(),x=xx+jitter()*(spread+7),y=yy+(off-.5)*spread+jitter()*9;
 let sz=(.42+random()**3*1.55)*(.83+u*.3);
 scatter(x,y,sz,snowPalette[Math.floor(random()*6)],b*(.08+u**2*.54)*random());
 if(random()<.014)sparkles.push({x,y,depth:depth*rad*u,r:random()*2+.4,k:random()*50});
 }
 }
 if(depth>-.45){
 let x=dir*rad*.94,y=y0-8;
 glow(bg,ice,x,y,29,.115*smooth(t*3.9));glow(bg,cold,x,y,68,.061*smooth(t*4));
 for(let i=0;i<31;i++)scatter(x+jitter()*17,y+jitter()*8,random()*1.25+.47,lightColor('#ceedff'),random()*.74);
 }
 }}
 for(let i=0;i<(mobileDevice?7200:13200);i++){
 let t=random(),x=radius(t)*(random()*2-1)*1.04,y=681*t+16+jitter()*18;
 scatter(x,y,random()*1.53+.45,snowPalette[i%6],(.08+random()*.5)*(.18+.82*smooth(t*3)));
 if(i%22===0)lights.push({a:random()*TAU,t,b:random(),size:random()**2*2.1+.42,k:random()*45})
 }
 bg.globalAlpha=1;
}
const firSeed=seed;
fir();
// The ground is in screen space so the snow reaches the edges even in landscape.
// Only the glints are animated. Cache the grain, perspective and reflected light.
let azure=glowTexture(lightRGB('49,137,255'));
function scatterField(){
 let key=1225;
 const rand=()=>((key=Math.imul(key,1664525)+1013904223>>>0)/4294967296);
 const noise=()=>rand()+rand()+rand()-1.5;
 const foot=Y+S*753,top=Math.floor(foot-H*.121),h=H-top;
 const surface=buffer(canvas.width,Math.ceil(h*D)),g=surface.getContext('2d');
 const w=S*side,base=foot-top;
 g.scale(D,D);g.globalCompositeOperation='lighter';
 glow(g,ice,X,base+12*S,max(W*.78,480*w),.083,90*S);
 glow(g,cold,X,base,491*w,.24,57*S);
 glow(g,azure,X,base,196*w,.23,48*S);
 // Project soft drifts with smaller, denser grains near the vanishing line.
 const flicker=[],colors=[lightColor('#e5f2ff'),lightColor('#d7ecff'),lightColor('#cfdbff'),lightColor('#f7fbff'),lightColor('#aecfff'),lightColor('#e7f6ff')];
 const count=Math.round(mobileDevice?min(14400,W*h*.036+1600):min(41000,W*h*.062+2600));
 for(let i=0;i<count;i++){
  const x=rand()*W,depth=rand()**1.73;
  const y=h*depth,dx=(x-X)/w,dy=(y-base)/S;
  const a=smooth((depth-.045)*3.7);
  if(!a)continue;
  const d=Math.hypot(dx,dy*5.7);
  const ripple=.62+.18*sin(.054*d+.7*sin(dx*.046)+sin(dy*.11))+.12*sin(dx*.022+dy*.16);
  const brightness=(.13+.85*rand()**3)*a*ripple;
  const r=(.34+depth*1.06)*(.45+rand()**3*1.4);
  if(r>1.32||i%53===0)glow(g,i%9?ice:cold,x,y,r*4.7,brightness*.4,r*2.8);
  g.fillStyle=colors[i%6];g.globalAlpha=brightness;
  g.fillRect(x,y,r*1.4,r*.95);
  if(i%21===0)flicker.push({x,y:y+top,r:r+.38,k:rand()*TAU,speed:1+rand()*2,a});
 }
 // Loose broken arcs of light spread outward from the opening gift.
 for(let i=0;i<(mobileDevice?3100:7900);i++){
  const a=rand()*TAU,lane=i%6;
  const r=(95+lane*78+noise()*(lane%2?17:43)+14*sin(3*a+lane));
  const x=X+w*r*cos(a),y=base+S*(r*.134*sin(a)+noise()*4);
  const op=(.06+rand()**3*.61)*(.65+.35*sin(5*a+lane))*min(1,S+.42);
  g.globalAlpha=op;g.fillStyle=i%4?lightColor('#aad8fa'):lightColor('#d1edff');
  g.fillRect(x,y,rand()*1.6+.25,.5+rand()*.6);
  if(i%43===0)flicker.push({x,y:y+top,r:.6+rand()*.9,k:rand()*TAU,speed:1+rand()*2,a:1});
 }
 return {surface,top,h,foot,flicker}
}
function floorLights(g,age){
 const light=smooth((age-3.69)/1.81);
 if(!light)return;
 if(!snowfield)snowfield=scatterField();
 const {surface,top,h,foot,flicker}=snowfield;
 g.save();g.globalCompositeOperation='lighter';
 g.globalAlpha=light;g.drawImage(surface,0,top,W,h);g.globalAlpha=1;
 const bloom=light*(.84+.1*sin(time*2.1)+.06*sin(time*3));
 glow(g,ice,X,foot,215*S,.68*bloom,31*S);
 glow(g,cold,X,foot-S*6,105*S,.55*bloom,56*S);
 for(const p of flicker){
  const v=.5+.5*cos(p.k+p.speed*time);
  if(v<.71)continue;
  const op=v**8*light*p.a,r=p.r;
  if(r>1.35)glow(g,p.k>4?cold:ice,p.x,p.y,r*6,op*.54,r*3.4);
  if(r>1.91)glint(g,p.x,p.y,4*r,op*.77,p.k>4);
  else{
   g.fillStyle=p.k>4?lightColor('#ffeed7'):lightColor('#e8f5ff');g.globalAlpha=op*.9;
   g.fillRect(p.x,p.y,r*1.35,r*.98);
  }
 }
 g.restore()
}
// Drifting points travel on broad orbits. Attenuate the centre to protect faces.
const halo=Array.from({length:mobileDevice?1650:5800},(_,i)=>({
 phase:random()*TAU,alt:random(),band:random()**1.6,rate:.19+random()*.32,
 rise:.018+random()*.036,r:.46+random()**3*1.89,warm:i%3===0
}));
function atmosphere(g,lo){
 g.save();g.globalCompositeOperation='lighter';
 for(let i=0,count=Math.round(halo.length*phoneQuality);i<count;i++){
  const p=halo[i];
  const t=(1+p.alt-time*p.rise%1)%1;
  if(t<lo-.08)continue;
  const a=p.phase+time*p.rate+t*5.7,z=cos(a);
  const extent=375*t+47+(51+169*p.band)*sin(PI*t)**.64;
  const x=extent*sin(a),y=t*685+z*extent*.082;
  const edge=smooth((abs(x)-300*t-6)/76);
  const alpha=edge*smooth((t-lo+.08)*6)*smooth((1-t)*14)*(.6+.4*sin(a*3+p.phase+time*1.8));
  if(alpha<.055)continue;
  if(p.r>2.24)glint(g,x,y,4+4*alpha,alpha,p.warm);
  else{
   if(p.r>1.78)glow(g,p.warm?honey:cold,x,y,p.r*6,alpha*.65);
   g.fillStyle=p.warm?lightColor('#ffdb93'):lightColor('#bbe5ff');g.globalAlpha=alpha;g.fillRect(x,y,p.r,p.r)
  }
 }
 g.restore()
}
const INTRO_MS=6500, ASCENT_MS=7500, TRAIL_MS=1700, TOY_SCALE=.75;
// Retain the initial flight, then stretch the gathering and ascent separately.
// Keyframes at 4.1, 5.6 and 9.85 s mark the burst, the first tier and the star.
function openingTime(elapsed){
 const ms=elapsed+INTRO_MS;
 if(ms<=4100)return ms/1000;
 if(elapsed<0)return 4.1+1.5*(ms-4100)/(INTRO_MS-4100);
 return 5.6+4.25*elapsed/ASCENT_MS
}
let angle=0,target=0,drag=null,hover=null,time=0,born=performance.now(),last=born,reveal=0,spin=0;
const night=$('#night'), ROTATION_SECONDS=43;
const giftGate=$('#open-gift'), GIFT_HOLD_MS=500;
let giftWaiting=true,giftPainted=false,giftPaintScheduled=false,giftCanOpen=false;
function updateGiftGate(){
 if(!giftWaiting)return;
 const retry=giftAudioState==='error';
 giftCanOpen=giftPainted&&giftAudioState==='ready';
 const text=retry?'音乐加载失败，轻触重试':giftCanOpen?'轻触打开礼物':'加载中…';
 giftGate.disabled=!giftCanOpen&&!retry;
 giftGate.setAttribute('aria-busy',String(!giftCanOpen&&!retry));
 giftGate.setAttribute('aria-label',text);
 giftGate.dataset.state=retry?'retry':giftCanOpen?'ready':'loading';
 if(giftGate.firstElementChild.textContent!==text)giftGate.firstElementChild.textContent=text;
}
window.addEventListener('gift-audio-state',updateGiftGate);
updateGiftGate();
// The same canvas parcel is displayed closed until a trusted click.
function openGift(){
 if(!giftWaiting)return;
 if(giftAudioState==='error'){preloadGiftAudio();return}
 if(!giftCanOpen)return;
 openGiftMusic(); // directly within the button's activation, before animation or async work
 giftWaiting=false;
 giftGate.hidden=true;night.classList.remove('gift-waiting');
 born=performance.now()-(reduce?INTRO_MS+ASCENT_MS+TRAIL_MS+1:GIFT_HOLD_MS);
 last=performance.now();
 canvas.focus({preventScroll:true});
}
giftGate.addEventListener('click',openGift);
let starX,starY,ribbonStart=0;
function turnTree(dt,elapsed){
 // A modal blocks input to the tree, but the scene clock keeps advancing.
 if(night.inert){drag=null;hover=null;spin=0}
 if(!drag){
  target+=spin*dt;spin*=Math.exp(-4.8*dt);
  if(!reduce){
   const ease=smooth((elapsed-ASCENT_MS+400)/1550);
   target+=TAU/ROTATION_SECONDS*dt*ease;
  }
 }
 angle+=(target-angle)*(1-Math.exp(-14*dt));
}
function replay(){
 for(const item of [...toys,...memories])item.draw=null;
 starX=starY=undefined;ribbonStart=time;
 born=performance.now();angle=target=0;spin=0;reveal=0;hover=null}
function spiral(t,turn){
 // t falls from 1 to 0. Launch toward the left, then sweep across
 // the near side from left to right (counterclockwise, canvas y down).
 const a=(1-t)*TAU*5.25+turn,z=-cos(a),r=401*t**.94+2;
 return [-r*sin(a),t*690+z*r*.067,z]
}
function ascent(ms){
 const p=sat(ms/ASCENT_MS);
 return p+sin(PI*p)*.064;
}
const dust=Array.from({length:mobileDevice?640:2300},()=>[random(),jitter()*8,jitter()*6,random()**2*1.82+.38,random()*18]);
// Sample the star's recent trail in tree space, so replay and dragging stay aligned.
const motes=Array.from({length:370},(_,i)=>({
 offset:i/370,dx:jitter()*35,dy:jitter()*32,size:.6+random()**2*2.3,phase:random()*TAU
}));
function stardust(g,elapsed,turn){
 if(elapsed<0 || elapsed>ASCENT_MS+TRAIL_MS)return;
 g.save();g.globalCompositeOperation='lighter';
 for(const m of motes){
  const age=(elapsed/TRAIL_MS+m.offset)%1,release=elapsed-age*TRAIL_MS;
  if(release<0||release>ASCENT_MS)continue;
  const [x,y,z]=spiral(1-ascent(release),turn);
  const px=x+age*(m.dx+9*sin(m.phase+age*5)),py=y+m.dy*age+26*age**2;
  const a=(1-smooth(age))*(.78+.22*cos(10*age+m.phase))*(.83+.17*z);
  if(m.size>2.42)glint(g,px,py,2.5*m.size,a);
  else{
   if(m.size>1.8)glow(g,cold,px,py,8,a*.65);
   dot(g,px,py,m.size*.63,snowPalette[3],a);
  }
 }
 g.restore();
}
// Six moving trails follow tilted paths outside the branches. Each mote samples
// its own past position so a trail curves around the tree even as the tree turns.
const orbits=[
 {level:.26,phase:.28,amp:.084,reach:49,warm:true},
 {level:.545,phase:.28+TAU/3,amp:.086,reach:59,warm:false},
 {level:.829,phase:.28-TAU/3,amp:.086,reach:64,warm:true},
 // Smaller companions on wider arcs, between the original three paths.
 {level:.18,phase:.28+PI,amp:.055,reach:110,warm:false,small:true},
 {level:.405,phase:.28-PI/3,amp:.078,reach:126,warm:true,small:true},
 {level:.695,phase:.28+PI/3,amp:.069,reach:108,warm:false,small:true}
];
const tails=orbits.map(o=>{
 const count=mobileDevice?(o.small?66:110):(o.small?295:525);
 return Array.from({length:count},(_,i)=>({
 lag:(i/count)**1.05*3.4,dx:jitter()*36,dy:jitter()*35,r:.61+random()**2*1.99,phase:random()*TAU
}));
});
function orbitDust(g,lo,front){
 if(reduce)return;
 g.save();g.globalCompositeOperation='lighter';
 for(let i=0;i<orbits.length;i++){
  const o=orbits[i],tex=o.warm?honey:cold;
  const scale=o.small ? .68 : 1;
  const speed=o.small ? .89 : .66;
  const enter=smooth((o.level-lo-.015)*7)*(.72+.28*scale);
  if(!enter)continue;
  // A very fine luminous trail ties the individual sparks to their leading star.
  let previous=null;
  const segments=mobileDevice?Math.round(18+18*phoneQuality):62;
  for(let n=0;n<segments;n++){
   const age=n/segments,clock=time-age*1.45*scale,a=clock*speed+o.phase+.13*sin(.9*clock+1.8*i);
   const z=cos(a);
   if((z>0)!==front){previous=null;continue}
   const t=o.level+o.amp*sin(a+o.phase*.62)+.041*sin(clock*.55+2*i);
   const r=365*t**.94+o.reach,x=r*sin(a),y=687*t+z*r*.105;
   if(previous){
    g.beginPath();g.moveTo(...previous);g.lineTo(x,y);
    g.lineWidth=((1-age)*2+.26)*scale;g.lineCap='round';
    g.strokeStyle=o.warm?lightColor('#ffda83'):lightColor('#98eeff');g.globalAlpha=enter*.74*(1-age)**2;g.stroke();
    if(n%2===0)glow(g,tex,x,y,10,.46*enter*(1-age)**2);
   }
   previous=[x,y]
  }
  const tail=tails[i];
  const stride=mobileDevice&&phoneQuality<.7?2:1;
  for(let j=0;j<tail.length;j+=stride){
   const p=tail[j];
   const age=p.lag/3.4,clock=time-p.lag*scale,a=clock*speed+o.phase+.13*sin(.9*clock+1.8*i);
   const z=cos(a);
   if((z>0)!==front)continue;
   const t=o.level+o.amp*sin(a+o.phase*.62)+.041*sin(clock*.55+2*i);
   const spread=(.16+age*1.62)*scale;
   const r=365*t**.94+o.reach+spread*p.dx;
   const x=r*sin(a),y=687*t+z*r*.105+spread*(p.dy+sin(clock*3+p.phase)*5);
   const alpha=enter*(1-smooth(age))*(front?1:.7)*(.78+.22*sin(4*time+p.phase));
   if(!p.lag){
    glow(g,tex,x,y,46*scale,enter*.77);glow(g,o.warm?sun:ice,x,y,17*scale,enter*.83);
    glow(g,tex,x,y,46*scale,enter*.83,2.3);
    glint(g,x,y,(20+4*sin(time*3+i))*scale,enter,o.warm);
   }else{
    if(alpha<.022&&mobileDevice)continue;
    if(p.r>1.85)glow(g,tex,x,y,p.r*6*scale,alpha*.71);
    if(p.r>2.42)glint(g,x,y,7.8*scale,alpha,o.warm);
    else dot(g,x,y,p.r*scale*(1-age*.4),o.warm?lightColor('#ffe4a2'):lightColor('#c9f6ff'),alpha);
   }
  }
 }
 g.restore();
}
function ribbon(g,lo,turn,front){
 g.globalCompositeOperation='lighter';g.lineCap='round';g.lineJoin='round';
 const segments=mobileDevice?Math.round(170+155*phoneQuality):880;
 g.beginPath();let active=false;
 for(let i=0;i<=segments;i++){let t=lo+(1-lo)*i/segments,[x,y,z]=spiral(t,turn);
 if((z>-.08)!==front){active=false;continue}
 if(!active)g.moveTo(x,y);else g.lineTo(x,y);active=true}
 for(let l=0;l<3;l++){
 g.lineWidth=[11,4.2,1.46][l];g.strokeStyle=[lightColor('#ffab4930'),lightColor('#ffd18d77'),lightColor('#fff4d4')][l];g.globalAlpha=front?[.34,.55,.95][l]:.23;g.stroke();
 }
 for(let [t,dx,dy,r,k] of dust){
 if(t<lo)continue;
 let [x,y,z]=spiral(t,turn);if((z>-.08)!==front)continue;
 let b=(.5+.5*sin(k+time*2.4))*(front?.83:.33);
 g.fillStyle=lightColor('#ffe3a8');g.globalAlpha=b;g.fillRect(x+dx,y+dy,r,r);
 if(r>2.13&&front)glow(g,honey,x,y,18,.45*b);
 }
 if(front)for(let i=0;i<75;i++){
 let t=(i/75+time*.007)%1,[x,y,z]=spiral(t,turn);if(t<lo||z<-.12)continue;
 let a=.57+.43*sin(i*35+time*3);
 glow(g,honey,x,y,18,.82*a);dot(g,x,y,1.1+a*1.3,lightColor('#fff7d6'));if(i%5===0)glint(g,x,y,9*a,1,true)
 }
 g.globalAlpha=1;g.globalCompositeOperation='source-over';
}
function ball(g,x,y,r,color){
 g.save();g.translate(x,y);
 g.fillStyle='#f4c378';g.fillRect(-r*.29,-r*1.23,r*.58,r*.4);g.fillStyle='#917144';g.fillRect(-.6,-r*2.43,1.2,1.3*r);
 const l=g.createRadialGradient(-r*.39,-r*.51,r*.06,-r*.14,-r*.12,r*1.16);
 l.addColorStop(0,'#fffde3');l.addColorStop(.19,color[0]);l.addColorStop(.62,color[1]);l.addColorStop(.86,color[2]);l.addColorStop(1,color[0]);
 dot(g,0,0,r,l);dot(g,-r*.43,-r*.5,r*.14,'#fff');g.restore()
}
// Small glass ornaments fill in the spaces between the larger keepsakes.
const baubles=Array.from({length:44},(_,i)=>{
 const t=Math.sqrt(.014+.89*(i+.4)/44);
 return {a:i*2.399963,t,r:6+random()*4+t*2,color:i%3};
});
const enamel=[['#ff9e83','#e52338','#680e24'],['#ffdb78','#e9a22e','#8f3909'],['#a0eaff','#3785da','#03287d']];
function place(g,lo,detail=g){
 const order=[];
 for(const q of [...toys,...memories]){
  const a=q.a+angle,z=cos(a);
  if(q.card)turnPhoto(q,z);
  const x=sin(a)*(342*q.t+12),y=q.t*(686+z*17)+sin(time*1.67+q.i*5)*2.4;
  q.hover+=((hover===q?1:0)-q.hover)*.2;
  const hitHeight=q.height*(.88+.12*z)*(1+q.hover*.13);
  const h=q.height*(.68+.32*z)*(1+q.hover*.13)*(q.card?1:TOY_SCALE);
  const alpha=smooth((q.t-lo+.045)*9)*smooth((z+.14)*2.75);
  q.draw=null;
  if(alpha<.01||!(q.card?q.thumb:q.img))continue;
  const w=h*(q.card?.78*(.83+.17*z):q.img.width/q.img.height);
  const tilt=q.tilt+.041*sin(time*2.2+q.i)+max(-.2,min(.2,spin*.24));
  q.draw={x,y,h,w,hitHeight,alpha,z,tilt};order.push(q);
 }
 order.sort((a,b)=>a.draw.z-b.draw.z);
 for(const b of baubles){
  const a=b.a+angle,z=cos(a);
  if(z<-.12||b.t<lo-.025)continue;
  const x=sin(a)*b.t*354,y=(688+z*18)*b.t;
  let size=smooth((z+.12)*3)*smooth((b.t-lo+.025)*12)*(.74+.26*z);
  for(const q of order){
   const p=q.draw,dx=(p.x-x)*side/(p.w*.58+b.r),dy=(p.y-y)/(p.h*.53+b.r);
   size*=1-p.alpha*(1-smooth((dx*dx+dy*dy-.87)*.95));
  }
  if(size>.1)ball(g,x,y,b.r*size,enamel[b.color])
 }
 g=detail;
 for(const q of order){
  let {x,y,h,w,alpha,tilt}=q.draw;
  const line=q.card?17:19;
  g.save();g.translate(x,y-h/2-line);g.scale(1/side,1);
  glow(g,honey,0,line+h*.39,h*.82,(.25+q.hover*.32)*alpha);
  g.globalAlpha=alpha;g.strokeStyle=lightColor('#ffe097');g.lineWidth=1.12;
  g.beginPath();g.moveTo(0,-4);g.lineTo(0,line);g.stroke();
  g.beginPath();g.arc(0,line-1.6,3.6,0,TAU);g.stroke();
  glint(g,0,-3,4+2*sin(q.i+time),alpha,true);
  g.translate(0,line);g.rotate(tilt);g.translate(0,h*.5);
  if(q.card)drawMemory(g,q,w,h,alpha);
  else{
   g.globalAlpha=alpha;g.shadowColor='#03132cdc';g.shadowBlur=(gestureRendering?3:8)*D*S;g.shadowOffsetY=4*D*S;
   g.drawImage(q.img,-w/2,-h/2,w,h)
  }
  g.restore();
 }
}
// An ice-blue silk bow on a faceted blue box. The lid and ribbons move together.
function parcel(g,open,fire){
 const alpha=g.globalAlpha;
 g.save();g.lineCap='round';g.lineJoin='round';
 function silk(x,y,dx,dy,...stops){
  const fill=g.createLinearGradient(x,y,dx,dy);
  stops.forEach((c,i)=>fill.addColorStop(i/(stops.length-1),c));
  return fill
 }
 function face(color,...corners){
  g.beginPath();g.moveTo(...corners[0]);for(let p of corners.slice(1))g.lineTo(...p);
  g.closePath();g.fillStyle=color;g.fill();g.strokeStyle=lightColor('#d6f3ff9e');g.lineWidth=.45;g.stroke();
 }
 const ribbon=silk(0,-40,0,10,lightColor('#f1fcff'),lightColor('#9cd8ff'),lightColor('#e7f7ff'),lightColor('#598ed5'),lightColor('#b5e8ff'));
 const satin=silk(-31,0,32,0,lightColor('#cbf2ff'),lightColor('#6096d4'),lightColor('#f7feff'),lightColor('#8dc7ff'),lightColor('#e0f7ff'),lightColor('#6ba8ec'),lightColor('#cff6ff'));
 const left=silk(-27,-24,4,10,lightColor('#a3d9ff'),lightColor('#5499e4'),lightColor('#204f9a'));
 const right=silk(6,-18,27,9,lightColor('#4a8dd7'),lightColor('#215698'),lightColor('#11366c'));
 face(left,[-27,-25],[4,-18],[4,10],[-27,3]);
 face(right,[4,-18],[27,-26],[27,2],[4,10]);
 // Pinpoints in the wrapping reflect the blue light released by the box.
 for(let j=1;j<=52;j++){
  const v=(j*.618034)%1,w=(j*.414214)%1,x=50*v-25;
  const y=8.6-abs(x-4)*(x<4?.224:.348)-w*21;
  dot(g,x,y,.2+.36*(j%5===0),frost[j%frost.length],alpha*(.23+.53*w));
 }
 g.globalAlpha=alpha;
 face(ribbon,[-16,-23],[-8,-21],[-8,7.3],[-16,5.5]);
 face(ribbon,[13,-21],[19,-23],[19,4.8],[13,7]);
 face(lightColor('#0c2956'),[-27,-25],[-4,-32],[27,-26],[4,-18]);
 face(lightColor('#bee8ff'),[-27,-25],[-4,-32],[27,-26],[4,-18],[-27,-25],[-24,-25],[4,-19],[24,-26],[-4,-31],[-24,-25]);
 if(fire){glow(g,cold,0,-25,49,fire,14);glow(g,ice,0,-25,29,fire,27);g.globalAlpha=alpha}
 g.save();g.translate(7*open,-34*open);g.rotate(.23*open);
 face(left,[-30,-32],[4,-25],[4,-16],[-30,-23]);
 face(right,[4,-25],[30,-34],[30,-25],[4,-16]);
 face(silk(-26,-40,18,-24,lightColor('#c7ebff'),lightColor('#81c1ff'),lightColor('#4287d1')),[-30,-32],[-4,-41],[30,-34],[4,-25]);
 face(ribbon,[-18,-29.6],[-9,-27.7],[-9,-18.7],[-18,-20.5]);
 face(ribbon,[14,-28.5],[21,-31],[21,-22],[14,-19.5]);
 face(satin,[-18,-29.6],[-9,-27.7],[17,-36.7],[8,-38.6]);
 face(satin,[14,-28.5],[21,-31],[-13,-38],[-20,-35.5]);
 for(let dir of [-1,1]){
  g.save();g.translate(0,-34);g.scale(dir,1);
  g.beginPath();g.moveTo(0,0);
  g.bezierCurveTo(6,-12,20,-24,22,-12);
  g.bezierCurveTo(24,-3,9,-2,0,0);
  g.strokeStyle=lightColor('#5189ce');g.lineWidth=4.7;g.stroke();
  g.strokeStyle=silk(0,-17,0,0,lightColor('#eefaff'),lightColor('#7abaff'),lightColor('#e8faff'),lightColor('#a3ceff'));g.lineWidth=3.55;g.stroke();
  g.beginPath();g.moveTo(1,-1);g.bezierCurveTo(12,-3,17,5,24,0);
  g.strokeStyle=satin;g.lineWidth=3;g.stroke();g.restore()
 }
 dot(g,0,-35,4.5,satin,alpha);g.restore();g.restore()
}
function underTree(g,age){
 const start=smooth(age/.55),zoom=smooth((age-1.02)/1.12);
 const fade=(1-smooth((age-1.31)/.66))+smooth((age-4.88)/1.25);
 if(!fade)return;
 const y=753-(1-zoom)*178,scale=(.87+1.05*(1-zoom))*(.82+.18*start);
 const fire=smooth((age-.53)/.43)*(1-smooth((age-1.13)/.39));
 const open=smooth((age-.61)/.45)*(1-smooth((age-1.23)/.65));
 g.save();g.translate(0,y+(1-start)*40);g.scale(scale/side,scale);
 glow(g,azure,0,4,98,(.3+.33*fire)*fade,15);
 glow(g,ice,0,6,50,.52*fade,7);
 glow(g,azure,0,-23,79,(.29+fire)*fade);
 g.globalAlpha=fade;
 g.rotate(sin(age*29)*.032*sin(PI*sat((age-.32)/.45)));
 parcel(g,open,fire);
 if(fire)glow(g,cold,0,-27,70,fire*.71,13);
 g.restore()
}
function spark(g,x,y,r,a){
 g.save();g.globalCompositeOperation='lighter';
 glow(g,azure,x,y,6.4*r,.69*a);glow(g,cold,x,y,3.6*r,.87*a);
 glow(g,azure,x,y,12*r,.7*a,.39*r);glow(g,cold,x,y,9*r,.76*a,.109*r);
 glow(g,cold,x,y,r*.13,.49*a,4*r);glow(g,ice,x,y,1.9*r,a);
 dot(g,x,y,r*.56,lightColor('#effaff'),a);g.restore()
}
// A single light writes a three-turn cone, folds back to the centre and scatters.
function pathOfLight(u,fold){
 const a=u*TAU*2.95,r=410*(1-u)**.89;
 const x=-r*sin(a),y=668-651*u+r*cos(a)*.158-206*(1-smooth(u/.074));
 return [x*(1-fold),y+(338-y)*fold];
}
function flight(g,t){
 if(t<.79||t>4.18)return;
 const phase=sat((t-.93)/2.24),p=1-(1-phase)**1.27,fold=smooth((t-3.03)/.77);
 const intensity=smooth((t-.79)/.23)*(1-smooth((t-3.77)/.41));
 const [x,y]=pathOfLight(p,fold);
 g.save();g.globalCompositeOperation='lighter';
 if(p>0){
  g.beginPath();
  for(let i=0;i<=380;i++){
   const start=.069*smooth(p/.46),u=start+(p-start)*i/380,[a,b]=pathOfLight(u,fold);
   if(!i)g.moveTo(a,b);else g.lineTo(a,b)
  }
  g.lineCap='round';g.lineJoin='round';
  for(let [size,opacity,col] of [[13,.105,lightColor('#359aff')],[4,.28,lightColor('#71bdff')],[1.48,.95,lightColor('#d9efff')]]){
   g.globalAlpha=opacity*intensity;g.lineWidth=size;g.strokeStyle=col;g.stroke()
  }
 }
 for(let i=0;i<(mobileDevice?340:680);i++){
  const m=formation[i],age=((t-.93)/.89+m.f+1)%1,release=phase-age*.4;
  if(release<=0||t-.89*age>3.17)continue;
  const [dx,dy]=pathOfLight(1-(1-release)**1.27,fold);
  const a=(1-age)**1.74*intensity;
  const xx=dx+m.j*age*33,yy=dy+age*m.z*24+age**2*83;
  if(i%24===0)glint(g,xx,yy,6.3,a);
  else dot(g,xx,yy,.48+m.size,frost[i%frost.length],a);
 }
 g.restore();
 spark(g,x,y,18+5*sin(PI*p)+14*(1-smooth(phase*8))+20*fold,intensity);
}
// Each particle keeps the same angular position as it travels from a flash,
// through a wide disc of dust, to its own tier in the crown.
// Use the same five cool shades as the tree needles.
const frost=[0,3,2,3,5,1].map(i=>snowPalette[i]);
const formation=Array.from({length:mobileDevice?2000:9600},(_,i)=>{
 const level=Math.sqrt(random()),tier=Math.ceil(15*level)/15;
 return {a:random()*TAU,f:random(),j:jitter(),z:jitter(),size:.38+random()**2*1.69,
  t:tier,r:radius(tier)*(.74+.27*random()),ring:i%8===0}
});
function assemble(g,t,lo){
 if(t<3.63||t>9.92)return;
 const e=t-3.63,burst=1-(1-sat(e/.84))**3,drawIn=smooth((t-4.42)/.79);
 const pool=burst*(1-drawIn),bloom=sin(PI*sat(e/1.66)),level=338+237*burst-183*drawIn;
 const grow=smooth((t-4.98)/1.24);
 g.save();g.globalCompositeOperation='lighter';
 if(bloom>0){
  glow(g,azure,0,level,510*pool+140,bloom*.76,82+44*pool);
  glow(g,cold,0,level,551*pool+90,bloom*.81,48+34*pool);
  glow(g,azure,0,level,600*pool+150,bloom*.29,18+20*pool);
 }
 // Narrow, overlapping arcs catch the flash along the spray.
 if(t<5.63){
  const veil=smooth(e/.38)*(1-smooth((t-4.68)/.95));
  const width=burst*(1-.74*drawIn);
  for(let i=0;i<78;i++){
   const a=i*TAU/78,r=(354+51*sin(3*a+2.8*e)+26*sin(2*a-3*e))*width;
   const x=sin(a)*r,y=level+cos(a)*r*.16+18*sin(3*a+e*3)*width;
   glow(g,i%4?azure:cold,x,y,151*width,.077*veil,92*width);
  }
  glow(g,azure,0,level,220,veil*.58,108)
 }
 const shell=smooth(e/.095)*(1-smooth((e-.26)/.93));
 for(let i=0,count=Math.round(formation.length*phoneQuality);i<count;i++){
  const p=formation[i],u=p.t;
  if(p.ring&&shell===0)continue;
  if(grow===1&&u>lo+.09)continue;
  const build=smooth((t-4.95-.15*p.f-.12*u)/.95);
  const a=p.a+e*1.64+drawIn*p.f+build*(u*2+e*.18);
  let x,y,opacity;
  if(p.ring){
   const r=burst*(432+17*p.j)+e*48;
   x=r*sin(a);y=338-169*e+r*.137*cos(a)+p.z*(8+e*49)+84*e**2;
   opacity=shell*(.54+.46*p.f);
  }else{
   const s=1-sat((e-.13*p.f)/.82);
   const spread=1-s*s*s;
   const ring=(29+435*sqrt(p.f)+36*p.j)*spread*(1-.74*drawIn);
   const radius=ring+(p.r-ring)*build;
   x=radius*sin(a)+p.j*9*build;
   const wave=32*sin(a*3+4*p.f+3*e)*pool;
   y=338+(level-338)*spread+wave+radius*cos(a)*.142+p.z*(31*spread+13);
   y+=(u*677-10+cos(a)*u*28+p.z*17-y)*build;
   opacity=spread*(.41+.58*p.f)*(1-.22*drawIn)*(1-smooth((u-lo+.055)/.14));
   opacity*=.77+.23*sin(12*t+38*p.f);
   opacity*=1-smooth((t-9.25)/.64);
  }
  if(opacity<.019)continue;
  const r=p.size*(p.ring?1.94:1.18);
  if(i%(build>.8?27:13)===0)glow(g,i%2?cold:azure,x,y,r*10,opacity*.63);
  g.globalAlpha=opacity;
  g.fillStyle=frost[i%frost.length];
  g.fillRect(x,y,r,r)
 }
 g.restore()
}

// Fine six-armed crystals at two depths. Keep the foreground layer sparse.
const crystals=Array.from({length:152},(_,i)=>({
 u:random(),v:random(),phase:random()*TAU,near:Math.floor(i/2)%4===0,speed:random(),size:random()
}));
function snowfall(g,near,amount){
 if(!amount)return;
 const count=min(crystals.length,2*Math.round(24+W*H/23500));
 for(let i=0;i<count;i++){
  const p=crystals[i];if(near!==p.near)continue;
  const y=(p.v*(H+44)+time*(near?32+24*p.speed:13+20*p.speed))%(H+44)-22;
  const x=p.u*W+sin(time*.54+p.phase)*22+sin(time*.31+p.phase*2)*14;
  const r=(near?3.2:1.35)+p.size**2*(near?4.65:2.6);
  const opacity=amount*(near?.69:.46)*(.8+.2*sin(time+p.phase))*(.4+.6*smooth(abs(x-X)/(.3*W)));
  g.save();g.translate(x,y);g.rotate(p.phase+time*(p.speed-.5)*.78);
  glow(g,ice,0,0,r*1.9,opacity*.35);
  g.globalAlpha=opacity;g.strokeStyle=lightColor('#e3f5ff');g.lineWidth=near?1.15:.88;g.lineCap='round';
  g.beginPath();
  for(let k=0;k<6;k++){
   g.rotate(PI/3);g.moveTo(0,0);g.lineTo(0,-r);
   g.moveTo(-r*.24,-r*.8);g.lineTo(0,-r*.54);g.lineTo(r*.24,-r*.8)
  }
  g.stroke();g.restore()
 }
}
function air(g,amount){
 snowfall(g,false,amount);
 g.globalAlpha=amount;
 g.drawImage(sky,0,0,W,H);g.globalAlpha=1;
 for(let q of stars)glint(g,W*q.x,H*q.y,q.r,amount*(.45+.43*sin(q.k+time*1.6)),q.k>27);
 let slide=(time+2)%9;
 if(slide<1.9&&amount===1){let f=slide/1.9,x=W*(.92-.35*f),y=H*(.054+.22*f);
 g.save();g.translate(x,y);g.rotate(Math.atan2(-H*.22,W*.35));let l=g.createLinearGradient(0,0,W*.136,0);
 l.addColorStop(0,lightColor('#eaffeef0'));l.addColorStop(1,lightColor('#b6eeff00'));g.fillStyle=l;g.globalAlpha=sin(f*PI);g.fillRect(0,-.6,W*.136,1.2);glint(g,0,0,7,sin(f*PI));g.restore()}
 const limit=Math.round(min(flakes.length,Math.round(175+W*H/3100))*(gestureRendering?.55:1));
 for(let i=0;i<limit;i++){
 const q=flakes[i];
 let x=((q.x*W+sin(time*.52+q.s)*25+W+time*q.d*8)%W),y=((q.y*H+time*(7+q.d*24))%H);
 const b=amount*(.45+.54*q.d)*(.79+.21*cos(q.s+1.7*time));
 if(q.d>.77)glow(g,ice,x,y,q.d*6,b*.37);
 dot(g,x,y,.3+q.d*1.36,lightColor('#f2f6ff'),b)
 }}
// Feather only the leading strip so the rest of the branches stay cached.
const strip=buffer(boughs.width,120),stripCtx=strip.getContext('2d');
const mask=stripCtx.createLinearGradient(0,0,0,strip.height);
mask.addColorStop(0,'transparent');
mask.addColorStop(.25,'rgba(255,255,255,.15)');
mask.addColorStop(.75,'rgba(255,255,255,.85)');
mask.addColorStop(1,'white');
function revealBranches(g,edge){
 g.globalAlpha=.86;
 const row=Math.round((edge+25)*2);
 if(row+strip.height<=0){
  g.drawImage(boughs,-410,-25,820,770);
 }else{
  stripCtx.globalCompositeOperation='copy';
  stripCtx.drawImage(boughs,0,-row);
  stripCtx.globalCompositeOperation='destination-in';
  stripCtx.fillStyle=mask;stripCtx.fillRect(0,0,strip.width,strip.height);
  g.drawImage(strip,-410,row/2-25,820,60);
  const start=row+strip.height,h=boughs.height-start;
  if(h>0)g.drawImage(boughs,0,start,boughs.width,h,-410,start/2-25,820,h/2);
 }
 g.globalAlpha=1;
}
function kindle(g,lo){
 const blaze=smooth((1-lo)*18)*smooth(lo*4.8);
 if(!blaze)return;
 g.save();g.globalCompositeOperation='lighter';
 for(let i=0;i<850;i++){
  const m=formation[i],phi=m.a+time*1.53,r=radius(lo)*(.84+.16*m.f);
  const x=r*sin(phi),y=lo*692+cos(phi)*r*.084+12*sin(phi*3+time)+m.z*37;
  const b=blaze*(.45+.55*cos(phi)**2)*(.57+.43*sin(m.a+time*3));
  if(i%6===0)glow(g,i%4?cold:ice,x,y,41,b*.17);
  g.fillStyle=frost[i%frost.length];g.globalAlpha=b;
  g.fillRect(x,y,m.size,m.size*1.25)
 }
 g.restore()
}
function render(now){
 // Leave time for touch input and hand tracking between draws.
 // The tree is covered during photo viewing; refresh it less often to avoid
 // competing with gesture recognition and the high-resolution photo animation.
 if(gestureRendering&&night.inert&&!giftWaiting&&now-lastPaint<105){requestAnimationFrame(render);return}
 if(modalPainted){modalPainted=false;lastPaint=0;last=now}
 if(document.hidden||(mobileDevice&&now-lastPaint<(gestureRendering?39:31))){
  requestAnimationFrame(render);return;
 }
 if(mobileDevice&&!giftWaiting)samplePhoneFrames(now,now-lastPaint);
 lastPaint=now;
 let dt=min(.16,max(0,(now-last)*.001));last=now;if(!reduce)time+=dt;
 if(giftWaiting){
  ctx.setTransform(D,0,0,D,0,0);ctx.clearRect(0,0,W,H);
  air(ctx,.13);
  ctx.save();ctx.translate(X,Y);ctx.scale(S*side,S);
  underTree(ctx,GIFT_HOLD_MS/1000);ctx.restore();
  if(ornaments)ornaments.hidden=true;
  // Match the position of the original closed parcel; keep the label below it.
  const labelY=Math.min(H-45,Y+S*(575+40*(1-smooth(.5/.55))+32));
  const top=labelY+'px';if(giftGate.style.getPropertyValue('--gift-label-y')!==top)giftGate.style.setProperty('--gift-label-y',top);
  // Wait one animation frame after the actual closed parcel is drawn.
  if(!giftPaintScheduled){giftPaintScheduled=true;requestAnimationFrame(()=>{giftPainted=true;updateGiftGate()})}
  requestAnimationFrame(render);return;
 }
 const elapsed=now-born-INTRO_MS;
 const age=openingTime(elapsed);
 reveal=ascent(elapsed);
 turnTree(dt,elapsed);
 // Keep the same starting azimuth on every replay without resetting the snow.
 if(elapsed<0)ribbonStart=time;
 const drift=time-ribbonStart;
 const turn=angle+.32*sin(drift*.41)+drift*.061;
 const g=ctx;g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,W,H);
 const lo=1-reveal;
 const snow=smooth((age-4.3)/3.05);
 if(night.classList.contains('overture')!==(age<4.45))night.classList.toggle('overture',age<4.45);
 floorLights(g,age);
 if(snow>0)air(g,snow);
 g.save();g.translate(X,Y);g.scale(S*side,S);
 if(elapsed<0)underTree(g,age);
 flight(g,age);
 assemble(g,age,lo);
 if(ornaments&&ornaments.hidden!==(elapsed<0))ornaments.hidden=elapsed<0;
 if(elapsed<0){
  g.restore();snowfall(g,true,snow);requestAnimationFrame(render);return;
 }
 atmosphere(g,lo);
 ribbon(g,lo,turn,false);orbitDust(g,lo,false);
 g.save();
 const edge=lo*780-86;
 revealBranches(g,edge);
 g.globalCompositeOperation='lighter';
 const ca=cos(angle),sa=sin(angle);
 for(let i=0;i<sparkles.length;i+=gestureRendering?2:1){let p=sparkles[i];
 let lum=smooth((p.y-edge)/60)*(.3+.7*smooth(p.y/155))*pow(.5+.5*sin(p.k+time*2.35),3);
 if(lum<.13)continue;
 let x=p.x*ca+p.depth*sa+sin(time+p.k)*3;
 if(p.r>2.19)glint(g,x,p.y,p.r*4.8*lum,.95,p.k<13);
 else glow(g,ice,x,p.y,p.r*3,lum*.92)
 }
 for(let i=0;i<lights.length;i+=gestureRendering?2:1){let p=lights[i];
 let a=p.a+angle+time*.078,z=cos(a),x=radius(p.t)*sin(a),y=p.t*675+z*22*p.t+13;
 let opacity=smooth((y-edge)/60)*(.12+.88*smooth(p.t*3))*(.55+.45*sin(p.k+time*2.23))*(.64+.36*z);
 let warm=p.b<.58;
 glow(g,warm?honey:cold,x,y,9*p.size,opacity*.95);
 dot(g,x,y,p.size,warm?lightColor('#fff1b6'):lightColor('#c6faff'),opacity);
 if(p.size>2.22)glint(g,x,y,p.size*4,opacity,warm)
 }
 g.restore();
 kindle(g,lo);
 ribbon(g,lo,turn,true);stardust(g,elapsed,turn);orbitDust(g,lo,true);
 if(ornamentContext){
  ornamentContext.setTransform(1,0,0,1,0,0);
  ornamentContext.clearRect(0,0,ornaments.width,ornaments.height);
  ornamentContext.setTransform(ornamentScale*S*side,0,0,ornamentScale*S,X*ornamentScale,(Y-ornamentTop)*ornamentScale);
  ornamentContext.imageSmoothingQuality='high';
  place(g,lo,ornamentContext);
 }else place(g,lo);
 underTree(g,age);
 let [sx,sy]=spiral(lo,turn);
 const crown=smooth((reveal-.916)/.084);
 if(crown>.5){starX=sx;starY=sy}
 if(crown<1)spark(g,sx,sy,16+3*sin(4*time),smooth(elapsed/230)*(1-crown));
 if(crown>0){
 g.translate(sx,sy);g.scale(1/side,1);star(g,0,0,(38+6*reveal+2*sin(time*2)+sin(PI*sat((elapsed-ASCENT_MS)/810))*12)*crown,time)
 }
 g.restore();
 snowfall(g,true,snow);
 requestAnimationFrame(render)
}
requestAnimationFrame(render);
function hit(e){
 let u=(e.clientX-X)/(S*side),v=(e.clientY-Y)/S;
 if(Math.hypot(u-starX,v-starY)<58)return 'star';
 if(reveal===1&&Math.hypot(u*side,v-736)<max(30,18/S))return 'gift';
 let best=null,score=Infinity;
 for(const q of [...toys,...memories]){
  const p=q.draw;
  if(!p||p.alpha<.4)continue;
  const dx=abs((p.x-u)*side-sin(p.tilt)*p.h*.5)/max(p.w*.55,p.hitHeight*.44,16/S);
  const dy=abs(p.y-v)/max(p.hitHeight*.57,17/S);
  const s=dx*dx+dy*dy+.18*(1-p.alpha);
  if(dx<1&&dy<1&&s<score){best=q;score=s}
 }
 return best;
}
canvas.onpointerdown=e=>{
 if(giftWaiting||!e.isPrimary)return;
 drag={x:e.clientX,y:e.clientY,a:angle,last:e.clientX,t:e.timeStamp,startsMusic:reveal<1&&waitingForFirstMusicTap()};
 target=angle;spin=0;hover=null;canvas.setPointerCapture(e.pointerId)
};
canvas.onpointermove=e=>{
 if(!e.isPrimary)return;
 if(!drag){
  hover=hit(e);canvas.style.cursor=hover?'pointer':'grab';
  return;
 }
 target=drag.a+(e.clientX-drag.x)*3.85/min(W,H);
 spin=max(-3,min(3,(e.clientX-drag.last)*5/max(12,e.timeStamp-drag.t)));drag.last=e.clientX;drag.t=e.timeStamp;canvas.style.cursor='grabbing'
};
canvas.onpointerup=e=>{
 if(!e.isPrimary||!drag)return;
 if(e.timeStamp-drag.t>85)spin=0;
 if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<9){
  let q=hit(e);if(q==='gift')replay();else if(q==='star')pickPhoto();else if(q?.card)showPhoto(q.i);else if(q)showToy(q);else if(reveal<1&&!drag.startsMusic)born-=INTRO_MS+ASCENT_MS+TRAIL_MS;spin=0
 }
 drag=null;hover=null;canvas.style.cursor='grab'
};
canvas.onpointercancel=()=>{drag=null;spin=0};canvas.onpointerleave=()=>hover=null;

// Rebuild the static lighting caches once, without restarting the opening or tinting photographs.
function refreshTreeTheme(){
 cold=glowTexture(lightRGB('135,201,255'));ice=glowTexture(lightRGB('215,243,255'));
 honey=glowTexture(lightRGB('255,175,68'));sun=glowTexture(lightRGB('255,227,166'));
 azure=glowTexture(lightRGB('49,137,255'));
 snowPalette.splice(0,snowPalette.length,...snowSource.map(lightColor));
 frost.splice(0,frost.length,...[0,3,2,3,5,1].map(i=>snowPalette[i]));
 const keepSeed=seed;seed=firSeed;sparkles.length=0;lights.length=0;fir();seed=keepSeed;
 paintSky();snowfield=null;
}
window.addEventListener('mayday-theme',refreshTreeTheme);
