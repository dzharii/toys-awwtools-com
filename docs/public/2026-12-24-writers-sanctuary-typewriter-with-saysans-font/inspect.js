// No keystrokes, key codes, titles, text, wall dates or document IDs.
const allowed=new Set('id queue line column travel error x y rod height age delay audio drift interval shortened step load gain'.split(' '))
export class Trace {
  constructor(){this.reset()}
  reset(){this.events=[];this.totals={};this.lastFrame=null}
  add(event,values={}){
    const entry={event}
    for(const [key,value] of Object.entries(values))
      if(allowed.has(key)&&Number.isFinite(value))entry[key]=Math.round(value*1000)/1000
    if(this.events.length===512)this.events.shift()
    this.events.push(entry)
    this.totals[event]=(this.totals[event]||0)+1
  }
  frame(time){
    if(this.lastFrame!==null&&time>this.lastFrame)this.add('frame',{interval:time-this.lastFrame})
    this.lastFrame=time
  }
  report(){
    const stats=(event,key)=>{
      const list=this.events.filter(e=>e.event===event&&Number.isFinite(e[key])).map(e=>e[key]).sort((a,b)=>a-b)
      const size=list.length
      return size?{size,median:list[Math.ceil(size*.5)-1],p95:list[Math.ceil(size*.95)-1],max:list.at(-1)}:null
    }
    return {counts:{...this.totals},retained:this.events.length,
      editorMs:stats('accepted','delay'),paintMs:stats('paint','delay'),
      firstPoseMs:stats('start','delay'),contactLatenessMs:stats('contact','delay'),
      frameIntervalMs:stats('frame','interval'),outputSkewEstimateMs:stats('sound','audio'),
      contactVsOutputMs:stats('contact','drift'),registrationPx:stats('contact','error'),
      backlog:stats('request','queue')}
  }
  read(){return this.events.map(e=>({...e}))}
}
export function inspect(host,clock,draw,markers){
  if(!new URLSearchParams(host.location?.search).has('inspect'))return null
  const trace=new Trace()
  host.sanctuary=Object.freeze({
    pause(){clock.speed(0);draw(clock.time)},
    step(ms=1000/60){draw(clock.step(ms))},
    speed(rate=1){clock.speed(rate);draw(clock.time)},
    markers(on=true){markers(!!on)},
    events:()=>trace.read(),report:()=>trace.report(),reset:()=>trace.reset()
  })
  return trace
}
