import {clean,split} from './editor.js'
const database='wintermere-v1'
export const readPreferences=()=>{try{return JSON.parse(localStorage.getItem(database))||{}}catch{return {}}}
export const remember=state=>{try{localStorage.setItem(database,JSON.stringify(state))}catch{}}
export class Cabinet{
  async open(){
    try{
      this.db=await new Promise((ok,fail)=>{
        const request=indexedDB.open(database,1)
        request.onupgradeneeded=()=>request.result.createObjectStore('drafts',{keyPath:'id'})
        request.onsuccess=()=>ok(request.result)
        request.onerror=fail
      })
      this.all=await new Promise((ok,fail)=>{
        const q=this.db.transaction('drafts').objectStore('drafts').getAll()
        q.onsuccess=()=>ok(q.result)
        q.onerror=fail
      })
    }catch{
      this.db=null
      try{this.all=JSON.parse(localStorage.getItem(database+'-fallback')||'[]')}catch{this.all=[]}
    }
    return this.all
  }
  save(doc){
    if(!this.db){
      return new Promise(resolve=>{
        localStorage.setItem(database+'-fallback',JSON.stringify(this.all))
        resolve()
      })
    }
    return new Promise((resolve,reject)=>{
      const tx=this.db.transaction('drafts','readwrite')
      tx.objectStore('drafts').put(doc)
      tx.oncomplete=resolve
      tx.onabort=tx.onerror=reject
    })
  }
}
export function download(doc,text){
  const a=document.createElement('a')
  const blob=new Blob([text],{type:'text/plain;charset=utf-8'})
  a.href=URL.createObjectURL(blob)
  a.download=(doc.title.replace(/[\\/:*?"<>|]/g,'-').slice(0,110)||'Manuscript')+'.txt'
  document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
export async function copyText(text){
  try{await navigator.clipboard.writeText(text);return true}catch{
    const input=document.createElement('textarea')
    input.value=text
    ;(document.querySelector('dialog[open]')||document.body).append(input)
    input.select()
    try{return document.execCommand('copy')}finally{input.remove()}
  }
}
export async function importText(file){
  if(file.size>12*1024*1024)throw Error('Choose a file smaller than 12 MB.')
  if(!file.name.toLowerCase().endsWith('.docx')){
    let text=await file.text()
    if(text.includes('\0')||text.startsWith('%PDF'))throw Error('Choose a plain text, Markdown or DOCX file.')
    return clean(text)
  }
  // Read only the main XML part of a DOCX archive. No external relationships or embedded objects.
  const bytes=new Uint8Array(await file.arrayBuffer()),dv=new DataView(bytes.buffer)
  const get=i=>dv.getUint32(i,true),read=i=>dv.getUint16(i,true)
  const decoder=new TextDecoder()
  let end=bytes.length-22
  while(end>=0&&get(end)!==0x06054b50)end--
  if(end>=0){
    let offset=get(end+16)
    for(let i=0;i<read(end+10)&&get(offset)===0x02014b50;i++){
      const len=read(offset+28), name=decoder.decode(bytes.subarray(offset+46,offset+46+len))
      if(name==='word/document.xml'){
        const entry=get(offset+42),start=entry+30+read(entry+26)+read(entry+28),method=read(offset+10)
        if(get(offset+24)>16e6)throw Error('Try importing a smaller document.')
        const data=bytes.subarray(start,start+get(offset+20))
        let xml=''
        if(method===0)xml=decoder.decode(data)
        else if(method===8){
          const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).pipeThrough(new TextDecoderStream()).getReader()
          while(true){
            const {value,done}=await stream.read()
            if(done)break
            xml+=value
            if(xml.length>16e6){stream.cancel();throw Error('Try importing a smaller document.')}
          }
        }
        const parsed=new DOMParser().parseFromString(xml,'application/xml')
        const paras=Array.from(parsed.getElementsByTagNameNS('*','p'))
        if(!paras.length)break
        return clean(paras.map(p=>Array.from(p.getElementsByTagNameNS('*','*'),e=>e.localName==='t'?e.textContent:e.localName==='tab'?'\t':e.localName==='br'?'\n':'').join('')).join('\n'))
      }
      offset+=46+len+read(offset+30)+read(offset+32)
    }
  }
  throw Error('This document could not be read. Try saving a plain text copy.')
}

let words,loading
export async function proof(doc,s,ignore=[]){
  const text=doc.text, marks=[]
  if(s.spelling&&!words){
    loading??=fetch('assets/english.txt').then(r=>r.text()).then(text=>new Set(text.split('\n')))
    words=await loading
  }
  let prev='',last=0,idx=0
  for(let m of text.matchAll(/[\p{L}]+(?:['’][\p{L}]+)*/gu)){
    const raw=m[0],word=raw.toLowerCase().replaceAll('’',"'"),between=text.slice(last,m.index)
    const from=idx+split(between).length,to=from+split(raw).length
    let note,fix
    if(s.grammar&&word===prev&&/^\s+$/.test(between)){note='Repeated word';fix=''}
    else if(s.grammar&&(/^[a-z]/.test(raw))&&(last===0||/[.!?]\s+$/.test(between)||raw==='i')){
      note='Capitalization';fix=raw[0].toUpperCase()+raw.slice(1)
    }else if(s.grammar&&['a','an'].includes(prev)&&/^\s$/.test(between)&&/^[a-z]+$/.test(word)&&
      !/^(uni|one|use|hour|euro|hon|herb)/.test(word)&&(/^[aeiou]/.test(word)!==(prev==='an'))){
      const article=prev==='an'?'a':'an'
      marks.push({from:idx-prev.length,to:idx,raw:text.slice(last-prev.length,last),fix:/[A-Z]/.test(text[last-prev.length])?article[0].toUpperCase()+article.slice(1):article,note:'Check article'})
    }else if(s.spelling&&/^[a-z']{2,}$/.test(word)&&!words.has(word)&&!ignore.includes(word)){
      note='Check spelling'
    }
    if(note)marks.push({from,to,raw,fix,note})
    idx=to;last=m.index+raw.length;prev=word
  }
  return marks
}
export function suggest(word){
  const set=new Set(),a=word.toLowerCase()
  const attempt=b=>{if(words.has(b))set.add(/^[A-Z]/.test(word)?b[0].toUpperCase()+b.slice(1):b)}
  for(let i=0;i<=a.length;i++){
    const l=a.slice(0,i),r=a.slice(i)
    if(r.length>1)attempt(l+r[1]+r[0]+r.slice(2))
    attempt(l+r.slice(1))
    for(let ch of 'abcdefghijklmnopqrstuvwxyz'){attempt(l+ch+r.slice(1));attempt(l+ch+r)}
  }
  return Array.from(set).slice(0,5)
}

