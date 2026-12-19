// Change this line to personalize the final reveal.
// Use | for a line break.
const dedication = "all yours..|M'LADY";
const $ = selector => document.querySelector(selector);
const canvas = $('#lights'), ctx = canvas.getContext('2d');
const intro=$('main'),timeLabel=$('time'),bloom=$('#bloom'),soft=bloom.getContext('2d');
let reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let scriptLayer, width, height, targets=[], reveal=14600;
const field=$('#field'),render=meadow(field);
const rand=Math.random, sin=Math.sin, cos=Math.cos;
const flies=Array.from({length:410},()=>[rand(),rand(),rand()*7,rand()*1.7+.5]);

// Sample the lettering once per resize. Each point has its own flight path.
function resize(){
  width=innerWidth; height=innerHeight;
  const ratio=Math.min(2,devicePixelRatio);
  const scale=Math.min(ratio,Math.sqrt(1500000/(width*height)));
  field.width=width*scale;field.height=height*scale;
  canvas.width=width*ratio; canvas.height=height*ratio;
  canvas.style.width=width+'px'; canvas.style.height=height+'px';
  ctx.scale(ratio,ratio);
  bloom.width=Math.ceil(width/5);bloom.height=Math.ceil(height/5);
  const k=Math.min(width*.73/900,height*.82/900);
  targets=[];
  function point(x,y,heart=false,delay=1.45+2.45*(x+450)/900+rand()*.21){
    targets.push([width/2+x*k,height*.343+y*k,rand()*width,height*(.42+rand()*.55),rand()*6,delay,heart]);
  }
  if(dedication==='for you'){
    // Handwritten strokes, sampled by arc length for even firefly spacing.
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');
    path.setAttribute('d',`M10 145 Q100 98 170 7 C235 -78 178 -73 123 35
      C76 128 -4 305 64 255 C116 218 114 134 76 141 Q122 182 182 112
      M229 64 C184 40 123 170 181 154 C227 142 255 45 218 66 C191 86 242 145 298 55
      C314 26 271 58 293 76 Q309 85 332 65 C303 108 273 197 367 120
      M485 63 C393 209 485 159 545 64 L477 196 C406 328 369 237 464 192 Q553 158 587 104
      M645 66 C604 38 539 165 594 155 C637 145 679 48 638 67 C607 86 660 141 715 63
      C636 188 709 181 777 62 C700 192 789 163 840 95`);
    // Keep a continuous high-resolution ink layer under the moving sparks.
    const len=path.getTotalLength();
    scriptLayer=document.createElement('canvas');
    scriptLayer.width=1800;scriptLayer.height=760;
    const ink=scriptLayer.getContext('2d');
    ink.scale(2,2);ink.translate(25,85);
    ink.fillStyle='#fffbea';
    let prev=path.getPointAtLength(0);
    for(let i=0;i<len;i+=.7){
      const pt=path.getPointAtLength(i),{x,y}=pt;
      const slope=(y-prev.y)/Math.max(.01,Math.hypot(x-prev.x,y-prev.y));
      const weight=1.85+4.15*Math.max(0,slope);
      ink.beginPath();ink.arc(x,y,weight,0,2*Math.PI);ink.fill();
      if(i%2<.7)point(x-425+(rand()-.5)*13,y-105+(rand()-.5)*13);
      prev=pt;
    }
  }else{
  // Lettering from the Garden italic face: a mask for the sparks and a solid ink layer for the wipe reveal.
  const lines=dedication.split('|');
  const sizes=lines.length>1?[175,105]:[200];
  const lineY=lines.length>1?[135,305]:[190];
  const mask=document.createElement('canvas');
  mask.width=900;mask.height=380;
  const pen=mask.getContext('2d');
  scriptLayer=document.createElement('canvas');
  scriptLayer.width=1800;scriptLayer.height=760;
  const ink=scriptLayer.getContext('2d');
  ink.scale(2,2);
  lines.forEach((text,n)=>{
    for(const c of [pen,ink]){
      c.font=`italic ${sizes[n]}px Garden, serif`;
      c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fffbea';
      if('letterSpacing' in c)c.letterSpacing=n?'14px':'0px';
      c.fillText(text,450,lineY[n],840);
    }
  });
  const pixels=pen.getImageData(0,0,900,380).data;
  for(let y=0;y<380;y+=3)for(let x=0;x<900;x+=3)
    if(pixels[4*(900*y+x)+3]>90&&rand()<.3)point(x-450+rand()*3,y-190+rand()*3);
  }
  let order=0;
  for(const [x,y,r] of [[-.28,.094,3.6],[.1,.08,3],[.01,.155,2],[-.395,.255,2.45],[.396,.36,3],[-.21,.462,2.7],[.23,.452,2.5]]){
    for(let i=0;i<66;i++){
      const a=i*2*Math.PI/66;
      point(x*Math.min(width*.98,height)/k+r*16*sin(a)**3,(y-.343)*height/k-r*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a)),true,order*.27+i/116);
    }
    order++;
  }
}
window.addEventListener('resize',resize);
document.fonts.load('italic 250px Garden').then(resize);
resize();
const glow=document.createElement('canvas');
glow.width=glow.height=48;
const g=glow.getContext('2d'),gradient=g.createRadialGradient(24,24,0,24,24,24);
gradient.addColorStop(0,'white');gradient.addColorStop(.12,'#fffbd4');
gradient.addColorStop(.23,'#ffd68688');gradient.addColorStop(1,'#ff997300');
g.fillStyle=gradient;g.fillRect(0,0,48,48);
const pink=glow.cloneNode(),pg=pink.getContext('2d');
pg.drawImage(glow,0,0);pg.globalCompositeOperation='source-in';pg.fillStyle='#ffade1';pg.fillRect(0,0,48,48);
// Glittering hearts in assorted shapes. Each sprite is drawn once, then reused.
function heartSprite(sx,sy,skew,style,hue,pearl){
  const c=document.createElement('canvas');c.width=c.height=128;
  const h=c.getContext('2d'),pts=[],N=140;
  for(let i=0;i<=N;i++){
    const a=i/N*2*Math.PI,hx=16*sin(a)**3,hy=-(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a));
    pts.push([64+(hx*sx+hy*skew)*2.6,60+hy*sy*2.6]);
  }
  const trace=()=>{h.beginPath();pts.forEach(([x,y],i)=>i?h.lineTo(x,y):h.moveTo(x,y));h.closePath()};
  h.lineJoin='round';
  if(style!=='line'){
    trace();h.fillStyle=`hsla(${hue},100%,80%,.28)`;
    h.shadowColor=`hsla(${hue},100%,72%,.9)`;h.shadowBlur=14;h.fill();
  }
  if(style!=='fill'){
    trace();h.shadowColor=`hsla(${hue},100%,74%,.95)`;h.shadowBlur=10;
    h.strokeStyle=`hsla(${hue},95%,82%,.55)`;h.lineWidth=2.4;h.stroke();
    h.shadowBlur=0;
    for(const [x,y] of pts){
      if(rand()<.55){
        h.fillStyle=`hsla(${hue+rand()*30-15},100%,${80+rand()*18}%,${.5+rand()*.5})`;
        h.beginPath();h.arc(x+(rand()-.5)*3,y+(rand()-.5)*3,.8+rand()*1.5,0,2*Math.PI);h.fill();
      }
    }
  }
  if(pearl){
    const [x,y]=pts[N/2];
    h.shadowColor=`hsla(${hue},100%,80%,.9)`;h.shadowBlur=8;
    h.fillStyle=`hsla(${hue},60%,88%,.92)`;h.beginPath();h.arc(x,y,4.4,0,2*Math.PI);h.fill();
  }
  return c;
}
const heartHues=[326,338,312,282,24,44];
const heartSprites=Array.from({length:12},(_,i)=>heartSprite(
  .72+rand()*.33,.7+rand()*.55,(rand()-.5)*.4,['both','line','fill','line'][i%4],heartHues[i%6],rand()<.5));
// Every heart has its own size, speed, sway and start delay, so they rise at different moments.
const risers=Array.from({length:44},()=>({
  u:rand(),size:.5+rand()*.9,speed:.045+rand()*.07,delay:rand()*5,sprite:Math.floor(rand()*12),
  phase:rand()*7,sway:10+rand()*30,spin:(rand()-.5)*.9,tilt:(rand()-.5)*.8
}));
function drawHearts(t){
  const base=76*Math.min(1,Math.max(.62,width/1000));
  ctx.globalCompositeOperation='source-over';
  for(const p of risers){
    const age=t-p.delay;
    if(age<0)continue;
    const sz=base*p.size,travel=height+2*sz,period=travel/(p.speed*height);
    const cycle=Math.floor(age/period),f=age/period-cycle;
    const y=height+sz-f*travel;
    const x=((p.u+cycle*.382)%1)*width+p.sway*sin(age*.7+p.phase);
    ctx.globalAlpha=.85*Math.min(1,f*20)*Math.min(1,(1-f)*6)*(.75+.25*sin(age*2.3+p.phase));
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(p.tilt+.3*sin(age*.9+p.phase)+age*p.spin*.15);
    ctx.drawImage(heartSprites[p.sprite],-sz/2,-sz/2,sz,sz);
    ctx.restore();
  }
  ctx.globalCompositeOperation='lighter';
}
function restart(){
  reduced=false;clock=elapsed=look=pitch=steer=advance=yaw=tilt=0;paused=false;ended=false;
  document.body.classList.remove('ended');
}
function light(x,y,r,alpha,heart=false){
  ctx.globalAlpha=alpha;
  ctx.drawImage(heart?pink:glow,x-r,y-r,2*r,2*r);
}
let last=-33,elapsed=0,clock=0,paused=false,dusk=0,night=0,ended=false;
let steer=0,advance=0,dx=0,dz=0;
const keys=new Set();
let yaw=0,tilt=0,look=0,pitch=0,drag;
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
// A contracting arc leads into two low, banked passes over the blooms.
function flight(seconds,still=false){
  const t=still?0:seconds;
  const u=Math.min(t,17);
  const lift=still?0:1-smooth(u/4.6);
  const arc=1.24*lift*lift;
  const cruise=1.17*(u-Math.max(0,u-13.4)**2/7.2);
  const settle=smooth((t-13)/4.6);
  const sweep=(1-lift)*(1-settle);
  const drift=still?0:settle;
  const z=cruise-11*lift*cos(arc)+.22*drift*sin(.49*t);
  const side=-11*lift*sin(arc)+sweep*(1.12*sin(.98*t-4.8)+.3*sin(1.52*t))+.24*drift*sin(.52*t);
  const yaw=arc+sweep*(.17*cos(.48*cruise)+.38*cos(.98*t-4.35))+.021*drift*cos(.52*t);
  const bank=.081*sin(lift*Math.PI)+.051*sweep*sin(.97*t-4.35);
  const height=1.16+6.9*lift+sweep*(.12+.159*cos(1.55*t)+.028*sin(2.24*t))+.021*drift*sin(t*.85);
  const horizon=.388-.234*lift-.072*sin((t-4)*1.17)*sweep+.172*settle+.007*drift*sin(.65*t);
  return {z,height,horizon,yaw,side,bank};
}
function draw(stamp){
  requestAnimationFrame(draw);
  if(stamp-last<15)return;
  const dt=paused||document.hidden?0:Math.min(.4,(stamp-last)/1000);
  last=stamp;clock+=dt;
  if(!paused)elapsed+=dt;
  // The flight plays once, then rests on its final frame until the next click.
  if(!reduced && elapsed>=25){
    elapsed=25;
    if(!ended){ended=true;steer=advance=0;document.body.classList.add('ended')}
  }
  const now=elapsed*1000;
  document.body.style.setProperty('--veil',reduced?0:1-smooth(elapsed/.68));
  // A single timeline drives the light, sky, wind, camera and dedication.
  intro.style.opacity=smooth(elapsed/.85)*(1-smooth((elapsed-3.4)/1.7));
  dusk=smooth((elapsed-5.4)/4.9);
  night=smooth((elapsed-10.15)/4.1);
  const step=1-Math.exp(-dt*4);
  yaw+=(look-yaw)*Math.max(step,.08);tilt+=(pitch-tilt)*Math.max(step,.08);
  const path=flight(elapsed,reduced);
  const horizontal=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))+dx;
  const forward=Number(keys.has('KeyW'))-Number(keys.has('KeyS'))+dz;
  steer=Math.max(-7,Math.min(7,steer+horizontal*dt*1.85));
  advance=Math.max(-4,Math.min(8,advance+forward*dt*2.6));
  path.side+=steer;
  path.z+=advance;
  path.bank+=.065*yaw;
  render(reduced?0:elapsed,path.z,path.height,path.horizon+tilt,path.yaw+yaw,dusk,night,path.side,path.bank);
  bloom.style.opacity=.31*night;
  if(night)soft.drawImage(field,0,0,bloom.width,bloom.height);
  const minutes=Math.floor(1141+(Math.min(16,elapsed)-8)*16.35);
  timeLabel.textContent=Math.floor(minutes/60)+':'+String(minutes%60).padStart(2,'0')+(elapsed<8?' ☼':' ☾');
  timeLabel.style.opacity=.85*smooth((elapsed-5)/1.2)*(1-smooth((elapsed-15.3)/1.2));
  const t=reduced?0:clock;
  ctx.clearRect(0,0,width,height);
  ctx.globalCompositeOperation='lighter';
  for(const [u,v,a,r] of flies){
    const y=1-(v+t*.013*r)%1;
    light(u*width+24*sin(t*.6+a),height*y,r*5,(.56+.43*sin(t*1.7+a*5))*(.115+.885*night)*(1-.68*smooth((elapsed-15)/3)));
  }
  if(!reduced)drawHearts(clock);
  if(now<reveal)return;
  if(scriptLayer){
    const k=Math.min(width*.73/900,height*.82/900);
    const progress=Math.min(1,Math.max(0,(elapsed-16.95)/2.45));
    const left=width*.5-450*k,top=height*.343-190*k;
    ctx.save();
    ctx.beginPath();ctx.rect(left,top,900*k*progress,380*k);ctx.clip();
    ctx.globalAlpha=.93;
    ctx.shadowColor='#ffe2a4';ctx.shadowBlur=8;
    ctx.drawImage(scriptLayer,left,top,900*k,380*k);
    ctx.restore();
  }
  for(const [x,y,x0,y0,a,delay,heart] of targets){
    const f=reduced?1:Math.min(1,Math.max(0,((now-reveal)/1000-delay)/1.05));
    if(!f)continue;
    const p=(1-f)**3;
    light(x+(x0-x)*p+sin(a+t*2)*(p*95+.6),y+(y0-y)*p+cos(a+t*2)*(p*80+.6),
      Math.min(9,width*.014)*(heart?1.15:.74+.22*sin(a+t*3)),Math.min(1,f*3)*(.7+.29*cos(t*2+a))*(heart?1:1-.7*f),heart);
  }
}
requestAnimationFrame(draw);
window.addEventListener('keydown',e=>{
  if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
  if(['KeyW','KeyA','KeyS','KeyD'].includes(e.code)){enableFlight();keys.add(e.code)}
  if(e.code==='Space'){e.preventDefault();paused=!paused}
  if(e.code==='KeyR'||(e.code==='Enter'&&ended))restart();
  if(e.code==='KeyM')toggleAudio();
});
function enableFlight(){
 if(reduced){reduced=false;elapsed=clock=0;paused=false}
}
window.addEventListener('keyup',e=>keys.delete(e.code));
function release(){drag=null;dx=dz=look=pitch=0}
window.addEventListener('blur',()=>{keys.clear();release()});
field.onpointerdown=e=>{
 if(!e.isPrimary)return;
 if(ended){restart();return}
 enableFlight();
 field.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,look,pitch];
};
field.onpointermove=e=>{
 if(!drag)return;
 dx=Math.max(-1,Math.min(1,(e.clientX-drag[0])/(width*.25)));
 dz=Math.max(-1,Math.min(1,(drag[1]-e.clientY)/(height*.22)));
 look=.41*dx;pitch=.115*dz;
};
field.onpointerup=e=>{
 if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<6)toggleAudio();
 release();
};
field.onpointercancel=release;
// Quiet bell tones with overlapping natural decays.
let audio,beat=0;
function chime(){
  const midi=[50,57,66,69,73,69,66,57,47,54,62,66,71,66,62,54,43,50,59,62,69,66,62,59,45,52,61,64,69,76,73,64][beat++%32];
  const note=audio.createOscillator(), gain=audio.createGain(), t=audio.currentTime;
  note.frequency.value=440*2**((midi-69)/12);
  gain.gain.setValueAtTime(0,t);
  gain.gain.linearRampToValueAtTime(.054,t+.08);
  gain.gain.exponentialRampToValueAtTime(.0001,t+4.6);
  note.connect(gain).connect(audio.destination);note.start();note.stop(t+4.7);
}
async function toggleAudio(){
  if(!audio){
    audio=new AudioContext();await audio.resume();chime();
    setInterval(()=>{if(audio.state==='running')chime()},600);
  }else if(audio.state==='running')await audio.suspend();else await audio.resume();
}
