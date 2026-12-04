(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const offlineCopy = '<!doctype html>\n' + document.documentElement.outerHTML;
  const DURATION = 60000, PAGE_SIZE = 40;
  const SAMPLE = 'rgbrgbrgbr\n?rv\no??v???y\n??bg?v??\n??b?????\n???';
  const audio = new StationAudio();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let scene;
  try { scene = new PrinterScene($('printer')); }
  catch { $('cameraText').textContent = '3D VIEW UNAVAILABLE'; }
  let state = 'idle', rows = [], total = 0, started = 0, completed = 0, fileName = '';
  let generation = 0, worker = null, raf = 0, deadline = 0, page = 0, lastSecond = -1, lastFrame = 0, testSerial = 0;
  const busy = () => state === 'printing' || state === 'reading';
  const fmt = number => number.toLocaleString('en-US');
  const time = seconds => String(Math.floor(seconds/60)).padStart(2,'0') + ':' + String(seconds%60).padStart(2,'0');
  function announce(message) { $('announce').textContent = message; }
  function status(kind, message) {
    $('logTime').textContent = new Date().toLocaleTimeString('en-GB',{hour12:false});
    $('logState').textContent = kind; $('logText').textContent = message;
  }
  function say(message) {
    audio.say(message, () => { $('voice').title = 'Speech playback unavailable. Check installed voices or browser permissions.'; });
  }
  function transport(level, seconds) {
    const percent = Math.min(100, level*100);
    $('meter').firstElementChild.style.width = percent + '%';
    $('meter').setAttribute('aria-valuenow', String(Math.floor(percent)));
    $('clock').textContent = time(seconds) + ' / 01:00';
  }
  const masks = ['1111110','0110000','1101101','1111001','0110011','1011011','1011111','1110000','1111111','1111011'];
  const shapes = ['4,1 19,1 21,3 18,5 5,5 2,3','20,4 22,5 21,15 19,17 17,15 18,7','19,18 21,20 20,30 18,33 16,30 17,21','3,32 16,32 18,34 16,36 2,36 0,34','2,19 4,21 3,29 1,33 0,30 0,22','4,4 6,7 5,14 3,17 1,15 2,7','5,16 17,16 19,18 16,20 4,20 2,18'];
  let lastCount = -1;
  function counter(number) {
    if (lastCount === number) return;
    lastCount = number;
    $('total').textContent = String(number);
    const digits = String(number).padStart(6,'0');
    $('digits').innerHTML = [...digits].map(digit => '<svg viewBox="0 0 23 37">' + shapes.map((points,i) => '<polygon points="' + points + '" class="' + (masks[Number(digit)][i]==='1'?'dot-on':'dot-off') + '"/>').join('') + '</svg>').join('');
  }
  function controls() {
    const active = busy();
    if(state!=='printing')$('enableAudio').hidden=true;
    $('browse').disabled = active; $('sample').disabled = active; $('stop').hidden = !active;
    $('copy').hidden = $('receipt').hidden = state !== 'complete';
    $('dropTitle').textContent = active ? (state === 'reading' ? 'Reading manifest' : 'Manifest loaded') : 'Drop a barcode file';
    $('dropHint').hidden = active;
    $('stateText').textContent = ({idle:'Standby',reading:'Reading file',printing:'Printing',complete:'Job complete',error:'Input error',cancelled:'Cancelled'})[state];
    $('stateLight').className = 'state-light ' + (active ? 'busy' : state);
  }
  function stopTimers() {
    cancelAnimationFrame(raf); clearTimeout(deadline);
    if (worker) { worker.terminate(); worker = null; }
    audio.stop();
  }
  function clearJob() {
    stopTimers(); lastSecond=-1; lastFrame=0; completed=0; total=0; rows=[];
    counter(0); transport(0,0);
    scene?.update({progress:0,printing:false,rows,completed:0,total:0});
  }
  function showError(message) {
    clearJob(); state='error'; controls();
    $('jobDetail').textContent = message;
    status('ERROR',message); announce(message);
  }
  function finish() {
    if (state!=='printing') return;
    stopTimers(); state='complete'; completed=rows.length;
    counter(total); transport(1,60); controls();
    scene?.update({progress:1,printing:false,completed,rows,total});
    $('jobDetail').textContent = fmt(completed) + ' of ' + fmt(completed) + ' barcodes printed.';
    const message = fmt(total) + ' instructions required for ' + fmt(completed) + ' barcodes.';
    status('DONE',message); announce(message); say('Print job complete. ' + message);
  }
  function tick() {
    if (state!=='printing') return;
    const now=performance.now(), elapsed=Math.max(0,now-started), progress=Math.min(1,elapsed/DURATION);
    if (progress>=1) { finish(); return; }
    const current=Math.floor(progress*rows.length), seconds=Math.floor(elapsed/1000);
    if (seconds!==lastSecond || current!==completed) {
      if (current!==completed) counter(current ? rows[current-1].subtotal : 0);
      completed=current; lastSecond=seconds; transport(progress,seconds);
      $('jobDetail').textContent=fmt(current)+' of '+fmt(rows.length)+' barcodes printed.';
      const row=rows[current];
      const preview=row.pattern.length>20?row.pattern.slice(0,20)+'…':row.pattern;
      $('logText').textContent='Line '+row.line+' / '+fmt(rows.length)+' · '+preview+' · '+fmt(row.cost)+' instruction'+(row.cost===1?'':'s');
    }
    if (now-lastFrame >= (reduced.matches ? 200 : 1000/45)) {
      scene?.update({progress,printing:true,rows,completed,total});
      lastFrame=now;
    }
    raf=requestAnimationFrame(tick);
  }
  function begin(result) {
    rows=result.rows; total=result.total;
    state='printing'; started=performance.now(); controls(); status('PRINT',fileName);
    audio.start();
    setTimeout(() => {
      $('enableAudio').hidden=!(state==='printing' && audio.enabled && audio.context?.state!=='running');
    },400);
    say('Manifest loaded. Printing '+rows.length+' barcode'+(rows.length===1?'':'s')+'.');
    announce('Printing '+fileName+'. '+rows.length+' barcodes in one minute.');
    deadline=setTimeout(finish,DURATION); tick();
  }
  function analyze(input,token) {
    const fallback=()=>{if(token!==generation)return;try{begin(solveManifest(input));}catch(e){showError(e.message);}};
    const bootstrap="\nself.onmessage = event => { try { self.postMessage({result:solveManifest(event.data)}); } catch(error) { self.postMessage({error:error.message}); } };";
    let url;
    try {
      url=URL.createObjectURL(new Blob([$('solver-source').textContent,bootstrap],{type:'text/javascript'}));
      worker=new Worker(url);
      worker.onmessage=event=>{
        if(token!==generation)return;
        worker.terminate();worker=null;
        if(event.data.error) showError(event.data.error); else begin(event.data.result);
      };
      worker.onerror=event=>{
        event.preventDefault();
        if(token!==generation)return;
        worker?.terminate();worker=null;fallback();
      };
      worker.postMessage(input);
    } catch {worker?.terminate();worker=null;fallback();}
    finally {if(url)URL.revokeObjectURL(url);}
  }
  function unlock() {
    const task=audio.unlock();
    task.then(()=>{
      if(audio.context?.state==='running')$('enableAudio').hidden=true;
      if(state==='printing' && audio.enabled && !audio.drive){
        const elapsed=(performance.now()-started)/1000;
        audio.start(elapsed,60-elapsed);
      }
    }).catch(()=>{ $('sound').title='Sound suspended. Click Sound off and on to resume.'; });
    return task;
  }
  async function loadJob(file, sample=false) {
    if (busy()) return;
    const token=++generation; ++testSerial;
    unlock(); clearJob(); state='reading';fileName=sample?'sample.txt':file.name;controls();
    $('jobDetail').textContent=fileName; status('READ',fileName);announce('Reading '+fileName);
    try {
      const input=sample?SAMPLE:await file.text();
      if(token===generation)analyze(input,token);
    } catch {if(token===generation)showError('Could not read the file. Choose a readable plain-text manifest.');}
  }
  $('browse').onclick=()=>{unlock();$('inputFile').click();};
  $('inputFile').onchange=()=>{const file=$('inputFile').files[0];$('inputFile').value='';if(file)loadJob(file);};
  $('sample').onclick=()=>loadJob(null,true);
  let dragDepth=0;
  const fileDrag=event=>Array.from(event.dataTransfer?.types||[]).includes('Files');
  function dragHighlight(on){document.body.classList.toggle('dragging',on);if(!busy())$('dropTitle').textContent=on?'Release to print':'Drop a barcode file';}
  window.addEventListener('dragenter',e=>{if(fileDrag(e)){e.preventDefault();dragDepth++;dragHighlight(!busy());}});
  window.addEventListener('dragleave',e=>{if(fileDrag(e)){dragDepth=Math.max(0,dragDepth-1);if(!dragDepth)dragHighlight(false);}});
  window.addEventListener('dragover',e=>{if(fileDrag(e)){e.preventDefault();e.dataTransfer.dropEffect=busy()?'none':'copy';}});
  window.addEventListener('drop',e=>{
    if(!fileDrag(e))return;e.preventDefault();dragDepth=0;dragHighlight(false);
    if(busy()){announce('Cancel the current job before loading another file.');return;}
    if(e.dataTransfer.files.length!==1){showError('Drop one barcode manifest at a time.');return;}
    loadJob(e.dataTransfer.files[0]);
  });
  $('stop').onclick=()=>{
    ++generation;clearJob();state='cancelled';controls();
    $('jobDetail').textContent='Ready for another manifest.';status('STOP','Print job cancelled.');announce('Job cancelled.');
    if(window.speechSynthesis)speechSynthesis.cancel();
  };
  $('enableAudio').onclick=()=>{unlock();};
  if(!(window.AudioContext || window.webkitAudioContext)){
    audio.enabled=false;$('sound').disabled=true;$('sound').setAttribute('aria-pressed','false');$('sound').title='Web Audio unavailable on this device';
  }
  $('sound').onclick=()=>{
    audio.enabled=!audio.enabled;
    $('sound').setAttribute('aria-pressed',String(audio.enabled));
    if(audio.enabled)unlock();else {audio.stop();$('enableAudio').hidden=true;}
  };
  $('voice').onclick=()=>{
    audio.voice=!audio.voice;$('voice').setAttribute('aria-pressed',String(audio.voice));
    if(audio.voice)say('Voice online.');else window.speechSynthesis?.cancel();
  };
  if(!window.speechSynthesis || !window.SpeechSynthesisUtterance){
    audio.voice=false;$('voice').disabled=true;$('voice').setAttribute('aria-pressed','false');$('voice').title='Speech synthesis unavailable on this device';
  }
  $('volume').oninput=()=>{const value=Number($('volume').value);audio.setVolume(value/100);$('volumeText').textContent=value+'%';};
  $('audioTest').onclick=async()=>{
    const token=++testSerial, button=$('audioTest');button.disabled=true;
    $('audioResult').textContent='Checking the synthesized signal…';
    try {
      if(audio.enabled)unlock().then(()=>{if(!busy()&&token===testSerial)audio.start(0,3.5);}).catch(()=>{});
      $('audioResult').textContent=await checkSound();
    } catch(error){$('audioResult').textContent=error.message;}
    finally{button.disabled=false;}
  };
  function cameraControls() {
    if(!scene)return;
    $('zoomLevel').textContent=Math.round(scene.zoom*100)+'%';
    $('spin').setAttribute('aria-pressed',String(scene.spinning));
    $('explode').setAttribute('aria-pressed',String(!!scene.explodeTarget));
  }
  $('zoomIn').onclick=()=>{scene?.zoomBy(1.15);cameraControls();};
  $('zoomOut').onclick=()=>{scene?.zoomBy(1/1.15);cameraControls();};
  $('spin').onclick=()=>{scene?.setSpin(!scene.spinning);cameraControls();};
  $('explode').onclick=()=>{scene?.setExploded(!scene.explodeTarget);cameraControls();};
  $('reset').onclick=()=>{scene?.reset();cameraControls();};
  for(const event of ['wheel','pointermove','keydown'])$('printer').addEventListener(event,cameraControls);
  $('manual').onclick=()=>$('guide').showModal();
  document.querySelectorAll('[data-close]').forEach(btn=>btn.onclick=()=>btn.closest('dialog').close());
  document.querySelectorAll('dialog').forEach(dialog=>dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const box=dialog.getBoundingClientRect();if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)dialog.close();}));
  function saveFile(parts,name,type){
    const url=URL.createObjectURL(new Blob(parts,{type}));
    const link=document.createElement('a');link.href=url;link.download=name;document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  $('save').onclick=()=>saveFile([offlineCopy],'perilous-pier.html','text/html;charset=utf-8');
  $('copy').onclick=async()=>{
    try{await navigator.clipboard.writeText(String(total));status('DONE','Copied '+fmt(total)+' instructions to the clipboard.');}
    catch{status('DONE','Final total: '+total+'. Open View output to select or save it.');}
  };
  function showPage(){
    const count=Math.ceil(rows.length/PAGE_SIZE), start=page*PAGE_SIZE;
    $('receiptSummary').textContent=fileName+' · '+fmt(rows.length)+' barcodes · '+fmt(total)+' instructions';
    $('records').replaceChildren(...rows.slice(start,start+PAGE_SIZE).map(row=>{
      const tr=document.createElement('tr');
      for(const value of [row.line,row.source,row.pattern,row.cost]){
        const td=document.createElement('td');td.textContent=String(value);tr.append(td);
      }
      return tr;
    }));
    $('prev').disabled=page===0;$('next').disabled=page+1>=count;$('pageNum').textContent=(page+1)+' / '+count;
  }
  $('receipt').onclick=()=>{page=0;showPage();$('output').showModal();};
  $('prev').onclick=()=>{if(page>0)page--;showPage();};
  $('next').onclick=()=>{if((page+1)*PAGE_SIZE<rows.length)page++;showPage();};
  $('download').onclick=()=>{
    const parts=['PIERWORKS / MX-04\n'+fileName+'\n'+rows.length+' barcodes / '+total+' instructions\n\nLine\tInput\tInstructions\tCost\tPrinted barcode\n'];
    for(const row of rows){
      const printed=row.pattern.repeat(Math.ceil(row.source.length/row.cost)).slice(0,row.source.length);
      parts.push([row.line,row.source,row.pattern,row.cost,printed].join('\t')+'\n');
    }
    saveFile(parts,fileName.replace(/\.[^.]*$/,'')+'-printout.txt','text/plain;charset=utf-8');
  };
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden && state==='printing'){
      cancelAnimationFrame(raf);tick();
      if(state==='printing' && audio.enabled && audio.context?.state==='suspended')unlock();
    }
  });
  counter(0);controls();status('READY','Printer online. Awaiting input manifest.');
})();
