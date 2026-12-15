export function printSize(cell){
  return Math.max(cell/.6,Math.min(14,cell/.48))
}
export function face(glyph){
  const c=glyph.codePointAt(0)
  return {dx:.006*Math.sin(c*2.73),dy:.011*Math.sin(c*1.19),weight:.004*Math.cos(c*.89)}
}

// A small reusable alpha tile, anchored to the impression in local glyph space.
const dyes=new WeakMap()
export function weave(x,y){
  const t=Math.sin(x*12.9898+y*78.233)*43758.5453
  const grain=t-Math.floor(t)
  return Math.round(253-17*grain-((x+y)%3===0?6:0))
}
export function swatch(ctx,color){
  if(!ctx.createPattern||!globalThis.document)return color
  if(!dyes.has(ctx))dyes.set(ctx,new Map())
  const colors=dyes.get(ctx)
  if(colors.has(color))return colors.get(color)
  const c=document.createElement('canvas')
  c.width=c.height=48
  const a=c.getContext('2d'),pixels=a.createImageData(48,48),rgb=parseInt(color.slice(1),16)
  for(let y=0;y<48;y++)for(let x=0;x<48;x++){
    const i=4*(y*48+x)
    pixels.data[i]=rgb>>16;pixels.data[i+1]=(rgb>>8)&255;pixels.data[i+2]=rgb&255
    pixels.data[i+3]=weave(x,y)
  }
  a.putImageData(pixels,0,0)
  const dye=ctx.createPattern(c,'repeat')||color
  colors.set(color,dye)
  return dye
}
export function edge(seed,size){
  return {x:size*.006*seed,y:size*.004*(seed*seed-.5),width:size*(.032+.003*seed)}
}
export function density(seed,strength=0){
  return Math.max(0,Math.min(1,(.94+seed*.054)*Math.abs(strength||100)/100))
}
export function contactWeight(glyph){
  return /[.,;:!]/.test(glyph)?.0035:/[WMwm@%]/.test(glyph)?-.002:0
}
export function relief(size,lamp=70,daylight=70){
  return size<20?null:{x:size*.021*lamp/100,y:size*.026,alpha:Math.min(.2,(lamp+daylight)*.0012)}
}
export function deposited(alpha,glyph,layers){
  const count=layers?.reduce((n,l)=>n+(l.glyph===glyph),0)||0
  return 1-(1-alpha)*Math.pow(.58,count)
}
export function grain(glyph,impression){
  const serial=impression?.serial||impression||0
  return Math.sin(3.81*serial+glyph.codePointAt(0)*.95)
}
