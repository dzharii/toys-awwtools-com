import {layout,stride} from './scene.js'
import {report} from './music.js'
const canvas=document.querySelector('canvas'),label=document.querySelector('time')
const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,depth:false})
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const motion=document.querySelector('#motion')
let gentle
function setMotion(value){
 gentle=value
 motion.hidden=!reduced.matches
 motion.textContent=gentle?'Full motion':'Less motion'
}
setMotion(reduced.matches)
motion.onclick=()=>setMotion(!gentle)
reduced.addEventListener('change',()=>setMotion(reduced.matches))
const status=document.querySelector('#status')
const viewVertex = `#version 300 es
out vec2 uv;
void main(){
 vec2 q=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
 uv=vec2(q.x,1.-q.y);
 gl_Position=vec4(q*2.-1.,0.,1.);
}
`

const viewFragment = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 frag;
uniform sampler2D sky;
uniform vec4 params,settings,shells[4];
#define aspect params.x
#define t params.y
#define closeUp params.z
#define horizon params.w
#define unit settings.x
#define show settings.y
#define pixel settings.w
float hash(vec2 p){
 vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
float noise(vec2 p){
 vec2 a=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
}
float sq(float x){return x*x;}
float bell(float v){return exp(-v*v);}
vec3 shell(vec2 p,vec4 ev){
 float age=ev.z,k=ev.w;
 vec2 d=(p-ev.xy)*vec2(aspect,1.)/unit;
 d.y-=age*age*.026;
 float r=length(d),rad=(.119+.125*fract(k*7.))*(1.-exp(-age*1.72));
 if(r>rad+.12)return vec3(0);
 vec3 tint=k<.25?vec3(1.,.58,.22):k<.5?vec3(1.,.24,.54):k<.75?vec3(.42,.74,1.):vec3(.79,.49,1.);
 float a=atan(d.y,d.x+.000001)/6.2831853+.5;
 float shine=1.4*exp(-age*6.-r*21.)+.086*bell(r/.115);
 for(int j=0;j<3;j++){
  float count=48.-float(j)*11.;
  float f=fract(a+k+float(j)*.075)*count;
  float id=hash(vec2(floor(f),k+float(j)));
  float tip=rad*(1.-float(j)*.241-id*.21);
  float off=(fract(f)-.26-.48*id)*6.283*r/count;
  float gap=tip-r;
  float width=max(pixel*.72,.0011);
  float ray=bell(off/width)*exp(-abs(gap)*mix(44.,740.,step(gap,0.)));
  float spark=bell(off/(width*2.))*bell(gap/.003);
  shine+=(.38+.62*id)*(ray*(.6+.45*sin(1120.*r+id*44.+age*9.))+spark*1.65);
 }
 return (tint*shine+vec3(.38)*max(0.,shine-.63))*(1.-smoothstep(.83,3.33,age));
}
void main(){
 float depth=uv.y-horizon;
 bool water=depth>0.;
 float z=max(0.,depth)/(1.-horizon);
 float x=(uv.x-.5)*aspect;
 float eye=.009*sin(t*.123);
 float wave=0.,chop=0.,offset=0.;
 if(water){
  vec2 p=vec2(x*14./(.27+z),log(.13+z)*147.);
  wave=noise(p+vec2(.52,-1.23)*t)-.5;
  chop=noise(p*vec2(.32,.49)+vec2(-.23,.6)*t)-.5;
  offset=(wave+.74*chop)*(.004+.047*z+.02*closeUp);
 }
 float sy=water?1.-z*.86+wave*.063+chop*.064:1.+depth/.61;
 float sx=.5+(x+offset)/max(2.72,aspect*1.06)+eye;
 vec3 c=textureLod(sky,vec2(sx,clamp(sy,0.,1.)),0.).rgb;
 if(water){
  float gleam=smoothstep(.18,.51,wave+chop*.57);
  c=c*(.53-.29*z+wave*.16)+mix(vec3(.048,.022,.115),vec3(.063,.044,.152),z);
  c+=vec3(.17,.12,.27)*gleam*(.22+.72*z);
  vec3 town=textureLod(sky,vec2(sx,.987+.009*chop),1.2).rgb;
  c+=town*town*(.44+wave)*exp(-z*9.);
  c+=vec3(.22,.12,.33)*exp(-sq(x/.39))*(.21+.65*gleam);
 }else{
  c+=max(c.g-.62,0.)*.24*sin(t*1.5+sx*1700.+sy*710.);
 }
 vec3 fx=vec3(0.);
 if(show>0.){
  for(int j=0;j<4;j++){
   vec4 ev=shells[j];
   if(ev.w<=0.)continue;
   vec2 point=water?vec2(uv.x+offset*1.6/aspect,horizon-z*.64+wave*.081):uv;
   vec3 light=shell(point,ev);
   if(water){
    float k=ev.w;
    vec3 hue=k<.25?vec3(1.,.58,.22):k<.5?vec3(1.,.24,.54):k<.75?vec3(.42,.74,1.):vec3(.79,.49,1.);
    float column=bell(((point.x-ev.x)*aspect+chop*.09)/(.12*unit));
    light=light*(.64+.85*wave)+hue*(column*(.16+.72*max(0.,wave+chop))*(1.-smoothstep(.18,2.65,ev.z))*(.6+.4*z));
   }
   fx+=light*show;
  }
 }
 for(int i=0;i<10;i++){
  if(float(i)>=settings.z)break;
  float fi=float(i),seed=fi*53.3;
  float period=i==0?8.:(i%2==0?9.6:7.5);
  float tick=(t+(i==0?0.:fi*2.71))/period;
  float f=fract(tick);
  float id=hash(vec2(fi+5.,floor(tick)));
  float landing=(fi+.16+id*.68)/settings.z;
  if(i==0&&mod(floor(tick),6.)==4.)landing=.46;
  float hit=horizon+(.085+fract(id*7.)*.59+closeUp*.12)*(1.-horizon);
  float age=(f-.72)*period;
  float fall=clamp(-age/(period*.72),0.,1.);
  float headY=hit-fall*(hit+.18);
  float lean=(.10+.25*id)*mix(.58,1.,unit);
  float headX=(landing-uv.x)*aspect+lean*(hit-headY)+.005*sin((t-max(0.,age))*1.46+seed);
  // Bound the trail, distorted reflection and impact rings before shading.
  if(abs(headX)>(.29+.12*closeUp)*unit+.044)continue;
  float dy=(headY-uv.y)/unit;
  float scale=(.49+.64*fract(id*23.))*(1.+closeUp*.77);
  float len=(.085+.165*id)*scale;
  vec3 hue=i%3==2?vec3(.38,.63,1.):vec3(1.,.27,.68);
  if(age<0. && dy>-.06 && dy<len && abs(headX+max(dy,0.)*lean*unit)<.09*unit){
   float dx=(headX+max(dy,0.)*lean*unit)/unit+.00082*sin(dy*160.+t*4.+seed);
   float dist=length(vec2(dx,min(0.,dy)));
   float w=max(.00175*scale,pixel*.8);
   float u=clamp(dy/len,0.,1.);
   vec3 tint=mix(hue,vec3(1.,.89,.36),smoothstep(.18,.83,u));
   float rr=length(vec2(dx,dy));
   fx+=tint*(1.-smoothstep(0.,1.,u))*(1.8*bell(dist/w)+.42*exp(-dist/(w*4.)));
   fx+=vec3(1.,.96,.98)*1.78*bell(rr/(w*2.13))+hue*.47*exp(-rr/(w*7.));
  }
  if(!water)continue;
  if(age<0.){
   if(abs(headX)>.115*unit+.04)continue;
   float dx=(headX+offset*.67)/unit;
   float reflected=(uv.y-hit-(hit-headY)*.56)/unit;
   fx+=hue*exp(-abs(dx)/.013)*bell(reflected/.134)*(.38+.62*wave);
   fx+=vec3(.96,.83,1.)*bell(dx/.005)*bell(reflected/.016)*.63;
  }else if(age<2.1){
   vec2 d=vec2(headX+offset*.05,(uv.y-hit)*mix(4.3,2.65,closeUp))/unit;
   float rad=length(d);
   float size=(.066+.049*id)*(1.+closeUp*1.3);
   float a=age/2.1;
   float r=size*sqrt(a);
   float ripple=bell((rad-r)/.003)+.62*bell((rad-r*.72)/.003)+.3*bell((rad-r*.45)/.004);
   fx+=(vec3(.82,.69,1.)*ripple*.71+hue*.2*bell((rad-r)/.013))*(1.-a);
   fx+=vec3(1.,.67,.93)*2.*exp(-age*7.-rad*58.);
  }
 }
 vec2 center=vec2(x,uv.y-(.362-.109*closeUp))/min(.142,.21*aspect);
 float mask=exp(-pow(abs(center.x*.386),4.)-pow(abs(center.y*.815),4.));
 c=mix(c,vec3(.064,.034,.144),mask*.61)+fx*(1.-mask*.88);
 c*=1.-.34*dot(uv-.5,uv-.5);
 frag=vec4(c+(hash(gl_FragCoord.xy)-.5)*.009,1.);
}
`

const overlayVertex = `#version 300 es
layout(location=0) in vec2 position;
layout(location=1) in vec2 tex;
layout(location=2) in vec4 tint;
out vec2 uv;
out vec4 light;
void main(){uv=tex;light=tint;gl_Position=vec4(position,0.,1.);}
`

const overlayFragment = `#version 300 es
precision highp float;
in vec2 uv;
in vec4 light;
uniform sampler2D atlas;
out vec4 frag;
void main(){frag=texture(atlas,uv)*light;}
`
async function load(src){
 const image=new Image()
 image.src=src
 await image.decode()
 return image
}
function program(v,f){
 const p=gl.createProgram()
 for(const [source,type] of [[v,gl.VERTEX_SHADER],[f,gl.FRAGMENT_SHADER]]){
  const s=gl.createShader(type)
  gl.shaderSource(s,source)
  gl.compileShader(s)
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
  gl.attachShader(p,s)
 }
 gl.linkProgram(p)
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
 return p
}
function texture(image){
 const tex=gl.createTexture()
 gl.bindTexture(gl.TEXTURE_2D,tex)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
 if(image){
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  gl.generateMipmap(gl.TEXTURE_2D)
 }else gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 return tex
}
let raf
async function start(){
 if(!gl)throw Error('WebGL 2 unavailable')
 const [sky,atlas]=await Promise.all([load('shore.webp'),load('atlas.webp')])
 const view=program(viewVertex,viewFragment),overlay=program(overlayVertex,overlayFragment)
 const background=texture(sky),sprites=texture(atlas),target=texture()
 const fb=gl.createFramebuffer()
 const loc=['params','settings','shells[0]'].map(name=>gl.getUniformLocation(view,name))
 const vao=gl.createVertexArray()
 gl.bindVertexArray(vao)
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ARRAY_BUFFER,128*6*stride*4,gl.DYNAMIC_DRAW)
 for(let i=0;i<3;i++){
  gl.enableVertexAttribArray(i)
  gl.vertexAttribPointer(i,i===2?4:2,gl.FLOAT,false,stride*4,i*8)
 }
 gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
 const limit=gl.getParameter(gl.MAX_TEXTURE_SIZE)
 let W,H,quality=1,previous=0,elapsed=0,frames=0,spent=0,good=0,last=''
 function render(ms){
  raf=requestAnimationFrame(render)
  if(document.hidden){previous=0;return}
  const dt=previous?ms-previous:0
  if(gentle&&previous&&dt<65)return
  previous=ms
  elapsed+=Math.min(dt,1000)/1000
  if(!gentle&&dt>0){
   spent+=dt
   if(++frames===90 || spent>=1800){
    const mean=spent/frames
    good=mean<18?good+1:0
    if(mean>22)quality=Math.max(.48,quality*.84)
    else if(good>=3){quality=Math.min(1,quality+.06);good=0}
    frames=spent=0
   }
  }
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h){previous=0;return}
  const scale=Math.min(devicePixelRatio,limit/Math.max(w,h),Math.sqrt(8500000/(w*h)))
  const cw=Math.round(w*scale),ch=Math.round(h*scale)
  if(cw!==canvas.width||ch!==canvas.height){canvas.width=cw;canvas.height=ch}
  const res=Math.min(1,Math.sqrt(2440000/(cw*ch)))*quality
  const rw=Math.max(1,Math.round(cw*res)),rh=Math.max(1,Math.round(ch*res))
  const frame=layout(cw,ch,elapsed,new Date(),gentle)
  if(last!==frame.date+frame.time+frame.year){
   last=frame.date+frame.time+frame.year
   label.textContent=frame.date+' '+frame.year+' '+frame.time
  }
  report(frame.report)
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
  if(W!==rw||H!==rh){
   W=rw;H=rh
   gl.bindTexture(gl.TEXTURE_2D,target)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,target,0)
  }
  gl.viewport(0,0,W,H)
  gl.disable(gl.BLEND)
  gl.bindVertexArray(null)
  gl.useProgram(view)
  gl.bindTexture(gl.TEXTURE_2D,background)
  frame.settings[3]=1/Math.min(W,H)
  gl.uniform4fv(loc[0],frame.params)
  gl.uniform4fv(loc[1],frame.settings)
  gl.uniform4fv(loc[2],frame.events)
  gl.drawArrays(gl.TRIANGLES,0,3)
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null)
  gl.blitFramebuffer(0,0,W,H,0,0,cw,ch,gl.COLOR_BUFFER_BIT,gl.LINEAR)
  gl.bindFramebuffer(gl.FRAMEBUFFER,null)
  gl.viewport(0,0,cw,ch)
  gl.enable(gl.BLEND)
  gl.useProgram(overlay)
  gl.bindTexture(gl.TEXTURE_2D,sprites)
  gl.bindVertexArray(vao)
  gl.bufferSubData(gl.ARRAY_BUFFER,0,frame.data)
  gl.drawArrays(gl.TRIANGLES,0,frame.data.length/stride)
 }
 status.textContent=''
 raf=requestAnimationFrame(render)
}
function fail(e){status.textContent=gl?'Unable to load the sky. Reload to try again.':'Enable WebGL 2 in your browser and reload to see the animation.';console.error(e)}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(raf)})
canvas.addEventListener('webglcontextrestored',()=>start().catch(fail))
start().catch(fail)
