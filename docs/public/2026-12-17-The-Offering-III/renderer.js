import {sculpt,headVS,headFS} from './keeper.js'
export {program,tex,attr,buffer,size,load,quadVert}
export function setMotion(on){reduced=on}
const sin=Math.sin,cos=Math.cos,pi=Math.PI;
export const clamp=x=>Math.min(1,Math.max(0,x))
export const smooth=x=>clamp(x)**2*(3-2*clamp(x))
export let reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const quadVert=`attribute vec2 a;
varying vec2 st;
void main(){st=vec2(.5+.5*a.x,.5-.5*a.y);gl_Position=vec4(a,0.,1.);}`
const shader=`precision highp float;
varying vec2 st;
uniform sampler2D plate,grain;
uniform float t,awake,voice,wide,gaze,power,joy,heat,entry;
uniform vec2 fit;
float spot(vec2 q){return exp(-dot(q,q));}
float n(vec2 p){return texture2D(grain,p/128.).r;}
float smoke(vec2 q){
 vec2 v=q*vec2(6.,3.)+vec2(t*.13,t*.39);
 v.x+=n(v*1.5+t*.22)*1.9;
 float a=n(v)*.48+n(2.35*v+t*.13)*.28+n(5.4*v)*.16+n(12.2*v)*.08;
 return smoothstep(.3,.88,a);
}
void main(){
 vec2 uv=vec2((st.x-.5)*fit.x+.5,st.y*fit.y);
 vec2 p=uv*vec2(1672.,941.);
 vec3 c=texture2D(plate,uv).rgb;
 float w=sin(t*3.9)+.6*sin(t*8.7)+.37*sin(t*15.7);
 float f=sin(uv.x*49.+t*6.)+.62*sin(uv.x*99.-t*10.)+.43*w;
 float side=abs(uv.x-.5);
 float fire=smoothstep(.25,.43,side)*smoothstep(.41,.7,uv.y);
 c*=.94+.03*w+fire*.11*f+.08*awake;
 vec2 s=vec2(side,uv.y);
 c+=vec3(1.,.43,.085)*(.11+.038*f+heat*.24)*spot((s-vec2(.48,.72))*vec2(9.,4.));
 c+=vec3(1.,.38,.052)*(.24+.07*f+heat*.42)*spot((s-vec2(.253,.57))*vec2(28.,14.));
 float haze=spot((s-vec2(.292,.41))*vec2(10.,2.9))+.6*spot((s-vec2(.45,.44))*vec2(15.,4.));
 if(haze>.006)c+=vec3(.55,.69,.77)*smoke(uv*vec2(3.,1.7))*.36*haze;
 c+=vec3(1.,.5,.15)*.15*heat*spot((uv-vec2(.5,.83))*vec2(3.,6.));
 // Contact shadow behind the head and inside the collar.
 c*=1.-.76*spot((p-vec2(840.,247.))/vec2(76.,46.));
 vec2 hand=(p-vec2(839.,634.))/vec2(95.,45.);
 vec2 gem=(p-vec2(841.,430.))/vec2(44.,75.);
 c+=vec3(1.,.49,.09)*((.19*awake+.21*voice+.045*w*awake+power)*spot(gem)+(.16*awake+.98*power)*spot(hand));
 c+=vec3(1.,.45,.09)*power*.25*spot(hand*.4);
 // Narrow ribbons of light run from the palms into the jewel.
 if(power>.005 && abs(p.x-841.)<140. && p.y<651. && p.y>423.){
  float a=(636.-p.y)/206.;
  float phase=14.*a-t*6.;
  float radius=sin(3.14159*a)*32.;
  float dx=p.x-841.;
  float ray1=(dx+sin(phase)*radius);
  float ray2=(dx+cos(phase+1.9)*radius*1.53);
  float flare=spot(vec2(ray1*.31,0.))*.36+spot(vec2(ray2*.22,0.))*.18;
  c+=vec3(1.,.53,.1)*power*(flare+.15*spot(vec2(dx*.017,0.)))*smoothstep(0.,.16,a)*(1.-smoothstep(.78,1.,a));
 }
 float border=1.-smoothstep(.43,.5,side)*smoothstep(1.,1.19,fit.x);
 float foot=1.-smoothstep(.82,1.005,uv.y)*smoothstep(1.,1.27,fit.y);
 float vignette=1.-.44*smoothstep(.38,.73,length(st-.5));
 c*=border*foot*vignette;
 c*=1.-entry*.12;
 gl_FragColor=vec4(c+vec3(.022,.012,.009),1.);
}`
const dustVS=`attribute vec4 seed;uniform float t,scale,heat;varying float light;
void main(){
 float v=fract(seed.y+t*(.013+.05*seed.z));
 float x=seed.x+.022*sin(t*.43+seed.w*120.+v*4.);
 gl_Position=vec4(2.*x-1.,v*2.-1.,0.,1.);
 gl_PointSize=(2.+seed.w*8.+heat*4.)*scale;
 light=sin(3.14159*v)*(.92+.65*sin(t*2.+seed.x*100.))*seed.w;
}`
const dustFS=`precision mediump float;varying float light;void main(){vec2 p=gl_PointCoord-.5;
float d=dot(p,p);gl_FragColor=vec4(vec3(1.,.48,.08)*(exp(-d*80.)+.24*exp(-d*11.))*light,1.);}`
function program(gl,vs,fs){
 const pr=gl.createProgram()
 for(let [kind,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
 const sh=gl.createShader(kind);gl.shaderSource(sh,src);gl.compileShader(sh)
 if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
 gl.attachShader(pr,sh)}
 gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr))
 gl.useProgram(pr)
 const uniforms={}
 const loc=k=>uniforms[k]??(uniforms[k]=gl.getUniformLocation(pr,k))
 return {use:()=>gl.useProgram(pr),loc,attr:name=>gl.getAttribLocation(pr,name),set(data){for(let k in data)gl.uniform1f(loc(k),data[k])}}
}
function tex(gl,image,unit=0){
 gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
 if(unit){let a=Uint8Array.from({length:128*128},()=>Math.random()*256);gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,128,128,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,a)}
 else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 for(let axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,unit?gl.REPEAT:gl.CLAMP_TO_EDGE)
}
function buffer(gl,arr){
 const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr),gl.STATIC_DRAW);return b
}
function attr(gl,b,a,size,stride=0,offset=0){
 gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,size,gl.FLOAT,false,stride*4,offset*4)
}
function size(el,m){
 let w=Math.floor(innerWidth*m),h=Math.floor(innerHeight*m)
 if(el.width!==w||el.height!==h){el.width=w;el.height=h}
}
const coinVS=`attribute vec3 xyz,norm;attribute vec2 uv;uniform vec4 pos;uniform vec2 rot;varying vec3 N;varying vec2 v;
void main(){
 vec2 c=cos(rot),s=sin(rot);
 mat3 M=mat3(c.x,0.,s.x,0.,1.,0.,-s.x,0.,c.x)*mat3(1.,0.,0.,0.,c.y,s.y,0.,-s.y,c.y);
 vec3 p=M*xyz;N=M*norm;v=uv;
 gl_Position=vec4(pos.xy+pos.zw*p.xy,p.z*.5,1.);
}`
const coinFS=`precision mediump float;varying vec3 N;varying vec2 v;uniform sampler2D coin;
void main(){
 vec3 n=normalize(N);
 vec3 gold=v.x<0.?vec3(.77,.42,.057):texture2D(coin,v).rgb;
 float diff=abs(dot(n,vec3(-.36,.45,.8)));
 float spec=pow(abs(dot(n,normalize(vec3(.17,.23,1.)))),20.);
 gl_FragColor=vec4(gold*(.83+.57*diff)+vec3(1.,.77,.26)*(.4*spec+.08),1.);
}`
const glintVS=`attribute vec4 glow;varying float light;
void main(){light=glow.w;gl_PointSize=glow.z;gl_Position=vec4(glow.xy,.0,1.);}`
const glintFS=`precision mediump float;varying float light;
void main(){vec2 p=gl_PointCoord-.5;float k=dot(p,p);float a=light*(exp(-k*22.)*.3+exp(-k*340.));gl_FragColor=vec4(vec3(1.,.51,.065)*a,a*.68);}`
function makeMint(el,img){
 const gl=el.getContext('webgl',{alpha:true,antialias:true})
 if(!gl){const ctx=el.getContext('2d');return (items,m)=>{size(el,m);ctx.setTransform(m,0,0,m,0,0);ctx.clearRect(0,0,innerWidth,innerHeight)
 for(let [x,y,r,a,b] of items){ctx.save();ctx.translate(x,y);ctx.rotate(b);ctx.scale(.15+.85*Math.abs(cos(a)),1);ctx.drawImage(img,-r,-r,2*r,2*r);ctx.restore()}}}
 let glint=program(gl,glintVS,glintFS),sparks=buffer(gl,[]),pr=program(gl,coinVS,coinFS),mesh=[]
 tex(gl,img)
 gl.generateMipmap(gl.TEXTURE_2D)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 for(let i=0;i<32;i++){
 const at=(j,z,edge=false)=>{
 const x=cos(j*pi/16),y=sin(j*pi/16)
 return edge?[x,y,z*.098,x,y,0,-1,-1]:[x,y,z*.098,0,0,z,.5+.47*x,.5-.48*y]}
 for(let z of [1,-1])mesh.push(0,0,z*.098,0,0,z,.5,.5,...at(i,z),...at(i+1,z))
 let a=at(i,1,true),b=at(i+1,1,true),c=at(i,-1,true),d=at(i+1,-1,true)
 mesh.push(...a,...b,...c,...b,...c,...d)
 }
 let b=buffer(gl,mesh)
 const bind=()=>{pr.use();attr(gl,b,pr.attr('xyz'),3,8);attr(gl,b,pr.attr('norm'),3,8,3);attr(gl,b,pr.attr('uv'),2,8,6)}
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL)
 return (items,m)=>{
 size(el,m);gl.viewport(0,0,el.width,el.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 if(!items.length)return
 const points=[]
 for(let [x,y,r,a,b] of items){
 const k=.41+.23*cos(a*2.)
 points.push(2*x/innerWidth-1,1-2*y/innerHeight,6*r*m,k)
 if(!reduced) for(let i=0;i<4;i++){
  const sx=x+sin(2.7*b+i*21.)*r*(1+i*.6)
  const sy=y+r*(i+1)*.92+cos(2.*a+i)*r
  points.push(2*sx/innerWidth-1,1-2*sy/innerHeight,(.6+.34*cos(b+i))*r*m,.78-i*.15)
 }
 }
 glint.use()
 gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE)
 for(let a of ['xyz','norm','uv'])gl.disableVertexAttribArray(pr.attr(a))
 gl.bindBuffer(gl.ARRAY_BUFFER,sparks);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(points),gl.STREAM_DRAW)
 attr(gl,sparks,glint.attr('glow'),4);gl.drawArrays(gl.POINTS,0,points.length/4)
 gl.disableVertexAttribArray(glint.attr('glow'));gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST)
 bind()
 for(let [x,y,r,a,b] of items){
 gl.uniform4f(pr.loc('pos'),2*x/innerWidth-1,1-2*y/innerHeight,2*r/innerWidth,2*r/innerHeight)
 gl.uniform2f(pr.loc('rot'),a,b);gl.drawArrays(gl.TRIANGLES,0,mesh.length/8)}
 }
}
async function load(url){const im=new Image(); im.src=url; await im.decode(); return im}
// The pit and the main scene share a single download and the same fitted mesh.
const models=new Map()
export function model(face){
 if(!models.has(face))models.set(face,load(face.texture).then(image=>{
  const map=document.createElement('canvas')
  map.width=map.height=512
  const ctx=map.getContext('2d')
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(image,0,0,512,512)
  return {face,image,map,...sculpt(face)}
 }))
 return models.get(face)
}
export function portrait(gl,{face,map,vertices,indices}){
 const pr=program(gl,headVS,headFS)
 const points=buffer(gl,vertices)
 const triangles=gl.createBuffer()
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,triangles)
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW)
 gl.activeTexture(gl.TEXTURE0+3)
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,map)
 gl.generateMipmap(gl.TEXTURE_2D)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 for(const edge of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,edge,gl.CLAMP_TO_EDGE)
 gl.uniform1i(pr.loc('portrait'),3)
 gl.uniform4f(pr.loc('eyes'),...face.eyes)
 gl.uniform4f(pr.loc('mouth'),...face.mouth)
 gl.uniform2f(pr.loc('origin'),...face.origin)
 pr.set({scale:face.scale,chin:face.chin,eyeHeight:face.eyeHeight})
 const a=pr.attr('xyz'),b=pr.attr('rig')
 return (state,fitX,fitY,flip=1)=>{
  const {t,voice,gaze,awake,joy}=state
  const yaw=reduced?0:gaze*.055+.006*Math.sin(t*.61)*awake
  const nod=reduced?0:.022*voice+.017*joy+.014*Math.abs(gaze)-.04*(1-awake)
  const blink=reduced?0:Math.pow(Math.max(0,Math.cos(t*1.4+.34*Math.sin(t*.82))),116)
  pr.use();pr.set({...state,flip,yaw,nod,awake:awake*(1-blink)})
  gl.uniform2f(pr.loc('fit'),fitX,fitY)
  attr(gl,points,a,3,6);attr(gl,points,b,3,6,3)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,triangles)
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
  gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0)
  gl.disableVertexAttribArray(a);gl.disableVertexAttribArray(b)
  gl.disable(gl.BLEND)
 }
}
export function flatPortrait(ctx,{face,image},state){
 ctx.save()
 ctx.translate(...face.origin);ctx.scale(face.scale,face.scale)
 ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(704,0);ctx.lineTo(704,730)
 ctx.lineTo(352,846);ctx.lineTo(0,730);ctx.closePath();ctx.clip()
 ctx.filter='brightness(78%) contrast(128%)'
 ctx.drawImage(image,0,0,704,880)
 ctx.filter='none'
 const [x,y,r]=face.mouth
 if(state.voice>0){
  ctx.fillStyle='#210e04';ctx.beginPath();ctx.ellipse(x,y+13*state.voice,r*.81,17*state.voice,0,0,7);ctx.fill()
 }
 for(const i of [0,2]){
  ctx.fillStyle='rgba(255,177,46,'+state.awake*.53+')'
  ctx.shadowColor='#ffaf26';ctx.shadowBlur=9;ctx.beginPath()
  ctx.ellipse(face.eyes[i]+state.gaze*9,face.eyes[i+1],12,10,0,0,7);ctx.fill()
 }
 ctx.restore()
}
export async function renderer(face){
 const [im,coin,head]=await Promise.all([load('temple.webp'),load('4.webp'),model(face)])
 const el=document.querySelector('#scene'),mint=makeMint(document.querySelector('#coins'),coin)
 const gl=el.getContext('webgl',{alpha:false,antialias:false,depth:false})
 let paint
 if(gl){
 const p=program(gl,quadVert,shader)
 tex(gl,im);tex(gl,null,1);gl.uniform1i(p.loc('grain'),1)
 const quad=buffer(gl,[-1,-1,1,-1,-1,1,1,1])
 const drawHead=portrait(gl,head)
 const d=program(gl,dustVS,dustFS),dots=buffer(gl,Array.from({length:1100},()=>Math.random()))
 paint=(state,w,h,m)=>{
 size(el,m);gl.viewport(0,0,el.width,el.height);gl.disable(gl.BLEND)
 p.use();p.set(state);gl.uniform2f(p.loc('fit'),innerWidth/w,innerHeight/h)
 attr(gl,quad,p.attr('a'),2);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
 drawHead(state,innerWidth/w,innerHeight/h)
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE)
 d.use();d.set({t:state.t,scale:m*Math.min(1.65,innerHeight/760),heat:state.heat})
 attr(gl,dots,d.attr('seed'),4);gl.drawArrays(gl.POINTS,0,reduced?30:250)
 }
 }else{
 const ctx=el.getContext('2d')
 paint=(s,w,h,m)=>{
 size(el,m);ctx.setTransform(m,0,0,m,0,0);ctx.fillStyle='#0b0605';ctx.fillRect(0,0,innerWidth,innerHeight)
 ctx.drawImage(im,(innerWidth-w)/2,0,w,h)
 ctx.save();ctx.translate(innerWidth/2-w/2,0);ctx.scale(w/1672,h/941)
 flatPortrait(ctx,head,s);ctx.restore()
 }
 }
 let active=false
 return function(state,stream){
 const W=innerWidth,H=innerHeight,ar=W/H
 const h=H*(ar<=.8?.731:ar<=1.1?.91:1),w=Math.max(h*1672/941,Math.min(W,h*2.02))
 const m=Math.min(devicePixelRatio,2,Math.sqrt(3000000/(W*H)))
 paint(state,w,h,m)
 const items=stream(W*.5+.002*w,h*.668)
 if(active||items.length)mint(items,m)
 active=items.length>0
 }
}
