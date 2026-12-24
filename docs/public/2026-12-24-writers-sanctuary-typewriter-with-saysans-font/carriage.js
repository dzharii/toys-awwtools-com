import {unit,smooth} from './mechanics.js'
export function lever(t){
  return smooth(t/.19)*(1-smooth((t-.79)/.21))
}
export function pullRatio(progress){
  const t=unit(progress)
  return t*(1.18-.18*t)
}
export function earlyFeed(t){return unit(t/.46)}
export function transit(stops,rows=1){
  return Math.round(110+Math.sqrt(Math.min(Math.abs(stops),60))*57+12*(Math.min(3,Math.abs(rows))-1))
}
// Integrate a smooth velocity ramp into a brisk middle and a gentle stop.
const runup=t=>t*t*t*(1-t/2)
export function coast(t){
  const u=unit(t),a=.27,b=.30,v=1/(1-(a+b)/2)
  if(u<a)return v*a*runup(u/a)
  if(u>1-b)return 1-v*b*runup((1-u)/b)
  return v*(u-a*.5)
}
export function loadAt(col,cols){return 1-.7*unit(col/cols)}
export function landing(age,columns,duration){
  const u=unit(age/18)
  return Math.min(.048,Math.abs(columns)/duration*.32)*Math.sin(Math.PI*u)*(1-u)
}
export function handlePose(age,stop,end,pull=0){
  return age<=stop?Math.max(unit(pull*4),smooth(age/Math.min(stop*.27,45))):1-smooth((age-stop)/(end-stop))
}
