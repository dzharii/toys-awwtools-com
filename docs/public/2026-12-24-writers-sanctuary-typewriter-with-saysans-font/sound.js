import {score,render,rhythm} from './voices.js'
// Mechanical voices. All times are relative to the audio clock, including key release.
export class Room {
  constructor(settings){this.settings=settings}
  start(){
    if(!window.AudioContext||this.settings.muted)return
    if(this.ctx){if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{}); return}
    const c=this.ctx=new AudioContext({latencyHint:'interactive'})
    this.master=c.createGain()
    const compressor=c.createDynamicsCompressor()
    compressor.threshold.value=-10
    compressor.ratio.value=5
    this.master.connect(compressor).connect(c.destination)
    this.room=c.createGain()
    const verb=c.createConvolver()
    const impulse=c.createBuffer(2,Math.floor(c.sampleRate*.64),c.sampleRate)
    for(let channel=0;channel<2;channel++){
      const d=impulse.getChannelData(channel)
      for(let i=0;i<d.length;i++){
        const t=i/c.sampleRate
        if(t>.009)d[i]=(Math.random()*2-1)*Math.exp(-t*10)*.3
      }
    }
    verb.buffer=impulse
    verb.connect(this.room).connect(this.master)
    this.verb=verb
    this.noise=c.createBuffer(1,c.sampleRate*4,c.sampleRate)
    let d=this.noise.getChannelData(0)
    for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
    this.gains={}
    for(let s of ['keys','carriage','bell','paper','wind','fire','clock']){
      const g=this.gains[s]=c.createGain()
      g.connect(this.master)
      if(!['wind','fire'].includes(s))g.connect(verb)
    }
    this.breeze('wind',370,.16,.09)
    this.breeze('fire',155,.25,.44)
    this.update()
    let even=false
    setInterval(()=>{
      if(c.state!=='running'||document.hidden||this.settings.muted)return
      if(this.settings.clock){
        this.event('clock',-.55,(tone,noise)=>{
          noise(0,2400,.018,.08)
          tone(.002,even?1120:890,.022,.019)
          even=!even
        })
      }
    },1000)
    const pop=()=>{
      if(!document.hidden&&c.state==='running'&&this.settings.fire&&!this.settings.muted){
        this.event('fire',.55,(tone,noise)=>{
          noise(0,500+2400*Math.random(),.025,.08+Math.random()*.3)
          noise(.024,4200,.008,.09)
          tone(.001,90+Math.random()*80,.045,.037)
        })
      }
      setTimeout(pop,100+Math.random()**2*1800)
    }
    pop()
  }
  update(){
    const c=this.ctx
    if(!c)return
    const set=(n,v)=>n.gain.setTargetAtTime(v,c.currentTime,.035)
    set(this.master,document.hidden||this.settings.muted?0:.89)
    set(this.room,this.settings.acoustics/170)
    for(const [key,node] of Object.entries(this.gains))set(node,(this.settings[key]/100)**1.35)
  }
  breeze(name,freq,level,rate){
    const c=this.ctx,src=c.createBufferSource(),lfo=c.createOscillator(),filter=c.createBiquadFilter()
    lfo.frequency.value=rate
    let modulation=c.createGain(),vol=c.createGain()
    modulation.gain.value=freq*.42
    lfo.connect(modulation).connect(filter.frequency)
    filter.type='lowpass';filter.frequency.value=freq;filter.Q.value=.1
    src.buffer=this.noise;src.loop=true
    vol.gain.value=level
    src.connect(filter).connect(vol).connect(this.gains[name])
    src.start();lfo.start()
  }
  event(voice,pan,build,offset=0){
    if(!this.ctx||this.settings.muted||!this.settings[voice])return
    const c=this.ctx,now=c.currentTime+offset
    const out=c.createStereoPanner()
    out.pan.value=pan
    out.connect(this.gains[voice])
    const velocity=.89+Math.random()*.19
    const env=(at,duration,volume,attack=.001)=>{
      const g=c.createGain(),t=now+at
      g.gain.setValueAtTime(0,t)
      g.gain.linearRampToValueAtTime(volume*velocity,t+attack)
      g.gain.exponentialRampToValueAtTime(.00004,t+duration)
      g.connect(out)
      return g
    }
    const tone=(at,f,duration,volume,fall=1)=>{
      const osc=c.createOscillator()
      osc.frequency.setValueAtTime(f,now+at)
      osc.frequency.exponentialRampToValueAtTime(f*fall,now+at+duration)
      osc.connect(env(at,duration,volume))
      osc.start(now+at);osc.stop(now+at+duration)
    }
    const noise=(at,f,duration,volume,q=.7,attack=.0008)=>{
      const src=c.createBufferSource(),filter=c.createBiquadFilter()
      src.buffer=this.noise;filter.type='bandpass'; filter.frequency.value=f;filter.Q.value=q
      src.connect(filter).connect(env(at,duration,volume,attack))
      src.start(now+at,Math.random()*2,duration)
    }
    build(tone,noise)
    return now
  }
  play(kind,options={}){
    const c=this.ctx
    if(!c||this.settings.muted)return null
    if(this.runningRoll){
      if(c.currentTime<this.runningRoll.until){
        for(const g of this.runningRoll.gates)g.gain.setTargetAtTime(.0001,c.currentTime,.009)
      }
      this.runningRoll=null
    }
    const gates=[]
    const velocity=kind==="print"||kind==="space"?rhythm((c.currentTime-(this.lastStrike??-10))*1000):1
    if(kind==="print"||kind==="space")this.lastStrike=c.currentTime
    if(velocity<1&&this.trace)this.trace.add("soften",{gain:velocity})
    const seed=Math.floor(Math.random()*1e7)
    const cues=score(kind,{...options,seed}).filter(n=>this.settings[n.bus])
    if(velocity!==1)for(const cue of cues)cue.gain*=velocity
    if(!cues.length)return null
    const tracks=[]
    for(const [bus,[left,right]] of render(cues,c.sampleRate,seed)){
      const buf=c.createBuffer(2,left.length,c.sampleRate)
      buf.getChannelData(0).set(left);buf.getChannelData(1).set(right)
      const source=c.createBufferSource()
      source.buffer=buf
      if(kind==='roll'&&c.createGain){
        const gate=c.createGain()
        source.connect(gate).connect(this.gains[bus]);gates.push(gate)
      }else source.connect(this.gains[bus])
      tracks.push(source)
    }
    const start=(options.epoch??(c.currentTime+.001))+(options.offset||0)
    if(kind==='roll')this.runningRoll={until:start+options.stop/1000,gates}
    tracks.forEach(src=>src.start(start))
    return start
  }
  strike(k,side=0,plan={}){
    const at=this.play(k===' '||k==='\t'?'space':'print',{...plan,side})
    return at===null?null:at+(plan.contact??32)/1000
  }
  step(at=0,v=1){
    this.event('carriage',.08,(tone,noise)=>{
      noise(at,1940,.027,.4*v)
      tone(at+.002,565,.05,.073*v,.73)
      noise(at+.027,3400,.031,.24*v)
      tone(at+.027,341,.066,.072*v,.73)
    })
  }
  ring(at=.035,epoch){
    return this.play('bell',{offset:at,epoch})
  }
  roll(full=false,offset=0,rows=1,duration=full?257:133,travel=full?42:0,epoch){
    return this.play('roll',{rows,offset,stop:duration,travel,epoch})
  }
  rustle(duration=.72,v=1){
    this.event('paper',-.09,(_,noise)=>{
      noise(0,1240,duration,.21*v,.55,duration*.37)
      noise(duration*.1,6100,duration*.8,.09*v,.6,duration*.21)
      for(let i=0;i<6;i++)noise(Math.random()*duration*.78,2250+Math.random()*3000,.07,.074*v)
    })
  }
  chirp(){
    this.event('wind',.45,(tone)=>{
      tone(0,2900,.22,.023,1.6)
      tone(.23,3310,.18,.017,.7)
    })
  }
}

