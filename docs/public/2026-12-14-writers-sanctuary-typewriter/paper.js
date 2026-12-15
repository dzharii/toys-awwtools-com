import {reference,unit,smooth} from './mechanics.js'

// All y positions use material distance from the active line tangent.
export class Sheet {
  constructor(pitch){
    this.pitch=pitch
    this.feed=0
  }
  row(n){return (n-this.feed)*this.pitch}
  at(y){return y/this.pitch+this.feed}
  get travel(){return this.pitch*this.feed}
}
export const cylinderRadius=44
export function platen(distance){
  return distance/cylinderRadius
}
export function curve(length){
  if(length<0)return {y:length,z:0}
  const theta=Math.min(length/cylinderRadius,Math.PI/2)
  return {y:cylinderRadius*Math.sin(theta),z:cylinderRadius*(1-Math.cos(theta))}
}
export function curlLight(){
  const stops=[]
  for(const d of [0,9,18,24,30,33]){
    const {y,z}=curve(d)
    stops.push('rgba(64,33,13,'+(z*.025)+') '+y/curve(33).y*100+'%')
  }
  return 'linear-gradient('+stops.join(',')+')'
}
export const rollerRadius=11
export function rollers(distance){return -distance/rollerRadius}
export function flex(t,direction,amplitude=2.2){
  const u=unit(t)
  return Math.sign(direction)*amplitude*Math.sin(2*Math.PI*u)*(1-u)
}
export function fiberPhase(y){
  return ((y%540)+540)%540
}
export function tangent(height,sy){
  return height-(reference.bottom-reference.guideY)*sy
}

// Approach each detent quickly, then seat the last few percent of travel.
export function ratchet(progress,rows){
  const count=Math.abs(rows)
  if(!count||!Number.isInteger(count))return progress
  const p=unit(progress)*count
  const base=Math.floor(p),f=p-base
  return (base+.82*smooth(f/.73)+.18*smooth((f-.73)/.27))/count
}
export function loadRoll(eject=false){
  const y=eject?112:-140
  return [{opacity:0,backgroundPosition:'0 '+y+'px'},
    {opacity:.7,backgroundPosition:'0 '+(-y*.045)+'px',offset:.86},
    {opacity:0,backgroundPosition:'0 0'}]
}
