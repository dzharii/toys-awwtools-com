import {reference} from './mechanics.js'
// Indices in a manuscript count graphemes, so a combined accent or emoji occupies one stop.
const segmenter = globalThis.Intl?.Segmenter && new Intl.Segmenter(undefined, { granularity:'grapheme' })
export function split(s) {
  return segmenter && /[^\x00-\x7f]/.test(s) ? Array.from(segmenter.segment(s), t=>t.segment) : Array.from(s)
}
export const clean = s=>s.replace(/\r\n?/g,'\n').replace(/\0/g,'').normalize('NFC')
export const words = s=>(s.match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu)||[]).length
export const clamp=(v,l,h)=>Math.min(Math.max(l,v),h)
export const linesPerPage=reference.rows
export const samples=[
  ['A Winter Morning', 'Snow fell all night, and by morning the world had grown quiet. I drew my chair closer to the window and watched a small bird shake the snow from a branch. It was the first sound of the day.\n\nFor a long while I sat there, my hands around a warm cup, trying to remember the last time I had heard the house so still.'],
  ['The Letter', 'At the bottom of the drawer I found an envelope addressed to me in my own handwriting. The ink had faded to the color of weak tea.\n\nInside, on a single sheet of paper, I had written down the names of all the places I wanted to see.'],
  ['On Attention', 'When I copy a sentence, I have to make all its small decisions again. Where did the writer pause? Which word did she choose twice? What did she leave for me to supply?\n\nSometimes it is the smallest word in the sentence that holds the whole thing together.']
]
export function manuscript(title,source='',text='') {
  return {id:globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+Math.random().toString(36).slice(2),title,source,text,pos:0,touched:Date.now(),archived:false,tries:0,hits:0,seconds:0,keystrokes:0}
}
const alternatives={'“':'"','”':'"','‘':"'",'’':"'",'–':'-','—':'-','\xa0':' ','\u202f':' ','…':'.'}
const match=(a,b)=>a===b || (alternatives[a]||a)===(alternatives[b]||b)
export function asText(doc){return doc.text.replace(/\0/g,'')}
export function percent(doc){return doc.source?Math.min(100,Math.floor((doc.correct||0)*100/(doc.total||split(doc.source).length))):0}
export function complete(doc){return !!doc.source&&percent(doc)===100}

export class Editor {
  constructor(doc,width=42) {
    this.doc=doc
    this.guide=split(doc.source)
    this.value=split(doc.text).map(c=>c==='\0'?'':c)
    this.end=this.value.length
    this.guided=!!this.guide.length
    if(this.guided) {
      this.value.length=this.guide.length
      doc.total=this.guide.length
      doc.correct=this.guide.reduce((n,c,i)=>n+Number(c===this.value[i]),0)
    }
    this.undoStack=[]
    this.redoStack=[]
    this.width=width
    this.layout()
    this.move(doc.pos || 0)
  }
  get cells(){return this.guided?this.guide:this.value}
  get pos(){return this.doc.pos}
  get range(){return [Math.min(this.anchor,this.pos),Math.max(this.anchor,this.pos)]}
  get row(){return this.rows[this.line]}
  get column(){return this.pos-this.row.from}
  get page(){return Math.floor(this.line/linesPerPage)}
  get pages(){return Math.ceil(this.rows.length/linesPerPage)}
  pageStart(page){
    const i=clamp(Math.trunc(Number(page))||0,0,this.pages-1)
    return this.rows[i*linesPerPage].from
  }
  sourceRows(){
    if(!this.guided)return []
    return this.rows.slice(this.line,this.line+3).map(row=>
      this.guide.slice(row.from,row.to).join('')+(row.hard?'↵':''))
  }
  get selected(){let [a,b]=this.range;return this.value.slice(a,b).join('')}
  layout(restart=0){
    // Keep the prefix immutable for queued scene snapshots. The preceding
    // row must be reconsidered when the first word on a line changes.
    let a=this.cells, cols=this.width, start=restart?this.rows[restart].from:0, i=start, breakpoint=-1
    this.rows=restart?this.rows.slice(0,restart):[]
    const emit=(to,hard)=>this.rows.push({from:start,to,hard})
    while(i<a.length) {
      if(a[i]==='\n'){emit(i,true); start=++i; breakpoint=-1;continue}
      const extended=!this.guided&&i-start<cols+3&&this.doc.strikes?.[i]?.overrun===cols
      if(i-start>=cols&&!extended){
        if(a[i]===' ') i++
        else if(breakpoint>start)i=breakpoint
        emit(i,false); start=i; breakpoint=-1; continue
      }
      if(/\s/u.test(a[i])&&!/[\u00a0\u202f\u2007]/u.test(a[i]))breakpoint=i+1
      i++
    }
    emit(i,false)
  }
  rowAt(p){
    let l=0,h=this.rows.length
    while(l+1<h){let m=(l+h)>>1;if(this.rows[m].from<=p)l=m;else h=m}
    return l
  }
  index(line,col){
    line=clamp(line,0,this.rows.length-1)
    const {from,to,hard}=this.rows[line]
    return clamp(from+col,from,to-(hard||line===this.rows.length-1?0:1))
  }
  move(pos,extend=false,vertical=false) {
    this.station=null
    this.overstrike=false
    this.doc.pos=clamp(pos,0,this.cells.length)
    if(!extend)this.anchor=this.pos
    this.line=this.rowAt(this.pos)
    if(this.released!==this.row.from)this.released=null
    if(!vertical)this.preferred=this.column
  }
  turn(dir){
    const current=this.station?.line??this.line
    const last=this.guided?this.rows.length-1:this.pages*linesPerPage-1
    const line=clamp(current+dir,0,last)
    const column=this.station?.column??this.column
    if(current===line)return false
    this.move(line>=this.rows.length?this.cells.length:this.index(line,column))
    if(!this.guided&&(line>this.line||(this.column<column&&this.row.to===this.pos))){
      this.station={line,column}
      this.preferred=column
    }
    return true
  }
  go(key,shift=false,ctrl=false){
    let p=this.pos, [a,b]=this.range
    const delta={ArrowUp:-1,ArrowDown:1,PageUp:-linesPerPage,PageDown:linesPerPage}[key]
    if(delta){
      if(this.station&&!shift){this.turn(delta);return}
      return this.move(this.index(this.line+delta,this.preferred),shift,true)
    }
    if(this.station&&!shift&&!ctrl){
      if(key==='ArrowLeft'){this.remove();return}
      if(key==='ArrowRight'){
        this.station.column=Math.min(this.width,this.station.column+1)
        this.preferred=this.station.column
        return
      }
    }
    if(key==='Home')p=ctrl?0:this.row.from
    if(key==='End')p=ctrl?this.cells.length:this.index(this.line,this.width+1)
    if(key==='ArrowRight'){
      if(!shift&&a!==b)p=b
      else if(ctrl){while(p<this.cells.length&&/\S/.test(this.cells[p]))p++
        while(p<this.cells.length&&/\s/.test(this.cells[p]))p++}
      else p++
    }
    if(key==='ArrowLeft'){
      if(!shift&&a!==b)p=a
      else if(ctrl){while(p>0&&/\s/.test(this.cells[p-1]))p--
        while(p>0&&/\S/.test(this.cells[p-1]))p--}
      else p--
    }
    this.move(p,shift)
  }
  apply(from,count,insert,pos,styles=[],serials=[]){
    if(this.doc.strikes||serials.length){
      const marks=this.doc.strikes||[]
      if(marks.length<from)marks.length=from
      const added=serials.length?serials:Array(insert.length)
      if(insert.length>5000)this.doc.strikes=marks.slice(0,from).concat(added,marks.slice(from+count))
      else{
        marks.splice(from,count,...added)
        this.doc.strikes=marks
      }
    }
    // A signed strength attaches to a grapheme. Zero is the default dark ink.
    if(this.doc.ink||styles.length){
      let ink=this.doc.ink||[]
      if(ink.length<from)ink.length=from
      if(insert.length>5000){
        this.doc.ink=ink.slice(0,from).concat(styles.length?styles:Array(insert.length),ink.slice(from+count))
      }else{
        ink.splice(from,count,...(styles.length?styles:Array(insert.length)))
        this.doc.ink=ink
      }
    }
    if(this.guided){
      for(let i=0;i<insert.length;i++){
        const at=from+i
        this.doc.correct+=Number(this.guide[at]===insert[i])-Number(this.guide[at]===this.value[at])
        this.value[at]=insert[i]
      }
      const previousEnd=this.end
      this.end=Math.max(this.end,from+insert.length)
      while(this.end&&!this.value[this.end-1])this.end--
      if(from===previousEnd&&insert.length===1&&insert[0]){
        this.doc.text+=insert[0]
      }else{
        this.doc.text=Array.from({length:this.end},(_,i)=>this.value[i]||'\0').join('')
      }
    }else{
      const tail=from+count===this.value.length
      const restart=tail?Math.max(0,this.rowAt(from)-1):0
      const removed=tail&&count?this.value.slice(from).join('').length:0
      if(insert.length>5000)this.value=this.value.slice(0,from).concat(insert,this.value.slice(from+count))
      else this.value.splice(from,count,...insert)
      this.doc.text=tail?
        (removed?this.doc.text.slice(0,-removed):this.doc.text)+insert.join(''):
        this.value.join('')
      this.layout(restart)
    }
    this.doc.touched=Date.now()
    this.move(pos)
  }
  backspace(){
    if(this.guided||this.anchor!==this.pos)return false
    if(this.station){this.remove();return true}
    if(!this.column)return false
    this.move(this.pos-1)
    this.overstrike=true
    return true
  }
  armOverstrike(){
    this.overstrike=!this.guided&&!this.station&&this.pos===this.anchor&&!!this.value[this.pos]&&!/\s/.test(this.value[this.pos])&&!this.overstrike
    return this.overstrike
  }
  replace(from,count,after,pos,ink=0,track=false){
    const previous=this.doc.strikes?.slice(from,from+count)||[]
    if(previous.length)previous.length=count
    const marks=track?after.map(c=>{
      if(!c||/\s/u.test(c))return 0
      return this.doc.sequence=(this.doc.sequence||0)+1
    }):[]
    const previousInk=this.doc.ink?.slice(from,from+count)||[]
    if(previousInk.length)previousInk.length=count
    const nextInk=ink?after.map(c=>c&&!/\s/u.test(c)?ink:0):[]
    const before=Array.from(this.value.slice(from,from+count),c=>c||'')
    if(this.overstrike&&track&&after.length===1&&marks[0]&&before[0]&&!/\s/.test(before[0])){
      const last=previous[0]
      const layers=[...(last?.layers||[]),{glyph:before[0],ink:previousInk[0]||0}]
      marks[0]={serial:marks[0],layers:layers.slice(-6)}
    }
    if(this.released===this.row.from&&this.column>=this.width&&track&&!this.guided){
      for(let k=0;k<marks.length;k++)if(after[k]&&after[k]!=='\n')marks[k]={serial:marks[k]?.serial||marks[k]||1,overrun:this.width}
    }
    this.undoStack.push({from,before,after,old:this.pos,anchor:this.anchor,preferred:this.preferred,pos,previousInk,nextInk,previous,marks})
    if(this.undoStack.length>500)this.undoStack.shift()
    this.redoStack.length=0
    this.apply(from,count,after,pos,nextInk,marks)
  }
  undo(redo=false){
    const from=redo?this.redoStack:this.undoStack,to=redo?this.undoStack:this.redoStack
    const op=from.pop()
    if(!op)return
    to.push(op)
    this.apply(op.from,(redo?op.before:op.after).length,redo?op.after:op.before,redo?op.pos:op.old,redo?op.nextInk:op.previousInk,redo?op.marks:op.previous)
    if(!redo){this.anchor=op.anchor;this.preferred=op.preferred}
  }
  insert(text,track=true,ink=0){
    let chars=split(clean(text))
    if(!chars.length)return false
    // The replacement range and every style index use the same cell units.
    let [a,b]=this.range
    if(this.guided){
      if(a===this.guide.length)return false
      const result=[]
      for(let c of chars){
        let correct=this.guide[a+result.length]
        if(correct==null)break
        // Copying a soft wrap is optional. Paragraph breaks are explicit.
        if(c==='\n'&&correct!=='\n') {
          if(correct===' '&&this.rows[this.rowAt(a+result.length)+1]?.from===a+result.length+1)c=' '
          else{
            const p=a+result.length
            if(p&&this.rows[this.rowAt(p)].from===p&&this.guide[p-1]!=='\n')continue
          }
        }
        const accepted=this.strict?c===correct:match(c,correct)
        if(track){this.doc.tries++;if(accepted)this.doc.hits++}
        result.push(accepted?correct:c)
      }
      if(!result.length)return false
      chars=result
      const count=Math.max(result.length,b-a)
      const padded=result.concat(Array(count-result.length).fill(''))
      this.replace(a,count,padded,a+result.length,ink,track)
    }else{
      if(this.overstrike&&track&&chars.length===1&&chars[0]===' '){
        this.move(a+1);this.doc.keystrokes++;return true
      }
      if(this.overstrike&&track&&chars.length===1&&!/\s/.test(chars[0]))b=a+1
      const extra=this.station?this.station.line-this.line:0
      const spaces=this.station?Math.max(0,this.station.column-(extra?0:this.column)):0
      const padding=Array(extra).fill('\n').concat(Array(spaces).fill(' '))
      this.replace(a,b-a,padding.concat(chars),a+padding.length+chars.length,ink,track)
    }
    if(track)this.doc.keystrokes+=chars.length
    return true
  }
  remove(back=true,byWord=false){
    if(this.station){
      if(back)this.station.column=Math.max(this.station.line===this.line?this.column:0,this.station.column-1)
      this.preferred=this.station.column
      if(this.station.line===this.line&&this.station.column===this.column)this.station=null
      return
    }
    let [a,b]=this.range
    if(a===b){
      if(byWord){
        let old=this.pos
        this.go(back?'ArrowLeft':'ArrowRight',false,true)
        a=Math.min(old,this.pos);b=Math.max(old,this.pos)
        this.move(old)
      }else if(back)a=Math.max(0,a-1)
      else b=Math.min(this.cells.length,b+1)
    }
    if(a!==b)this.replace(a,b-a,this.guided?Array(b-a).fill(''):[],a)
  }
  revise(value,pos){
    let left=0,right=0
    const limit=Math.min(value.length,this.cells.length)
    while(left<limit&&this.cells[left]===value[left])left++
    while(right<limit-left&&this.cells.at(-1-right)===value.at(-1-right))right++
    this.replace(left,this.cells.length-left-right,value.slice(left,value.length-right),pos)
  }
  firstError(){
    const missed=this.guide.findIndex((c,i)=>c!==this.value[i])
    return missed<0?this.guide.length:missed
  }
}

