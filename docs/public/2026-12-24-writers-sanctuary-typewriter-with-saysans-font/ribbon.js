import {reference,smooth,unit} from './mechanics.js'
export function tapePath(y=452){
  return [[532,470,731,y],[731,y,785,y],[785,y,984,470]].map(([x,y,endX,endY])=>{
    const dx=endX-x,dy=endY-y
    return {x,y,endX,endY,width:Math.hypot(dx,dy),angle:Math.atan2(dy,dx)}
  })
}
export function dress(elements,y=452){
  const spans=tapePath(y)
  elements.forEach((el,i)=>{
    const t=spans[i]
    if(i!==1&&el.style.setProperty)el.style.setProperty("--sag",tension(y).sag+"px")
    // Square-cut strips open a triangular seam when the vibrator rises.
    // Tuck four units of each diagonal under the respective guide.
    const tuck=i===1?0:4
    const x=t.x-(i===2?tuck*Math.cos(t.angle):0)
    const top=t.y-(i===2?tuck*Math.sin(t.angle):0)
    Object.assign(el.style,{left:'0px',top:'-8px',width:(t.width+tuck)+'px',
      transform:'translate('+x+'px,'+top+'px) rotate('+t.angle+'rad)'})
  })
}
export function tapeHeight(age,contact=32,red=false){
  const top=reference.guideY+(red?-4:4)
  const rise=smooth((age-8)/(contact-11))
  return 452+(top-452)*rise*(1-smooth((age-contact-3)/19))
}
export function pressure(age,contact=32){
  return .95*(1-smooth(Math.abs(age-contact)/4))
}

export class Ribbon {
  constructor(capacity=12000){
    if(!Number.isInteger(capacity)||capacity<2)throw RangeError('At least two feeds')
    this.capacity=capacity
    this.position=0
    this.direction=1
    this.steps=0
    this.wear=[new Uint8Array(capacity+1),new Uint8Array(capacity+1)]
  }
  get radii(){
    const fill=this.position/this.capacity
    return [1-fill,fill].map(r=>Math.sqrt(81+495*r))
  }
  reverse(){
    this.direction*=-1
  }
  impression(red=false){
    const uses=this.wear[red?1:0][this.position]
    const strength=100-Math.min(18,uses*2)
    return red?-strength:strength===100?0:strength
  }
  advance(print=true,red=false){
    const band=this.wear[red?1:0]
    if(print&&band[this.position]<255)band[this.position]++
    if(this.position===0)this.direction=1
    if(this.position===this.capacity)this.direction=-1
    const from=this.position
    this.steps++
    this.position=Math.max(0,Math.min(this.capacity,this.position+this.direction))
    const reversed=this.position===0||this.position===this.capacity
    if(reversed)this.reverse()
    return {from,to:this.position,reversed}
  }
}

export function spindle(position,capacity=12000){
  const inner=9,outer=24
  const area=outer**2-inner**2
  const angle=steps=>2*steps/(Math.sqrt(inner**2+area*steps/capacity)+inner)
  return [angle(capacity)-angle(capacity-position),angle(position)]
}
export function tension(y){
  const length=Math.hypot(199,470-y)
  const extra=length-Math.hypot(199,18)
  return {extra,sag:1.6/(1+Math.max(0,extra)*.36)}
}
