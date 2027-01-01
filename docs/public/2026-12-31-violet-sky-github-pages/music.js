const button=document.querySelector('#sound')
const hint=document.querySelector('#hint')
let context,master,track,loading,last=-1
let wanted=true,playing=false,failed=false

function fade(level,seconds){
 const param=master.gain,now=context.currentTime
 const current=param.value
 param.cancelScheduledValues(now)
 param.setValueAtTime(current,now)
 param.linearRampToValueAtTime(level,now+seconds)
}

function update(){
 const running=context?.state==='running'
 const audible=Boolean(wanted && running && track && !document.hidden)
 if(audible!==playing){
  playing=audible
  if(playing)fade(.68,4)
  else if(running&&!document.hidden)fade(0,.25)
  else{
   master.gain.cancelScheduledValues(context.currentTime)
   master.gain.setValueAtTime(0,context.currentTime)
  }
 }
 button.setAttribute('aria-pressed',String(playing))
 button.title=playing?'Mute music':'Play music'
 hint.textContent=failed?'Retry sound':!wanted||playing||document.hidden?'':running?'Loading…':'Tap for sound'
}

async function prepare(){
 const response=await fetch('./tide.mp3')
 if(!response.ok)throw Error('Music unavailable')
 const buffer=await context.decodeAudioData(await response.arrayBuffer())
 const source=context.createBufferSource()
 source.buffer=buffer
 source.loop=true
 source.connect(master)
 source.start()
 track=source
}

function start(){
 wanted=true
 failed=false
 try{
  if(!context){
   context=new AudioContext()
   master=context.createGain()
   master.gain.value=0
   master.connect(context.destination)
   context.onstatechange=update
  }
  // A browser may leave resume() pending until a trusted gesture.
  // Decode independently so that the first gesture can start the loop.
  if(context.state!=='running')context.resume().then(update,update)
  if(!track&&!loading){
   loading=prepare().catch(()=>{failed=true}).finally(()=>{loading=null;update()})
  }
 }catch{failed=true}
 update()
}

button.onclick=()=>{
 if(playing){wanted=false;update()}
 else start()
}
function unlock(event){
 if(!wanted||playing||event.target?.closest?.('button')||event.repeat)return
 start()
}
document.addEventListener('click',unlock)
document.addEventListener('keydown',event=>{
 if(event.key==='Enter'||event.key===' ')unlock(event)
})
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){
  update()
  context?.suspend().catch(()=>{})
 }else if(wanted)start()
})
if(!document.hidden)start()

export function report(id){
 if(id<0||id===last||!playing)return
 last=id
 const now=context.currentTime,buf=context.createBuffer(1,context.sampleRate*1.4,context.sampleRate)
 const samples=buf.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=2*Math.random()-1
 const src=context.createBufferSource(),filter=context.createBiquadFilter(),env=context.createGain()
 src.buffer=buf
 filter.frequency.setValueAtTime(620,now)
 filter.frequency.exponentialRampToValueAtTime(92,now+.28)
 env.gain.setValueAtTime(.0001,now)
 env.gain.exponentialRampToValueAtTime(.42,now+.014)
 env.gain.exponentialRampToValueAtTime(.0001,now+1.36)
 src.connect(filter).connect(env).connect(master)
 src.start()
}
