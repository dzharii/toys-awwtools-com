import {lever,earlyFeed,transit,coast,loadAt,landing,handlePose} from './carriage.js'
import {printSize,face,swatch,edge,density,contactWeight,relief,deposited,grain} from './impressions.js'
import {Sheet,platen,curlLight,rollers,flex,fiberPhase,tangent,ratchet,loadRoll} from './paper.js'
import {dress,tapeHeight,pressure,Ribbon,spindle} from './ribbon.js'
import {Geometry,reference,Mechanism,Clock,Transport,playbackSkew,measure,stopAt,unit,smooth,cycle,rod,barMatrix,keyUp,headAt,linkage,restBlend} from './mechanics.js'
import {inspect} from './inspect.js'
import {clamp,linesPerPage} from './editor.js'
const $=id=>document.getElementById(id), tau=2*Math.PI
const autoFeedMs=2200, returnSettleMs=38
import {caps,letters,numerals,symbols,shank,keyPose,seat} from './keys.js'
export class Scene {
  constructor(settings,room,press,redraw){
    this.s=settings
    this.room=room
    this.keys={}
    this.held=new Map()
    this.ribbon=new Ribbon()
    this.tape=[$('tapeL'),$('tape'),$('tapeR')]
    dress(this.tape)
    this.returns=new Map()
    this.arms=new Map()
    for(const id of letters+'*'){
      const element=document.createElement('div')
      element.className='typebar'
      $('links').append(element)
      const head=document.createElement('div')
      head.className='slug'
      const face=document.createElement('span')
      head.append(face)
      $('links').append(head)
      this.arms.set(id,{id,element,head,face})
    }
    this.figures=false
    this.clock=new Clock()
    this.state=new Mechanism()
    this.transport=new Transport((a,p)=>this.perform(a,p))
    this.trace=inspect(window,this.clock,t=>this.tick(t),on=>$('machine').classList.toggle('inspect',on))
    this.room.trace=this.trace
    this.ink=$('ink')
    this.ctx=this.ink.getContext('2d')
    this.scroll=0
    this.buildKey=(key,x,y,w,h,special='')=>{
      const k=document.createElement('button')
      k.dataset.key=key
      k.ariaLabel=key===' '?'Space':key.toUpperCase()
      k.className=special?'special':key===' '?'space':''
      Object.assign(k.style,{left:x-w/2+'px',top:y-16+'px',width:w+'px',height:h+'px'})
      k.innerHTML='<span class="well"></span><span class="face">'+special+'</span>'
      const face=k.lastChild
      if(!special)face.style.backgroundPosition=(-(x-w/2))+'px '+(-(y-16))+'px'
      k.onpointerdown=e=>{
        if(e.button)return
        e.preventDefault()
        k.setPointerCapture?.(e.pointerId)
        if(!['Figures','Shift','ShiftRight','ShiftLock'].includes(key))this.hold('pointer'+e.pointerId,this.keys[key])
        press(key)
      }
      k.onlostpointercapture=k.onpointerup=k.onpointercancel=e=>this.release('pointer'+e.pointerId)
      k.onclick=e=>{if(!e.detail)press(key)}
      $('keyboard').append(k)
      this.keys[key]={k,x,y,face,id:key}
      if(letters.includes(key)){
        const legend=document.createElement('span')
        legend.className='legend'
        face.append(legend)
        this.keys[key].legend=legend
      }
    }
    for(const c of caps)this.buildKey(c.id,c.x,c.y,c.w,c.h)
    this.buildKey(' ',759,864,651,56)
    this.buildKey('ShiftLock',413,743,53,41,'⇪')
    this.keys.ShiftLock.k.ariaLabel='Shift lock'
    this.buildKey('Shift',442,804,57,44,'⇧')
    this.buildKey('ShiftRight',1117,804,57,44,'⇧')
    this.keys.ShiftRight.k.ariaLabel='Right shift'
    this.keys.Shift.k.ariaLabel='Left shift'
    this.buildKey('Backspace',1050,804,57,44,'⌫')
    this.buildKey('Figures',399,855,53,41,'123')
    this.buildKey('Enter',1116,855,53,41,'↵')
    this.keys.Figures.k.title='Numbers and symbols'
    this.keys.Figures.k.ariaLabel='Numbers and symbols'
    this.weather=new Weather(settings,room)
    this.redraw=redraw
    this.light()
    Promise.all([document.fonts.load('700 34px Garamond'),document.fonts.load('18px "Say Sans"'),document.fonts.ready]).then(()=>this.redraw())
  }
  changeKeys(shift){
    this.shifted=shift
    this.basket()
    const layer=shift?symbols:numerals
    this.keys.Figures.face.textContent=this.figures?'ABC':'123'
    for(let i=0;i<letters.length;i++){
      const item=this.keys[letters[i]]
      item.legend.textContent=this.figures?layer[i]:''
      item.k.ariaLabel=this.figures?layer[i]:letters[i].toUpperCase()
    }
  }
  character(key,shift){
    const i=letters.indexOf(key)
    if(key==='Enter')return '\n'
    return this.figures&&i>=0?(shift?symbols:numerals)[i]:shift?key.toUpperCase():key
  }
  light(){
    let s=this.s, l=s.lamp/70, d=s.daylight/70
    const dusk=s.time==='Dusk',night=s.time==='Night'
    $('study').style.filter='brightness('+(.24+d*(night?.11:dusk?.23:.54)+l*.22)+') saturate('+(dusk?1.38:1)+') sepia('+(dusk?.22:night?.08:0)+')'
    $('lamplight').style.opacity=l*.51
    $('machine').style.filter='brightness('+(.63+d*(night?.03:dusk?.077:.14)+l*.23)+')'
    $('scenery').style.opacity=s.surroundings?1:0
    $('scenery').inert=!s.surroundings
    this.weather.draw(performance.now())
  }
  size(ed){
    this.lastPaint=null
    this.bail()
    const r=$('desk').getBoundingClientRect(),w=r.width,h=r.height
    const portrait=w<=h, zoom=this.s.zoom
    const skyW=Math.max(w,Math.min(h*1.37,w*2.05)), skyH=Math.max(h,skyW*.525)
    let sx=clamp(w/1536,h/1310,h/830), sy=h/1024, top=0
    let px=1,py=1
    if(portrait){
      sx=w/1060; sy=Math.min(h/1130,sx*1.18)
      top=h*.923-sy*1000
      px=Math.min(1.52,Math.max(1.22,570/w))
      py=Math.max(1.1,(top+sy*432-Math.max(141,h*.175))/(336*sy))
    }
    if(zoom){
      sx=Math.min(w/759,h/494)
      sy=sx
      top=(h-sy*336)*.5-sy*96
      if(portrait){
        sx=Math.min(Math.max(w/702,.855),h/506);sy=sx;top=h*.75-sy*432
        py=(top+sy*432-137)/(336*sy);px=1
      }else if(top+sy*96<70){top=70-sy*96}
    }
    // Keep the print line readable after the on-screen keyboard contracts
    // a window. Only the sheet scales, so the keys stay within the desk.
    if(w>0&&h>0){
      const minimum=zoom?14:11.2
      px=Math.max(px,minimum*.6/(reference.pitch*sx*this.s.textSize/100))
      if(h<490){
        top=Math.min(top,h-58-sy*402)
        if(zoom)py=Math.max(.45,Math.min(py,(top+432*sy-58)/(336*sy)))
      }
    }
    const mat=(x,y,tx,ty)=>'matrix('+[x,0,0,y,tx,ty].join(',')+')'
    $('scenery').style.transform=mat(skyW/1536,skyH/1024,(w-skyW)/2,(h-skyH)*.36)
    // Only layout moves the case. The paper and carriage travel in its local space.
    const dx=w*.5-757*sx
    $('machine').style.transform=mat(sx,sy,dx,top)
    $('paperPlane').style.transform='scale('+px+','+py+')'
    this.width=662*sx*px;this.height=336*sy*py
    this.dimensions={sx,sy,px,py}
    this.viewport={w,h,top,portrait,zoom}
    this.trace?.add("resize",{x:w,y:h,line:ed.line,column:ed.column})
    this.geometry=new Geometry({sx,sy,px,py,dx,dy:top})
    this.measure=measure(this.s.textSize,this.s.margin,this.s.stops)
    const dpr=clamp(window.devicePixelRatio||1,1.6,2.5)
    this.ink.width=Math.round(this.width*dpr);this.ink.height=Math.round(this.height*dpr)
    this.ctx.setTransform(this.ink.width/this.width,0,0,this.ink.height/this.height,0,0)
    this.cols=this.measure.cols
    this.cell=this.measure.pitch*sx*px
    this.textW=this.cols*this.cell
    this.font=printSize(this.cell)*1.08
    this.lh=this.font*1.82
    this.sheet=new Sheet(this.measure.pitch*1.82/.6)
    this.paperScale=this.lh/(this.sheet.pitch*sy*py)
    $("curl").style.background=curlLight()
    $("curl").style.height=30/py+"px"
    this.left=this.measure.inset*sx*px
    const track=$('scale')
    track.style.transform='scaleX('+px+')'
    track.style.setProperty("--tick",this.measure.pitch+"px")
    track.style.backgroundPosition=(this.measure.inset+this.measure.pitch*.5)+"px 0"
    $('leftStop').style.left=this.measure.inset+'px'
    $('rightStop').style.left=(this.measure.inset+this.cols*this.measure.pitch)+'px'
    this.titleSize=Math.min(this.height*.112,this.width*.057,this.font*1.87)
    this.head=Math.min(this.height*.42,Math.max(this.lh*2.8,this.titleSize*2.7))
    const menu=$('paperMenu')
    const adjust=Math.max(1,34/(sx*px*43))
    menu.style.transformOrigin='center center'
    menu.style.transform='scale('+adjust+','+adjust*sx*px/(sy*py)+')'
    $('pageNum').style.transform=menu.style.transform
    const at=ed.pos, anchor=ed.anchor
    if(ed.width!==this.cols){
      ed.width=this.cols;ed.layout();ed.move(at);ed.anchor=anchor
    }
    this.draw(ed)
  }
  // Freeze only the ink on this page. Later edits may arrive before a queued
  // strike reaches the ribbon. Never retain a copy of the whole draft per key.
  capture(ed,page=ed.page){
    const first=page*linesPerPage
    const start=ed.rows[first].from
    const end=ed.rows[first+linesPerPage]?.from??ed.cells.length
    return {start,source:ed.sourceRows(),strikes:ed.doc.strikes?.slice(start,end),ink:ed.doc.ink?.slice(start,end),rows:ed.rows,guide:ed.guide,value:ed.value.slice(start,end),
      line:ed.station?.line??ed.line,page,pages:ed.pages,column:ed.station?.column??ed.column,pos:ed.pos,
      doc:ed.doc,range:ed.range,marks:ed.marks,guided:ed.guided}
  }
  stop(col){return stopAt(this.geometry,this.measure,col)}
  place(x){
    const {w}=this.viewport
    const g=this.geometry
    this.x=x
    const mark=g.screen(reference.sheetCenter+x,reference.bottom).x
    const margin=Math.max(26,43*g.sx*g.px)
    const left=Math.max(margin,this.width/2-mark+Math.max(31,28*g.sx*g.px))
    const right=Math.max(margin,mark+this.width/2-w+Math.max(31,28*g.sx*g.px))
    const unitX=g.sx*g.px
    $('paperMenu').style.right=(right/unitX-22)+'px'
    $('pageNum').style.left=(left/unitX-21)+'px'
    $('carriage').style.setProperty('--move',x+'px')
  }
  renderPage(view,scroll){
    const bottom=view.line%linesPerPage>=linesPerPage-3
    if(bottom&&!this.bottom)this.trace?.add("bottom",{line:view.line})
    this.bottom=bottom
    $("endMark").hidden=!bottom
    $("stack").hidden=!view.page&&!this.removed
    $("stack").textContent=view.page?"Page "+view.page:"Last sheet"
    const showSource=view.guided&&this.s.referenceSlip
    $('slip').hidden=!showSource
    const words=showSource?view.source.join('\n'):''
    if($('sourceRows').textContent!==words)$('sourceRows').textContent=words
    this.display=view
    this.page=view.page
    this.scroll=scroll
    this.sheet.feed=scroll
    if(this.trace&&this.lastTravel!==this.sheet.travel){
      this.trace.add("paper",{line:view.line,travel:this.sheet.travel})
      this.lastTravel=this.sheet.travel
    }
    this.rollerAt(view.page*linesPerPage+scroll)
    $('pageNum').hidden=view.pages<2
    $('pageNum').textContent=view.page+1+' / '+view.pages
    const base=tangent(this.height,this.geometry.sy)
    const scale=this.geometry.sy*this.geometry.py
    const exposed=Math.max(this.height*.65,Math.min(this.height*.9,this.head*1.55+36))
    // A negative rise hides the unloaded portion above the leading edge.
    const rise=Math.min(this.viewport.portrait?0:18,(exposed+this.sheet.travel*this.paperScale*scale-this.height)/scale)
    this.rise=rise
    $('machine').style.setProperty('--rise',rise+'px')
    $("fiber").style.transform="translateY("+(-60-fiberPhase(this.sheet.travel*this.paperScale))+"px) scaleX(1.055)"
    const start=this.trace?performance.now():0
    this.paint(view,base,scroll,view.guided&&view.page===0)
    this.trace?.add('paint',{delay:performance.now()-start})
  }
  jog(ed,delta){
    if(this.transport.pending.length)this.draw(ed)
    const row=(ed.station?.line??ed.line)%linesPerPage
    this.trim=clamp((this.trim||0)+delta,-.75,.75)
    this.renderPage(this.capture(ed),row+this.trim)
    this.trace?.add('variable',{step:this.trim})
  }
  draw(ed){
    this.trim=0
    this.unhold()
    this.cancel()
    if(this.bellDoc!==ed.doc||this.bellLine!==ed.line||ed.column<this.cols-reference.warning-1)this.warned=false
    this.bellDoc=ed.doc
    this.bellLine=ed.line
    this.state.seat(ed.station?.line??ed.line,ed.station?.column??ed.column)
    this.place(this.stop(this.state.column))
    this.renderPage(this.capture(ed),this.state.feed)
  }
  cancel(){
    $("machine").style.setProperty("--flex","0px")
    this.blot?.cancel?.()
    this.transport.reset()
    this.lastArm=null
    this.clearStroke()
    cancelAnimationFrame(this.raf)
    this.raf=null
    if(this.trace)this.trace.lastFrame=null
  }
  pull(fraction){
    this.place(this.stop(this.state.column*(1-fraction)))
    const l=unit(fraction*4)
    $('lever').style.transform='translate('+(36*l)+'px,'+(-26*l)+'px) rotate('+(12*l)+'deg)'
  }
  bail(up=false){
    this.raised=up
    $("bail").style.transform=up?"translateY(-8px)":"none"
    $("bailSwitch").setAttribute("aria-pressed",String(up))
    $("curl").style.opacity=up?.36:1
    $("curl").style.boxShadow=up?"inset 0 -2px 4px #331e091c":"inset 0 -7px 7px #331e094a"
  }
  action(ed,char='',name='print',physical,corrected=false){
    if(this.flight)this.finishSheet()
    if(this.trim){
      this.trim=0
      this.renderPage(this.display,this.state.feed)
    }
    if(this.raised)this.bail()
    const before={line:this.state.line,col:this.state.column,feed:this.state.feed}
    const view=this.capture(ed)
    let delta=this.state.position(view.line,view.column).delta
    let nextPage=this.state.feed-before.feed!==delta
    const target=view.column
    const plan=cycle(name)
    const printed=plan.ink||name==='space'
    const at=printed?Math.max(0,ed.pos-1):ed.pos
    const row=ed.rowAt(at),origin=printed?at-ed.rows[row].from:before.col*(1-(this.pulled||0))
    const wrap=printed&&row!==view.line
    // Reflow can move an entire word. Stage the destination row without
    // painting the new impression until the guide is actually struck.
    const reflow=!!delta&&plan.ink&&!wrap&&!view.guided
    if(this.s.motion&&delta>0&&!nextPage&&(wrap||reflow)){
      plan.feedDuration=autoFeedMs
      // Reflow moves the next row under the guide before the strike.
      if(reflow){
        plan.lead=plan.feedDuration
        plan.returnDuration=transit(origin-before.col)
      }
    }
    if(reflow){delta=0;nextPage=false}
    const feed=!!delta
    const motionReturn=feed&&(name==='return'||wrap)
    plan.finishOnInput=motionReturn||!!plan.feedDuration
    if(motionReturn&&origin===target)this.trace?.add("emptyReturn",{line:view.line})
    if(feed){
      plan.stop=plan.release+(motionReturn?transit(origin-target,delta):137)
      plan.end=Math.max(plan.stop+(motionReturn?returnSettleMs:18),plan.release+(plan.feedDuration||0))
    }
    const key=this.keyFor(char,physical)
    const side=clamp(((key?.x??758)-758)/331,-1,1)
    const shifted=this.shifted||this.hardwareShift()||char.toLowerCase()!==char
    const winding=printed?this.ribbon.advance(plan.ink,this.s.burgundy):null
    if(winding?.reversed)this.trace?.add('reverse',{step:winding.to})
    if(winding)this.trace?.add('feed',{step:winding.to})
    const warning=this.cols-reference.warning
    if(row!==this.bellLine||origin<warning-1)this.warned=false
    const bell=printed&&!this.warned&&origin===warning-1
    if(bell)this.warned=true
    if(target<warning-1||view.line!==row)this.warned=false
    this.bellLine=view.line
    const data={corrected,reflow,pull:this.pulled||0,red:this.s.burgundy,winding,shifted,before,view,origin,target,wrap,delta,nextPage,key,side,char,
      bell,motionReturn,
      feed:this.state.feed,row,previous:wrap&&nextPage?this.capture(ed,Math.floor(row/linesPerPage)):null}
    const now=this.clock.sample()
    this.trace?.add('request',{queue:this.transport.pending.length+1,column:before.col,line:before.line})
    if(this.transport.pending.some(a=>a.payload.motionReturn))this.trace?.add("duringReturn",{queue:this.transport.pending.length})
    this.transport.add(plan,data,now)
    if(!this.s.motion){
      while(this.transport.pending.length)this.transport.finish(now)
    }else this.schedule()
  }
  schedule(){
    if(this.raf!=null||!this.clock.rate||(!this.transport.pending.length&&!this.returns.size))return
    this.raf=requestAnimationFrame(t=>{
      this.raf=null
      this.trace?.frame(t)
      this.tick(this.clock.sample(t))
    })
  }
  tick(now){
    for(const [key,{from,since}] of this.returns){
      const t=(now-since)/56
      this.depress(key,t<1?from*keyUp(t):0)
      if(t>=1)this.returns.delete(key)
    }
    if(!this.transport.tick(now)&&!this.returns.size&&this.trace)this.trace.lastFrame=null
    this.schedule()
  }
  perform(action,p){
    const {id,plan,payload:d}=action
    const {char,key,view,origin,target,side,feed,delta,motionReturn,nextPage}=d
    const moving=this.s.motion
    if(p.lead===0||p.first&&!d.staged)this.trace?.add('start',{id,delay:p.now-action.received})
    if(d.reflow&&(p.first||p.lead!==undefined)){
      if(!d.staged){
        d.staged={...view,value:view.value.slice()}
        d.staged.value[view.pos-1-view.start]=''
      }
      const progress=p.lead===undefined?1:coast(p.lead*plan.lead/plan.returnDuration)
      this.place(this.stop(d.before.col+(origin-d.before.col)*progress))
      const turn=p.lead===undefined?1:ratchet(p.lead,feed-d.before.feed)
      this.renderPage(d.staged,d.before.feed+(feed-d.before.feed)*turn)
      if(plan.lead)this.turn(feed-d.before.feed,turn)
      if(p.lead!==undefined)return
      this.trace?.add('reflow',{id,column:origin,line:view.line})
    }
    if(p.first){
      this.blot?.cancel?.()
      this.blot=null
      if(moving&&d.corrected){
        const mark=$('blot')
        Object.assign(mark.style,{left:100*(this.left+target*this.cell)/this.width+'%',
          top:100*(this.baseline-.63*this.font)/this.height+'%',
          width:100*this.cell/this.width+'%',height:125*this.font/this.height+'%'})
        this.blot=mark.animate([{opacity:.65},{opacity:0}],{duration:170,easing:'ease-out'})
      }
      if(this.arm){
        this.trace?.add('guard',{id})
        this.clearStroke()
      }
      if(d.bell)this.trace?.add("bell",{id,column:origin+1,delay:plan.stop})
      if(this.clock.rate===1){
        if(plan.ink||plan.kind==='space'){
          const wall=performance.now()
          const held=!!key&&this.isHeld(key)
          if(held)key.soundHeld=true
          const anchor=this.room.strike(char,side,{...plan,held})
          if(Number.isFinite(anchor))d.epoch=anchor-plan.contact/1000
          if(this.trace&&Number.isFinite(anchor)&&this.s.keys){
            d.audio=playbackSkew(this.room.ctx,anchor,wall+plan.contact)
            this.trace.add('sound',{id,audio:d.audio})
          }
        }else if(plan.kind==='back'&&!delta)this.room.play('back')
        else if(!delta)this.room.step(0,.69)
        if(d.bell)this.room.ring(plan.stop/1000,d.epoch)
        if(delta)this.room.roll(motionReturn&&origin!==target,plan.release/1000,delta,plan.stop-plan.release,motionReturn?Math.abs(target-origin):0,d.epoch)
      }
      if(key)this.returns.delete(key)
      this.activeKey=key
      if(plan.ink){
        this.arm=this.arms.get(key?.id)||this.arms.get('*')
        if(this.lastArm===this.arm)this.trace?.add('repeat',{id})
        this.lastArm=this.arm
      }else this.lastArm=null
    }
    const strike=p.contact&&plan.ink&&!p.finished
    const delay=p.contact?p.now-action.start-(plan.lead||0)-plan.contact:0
    if(p.contact&&plan.ink&&!strike&&moving)this.trace?.add("missedPose",{id,delay})
    // Guarantee a visible impact frame when the monitor samples between poses.
    const lift=strike?1:p.bar
    if(plan.ink&&moving)dress(this.tape,tapeHeight(strike?plan.contact:p.age,plan.contact,d.red))
    if(plan.ink&&moving)$("tape").style.setProperty("--pinch",pressure(strike?plan.contact:p.age,plan.contact)+"px")
    if(plan.ink){
      const pickup=smooth((lift-.68)/ .24)
      if(!d.picked&&(pickup>0||p.contact)){
        d.picked=true
        this.trace?.add("pickup",{id,age:p.age})
      }
      $("universal").style.opacity=moving?.76*pickup:0
      $("universal").style.transform="translateY("+(-3*pickup)+"px)"
    }
    if(moving){
      if(key){
        if(!this.returns.has(key))this.depress(key,this.isHeld(key)&&p.age>=plan.contact?1:p.key)
      }
      if(plan.ink){
        const b=rod(seat(this.arm.id),lift,this.basket(d.shifted))
        this.arm.element.style.setProperty("--joint",String(105/(b.length*Math.cos(b.angle))))
        this.arm.element.style.transform='matrix('+barMatrix(b)+')'
        const h=headAt(b)
        const link=linkage(b,lift)
        $("connector").style.transform="translate("+link.x+"px,"+link.y+"px) rotate("+link.angle+"rad) scaleX("+link.length+")"
        $("connector").style.opacity=restBlend(lift)
        this.arm.face.textContent=char.length===1?char:''
        this.arm.face.style.opacity=unit((.92-lift)*4)
        this.arm.head.style.transform='translate('+h.x+'px,'+h.y+'px) rotate('+h.angle+'rad)'
        this.arm.head.style.opacity=this.arm.element.style.opacity=restBlend(lift)
      }
      if(motionReturn){
        const l=handlePose(p.age,plan.stop,plan.stop+returnSettleMs,d.pull)
        $('lever').style.transform='translate('+(36*l)+'px,'+(-26*l)+'px) rotate('+(12*l)+'deg)'
      }
    }
    const t=strike?0:p.finished?1:delta?(motionReturn?coast:smooth)((p.age-plan.release)/(plan.stop-plan.release)):plan.kind==='back'?smooth(p.age/plan.stop):p.step
    const feedProgress=plan.feedDuration?(p.age-plan.release)/plan.feedDuration:motionReturn?earlyFeed(t):t
    const turn=delta?ratchet(feedProgress,delta):t
    if(delta&&this.trace){
      const passed=Math.floor(turn*Math.abs(delta)+1e-8)
      const previous=d.passed||0
      if(passed-previous>30)this.trace.add('jump',{id,step:delta})
      else for(let n=previous;n<passed;n++)this.trace.add('detent',{id,step:Math.sign(delta)})
      d.passed=passed
    }
    const q=t+(delta||p.finished?0:p.settle)
    const rebound=motionReturn?landing(p.age-plan.stop,target-origin,plan.stop):0
    const col=origin+(target-origin)*q+rebound
    this.spring=loadAt(col,this.cols)
    this.place(this.stop(col))
    if(d.winding){
      const at=d.winding.from+(d.winding.to-d.winding.from)*t
      const angles=spindle(at,this.ribbon.capacity)
      $("reelL").style.transform="scaleY(.46) rotate("+angles[0]+"rad)"
      $("reelR").style.transform="scaleY(.46) rotate("+angles[1]+"rad)"
      for(const strip of this.tape)strip.style.backgroundPosition=at*2+'px 0'
    }
    if(delta&&moving)this.turn(delta,plan.feedDuration?turn:t)
    if(delta)$("machine").style.setProperty("--flex",(moving?flex(t,delta):0)+"px")
    const oldSheet=d.previous&&t<.5
    const sheet=oldSheet?d.previous:view
    const scroll=oldSheet?d.before.feed:nextPage?feed:
      plan.ink&&!d.wrap?feed:d.before.feed+delta*turn
    if(action.shown&&(p.contact||scroll!==this.scroll||this.display!==sheet)){
      if(sheet.page!==this.page){
        this.trace?.add('changeSheet',{line:sheet.line,step:sheet.page-this.page})
        if(moving&&this.clock.rate===1)this.feed()
      }
      this.renderPage(sheet,scroll)
    }
    if(delta)this.rollerAt(d.before.line+delta*turn)
    if(delta&&p.finished)this.trace?.add("roller",{id,step:delta,travel:this.angle})
    if(p.contact){
      if(view.guided&&plan.ink)this.trace?.add("guideInk",{id})
      if(this.trace){
        const cellX=(this.left+(origin+.5)*this.cell-this.width*.5)/this.geometry.sx
        const x=reference.sheetCenter+this.x+cellX
        const y=reference.bottom+(this.baseline+(d.row%linesPerPage)*this.lh-this.height)/this.geometry.sy
        const error=strike?Math.hypot((x-reference.guideX)*this.geometry.sx,(y-reference.guideY)*this.geometry.sy):null
        this.trace.add('contact',{id,x,y,error,rod:lift,delay,drift:Number.isFinite(d.audio)?delay-d.audio:null})
      }
    }
    if(this.trace&&action.dog!==p.dog){
      this.trace.add(p.dog,{id,age:p.age})
      action.dog=p.dog
    }
    if(p.fast)this.trace?.add(moving?'compressed':'instant',{id})
    if(p.finished){
      this.clearStroke()
      this.trace?.add('rest',{id,column:target,line:view.line,travel:this.x,load:this.spring})
    }
  }
  depress(key,amount){
    if(!key)return
    const pose=keyPose(key,amount)
    key.amount=amount
    key.k.firstChild.style.opacity=unit(amount)
    key.k.style.setProperty('--stem',shank(pose.depth)+'px')
    key.k.style.setProperty('--glint',String(.62*unit(amount)))
    key.k.style.setProperty('--shine',pose.shine+'%')
    key.face.style.transform=amount?pose.transform:''
    key.face.style.filter=amount?'brightness('+(1-.24*amount)+')':''
  }
  isHeld(key){
    for(const held of this.held.values())if(held===key)return true
    return false
  }
  hold(code,key){
    if(!code||!key||!this.s.motion)return
    this.held.set(code,key)
  }
  release(code){
    const key=this.held.get(code)
    this.held.delete(code)
    this.basket()
    if(!key||this.isHeld(key))return
    if((key.id==='Shift'||key.id==='ShiftRight')&&this.clock.rate===1)this.room.play('unshift',{side:key.id==='Shift'? -1:1})
    if(key.soundHeld){
      key.soundHeld=false
      if(this.clock.rate===1)this.room.play('keyUp',{side:(key.x-758)/400})
    }
    if(key.amount>=.99&&this.s.motion){
      this.returns.set(key,{from:key.amount,since:this.clock.sample()})
      this.schedule()
    }else if(key!==this.activeKey)this.depress(key,0)
  }
  unhold(){
    for(const key of this.held.values()){key.soundHeld=false;this.depress(key,0)}
    this.held.clear()
    this.basket()
    for(const key of this.returns.keys())this.depress(key,0)
    this.returns.clear()
  }
  clearStroke(){
    if(this.activeKey){
      if(!this.isHeld(this.activeKey)&&!this.returns.has(this.activeKey))this.depress(this.activeKey,0)
      this.activeKey=null
    }
    if(this.arm)this.arm.head.style.opacity=this.arm.element.style.opacity=0
    if(this.arm)this.arm.face.textContent=''
    $("connector").style.opacity=0
    $("universal").style.opacity=0
    this.arm=null
    $("tape").style.setProperty("--pinch","0px")
    dress(this.tape)
    this.basket()
    $('lever').style.transform=''
    for(const k of document.querySelectorAll('.knob'))k.style.opacity=0
  }

  // A stationary feed lets the active row change independently. Compare
  // frozen page data to avoid reusing old ink after undo, reflow or edits.
  stablePrefix(ed,scroll,tone){
    const last=this.lastPaint,old=last?.view
    if(!old||!old.rows[old.line]||!ed.rows[ed.line]||old.page!==ed.page||last.tone!==tone||last.scroll!==scroll||!Number.isInteger(scroll)||
      ed.line%linesPerPage!==scroll||ed.line!==old.line||ed.doc!==old.doc||
      ed.start!==old.start||ed.guide!==old.guide||ed.marks?.length||old.marks?.length||
      old.range[0]!==old.range[1]||ed.range[0]!==ed.range[1])return false
    for(let j=ed.page*linesPerPage;j<=ed.line;j++)if(ed.rows[j].from!==old.rows[j].from)return false
    const stop=ed.rows[ed.line].from-ed.start
    for(let i=0;i<stop;i++){
      if(ed.value[i]!==old.value[i]||ed.ink?.[i]!==old.ink?.[i]||ed.strikes?.[i]!==old.strikes?.[i])return false
    }
    return true
  }
  paint(ed,base,scroll,title){
    const ctx=this.ctx,s=this.s,w=this.width,h=this.height,lh=this.lh,cell=this.cell,font=this.font
    const offset=this.sheet.travel*this.paperScale*this.geometry.sy*this.geometry.py
    const tone=JSON.stringify([s.lamp,s.daylight,s.guidance,s.errors,ed.doc.title])
    const dpr=this.ink.height/h
    const cut=Math.floor((base-offset+scroll*lh-lh*.5)*dpr)/dpr
    const partial=cut>lh*1.32&&this.stablePrefix(ed,scroll,tone)
    this.lastPaint={view:ed,scroll,tone}
    if(partial)this.trace?.add('activeRow',{line:ed.line})
    ctx.clearRect(0,partial?cut:0,w,h)
    ctx.save()
    ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.translate(0,-offset)
    if(title&&!partial){
      const ty=base-this.head*.88
      ctx.fillStyle='#392c22'
      ctx.font='700 '+this.titleSize+'px Garamond,Georgia,serif'
      let t=ed.doc.title
      while(t.length>1&&ctx.measureText(t).width>w*.68)t=t.slice(0,-2)+'…'
      ctx.fillText(t,w*.5,ty)
      const y=base-this.head*.47
      ctx.strokeStyle='#94754cb8';ctx.lineWidth=.9
      ctx.beginPath()
      ctx.moveTo(w*.388,y);ctx.lineTo(w*.481,y)
      ctx.moveTo(w*.519,y);ctx.lineTo(w*.612,y);ctx.stroke()
      ctx.save()
      ctx.translate(w/2,y);ctx.rotate(Math.PI/4)
      let m=w*.0057;ctx.fillStyle='#8c6944';ctx.fillRect(-m,-m,2*m,2*m);ctx.restore()
    }
    const [a,b]=ed.range
    // Say Sans uses OpenType contextual shaping and COLRv0 color layers, so draw whole lines
    // rather than individual characters to preserve pronunciation hints (red/grey/bold).
    ctx.textAlign='left'
    ctx.font=font+'px "Say Sans", Types, sans-serif'
    const first=ed.page*linesPerPage
    const cellChar=ch=>!ch||ch==='\n'||ch==='\t'?' ':ch
    const xAt=(str,idx)=>this.left+(idx>0?ctx.measureText(str.slice(0,idx)).width:0)
    for(let j=partial?scroll:0;j<linesPerPage&&j+first<ed.rows.length;j++){
      const row=ed.rows[first+j],y=base+j*lh
      if(y-offset<-.5*lh||y-offset>h-.1*lh||j>Math.ceil(scroll))continue
      const end=row.to
      const len=Math.max(0,end-row.from)
      let typedStr='',guideStr=''
      for(let k=row.from;k<end;k++){
        const ch=ed.value[k-ed.start]
        const g=ed.guided?ed.guide[k]:''
        typedStr+=cellChar(ch)
        guideStr+=cellChar(g||ch)
      }
      const lineStr=ed.guided?guideStr:typedStr
      const selStart=Math.max(a,row.from),selEnd=Math.min(b,end)
      if(selEnd>selStart){
        const sx=xAt(lineStr,selStart-row.from)
        const ex=xAt(lineStr,selEnd-row.from)
        ctx.fillStyle='#92643238'
        ctx.fillRect(sx,y-.46*lh,Math.max(cell*.5,ex-sx),lh*.92)
      }
      // Subtle caret highlight at the active cursor position when no range is selected
      if(a===b&&ed.line===j+first&&ed.pos>=row.from&&(ed.pos<row.to||(row.hard&&ed.pos===row.to))){
        const ci=ed.pos-row.from
        const cx0=xAt(lineStr,ci)
        const cw=ci<len?Math.max(cell*.45,xAt(lineStr,ci+1)-cx0):cell*.55
        if(ed.guided){
          if(s.guidance&&!ed.value[ed.pos-ed.start]){
            ctx.fillStyle='#bb8a5038'
            ctx.fillRect(cx0,y-.66*font,cw,font*1.28)
          }
        }else{
          ctx.fillStyle='#bb8a5024'
          ctx.fillRect(cx0,y-.62*font,Math.max(1.5,cw*.18),font*1.24)
        }
      }
      if(ed.guided){
        // Find contiguous typed runs so we only show the ghost for untyped tail characters
        // (avoids proportional-width double-letter halos when a wrong letter is typed).
        const runs=[]
        let runStart=-1
        for(let i=0;i<len;i++){
          if(ed.value[row.from+i-ed.start]){
            if(runStart<0)runStart=i
          }else if(runStart>=0){
            runs.push([runStart,i]);runStart=-1
          }
        }
        if(runStart>=0)runs.push([runStart,len])
        if(s.guidance&&guideStr.trim()){
          // Clip the ghost layer to only the untyped portion after the last typed run
          const ghostFrom=runs.length?runs[runs.length-1][1]:0
          if(ghostFrom<len){
            const gx=xAt(guideStr,ghostFrom)
            ctx.save()
            ctx.beginPath()
            ctx.rect(gx-0.5,y-.9*lh,w-gx+2,1.6*lh)
            ctx.clip()
            ctx.fillStyle='#473d35'
            ctx.globalAlpha=.4
            ctx.fillText(guideStr,this.left,y)
            ctx.restore()
          }
        }
        // Draw each typed run using whole-line shaping so Say Sans keeps contextual hints
        for(const [rs,re] of runs){
          const x0=xAt(guideStr,rs),x1=xAt(guideStr,re)
          let runStr=''
          let hasRed=false
          for(let i=rs;i<re;i++){
            runStr+=cellChar(ed.value[row.from+i-ed.start])
            if(ed.ink?.[row.from+i-ed.start]<0)hasRed=true
          }
          const exact=runStr===guideStr.slice(rs,re)
          ctx.save()
          if(exact){
            ctx.beginPath()
            ctx.rect(x0-1,y-.9*lh,x1-x0+2,1.6*lh)
            ctx.clip()
            ctx.fillStyle=hasRed?'#762b27':'#221c18'
            ctx.globalAlpha=1
            ctx.fillText(guideStr,this.left,y)
          }else{
            const tx1=xAt(typedStr,re)
            ctx.beginPath()
            ctx.rect(x0-1,y-.9*lh,Math.max(x1,tx1)-x0+2,1.6*lh)
            ctx.clip()
            ctx.fillStyle=hasRed?'#762b27':'#221c18'
            ctx.globalAlpha=1
            ctx.fillText(typedStr,this.left,y)
          }
          ctx.restore()
        }
        // Mark wrong characters in guided mode
        if(s.errors){
          for(let i=0;i<len;i++){
            const k=row.from+i
            const ch=ed.value[k-ed.start]
            if(!ch||ch===ed.guide[k])continue
            const wx=xAt(guideStr,i)
            const ww=Math.max(cell*.4,xAt(guideStr,i+1)-wx)
            if(ch==='\n'||ch==='\t'||ch===' '){
              ctx.save()
              ctx.fillStyle='#a45712'
              ctx.textAlign='center'
              ctx.fillText(ch==='\n'?'↵':ch==='\t'?'⇥':'·',wx+ww*.5,y)
              ctx.restore()
            }else{
              ctx.fillStyle='#a45712'
              for(const u of [.22,.5,.78])ctx.fillRect(wx+u*ww-.9,y+.54*font,1.8,1.5)
            }
          }
        }
        // Special marker for end-of-line break or tab at cursor in guided mode
        if(s.guidance&&ed.pos>=row.from&&ed.pos<=row.to&&!ed.value[ed.pos-ed.start]){
          const gk=ed.guide[ed.pos]
          if(gk==='\n'||gk==='\t'){
            const cx0=xAt(guideStr,ed.pos-row.from)
            ctx.save()
            ctx.fillStyle='#473d35'
            ctx.textAlign='left'
            ctx.fillText(gk==='\n'?'↵':'⇥',cx0,y)
            ctx.restore()
          }
        }
      }else{
        // Free writing mode: draw the entire row in one call so Say Sans shapes every word
        if(typedStr.trim()){
          const hasBurgundy=ed.ink&&Array.from({length:len},(_,i)=>ed.ink[row.from+i-ed.start]<0).some(Boolean)
          if(!hasBurgundy){
            ctx.save()
            ctx.fillStyle='#221c18'
            ctx.globalAlpha=1
            ctx.fillText(typedStr,this.left,y)
            ctx.restore()
          }else{
            // Base pass in charcoal, then clip burgundy segments so word shaping stays intact
            ctx.save()
            ctx.fillStyle='#221c18'
            ctx.globalAlpha=1
            ctx.fillText(typedStr,this.left,y)
            ctx.restore()
            let rs=-1
            const paintRed=(s0,s1)=>{
              if(s0<0||s1<=s0)return
              const x0=xAt(typedStr,s0),x1=xAt(typedStr,s1)
              ctx.save()
              ctx.beginPath()
              ctx.rect(x0,y-.9*lh,x1-x0,1.6*lh)
              ctx.clip()
              ctx.fillStyle='#762b27'
              ctx.globalAlpha=1
              ctx.fillText(typedStr,this.left,y)
              ctx.restore()
            }
            for(let i=0;i<len;i++){
              if(ed.ink[row.from+i-ed.start]<0){
                if(rs<0)rs=i
              }else if(rs>=0){
                paintRed(rs,i);rs=-1
              }
            }
            paintRed(rs,len)
          }
        }
        if(ed.marks){
          ctx.fillStyle='#6e6257a6'
          for(const mark of ed.marks){
            if(mark.from>row.to)break
            if(mark.to<=row.from)continue
            const m0=Math.max(mark.from,row.from)-row.from
            const m1=Math.min(mark.to,end)-row.from
            const mx=xAt(typedStr,m0),mw=xAt(typedStr,m1)-mx
            const dots=Math.max(3,Math.floor(mw/4))
            for(let dot=0;dot<dots;dot++)ctx.fillRect(mx+dot*mw/dots,y+font*.56,1.3,1.3)
          }
        }
      }
    }
    ctx.restore()
    // Keep the upper corners clear of the sheet controls as the paper feeds.
    if(scroll>0&&!partial){
      ctx.save();ctx.globalCompositeOperation='destination-in'
      const fade=ctx.createLinearGradient(0,0,0,lh*1.32)
      fade.addColorStop(0,'#0000');fade.addColorStop(.31,'#0000');fade.addColorStop(1,'#000')
      ctx.fillStyle=fade;ctx.fillRect(0,0,w,h);ctx.restore()
    }
    this.baseline=base-offset
    this.titleBottom=title?base-this.head*.47-offset:0
  }
  point(ev,ed){
    const box=this.ink.getBoundingClientRect()
    const x=(ev.clientX-box.left)/box.width*this.width,y=(ev.clientY-box.top)/box.height*this.height
    let line=ed.page*linesPerPage+Math.round((y-this.baseline)/this.lh)
    const col=Math.floor((x-this.left)/this.cell+1e-6)
    return {pos:ed.index(line,col),title:y<this.titleBottom}
  }
  keyFor(char,physical){
    if(physical)return this.keys[physical]
    if(this.keys[char])return this.keys[char]
    if(!char)return undefined
    const first=this.figures&&this.shifted?symbols:numerals
    const other=first===numerals?symbols:numerals
    const index=first.includes(char)?first.indexOf(char):other.indexOf(char)
    return this.keys[index<0?char.toLowerCase():letters[index]]
  }
  hardwareShift(){
    return this.isHeld(this.keys.Shift)||this.isHeld(this.keys.ShiftRight)
  }
  basket(active=this.shifted||this.hardwareShift()){
    const y=active&&this.s.motion?4:0
    $('basket').style.transform='translateY('+y+'px)'
    return y
  }
  shiftPress(code,right){
    const key=this.keys[right?'ShiftRight':'Shift']
    this.hold(code,key)
    if(this.clock.rate===1)this.room.play('shift',{side:right?1:-1})
    this.basket()
    if(this.s.motion)this.depress(key,1)
  }
  strike(char){
    if(!this.s.motion)return
    const key=this.keys[char]
    key?.face.animate([{transform:'none'},{transform:'translateY(8px)'},{transform:'none'}],111)
  }
  rollerAt(line){
    const distance=line*this.sheet.pitch
    this.angle=platen(distance)
    $('rubber').style.setProperty('--phase',distance+'px')
    $('bail').style.setProperty('--roll',rollers(distance)*11+'px')
    $('carriage').style.setProperty('--knob',(-distance%30)+'px')
  }
  turn(delta,t){
    for(const k of document.querySelectorAll('.knob'))k.style.opacity=.82*Math.sin(Math.PI*t)
  }
  vacant(empty){
    this.empty=empty
    $('paperPlane').hidden=empty
    $('insertSheet').hidden=!empty
    this.trace?.add(empty?'empty':'seated')
  }
  finishSheet(){
    const flight=this.flight
    this.flight=null
    flight?.cancel?.()
  }
  feed(eject=false){
    this.finishSheet()
    if(this.clock.rate===1)this.room.play(eject?'eject':'load')
    if(!this.s.motion)return
    const paper=$('paper')
    for(const knob of document.querySelectorAll(".knob"))knob.animate(loadRoll(eject),{duration:eject?570:497,easing:"ease-in-out"})
    const inside={transform:'perspective(800px) rotateX(0deg) rotateZ(0deg) translateY(0%)',opacity:1}
    const frames=eject?[inside,{transform:'translateY(-12%) rotate(-2deg)'},{transform:'translateY(-176%) translateX(-70%) rotate(-19deg)',opacity:.1}]:[
      {transform:'perspective(800px) rotateX(76deg) rotateZ(-2deg) translateY(24%)',opacity:0,clipPath:'inset(99% 0 0 0)'},
      {transform:'perspective(800px) rotateX(16deg) rotateZ(.38deg) translateY(4%)',opacity:1,clipPath:'inset(35% 1% 0 1%)',offset:.46},
      {transform:'perspective(800px) rotateX(-3deg)',offset:.83},inside]
    const flight=this.flight=paper.animate(frames,{fill:eject?'forwards':'none',duration:eject?570:497,easing:'ease-in-out'})
    return flight.finished.then(()=>{
      if(this.flight===flight&&!eject)this.flight=null
    }).catch(error=>{if(error.name!=='AbortError')throw error})
  }
}

class Weather{
  constructor(s,room){
    this.s=s;this.room=room
    this.c=$('window').getContext('2d')
    this.snow=Array.from({length:141},()=>({x:Math.random()*1100,y:Math.random()*285,r:Math.random()**2*2.38+.42,t:Math.random()*tau}))
    this.land=performance.now()+18000
    const animate=t=>{
      if(t-this.last>40&&!document.hidden&&s.surroundings&&s.motion){this.draw(t);this.last=t}
      requestAnimationFrame(animate)
    }
    this.last=0;requestAnimationFrame(animate)
  }
  draw(now){
    const c=this.c,s=this.s,t=now/1000
    c.clearRect(0,0,1536,580)
    c.save()
    c.beginPath()
    c.moveTo(305,0);c.lineTo(1320,0);c.lineTo(1320,249);c.lineTo(301,249);c.lineTo(301,202);c.lineTo(402,181);c.lineTo(388,123);c.lineTo(303,61);c.closePath()
    c.clip()
    c.beginPath()
    for(const [x,end] of [[305,489],[515,751],[815,1062],[1087,1320]])c.rect(x,0,end-x,249)
    c.clip()
    c.fillStyle=s.time==='Night'?'#0c193eb5':s.time==='Dusk'?'#dc955850':'rgba(255,249,229,'+(.025+.022*Math.cos(t*.041))+')'
    c.fillRect(0,0,1536,250)
    if(s.weather!=='Still'&&s.motion){
      for(const flake of this.snow){
        const {r,x,y,t:p}=flake, rain=s.weather==='Rain'
        let a=x+276+Math.sin(t*.65+p)*13*r
        const b=(y+t*(rain?300:16+r*13))%285-15
        c.fillStyle='rgba(242,250,255,'+((s.time==='Night'?.39:.67)*(.8+Math.cos(p+t*2)*.17))+')'
        c.beginPath()
        c.ellipse(a,b,r*(rain?.31:1),rain?r*6:r*1.18,.18,0,tau);c.fill()
      }
      for(let i=0;i<9;i++){
        const life=(t*.14+i*.236)%1
        const x=348+i*119,y=38+Math.sin(i*8.105)*112+life**4*69+26
        c.beginPath();c.ellipse(x,y,2.5,3.6,.1,0,tau)
        c.strokeStyle='rgba(240,251,255,'+Math.sin(life*Math.PI)*.56+')';c.stroke()
      }
    }
    if(s.motion&&s.bird&&now>this.land){
      const age=(now-this.land)/1000
      if(!this.sang){this.room.chirp();this.sang=true}
      const flying=age<1.1||age>5
      const d=Math.max(0,1.1-age,age-5)
      c.save();c.translate(1201+Math.pow(d,1.5)*112,161-d*96+Math.sin(age*5)*1.5)
      if(age>3.35)c.scale(-1,1)
      c.filter='blur(1.3px)'
      c.fillStyle='#303134'
      c.beginPath();c.moveTo(8,-3);c.lineTo(26,-10);c.lineTo(19,-3);c.lineTo(8,3);c.fill()
      for(const [x,y,rx,ry,color] of [[0,0,13,8,'#424142'],[-5,3,8,6,'#b07946'],[-9,-7,6,6,'#242831'],[3,-2,10,5,'#363335'],[-10,-8,1,1,'white']]){
        c.beginPath();c.ellipse(x,y,rx,ry,.23,0,tau);c.fillStyle=color;c.fill()
      }
      c.fillStyle='#22252c';c.beginPath();c.moveTo(-13,-8);c.lineTo(-20,-6);c.lineTo(-12,-5);c.fill()
      if(flying){c.rotate(Math.sin(age*40));c.beginPath();c.ellipse(6,-9,5,15,.4,0,tau);c.fill()}
      c.restore()
      if(age>6.3){this.sang=false;this.land=now+55000+Math.random()*93000}
    }
    c.restore()
    if(s.steam&&s.motion) {
      for(let i=0;i<12;i++){
        c.beginPath()
        for(let k=0;k<123;k+=3){
          let dx=Math.sin(k*.054-t*1.59+i*.18)*(.8+k*.124)+Math.sin(k*.029-t*1.03+i*.116)*8
          c.lineTo(1340+i*3+dx,468-k)
        }
        const fade=c.createLinearGradient(0,464,0,346)
        fade.addColorStop(0,'#ffefdc02');fade.addColorStop(.28,'#fff4e70e');fade.addColorStop(1,'#fff4e700')
        c.strokeStyle=fade;c.lineWidth=5.5;c.stroke()
      }
    }
  }
}

