const stops=[
  ['qwertyuiop',683,[451,521,590,658,727,796,866,938,1009,1078]],
  ['asdfghjkl',743,[483,552,622,694,764,836,907,978,1052]],
  ['zxcvbnm',804,[516,592,665,740,815,893,975]]
]
export const letters=stops.map(row=>row[0]).join('')
export const numerals="1234567890-/:;()$&@.,?!'\"%"
export const symbols="!@#$%^&*()_+={}[]<>~|\\/:;?"

export const caps=Object.freeze(stops.flatMap(([chars,y,xs],row)=>
  xs.map((x,i)=>Object.freeze({id:chars[i],x,y,row,w:row?57:55,h:row===2?44:42}))))
export function shank(depth){return Math.max(3,15-depth)}
export function keyPose(key,down){
  if(key.id===" "){
    const depth=7.5*down
    return {depth,shine:34,transform:"translateY("+depth+"px)"}
  }
  const radius=key.y-550
  const variance=.19*Math.sin(.11*key.x+.031*key.y)
  const depth=((key.y<710?7.4:key.y<780?8.3:9.1)+variance)*down
  const angle=Math.asin(depth/radius)
  const reach=radius*(1-Math.cos(angle))
  return {depth,angle,radius,reach,shine:34+angle*298,transform:'translateY('+(depth-reach)+'px) perspective(260px) rotateX('+angle+'rad)'}
}
const byX=[...caps].sort((a,b)=>a.x-b.x)
export function seat(id){
  const slot=byX.findIndex(c=>c.id===id)
  return slot<0?0:(slot-12.5)/12.5
}
