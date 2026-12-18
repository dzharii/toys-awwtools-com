import {cast} from './keeper.js'
import {renderer,clamp,smooth,reduced,setMotion} from './renderer.js'
import {cinema} from './cinematics.js'
import {day,midnight,commit,allowed,greeting,storage,KEY,format} from './game.js'
const $=id=>document.getElementById(id)
const world=$('world'),altar=$('altar'),sub=$('subtitle'),skip=$('skip'),book=$('book'),result=$('result'),confirm=$('confirm')
const prefKey=KEY+':preferences'
let prefs={}
try{prefs=JSON.parse(localStorage.getItem(prefKey))||{}}catch{}
let muted=!!prefs.muted,captions=!prefs.hideCC
setMotion(prefs.motion??reduced)
function savePreferences(){
 try{localStorage.setItem(prefKey,JSON.stringify({muted,hideCC:!captions,motion:reduced}))}catch{}
}
const db=storage(()=>warn('Browser storage unavailable. Progress lasts only for this visit.'))
function warn(msg){$('warning').textContent=msg;$('warning').hidden=false}
let state,phase='entry',currentDate=day(),selected=0,hover=0,clock=0,start=0,events=[],speech=null,focusX=0
let ctx,master,ambient,clips={},playing=new Set(),music=false,started=false,waiting=false
let flowEnd=0,verdictAt=0,windTime=-100,ignition=0,gained=0,opening=0,closeUp=0,replay=false
const choices=[]
const data=async url=>{const res=await fetch(url);if(!res.ok)throw Error(url);return res.json()}
const [lines,info]=await Promise.all([data('lines.json'),data('sound/speech.json')])
const resources=['air','chant','bell0','stone','v0','v6','v7','v8','seal','release','rush','cry0','cry1','gust','wick','drum','ascend',...lines.map((_,i)=>'v'+i),...Array.from({length:5},(_,i)=>'bell'+(i+1)),...Array.from({length:4},(_,i)=>'gold'+(i+1)),'rain0','rain1','rain2']
async function get(path){
 for(let i=0;i<3;i++){try{const r=await fetch(path);if(r.ok)return await r.arrayBuffer()}catch{}}
 throw Error('Unable to load '+path)
}
async function setupSound(){
 if(!window.AudioContext)return
 ctx=new AudioContext();master=ctx.createGain();ambient=ctx.createGain()
 master.gain.value=muted?0:1;ambient.connect(master);master.connect(ctx.destination)
 const list=[...new Set(resources)]
 for(let i=0;i<list.length;i+=9){
 await Promise.all(list.slice(i,i+9).map(async name=>{
 try{clips[name]=await ctx.decodeAudioData(await get('sound/'+name+'.mp3'))}
 catch(e){console.warn(e.message)}
 }))
 }
}
const audioReady=setupSound().catch(()=>{muted=true;captions=true})
function sound(name,gain=.5,rate=1,pan=0,loop=false){
 if(!clips[name])return
 const src=ctx.createBufferSource(),vol=ctx.createGain(),p=ctx.createStereoPanner()
 src.buffer=clips[name];src.playbackRate.value=rate;src.loop=loop
 vol.gain.value=gain;p.pan.value=pan
 src.connect(vol).connect(p).connect(loop?ambient:master)
 const node={src,vol,name}
 if(!loop)playing.add(node)
 src.onended=()=>{playing.delete(node);src.disconnect();vol.disconnect();p.disconnect()}
 src.start()
}
function hush(voiceOnly=false){
 for(const node of playing){
 if(voiceOnly&&!node.name.startsWith('v'))continue
 node.vol.gain.setTargetAtTime(0,ctx.currentTime,.028);node.src.stop(ctx.currentTime+.15)
 }
 speech=null;sub.textContent=''
}
function duck(vol){if(ctx)ambient.gain.setTargetAtTime(vol,ctx.currentTime,.28)}
function control(id,value,on,off){
 const b=$(id);b.setAttribute('aria-pressed',String(value));b.title=value?on:off;b.setAttribute('aria-label',b.title)
}
$('sound').onclick=()=>{
 muted=!muted;control('sound',!muted,'Mute sound','Enable sound')
 if(!muted)unlock();if(master)master.gain.setTargetAtTime(muted?0:1,ctx.currentTime,.04)
 savePreferences();showLine()
}
$('cc').onclick=()=>{captions=!captions;control('cc',captions,'Hide subtitles','Show subtitles');savePreferences();showLine()}
if(!document.fullscreenEnabled)$('full').hidden=true
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await world.requestFullscreen()}catch{$('full').hidden=true}}
document.onfullscreenchange=()=>control('full',!document.fullscreenElement,'Full screen','Exit full screen')
function unlock(){
 ctx?.resume().catch(()=>{})
 if(!music&&clips.air&&clips.chant){
  sound('air',.31,1,0,true);sound('chant',.23,1,0,true);music=true
 }
}
function showLine(){
 sub.textContent=speech&&(captions||muted||!clips['v'+speech.id])?lines[speech.id]:''
}
function say(id){
 speech={id,since:clock};sound('v'+id,.88);showLine();duck(.32)
}
const duration=id=>info[id][0]
function after(time,fn){events.push([time,fn]);events.sort((a,b)=>a[0]-b[0])}
function stage(name){
 world.dataset.phase=phase=name;start=clock;events=[]
 skip.hidden=name!=='intro';altar.hidden=!['choose','judgment'].includes(name)
 $('gate').inert=name!=='entry';result.hidden=!['lost','won'].includes(name)
 $('ledger').hidden=!['entry','choose','won','lost'].includes(name)
 $('days').textContent=state.currentStreak+' / 7'
 if(state.currentStreak>7)$('days').textContent=state.currentStreak+' days'
 $('ledger').querySelector('small').textContent=state.currentStreak>7?'Seven lit':'Day streak'
 if(book.open)book.close()
}
function pairs(id,rows){
 const dl=$(id);dl.replaceChildren()
 for(let [label,value] of rows){
  const k=document.createElement('dt'),v=document.createElement('dd')
  k.textContent=label;v.textContent=value;dl.append(k,v)
 }
}
const days=n=>n+(n===1?' day':' days')
$('ledger').onclick=()=>{
 if(!state)return
 pairs('stats',[['Current streak',days(state.currentStreak)],['Longest streak',days(state.longestStreak)],['Offerings made',format(state.totalAttempts)],['Accepted',format(state.totalSuccesses)],['Rejected',format(state.totalFailures)],['Tokens offered',format(state.totalTokensOffered)],['Last offering',state.lastAttempt?format(state.lastAttempt.amount)+' · '+({low:'Too little',high:'Too much',accepted:'Accepted'})[state.lastAttempt.outcome]:'None']])
 book.showModal()
}
$('close').onclick=()=>book.close()
$('gentle').checked=reduced
$('gentle').onchange=()=>{setMotion($('gentle').checked);savePreferences()}
control('sound',!muted,'Mute sound','Enable sound')
control('cc',captions,'Hide subtitles','Show subtitles')
function gust(){
 windTime=clock;sound('gust',.48,1.1);duck(.19)
}
function offer(){
 if(phase!=='intro')return
 hush(true);stage('choose');duck(.74);hover=selected=0;waiting=false
 altar.style.opacity=1;altar.style.setProperty('--fill',0)
 $('omen').textContent=lines[state.dailyChallenge.hint==='lower'?7:8]
 $('command').textContent='Choose a seal'
 $('attempt').textContent='One offering per day'
 confirm.disabled=true
 for(let [i,b] of choices.entries()){b.disabled=!allowed(state.dailyChallenge,i+1);b.setAttribute('aria-pressed','false')}
 after(30,()=>{if(!book.open)say(22)})
}
function intro(){
 stage('intro');duck(.78)
 sound('bell0',.54);sound('drum',.3,.74)
 opening=state.totalAttempts?1.12:3.42
 const greet=greeting(state)
 if(state.missed){gust();opening=2.3;skip.disabled=true;after(1.46,()=>{skip.disabled=false;db.update(s=>s.missed=0)})}
 else skip.disabled=false
 after(opening-.44,()=>sound('stone',.4,1.15))
 after(opening+.47,()=>sound('bell3',.16,.72))
 const hint=state.dailyChallenge.hint==='lower'?7:8
 const ask=opening+1.71+duration(greet),hintAt=ask+duration(6)+.49
 after(opening+1.16,()=>say(greet));after(ask,()=>say(6));after(hintAt,()=>say(hint))
 after(hintAt+duration(hint)+.44,offer)
}
const keeper=cast()
world.setAttribute('aria-label','The Offering. A golden statue of '+keeper.name+' guards the temple.')
const ready=Promise.all([renderer(keeper),cinema(keeper),...['0','1','2','3','seal','book'].map(name=>{let im=new Image();im.src=name+'.webp';return im.decode()})])
const loaded=Promise.all([ready,audioReady])
loaded.catch(()=>warn('A temple asset could not load. Refresh to try again.'))
$('enter').onclick=async()=>{
 if(started||!state||phase!=='entry')return
 started=true;unlock();$('enter').disabled=true
 const label=$('enter').querySelector('span')
 const delay=setTimeout(()=>label.textContent='Awakening...',240)
 try{
  await loaded
  unlock()
  await sync()
  if(phase==='entry')intro()
 }catch{started=false;warn('Unable to enter the temple. Please refresh.')}
 finally{clearTimeout(delay);label.textContent='Enter the temple';$('enter').disabled=false}
}
skip.onclick=offer
function highlight(i){
 if(phase!=='choose'||i===hover)return
 hover=i
 if(i)sound('bell'+(2+i%4),.095,.95+Math.random()*.05,(i-6.5)*.11)
}
function select(n){
 if(waiting||phase!=='choose'||!allowed(state.dailyChallenge,n))return
 selected=n
 choices.forEach((b,i)=>b.setAttribute('aria-pressed',String(i+1===n)))
 sound('seal',.26,.92+n*.014);sound('gold'+(1+n%4),.27)
 $('filled').src=Math.ceil(n/4)+'.webp'
 altar.style.setProperty('--fill',1)
 $('command').textContent='Make offering'
 $('attempt').textContent=format(n*1000)+' tokens · One offering today'
 confirm.disabled=false;confirm.setAttribute('aria-label','Make offering of '+format(n*1000)+' tokens')
}
function arrange(){
 const narrow=innerWidth/innerHeight<=1.1
 for(const [i,b] of choices.entries()){
  b.style.gridColumn=narrow?'auto':String(i%6+1+(i%6>=3?1:0))
  b.style.gridRow=narrow?'auto':String(1+Math.floor(i/6))
 }
}
for(let n=1;n<=12;n++){
 const b=document.createElement('button')
 b.textContent=format(n*1000);b.setAttribute('aria-label',b.textContent+' tokens')
 b.onpointerenter=()=>{if(!b.disabled)highlight(n)};b.onpointerleave=()=>highlight(0)
 b.onfocus=()=>highlight(n);b.onblur=()=>highlight(0);b.onclick=()=>select(n)
 choices.push(b);$('choices').append(b)
}
arrange()
window.addEventListener('resize',arrange)
document.addEventListener('keydown',e=>{
 if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||book.open)return
 if(e.key==='Escape'&&phase==='intro'&&!skip.disabled&&!document.fullscreenElement)offer()
 if(phase==='choose'&&e.key.startsWith('Arrow')){
  e.preventDefault()
  const inc=({ArrowLeft:-1,ArrowRight:1,ArrowUp:innerWidth/innerHeight<=1.1?-4:-6,ArrowDown:innerWidth/innerHeight<=1.1?4:6})[e.key]
  let i=hover||selected||0
  for(let k=0;k<12;k++){
   i=i===0?1:(i-1+inc+12)%12+1
   if(!choices[i-1].disabled){choices[i-1].focus();break}
  }
 }
 if((e.code==='Space'||e.key==='Enter')&&document.activeElement===document.body){
  e.preventDefault();if(phase==='entry')$('enter').click();else if(phase==='intro'&&!skip.disabled)offer()
 }
})
confirm.onclick=async()=>{
 if(waiting||!selected||phase!=='choose')return
 waiting=true;confirm.disabled=true
 const challenge=state.dailyChallenge
 try{
  const r=await db.update(s=>s.dailyChallenge.date===challenge.date&&s.dailyChallenge.min===challenge.min&&s.dailyChallenge.hint===challenge.hint&&commit(s,day(),selected))
  state=r.state
  if(r.changed)judgment(false)
  else await sync(true)
 }finally{waiting=false}
}
function judgment(repeat){
 const a=state.lastAttempt
 replay=repeat;hush();stage('judgment');duck(.72)
 selected=a.amount/1000;hover=0;confirm.disabled=true
 choices.forEach(b=>b.disabled=true)
 $('filled').src=Math.ceil(selected/4)+'.webp'
 altar.style.opacity=1;altar.style.setProperty('--fill',1)
 sound('seal',.34,.75);sound('bell1',.32,1.03-selected*.019)
 after(.39,()=>sound('stone',.3,1.52))
 after(.66,()=>sound('gold1',.29))
 after(1.23,()=>sound('rain'+Math.floor((selected-1)/4),.14+.009*selected,1.07))
 after(.97,()=>sound('ascend',.25,.95))
 flowEnd=4.4+selected*.128
 verdictAt=flowEnd+2.25+(a.amount/1000%4)*.27
 after(flowEnd,()=>{hush();duck(.06)})
 after(verdictAt,()=>say(a.line))
 const next=verdictAt+duration(a.line)
 if(a.outcome==='accepted')after(next+.27,blessing)
 else{
  after(next+.66,()=>say(15))
  const drop=next+.66+duration(15)
  // The draft reaches the wicks on the last syllable, without delaying the trap.
  after(drop-.73,gust)
  after(drop+.035,fall)
 }
}
function fall(){
 hush();stage('fall');duck(0)
 sound('release',.52);sound('rush',.42)
 after(.24,()=>sound('cry'+state.lastAttempt.cry,.53))
 after(5,finish)
}
function blessing(){
 stage('blessing');duck(.61)
 gained=state.lastAttempt.after
 sound('ascend',.34,1.17);sound('gold2',.23,.86)
 after(.4,()=>sound('bell2',.22))
 after(1.18,()=>say(19))
 ignition=5.17;closeUp=7.38
 after(ignition,()=>{sound('wick',.32);sound('bell3',.48,.85)})
 if(gained===7){
  after(ignition+.34,()=>sound('bell4',.36,.85))
  after(ignition+.87,()=>sound('bell5',.33,.85))
  after(6.46,()=>say(20))
  after(6.93+duration(20),()=>say(21))
  closeUp=7.4+duration(20)+duration(21)
 }
 after(closeUp+.32,finish)
}
function finish(){
 const a=state.lastAttempt
 if(!replay)db.update(s=>{if(s.lastAttempt?.date===a.date)s.lastAttempt.cinematicCompleted=true})
 showResult()
}
function showResult(){
 const a=state.lastAttempt
 if(!a)return
 const won=a.outcome==='accepted',seven=won&&a.after===7
 hush();stage(won?'won':'lost');duck(won?.62:0)
 $('epithet').querySelector('span').textContent=won?(seven?'Seven flames':'Offering accepted'):(a.outcome==='low'?'Too little':'Too much')
 $('verdict').textContent=won?(seven?'Seven days':'One more day'):'Game over'
 $('message').textContent=won?(seven?'You have outwitted fate itself.':days(a.after)+' survived. Return tomorrow.'):'Try again tomorrow.'
 pairs('summary',[['Your offering',format(a.amount)],['Accepted range',format(a.min)+' - '+format(a.max)],[won?'Current streak':'Days survived',days(won?a.after:a.before)],['Longest streak',days(state.longestStreak)]])
 countdown()
}
$('replay').onclick=async()=>{
 if(!['won','lost'].includes(phase)||waiting)return
 waiting=true;unlock()
 try{
  await loaded;unlock()
  if(state.lastAttemptDate!==day())await sync(true)
  else judgment(true)
 }finally{waiting=false}
}
function countdown(){
 const d=new Date(),n=Math.max(0,Math.ceil((midnight(d)-d)/1000))
 $('timer').textContent=[Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(x=>String(x).padStart(2,'0')).join(':')
}
async function sync(force=false){
 const {state:s}=await db.update()
 const prev=state
 const date=s.dailyChallenge.date
 if(!force&&prev&&currentDate===date&&prev.lastAttemptDate===s.lastAttemptDate)return
 state=s;currentDate=date
 if(s.lastAttemptDate===date){showResult();return}
 started=false;hush();duck(.05);stage('entry')
}
window.addEventListener('storage',e=>{if((e.key===KEY||!e.key)&&!waiting)sync()})
setInterval(()=>{if(day()!==currentDate&&!waiting)sync();if(!result.hidden)countdown()},1000)
await sync()
const [render,film]=await ready
const rand=i=>{const x=Math.sin(i*93.61+1.9)*43758;return x-Math.floor(x)}
let last=performance.now(),target=null
function stream(X,Y){
 if(phase!=='judgment'&&phase!=='blessing')return []
 const blessed=phase==='blessing',t=clock-start
 const elapsed=blessed?flowEnd+1:t
 const r=Math.min(innerWidth/33,innerHeight/46),items=[]
 const count=reduced?7:10+selected*8
 const rect=$('bowl').getBoundingClientRect()
 const from=rect.top+rect.height*.37,amount=blessed?smooth(t/1.03):0
 for(let i=0;i<count&&amount<1;i++){
  const birth=.88+(flowEnd-2.58)*i/count
  const u=clamp((elapsed-birth)/(1.2+.47*rand(i)))
  if(u<=0)continue
  const k=smooth(u),a=rand(i+9)*6.283+Math.min(elapsed,flowEnd)*.94
  const radius=(1-amount)*(.5+rand(i+1)*1.88)*Math.sqrt(count)*r*.33
  const orbitX=Math.sin(a)*radius
  const orbitY=Math.cos(a)*radius*.38-radius*.69
  const arc=reduced?0:Math.sin(Math.PI*u)
  const x=X+orbitX*k+arc*(Math.sin(u*5+i)*1.57+(i%2?1:-1)*1.6)*r
  const y=from*(1-k)+Y*k+orbitY*k-arc*r*1.2
  items.push([x,y,(.42+.45*rand(i+21))*r*(1-amount)*smooth(u*7),u*6+rand(i)*2.9+Math.min(elapsed,flowEnd)*.22,5*u+rand(i+11)])
 }
 return items
}
function tick(now){
 requestAnimationFrame(tick)
 if(document.hidden||now-last<15)return
 const dt=Math.max(0,(now-last)/1000);last=now;clock+=dt
 while(events.length&&events[0][0]<=clock-start)events.shift()[1]()
 const t=clock-start,a=state.lastAttempt
 let jaw=0,wide=0
 if(speech){
  const d=clock-speech.since,[len,env,hi]=info[speech.id]
  const k=d*30,b=Math.floor(k),u=k-b
  jaw=((env[b]||0)*(1-u)+(env[b+1]||0)*u)*.009;wide=(hi[b]||0)*.01
  if(d>len+.28){speech=null;showLine();duck(.78)}
 }
 let blink=1,power=0,heat=0,joy=0,veil=0,zoom=0,ignite=-10,fall=-1
 let lit=state.currentStreak,visible=1,compact=0
 const gustTime=clock-windTime
 const gust=gustTime<2.1?gustTime:-1
 const portrait=innerWidth/innerHeight<=1.1
 switch(phase){
  case 'entry':blink=visible=0;break
  case 'intro':
   blink=smooth((t-opening)/1.16)
   if(state.missed&&t<1.5)lit=state.missed
   veil=state.missed?0:.9*smooth(t/.42)*(1-smooth((t-.42)/2.4))
   break
  case 'choose':compact=1;break
  case 'judgment':
   lit=a.before;compact=1-smooth(t/.75)
   heat=(.13+selected*.054)*smooth((t-.6)/1.82)*(1-smooth((t-flowEnd+.5)/.5))
   altar.style.setProperty('--fill',1-smooth((t-1)/(flowEnd-2)))
   altar.style.opacity=1-smooth((t-flowEnd+.81)/.8)
   break
  case 'fall':
   fall=t;visible=0;veil=smooth((t-(reduced?.21:1.96))/(reduced?.66:.83))
   break
  case 'blessing':
   lit=a.before
   power=smooth(t/.83)*(1-smooth((t-3.6)/1.8))
   joy=smooth(t/.93)
   ignite=t-ignition
   zoom=reduced?(ignite>=0?1:0):smooth((t-2.4)/4.63)
   break
  case 'won':zoom=1;ignite=8;break
  case 'lost':visible=0;break
 }
 const hero=a?.outcome==='accepted'?(a.after-1)%7:0
 const gaze=phase==='choose'?(hover||selected):0
 focusX+=((gaze?(gaze-6.5)/5.5:0)-focusX)*Math.min(1,dt*7)
 $('veil').style.opacity=veil
 $('scene').style.filter=zoom?'blur('+zoom*11+'px) brightness('+(1-zoom*.57)+')':''
 $('scene').style.transform=zoom?'scale('+(1+.29*zoom)+')':fall>=0&&reduced?'translateY(-'+Math.min(6,t*8)+'%)':'none'
 if(phase==='lost'||fall>2.74){$('spark').hidden=true;return}
 target=film({clock,lit:Math.min(7,lit),gust,fall,zoom,hero,ignite,compact,visible,mutedMotion:reduced})
 render({t:clock*(reduced?.12:1),awake:blink,voice:jaw,wide,joy,heat:heat+.019*Math.min(7,lit),power,gaze:focusX,entry:phase==='entry'?1:0},stream)
 const fire=$('spark')
 if(phase==='blessing'&&ignite>=-2.26&&ignite<.32&&target&&!reduced){
  const u=smooth((ignite+2.26)/2.26)
  const x=innerWidth*.503,y=innerHeight*(innerWidth/innerHeight<=.8?.334:portrait?.415:.458)
  fire.hidden=false
  fire.style.left=x+(target[0]-x)*u+Math.sin(Math.PI*u)*innerWidth*.055+'px'
  fire.style.top=y+(target[1]-y)*u-Math.sin(Math.PI*u)*innerHeight*.19+'px'
  fire.style.opacity=smooth(u*9)*(1-smooth(ignite/.32))
 }else fire.hidden=true
}
requestAnimationFrame(tick)
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)ctx?.suspend()
 else{last=performance.now();if(started||music)ctx?.resume();if(!waiting)sync()}
})
