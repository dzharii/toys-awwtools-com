import {pullRatio} from './carriage.js'
import {Editor, samples, words, manuscript, clamp, asText, complete, percent, linesPerPage, split, clean} from './editor.js'
import {Cabinet,remember,readPreferences,download,copyText,importText,proof,suggest} from './files.js'
import {Room} from './sound.js'
import {Scene} from './scene.js'
import {icon,addIcons} from './icons.js'
const $=id=>document.getElementById(id)
const onTouch=matchMedia('(pointer:coarse)').matches
const panel=$('panel'), input=$('input')
const defaults={muted:false,keys:75,carriage:62,bell:51,paper:55,wind:18,clock:0,fire:0,acoustics:38,
  autoRepeat:true,strictPunctuation:false,referenceSlip:false,assistedBackspace:true,manualMargin:false,spacing:1,daylight:70,lamp:70,time:'Morning',weather:'Snow',bird:true,steam:true,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,
  surroundings:true,hideControls:false,zoom:false,margin:1,textSize:100,guidance:true,errors:true,spelling:false,grammar:false,ack:true,stats:true,
  showTime:true,showWords:true,showSpeed:true,showAccuracy:true,showProgress:true}
const pref=readPreferences(),s={...defaults,...pref.s}
const cabinet=new Cabinet(),docs=await cabinet.open()
const room=new Room(s)
let showing='',ed,doc,lock=false,shift=false,warned=false,archive=false,search='',ejecting=false,tab='Study',prevLamp=s.lamp||70
let noteTimer,proofTimer,saveTimer,active=0,dict=[],hideTimer,reviewTimer
let currentJournal=false,commitEcho=null,composing=false
const deskSession={seconds:0,keystrokes:0,hits:0,tries:0,written:0,partial:false}
function showControls(){
  clearTimeout(hideTimer)
  $('desk').classList.toggle('immersed',false)
  if(s.hideControls&&!panel.open)hideTimer=setTimeout(()=>{
    if(!panel.open)$('desk').classList.toggle('immersed',true)
  },4000)
}
for(const evt of ['pointermove','pointerdown','focusin'])document.addEventListener(evt,showControls)

const titleFree='Untitled manuscript'
const newest=(list=docs)=>list.slice().sort((a,b)=>b.touched-a.touched)
const available=()=>newest().filter(d=>!d.archived)
const currentMode=guided=>available().find(d=>!!d.source===guided)
const savePrefs=()=>remember({s,current:doc.id})
function toast(text,time=2500){
  const n=$('notice')
  n.textContent=text;n.hidden=false;clearTimeout(noteTimer);noteTimer=setTimeout(()=>n.hidden=true,time)
}
function persist(d){
  return cabinet.save(d).catch(()=>{warned=true;toast('Unable to save in this browser. Export a copy before closing.',11000)})
}
function flush(){
  clearTimeout(saveTimer)
  if(doc)persist(doc)
}
function queue(){clearTimeout(saveTimer);saveTimer=setTimeout(flush,145)}
function focus(force=false){
  if(!panel.open&&(!onTouch||force))input.focus({preventScroll:true})
}
function control(id,name,label){
  const b=$(id);b.innerHTML=icon(name);b.title=label;b.ariaLabel=label
}
function reflect(){
  showControls()
  control('volume',s.muted?'muted':'sound',s.muted?'Enable sound':'Mute sound')
  control('zoom',s.zoom?'unzoom':'focus',s.zoom?'Return to desk':'Focus on paper')
  const fs=!!document.fullscreenElement||!!document.webkitFullscreenElement
  control('fullscreen',fs?'restore':'expand',fs?'Exit full screen':'Full screen')
  for(const b of document.querySelectorAll('#modes button'))b.setAttribute('aria-pressed',String(ed.guided===(b.dataset.action==='guided')))
  $('journalLabel').hidden=!s.stats
  $('notebook').hidden=!s.stats
  $('keyboard').classList.toggle('shift',shift)
  scene.keys.ShiftLock.k.setAttribute('aria-pressed',String(lock))
  $('inkSelector').setAttribute('aria-pressed',String(!!s.burgundy))
  $('inkSelector').title=s.burgundy?'Burgundy ribbon. Switch to black':'Black ribbon. Switch to burgundy'
  $('stopMode').setAttribute('aria-pressed',String(!!s.manualMargin))
  $('stopMode').title=s.manualMargin?'Manual stop. Click for automatic return. F7 releases this line.':'Enable manual margin stop'
  $('lineSpace').textContent=['','I','II','III'][s.spacing]
  $('lineSpace').title='Free writing line spacing ('+s.spacing+'). Press to cycle.'
  scene.changeKeys(shift||lock)
  $('lamp').ariaPressed=String(s.lamp>0)
  $('ink').ariaLabel=doc.title+(ed.guided?', guided transcription':', free writing')
  input.ariaLabel=ed.guided?'Transcribe '+doc.title:'Write in '+doc.title
}
function load(d,feed=true){
  if(showing==='review')saveReview()
  if(doc)flush()
  clearTimeout(proofTimer)
  if(!docs.includes(d))docs.push(d)
  if(showing==='review'){showing='';panel.close()}
  doc=d;doc.touched=Date.now();doc.archived=false
  commitEcho=null;composing=false;input.value=''
  ed=new Editor(doc);lock=false;shift=false;scene.figures=false
  active=0;deskSession.partial=false
  scene.finishSheet();scene.vacant(false);scene.size(ed);reflect();savePrefs();persist(doc)
  if(feed)scene.feed()
  $('finished').hidden=true
  close();check()
}
function check(){
  clearTimeout(proofTimer)
  ed.marks=[]
  if(ed.guided||!s.spelling&&!s.grammar)return
  const target=ed,at=doc.text
  proofTimer=setTimeout(async()=>{
    try{
      const marks=await proof(doc,s,dict)
      if(ed===target&&doc.text===at){ed.marks=marks;if(!scene.transport.pending.length)scene.draw(ed)}
    }catch{toast('Spelling dictionary unavailable.')}
  },420)
}
function refreshSettings(){
  scene.light();scene.size(ed);reflect();room.update();savePrefs();check()
}
function completeNote(){
  if(!s.ack||!complete(doc))return
  $('finished').querySelector('span').textContent='Manuscript complete.'
  $('finished').hidden=false
}
function update(before,animated=false){
  if(!animated)scene.draw(ed)
  if(before!==undefined){
    queue();check()
    if(!before&&complete(doc))completeNote()
    if(!complete(doc))$('finished').hidden=true
  }
}
function insert(text,track=true,physical){
  if(!text)return
  const received=scene.trace?performance.now():0
  if(ejecting)finishRemoval()
  if(scene.empty){scene.vacant(false);scene.feed()}
  if(track&&s.manualMargin&&!ed.guided&&ed.pos===ed.anchor&&ed.column>=ed.width+(ed.released===ed.row.from?3:0)&&text!=='\n'){
    scene.trace?.add('lock',{column:ed.column})
    toast('Right margin. Enter to return or F7 to release.',1500)
    return
  }
  const before=complete(doc)
  const {hits,tries,keystrokes}=doc
  const spacing=!ed.guided&&track&&text==='\n'?s.spacing:1
  ed.strict=s.strictPunctuation
  if(!ed.insert(text.repeat(spacing),track,track?scene.ribbon.impression(s.burgundy):0)){
    if(ed.guided&&ed.pos===ed.cells.length){
      if(complete(doc))completeNote()
      else{ed.move(ed.firstError());scene.draw(ed);room.step();toast('Returned to the first unfinished character.')}
    }
    return
  }
  if(track){
    doc.keystrokes-=spacing-1
    if(ed.guided&&doc.tries!==tries)scene.trace?.add('transcription',{step:doc.tries-tries-(doc.hits-hits),column:ed.column})
    deskSession.hits+=doc.hits-hits
    deskSession.tries+=doc.tries-tries
    deskSession.keystrokes+=doc.keystrokes-keystrokes
    for(const char of text){
      const inWord=/[\p{L}\p{N}]/u.test(char)
      if(inWord&&!deskSession.partial)deskSession.written++
      deskSession.partial=inWord||deskSession.partial&&/['’\-]/.test(char)
    }
    if(!active){doc.seconds++;deskSession.seconds++}
    active=Date.now()
    const enter=text==='\n'
    const gap=text===' '||text==='\t'
    scene.trace?.add("accepted",{delay:performance.now()-received})
    scene.action(ed,enter?'Enter':text,enter?'return':gap?'space':'print',physical)
  }else room.rustle()
  update(before,track)
}
function erase(back,ctrl){
  if(ejecting)finishRemoval()
  if(!ed.station&&ed.anchor===ed.pos&&(back?ed.pos===0:ed.pos===ed.cells.length))return
  if(back&&!ctrl&&!s.assistedBackspace&&!ed.guided&&ed.pos===ed.anchor){
    if(ed.backspace()){
      scene.action(ed,'Backspace','back')
      scene.trace?.add('backstep',{column:ed.column})
      queue()
    }
    return
  }
  const before=complete(doc)
  const simple=!ed.station&&!ctrl&&ed.anchor===ed.pos
  const oldLine=ed.line,oldLength=ed.cells.length
  const erased=Math.abs(ed.anchor-ed.pos)||1
  ed.remove(back,ctrl)
  scene.trace?.add("correction",{step:erased,column:ed.column})
  scene.action(ed,back?'Backspace':'','back',undefined,simple&&oldLine===ed.line&&(ed.guided||oldLength!==ed.cells.length))
  update(before,true)
}
function move(key,shift=false,ctrl=false){
  const from=ed.pos,station=ed.station
  ed.go(key,shift,ctrl)
  if(station||from!==ed.pos)scene.action(ed,'','move')
  else scene.draw(ed)
  queue()
}
function turnPaper(dir){
  if(!ed.turn(dir))return
  scene.action(ed,'','roller')
  queue()
}
function press(key){
  if(panel.open)return
  if(ejecting)finishRemoval()
  room.start()
  if(key==='ShiftLock'){lock=!lock;shift=false;scene.strike(key);room.play('latch',{side:-1});reflect()}
  else if(key==='Shift'||key==='ShiftRight'){shift=lock?false:!shift;lock=false;scene.strike(key);room.play(shift?'shift':'unshift',{side:key==='Shift'?-1:1});reflect()}
  else if(key==='Figures'){scene.figures=!scene.figures;scene.strike(key);room.step();shift=false;reflect()}
  else if(key==='Backspace')erase(true)
  else{
    insert(scene.character(key,shift||lock),true,key)
    if(shift){shift=false;reflect()}
  }
  focus()
}
const scene=new Scene(s,room,press,()=>{if(ed)scene.size(ed)})
addIcons()
if(!docs.length){
  for(const [name,body] of [...samples].reverse()){
    const d=manuscript(name,body);docs.push(d);persist(d)
  }
  pref.current=docs[docs.length-1].id
}
load(available().find(d=>d.id===pref.current)||available()[0]||manuscript(titleFree),false)
window.addEventListener('resize',()=>scene.size(ed))
document.addEventListener('fullscreenchange',reflect)
document.addEventListener('webkitfullscreenchange',reflect)
window.addEventListener('pagehide',()=>{if(showing==='review')saveReview();flush()})
document.addEventListener('visibilitychange',()=>{room.update();if(document.hidden){scene.draw(ed);if(showing==='review')saveReview();flush();active=0}})
document.addEventListener('pointerdown',()=>room.start(),true)
setInterval(()=>{
  if(!document.hidden&&!panel.open&&Date.now()-active<30000){
    doc.seconds++;deskSession.seconds++
    if(doc.seconds%10===0)queue()
  }
},1000)

function history(redo){
  const before=complete(doc)
  ed.undo(redo);room.step();update(before)
}
const arrows=['ArrowDown','ArrowUp','ArrowRight','ArrowLeft','PageUp','PageDown','End','Home']
window.addEventListener('keyup',e=>scene.release(e.code||(e.key==='Shift'?'ShiftLeft':'')))
window.addEventListener('blur',()=>scene.unhold())
window.addEventListener('keydown',e=>{
  if(!e.isComposing)commitEcho=null
  if(e.key==='Tab'||e.key==='Escape')showControls()
  if(e.key==='Escape'){
    ed.overstrike=false
    if(panel.open){e.preventDefault();close()}
    else if(!$('finished').hidden)$('finished').hidden=true
    else if(s.zoom)action('zoom')
    else if(ed.pos!==ed.anchor){ed.move(ed.pos);scene.draw(ed)}
    return
  }
  if(panel.open||composing||e.isComposing||e.keyCode===229)return
  if(ejecting&&!['Shift','Control','Meta','Alt'].includes(e.key))finishRemoval()
  if(e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&(
    ['F2','F4','F7'].includes(e.key)||(!s.autoRepeat&&
    (['Enter','Backspace','Delete'].includes(e.key)||Array.from(e.key).length===1)))){
    e.preventDefault()
    scene.trace?.add("repeatFiltered")
    return
  }
  if(e.key==='F8'&&ed.guided&&!e.altKey){
    e.preventDefault()
    if(!e.repeat){s.referenceSlip=!s.referenceSlip;scene.draw(ed);savePrefs()}
    return
  }
  if(e.key==='F3'&&!e.altKey&&!e.ctrlKey&&!e.metaKey){
    e.preventDefault()
    if(!e.repeat){s.assistedBackspace=!s.assistedBackspace;ed.overstrike=false;savePrefs();toast(s.assistedBackspace?'Assisted Backspace':'Mechanical Backspace in free writing')}
    return
  }
  if(e.key==='F2'&&!ed.guided&&!e.altKey){
    e.preventDefault()
    const n=Math.min(4-ed.column%4,ed.width-ed.column)
    if(n>0){room.start();insert(' '.repeat(n),false);room.step(0,.55)}
    return
  }
  if(e.key==='Tab'&&!e.ctrlKey&&!e.metaKey){
    if(ed.guided&&ed.guide[ed.pos]==='\t'){e.preventDefault();insert('\t')}
    return
  }
  if(e.target.closest?.('button')&&['Enter',' '].includes(e.key))return
  room.start()
  const ctrl=e.metaKey||e.ctrlKey,key=e.key.toLowerCase()
  if(!ctrl&&!e.altKey&&(Array.from(e.key).length===1||e.key==='Enter'||e.key==='Backspace'))
    scene.hold(e.code,scene.keyFor(e.key))
  if(ctrl&&!e.getModifierState('AltGraph')){
    if(['v','c','x'].includes(key))return
    if(key==='z'||key==='y')history(key==='y'||e.shiftKey)
    else if(key==='a'){ed.move(0);ed.move(ed.cells.length,true);scene.draw(ed)}
    else if(key==='s'){flush();if(e.shiftKey)exportDocument();else toast(warned?'Use Export to keep a copy.':'Saved on this device.')}
    else if(key==='o')openLibrary()
    else if(key==='n')load(manuscript(titleFree))
    else if(key==='f')action('review')
    else if(key==='/'||key==='?')action('help')
    else if(arrows.includes(e.key))move(e.key,e.shiftKey,true)
    else if(['Backspace','Delete'].includes(e.key))erase(e.key==='Backspace',true)
    else return
  }else if(e.altKey&&['ArrowUp','ArrowDown'].includes(e.key))scene.jog(ed,e.key==='ArrowUp'?-.25:.25)
  else if(arrows.includes(e.key))move(e.key,e.shiftKey,e.altKey)
  else if(e.key==='Backspace'||e.key==='Delete')erase(e.key==='Backspace',e.altKey)
  else if(e.key==='Enter')insert('\n')
  else if(e.key==='Shift'){
    if(lock){lock=false;reflect()}
    if(!e.repeat)scene.shiftPress(e.code||'ShiftLeft',e.location===2||e.code==='ShiftRight')
    return
  }
  else if(e.key==='F4'&&!e.altKey){
    if(!e.repeat&&ed.armOverstrike())toast('Overstrike once. Escape to cancel.',1500)
  }
  else if(e.key==='F7'&&s.manualMargin&&!ed.guided){
    ed.released=ed.row.from
    scene.trace?.add('marginRelease',{line:ed.line});room.step(0,.4)
  }
  else if(e.key==='F1')action('help')
  else if(Array.from(e.key).length===1&&!e.altKey)insert(e.key)
  else return
  e.preventDefault()
})
// Some platforms finish a composition with a second input notification.
// Match only the same turn and same payload. A new physical key always wins.
function commit(data){
  input.value=''
  if(!data||panel.open)return
  if(commitEcho===data)return
  insert(data)
  commitEcho=data
  setTimeout(()=>{if(commitEcho===data)commitEcho=null},0)
}
input.addEventListener('compositionstart',()=>{composing=true;commitEcho=null})
input.addEventListener('beforeinput',e=>{
  if(e.cancelable===false)return
  if(composing||e.isComposing||e.inputType.includes('Composition'))return
  if(e.inputType==='insertText'){
    if(commitEcho!==e.data)insert(e.data)
  }else if(e.inputType==='insertLineBreak'||e.inputType==='insertParagraph')insert('\n')
  else if(e.inputType.startsWith('delete'))erase(!e.inputType.includes('Forward'))
  else if(e.inputType==='historyUndo'||e.inputType==='historyRedo')history(e.inputType==='historyRedo')
  else return
  e.preventDefault()
})
input.addEventListener('compositionend',e=>{composing=false;commit(e.data)})
input.addEventListener('input',e=>{
  if(composing||e.isComposing||panel.open)return
  if(e.cancelable===false&&e.inputType?.startsWith('delete')){
    input.value=''
    erase(!e.inputType.includes('Forward'));return
  }
  const value=input.value||((e.inputType==='insertLineBreak'||e.inputType==='insertParagraph')?'\n':'')
  if(!value)return
  input.value=''
  if(value!==commitEcho)insert(value)
  else scene.trace?.add("echoFiltered")
})
for(const type of ['copy','cut','paste'])document.addEventListener(type,e=>{
  if(panel.open||!e.clipboardData)return
  e.preventDefault()
  if(type==='paste'){
    if(ejecting)finishRemoval()
    const text=clean(e.clipboardData.getData('text/plain'))
    if(ed.guided)compose(text)
    else insert(text,false)
  }else{
    e.clipboardData.setData('text/plain',ed.selected||asText(doc))
    if(type==='cut'&&ed.pos!==ed.anchor)erase(true)
  }
})
let selecting=false,paperDrag=null,lastTap=null,selectionStart=null
$('ink').onpointerdown=e=>{
  if(e.button)return
  if(scene.transport.pending.length)scene.draw(ed)
  if(scene.raised){
    e.preventDefault()
    paperDrag={y:e.clientY,line:ed.line,pos:ed.pos,col:ed.column}
    $('ink').setPointerCapture?.(e.pointerId)
    return
  }
  const now=performance.now()
  const again=lastTap?.editor===ed&&now-lastTap.at<500&&
    Math.hypot(lastTap.x-e.clientX,lastTap.y-e.clientY)<5&&lastTap.pos===ed.pos&&ed.anchor===ed.pos
  const hit=again?{pos:lastTap.pos}:scene.point(e,ed)
  if(hit.title){review();return}
  e.preventDefault()
  focus(true)
  selectionStart={pos:ed.pos,anchor:ed.anchor}
  lastTap={editor:ed,x:e.clientX,y:e.clientY,pos:hit.pos,at:now}
  ed.move(hit.pos,e.shiftKey)
  selecting=true
  $('ink').setPointerCapture?.(e.pointerId)
  scene.renderPage(scene.capture(ed),scene.scroll);room.step(0,.4);queue()
}
$('ink').onpointermove=e=>{
  if(paperDrag){
    const line=paperDrag.line+Math.round((paperDrag.y-e.clientY)/scene.lh)
    ed.move(ed.index(line,paperDrag.col));scene.draw(ed);return
  }
  if(!selecting)return
  const hit=scene.point(e,ed)
  if(hit.pos!==ed.pos){ed.move(hit.pos,true);scene.renderPage(scene.capture(ed),scene.scroll);queue()}
}
$('ink').onpointercancel=$('ink').onpointerup=$('ink').onlostpointercapture=e=>{
  if(!selecting&&!paperDrag)return
  if(paperDrag){
    if(e.type==='pointercancel')ed.move(paperDrag.pos)
    scene.bail(false);paperDrag=null
  }
  if(selecting&&e.type==='pointercancel'){
    ed.move(selectionStart.pos);ed.anchor=selectionStart.anchor;lastTap=null
  }
  selectionStart=null;selecting=false;scene.draw(ed);queue()
}
$('ink').ondblclick=e=>{
  const p=lastTap?.editor===ed?lastTap.pos:scene.point(e,ed).pos
  lastTap=null
  let a=p,b=p
  while(a>0&&/\S/.test(ed.cells[a-1]))a--
  while(b<ed.cells.length&&/\S/.test(ed.cells[b]))b++
  ed.move(a);ed.move(b,true);scene.draw(ed);queue()
}
function dragAxis(id,start,change,stop){
  const el=$(id)
  let drag
  el.onpointerdown=e=>{
    if(e.button||panel.open||ejecting)return
    e.preventDefault();el.setPointerCapture?.(e.pointerId)
    drag={start:e.clientX,initial:start(),doc}
  }
  el.onpointermove=e=>{
    if(!drag||drag.doc!==doc)return
    change(drag.initial,Math.round((e.clientX-drag.start)/scene.cell))
  }
  el.onpointerup=el.onpointercancel=e=>{
    if(!drag)return
    if(doc===drag.doc)stop(drag.initial,e.type==='pointercancel')
    drag=null;focus()
  }
}
for(const side of ['left','right']){
  dragAxis(side+'Stop',()=>({...scene.measure}),(base,steps)=>{
    s.stops={left:base.left,right:base.right}
    s.stops[side]=clamp(base[side]+(side==='left'?steps:-steps),0,base.cols+base[side]-16)
    scene.size(ed)
  },(base,cancel)=>{
    if(cancel)s.stops={left:base.left,right:base.right}
    scene.size(ed);savePrefs()
  })
}
dragAxis('slideTrack',()=>({pos:ed.pos,line:ed.line,col:ed.column}),(base,steps)=>{
  ed.move(ed.index(base.line,base.col-steps));scene.draw(ed)
},(base,cancel)=>{
  if(cancel)ed.move(base.pos)
  scene.draw(ed);room.step(0,.45);queue()
})
let pull=null
const handle=$('lever')
handle.onpointerdown=e=>{
  if(e.button||panel.open||ejecting||e.shiftKey)return
  scene.draw(ed)
  handle.setPointerCapture?.(e.pointerId)
  handle.dataset.turned=''
  pull={x:e.clientX,progress:0,doc}
}
handle.onpointermove=e=>{
  if(!pull||pull.doc!==doc)return
  const travel=Math.max(50,Math.abs(scene.stop(0)-scene.stop(scene.state.column))*scene.geometry.sx)
  pull.progress=pullRatio((e.clientX-pull.x)/travel)
  if(Math.abs(e.clientX-pull.x)<4&&!handle.dataset.turned)return
  handle.dataset.turned='yes'
  scene.pull(pull.progress)
}
handle.onpointerup=handle.onpointercancel=e=>{
  if(!pull)return
  const drag=pull
  pull=null
  if(!handle.dataset.turned)return
  if(e.type==='pointercancel'||drag.progress<.12||doc!==drag.doc){scene.draw(ed);return}
  scene.pulled=drag.progress
  const before=ed.pos
  insert('\n')
  if(before===ed.pos)scene.draw(ed)
  scene.pulled=0
  focus()
}
let stamp=0
$('desk').addEventListener('wheel',e=>{
  if(panel.open||e.ctrlKey||!e.deltaY)return
  e.preventDefault()
  if(performance.now()-stamp<104)return
  stamp=performance.now()
  if(e.altKey){scene.jog(ed,e.deltaY>0?.25:-.25);return}
  turnPaper(e.deltaY>0?1:-1)
},{passive:false})
for(const knob of document.querySelectorAll('.roller')){
  let y
  knob.onpointerdown=e=>{y=e.clientY;knob.dataset.turned='';knob.setPointerCapture(e.pointerId)}
  knob.onpointermove=e=>{
    if(y===undefined||Math.abs(e.clientY-y)<11)return
    knob.dataset.turned='yes';turnPaper(e.clientY<y?1:-1);y=e.clientY
  }
  knob.onlostpointercapture=()=>y=undefined
}
document.addEventListener('click',e=>{
  const button=e.target.closest('button')
  if(button?.dataset.action&&!button.disabled){
    if(button.dataset.action==='return'&&e.shiftKey)move('Home')
    else if(!button.dataset.turned)action(button.dataset.action,button.dataset.id,button)
    button.dataset.turned=''
    if(!panel.open)focus()
  }
})
panel.addEventListener('click',e=>{
  if(e.target!==panel)return
  const rect=panel.getBoundingClientRect()
  if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)close()
})
function close(){
  clearTimeout(hideTimer)
  if(showing==='review')saveReview()
  panel.close()
  showing=''
  showControls()
  focus()
}
function escapeHTML(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
const esc=escapeHTML
const btn=(a,label,ico='',cls='',id='')=>'<button type="button" class="'+cls+'" data-action="'+a+'" data-id="'+esc(id)+'">'+(ico?icon(ico):'')+esc(label)+'</button>'
function show(view,heading,html){
  showing=view
  panel.className=view
  panel.innerHTML='<div class="sheet"><div class="sheetHead"><h1 id="heading">'+esc(heading)+'</h1><button class="dismiss" data-action="close" aria-label="Close">'+icon('close')+'</button></div>'+html+'</div>'
  if(!panel.open)panel.showModal()
  panel.scrollTop=0
}
function openLibrary(){
  search='';archive=false
  show('library','Manuscripts',
    '<div class="actions equal">'+btn('new','Blank sheet','plus','primary')+btn('compose','New transcription','book')+'</div>'+
    '<div class="find"><input id="search" placeholder="Find a manuscript" aria-label="Find a manuscript" type="search">'+btn('archiveList','Archive','folder','plain')+'</div>'+
    '<div id="entries"></div><p class="caption">Saved in this browser on this device.</p>')
  $('search').oninput=e=>{search=e.target.value;list()}
  list()
}
function list(){
  let filtered=newest().filter(d=>!!d.archived===archive&&d.title.toLowerCase().includes(search.toLowerCase()))
  $('entries').innerHTML=filtered.map(d=>{
    const data=[d.source?'Transcription':'Free writing',d.source?(complete(d)?'Complete':percent(d)+'% complete'):wordCount(asText(d)),d===doc?'In use':''].filter(Boolean).join(' · ')
    return '<div class="entry"><button data-action="open" data-id="'+d.id+'">'+icon(d.source?'book':'pen')+'<span><strong>'+esc(d.title)+'</strong><small>'+data+'</small></span></button>'+
      btn(archive?'restore':'archive',archive?'Restore':'Archive','','quiet',d.id)+'</div>'
  }).join('')||'<p class="empty">'+(search?'No title matches your search.':archive?'No archived manuscripts.':'Your tray is empty.')+'</p>'
}
function compose(value='',name=''){
  show('compose','New transcription',
    '<label>Title<input id="name" maxlength="180" placeholder="Untitled passage" value="'+esc(name)+'"></label>'+
    '<label>Passage<textarea id="passage" spellcheck="false" placeholder="Paste or type the text you want to transcribe.">'+esc(value)+'</textarea></label>'+
    '<div class="row">'+btn('upload','Import text','upload','plain')+'<small>TXT, Markdown, DOCX</small></div>'+
    '<p class="message" id="error"></p><div class="actions end">'+btn('library','Cancel')+btn('create','Begin transcription','','primary')+'</div>')
  const validate=()=>{panel.querySelector('[data-action=create]').disabled=!$('passage').value.trim()}
  $('passage').oninput=validate;validate()
  if(!onTouch)$('passage').focus()
}
$('fileInput').onchange=async e=>{
  const f=e.target.files[0];if(!f)return
  e.target.value=''
  try{
    const text=await importText(f)
    if(showing!=='compose')return
    if(!text.trim())throw Error('The file has no text.')
    $('passage').value=text;$('passage').oninput()
    $('name').value=f.name.replace(/\.[^.]+$/,'')
    $('error').textContent=''
  }catch(err){if($('error'))$('error').textContent=err.message}
}
function wordCount(text){const n=words(text);return n.toLocaleString()+(n===1?' word':' words')}
function saveReview(){
  clearTimeout(reviewTimer)
  if(showing!=='review')return
  doc.title=$('name').value.trim()||doc.title
  if(!ed.guided&&$('reviewText').value!==doc.text){
    const value=split(clean($('reviewText').value))
    ed.revise(value,split($('reviewText').value.slice(0,$('reviewText').selectionStart)).length)
  }
  persist(doc);check();reflect();scene.draw(ed)
}
function review(){
  const guide=ed.guided
  show('review','Current manuscript',
    '<label>Title<input id="name" maxlength="180" value="'+esc(doc.title)+'"></label>'+
    (guide?'<div class="row"><span>'+percent(doc)+'% complete</span>'+btn('source','Show original','','plain')+'</div>':'')+
    '<label><span id="reviewLabel">'+(guide?'Your transcription':'Manuscript')+'</span><textarea id="reviewText" '+(guide?'readonly':'')+' spellcheck="false"></textarea></label>'+
    '<div class="row"><small id="count"></small><div class="actions">'+btn('copy','Copy','copy','plain')+btn('export','Export .txt','save','plain')+'</div></div>'+
    '<div class="rule"></div><div class="actions">'+(guide?btn('convert','Edit a free writing copy','pen')+(complete(doc)?'':btn('missed','First unfinished character')):btn('proof','Writing suggestions','pen'))+
      btn('pages','Pages','pages')+btn('eject','Remove sheet','eject')+'</div>'+
    '<div class="row"><small class="message" id="feedback"></small>'+btn('apply','Return to desk','','primary')+'</div>')
  $('reviewText').value=asText(doc)
  if(!guide)$('reviewText').setSelectionRange(ed.value.slice(0,ed.pos).join('').length,ed.value.slice(0,ed.pos).join('').length)
  const changed=()=>{clearTimeout(reviewTimer);reviewTimer=setTimeout(saveReview,470)}
  $('name').oninput=changed
  $('reviewText').oninput=()=>{
    $('count').textContent=wordCount($('reviewText').value)
    if(!guide)changed()
  }
  $('count').textContent=wordCount($('reviewText').value)
}
function exportDocument(){
  download(doc,showing==='review'?$('reviewText').value:asText(doc))
}
function journal(){
  const record=currentJournal?doc:deskSession
  const seconds=record.seconds
  const duration=seconds>=3600?Math.floor(seconds/3600)+' hr '+Math.floor(seconds%3600/60)+' min':seconds>59?Math.floor(seconds/60)+' min '+seconds%60+' sec':seconds+' sec'
  const measures=[
    [s.showSpeed,'Writing pace',Math.round(record.keystrokes*12/Math.max(1,seconds))+' wpm'],
    [s.showAccuracy&&ed.guided,'Accuracy',record.tries?(100*record.hits/record.tries).toFixed(1)+'%':'No strokes yet'],
    [s.showWords,'Words written',(currentJournal?words(asText(doc)):record.written).toLocaleString()],
    [s.showTime,'Time at the desk',duration],
    [s.showProgress&&ed.guided,'Transcription',complete(doc)?'Complete':percent(doc)+'%'],
  ].filter(d=>d[0])
  show('journal','From the writer’s desk',
    '<h2>'+esc(currentJournal?doc.title:'A '+(s.time==='Morning'?'Morning':s.time==='Dusk'?'Twilight':'Night')+' of Writing')+'</h2><div class="journalNav">'+btn('sessionStats','This session','',currentJournal?'plain':'selected')+btn('documentStats','This manuscript','',currentJournal?'selected':'plain')+'</div><dl>'+measures.map(([,title,value])=>'<div><dt>'+title+'</dt><dd>'+value+'</dd></div>').join('')+'</dl>'+
    '<p class="motto">'+(ed.guided&&complete(doc)?'Another manuscript finished.':'Every sentence deserves its moment.')+'</p>'+
    '<div class="row"><small>Page '+(ed.page+1)+' of '+ed.pages+'</small>'+btn('journalSettings','Journal settings','settings','plain')+'</div>')
}
function pages(){
  show('pages','Manuscript pages','<p>'+esc(doc.title)+'</p><div id="entries">'+Array.from({length:ed.pages},(_,i)=>{
    const preview=ed.cells.slice(ed.pageStart(i),ed.pageStart(i)+63).join('')
    return '<div class="entry"><button data-action="goto" data-id="'+i+'">'+icon(ed.page===i?'check':'pages')+'<span>Page '+(i+1)+'<small>'+esc(preview)+'</small></span></button></div>'
  }).join('')+'</div>')
}
async function suggestions(){
  if(!s.grammar&&!s.spelling){tab='Writing';settings();return}
  let current=ed
  const marks=await proof(doc,s,dict)
  if(current!==ed)return
  ed.marks=marks
  show('proof','Writing suggestions','<div id="entries">'+(marks.slice(0,60).map((m,i)=>{
    const options=m.fix===undefined?suggest(m.raw):[m.fix]
    return '<div class="suggestion"><small>'+m.note+'</small><p>'+esc(m.raw)+'</p><div class="actions">'+options.map(fix=>btn('fix',fix||'Remove','','',i+'|'+fix)).join('')+btn('findMark','Find on page','','plain',i)+(m.fix===undefined?btn('ignore','Ignore','','plain',i):'')+'</div></div>'
  }).join('')||'<p class="empty">No suggestions for this draft.</p>')+'</div><div class="row">'+btn('writingSettings','Writing settings','settings','plain')+btn('close','Done','','primary')+'</div>')
}


const options={
  Study:[['time','Time of day',['Morning','Dusk','Night']],['weather','Weather',['Snow','Rain','Still']],['daylight','Daylight'],['lamp','Desk lamp'],['surroundings','Show study'],['hideControls','Hide controls when idle'],['motion','Mechanical and ambient motion'],['bird','Bird at the window'],['steam','Coffee steam'],['zoom','Focus on paper']],
  Sound:[['muted','Mute all sound'],['keys','Keystrokes'],['carriage','Carriage and roller'],['paper','Paper'],['bell','Margin bell'],['acoustics','Room resonance'],['wind','Winter air and birds'],['fire','Fireplace'],['clock','Clock']],
  Writing:[['textSize','Type size',[80,140,5]],['margin','Margins',['Narrow','Standard','Wide']],['manualMargin','Manual right margin'],['assistedBackspace','Backspace erases in free writing'],['autoRepeat','Repeat held keys'],['guidance','Show transcription guide'],['referenceSlip','Show original passage slip'],['strictPunctuation','Require exact punctuation'],['errors','Mark errors in bronze'],['ack','Acknowledge completion'],['spelling','English spelling'],['grammar','Basic English grammar']],
  Journal:[['stats','Show journal'],['showWords','Words written'],['showTime','Time at the desk'],['showSpeed','Writing pace'],['showAccuracy','Transcription accuracy'],['showProgress','Transcription progress']]
}
function settings(){
  const fields=options[tab].map(([key,label,range])=>{
    const value=s[key]
    let field
    if(typeof value==='boolean')field='<input type="checkbox" role="switch" '+(value?'checked':'')
    else if(!range||typeof range[0]==='number'){
      const [min,max,step]=range||[0,100,1]
      field='<input type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"'
    }else field='<select'
    field+=' data-setting="'+key+'" aria-label="'+label+'">'
    if(field.startsWith('<select'))field+=range.map((v,i)=>'<option '+((key==='margin'?i===value:v===value)?'selected':'')+'>'+v+'</option>').join('')+'</select>'
    return '<label class="option"><span>'+label+'</span>'+field+'</label>'
  }).join('')
  show('settings','Settings','<div class="tabs">'+Object.keys(options).map(t=>btn('tab',t,'',tab===t?'active':'',t)).join('')+'</div><div id="options">'+fields+'</div>'+
    (tab==='Writing'?'<small>Spelling and grammar suggestions appear in free writing. Open the page menu to review them.</small>':'')+
    '<div class="row">'+btn('help','Desk guide','help','plain')+btn('reset','Reset '+tab.toLowerCase(),'','plain')+btn('close','Done','','primary')+'</div>')
  const margins=panel.querySelector('[data-setting=margin]')
  if(margins)margins.selectedIndex=s.margin
  panel.querySelectorAll('[data-setting]').forEach(field=>{
    const key=field.dataset.setting
    field.oninput=()=>{
      s[key]=field.type==='checkbox'?field.checked:field.type==='range'?Number(field.value):key==='margin'?field.selectedIndex:field.value
      if(key==='margin'||key==='textSize')s.stops={}
      if(key==='assistedBackspace')ed.overstrike=false
      if(key==='manualMargin')ed.released=null
      if(key==='muted'&&!s.muted)room.start()
      if(tab==='Sound'){room.update();reflect();savePrefs()}
      else refreshSettings()
    }
    if(tab==='Sound')field.onchange=()=>{
      if(key==='bell')room.ring()
      if(key==='carriage')room.roll()
      if(key==='paper')room.rustle()
      if(key==='keys'||key==='acoustics')room.strike('j')
    }
  })
}
function help(){
  show('help','At the typewriter',
    '<div class="guideText"><p><b>Free writing</b> opens your latest draft. Choose <b>Manuscripts</b> to start a blank sheet or import a passage for transcription.</p>'+
    '<p><b>Transcribe</b> the faint letters on the page. Spaces carry you across wrapped lines. Press Enter at a paragraph break (↵). Backspace corrects a bronze letter. At the end, type again to find the first unfinished character.</p>'+
    '<p><b>On the desk</b>, the lever returns the carriage. Turn the side knobs, use your mouse wheel, or press the arrow keys to move through the text. Tap the page to place the carriage or open the mobile keyboard. The 123 key switches to numbers. Shift adds symbols.</p>'+
    '<p><b>The three dots on the paper</b> open the entire manuscript. Rename it, edit it, check spelling, copy, export, or continue a transcription as a separate draft. The magnifier brings the sheet closer.</p>'+
    '<p><b>Shortcuts</b> include Ctrl or Cmd with A, C, X, V, Z, Shift+Z and S. Use F1 to open this guide. Click the lamp to switch it on or off.</p>'+
    '<p><b>Mechanical controls</b> include F2 for the next tab stop, F3 for Backspace mode, F4 for one overstrike and F7 for a margin release. Hold Alt and use Up or Down for a quarter line. F8 shows the original passage in transcription.</p>'+
    '<p>Your work saves automatically in this browser. Export text to keep a separate copy.</p>'+
    '<div class="fontCredit"><p><b>Font credit — Say Sans</b> by <b>Adam Miribyan</b> (<a href="https://adam.am/saysans/" target="_blank" rel="noopener noreferrer">adam.am/saysans</a>). Say Sans is a free, open-source pronunciation font licensed under the <a href="assets/SaySans/OFL.txt" target="_blank" rel="noopener noreferrer">SIL Open Font License 1.1</a>. Red annotations reveal sounds hidden by spelling, grey letters are silent, and bold carries stress.</p>'+
    '<p class="fontSample">Example: The knight thought about debt and the island.</p>'+
    '<p>Additional pronunciation data credits are preserved in <a href="assets/SaySans/credits.txt" target="_blank" rel="noopener noreferrer">credits.txt</a> (CMU Pronouncing Dictionary, Google Wikipedia Homograph Data, and wordfreq by Robyn Speer).</p></div></div>'+
    '<div class="row">'+btn('settings','Settings','settings','plain')+btn('close','Return to desk','','primary')+'</div>')
}
let removalId=0
function finishRemoval(id=removalId){
  if(!ejecting||id!==removalId)return
  ejecting=false
  load(manuscript(titleFree),false);scene.vacant(true)
  scene.trace?.add('removed',{id})
  toast('Sheet saved in Manuscripts.')
}
async function eject(){
  if(ejecting)return
  close();ejecting=true
  scene.removed=doc
  $('finished').hidden=true
  scene.draw(ed);scene.bail(true);scene.trace?.add("release")
  flush()
  const id=++removalId
  try{await scene.feed(true)}finally{finishRemoval(id)}
}
async function action(a,id,b){
  if(ejecting)return
  room.start()
  switch(a){
    case 'free':
      if(ed.guided)load(currentMode(false)||manuscript(titleFree))
      else focus(true)
      break
    case 'guided':
      if(ed.guided)openLibrary()
      else if(currentMode(true))load(currentMode(true))
      else compose()
      break
    case 'mute':
      s.muted=!s.muted;room.start();room.update();reflect();savePrefs();break
    case 'zoom':s.zoom=!s.zoom;refreshSettings();break
    case 'lamp':
      if(s.lamp){prevLamp=s.lamp;s.lamp=0}else s.lamp=prevLamp
      room.step();refreshSettings();break
    case 'fullscreen':
      try{
        if(document.fullscreenElement)await document.exitFullscreen()
        else if(document.webkitFullscreenElement)document.webkitExitFullscreen()
        else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen()
        else document.documentElement.webkitRequestFullscreen()
      }catch{toast('Full screen is unavailable in this view.')}
      break
    case 'inkSelector':s.burgundy=!s.burgundy;room.step(0,.4);reflect();savePrefs();break
    case 'stopMode':s.manualMargin=!s.manualMargin;reflect();savePrefs();room.step(0,.35);break
    case 'lineSpace':s.spacing=s.spacing%3+1;reflect();room.step(0,.5);savePrefs();break
    case 'bail':scene.bail(!scene.raised);room.step(0,.38);break
    case 'reverseRibbon':scene.ribbon.reverse();scene.trace?.add('manualReverse',{step:scene.ribbon.position});room.step(0,.4);break
    case 'return':insert('\n');break
    case 'up':turnPaper(-1);break
    case 'down':turnPaper(1);break
    case 'review':review();break
    case 'apply':saveReview();close();break
    case 'source':{
      const source=b.textContent==='Show original'
      b.textContent=source?'Show transcription':'Show original'
      $('reviewText').value=source?doc.source:asText(doc)
      $('reviewLabel').textContent=source?'Original passage':'Your transcription'
      $('reviewText').oninput();break
    }
    case 'copy':{
      saveReview()
      const ok=await copyText($('reviewText').value)
      if($('feedback'))$('feedback').textContent=ok?'Copied.':'Select the text to copy it manually.'
      break
    }
    case 'export':saveReview();exportDocument();break
    case 'convert':{
      saveReview()
      const draft=manuscript(doc.title+' (draft)','',asText(doc))
      draft.pos=split(draft.text).length;load(draft);break
    }
    case 'missed':saveReview();ed.move(ed.firstError());close();scene.draw(ed,true);queue();break
    case 'insertSheet':scene.vacant(false);scene.feed();focus(true);break
    case 'eject':saveReview();await eject();break
    case 'dismiss':$('finished').hidden=true;break
    case 'library':openLibrary();break
    case 'open':load(docs.find(d=>d.id===id));break
    case 'archiveList':
      archive=!archive;b.innerHTML=icon(archive?'tray':'folder')+(archive?'In tray':'Archive')
      $('search').value='';search='';list();break
    case 'restore':case 'archive':{
      const target=docs.find(d=>d.id===id);target.archived=a==='archive';persist(target)
      if(target===doc){load(available()[0]||manuscript(titleFree));openLibrary()}
      else list()
      break
    }
    case 'compose':compose();break
    case 'upload':$('fileInput').click();break
    case 'create':{
      const text=clean($('passage').value)
      if(text.trim())load(manuscript($('name').value.trim()||text.trim().split('\n')[0].slice(0,44),text))
      break
    }
    case 'new':load(manuscript(titleFree));break
    case 'retrieve':
      if(ed.page){
        ed.move(ed.pageStart(ed.page-1));scene.draw(ed);scene.feed();queue()
      }else if(scene.removed){
        const last=scene.removed
        scene.removed=null
        load(last)
      }
      break
    case 'pages':saveReview();pages();break
    case 'goto':ed.move(ed.pageStart(id));close();scene.draw(ed);queue();break
    case 'journal':journal();break
    case 'sessionStats':case 'documentStats':currentJournal=a==='documentStats';journal();break
    case 'journalSettings':tab='Journal';settings();break
    case 'writingSettings':case 'margins':tab='Writing';settings();break
    case 'settings':tab='Study';settings();break
    case 'tab':tab=id;settings();break
    case 'reset':for(const [key] of options[tab])s[key]=defaults[key]
      if(tab==='Writing'){s.stops={};ed.overstrike=false;ed.released=null}
      refreshSettings();settings();break
    case 'help':help();break
    case 'proof':saveReview();await suggestions();break
    case 'fix':case 'ignore':case 'findMark':{
      const [i,fix]=id.split('|'),m=ed.marks[i]
      if(!m)break
      if(a==='fix'){
        const to=fix===''&&ed.value[m.to]===' '?m.to+1:m.to
        ed.replace(m.from,to-m.from,split(fix),m.from+split(fix).length);flush()
      }else if(a==='ignore')dict.push(m.raw.toLowerCase())
      else{ed.move(m.from);ed.move(m.to,true);scene.draw(ed);close();break}
      await suggestions();scene.draw(ed);break
    }
    case 'close':close();break
  }
}

