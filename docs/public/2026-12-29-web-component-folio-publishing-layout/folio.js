/* Folio / no dependencies. All publication text and media live in light DOM. */
(() => {
'use strict'
const icons = {
  sections:'M3 4h18v16H3z M9 4v16 M13 9h4 M13 13h4',
  back:'M15 6l-6 6 6 6', forward:'M9 6l6 6-6 6',
  less:'M5 12h14', more:'M5 12h14M12 5v14', down:'M6 9l6 6 6-6',
  page:'M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5 M8 9h8v6H8z',
  flow:'M3 5h18 M3 10h12 M3 15h18 M3 20h9',
  art:'M3 4h18v16H3z M3 16l6-6 5 5 3-3 4 4 M16 8h.2',
  kit:'M7 7l-5 5 5 5 M17 7l5 5-5 5 M14 4l-4 16',
  pdf:'M12 3v12 M7 10l5 5 5-5 M4 16v4h16v-4',
  print:'M6 9V3h12v6 M6 17H3V9h18v8h-3 M6 14h12v7H6z M17 11h1',
  copy:'M9 8h11v13H9z M15 8V3H4v13h5',
  close:'M6 6l12 12 M18 6L6 18'
}
const icon = k => '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[k]+'"/></svg>'
const node = (tag,cls='',s='') => {
 const el=document.createElement(tag)
 if(cls)el.className=cls
 if(s)el.textContent=s
 return el
}
function button(k,label,action,cls=''){
 const b=node('button',cls)
 b.type='button'; b.title=label; b.setAttribute('aria-label',label)
 b.innerHTML=icon(k); b.onclick=action
 return b
}
const fmt=n=>String(n).padStart(2,'0')
function sizeToFit(el,min,max,over){
 el.style.fontSize=max+'px'
 if(!over())return
 let low=min,high=max
 for(let i=0;i<7;i++){
  const v=(low+high)/2
  el.style.fontSize=v+'px'
  if(over())high=v
  else low=v
 }
 el.style.fontSize=(Math.floor(low*10)/10)+'px'
}
class Swatch extends HTMLElement {
 connectedCallback(){
  if(this.querySelector('button'))return
  const hex=this.getAttribute('color')
  if(!/^#[0-9a-f]{6}$/i.test(hex))return
  const btn=node('button'),chip=node('i'),label=node('span','',this.textContent.trim()),value=node('small','',hex)
  chip.style.background=hex
  btn.type='button'
  btn.title='Copy '+hex
  value.setAttribute('aria-live','polite')
  btn.append(chip,label,value)
  btn.onclick=async()=>{
   try{await navigator.clipboard.writeText(hex);value.textContent='Copied'}
   catch{const r=document.createRange();r.selectNodeContents(value);const sel=getSelection();sel.removeAllRanges();sel.addRange(r);if(document.execCommand('copy'))value.textContent='Copied'}
   setTimeout(()=>value.textContent=hex,1400)
  }
  this.replaceChildren(btn)
 }
}
class Proof extends HTMLElement {
 connectedCallback(){
  if(this.querySelector('fieldset'))return
  const image=this.querySelector('img')
  if(!image)return
  const preview=node('div','f-preview')
  preview.append(image)
  const options=node('fieldset'),legend=node('legend','','Frame')
  options.append(legend)
  const buttons=['Portrait','Square','Wide'].map((name,i)=>{
   const opt=node('button','',name)
   opt.type='button'
   opt.onclick=()=>{this.setAttribute('frame',name.toLowerCase());buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===opt)))}
   options.append(opt)
   return opt
  })
  this.prepend(preview,options)
  const first=buttons.find(b=>b.textContent.toLowerCase()===this.getAttribute('frame'))||buttons[0]
  first.click()
 }
}
class Code extends HTMLElement {
 connectedCallback(){
  if(this.head||!this.querySelector('pre'))return
  const pre=this.querySelector('pre'), code=pre.querySelector('code')||pre
  const plain=code.textContent.replace(/^\n/,'').trimEnd()
  const label=this.getAttribute('label')||this.getAttribute('language')||'Code'
  const head=this.head=node('div','f-code-head',label)
  const copy=button('copy',this.hasAttribute('prompt')?'Copy prompt':'Copy code',async()=>{
    try{await navigator.clipboard.writeText(plain);copy.lastChild.textContent='Copied'}
    catch{
      const range=document.createRange()
      range.selectNodeContents(code)
      const sel=getSelection(); sel.removeAllRanges();sel.addRange(range)
      copy.lastChild.textContent=document.execCommand('copy')?'Copied':'Selected'
    }
    setTimeout(()=>copy.lastChild.textContent='Copy',1700)
  },'f-copy')
  copy.append('Copy');head.append(copy);this.prepend(head)
  code.replaceChildren()
  /*
   * FRAMEWORK DECISION: Native unified diff mode on <folio-code diff>.
   * Adding the boolean `diff` attribute turns any code block into a scannable
   * change comparison (+ added, - removed, @@/---/+++ metadata) without extra
   * wrapper elements or external highlighters, while keeping Copy plain text.
   */
  const isDiff=this.hasAttribute('diff')
  plain.split('\n').forEach((line,i)=>{
   if(isDiff){
    const cls=/^(@@|---|\+\+\+)/.test(line)?'f-dl f-diff-meta':line.startsWith('+')?'f-dl f-diff-add':line.startsWith('-')?'f-dl f-diff-del':'f-dl'
    code.append(node('span',cls,line||' '))
   }else{
    if(i) code.append('\n')
    const highlight=/^(SELECT|CREATE|BEGIN IMMEDIATE|COMMIT|ROLLBACK|type |interface |<folio-)/.test(line)
    code.append(node('span',highlight?'hl':'',line))
   }
  })
 }
 fit(){
  const p=this.querySelector('pre')
  if(!p)return
  sizeToFit(p,12,16.2,()=>p.offsetWidth>this.clientWidth-42||p.offsetHeight>this.clientHeight-78)
  this.style.overflow=(p.offsetWidth>this.clientWidth-41||p.offsetHeight>this.clientHeight-76)?'auto':''
 }
}
class Sequence extends HTMLElement {
 connectedCallback(){
  if(this.querySelector('.f-lines'))return
  const actors=[...this.querySelectorAll('folio-actor')]
  if(actors.length<2)return
  const row=node('div','f-actors'),lines=node('div','f-lines')
  const tracks=actors.length-1
  this.insertBefore(row,actors[0]);row.after(lines);row.append(...actors)
  lines.style.setProperty('--tracks',tracks)
  actors.forEach((a,i)=>{
   const rail=node('span','f-rail');rail.style.left=i/tracks*100+'%';lines.append(rail)
  })
  this.querySelectorAll('folio-step').forEach((s,i)=>{
    const a=Number(s.getAttribute('from')), b=Number(s.getAttribute('to'))
    s.style.gridArea=[i+1,Math.min(a,b),i+2,Math.max(a,b)].join(' / ')
    s.toggleAttribute('reverse',b<a)
    const label=node('span');label.append(...s.childNodes);s.append(label)
    s.setAttribute('aria-label',actors[a-1]?.textContent+' to '+actors[b-1]?.textContent+': '+s.textContent)
    s.setAttribute('role','img')
    lines.append(s)
  })
 }
}
class PaperPage extends HTMLElement {
 mount(book,i,n){
  const sheet=node('div','f-sheet'),body=node('div','f-body')
  const title=this.querySelector('h2'),top=node('header','f-top'),foot=node('footer','f-foot')
  this.name=title?.textContent||'Page '+(i+1)
  this.id ||= 'page-'+(i+1)
  this.setAttribute('role','region');this.setAttribute('aria-label',this.name)
  top.append(...[book.getAttribute('name'),this.getAttribute('section'),this.getAttribute('meta')].map(s=>node('span','',s)))
  foot.append(node('span','',book.getAttribute('footer')||book.getAttribute('name')),node('span','',fmt(i+1)+'   /   '+fmt(n)))
  if(title)title.remove()
  body.append(...this.childNodes)
  sheet.append(top,title||node('h2'),body,foot);this.append(sheet)
  this.body=body
 }
 fit(){
  const body=this.body,h=this.querySelector('h2')
  sizeToFit(h,26,45,()=>h.offsetHeight>85)
  this.removeAttribute('data-overflow')
  const parts=[body,...body.querySelectorAll('folio-columns,folio-stack,folio-prose,folio-panel')]
  const over=()=>parts.some(p=>p.scrollHeight>p.clientHeight+2||p.scrollWidth>p.clientWidth+2)
  sizeToFit(body,14,this.getAttribute('layout')==='report'?18.5:19.4,over)
  for(const c of this.querySelectorAll('folio-code'))c.fit()
  for(const s of this.querySelectorAll('folio-step'))sizeToFit(s,12,16,()=>s.firstChild.offsetWidth>s.clientWidth-6)
  if(over()){this.setAttribute('data-overflow','');console.warn('Page needs more space:',this.name)}
 }
}
class Cover extends HTMLElement {
 mount(book,i){
  const sheet=node('div','f-sheet'),foot=node('div','f-jacket'),head=node('div')
  const title=this.querySelector('h1')
  this.id||='page-'+(i+1);this.name=title?.textContent||'Cover'
  head.append(node('small','',this.getAttribute('label')||book.getAttribute('name')),title||node('h1'))
  sheet.append(this.querySelector('img')||node('div'))
  foot.append(head,this.querySelector('folio-prose')||node('div'));sheet.append(foot);this.append(sheet)
 }
 fit(){
  const jacket=this.querySelector('.f-jacket'),h=this.querySelector('h1'),p=jacket.lastChild
  sizeToFit(h,20,36,()=>jacket.firstChild.offsetHeight>186)
  sizeToFit(p,13,17.4,()=>p.offsetHeight>186)
  this.toggleAttribute('data-overflow',jacket.scrollHeight>jacket.clientHeight+2)
 }
}
class Book extends HTMLElement {
 connectedCallback(){
  if(this.stage)return
  this.pages=[...this.querySelectorAll(':scope>folio-cover,:scope>folio-page')]
  const pages=this.pages
  if(!pages.length)return
  const stage=this.stage=node('main','f-stage'),stack=node('div','f-stack')
  stage.tabIndex=0;stage.setAttribute('aria-label','Document')
  const toolbar=node('nav','f-toolbar'),left=node('div','f-tools'),controls=node('div','f-tools'),right=node('div','f-tools')
  toolbar.setAttribute('aria-label','Document reader')
  pages.forEach((p,i)=>p.mount(this,i,pages.length));stack.append(...pages)
  /*
   * FRAMEWORK DECISION: Automatic cross-page references (<folio-ref to="id">).
   * Authors reference pages by stable ID rather than hand-typed page numbers so
   * claims stay linked to evidence even when sheets are inserted or reordered,
   * and printed pages show the resolved "p. NN" badge automatically.
   */
  for(const ref of stack.querySelectorAll('folio-ref')){
   if(ref.querySelector('a,mark'))continue
   const key=ref.getAttribute('to')
   const hits=pages.filter(p=>p.id===key)
   if(!key||hits.length!==1){
    const m=node('mark','',` [${hits.length>1?'duplicate':'missing'} target ${key||'?'}]`)
    ref.append(m);continue
   }
   const target=hits[0],idx=pages.indexOf(target)
   const a=node('a'),num=node('span','','p.\u00a0'+fmt(idx+1))
   a.href='#'+target.id
   a.append(ref.textContent.trim()||target.name||key,'\u00a0',num)
   ref.replaceChildren(a)
   a.onclick=e=>{
    if(e.metaKey||e.shiftKey||e.altKey||e.ctrlKey)return
    e.preventDefault()
    this.go(idx);target.tabIndex=-1;target.focus({preventScroll:true})
   }
  }
  stage.append(stack);toolbar.append(left,controls,right);this.prepend(toolbar,stage)
  const contents=node('dialog','f-dialog'),header=node('header','','Contents'),list=node('div','f-list')
  contents.setAttribute('aria-label','Contents')
  header.append(button('close','Close contents',()=>contents.close(),'f-dismiss'))
  this.items=pages.map((p,i)=>{
   const item=node('button')
   item.append(node('small','',fmt(i+1)),p.name)
   item.onclick=()=>{contents.close();this.go(i)}
   list.append(item);return item
  })
  contents.append(header,list);this.append(contents)
  const open=()=>{contents.showModal();this.items[this.index].scrollIntoView({block:'nearest'})}
  left.append(button('sections','Contents',open),node('span','f-brand',this.getAttribute('name')))
  const prev=this.prev=button('back','Previous page',()=>this.go(this.index-1))
  const next=this.next=button('forward','Next page',()=>this.go(this.index+1))
  const count=node('label','f-counter'),input=this.input=node('input')
  input.setAttribute('aria-label','Page number');input.inputMode='numeric';input.value=1
  input.onfocus=()=>input.select()
  input.onchange=()=>{this.go((parseInt(input.value)||this.index+1)-1);input.value=this.index+1}
  input.onkeydown=e=>{if(e.key==='Enter')input.blur()}
  count.append(input,' / '+pages.length)
  const zoom=node('label','f-zoom'),percent=this.percent=node('span'),select=this.select=node('select')
  select.setAttribute('aria-label','Zoom or fit')
  zoom.append(percent);zoom.insertAdjacentHTML('beforeend',icon('down'));zoom.append(select)
  for(const [v,t] of Object.entries({auto:'Fit page',width:'Fit width',flow:'Reading mode','0.5':'50%','0.75':'75%','1.0':'100%','1.25':'125%','1.5':'150%','2.0':'200%','2.5':'250%',custom:'Custom'})){
   const opt=new Option(t,v);if(v==='custom')opt.disabled=true
   select.add(opt)
  }
  select.onchange=()=>this.zoom(select.value)
  this.less=button('less','Zoom out',()=>this.step(-1))
  this.more=button('more','Zoom in',()=>this.step(1))
  this.page=button('page','Fit page',()=>this.zoom('auto'))
  this.flow=button('flow','Reading mode',()=>this.zoom(this.hasAttribute('flow')?'auto':'flow'))
  controls.append(prev,count,next,node('b'),this.less,zoom,this.more,this.page,this.flow)
  const link=(attr,k,t,txt)=>{
   if(!this.hasAttribute(attr))return
   const a=node('a','f-'+k);a.href=this.getAttribute(attr);a.title=t;a.setAttribute('aria-label',t)
   if(attr==='pdf'||attr==='kit')a.download=''
   a.innerHTML=icon(k);if(txt)a.append(node('span','',txt));right.append(a)
  }
  link('art','art','Art direction and image examples','Art guide')
  link('guide','kit','Component guide and source','Components')
  link('home','page','Open Folio intro and tutorial','Intro')
  if(location.protocol!=='file:')link('kit','pdf','Download component kit','Get kit')
  if(right.children.length)right.append(node('b'))
  link('pdf','pdf','Download original PDF')
  right.append(button('print','Print HTML',()=>window.print(),'f-print'))
  const light=node('dialog','f-light'),head=node('header'),art=node('div','f-art')
  light.setAttribute('aria-label','Enlarged figure')
  const large=node('img')
  const enlarge=node('button','f-control','Zoom in')
  enlarge.onclick=()=>{const full=!!art.style.width;art.style.width=full?'':Math.max(1100,innerWidth*1.3)+'px';enlarge.textContent=full?'Zoom in':'Fit'}
  head.append(enlarge,button('close','Close figure',()=>light.close(),'f-dismiss'))
  art.append(large);light.append(head,art);this.append(light)
  for(const dialog of [contents,light])dialog.onclick=e=>{
    const r=dialog.getBoundingClientRect()
    if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close()
  }
  for(const img of stack.querySelectorAll('folio-figure img')){
   img.tabIndex=0;img.setAttribute('role','button');img.title='Enlarge figure'
   img.onclick=()=>{large.src=img.src;large.alt=img.alt;art.style.width='';enlarge.textContent='Zoom in';light.style.width=img.naturalWidth/img.naturalHeight>1.3?'94vw':'min(75vh,94vw)';light.showModal()}
   img.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();img.click()}}
  }
  this.mode='auto';this.index=0
  const hashIndex=()=>Math.max(0,pages.findIndex(p=>p.id===location.hash.slice(1)))
  const start=hashIndex()
  this.zoom('auto',start)
  const refit=()=>{this.fit();this.go(this.index)}
  document.fonts.ready.then(()=>requestAnimationFrame(refit))
  window.addEventListener('load',refit,{once:true})
  window.addEventListener('hashchange',()=>this.go(hashIndex()))
  window.addEventListener('resize',()=>this.zoom(this.mode))
  window.addEventListener('beforeprint',()=>{this.restore=this.mode;this.zoom('auto');this.fit()})
  window.addEventListener('afterprint',()=>this.zoom(this.restore||'auto'))
  stage.onscroll=()=>{
   if(this.lastJump===stage.scrollTop)return
   this.lastJump=null
   const threshold=stage.getBoundingClientRect().top+Math.min(stage.clientHeight*.36,pages[0].offsetHeight*.55)
   let i=0
   for(const p of pages){if(p.getBoundingClientRect().top>threshold)break;i++}
   const next=stage.scrollHeight-stage.scrollTop-stage.clientHeight<2?pages.length-1:Math.max(0,i-1)
   if(next!==this.index){this.current(next);this.permalink(next)}
  }
  /*
   * FRAMEWORK DECISION: Single-source, cursor-anchored content zoom.
   *
   * Why we intercept Ctrl/Cmd + wheel and Ctrl/Cmd + (+/-/0) in sheet mode:
   * 1. Folio renders fixed 1200x900 editorial sheets scaled via `--scale` inside
   *    `.f-stage`, with an unscaled top toolbar (`.f-toolbar`). Allowing native
   *    browser zoom creates two competing zoom percentages (browser zoom vs.
   *    Folio zoom), enlarges the toolbar chrome, and causes `window.resize` in
   *    Fit-page (`auto`) mode to shrink `--scale` against the user's zoom.
   * 2. Matching native PDF readers (e.g., Evince, PDF.js) and canvas tools
   *    (Figma, Miro), intercepting Ctrl/Cmd + wheel (and trackpad pinch, which
   *    browsers dispatch as wheel with `ctrlKey: true`) routes zoom exclusively
   *    to Folio's sheet scale while keeping the browser at 100% and UI controls
   *    unscaled.
   * 3. Zooming preserves the exact document point under the pointer (or stage
   *    center for button/keyboard zoom) using page-relative fractional
   *    coordinates `(fx, fy)` so fixed `--gap` spacing between sheets never
   *    causes vertical drift.
   * 4. Reading mode (`[flow]`) uses fluid reflowing HTML, so native browser
   *    zoom is left untouched there.
   */
  const onWheel = e => {
   if(!(e.ctrlKey || e.metaKey) || this.hasAttribute('flow') || this.querySelector('dialog[open]')) return
   e.preventDefault()
   const raw = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * 100 : e.deltaY
   const clamped = Math.max(-120, Math.min(120, raw))
   // Exponential scaling: ~1.20x per standard 100px mouse wheel notch, smooth for trackpad pinch.
   const factor = Math.exp(-clamped * 0.0018)
   const nextScale = Math.max(.2, Math.min(3, this.scale * factor))
   this.zoom(nextScale, this.index, { x: e.clientX, y: e.clientY })
  }
  this.addEventListener('wheel', onWheel, { passive: false })

  document.addEventListener('keydown',e=>{
   if((e.ctrlKey || e.metaKey) && !e.altKey && !this.hasAttribute('flow') && !this.querySelector('dialog[open]')){
    if(e.key==='+'||e.key==='='){e.preventDefault();this.step(1);return}
    if(e.key==='-'||e.key==='_'){e.preventDefault();this.step(-1);return}
    if(e.key==='0'){e.preventDefault();this.zoom('auto');return}
   }
   if(e.metaKey||e.ctrlKey||e.altKey||this.querySelector('dialog[open]')||e.target.closest('input,select,textarea,[contenteditable]'))return
   const actions={ArrowRight:()=>this.go(this.index+1),ArrowLeft:()=>this.go(this.index-1),Home:()=>this.go(0),End:()=>this.go(pages.length-1),'+':()=>this.step(1),'=':()=>this.step(1),'-':()=>this.step(-1),'0':()=>this.zoom('auto')}
   if(actions[e.key]){e.preventDefault();actions[e.key]()}
  })
 }
 fit(){if(!this.hasAttribute('flow'))this.pages.forEach(p=>p.fit())}
 current(i){
   this.index=i
   if(document.activeElement!==this.input)this.input.value=i+1
   this.prev.disabled=!i;this.next.disabled=i===this.pages.length-1
   this.items.forEach((a,j)=>a.setAttribute('aria-current',String(i===j)))
 }
 go(i){
  i=Math.max(0,Math.min(this.pages.length-1,i))
  const stage=this.stage
  stage.scrollTop=this.pages[i].offsetTop-this.gap
  this.lastJump=stage.scrollTop
  this.current(i)
  this.permalink(i)
 }
 permalink(i){
  if(location.protocol==='file:')return
  if(location.hash!=='#'+this.pages[i].id&&(location.hash||i))history.replaceState(null,'','#'+this.pages[i].id)
 }
 step(dir){
  const levels=[.2,.3,.4,.5,.6,.7,.8,.9,1,1.1,1.25,1.5,1.75,2,2.5,3]
  const next=dir>0?levels.find(n=>n>this.scale+.001)||3:levels.reverse().find(n=>n<this.scale-.001)||.2
  const sr=this.stage.getBoundingClientRect()
  this.zoom(next,this.index,{x:sr.left+sr.width/2,y:sr.top+sr.height/2})
 }
 zoom(mode,i=this.index,anchor=null){
  const wasFlow=this.hasAttribute('flow'),flow=mode==='flow'
  const stage=this.stage
  // Capture page-relative anchor coordinates before `--scale` changes.
  let pin=null
  if(anchor && !flow && !wasFlow){
   const page=this.pages.find(p=>{const r=p.getBoundingClientRect();return anchor.y>=r.top&&anchor.y<=r.bottom})||this.pages[this.index]
   const r=page.getBoundingClientRect()
   if(r.width>0 && r.height>0){
    pin={page,fx:(anchor.x-r.left)/r.width,fy:(anchor.y-r.top)/r.height,x:anchor.x,y:anchor.y}
   }
  }
  this.mode=mode;this.toggleAttribute('flow',flow)
  this.gap=parseFloat(getComputedStyle(this).getPropertyValue('--gap'))
  const width=Math.max(.1,(stage.clientWidth-2*this.gap)/1200)
  const fit=Math.max(.1,Math.min(width,(stage.clientHeight-2*this.gap)/900))
  this.scale=flow?1:mode==='auto'?fit:mode==='width'?width:Number(mode)
  this.style.setProperty('--scale',this.scale)
  this.percent.textContent=flow?'Read':Math.round(this.scale*100)+'%'
  this.select.value=Array.from(this.select.options).find(o=>o.value===mode||Number(o.value)===mode)?.value||'custom'
  this.less.disabled=!flow&&this.scale<=.2;this.more.disabled=!flow&&this.scale>=3
  this.page.setAttribute('aria-pressed',mode==='auto');this.flow.setAttribute('aria-pressed',flow)
  if(wasFlow&&!flow)this.fit()
  if(pin){
   // Restore scroll so the exact anchored point stays under the cursor/viewport center.
   const nr=pin.page.getBoundingClientRect()
   stage.scrollLeft+=nr.left+pin.fx*nr.width-pin.x
   stage.scrollTop+=nr.top+pin.fy*nr.height-pin.y
   this.lastJump=stage.scrollTop
  }else{
   this.go(i);stage.scrollLeft=0
  }
 }
}
for(const name of ['swatches','pair','key','columns','prose','table','figure','stack','actor','step','result','caption','panel','deck','closing','ref'])customElements.define('folio-'+name,class extends HTMLElement{})
for(const [name,ctor] of Object.entries({swatch:Swatch,proof:Proof,code:Code,sequence:Sequence,page:PaperPage,cover:Cover,book:Book}))customElements.define('folio-'+name,ctor)
})()
