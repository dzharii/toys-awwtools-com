const id=Number(document.body.dataset.id)
const save=document.querySelector('#save')
const getSaved=()=>{try{return JSON.parse(localStorage.atlasSaved||'[]')}catch{return []}}
function refresh(){
 const active=getSaved().includes(id)
 save.setAttribute('aria-pressed',active)
 save.setAttribute('aria-label',active?'Remove bookmark':'Save technique')
 save.querySelector('span').textContent=active?'Saved':'Save'
}
save.onclick=()=>{
 const saved=getSaved()
 try{localStorage.atlasSaved=JSON.stringify(saved.includes(id)?saved.filter(i=>i!==id):[id,...saved]);refresh()}
 catch{save.querySelector('span').textContent='Storage unavailable'}
}
window.addEventListener('storage',refresh)
window.addEventListener('pageshow',refresh)
refresh()
for(const button of document.querySelectorAll('.copy')){
 const original=button.querySelector('span').textContent
 button.onclick=async()=>{
  const p=button.previousElementSibling,label=button.querySelector('span')
  try{await navigator.clipboard.writeText(p.textContent);label.textContent='Copied'}
  catch{
   const range=document.createRange();range.selectNodeContents(p)
   const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range)
   label.textContent=document.execCommand('copy')?'Copied':'Text selected'
  }
  setTimeout(()=>label.textContent=original,1800)
 }
}
const sections=[...document.querySelectorAll('article section')]
const links=[...document.querySelectorAll('nav a')]
const progress=document.querySelector('#progress')
function update(){
 const bottom=document.documentElement.scrollHeight-innerHeight
 progress.style.transform='scaleX('+Math.min(1,scrollY/Math.max(1,bottom))+')'
 let active=0
 sections.forEach((el,i)=>{if(el.getBoundingClientRect().top<=130)active=i})
 if(scrollY>=bottom-2)active=sections.length-1
 links.forEach((a,i)=>a.classList.toggle('active',i===active))
}
window.addEventListener('scroll',update,{passive:true})
window.addEventListener('resize',update)
document.addEventListener('toggle',update,true)
update()
