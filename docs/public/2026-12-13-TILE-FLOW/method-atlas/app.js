const $=s=>document.querySelector(s), paths={
book:'M12 6Q7 3 2 5V20Q7 18 12 21Q17 18 22 20V5Q17 3 12 6V21',
search:'M17 17l5 5 M19 10.5a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0',
save:'M5 4Q5 2 7 2H17Q19 2 19 4V22L12 17 5 22Z',
help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 4 3q-1 .5-1 2 M12 17h.01',
route:'M8 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0M8 5h9a3.5 3.5 0 1 1 0 7H7a3.5 3.5 0 1 0 0 7h9',
map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17',
list:'M8 5h14M8 12h14M8 19h14M2 5h1M2 12h1M2 19h1',
fit:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',
dice:'M6 2h12q4 0 4 4v12q0 4-4 4H6q-4 0-4-4V6q0-4 4-4M7 7h.4M17 7h.4M12 12h.4M7 17h.4M17 17h.4',
filter:'M2 7H6M10 7H22M2 17H14M18 17H22M10 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M18 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
down:'M6 9l6 6 6-6',close:'M5 5l14 14M5 19L19 5',
copy:'M9 9H21V22H9ZM5 16H3V2H15V5',link:'M10 14l4-4M9 8l4-4a5 5 0 0 1 7 7l-4 4M15 16l-4 4a5 5 0 0 1-7-7l4-4'}
function icon(k){return '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(k=='dice'?2.3:1.8)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'}
document.querySelectorAll('[data-i]').forEach(e=>e.innerHTML=icon(e.dataset.i))
const {cats,topics}=window.atlasTopics
const colors=['8962ce  f1eaff 64419d','de8b21 fff2da 925100','3286d5 e6f2ff 215e9a','3785d9 e6f2ff 225d9c','db5c87 fde8f1 96395b','358c89 ddf5f1 216764','d75550 ffeae6 a23830','e68233 fff0df a24b10','818633 f2f4db 646920','29996a dff6e9 20724e']
function style(c){let [a,b,d]=colors[c%10].split(/ +/);return 'style="--color:#'+a+';--bg:#'+b+';--ink:#'+d+'"'}
const concise={23:'Diagnosis & performance',25:'Security & privacy',26:'Reliability & observability',27:'Incident response',31:'Knowledge transfer',33:'Metrics & responsibility',16:'API evolution',18:'Storage & migrations',19:'Data & analytics',20:'Code maintenance',21:'Concurrency & correctness'}
function tag(c){return '<span class="badge" '+style(c)+'><i class="dot"></i>'+(concise[c]||cats[c])+'</span>'}
function art(d){return '<i class="art" style="background-image:url(icons/'+d.id+'.svg)"></i>'}
let D,cat=-1,listing=false,saves=[],trail=[],current=null,route=null
try{saves=JSON.parse(localStorage.atlasSaved||'[]')}catch{}
const routes=[
['From idea to working software','Start with a user need and ship a small complete slice.',[10,9,23]],
['Choose an architecture','Compare designs and preserve the reasoning for future maintainers.',[16,17,19]],
['Make a safe migration','Learn why the old behavior exists and switch in stages.',[3,26,27,32,25]],
['Find a stubborn bug','Narrow the failure, protect the fix and document the change.',[35,38,36,37]],
['Handle an incident','Triage symptoms, report impact and reconstruct the evidence.',[41,40,39,2]],
['Explain a decision to leadership','Turn a hard concept into a recommendation and a short slide deck.',[43,47,44,48,46]],
['Plan a release','Set scope, forecast delivery and decide when to pause rollout.',[24,18,25]]
]
const columns=[
[14,15,31,34,33],
[28,30,32,27,26],
[13,29,42,36,37],
[41,40,39,2,38],
[3,6,0,35,49],
[7,4,1,43,45],
[20,5,16,44,47],
[22,9,19,46,48],
[12,8,17,18,25],
[10,11,23,24,21]
]
const pairs=[[12,8],[8,11],[14,15],[15,31],[27,26],[28,30],[29,42],[33,34],[32,15],[29,32],[42,36],[43,0],[43,35],[43,16],[43,44],[43,1],[43,45],[0,1],[0,35],[0,6],[16,5],[16,44],[16,19],[19,9],[44,46],[44,47],[44,45],[35,38],[35,2],[35,49],[0,2],[1,5],[1,6],[1,4],[1,16],[45,49],[45,47],[47,48],[3,6],[2,39],[39,40],[40,41],[7,4],[4,6],[4,5],[5,20],[46,48],[9,22],[19,17],[17,18],[18,25],[10,11],[11,23],[24,21],[31,34],[30,32],[36,37],[37,38],[9,5],[22,20],[3,40],[6,39],[23,24],[8,17],[13,29],[29,30],[42,39],[27,32]]
let active=''
const canvas=$('#canvas'),world=$('#world'),dlg=$('dialog'),reader=$('#reader'),q=$('#search'),menu=$('#menu'),results=$('#results')
let z=1,x=0,y=0,visible=[],timer
function transform(smooth=false){
world.classList.toggle("mini",z<.53)
clearTimeout(timer);canvas.classList.toggle('animate',smooth)
world.style.transform='translate('+x+'px,'+y+'px) scale('+z+')'
canvas.style.backgroundPosition=x+'px '+y+'px'
canvas.style.backgroundSize=22*Math.max(.5,z)+'px '+22*Math.max(.5,z)+'px'
$('#percent').textContent=Math.round(z*100)+'%'
if(smooth)timer=setTimeout(()=>canvas.classList.remove('animate'),360)
}
function center(d,scale=1,smooth=true){z=scale;x=canvas.clientWidth/2-d.x*z;y=canvas.clientHeight/2-d.y*z;transform(smooth)}
function zoom(n,a=canvas.clientWidth/2,b=canvas.clientHeight/2,s=true){n=Math.max(.08,Math.min(2.4,n));x=a+(x-a)*n/z;y=b+(y-b)*n/z;z=n;transform(s)}
function wire(a,b){
if(a.x>b.x||a.x==b.x&&a.y>b.y)[a,b]=[b,a]
let side=a.x!=b.x,A=a.x+(side?129:0),B=b.x-(side?129:0),dir=Math.sign(b.y-a.y),C=a.y+(side?dir*47:126),E=b.y-(side?dir*47:126),k=(B-A)*.57
return '<g><path d="M'+A+' '+C+' C'+[A+k,C,B-k,E,B,E].join(' ')+'"/><circle cx="'+A+'" cy="'+C+'" r="3.5"/><circle cx="'+B+'" cy="'+E+'" r="3.5"/></g>'
}
function mark(d){return '<button class="mark '+(saves.includes(d.id)?'marked':'')+'" aria-label="'+(saves.includes(d.id)?'Unsave ':'Save ')+d.name+'" data-save="'+d.id+'">'+icon('save')+'</button>'}
function row(d,note=d.desc){return '<button class="row" data-id="'+d.id+'">'+art(d)+'<span>'+d.name+'<span>'+note+'</span></span>'+tag(d.c)+'</button>'}
function draw(){
visible=D.filter(d=>(cat<0||d.c==cat)&&(!active||d.facets.includes(active)))
$('#filter').innerHTML=icon('filter')+'<span>'+(active||cats[cat]||'All categories')+'</span>'+icon('down')
let wires=''
if(cat<0&&!active){
columns.forEach((col,i)=>col.forEach((id,j)=>Object.assign(D[id],{x:(i-5)*348,y:(j-2+(i%2?0:.5))*340})))
wires=pairs.map(([a,b])=>wire(D[a],D[b])).join('')
}else{
visible.forEach((d,i)=>Object.assign(d,{x:(i%3-1)*325,y:(Math.floor(i/3)-1)*312}))
for(let d of visible){let b=D[d.next];if(visible.includes(b)&&Math.abs(b.x-d.x)<=325&&Math.abs(b.y-d.y)<=312)wires+=wire(d,b)}
}
world.innerHTML='<svg class="wire" width="1" height="1">'+wires+'</svg>'+visible.map(d=>'<div class="card" style="left:'+(d.x-129)+'px;top:'+(d.y-126)+'px"><button class="open" data-id="'+d.id+'">'+tag(d.c)+art(d)+'<strong class="'+(d.name.length>21?'long':'')+'">'+d.name+'</strong><span class="desc">'+d.desc+'</span></button>'+mark(d)+'</div>').join('')
$('#list').innerHTML=visible.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(d=>row(d)).join('')
$('#list').scrollTop=0
center(cat<0&&!active?D[43]:visible[visible.length>=6?4:Math.floor((visible.length-1)/2)],innerWidth<650?.88:1,false)
}
function view(v){listing=v;$('main').classList.toggle('listing',v);$('#list').hidden=!v;$('#map').classList.toggle('on',!v);$('#rows').classList.toggle('on',v)}
$('#map').onclick=()=>view(false);$('#rows').onclick=()=>view(true)
$('#home').onclick=()=>{cat=-1;active="";view(false);draw();saveFilter();q.value=''}
$('#plus').onclick=()=>zoom(z*1.2);$('#minus').onclick=()=>zoom(z/1.2);$('#percent').onclick=()=>zoom(1)
$('#fit').onclick=()=>{let xs=visible.map(d=>d.x),ys=visible.map(d=>d.y),l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),b=Math.max(...ys);center({x:(l+r)/2,y:(t+b)/2},Math.max(.08,Math.min((canvas.clientWidth-40)/(r-l+270),(canvas.clientHeight-160)/(b-t+260))))}
canvas.onwheel=e=>{e.preventDefault();zoom(z*Math.exp(-e.deltaY*(e.ctrlKey?.01:.0016)),e.clientX,e.clientY-canvas.getBoundingClientRect().top,false)}
let pts=new Map(),moved=false,start
canvas.onpointerdown=e=>{if(e.button)return;if(!pts.size){moved=false;start=e}pts.set(e.pointerId,e);if(pts.size>1)moved=true}
function mid(){let [a,b]=[...pts.values()];return b?[(a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)]:[a.clientX,a.clientY,1]}
window.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return
if(!moved&&Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)<5)return
moved=true;canvas.classList.add('drag');canvas.setPointerCapture(e.pointerId)
let [a,b,c]=mid();pts.set(e.pointerId,e);let [u,v,w]=mid();x+=u-a;y+=v-b;zoom(z*w/(c||1),u,v-canvas.getBoundingClientRect().top,false)})
function up(e){pts.delete(e.pointerId);if(!pts.size)canvas.classList.remove('drag')}
window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up)
canvas.onclick=e=>{if(moved&&e.detail){e.stopPropagation();return}if(z<.53&&e.target.closest('[data-id]')){center(D[e.target.closest('[data-id]').dataset.id]);e.stopPropagation()}}

function header(title){return '<div class="head">'+(trail.length?'<button id="back">Back</button>':'<b>'+title+'</b>')+'<div class="tools">'+(typeof current=='number'?'<button id="locate" title="Locate on map" aria-label="Locate on map">'+icon('map')+'</button><button id="link" title="Copy link" aria-label="Copy link">'+icon('link')+'</button>'+mark(D[current]).replace('class="mark ','class="'):'')+'<button id="close" aria-label="Close">'+icon('close')+'</button></div></div>'}
function openPanel(id,fromBack=false){
if(!fromBack&&dlg.open&&current!==null)trail.push([current,route,reader.parentElement.scrollTop])
current=id
let html=''
if(typeof id=='number'){
let d=D[id],r=route!=null?routes[route]:null,i=r?r[2].indexOf(id):-1
let related=new Set([d.next,d.other,...D.filter(v=>v.other===d.id).slice(0,2).map(v=>v.id)])
for(let path of [ ...routes.map(r=>r[2]),...pairs]){let j=path.indexOf(id);if(j>=0){related.add(path[j+1]);related.add(path[j-1])}}
related.delete(undefined);related.delete(id)
let more=[...related].slice(1,5)
if(!more.length)more=[...D].filter(v=>v.c==d.c&&v.id!=id&&v.id!=d.next).slice(0,2).map(v=>v.id)
html=header('Technique')+(i<0?'':'<b>'+r[0]+'</b><div class="step">'+r[2].map((n,j)=>'<button title="'+D[n].name+'" class="'+(i==j?'on':'')+'" data-id="'+n+'">'+(j+1)+'</button>').join('')+'<button '+(i==r[2].length-1?'data-panel="paths">Finish':'data-id="'+r[2][i+1]+'">Next step')+'</button></div>')+
'<article '+style(d.c)+'><div class="hero">'+art(d)+tag(d.c)+'<h1>'+d.name+'</h1></div><p>'+d.detail+'</p><div class="tags">'+d.facets.map(t=>'<button data-tag="'+t+'">'+t+'</button>').join('')+'</div><a class="readmore" href="'+d.slug+'.html" target="_blank" rel="noopener">'+icon('book')+'Read full article<span>New tab</span></a><h2>Worked example</h2><p class="example">'+d.example+'</p><div class="prompt"><p>'+d.prompt+'</p><button class="dark" id="copy">'+icon('copy')+'Copy prompt</button></div><h2>Try next</h2>'+row(D[d.next],d.bridge)+'<h2>Related techniques</h2>'+more.map(n=>row(D[n])).join('')+'</article>'
}else if(id=='paths'){html=header('Paths')+'<h1>Guided paths</h1><p>Work through a task one technique at a time.</p>'+routes.map(([name,desc,ids],j)=>'<button class="row" data-route="'+j+'">'+art(D[ids[0]])+'<span>'+name+'<span>'+desc+' · '+ids.length+' steps</span></span></button>').join('')}
else if(id=='saved')html=header('Saved')+'<h1>Saved techniques</h1><p>'+(saves.length?'Saved on this browser.':'Select the bookmark on any technique to save it on this browser.')+'</p>'+saves.map(n=>row(D[n])).join('')
else html=header('Help')+'<h1>Using Method Atlas</h1><p>Press / to search by task, method, acronym or example. Try “boss”, “autopsy” or “acceptance criteria”. Use the arrow keys and Enter to choose a result.</p><h2>Explore the map</h2><p>Drag to pan. Scroll or pinch to zoom. The percentage resets zoom. The corners fit the collection. Select a small card to zoom in, then select again to read.</p><p>Lines highlight selected pairings. Each reader includes a suggested next step and more connections. Use the map icon inside a technique to center it. The title returns you home.</p><h2>Use a prompt</h2><p>Copy the prompt into your model and add the relevant code, notes or question. Names and informal styles vary across models, so each prompt spells out the behavior. Tool-based methods need access to actual evidence.</p><p>Read full article opens a standalone lesson in another tab. Examples are illustrative. The collection adapts named methods and a few descriptive formats for software work. Open All categories to browse groups or search for a tag. Choose a tag in an article to find related methods.</p>'
reader.innerHTML=html
if(!dlg.open)dlg.showModal()
dlg.scrollTop=0;$('#close').onclick=()=>dlg.close();$('#close').focus({preventScroll:true})
if($('#back'))$('#back').onclick=()=>{let [p,r,y]=trail.pop();route=r;openPanel(p,true);dlg.scrollTop=y}
if($('#copy')){
$('#copy').onclick=e=>copy(D[id].prompt,e.currentTarget)
$('#link').onclick=e=>copy(location.href.split('#')[0]+'#'+D[id].slug,e.currentTarget)
$('#locate').onclick=()=>{dlg.close();view(false);if(!visible.includes(D[id])){cat=-1;active="";draw();saveFilter()}center(D[id])}
}
}
async function copy(str,el){let old=el.innerHTML;try{await navigator.clipboard.writeText(str)}catch{let t=document.createElement('textarea');reader.append(t);t.value=str;t.select();if(!document.execCommand('copy')){el.textContent='Select text to copy';return}t.remove()}el.textContent='Copied';setTimeout(()=>el.innerHTML=old,1500)}
dlg.onclose=()=>{trail=[];current=route=null;saveFilter()}
dlg.onclick=e=>{if(e.clientX<dlg.getBoundingClientRect().left)dlg.close()}
for(let name of ['paths','saved','help'])$('#'+name).onclick=()=>openPanel(name)
$('#random').onclick=()=>openPanel(visible[Math.floor(Math.random()*visible.length)].id)
const counts=new Map()
function filterBy(t){
 active=t;cat=-1
 if(dlg.open)dlg.close()
 results.innerHTML=menu.innerHTML=q.value=''
 draw()
 saveFilter()
}
function saveFilter(){try{history.replaceState(null,'',location.pathname+location.search+(active?'#tag='+encodeURIComponent(active):''))}catch{}}
function option(t){return '<button data-tag="'+t+'">'+(cats.includes(t)?'<i class="dot" '+style(cats.indexOf(t))+'></i>':'')+(t||'All techniques')+'<small>'+ (counts.get(t)||D.length)+'</small></button>'}
let allTags=[]
function tree(term){
 const find=norm(term),match=t=>norm(t).includes(find)
 const nested=Object.entries(topics).map(([t,ids])=>{
 let children=ids.map(i=>cats[i]).filter(c=>match(t)||match(c))
 if(!children.length)return ''
 return '<details '+(find||[t,...children].includes(active)?'open':'')+'><summary>'+t+'<small>'+counts.get(t)+'</small></summary>'+option(t)+children.map(option).join('')+'</details>'
 }).join('')
 const tags=allTags.filter(t=>match(t)&&!cats.includes(t)&&!topics[t])
 return option('')+(nested||'')+(tags.length?'<details '+(find||tags.includes(active)?'open':'')+'><summary>More tags<small>'+tags.length+'</small></summary>'+tags.map(option).join('')+'</details>':'')+(!nested&&!tags.length?'<p>No matches. Try another term.</p>':'')
}
$('#filter').onclick=()=>{
 if(menu.innerHTML){menu.innerHTML='';return}
 menu.innerHTML='<input type="search" id="tagquery" placeholder="Find categories or tags" aria-label="Find categories or tags"><div id="tree">'+tree('')+'</div>'
 let input=$('#tagquery')
 input.oninput=()=>{$('#tree').innerHTML=tree(input.value);menu.scrollTop=0}
 input.onkeydown=e=>{
 if(e.key!=='Enter'||!norm(input.value))return
 let t=allTags.find(t=>norm(t)===norm(input.value))||allTags.find(t=>norm(t).includes(norm(input.value)))
 if(t){e.preventDefault();filterBy(t);$('#filter').focus()}
}
 input.focus()
}
function norm(s){return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f']/g,'').replace(/[^a-z0-9]+/g,' ').trim()}
function rank(str){
let terms=norm(str).split(' ').filter(w=>!('i my me how can do a an is this in and for the to with want of about it write use what should help'.split(' ').includes(w)))
let aliases={specs:'spec',specification:'spec',present:'presentation',explain:'explain',manager:'boss',documentation:'docs',touched:'touched',brainstorming:'brainstorm',estimating:'estimate',estimation:'estimate',reports:'report',files:'file',proposal:'proposal',testing:'test',bug:'debug',planning:'plan'}
return visible.map(d=>{
let fields=d.fields
let score=terms.reduce((n,t)=>{let i=fields.findIndex(f=>(t.length<3?f.split(" ").includes(t):f.includes(t))||aliases[t]&&f.includes(aliases[t]));return n+[20,13,7,6,2][i]||n},0)
if(fields[0]===norm(str))score+=200
if(norm(str)&&fields[0].split(" ").includes(norm(str)))score+=60
if(terms.length&&fields[1].includes(terms.join(" ")))score+=24
return [d,score]}).filter(a=>a[1]>0).sort((a,b)=>b[1]-a[1]).map(a=>a[0])
}
let selected=0
function search(){
menu.innerHTML='';selected=0
let hits=q.value.trim()?rank(q.value):active?visible:[43,0,35,40,46,18].map(n=>D[n])
let term=norm(q.value)
let matches=term?allTags.filter(t=>norm(t).includes(term)).sort((a,b)=>Number(norm(b)===term)-Number(norm(a)===term)||norm(a).indexOf(term)-norm(b).indexOf(term)).slice(0,4):Object.keys(topics).slice(0,3)
let suggestions=matches.map(option).join('')
if(active)suggestions+=option('')
results.innerHTML=hits.slice(0,6).map((d,i)=>'<button class="'+(i?'':'pick')+'" data-id="'+d.id+'">'+art(d)+d.name+'<small>'+cats[d.c]+'</small></button>').join('')||'<p>No match. Try a task like “review” or “estimate”.</p>'
results.innerHTML+=suggestions+hits.slice(6).map(d=>'<button data-id="'+d.id+'">'+art(d)+d.name+'<small>'+cats[d.c]+'</small></button>').join('')
if(suggestions){
 const options=[...results.querySelectorAll('[data-tag]')]
 const top=matches.find(t=>norm(t)===term)
 const methods=results.querySelectorAll('[data-id]')
 const anchor=methods[top&&norm(hits[0]?.name||'')!==term?0:term?1:3]
 if(anchor)for(let el of options)results.insertBefore(el,anchor)
 results.querySelector('.pick')?.classList.remove('pick')
 results.querySelector('button')?.classList.add('pick')
}
results.scrollTop=0
}
q.oninput=q.onfocus=search;q.onclick=()=>{if(!results.innerHTML)search()}
window.onresize=()=>{if(!listing&&visible.length){x+=(canvas.clientWidth-lastW)/2;y+=(canvas.clientHeight-lastH)/2;transform()} lastW=canvas.clientWidth;lastH=canvas.clientHeight}
let lastW=innerWidth,lastH=innerHeight-parseInt(getComputedStyle(document.documentElement).getPropertyValue("--bar"))
document.onkeydown=e=>{
if(dlg.open)return
if(e.key=='Escape'){if(menu.innerHTML)$('#filter').focus();menu.innerHTML=results.innerHTML='';q.blur();return}
if(e.key=='/'&&e.target!==q){e.preventDefault();q.focus();q.select();return}
if(e.target==q){
let items=results.querySelectorAll('button')
if(!items.length)return
if(e.key=='Enter')items[selected].click()
if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();items[selected].classList.remove('pick');selected=(selected+(e.key=='ArrowDown'?1:-1)+items.length)%items.length;items[selected].classList.add('pick');items[selected].scrollIntoView({block:'nearest'})}
}}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#finder'))results.innerHTML='';if(!e.target.closest('.top'))menu.innerHTML=''})
document.addEventListener('click',e=>{
let b=e.target.closest('button');if(!b)return
let a=b.dataset
if(a.tag!=null){filterBy(a.tag);$('#filter').focus();return}
if(a.save!=null){
let id=+a.save;saves=saves.includes(id)?saves.filter(n=>n!=id):[id,...saves]
try{localStorage.atlasSaved=JSON.stringify(saves)}catch{}
document.querySelectorAll('[data-save="'+id+'"]').forEach(el=>{el.classList.toggle('marked',saves.includes(id));el.setAttribute('aria-label',(saves.includes(id)?'Unsave ':'Save ')+D[id].name)})
}else if(a.cat!=null){cat=+a.cat;menu.innerHTML='';draw()}
else if(a.route!=null){route=+a.route;openPanel(routes[route][2][0])}
else if(a.panel){route=null;openPanel(a.panel)}
else if(a.id!=null){
let id=+a.id
if(results.contains(b)){results.innerHTML='';q.blur();q.value='';if(!visible.includes(D[id])){cat=-1;active="";draw();saveFilter()}if(!listing)center(D[id])}
openPanel(id)
}})
window.addEventListener('storage',e=>{if(e.key!=='atlasSaved')return;saves=JSON.parse(e.newValue||'[]');document.querySelectorAll('[data-save]').forEach(el=>{const id=+el.dataset.save;el.classList.toggle('marked',saves.includes(id));el.setAttribute('aria-label',(saves.includes(id)?'Unsave ':'Save ')+D[id].name)});if(current==='saved')openPanel('saved',true)})
function deep(){
 if(location.hash.startsWith('#tag=')){
  let term=new URLSearchParams(location.hash.slice(1)).get('tag')
  if(counts.has(term))filterBy(term)
  return
 }
 let d=D.find(d=>d.slug==location.hash.slice(1))
 if(d){if(!visible.includes(d))filterBy('');center(d,1,false);openPanel(d.id)}
}
window.onhashchange=deep
D=window.atlasData
for(let d of D){
 for(let t of d.facets)counts.set(t,(counts.get(t)||0)+1)
 d.fields=[d.name,d.tags+' '+d.facets.join(' '),d.desc,cats[d.c],d.detail+' '+d.example+' '+d.prompt+' '+(d.title||'')].map(norm)
}
allTags=[...counts.keys()].sort((a,b)=>a.localeCompare(b))
view(false);draw();deep()
