// Plate units are independent of the CSS viewport and pixel density.
export const reference=Object.freeze({
  cpi:10, pitchMM:25.4/10, warning:7, rows:26,
  guideX:758, guideY:402, sheetCenter:752, bottom:432, width:662, height:336,
  pitch:662*.817/42
})

export class Geometry {
  constructor({sx=1,sy=1,dx=0,dy=0,px=1,py=1}={}){
    Object.assign(this,{sx,sy,dx,dy,px,py})
  }
  screen(x,y){return {x:this.dx+this.sx*x,y:this.dy+this.sy*y}}
  project(u,v,carriage=0){
    return this.screen(reference.sheetCenter+carriage+this.px*u,reference.bottom+this.py*v)
  }
  local(x,y,carriage=0){
    return {u:((x-this.dx)/this.sx-reference.sheetCenter-carriage)/this.px,
            v:((y-this.dy)/this.sy-reference.bottom)/this.py}
  }
}

export class Mechanism {
  constructor(){this.seat(0,0)}
  seat(line,column){
    this.line=line
    this.column=column
    this.feed=line%reference.rows
    this.roller=0
    this.distance=0
    this.delta=0
  }
  position(line,column){
    this.distance=this.column-column
    this.delta=line-this.line
    this.roller+=this.delta
    this.feed=line%reference.rows
    this.line=line
    this.column=column
    return this
  }
}

export class Clock {
  constructor(now=performance.now()){
    this.time=0
    this.wall=now
    this.rate=1
  }
  sample(now=performance.now()){
    this.time+=Math.max(0,now-this.wall)*this.rate
    this.wall=Math.max(this.wall,now)
    return this.time
  }
  speed(rate,now=performance.now()){
    if(!(rate>=0&&rate<=2))throw RangeError('Use 0 to 2')
    this.sample(now)
    this.rate=rate
  }
  step(ms){
    if(this.rate||!Number.isFinite(ms)||ms<0)throw RangeError('Pause first and step forward')
    return this.time+=ms
  }
}
export function playbackSkew(audio,scheduled,wall){
  const stamp=audio?.getOutputTimestamp?.()
  if(!(stamp?.performanceTime>0&&stamp.contextTime>=0))return null
  return stamp.performanceTime+1000*(scheduled-stamp.contextTime)-wall
}

export const unit=t=>Math.max(0,Math.min(1,t))
export const smooth=t=>unit(t)**2*(3-2*unit(t))
export function cycle(kind='print',travel=1){
  const ink=kind==='print', space=kind==='space'
  const contact=ink?32:space?20:0
  const release=ink?42:space?24:0
  const stop=release+(travel?32:0)
  return {kind,ink,contact,release,stop,end:Math.max(ink?94:74,stop)}
}
export function phase(plan,ms){
  const {contact,release,stop,end,ink}=plan
  const down=ink?32:20
  const tail=plan.recovery||1
  const key=ms<down?keyDown(ms/down):keyUp((ms-down-6)/(56*tail))
  const bar=!ink?0:ms<contact?approach(ms,contact):
    withdrawal((ms-contact)/tail)
  const dog=ms>=stop?"loose":ms>=release?"free":ms>=contact*.75?"rigid":"loose"
  return {key,bar,dog,settle:ms<end&&(ink||plan.kind==="space")?arrest((ms-stop)/tail):0,linked:ms>=5&&ms<end,impression:ink&&ms>=contact,
    step:ms<=release?0:stop===release?1:drive((ms-release)/(stop-release)),
    held:ms<release||ms>=stop,finished:ms>=end}
}

// The editor has already accepted input. Only the projection may be shortened.
export class Transport {
  constructor(render){
    this.render=render
    this.pending=[]
    this.compressed=0
    this.serial=0
  }
  reset(){this.pending.length=0;this.lastInput=null}
  add(plan,payload,now){
    this.tick(now)
    const current=this.pending[0]
    if(current && (this.pending.length>=2||now-current.start>=Math.min(59,Math.max(48,current.plan.stop-15)))){
      this.finish(now)
    }
    // When cadence is known, fit the return stroke between presses. Keep
    // contact fixed and shorten only the quiet tail and escapement.
    const gap=this.lastInput==null?Infinity:now-this.lastInput
    this.lastInput=now
    if((plan.ink||plan.kind==='space')&&gap>=56&&gap<plan.end&&plan.end<=94){
      const end=Math.floor(gap),stop=end-5
      const recovery=(end-plan.contact-6)/(plan.end-plan.contact-6)
      plan={...plan,end,stop,recovery}
    }
    const action={id:++this.serial,plan,payload,received:now,start:null,shown:false}
    this.pending.push(action)
    this.tick(now)
    return action.id
  }
  finish(now){
    const a=this.pending.shift()
    if(a){
      this.compressed++
      this.paint(a,a.plan.end,now,true)
    }
  }
  paint(a,age,now,fast=false){
    const first=a.start===null
    if(first)a.start=now
    const contact=!a.shown&&age>=a.plan.contact
    a.shown||=contact
    this.render(a,{...phase(a.plan,age),first,contact,fast,age,now})
  }
  tick(now){
    while(this.pending.length){
      const a=this.pending[0]
      const age=a.start===null?0:Math.max(0,now-a.start)
      if(a.last!==now||age>=a.plan.end){
        a.last=now
        this.paint(a,Math.min(age,a.plan.end),now)
      }
      if(age<a.plan.end)break
      this.pending.shift()
    }
    return this.pending.length
  }
}

// Orthographic projection of a constant-length rod hinged on the segment.
// The unseen axis points toward the typist.
export function rod(side,lift,shift=0){
  const x=reference.guideX+side*176,y=592-36*side**2+shift
  const dx=reference.guideX-x,dy=reference.guideY-y
  const theta=(1-unit(lift))*1.395
  const cos=Math.cos(theta),sin=Math.sin(theta)
  const length=Math.hypot(dx,dy)
  return {x,y,dx:dx*cos,dy:dy*cos,z:length*sin,length,angle:theta}
}
export function barMatrix(b){
  const length=Math.hypot(b.dx,b.dy)
  return [-b.dy/length,b.dx/length,-b.dx/105,-b.dy/105,b.x,b.y]
}

export function register(g,u){
  const target=g.screen(reference.guideX,reference.guideY)
  const {u:origin,v}=g.local(target.x,target.y)
  return {carriage:(origin-u)*g.px,v}
}
export function cellCenter(col,cols,pitch=reference.pitch){
  return (col+.5-cols/2)*pitch
}
export function measure(size=100,margin=1,stops={}){
  const pitch=reference.pitch*size/100
  const cols=Math.floor([45,42,38][margin]*100/size)
  const trim=(n,limit)=>Math.max(0,Math.min(limit,Math.round(n||0)))
  const left=trim(stops.left,cols-16),right=trim(stops.right,cols-left-16)
  return {pitch,cols:cols-left-right,inset:(reference.width-cols*pitch)/2+left*pitch,left,right}
}
export function stopAt(g,spec,col){
  return register(g,spec.inset+(col+.5)*spec.pitch-reference.width/2).carriage
}
export function fieldLoss(width,sheetWidth,offset){
  return Math.sign(offset)*Math.max(0,Math.abs(offset)-(width-sheetWidth)/2)
}

// Accelerate into the tooth, tempering the slope near interception.
export function drive(t){
  const u=unit(t)
  return u*u*(1.85-.85*u)
}

export function arrest(ms,amplitude=.023){
  const t=unit(ms/18)
  return t===1?0:amplitude*Math.sin(Math.PI*t)*(1-t)*1.72
}

// Shift the entire viewpoint together. Do not clamp mechanical travel.
export function camera(width,sx,sheet,offset,zoom,portrait){
  const edge=width/2-18
  const middle=(offset-5)*sx
  if(zoom){
    const free=Math.max(0,edge-sheet/2)
    const pan=-Math.sign(middle)*Math.max(0,Math.abs(middle)-free)
    return Math.min(edge*.72,Math.max(-edge*.72,pan))
  }
  if(portrait){
    const room=Math.max(0,edge-391*sx)
    return Math.max(-room,Math.min(room,-fieldLoss(width-18,sheet,middle)))
  }
  const left=(offset+163-757)*sx,right=(offset+1226-757)*sx
  return Math.max(-width*.15,Math.min(width*.15,
    left<-edge?-edge-left:right>edge?edge-right:0))
}

export function keyDown(fraction){
  const t=unit(fraction)
  return t*t*t*(4-3*t)
}

export function keyUp(fraction){
  const t=unit(fraction)
  return (1-smooth(t/.79))-.044*Math.sin(Math.PI*unit((t-.72)/.28))**2
}

export function headAt(b){
  return {x:b.x+b.dx,y:b.y+b.dy,angle:Math.atan2(b.dx,-b.dy)*smooth((b.angle-.075)/.61),width:14}
}
export function linkage(b,lift){
  const x=b.x+(reference.guideX-b.x)*.11,y=b.y+19
  const heelX=b.x-b.dx*.043,heelY=b.y+lift*5
  const dx=heelX-x,dy=heelY-y
  return {x,y,heelX,heelY,length:Math.hypot(dx,dy),angle:Math.atan2(dy,dx)}
}

export function approach(ms,contact=32){
  const f=unit((ms-5)/(contact-5))
  return .12*f+.88*f**1.85
}
export function recoil(age,kick=.058){
  return 1-kick*smooth((age-1.5)/4.5)
}

export function withdrawal(age){
  if(age<=6)return recoil(age)
  const f=unit((age-6)/47)
  return recoil(age)*(1-f)**2*(1+.21*f)
}
export function restBlend(lift){return smooth(lift/.21)}
