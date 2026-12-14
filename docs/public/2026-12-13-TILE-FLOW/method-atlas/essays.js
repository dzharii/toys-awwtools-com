const progress=document.querySelector('#progress')
function scrollProgress(){
 const span=document.documentElement.scrollHeight-innerHeight
 progress.style.transform='scaleX('+Math.max(0,Math.min(scrollY/Math.max(1,span),1))+')'
}
addEventListener('scroll',scrollProgress,{passive:true})
addEventListener('resize',scrollProgress)
document.addEventListener('toggle',scrollProgress,true)
scrollProgress()
const form=document.querySelector('.browse')
if(form){
 const find=document.querySelector('#find'), topic=document.querySelector('#topic')
 const shelf=document.querySelector('.shelf'),hits=document.querySelector('#hits')
 const clean=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim()
 const items=Array.from(shelf.children,el=>[el,clean((el.querySelector?.('[data-tags]')?.dataset.tags||'')+' '+el.dataset.topic+' '+Array.from(el.querySelectorAll('span,h2,p'),n=>n.textContent).join(' '))])
 const params=new URLSearchParams(location.hash.slice(1))
 find.value=params.get('find')||''
 topic.value=params.get('topic')||''
 if(!topic.value)topic.selectedIndex=0
 function filter(){
  const words=clean(find.value).split(' ')
  const state=new URLSearchParams()
  if(find.value)state.set('find',find.value)
  if(topic.value)state.set('topic',topic.value)
  let count=0
  for(const [el,index] of items){
   el.hidden=!!(topic.value&&el.dataset.topic!==topic.value)||!words.every(w=>index.includes(w))
   if(!el.hidden)count++
  }
  hits.textContent=count===0?'No matches':count===1?'1 story':count+' stories'
  shelf.classList.toggle('filtering',!!state.toString())
  try{history.replaceState(null,'',location.href.split('#')[0]+(state.toString()?'#'+state:''))}catch{}
  scrollProgress()
 }
 form.hidden=false
 form.addEventListener('submit',e=>e.preventDefault())
 form.addEventListener('input',filter)
 form.addEventListener('reset',e=>{e.preventDefault();find.value='';topic.value='';filter();find.focus()})
 document.addEventListener('keydown',e=>{
  if(e.key==='/'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&document.activeElement!==find){e.preventDefault();find.focus();find.select()}
 })
 filter()
}
