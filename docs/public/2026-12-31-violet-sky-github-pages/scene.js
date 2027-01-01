const widths = {"A": 46.2, "B": 39.06, "C": 47.95, "D": 47.59, "E": 38.5, "F": 35.0, "G": 54.25, "H": 50.05, "I": 17.16, "J": 16.8, "K": 39.55, "L": 31.5, "M": 56.7, "N": 54.25, "O": 55.3, "P": 38.36, "Q": 55.3, "R": 39.2, "S": 38.36, "T": 32.55, "U": 43.81, "V": 46.2, "W": 69.3, "X": 38.84, "Y": 39.27, "Z": 38.16, "0": 42.0, "1": 31.5, "2": 39.83, "3": 38.22, "4": 40.81, "5": 39.48, "6": 40.31, "7": 36.75, "8": 38.22, "9": 40.31, ",": 21.56, " ": 21.0}
const pad=n=>String(n).padStart(2,'0')
const dateFormat=new Intl.DateTimeFormat('en-US',{weekday:'long',month:'long',day:'numeric'})
const smooth=v=>(v=Math.min(1,Math.max(0,v)),v*v*(3-2*v))
const rand=n=>{const a=Math.sin(n*31.721)*47458.13;return a-Math.floor(a)}
export function clock(d){
 const sec=d.getHours()*3600+d.getMinutes()*60+d.getSeconds()+d.getMilliseconds()/1000
 return {sec,time:pad(d.getHours())+':'+pad(d.getMinutes()),date:dateFormat.format(d).toUpperCase(),year:String(d.getFullYear()),show:sec<60}
}
export const stride=8
const vertices=new Float32Array(128*6*stride)
export function layout(w,h,elapsed,d,reduced=false){
 const {sec,time,date,year,show}=clock(d)
 const t=reduced?0:elapsed, phase=t%48
 const close=smooth((phase-32)/5)*smooth((48-phase)/5)*smooth((86400-sec)/5)*smooth((sec-60)/5)
 const aspect=w/h,s=Math.min(w,h),drift=Math.sin(.123*t)
 const horizon=.608-.47*close+.004*Math.sin(.15*t)
 const count=aspect<1.15?2:aspect<2.12?4:6
 const events=new Float32Array(16)
 const seed=Number(year)*400+d.getMonth()*32+d.getDate()
 let flash=0,report=-1
 if(show){
  const step=reduced?3:1.13
  const last=Math.floor(sec/step)
  for(let k=0;k<4;k++){
   const i=last-k
   if(i<0)break
   const z=seed+i*17,age=sec-i*step-(i?rand(z)*.38:-.14)
   if(age<0||age>3.35)continue
   const x=(i%2?.76:.24)+(rand(z+1)-.5)*.25
   events.set([x,.115+rand(z+2)*.29,age,rand(z+3)+.01],4*k)
   flash+=Math.exp(-age*3)*smooth((60-sec)/2)
   if(age>.24&&age<.58&&sec<58)report=i
  }
 }
 let n=0
 function quad(cx,cy,W,H,u,v,U,V,angle=0,r=1,g=1,b=1,a=1){
  const c=Math.cos(angle),sn=Math.sin(angle)
  for(const i of [0,1,2,2,1,3]){
   const x=i%2,y=i>>1,dx=(x-.5)*W,dy=(y-.5)*H
   vertices[n++]=(cx+dx*c-dy*sn)*2/w-1
   vertices[n++]=1-(cy+dx*sn+dy*c)*2/h
   vertices[n++]=(u+U*x)/3072
   vertices[n++]=(v+V*y)/1280
   vertices[n++]=r;vertices[n++]=g;vertices[n++]=b;vertices[n++]=a
  }
 }
 const ppl=count===2?[[.058,.29,0],[.94,.25,1]]:
 count===4?[[.215,.22,2],[.79,.245,0],[.071,.31,0],[.942,.29,1]]:
 [[.22,.204,0],[.78,.2,2],[.116,.27,1],[.89,.275,0],[.012,.33,2],[.988,.306,1]]
 for(const [pos,ht,id] of ppl){
  const a=t*(.61+pos*.25)+pos*32
  const z=Math.min(h*ht,w*(count===2?.46:.265))
  const x=w*pos+s*(.012*drift+.003*Math.sin(a*.7))
  const y=h+z*(-.4+close*.99+.009*Math.sin(a))
  quad(x,y,z,z,800*id+2,482,796,796,.023*Math.sin(a*.56),1+flash*.32,1+flash*.18,1+flash*.23)
 }
 const unit=Math.min(h*.142,w*.21)*(1-close*.17)
 const cx=w/2+unit*.014*drift,cy=h*(.362-.109*close)+unit*.012*Math.sin(t*.36)
 const glow=flash*.13+.022*Math.sin(t*.48)
 for(let i=0;i<5;i++){
  const index=i===2?10:Number(time[i])
  quad(cx+[-1.49,-.62,0,.62,1.49][i]*unit,cy,unit,unit*360/276,index*276+1,1,274,358,0,1+glow,1+glow*.42,1-glow*.58)
 }
 function line(str,y,scale,tracking){
  const width=[...str].reduce((n,c)=>n+widths[c]+tracking,0)-tracking
  let x=cx-width*scale/2
  for(const c of str){
   const idx='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789, '.indexOf(c)
   const mid=x+widths[c]*scale/2
   if(c!==' '){
    quad(mid,y+scale*3,78*scale,80*scale,idx*80+1,374,78,80,0,.06,.02,.16,.88)
    quad(mid,y,78*scale,80*scale,idx*80+1,374,78,80)
   }
   x+=(widths[c]+tracking)*scale
  }
 }
 const type=Math.min(w/1410,Math.max(unit/295,Math.min(14,h*.034)/49))
 line(date,cy-unit*.82,type,14)
 line(year,cy+unit*.815,type*.89,18)
 for(const sign of [-1,1])quad(cx+sign*(type*116+unit*.55),cy+unit*.815,-sign*unit,unit*.15,2410,500,542,80)
 return {data:vertices.subarray(0,n),events,report,show,sec,time,date,year,close,horizon,count,
  params:[aspect,reduced?elapsed*.42:elapsed,close,horizon],settings:[Math.min(1,aspect),show?smooth((60-sec)/2):0,reduced?3:Math.min(10,Math.ceil(3.5*aspect)+2),1/s]}
}
