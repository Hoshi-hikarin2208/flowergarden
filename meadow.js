'use strict';
// Coordinates are in metres. Positive Z points along the walk.
function meadow(surface) {
const gl=surface.getContext('webgl2',{alpha:false,antialias:true});
const {sin,cos,PI,pow}=Math, tau=2*PI;
let seed=2047;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const mix=(a,b,t)=>a+(b-a)*t;
function ease(x){x=Math.min(1,Math.max(x,0));return x*x*(3-2*x)}
const trail=z=>.54*sin(.48*z);
const land=(x,z)=>.12*sin(x*1.4+z*.47)+.14*cos(z*.68-x*.65)+.18*sin(.64*x);
// 0-8 are the original blooms; the rest feed the new tulips, lilies, sunflowers and peonies.
const colors=[
 [1,.19,.42],[1,.62,.73],[.86,.026,.11],[1,.72,.49],[1,.36,.19],[1,.91,.77],[.65,.47,1],[1,.38,.66],[1,.68,.14],
 [1,.42,.5],[1,.84,.2],[.93,.2,.55],
 [1,.68,.84],[1,.96,.94],
 [1,.76,.1],[.98,.46,.1],
 [.82,.2,.38],[.76,.5,1]
];
// Flower species: 0 rose, 1 poppy, 2 daisy, 3 tulip, 4 lily, 5 sunflower, 6 peony.
const kinds=[0,0,0,1,1,2,2,1,2,3,3,3,4,4,5,5,6,6];
const shuffle=[0,3,9,12,5,14,1,7,16,10,6,13,2,4,15,8,17,11];
const plants=[];
for(let j=0;j<336;j++)for(let i=0;i<132;i++){
  let x=(i+rand())*.255-16.83,z=((j<256?j:j-336)+rand())*.212-1;
  const lane=Math.abs(x-trail(z));
  const patch=sin(x*.86+z*.93)+sin(z*1.8-x*.7);
  const variety=rand()<.68?shuffle[Math.min(colors.length-1,Math.floor((patch+2)*colors.length/4))]:Math.floor(rand()*colors.length);
  const type=kinds[variety];
  let h=(.53+.4*rand()+.08*sin(x*3+z))*mix(.52,1,ease((lane-.08)*2.6))*[1,1,1,1,1.04,1.25,1][type];
  let r=(.095+rand()*.105)*[1,.84,.61,.8,.9,.95,.88][type];
  if(lane<.21)r*=.56;
  plants.push({x,z,h,r,type,data:[x,land(x,z),z,h,r,rand()*tau,(.32+rand()*.87)*[1,1,1,.4,.75,1,1][type],rand(),...colors[variety]]});
}
plants.push(...plants.splice(0,256*132));
if(!gl)return fallback(surface,plants,trail,land,ease);
const shared=`#version 300 es
precision highp float;
uniform vec4 cam; // position and yaw
uniform vec4 lens; // horizon, vertical focal length, aspect and clock
uniform vec3 light; // dusk, night, camera bank
vec3 palette(vec3 a,vec3 b,vec3 c){return mix(mix(a,b,light.x),c,light.y);}
vec3 mist(){return palette(vec3(1.,.75,.52),vec3(1.,.45,.46),vec3(.25,.25,.41));}
`;
function program(vertex,fragment){
 const p=gl.createProgram();
 for(const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const s=gl.createShader(type); gl.shaderSource(s,shared+code);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(p,s);
 }
 gl.linkProgram(p); if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 const loc=['cam','lens','light'].map(k=>gl.getUniformLocation(p,k));
 return (c,l,t)=>{gl.useProgram(p);gl.uniform4fv(loc[0],c);gl.uniform4fv(loc[1],l);gl.uniform3fv(loc[2],t)};
}
const sky=program(`
out vec2 uv;
void main(){uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);gl_Position=vec4(uv*2.-1.,.99999,1.);}`,`
in vec2 uv;out vec4 result;
float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void main(){
 float co=cos(light.z),si=sin(light.z);
 vec2 screen=mat2(co,-si,si,co)*((uv-.5)*vec2(lens.z,1.));
 vec2 p=screen+vec2(0.,lens.x-.5);
 p.x+=cam.w*lens.y*min(1.,lens.z*.65);
 float a=max(0.,p.y);
 vec3 c=mix(mist(),palette(vec3(.65,.395,.33),vec3(.23,.085,.35),vec3(.012,.018,.105)),pow(min(1.,a*1.96),.74));
 vec2 q=p*vec2(4.,19.)+vec2(lens.w*.01,0.);
 float n=noise(q)*.57+noise(q*2.1)*.26+noise(q*4.2)*.12+noise(q*9.)*.05;
 c+=smoothstep(.47,.83,n)*palette(vec3(.24,.18,.14),vec3(.45,.13,.1),vec3(.046,.025,.08));
 float side=min(.44,lens.z*.29);
 float d=length(p-vec2(-side,.124-.156*light.x));
 c+=(1.-light.y)*(vec3(1.,.72,.33)*(.62*exp(-6.*d)+.5*exp(-25.*d))+vec3(1.-smoothstep(.024,.026,d)));
 float m=length(p-vec2(side+cam.w*lens.y*min(1.,lens.z*.65)*.53,.02+(.365-.115*(1.-smoothstep(14.,17.6,lens.w)))*light.y));
 c+=light.y*(vec3(.98,.95,1.)*(1.-smoothstep(.034,.036,m)) +vec3(.6,.49,.83)*exp(-17.*m));
 vec2 star=p*145.;
 c+=light.y*step(.967,hash(floor(star)))*(1.-smoothstep(.0,.19,length(fract(star)-.5)))*(.6+.4*sin(2.*lens.w+star.x));
 for(int i=0;i<3;i++){
  float k=float(i);
  float hill=.034-k*.017+.012*sin(9.*p.x+2.*k)+.025*noise(vec2(p.x*6.,k*3.))+.004*noise(vec2(p.x*66.,k));
  c=mix(c,mist()*vec3(.78,.63,.75),(.29+k*.16)*(1.-smoothstep(hill,hill+.004,p.y)));
 }
 if(p.y<0.){
  float depth=(cam.y-.62)*lens.y/max(.001,-p.y);
  vec2 ray=vec2(screen.x/lens.y,1.);
  vec2 field=vec2(cam.x,cam.z)+mat2(cos(cam.w),-sin(cam.w),sin(cam.w),cos(cam.w))*ray*depth;
  float patchColor=noise(field*.76)+.42*hash(floor(field*19.));
  vec3 soil=palette(vec3(.115,.19,.08),vec3(.15,.08,.1),vec3(.023,.041,.082));
  vec3 petals=mix(vec3(.89,.17,.28),vec3(1.,.76,.65),smoothstep(.6,1.3,patchColor));
  vec3 distant=mix(soil,petals,smoothstep(.24,.8,patchColor));
  float high=smoothstep(1.4,5.,cam.y);
  float fog=1.-exp(-depth*mix(.034,.075,high));
  c=mix(mix(distant,mist()*.86,fog),soil,smoothstep(.07,.22,-p.y)/(1.+high*depth*.8));
 }
 result=vec4(c+hash(gl_FragCoord.xy)*.009,1.);
}`);
const flowers=program(`
layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 detail;
layout(location=3) in vec4 root;
layout(location=4) in vec4 traits;
layout(location=5) in vec3 pigment;
out vec3 color;
mat2 rot(float t){return mat2(cos(t),sin(t),-sin(t),cos(t));}
void main(){
 float phase=traits.y;
 // Broad gusts cross the meadow. Taller stalks catch more wind.
 float t=lens.w;
 float wave=t*2.12-root.x*1.48-root.z*.88+.32*sin(t*.85+root.z);
 float local=phase+t*(2.65+.8*traits.w);
 float gust=.87+.29*sin(.94*t-root.z*.83+root.x*.38);
 float breeze=gust*sin(wave)+.36*sin(local+root.z);
 float ripple=sin(3.6*t+phase+wave*.45);
 float flex=.72+.38*traits.w;
 vec2 bend=flex*vec2(.218*breeze,.106*cos(wave*.87+phase*.5)+.034*ripple);
 vec3 p=pos,N=normal;
 float part=detail.x,v=detail.y;
 bool head=part>1.5;
 float h=head?1.:pos.y;
 if(head){
  p*=traits.x;
  // Outer petals flex in the breeze and open as the wave reaches them.
  float open=.5+.5*sin(t*1.73+phase-root.z*.91);
  float rim=v*v*step(part,2.5);
  float flutter=(.073*ripple*(.6+pos.x)+.15*(1.-open))*rim;
  p.xz*=1.+(.14*open-.075)*rim;
  N.y+=.12*rim*ripple;
  p.y+=traits.x*flutter;
  mat2 tilt=rot(-traits.z+.22*breeze+.082*ripple);
  p.yz=tilt*p.yz;N.yz=tilt*N.yz;
  mat2 turn=rot(.86*sin(phase)+.15*sin(wave+phase));
  p.xz=turn*p.xz;N.xz=turn*N.xz;
  mat2 nod=rot(-1.48*bend.x);
  p.xy=nod*p.xy;N.xy=nod*N.xy;
  p.y+=root.w;
 }else{
  p.y*=root.w;
  p.x+=.029*h*sin(local+pos.z*12.)*abs(pos.x)*6.;
  mat2 spin=rot(phase);
  p.xz=spin*p.xz; N.xz=spin*N.xz;
 }
 // Bend around anchored roots and shorten the vertical span as the stalk leans.
 p.xz+=h*h*root.w*bend;
 p.y-=.66*root.w*h*h*h*dot(bend,bend);
 p+=root.xyz-cam.xyz;
 p.xz=rot(cam.w)*p.xz;
 float z=p.z;
 vec2 frame=rot(light.z)*(p.xy*2.*lens.y+vec2(0.,(1.-2.*lens.x)*z));
 gl_Position=vec4(frame.x/lens.z,frame.y,z*1.002-.085,z);
 vec3 sun=normalize(vec3(-.7,.69,.32));
 float diffuse=abs(dot(N,sun));
 float edge=pow(max(0.,1.-abs(dot(normalize(N),normalize(p)))),3.);
 vec3 base;
 if(head){
  vec3 bloom=mix(pigment,pigment*vec3(1.,.63,.85),traits.w);
  base=part>3.5?mix(vec3(.1,.05,.025),vec3(.5,.28,.07),v*v):part>2.5?vec3(1.,.61,.08)*(.63+.5*v):mix(bloom*vec3(.48,.23,.38),bloom,smoothstep(0.,.72,v))+.125*pow(v,7.);
  base*=.69+.38*diffuse+.14*edge+.048*sin(wave);
  base+=vec3(.21,.13,.064)*diffuse*v*v;
  float cluster=.5+.5*sin(root.x*3.+root.z*1.7);
  float start=.1+.32*traits.w+.39*cluster;
  float glow=smoothstep(start,start+.19,light.y)*(.55+.45*cluster);
  base*=1.-.55*light.y*(1.-glow);
  base=mix(base*mix(vec3(1.),vec3(1.,.65,.78),light.x),base*vec3(1.18,.84,1.43)+vec3(.23,.12,.23)*(edge+pow(v,5.))+vec3(1.,.83,.45)*pow(1.-v,3.),glow);
 }else{
  base=mix(vec3(.039,.105,.049),vec3(.49,.74,.195),(.25+.75*diffuse)*h*(.53+.46*traits.w));
  base*=palette(vec3(1.),vec3(.88,.57,.52),vec3(.29,.39,.82));
 }
 color=mix(base,mist()*.86,clamp(1.-exp(-mix(.034,.075,smoothstep(1.4,5.,cam.y))*max(0.,length(p)-1.)),0.,1.));
}`,`in vec3 color;out vec4 result;void main(){result=vec4(color,1.);}`);
const specs=[
 {k:0,count:26,lo:11,width:.63,size:.105,cy:.48,part:3},                                   // rose
 {k:1,count:9,lo:9,width:.48,size:.255,cy:.19,part:3},                                     // poppy
 {k:1,count:14,lo:14,width:.205,size:.255,cy:.19,part:3},                                  // daisy
 {k:2,count:6,lo:6,width:.34,size:.07,cy:.16,part:3},                                      // tulip
 {k:3,count:6,lo:6,width:.33,size:.09,cy:.22,part:3},                                      // lily
 {k:4,count:26,lo:14,width:.2,size:.42,cy:.13,part:4},                                     // sunflower
 {k:0,count:22,lo:12,width:.5,size:.15,cy:.33,part:3,shrink:.55,l0:.13,l1:.42,ruffle:2.4}  // peony
];
// Build curved, double-sided petal surfaces and their normals at three levels of detail.
function model(species,lod){
 const vertices=[],indices=[];
 function grid(nx,ny,part,fn){
  const start=vertices.length/8;
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   const u=i/nx,v=j/ny,p=fn(u,v),du=fn(u+.001,v),dv=fn(u,v+.001);
   const [a,b,c]=du.map((x,k)=>x-p[k]),[d,e,f]=dv.map((x,k)=>x-p[k]);
   const n=[b*f-c*e,c*d-a*f,a*e-b*d],len=Math.hypot(...n)||1;
   vertices.push(...p,...n.map(x=>x/len),part,v);
   const s=start+i+j*(nx+1);
   if(i*j)indices.push(s-nx-2,s-nx-1,s,s-nx-2,s,s-1);
  }
 }
 function polar(a,r,w,y){return [cos(a)*r-sin(a)*w,y,sin(a)*r+cos(a)*w]}
 if(lod<2){
  grid(lod?3:6,lod?2:5,0,(u,v)=>polar(u*tau,.006,0,v));
  for(let i=0;i<(lod?5:10);i++){
   const angle=i*2.4,base=.08+i*(lod?.14:.07);
   grid(lod?1:2,lod?2:5,1,(u,v)=>polar(angle,v*.19,(u-.5)*.079*sin(v*PI),base+.17*v+.064*sin(PI*v)+.027*Math.abs(u-.5)));
  }
 }
 for(let i=0;i<[17,7,2][lod];i++){
  const a=i*2.4,b=.19*rand(),l=.28+.51*rand();
  grid(1,lod?1:3,0,(u,v)=>polar(a,b+.17*v*v,(u-.5)*(.014+.008*rand())*(1.01-v),v*l));
 }
 if(lod===2){
  grid(10,1,2,(u,v)=>polar(u*tau,v*(.85+.13*cos(5*u*tau)),0,.24*v+.14*cos(5*u*tau)*v));
 }else{
  const sp=specs[species],k=sp.k;
  const count=lod?sp.lo:sp.count;
  for(let i=0;i<count;i++){
   const q=i/count,ring=i%2,layered=k===0;
   const shrink=sp.shrink||.78,ruf=sp.ruffle||1;
   let angle=i*2.39996;
   if(k===2||k===3)angle=i*tau/count+(k===3?.1:0);
   if(k===4)angle=Math.floor(i/2)*2*tau/count+ring*tau/count;
   const length=layered?1-shrink*q:k===4?(ring?.88:1)-.05*rand():1-.12*rand();
   const width=sp.width*length*(k===4?sp.count/count:1)*(k===3?(ring?1.12:.94):1);
   const lift=layered?(sp.l0||.19)+(sp.l1||.58)*q:.09+.23*rand();
   grid(lod?3:9,lod?3:6,2,(u,v)=>{
    const w=2*u-1;
    let radius,span,y;
    if(k===2){
     // Tulip: an upright cup of overlapping petals.
     radius=length*(.07+.46*sin(2.55*v))*(1-.25*w*w);
     span=width*w*(.3+.7*sin(2.8*v))*(1-.5*v*v*v);
     y=.66*v+.06*sin(PI*v)+.05*w*w*v+.03*ring;
    }else if(k===3){
     // Lily: six pointed petals that curl back at the tips.
     radius=1.1*length*(.05+.95*v);
     span=width*w*sin(PI*Math.pow(v,.75));
     y=.1+.62*v-.8*v*v+.12*w*w*v+.035*ring;
    }else if(k===4){
     // Sunflower: two rings of ray petals around a dark seed disc.
     radius=length*(.34+.66*v);
     span=width*w*sin(PI*Math.pow(v,.55));
     y=.09+.03*ring+.05*sin(PI*v)-.06*v*v+.02*w*w;
    }else{
     // Rose, peony, poppy and daisy share the layered-petal formula.
     radius=length*(.035+v*(1-.26*w*w))*(layered?1-.32*q*v:1);
     span=width*w*(.08+.96*sin(2.36*v));
     const wave=(sin(12*w+i)*.026+cos(6*w+i)*.041)*ruf;
     y=lift*v+.23*w*w*v+.09*sin(v*PI)+v*v*wave+.055*q+(layered?.18*q*sin(PI*v):.035*sin(i*32.2)*w);
    }
    return polar(angle,radius,span,y);
   });
  }
  grid(lod?8:24,lod?3:7,sp.part,(u,v)=>polar(tau*u,sp.size*sin(v*PI*.5),0,sp.cy-v*v*.145+.025*cos(12*tau*u)*sin(19*v)));
 }
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);
 const buffer=()=>gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 function attr(id,size,stride,offset,divisor){
  gl.enableVertexAttribArray(id);gl.vertexAttribPointer(id,size,gl.FLOAT,false,stride*4,offset*4);gl.vertexAttribDivisor(id,divisor);
 }
 buffer();gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
 attr(0,3,8,0,0);attr(1,3,8,3,0);attr(2,2,8,6,0);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
 const instances=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,instances);
 attr(3,4,11,0,1);attr(4,4,11,4,1);attr(5,3,11,8,1);
 const data=new Float32Array(plants.length*11);
 let offset=0;
 return {push(row){data.set(row,offset);offset+=11},render(){
  if(!offset)return;
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,instances);
  gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,offset),gl.DYNAMIC_DRAW);
  gl.drawElementsInstanced(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0,offset/11);
  offset=0;
 }};
}
const NS=specs.length;
const batches=Array.from({length:2*NS+1},(_,i)=>model(i%NS,Math.floor(i/NS)));
return function render(clock,z,altitude,horizon,yaw,dusk,night,side=0,bank=0){
 const w=surface.width,h=surface.height,aspect=w/h;
 const x=trail(z)+side,y=land(x,z)+altitude;
 const c=[x,y,z,yaw],l=[horizon,.89,aspect,clock],t=[dusk,night,bank];
 gl.viewport(0,0,w,h);gl.clear(gl.DEPTH_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);
 gl.bindVertexArray(null);sky(c,l,t);gl.drawArrays(gl.TRIANGLES,0,3);
 gl.enable(gl.DEPTH_TEST);flowers(c,l,t);
 const ca=cos(yaw),sa=sin(yaw),spread=(aspect+Math.abs(bank))*.562;
 const back=Math.min(17,1+32*Math.max(0,spread*Math.abs(sa)-ca));
 const start=Math.max(0,80+Math.floor((z+1-back)/.212))*132;
 const end=Math.min(plants.length,(81+Math.ceil((z+1+32*(ca+spread*Math.abs(sa)))/.212))*132);
 const left=Math.floor((x+16.83+Math.min(0,32*(sa-spread*ca))-.65)/33.66);
 const right=Math.floor((x+16.83+Math.max(0,32*(sa+spread*ca))+.65)/33.66);
 for(let tile=left;tile<=right;tile++)
 for(let i=start;i<end;i++){
  const plant=plants[i],dz=plant.z-z,dx=plant.x-x+tile*33.66;
  const depth=dz*ca+dx*sa;
  if(depth>32||depth<.08||Math.abs(dx*ca-dz*sa)>depth*spread+.62)continue;
  const distance=dx*dx+dz*dz+(altitude-plant.h)**2;
  const row=plant.data;
  row[0]=plant.x+tile*33.66;
  batches[distance>49?2*NS:plant.type+(distance>4.6225?NS:0)].push(row);
 }
 for(const batch of batches)batch.render();
};
}

// Canvas fallback for devices without a WebGL2 context. Project each plant at its own depth.
function fallback(surface,plants,trail,land,ease){
 const ctx=surface.getContext('2d'),{sin,cos}=Math;
 return (clock,z,alt,horizon,yaw,dusk,night,side=0,bank=0)=>{
  const w=surface.width,h=surface.height,sky=ctx.createLinearGradient(0,0,0,h*horizon);
  const blend=(a,b,c)=>'rgb('+a.map((v,i)=>Math.round((v+(b[i]-v)*dusk)*(1-night)+c[i]*night)).join(',')+')';
  sky.addColorStop(0,blend([167,105,87],[119,50,85],[16,19,52]));
  sky.addColorStop(1,blend([255,204,132],[255,129,128],[83,73,130]));
  ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);ctx.fillStyle=blend([57,88,45],[67,52,43],[19,32,50]);ctx.fillRect(0,h*horizon,w,h);
  for(const [u,v,a] of [[.19,horizon-.12+.16*dusk,1-night],[.81,horizon-.02-(.25+.115*ease((clock-14)/3.6))*night,night]]){
   ctx.globalAlpha=a;ctx.fillStyle='#fffadf';ctx.shadowColor='#fff5ce';ctx.shadowBlur=h*.045;
   ctx.beginPath();ctx.arc(w*u,h*v,h*.026,0,6.29);ctx.fill();
  }
  ctx.globalAlpha=1;ctx.shadowBlur=0;
  const cx=trail(z)+side,cy=land(cx,z)+alt;
  for(let i=Math.min(plants.length,(80+Math.floor((z+17)/.212))*132)-1;i>=0;i--){
   const p=plants[i],d=p.z-z;if(d<-.4)break;
   const a=p.x-cx,depth=cos(yaw)*d+sin(yaw)*a;
   if(depth<.16)continue;
   const k=.89*h/depth,x=w/2+k*(cos(yaw)*a-sin(yaw)*d);
   if(x<-.4*k||x>w+.4*k)continue;
   const y=h*horizon+k*(cy-p.data[1]-p.h+.032*sin(clock*2.3+p.data[5])),r=p.r*k*(1+.078*sin(clock*1.73+p.data[5]));
   const wind=sin(1.92*clock-p.x*1.24-p.z*.71)+.39*sin(2.86*clock+p.data[5]+p.z);
   const b=x+.218*k*p.h*wind;
   ctx.strokeStyle=blend([86,119,41],[94,68,32],[37,64,69]);ctx.lineWidth=.034*k;
   ctx.beginPath();ctx.moveTo(x,y+k*p.h);ctx.quadraticCurveTo(x,y+.5*k*p.h,b,y);ctx.stroke();
   ctx.fillStyle='rgb('+p.data.slice(8).map(t=>Math.round(255*t)).join(',')+')';
   ctx.beginPath();
   for(let j=0;j<8;j++){
    const u=j*.785+p.data[5]+.22*wind;ctx.moveTo(b,y);ctx.ellipse(b+r*.52*cos(u),y+r*.4*sin(u),r*.53,r*.28,u,0,6.29);
   }
   ctx.fill();ctx.beginPath();ctx.fillStyle='#ffca55';ctx.arc(b,y,.23*r,0,6.29);ctx.fill();
  }
 };
}
