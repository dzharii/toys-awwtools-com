import {model,portrait,flatPortrait,smooth,clamp,program,tex,attr,buffer,size,load,quadVert} from './renderer.js'

// Axis-aligned shaft and two finite, rotating slabs. Camera y is height relative to the trap opening.
const pitFS=`precision highp float;
varying vec2 st;
uniform sampler2D gate,stone;
uniform float fall,aspect;
vec2 turn(vec2 v,float a){return mat2(cos(a),sin(a),-sin(a),cos(a))*v;}
float rand(vec2 x){return fract(sin(dot(x,vec2(82.67,147.2)))*4571.17);}
void main(){
 float t=fall;
 float drop=max(0.,t-.02);
 float depth=6.2*drop*drop;
 float tilt=smoothstep(.12,.77,t);
 vec2 uv=(st-.5)*vec2(aspect,1.);
 uv=turn(uv,.15*sin(7.*t)*exp(-t)+.11*tilt);
 vec3 rd=normalize(vec3(uv.x,-uv.y,.8));
 rd.yz=turn(rd.yz,-1.56*tilt+.02*sin(13.*t));
 vec3 ro=vec3(.13*sin(3.*t),.96-depth,.11*cos(4.1*t));
 float dist=1.e4;
 vec3 color=vec3(.009,.006,.004);
 // Beyond the aperture the god remains framed by his astrolabe.
 float sky=(2.4-ro.y)*tilt+(3.6-ro.z)*(1.-tilt);
 float hit=sky/max(.0001,mix(rd.z,rd.y,tilt));
 vec3 P=ro+hit*rd;
 vec2 uvS=vec2(P.x,mix(.96-P.y,P.z,tilt))/vec2(7.95,4.48)+vec2(.5,.49);
 vec3 above=texture2D(gate,clamp(uvS,.001,.999)).rgb;
 color=above*(1.+tilt*.47)*(1.-smoothstep(.41,.52,max(abs(uvS.x-.5),abs(uvS.y-.5))));
 vec2 walls=vec2(2.85,2.05);
 vec2 ti=(sign(rd.xz)*walls-ro.xz)/(rd.xz+.00001);
 float wall=min(ti.x,ti.y);
 vec3 pt=ro+rd*wall;
 if(pt.y<0.&&wall>0.){
  dist=wall;
  vec2 v=vec2((ti.x<ti.y?pt.z/4.1:pt.x/5.7)+.5,-pt.y/4.);
  vec3 rock=texture2D(stone,vec2(.001+.497*fract(v.x),.001+.998*fract(v.y))).rgb;
  float edge=smoothstep(.0,.04,pt.y+mod(-pt.y,.75)+.04);
  float sun=exp(pt.y*.38);
  float strip=1.-smoothstep(.0,.08,abs(fract(v.y)-.5));
  color=rock*(vec3(.31,.42,.54)+sun*vec3(2.3,1.47,.7))*(.84+.16*strip);
 }
 // Plates turn from horizontal to nearly vertical on their long bronze hinges.
 float ang=1.48*smoothstep(.18,1.31,t)+.04*sin(19.*t)*smoothstep(1.1,1.34,t)*exp(-max(0.,t-.7)*4.);
 for(int j=0;j<2;j++){
  float h=j==0?-1.:1.;
  vec3 o=vec3(2.85-ro.x*h,ro.y,ro.z),d=vec3(-rd.x*h,rd.y,rd.z);
  o.xy=turn(o.xy,ang);d.xy=turn(d.xy,ang);
  vec3 a=(vec3(0.,-.18,-2.05)-o)/(d+.000001),b=(vec3(2.85,0.,2.05)-o)/(d+.000001);
  vec3 lo=min(a,b),hi=max(a,b);
  float nearD=max(lo.x,max(lo.y,lo.z)),farD=min(hi.x,min(hi.y,hi.z));
  if(nearD>0.&&nearD<dist&&nearD<farD){
   vec3 q=o+d*nearD;
   vec3 door=texture2D(stone,vec2(.501+.498*q.x/2.85,.5+q.z/4.12)).rgb;
   color=door*(lo.y<nearD?.26:1.26)*vec3(1.15,.89,.68)*(1.-.56*ang/1.6);
   dist=nearD;
  }
 }
 vec2 dust=uv*32.+vec2(t*3.,-depth*2.);
 float k=rand(floor(dust));
 color+=vec3(.95,.62,.27)*step(.9,k)*(1.-smoothstep(.015,.1,length(fract(dust)-.5)))*k;
 color*=1.-.67*smoothstep(.19,.71,length(st-.5));
 gl_FragColor=vec4(color*(1.-smoothstep(1.73,2.63,t)),1.);
}`
const candleVS=`attribute vec2 a;
uniform vec4 rect;
varying vec2 st;
void main(){st=vec2(a.x*.5+.5,.5-.5*a.y);gl_Position=vec4(rect.xy+rect.zw*a,0.,1.);}`
const candleFS=`precision highp float;
uniform sampler2D wax;
uniform float light,t,wind,steam,hot,age,focus;
varying vec2 st;
float halo(vec2 p){return exp(-dot(p,p));}
void main(){
 vec2 p=vec2((st.x-.5)*2.45,(st.y-.27)*1.48);
 vec2 uv=vec2(p.x+.5,p.y);
 uv.y=uv.y*(1.+age)-age;
 float wick=.031+age/(1.+age);
 vec4 base=vec4(0.);
 if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.){
  base=texture2D(wax,uv);
  base.rgb*=vec3(.76,.73,.71)+light*vec3(.33,.27,.22);
  base.rgb+=vec3(.74,.32,.075)*light*halo(vec2(p.x*2.9,(p.y-wick)*4.5));
 }
 vec2 f=vec2((p.x-.015)*.534,wick-p.y);
 float wave=sin(t*7.3)+.66*sin(t*11.4)+.47*sin(t*21.);
 float height=(.212+.014*wave+.06*hot)*max(.01,light);
 float v=f.y/height;
 float x=f.x-wind*f.y*.94-clamp(v,0.,1.)*f.y*(.09*wave+.065*sin(t*4.+v*6.));
 float width=.035*sqrt(max(.0,sin(3.14159*clamp((v+.1)/1.1,.0,1.))))*(1.22-.83*v);
 float flame=(1.-smoothstep(width-.004,width+.003,abs(x)))*step(-.086,v)*step(v,1.)*light;
 float core=halo(vec2(x*35.,(v-.35)*1.7));
 vec3 fire=mix(vec3(1.,.34,.035),vec3(1.18,1.05,.75),min(1.,core*1.9));
 float glow=halo((f-vec2(wind*.08,.08))*vec2(7.,6.))*light;
 float wisp=steam*halo(vec2((f.x-.43*f.y-.018*sin(f.y*42.-t*4.))*49.,(f.y-.14)*7.))*step(.0,f.y);
 vec3 c=base.rgb*base.a+glow*vec3(.66,.25,.034)+wisp*vec3(.35,.32,.31);
 c=mix(c,fire,flame);
 gl_FragColor=vec4(c,max(base.a,max(flame,.28*wisp)))*focus;
}`
export async function cinema(face){
 const pose={t:1,awake:1,voice:0,wide:0,gaze:0,joy:0,power:0,heat:0,entry:0}
 const [head,wax,temple,stone]=await Promise.all([model(face),load('candle.webp'),load('temple.webp'),load('pit.webp')])
 const el=document.querySelector('#cinema')
 const gl=el.getContext('webgl',{alpha:true,antialias:false,depth:false})
 let pit,candle,quad,ctx
 if(gl){
  pit=program(gl,quadVert,pitFS);candle=program(gl,candleVS,candleFS)
  quad=buffer(gl,[-1,-1,1,-1,-1,1,1,1])
  tex(gl,wax)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  let gate
  for(const [i,image] of [[1,temple],[2,stone]]){
   const texture=gl.createTexture()
   if(i===1)gate=texture
   gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,texture)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
   for(const edge of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,edge,gl.CLAMP_TO_EDGE)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  }
  // Bake the same statue onto the ceiling seen through the opening.
  // Texture-space Y runs in the opposite direction to screen-space Y.
  const target=gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER,target)
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,gate,0)
  gl.viewport(0,0,1672,941)
  portrait(gl,head)(pose,1,1,-1)
  gl.bindFramebuffer(gl.FRAMEBUFFER,null)
  gl.deleteFramebuffer(target)
  pit.use();gl.uniform1i(pit.loc('gate'),1);gl.uniform1i(pit.loc('stone'),2)
 }else ctx=el.getContext('2d')
 const shelf=document.querySelector('#shelf')
 let W,H
 return ({clock,lit,gust=-1,fall=-1,zoom=0,hero=0,ignite=-10,compact=0,visible=1,mutedMotion=false})=>{
  W=innerWidth;H=innerHeight
  const portrait=W/H<=1.1, scale=Math.min(devicePixelRatio,2,Math.sqrt(2400000/(W*H)))
  size(el,scale)
  if(gl){gl.viewport(0,0,el.width,el.height);gl.clear(gl.COLOR_BUFFER_BIT)}
  else{ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,W,H)}
  if(fall>=0&&!mutedMotion){
   shelf.style.opacity=0
   if(gl){
    gl.disable(gl.BLEND);pit.use();pit.set({fall,aspect:W/H})
    attr(gl,quad,pit.attr('a'),2);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
   }else{
    ctx.fillStyle='black';ctx.fillRect(0,0,W,H)
    const d=1+fall*fall*3
    ctx.save();ctx.translate((W-W/d)/2,(H-H/d)/2);ctx.scale(W/d/1672,H/d/941)
    ctx.drawImage(temple,0,0);flatPortrait(ctx,head,pose);ctx.restore()
   }
   return null
  }
  const base=H*((portrait?.75:.84)-compact*(portrait?.232:.188))
  const size0=Math.min(H*(portrait?.087:.105),W*.17)
  const step=Math.min(W*.112,H*.112)
  shelf.style.width=step*7.92+'px';shelf.style.top=base-3+'px'
  shelf.style.opacity=visible*(1-smooth(zoom*3))
  if(visible===0)return null
  if(gl){
   gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
   candle.use();attr(gl,quad,candle.attr('a'),2)
  }
  let target
  const heroH=portrait?H*.326:Math.min(H*.695,W*.441)
  const magnification=heroH/size0
  const close=1/(1-zoom*(1-1/magnification))
  const dolly=(close-1)/(magnification-1)
  for(const j of [0,6,1,5,2,4,3].filter(n=>n!==hero).concat(hero)){
   const far=j!==hero
   const off=(j-3)*step
   const adj=far?close/(1+.21*zoom*close):close
   const x=W*.5+off+(j-hero)*step*(adj-1)+dolly*((portrait?0:-.237*W)-(hero-3)*step)
   const y=base+dolly*((portrait?.438:.94)*H-base)+(far?zoom*.06*H:0)
   const h=size0*adj
   const age=j<lit&&far?.029*(1+(j*5)%4):0
   const time=gust<0?-1:gust-.046*j
   const blown=time<0?0:smooth((time-.085)/.23)
   const heating=j===hero&&ignite>=0
   const light=(j<lit?1:heating?smooth(ignite/.49):0)*(1-blown)
   const hot=heating?Math.exp(-((ignite-.53)**2)*2):0
   const wind=time<0?0:smooth(time/.132)*(1-blown*.78)
   const focus=visible*(far?1-.87*zoom:1)
   const steam=blown*(1-smooth((time-.37)/1.03))+(heating?.32*hot:0)
   if(j===hero)target=[x,y-.967*h]
   if(x< -h||x>W+h)continue
   if(gl){
    gl.uniform4f(candle.loc('rect'),2*x/W-1,1-2*(y-.6596*h)/H,h*.53465*2.45/W,h*1.48/H)
    candle.set({light,t:(mutedMotion?.17:1)*clock+j*39,wind,hot,steam,age,focus})
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
   }else{
    ctx.globalAlpha=focus;ctx.drawImage(wax,x-h*.267,y-h,h*.534,h)
    if(light){ctx.beginPath();ctx.ellipse(x,y-1.055*h,.03*h,.097*h*light,wind,0,7);ctx.fillStyle='#ffdd86';ctx.shadowBlur=18;ctx.shadowColor='orange';ctx.fill();ctx.shadowBlur=0}
    ctx.globalAlpha=1
   }
  }
  return target
 }
}
