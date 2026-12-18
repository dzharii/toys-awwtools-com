// Landmarks in the two 704 x 880 portrait maps. Positions on the temple
// plate are measured in the same 1672 x 941 space as the altar.
const sam = {
  name:'Sam Altman', texture:'sam.webp', origin:[726,33], scale:.318,
  eyes:[253,382,443,376], eyeHeight:14, mouth:[350,588,90,1], chin:747
}
const dario = {
  name:'Dario Amodei', texture:'dario.webp', origin:[728,32], scale:.314,
  eyes:[253,431,444,429], eyeHeight:12, mouth:[352,625,94,12], chin:769
}
export function cast(random=Math.random){
  return random()<.5 ? sam : dario
}

// Front surface of the sculpture. Positive depth points toward the player.
// Keep two rings along the lip seam so the lower jaw is free to open.
export function sculpt(face){
  const [cx,cy,r,curve]=face.mouth
  const eye=(face.eyes[1]+face.eyes[3])/2
  const height=(x,y)=>{
    const u=x-cx, side=Math.abs(u)
    const dome=Math.sqrt(Math.max(.028,1-(u/252)**2-((y-400)/413)**2))
    const lobe=(a,b)=>Math.exp(-a*a-b*b)
    const socket=lobe((side-96)/58,(y-eye)/34)
    const brow=lobe((side-97)/80,(y-eye+48)/31)
    const cheek=lobe((side-125)/66,(y-eye-89)/73)
    const bridge=lobe(u/36,(y-eye-43)/98)
    const nose=lobe(u/45,(y-eye-96)/39)
    const lips=lobe(u/88,(y-cy)/38)
    const chin=lobe(u/114,(y-face.chin+53)/61)
    return 208*dome-23*socket+21*brow+25*cheek+46*bridge+48*nose+27*lips+65*chin
  }
  const vertices=[],indices=[]
  const cols=88, top=74, bottom=36
  for(let row=0;row<=top+bottom+1;row++){
    const lower=row>top?1:0
    for(let col=0;col<=cols;col++){
      const x=col*8
      const u=Math.min(1,Math.abs((x-cx)/r))
      const seam=cy-curve*u*u
      const y=lower ? seam+(880-seam)*(row-top-1)/bottom : seam*row/top
      const nx=(height(x-3,y)-height(x+3,y))/6
      const ny=(height(x,y-3)-height(x,y+3))/6
      vertices.push(x,y,height(x,y),nx,ny,lower)
      if(row && col){
        const i=row*(cols+1)+col, prev=i-cols-1
        indices.push(prev-1,prev,i-1,i-1,prev,i)
      }
    }
  }
  return {vertices:new Float32Array(vertices),indices:new Uint16Array(indices)}
}

export const headVS=`attribute vec3 xyz,rig;
uniform vec2 fit,origin;
uniform vec4 mouth;
uniform float scale,flip,yaw,nod,voice,wide,joy,chin;
varying vec3 normal;
varying vec2 uv;
varying float inside;
mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){
 uv=xyz.xy;
 vec3 p=xyz;
 vec3 n=vec3(rig.xy,1.);
 float u=abs(p.x-mouth.x)/mouth.z;
 float seam=mouth.y-mouth.w*pow(min(1.,u),2.);
 float lip=1.-smoothstep(.02,1.,u);
 float below=smoothstep(seam-8.,seam+109.,p.y);
 float jawWeight=mix(rig.z*lip,1.,below)*(1.-smoothstep(1.,2.56,u))*(1.-smoothstep(chin-27.,chin+64.,p.y));
 float angle=-voice*.235*jawWeight;
 vec2 hinge=vec2(mouth.y-134.,12.);
 p.yz=hinge+turn(angle)*(p.yz-hinge);
 n.yz=turn(angle)*n.yz;
 p.y-=exp(-pow(abs(uv.y-seam)/45.,2.))*(joy*16.*smoothstep(.2,.94,u)*(1.-smoothstep(1.,1.65,u))+voice*5.*lip*(1.-rig.z));
 p.x+=(p.x-mouth.x)*(.08*wide+.07*joy)*exp(-pow(abs(uv.y-seam)/49.,2.))*(1.-smoothstep(.85,1.6,u));
 inside=rig.z;
 // Rotate about the neck, holding the base of the neck in its collar.
 float flex=1.-smoothstep(chin-31.,841.,p.y);
 p-=vec3(352.,chin-88.,52.);
 p.xz=turn(-yaw*flex)*p.xz;
 p.yz=turn(-nod*flex)*p.yz;
 p+=vec3(352.,chin-88.,52.);
 n.xz=turn(-yaw)*n.xz;
 n.yz=turn(-nod)*n.yz;
 normal=normalize(n);
 vec2 screen=(origin+p.xy*scale)/vec2(1672.,941.);
 gl_Position=vec4((screen.x-.5)*2./fit.x,flip*(1.-2.*screen.y/fit.y),-p.z/512.,1.);
}`
export const headFS=`precision highp float;
uniform sampler2D portrait;
uniform float t,awake,gaze,power,joy,heat,entry,eyeHeight,chin;
uniform vec4 eyes,mouth;
varying vec3 normal;
varying vec2 uv;
varying float inside;
float bell(vec2 p){return exp(-dot(p,p));}
vec3 eye(vec3 metal,vec2 offset){
 float x=offset.x/46.;
 float y=offset.y-6.*x*x;
 float arch=sqrt(max(0.,1.-x*x));
 float height=arch*eyeHeight;
 float mask=smoothstep(-2.,2.,height+1.5-abs(y))*(1.-smoothstep(.91,1.05,abs(x)));
 float open=awake*(1.-joy*.19);
 float line=height*(1.-2.*open);
 float lid=smoothstep(line-2.,line+2.,y);
 vec2 iris=vec2(offset.x-gaze*11.,y-3.-abs(gaze)*3.);
 float r=length(iris);
 vec3 light=vec3(1.,.61,.14);
 vec3 amber=vec3(.47,.21,.047)*(.46+.54*arch);
 amber+=light*(.49+power*.39)*(1.-smoothstep(14.,18.,r));
 amber=mix(amber,vec3(.052,.015,.005),1.-smoothstep(6.,8.,r));
 amber+=vec3(1.,.94,.7)*bell((iris+vec2(4.,5.))/3.9);
 amber*=.5+.5*smoothstep(line,line+7.,y);
 vec3 bronze=vec3(.21,.071,.019)+vec3(.72,.4,.13)*bell(vec2((offset.x+9.)/31.,(y+5.)/10.));
 bronze*=.31+.69*smoothstep(0.,5.,abs(y-line));
 metal=mix(metal,mix(bronze,amber,lid),mask);
 return metal+light*open*(.15+.33*power)*bell(offset/vec2(46.,23.));
}
void main(){
 vec4 map=texture2D(portrait,uv/vec2(704.,880.));
 float collar=1.-smoothstep(773.,860.,uv.y+max(0.,abs(uv.x-352.)-36.)*.44);
 if(map.a*collar<.008)discard;
 vec3 n=normalize(normal);
 float flicker=.55*sin(t*4.1)+.33*sin(t*7.6)+.12*sin(t*16.);
 float rim=pow(1.-max(n.z,0.),2.);
 vec3 key=normalize(vec3(-.26+.025*flicker,-.21,.91));
 float sheen=pow(max(0.,dot(n,key)),48.);
 vec3 c=pow(map.rgb,vec3(1.46,1.55,1.43))*vec3(1.02,.96,.97);
 c*=.84+.15*awake+.105*flicker*(.3+abs(n.x))+.18*heat;
 c+=vec3(1.,.59,.25)*(.13*sheen+.23*rim)*map.r;
 c+=vec3(1.,.43,.105)*max(0.,n.y)*(.085+.21*power+.07*heat);
 c*=1.-.52*smoothstep(chin-28.,chin+56.,uv.y);
 c+=vec3(.02,.011,.007);
 if(abs(uv.y-eyes.y)<44.)c=eye(c,uv.x<352.?uv-eyes.xy:uv-eyes.zw);
 // Only the strip of triangles between the two lip rings has fractional weights.
 if(inside>.001 && inside<.999){
  float u=(uv.x-mouth.x)/mouth.z;
  c=vec3(.051,.011,.004)+vec3(.36,.15,.03)*bell(vec2(u*1.8,(inside-.86)*6.));
  c+=vec3(.65,.37,.11)*bell(vec2(u*1.55,(inside-.12)*7.));
 }
 gl_FragColor=vec4(c*(1.-entry*.125),map.a*collar);
}`
