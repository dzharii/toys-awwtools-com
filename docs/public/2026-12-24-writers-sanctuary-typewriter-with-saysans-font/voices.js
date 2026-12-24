// Values are design parameters, not measured historical amplitudes or pitches.
// A cue is timed in ms and belongs to exactly one independently controlled bus.
export const buses=['keys','carriage','paper','bell']
export function score(kind,o={}){
  const {side=0,contact=32,release=42,stop=74,end=94,rows=1,travel=0,seed=1,held=false}=o
  const notes=[]
  const add=(name,bus,at,pan,gain,len,modes,band=0,attack=.5)=>{
    notes.push({name,bus,at,pan,gain,len,modes,band,attack})
  }
  const printing=kind==='print',space=kind==='space'
  if(kind==="load"||kind==="eject"){
    const out=kind==="eject"
    add("peel","paper",0,out?-.14:.1,.19,out?410:330,[],1740,out?87:59)
    add("fold","paper",out?143:112,-.03,.12,230,[],4400,43)
    add("seat","paper",out?464:407,0,.13,72,[290],955)
  }
  if(kind==="bell"){
    add("hammer","bell",0,.41,.078,24,[],4180)
    add("gong","bell",3,.41,.174,1650,[1282,1291,3214,4447],0,2.3)
  }
  if(kind==="roll"){
    if(travel>0)add("landing","carriage",stop,.18,.13+Math.min(.21,travel/stop),112,[188,408,852],1900)
    if(travel>0){
      add("rush","carriage",0,-.17,.125+.11*unitTravel(travel),stop,[],2260,stop*.16)
      const teeth=Math.min(20,Math.ceil(travel/2))
      for(let i=1;i<=teeth;i++)add("rack","carriage",stop*i/(teeth+1),-.18+i*.32/teeth,.042,13,[967],3600)
    }
    add("friction","paper",0,-.1,.083,stop*.76,[],1190,stop*.19)
    const count=Math.min(12,Math.abs(rows))
    for(let i=0;i<count;i++)add("detent","carriage",12+(.43*stop-12)*(i+1)/count,-.18,.14,35,[rows<0?613:553,1121],2510)
  }
  if(kind==="shift"||kind==="unshift"||kind==="latch"){
    add("basket","keys",0,side*.33,.14,63,[kind==="shift"?225:289,530],1090)
    if(kind==="latch")add("lock","keys",18,-.24,.09,30,[1102],3150)
  }
  if(kind==="back"){
    add("pawl","carriage",0,.26,.145,26,[770,1380],2930)
    add("reverse","carriage",29,.07,.1,36,[345,693],1620)
  }
  if(kind==="keyUp"||((printing||space)&&!held))add("keyUp","keys",kind==="keyUp"?0:Math.min(end-5,contact+42),side*.32,.081,29,[662,1460],3350)
  if(printing||space)add("bed","keys",0,side*.36,.135,34,[415,830],1830)
  if(space){
    add("spaceL","keys",contact,-.17,.18,91,[171,352],670)
    add("spaceR","keys",contact+2,.17,.115,77,[186,398],800)
  }
  if(printing){
    add("lift","paper",contact-14,0,.035,18,[],2900,3)
    add("drop","paper",contact+7,0,.027,28,[],1970,3)
    add("link","keys",7,side*.22,.084,21,[1950,3250],5100)
    add('metal','keys',contact,0,.32,69,[553,988,1834,3281],5700)
    add('face','keys',contact+1.4,0,.13,16,[2420],7800,.24)
    add('rubber','keys',contact+2,0,.18,65,[259,771],1260)
    add('rest','keys',contact+53*(o.recovery??1),side*.19,.076,39,[361,732],1400,1.6)
    add('paper','paper',contact+2.5,0,.08,40,[],2100,1)
  }
  if(printing||space){
    add('dog','carriage',release,.09,.084,28,[624],2130)
    add('catch','carriage',stop,.07,.12,48,[341,695],2800)
  }
  if(["print","space","back","roll","shift","unshift"].includes(kind))
    add("chassis",printing||space||kind.includes("shift")?"keys":"carriage",printing||space?contact:0,0,.052,126,[154,317,582],0,1.2)
  const variation=.989+.022*((seed*7919)%997)/997
  for(const n of notes){
    if(["bed","link","rest","keyUp"].includes(n.name))n.modes=n.modes.map(hz=>hz*(1+side*.071)*variation)
    n.gain*=variation
  }
  return notes
}

// Render the same decaying resonators and filtered excitation in the app and tests.
export function pulse(note,rate,seed=1,style='mixed'){
  const n=Math.max(1,Math.round(note.len*rate/1000))
  const out=new Float32Array(n)
  const decay=Math.exp(-6/n)
  let env=1
  if(style!=='sample')for(const [j,hz] of note.modes.entries()){
    const step=2*Math.PI*Math.min(hz,rate*.44)/rate
    const factor=2*Math.cos(step)
    let a=0,b=Math.sin(step)
    env=.61/(1+.72*j)
    for(let i=0;i<n;i++){
      out[i]+=b*env
      const c=factor*b-a
      a=b;b=c;env*=decay
    }
  }
  let low=0,prev=0
  const mix=1-Math.exp(-2*Math.PI*note.band/rate)
  const noise=style!=='modes'&&note.band>0
  env=note.modes.length?1.12:1.45
  const attack=Math.max(1,rate*note.attack/1000)
  for(let i=0;i<n;i++){
    if(noise){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      low+=mix*(seed/2147483648-1-low)
      prev+=mix*.22*(low-prev)
      out[i]+=env*(low-prev)
      env*=decay
    }
    out[i]*=note.gain*Math.min(1,i/attack,(n-i-1)/32)
  }
  return out
}
export function stats(wave){
  let peak=0,sum=0,clipped=0
  for(const f of wave){
    peak=Math.max(peak,Math.abs(f));sum+=f*f
    if(Math.abs(f)>=1)clipped++
  }
  return {peak,rms:Math.sqrt(sum/wave.length),clipped}
}
export function render(notes,rate=48000,seed=1){
  const buffers=new Map()
  for(const bus of buses){
    const list=notes.filter(n=>n.bus===bus)
    if(!list.length)continue
    const size=Math.ceil(Math.max(...list.map(n=>n.at+n.len))*rate/1000)+2
    const left=new Float32Array(size),right=new Float32Array(size)
    for(const note of list){
      const at=Math.round(rate*note.at/1000)
      const wave=pulse(note,rate,seed++)
      const [l,r]=stereo(note.pan)
      for(let i=0;i<wave.length;i++){left[at+i]+=wave[i]*l;right[at+i]+=wave[i]*r}
    }
    buffers.set(bus,[left,right])
  }
  return buffers
}
function unitTravel(n){return Math.max(0,Math.min(1,n/42))}
export function stereo(pan){
  const p=Math.max(-1,Math.min(1,pan))
  return [Math.sqrt((1-p)/2),Math.sqrt((1+p)/2)]
}
export function rhythm(gap){
  return .55+.45*Math.min(1,Math.max(0,gap)/105)
}
