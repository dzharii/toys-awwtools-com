const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { test } = require('node:test');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const project = path.resolve(__dirname, '..');
const base = 'http://source-folio.test/project/';
const retained = 'marker underline warning strike large added removed breakpoint spotlight scan pulse draw march smell poop bug slow debt dead idea manicule big-arrow viewfinder pencil-circle coupon ribbon bulbs radar confetti orbit sparkle fire'.split(' ');
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.woff':'font/woff' };

async function openProject(browser, url = '?id=signals', options = {}, source = null) {
  const context = await browser.newContext({ permissions:['clipboard-read','clipboard-write'], ...options });
  await context.route(base + '**', async route => {
    const file = decodeURIComponent(new URL(route.request().url()).pathname.slice('/project/'.length)) || 'index.html';
    if(file==='shared/signals.js' && source!==null) {
      await route.fulfill({contentType:'text/plain',body:source});return;
    }
    try {
      await route.fulfill({ contentType:types[path.extname(file)] || 'text/plain', body:await fs.readFile(path.join(project,file)) });
    } catch {
      await route.fulfill({ status:404, body:'Not found' });
    }
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base + url);
  if(!url.startsWith('guide'))await page.waitForFunction(()=>document.querySelector('#editor').contentEditable==='true');
  return {context,page,errors};
}

test('one editable reader preserves every migrated source, syntax and sharing', async () => {
  const browser = await chromium.launch();
  try {
    const {page,errors} = await openProject(browser);
    const baseline = JSON.parse(await fs.readFile(path.join(__dirname,'fixtures/clean-source.json'),'utf8'));
    for(const file of Object.keys(baseline))baseline[file]=baseline[file].split('\n').map(line=>line.trimEnd()).join('\n').replace(/\n+$/,'\n');
    const entries = await page.evaluate(()=>parseManifest('signals signals.js\ntrick trick.c\nevents async-events.ts\nflow-story flow-story.js\naoc-day04 advent-of-code-2026-day04.c\ncompare compare.c\nAnnotations_example annday03.js'));
    const requests = [];
    page.on('request',request=>requests.push(request.url()));
    for(const entry of entries) {
      await page.goto(base+'?id='+entry.id+'&view=guided');
      await page.waitForFunction(file=>document.querySelector('#status-file').textContent===file,entry.file);
      assert.equal(await page.evaluate(modelText), baseline[entry.file]);
      assert.equal(await page.locator('#editor').getAttribute('contenteditable'),'true');
      assert.equal(await page.locator('#folio-overlays,#view-mode,[data-layer],.folio-folded-line,.folio-note-card').count(),0);
      assert.ok(await page.locator('#editor').evaluate(node=>parseFloat(getComputedStyle(node).paddingRight)<parseFloat(getComputedStyle(node).fontSize)));
    }
    assert.equal(requests.some(url=>url.endsWith('.folio.json')),false);
    await page.goto(base+'?id=signals&view=clean&profile=monochrome');
    await page.waitForFunction(()=>document.querySelector('#status-file').textContent==='signals.js');
    assert.equal(await page.locator('.annotation').count(),0);
    assert.equal(await page.locator('.keyword').first().evaluate(node=>getComputedStyle(node).fontWeight),'700');
    assert.equal(await page.locator('.comment').first().evaluate(node=>getComputedStyle(node).color),'rgb(162, 173, 112)');
    const markerStyle=await page.evaluate(()=>{
      const fixture=document.createElement('div');document.querySelector('#editor').append(fixture);
      renderBuffer(fixture,'// TODO: keep the baseline',[],'probe.js');
      const node=fixture.querySelector('.comment-marker');
      const result={color:getComputedStyle(node).color,weight:getComputedStyle(node).fontWeight};
      fixture.remove();return result;
    });
    assert.deepEqual(markerStyle,{color:'rgb(229, 196, 110)',weight:'700'});
    await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.testClipboard=text;}}}));
    await page.locator('#share').click();
    assert.equal(await page.evaluate(()=>window.testClipboard),base+'?id=signals');
    await page.locator('#copy').click();
    assert.equal(await page.evaluate(()=>window.testClipboard),baseline['signals.js']);
    await page.locator('#editor').press('ControlOrMeta+End');
    await page.keyboard.insertText('// local edit');
    assert.equal(await page.locator('#modified').textContent(),'Modified');
    await page.locator('#editor').press('ControlOrMeta+z');
    assert.equal(await page.locator('#modified').textContent(),'');
    assert.equal(await page.evaluate(modelText),baseline['signals.js']);
    for(const width of [1280,1024,390]) {
      await page.setViewportSize({width,height:812});
      assert.equal(await page.locator('#editor .line').evaluateAll(rows=>rows.some(row=>row.inert || row.getAttribute('aria-hidden')==='true' || parseFloat(row.style.paddingBottom)>0)),false);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      const sourceInk=await page.locator('#editor').evaluate(node=>getComputedStyle(node).color);
      assert.equal(sourceInk,'rgb(217, 217, 217)');
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
});

// DOM line wrappers intentionally omit newline text nodes.
function modelText() {
  return [...document.querySelector('#editor').children].map(row=>row.textContent).join('\n');
}

test('horizontal scrolling keeps source ink behind the opaque line-number gutter',async()=>{
  const browser=await chromium.launch();
  try {
    const {page,errors}=await openProject(browser,'?id=signals',{viewport:{width:390,height:844},reducedMotion:'reduce'},'const value = '+ 'identifier + '.repeat(40)+'0;\n');
    await page.evaluate(()=>document.fonts.ready);
    await page.locator('#viewport').evaluate(node=>node.scrollLeft=200);
    await page.waitForFunction(()=>document.querySelector('#viewport').scrollLeft===200);
    const clip=await page.locator('#editor .line').first().evaluate(row=>{
      const box=row.getBoundingClientRect();
      return {x:0,y:box.y+2,width:Math.floor(parseFloat(getComputedStyle(row,'::before').width)),height:Math.floor(box.height)-4};
    });
    const before=await page.screenshot({clip});
    await page.addStyleTag({content:'#editor .line-content{visibility:hidden}'});
    const after=await page.screenshot({clip});
    assert.ok(after.equals(before),'hiding scrolled source must not change the line-number gutter');
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
});

test('published Day 7 PowerShell renders nested annotations and exports its executable source intact',async()=>{
  const browser=await chromium.launch();
  try {
    const file='advent-of-code-2026-day07-part1.ps1';
    const source=await fs.readFile(path.join(project,'shared',file),'utf8');
    const {page,errors}=await openProject(browser,'?id=aoc-day07');
    const clean=await page.evaluate(source=>parseSource(source,'example.ps1').text,source);
    assert.equal(await page.evaluate(modelText),clean);
    assert.equal(await page.locator('#language').textContent(),'PowerShell');
    assert.equal(await page.locator('.fx-marker .fx-underline').textContent(),'2');
    await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.testClipboard=text;}}}));
    await page.locator('#copy').click();
    assert.equal(await page.evaluate(()=>window.testClipboard),clean);
    await page.locator('#copy-formatted').click();
    assert.equal(await page.evaluate(()=>window.testClipboard),source);
    const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#save-source').click()]);
    assert.equal(download.suggestedFilename(),file);
    assert.equal(await fs.readFile(await download.path(),'utf8'),source);
    await page.setViewportSize({width:390,height:844});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test('native long-line and page navigation reveal the caret beyond the gutter without editing source',async()=>{
  const browser=await chromium.launch();
  try {
    const {page,errors}=await openProject(browser,'?id=aoc-day07',{viewport:{width:1280,height:900},reducedMotion:'reduce'});
    const before=await page.evaluate(modelText);
    await page.locator('#editor .line[data-line="154"] .line-content').click();
    const visibleCaret=()=>page.waitForFunction(()=>{
      const caret=document.querySelector('#block'),editor=document.querySelector('#editor'),viewport=document.querySelector('#viewport');
      const box=caret.getBoundingClientRect(),view=viewport.getBoundingClientRect();
      const gutter=document.querySelector('#line-gutter').getBoundingClientRect();
      return !caret.hidden && view.left>=gutter.right-1 && box.left>=view.left-1 && box.right<=view.right+1 && box.top>=view.top-1 && box.bottom<=view.bottom+1;
    });
    await page.keyboard.press('End');await visibleCaret();
    assert.ok(await page.locator('#viewport').evaluate(node=>node.scrollLeft>0));
    for(const key of ['ArrowLeft','Home','PageDown','PageUp','ControlOrMeta+Home']) {
      await page.keyboard.press(key);await visibleCaret();
    }
    assert.equal(await page.locator('#viewport').evaluate(node=>node.scrollLeft),0);
    assert.equal(await page.locator('#position').textContent(),'Ln 1, Col 1');
    assert.equal(await page.evaluate(modelText),before);
    assert.equal(await page.locator('#modified').textContent(),'');
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

async function selectPassage(page, passage, backwards=false) {
  await page.locator('#editor').focus();
  await page.evaluate(({passage,backwards})=>{
    const editor=document.querySelector('#editor'), rows=[...editor.children];
    const text=rows.map(row=>row.textContent).join('\n'), from=text.indexOf(passage);
    if(from<0)throw Error('Missing selection passage: '+passage);
    const point=position=>{
      let start=0;
      for(const row of rows) {
        if(position<=start+row.textContent.length) {
          let left=position-start;
          const walker=document.createTreeWalker(row,NodeFilter.SHOW_TEXT);
          while(walker.nextNode()) {
            if(left<=walker.currentNode.length)return [walker.currentNode,left];
            left-=walker.currentNode.length;
          }
          return [row.firstChild,0];
        }
        start+=row.textContent.length+1;
      }
    };
    const a=point(from),b=point(from+passage.length);
    getSelection().setBaseAndExtent(...(backwards?b:a),...(backwards?a:b));
  },{passage,backwards});
  await page.waitForFunction(()=>!document.querySelector('#add-comment').disabled);
}

async function addSideComment(page,passage,text) {
  await selectPassage(page,passage);
  await page.locator('#add-comment').click();
  await page.locator('#comment-text').fill(text);
  await page.getByRole('button',{name:'Save comment',exact:true}).click();
  await page.waitForFunction(()=>!document.querySelector('#comment-dialog').open);
}

test('side comments support arbitrary words, edit/delete history, clean copy and saved-source reopening',async()=>{
  const browser=await chromium.launch();
  const source='const alpha = "beta";\nconst result = alpha;\n';
  try {
    const {page,errors}=await openProject(browser,'?id=signals',{},source);
    await addSideComment(page,'lpha','A comment inside an identifier.');
    await addSideComment(page,'eta','A comment inside a string.\n'+'Extra explanation. '.repeat(30));
    assert.equal(await page.locator('#comment-plane .side-comment').count(),2);
    assert.equal(await page.evaluate(modelText),source);
    assert.equal(await page.locator('#modified').textContent(),'Modified');
    const boxes=await page.locator('.side-comment').evaluateAll(nodes=>nodes.map(node=>{const box=node.getBoundingClientRect();return {top:box.top,bottom:box.bottom};}));
    assert.ok(boxes[1].top>=boxes[0].bottom+10);
    await page.locator('[data-comment-id="c1"] [data-note-action="edit"]').click();
    await page.locator('#comment-text').fill('Revised explanation <img src=x onerror=alert(1)>');
    await page.getByRole('button',{name:'Save comment',exact:true}).click();
    assert.equal(await page.locator('.side-comment img').count(),0);
    assert.match(await page.locator('.side-comment').first().textContent(),/Revised explanation/);
    await page.locator('[data-comment-id="c2"] [data-note-action="delete"]').click();
    assert.equal(await page.locator('.side-comment').count(),1);
    await page.locator('#undo').click();
    assert.equal(await page.locator('.side-comment').count(),2);
    await page.locator('#redo').click();
    assert.equal(await page.locator('.side-comment').count(),1);
    await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.testClipboard=text;}}}));
    await page.locator('#copy').click();
    assert.equal(await page.evaluate(()=>window.testClipboard),source);
    const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#save-source').click()]);
    const saved=await fs.readFile(await download.path(),'utf8');
    assert.match(saved,/<folio-comments>/);
    assert.equal(await page.locator('#modified').textContent(),'');
    await page.locator('#new-document').click();
    await page.locator('#new-filename').fill('reopened.js');
    await page.locator('#new-source').fill(saved);
    await page.locator('#import-formatting').check();
    await page.getByRole('button',{name:'Create document',exact:true}).click();
    assert.equal(await page.locator('.side-comment').count(),1);
    assert.equal(await page.evaluate(modelText),source);
    await selectPassage(page,'alpha');
    await page.keyboard.press('Backspace');
    assert.equal(await page.locator('.side-comment').count(),0);
    await page.keyboard.press('ControlOrMeta+z');
    assert.equal(await page.locator('.side-comment').count(),1);
    await page.locator('#edit-mode').selectOption('view');
    assert.equal(await page.locator('#add-comment').isDisabled(),true);
    assert.equal(await page.locator('[data-note-action="edit"]').isDisabled(),true);
    await page.locator('#edit-mode').selectOption('edit');
    await page.locator('#editor').focus();
    await page.keyboard.press('ControlOrMeta+End');
    await page.keyboard.type('/*');
    await page.locator('[data-note-action="delete"]').click();
    assert.equal(await page.locator('.side-comment').count(),0,'deletion remains possible while source contains an unfinished comment');
    await page.locator('#undo').click();
    assert.equal(await page.locator('.side-comment').count(),1);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test('word wrap, independent gutter and narrow-screen comment panning preserve code and anchor alignment',async()=>{
  const browser=await chromium.launch();
  const source='const alpha = "'+'longText '.repeat(35)+'";\n'+Array.from({length:80},(_,i)=>'const section'+i+' = '+i+';').join('\n');
  try {
    const {page,errors}=await openProject(browser,'?id=signals',{viewport:{width:1440,height:900},reducedMotion:'reduce'},source);
    await addSideComment(page,'alpha','First explanation.');
    await addSideComment(page,'section50','Later explanation.');
    await addSideComment(page,'section79','Detailed boundary case. '.repeat(60));
    await page.locator('#viewport').evaluate(node=>node.scrollTop=node.scrollHeight);
    await page.waitForFunction(()=>{
      const card=document.querySelector('#comment-plane').lastElementChild.getBoundingClientRect();
      const rail=document.querySelector('#comment-rail').getBoundingClientRect();
      return card.bottom<=rail.bottom+1 && card.bottom>rail.top+24;
    });
    assert.equal(await page.locator('#workspace-track').evaluate(node=>node.scrollWidth>node.clientWidth),false);
    await page.locator('#word-wrap').check();
    await page.waitForFunction(()=>document.querySelector('#viewport').scrollWidth<=document.querySelector('#viewport').clientWidth+1);
    assert.ok((await page.locator('#editor .line').first().boundingBox()).height>40);
    assert.equal(await page.evaluate(modelText),source);
    await page.locator('#editor .line').first().locator('.line-content').click();
    await page.keyboard.press('End');
    await page.waitForFunction(()=>{
      const caret=document.querySelector('#block'),box=caret.getBoundingClientRect();
      const viewport=document.querySelector('#viewport').getBoundingClientRect();
      return !caret.hidden && box.top>=viewport.top && box.bottom<=viewport.bottom+1 && box.height<40;
    });
    await page.locator('#editor .line[data-line="52"] .line-content').click();
    await page.keyboard.press('End');
    await page.waitForFunction(()=>{
      const row=document.querySelector('#editor [data-line="52"]').getBoundingClientRect();
      const number=document.querySelector('#gutter-lines').children[51].getBoundingClientRect();
      return Math.abs(row.top-number.top)<1;
    });
    await page.setViewportSize({width:390,height:844});
    await page.waitForFunction(()=>document.querySelector('#workspace-track').scrollWidth>document.querySelector('#workspace-track').clientWidth);
    assert.ok(await page.locator('#viewport').evaluate(node=>node.clientWidth>=document.querySelector('#workspace-track').clientWidth-1));
    const gutter=await page.locator('#line-gutter').boundingBox();
    await page.locator('#workspace-track').evaluate(node=>node.scrollLeft=node.scrollWidth);
    assert.equal((await page.locator('#line-gutter').boundingBox()).x,gutter.x);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    await page.locator('#view-toggle').click();
    await page.locator('#show-comments').uncheck();
    assert.equal(await page.locator('#comment-rail').isHidden(),true);
    assert.equal(await page.evaluate(modelText),source);
    await page.locator('#view-toggle').click();
    await page.locator('#word-wrap').uncheck();
    await page.locator('#viewport').evaluate(node=>node.scrollLeft=200);
    assert.equal((await page.locator('#line-gutter').boundingBox()).x,gutter.x);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test('native scrollbars keep overflowing source, final comments and short-screen settings reachable',async()=>{
  const browser=await chromium.launch({ignoreDefaultArgs:['--hide-scrollbars']});
  const source='const alpha = "'+'longText '.repeat(60)+'";\n'+Array.from({length:80},(_,i)=>'const section'+i+' = '+i+';').join('\n');
  try {
    const {page,errors}=await openProject(browser,'?id=signals',{viewport:{width:900,height:600},reducedMotion:'reduce'},source);
    await addSideComment(page,'section79','Final explanation. '.repeat(90));
    for(const selector of ['#viewport','#workspace-track','#comment-rail']) {
      assert.equal(await page.locator(selector).evaluate(node=>getComputedStyle(node).scrollbarWidth),'auto');
    }
    assert.ok(await page.locator('#viewport').evaluate(node=>node.scrollWidth>node.clientWidth && node.scrollHeight>node.clientHeight));
    assert.ok(await page.locator('#viewport').evaluate(node=>node.offsetHeight>node.clientHeight),'exercise a horizontal scrollbar that reserves layout space');
    assert.ok(await page.locator('#workspace-track').evaluate(node=>node.scrollWidth>node.clientWidth));
    await page.waitForFunction(()=>{
      const code=document.querySelector('#viewport'),rail=document.querySelector('#comment-rail');
      return Math.abs((code.scrollHeight-code.clientHeight)-(rail.scrollHeight-rail.clientHeight))<2;
    });
    await page.locator('#viewport').evaluate(node=>node.scrollTop=node.scrollHeight);
    await page.waitForFunction(()=>{
      const code=document.querySelector('#viewport'),rail=document.querySelector('#comment-rail');
      return Math.abs(code.scrollTop-rail.scrollTop)<1 &&
        document.querySelector('.side-comment').getBoundingClientRect().bottom<=rail.getBoundingClientRect().bottom;
    });
    await page.setViewportSize({width:390,height:260});
    await page.locator('#view-toggle').click();
    await page.locator('#customize-profile').click();
    assert.ok(await page.locator('#view-panel').evaluate(node=>{
      const style=getComputedStyle(node),box=node.getBoundingClientRect();
      return style.overflowX==='auto' && style.overflowY==='auto' && style.scrollbarWidth==='auto' &&
        node.scrollHeight>node.clientHeight && box.top>=0 && box.bottom<=innerHeight;
    }));
    await page.locator('#reset-view').scrollIntoViewIfNeeded();
    assert.ok(await page.locator('#reset-view').evaluate(node=>{
      const box=node.getBoundingClientRect(),panel=document.querySelector('#view-panel').getBoundingClientRect();
      return box.top>=panel.top && box.bottom<=panel.bottom;
    }));
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test('inline formatting preserves selection, nests, clears locally and supports undo',async()=>{
  const browser=await chromium.launch();
  const source='const result = calculate(input);\nconst other = result;\n';
  try {
    const {page,errors}=await openProject(browser,'?id=signals',{},source);
    await selectPassage(page,'calculate(input)',true);
    await page.locator('#selection-tools').click();
    assert.equal(await page.locator('#effect-query').evaluate(node=>document.activeElement===node),true);
    assert.equal(await page.locator('#effect-options [role=option]').first().getAttribute('data-effect'),'clear');
    await page.locator('#effect-query').fill('highlight');
    assert.equal(await page.locator('[data-effect=marker] .effect-sample').textContent(),'calculate(input)');
    assert.ok(await page.locator('.selection-mark').count()>0);
    assert.equal(await page.evaluate(modelText),source,'previews never change source');
    await page.locator('[data-effect=marker]').click();
    assert.equal(await page.locator('#modified').textContent(),'Modified');
    assert.equal(await page.evaluate(()=>getSelection().toString()),'calculate(input)');
    assert.equal(await page.locator('#editor .fx-marker').textContent(),'calculate(input)');
    await selectPassage(page,'input');
    await page.locator('#format-selection').click();
    await page.locator('#effect-query').fill('underline');
    await page.locator('[data-effect=underline]').click();
    assert.equal(await page.locator('#editor .fx-marker .fx-underline').textContent(),'input');
    await selectPassage(page,'input');
    await page.locator('#format-selection').click();
    await page.locator('[data-effect=clear]').click();
    assert.equal(await page.locator('#editor .fx-underline').count(),0);
    assert.deepEqual(await page.locator('#editor .fx-marker').allTextContents(),['calculate(',')']);
    await page.locator('#undo').click();
    assert.equal(await page.locator('#editor .fx-marker .fx-underline').textContent(),'input');
    await page.locator('#undo').click();
    await page.locator('#undo').click();
    assert.equal(await page.locator('#modified').textContent(),'');
    assert.equal(await page.locator('#editor .annotation').count(),0);
    await page.locator('#redo').click();
    assert.equal(await page.locator('#editor .fx-marker').textContent(),'calculate(input)');
    assert.equal(await page.evaluate(modelText),source);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test('View mode blocks every mutation path but retains copying, downloads and local edits',async()=>{
  const browser=await chromium.launch();
  const source='const value = 42;\n';
  try {
    const {page,errors}=await openProject(browser,'?id=signals',{},source);
    await page.locator('#editor').press('ControlOrMeta+End');
    await page.keyboard.insertText('// local\n');
    const edited=await page.evaluate(modelText);
    await page.locator('#edit-mode').selectOption('view');
    assert.equal(await page.locator('#editor').getAttribute('aria-readonly'),'true');
    assert.equal(await page.locator('#undo').isDisabled(),true);
    await page.locator('#editor').focus();
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.press('ControlOrMeta+z');
    await page.keyboard.press('Backspace');
    await page.keyboard.insertText('blocked');
    const copied=await page.locator('#editor').evaluate(node=>{
      const data=new DataTransfer();data.setData('text/plain','pasted');
      node.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:data}));
      const cut=new DataTransfer();
      node.dispatchEvent(new ClipboardEvent('cut',{bubbles:true,cancelable:true,clipboardData:cut}));
      node.dispatchEvent(new InputEvent('beforeinput',{bubbles:true,cancelable:true,inputType:'insertText',data:'blocked'}));
      return cut.getData('text/plain');
    });
    assert.equal(copied,edited);
    assert.equal(await page.evaluate(modelText),edited);
    assert.equal(await page.locator('#selection-tools').isVisible(),false);
    assert.equal(await page.locator('#format-selection').isDisabled(),true);
    await page.locator('#edit-mode').selectOption('edit');
    assert.equal(await page.locator('#editor').getAttribute('contenteditable'),'true');
    await page.locator('#undo').click();
    assert.equal(await page.evaluate(modelText),source);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

async function checkRefresh(page,blocked,text) {
  const dialogs=[];
  const handle=async dialog=>{dialogs.push(dialog.type());await dialog.dismiss();};
  page.on('dialog',handle);
  try {
    const outcome=page.waitForEvent(blocked?'dialog':'load',{timeout:5000});
    await Promise.all([outcome,page.evaluate(()=>location.reload())]);
    assert.deepEqual(dialogs,blocked?['beforeunload']:[]);
    await page.waitForFunction(()=>document.querySelector('#editor').contentEditable==='true');
    assert.equal(await page.evaluate(modelText),text);
  }finally{page.off('dialog',handle);}
}

test('refresh protection follows actual text differences, manual reverts, history and the latest download',async()=>{
  const browser=await chromium.launch();
  const source='const alpha = 1;\n',edited=source+'!';
  try {
    const {page,errors}=await openProject(browser,'?id=signals',{},source);
    await selectPassage(page,'alpha');
    await page.keyboard.insertText('alpha');
    assert.equal(await page.locator('#modified').textContent(),'');
    await page.locator('#word-wrap').check();
    await checkRefresh(page,false,source);
    await page.locator('#editor').click();
    await page.keyboard.press('ControlOrMeta+End');
    await page.keyboard.insertText('!');
    await checkRefresh(page,true,edited);
    await page.locator('#editor').press('Backspace');
    assert.equal(await page.locator('#modified').textContent(),'');
    await checkRefresh(page,false,source);
    await page.locator('#editor').click();
    await page.keyboard.press('ControlOrMeta+End');
    await page.keyboard.insertText('!');
    await page.locator('#undo').click();
    assert.equal(await page.locator('#modified').textContent(),'');
    await page.locator('#redo').click();
    await checkRefresh(page,true,edited);
    await Promise.all([page.waitForEvent('download'),page.locator('#save-source').click()]);
    assert.equal(await page.locator('#modified').textContent(),'');
    await page.locator('#undo').click();
    await checkRefresh(page,true,source);
    await page.locator('#redo').click();
    await checkRefresh(page,false,source);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test('refresh protection includes formatting-only and comment-only changes but not reader preferences',async()=>{
  const browser=await chromium.launch();
  const source='const alpha = 1;\n';
  try {
    const {page,errors}=await openProject(browser,'?id=signals',{},source);
    await selectPassage(page,'alpha');
    await page.locator('#format-selection').click();
    await page.locator('[data-effect=marker]').click();
    await checkRefresh(page,true,source);
    assert.equal(await page.locator('#editor .fx-marker').textContent(),'alpha');
    await page.locator('#undo').click();
    await checkRefresh(page,false,source);
    await addSideComment(page,'alpha','A real explanation.');
    await checkRefresh(page,true,source);
    assert.equal(await page.locator('.side-comment').count(),1);
    await page.locator('#undo').click();
    await page.locator('#word-wrap').check();
    await page.locator('#view-toggle').click();
    await page.locator('#show-formatting').uncheck();
    await page.locator('#show-comments').uncheck();
    await checkRefresh(page,false,source);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test('refresh protection covers unfinished comment and scratch drafts only while meaningful content differs',async()=>{
  const browser=await chromium.launch();
  const source='const alpha = 1;\n';
  try {
    const {page,errors}=await openProject(browser,'?id=signals',{},source);
    await selectPassage(page,'alpha');
    await page.locator('#add-comment').click();
    await checkRefresh(page,false,source);
    await selectPassage(page,'alpha');
    await page.locator('#add-comment').click();
    await page.locator('#comment-text').fill('Do not lose this unfinished explanation.');
    await checkRefresh(page,true,source);
    assert.equal(await page.locator('#comment-text').inputValue(),'Do not lose this unfinished explanation.');
    await page.locator('#comment-text').fill('');
    await checkRefresh(page,false,source);
    await page.locator('#new-document').click();
    await page.locator('#new-source').fill('const unsavedDraft = 2;');
    await checkRefresh(page,true,source);
    assert.equal(await page.locator('#new-source').inputValue(),'const unsavedDraft = 2;');
    await page.locator('#cancel-new-document-bottom').click();
    await checkRefresh(page,false,source);
    await addSideComment(page,'alpha','Existing explanation.');
    await Promise.all([page.waitForEvent('download'),page.locator('#save-source').click()]);
    await page.locator('[data-note-action="edit"]').click();
    await page.locator('#comment-text').fill('Revised draft.');
    await checkRefresh(page,true,source);
    await page.locator('#comment-text').fill('Existing explanation.');
    await checkRefresh(page,false,source);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test('refresh protection includes live IME text and clears when composition is canceled',async()=>{
  const browser=await chromium.launch();
  const source='const alpha = 1;\n',pending='\u5909\u6570\n';
  try {
    const {page,errors}=await openProject(browser,'?id=signals',{},source);
    await page.locator('#editor').click();
    await page.locator('#editor').evaluate(node=>{
      node.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));
      node.querySelector('.line-content').textContent='\u5909\u6570';
      node.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true,inputType:'insertCompositionText',data:'\u5909\u6570'}));
    });
    await checkRefresh(page,true,pending);
    await page.locator('#editor').evaluate((node,source)=>{
      node.querySelector('.line-content').textContent=source.trimEnd();
      node.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true,inputType:'insertCompositionText',data:''}));
      node.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true,data:''}));
    },source);
    await checkRefresh(page,false,source);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test('bottom status feedback never shifts source and long errors stay contained',async()=>{
  const browser=await chromium.launch();
  const source=Array.from({length:80},(_,i)=>'const item'+i+' = '+i+';').join('\n')+'\n';
  try {
    const {page,errors}=await openProject(browser,'?id=signals',{viewport:{width:1280,height:900},reducedMotion:'reduce'},source);
    await page.evaluate(()=>document.fonts.ready);
    const geometry=()=>page.locator('#viewport').evaluate(node=>{
      const box=node.getBoundingClientRect();
      return {top:box.top,height:box.height,scrollTop:node.scrollTop};
    });
    await selectPassage(page,'item15');
    await page.locator('#viewport').evaluate(node=>node.scrollTop=300);
    await page.locator('#format-selection').click();
    const before=await geometry();
    await page.locator('[data-effect=marker]').click();
    assert.equal(await page.locator('#notice').isHidden(),true,'applying an effect needs no confirmation');
    assert.deepEqual(await geometry(),before);
    await page.locator('#format-selection').click();
    await page.locator('[data-effect=clear]').click();
    assert.equal(await page.locator('#notice').isHidden(),true,'clearing an effect needs no confirmation');
    assert.deepEqual(await geometry(),before);
    await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{}}}));
    await page.locator('#copy').click();
    await page.locator('.status #notice').waitFor({state:'visible'});
    assert.deepEqual(await geometry(),before);
    await page.locator('#notice').waitFor({state:'hidden',timeout:4000});
    assert.deepEqual(await geometry(),before,'expiring feedback must not move source either');

    await page.setViewportSize({width:390,height:844});
    await page.locator('#editor').press('ControlOrMeta+End');
    await page.keyboard.insertText('/*<b>*/literal/*</b>*/');
    const beforeError=await geometry();
    await page.locator('#save-source').click();
    const message=await page.locator('.status #notice').textContent();
    assert.match(message,/Formatting cannot be exported/);
    assert.equal(await page.locator('#notice').getAttribute('title'),message);
    assert.deepEqual(await geometry(),beforeError);
    const status=await page.locator('.status-message').evaluate(node=>({
      width:node.clientWidth,overflow:node.scrollWidth>node.clientWidth,
      ellipsis:getComputedStyle(node).textOverflow,
      fits:document.documentElement.scrollWidth<=innerWidth
    }));
    assert.ok(status.width>20,'the message must remain visible beside position and Modified');
    assert.equal(status.overflow,true);
    assert.equal(status.ellipsis,'ellipsis');
    assert.equal(status.fits,true);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test('formatted copy, source drawer and immediate download preserve effects and saved baseline',async()=>{
  const browser=await chromium.launch();
  const source='const value = 42;\n';
  try {
    const {page,errors}=await openProject(browser,'?id=signals',{},source);
    await selectPassage(page,'value');
    await page.locator('#format-selection').click();
    await page.locator('[data-effect=marker]').click();
    await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>window.testClipboard=text}}));
    await page.locator('#copy-formatted').click();
    const formatted=await page.evaluate(()=>window.testClipboard);
    assert.match(formatted,/\/\*<span class="marker">\*\/value\/\*<\/span>\*\//);
    assert.equal(await page.locator('#modified').textContent(),'Modified','copying is not saving');
    await page.locator('#show-source').click();
    assert.equal(await page.locator('#formatted-source').inputValue(),formatted);
    const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#editor').press('ControlOrMeta+s')]);
    assert.equal(download.suggestedFilename(),'signals.js');
    assert.equal(await fs.readFile(await download.path(),'utf8'),formatted);
    assert.equal(await page.locator('#modified').textContent(),'');
    await page.locator('#undo').click();
    assert.equal(await page.locator('#modified').textContent(),'Modified');
    await page.locator('#redo').click();
    assert.equal(await page.locator('#modified').textContent(),'');
    await page.locator('#copy').click();
    assert.equal(await page.evaluate(()=>window.testClipboard),source);
    await page.locator('#share').click();
    assert.equal(await page.evaluate(()=>window.testClipboard),base+'?id=signals');
    assert.equal(await page.locator('#raw-source').getAttribute('href'),'./shared/signals.js');
    await page.evaluate(()=>{
      Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw Error('Denied');}}});
      document.execCommand=()=>false;
    });
    await page.locator('#copy-formatted').click();
    assert.equal(await page.locator('#formatted-source').evaluate(node=>node.value.slice(node.selectionStart,node.selectionEnd)),formatted);
    assert.match(await page.locator('#notice').textContent(),/Press Ctrl\+C/);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test('unsafe selections fail without mutation and literal marker export failures retain edits',async()=>{
  const browser=await chromium.launch();
  const source='const firstName = "hello world";\n';
  try {
    const {page,errors}=await openProject(browser,'?id=signals',{},source);
    for(const passage of ['Name','hello']) {
      await selectPassage(page,passage);
      await page.locator('#selection-warning').waitFor({state:'visible'});
      assert.equal(await page.locator('#format-selection').isDisabled(),true);
      assert.equal(await page.locator('#selection-tools').isHidden(),true);
      await page.locator('#editor').press('Alt+ArrowDown');
      await page.locator('#editor').press('ControlOrMeta+Shift+e');
      assert.equal(await page.locator('#effect-picker').isHidden(),true);
      assert.equal(await page.evaluate(modelText),source);
      assert.equal(await page.locator('#modified').textContent(),'');
      await page.locator('#editor').press('ArrowRight');
      await page.locator('#selection-warning').waitFor({state:'hidden'});
    }
    await page.locator('#editor').press('ControlOrMeta+End');
    await page.keyboard.insertText('/*<b>*/literal/*</b>*/');
    const edited=await page.evaluate(modelText);
    await page.locator('#show-source').click();
    assert.equal(await page.locator('#source-error').isVisible(),true);
    await page.locator('#save-source').click();
    assert.match(await page.locator('#notice').textContent(),/Formatting cannot be exported/);
    assert.equal(await page.locator('#modified').textContent(),'Modified');
    assert.equal(await page.evaluate(modelText),edited);
    await page.locator('#editor').press('ControlOrMeta+z');
    assert.equal(await page.locator('#source-error').isVisible(),false);
    assert.equal(await page.locator('#formatted-source').inputValue(),source);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test('Effects supports native keyboard selection, Alt+Down, search, arrows, apply and dismissal',async()=>{
  const browser=await chromium.launch();
  const source='const value = 42;\n';
  try {
    const {page,errors}=await openProject(browser,'?id=signals',{},source);
    await page.locator('#editor .line-content').first().click();
    await page.keyboard.press('Home');
    for(let i=0;i<6;i++)await page.keyboard.press('ArrowRight');
    for(let i=0;i<5;i++)await page.keyboard.press('Shift+ArrowRight');
    assert.equal(await page.evaluate(()=>getSelection().toString()),'value');
    await page.keyboard.press('Alt+ArrowDown');
    assert.equal(await page.locator('#effect-query').evaluate(node=>node===document.activeElement),true);
    await page.keyboard.type('underline');
    await page.keyboard.press('ArrowDown');
    const active=await page.locator('#effect-query').getAttribute('aria-activedescendant');
    await page.keyboard.press('Alt+ArrowDown');
    assert.equal(await page.locator('#effect-query').inputValue(),'underline');
    assert.equal(await page.locator('#effect-query').getAttribute('aria-activedescendant'),active);
    await page.keyboard.press('Alt+ArrowUp');
    assert.equal(await page.locator('#effect-picker').isHidden(),true);
    assert.equal(await page.evaluate(()=>getSelection().toString()),'value');
    assert.equal(await page.locator('#editor').evaluate(node=>node===document.activeElement),true);
    await page.keyboard.press('Shift+ArrowLeft');
    await page.locator('#selection-warning').waitFor({state:'visible'});
    await page.keyboard.press('Shift+ArrowRight');
    await page.locator('#selection-tools').waitFor({state:'visible'});
    assert.equal(await page.locator('#selection-warning').isHidden(),true);
    await page.keyboard.press('Alt+ArrowDown');
    await page.keyboard.type('underline');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('#editor .fx-underline').textContent(),'value');
    assert.equal(await page.evaluate(modelText),source);
    await page.keyboard.press('ControlOrMeta+z');
    assert.equal(await page.locator('#modified').textContent(),'');
    await page.keyboard.press('Alt+ArrowDown');
    await page.keyboard.press('Shift+Tab');
    assert.equal(await page.locator('#close-effects').evaluate(node=>node===document.activeElement),true);
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(()=>getSelection().toString()),'value');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Alt+ArrowDown');
    assert.equal(await page.locator('#effect-picker').isHidden(),true,'a collapsed caret retains native Alt-arrow behavior');
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test('invalid PowerShell selections show a quiet warning that clears when keyboard selection becomes valid',async()=>{
  const browser=await chromium.launch();
  const source='$x = [math]::Round($row[$n], 8)\n';
  try {
    const {page,errors}=await openProject(browser);
    await page.locator('#new-document').click();
    await page.locator('#new-filename').fill('round.ps1');
    await page.locator('#new-source').fill(source);
    await page.getByRole('button',{name:'Create document',exact:true}).click();
    await selectPassage(page,'oun');
    await page.locator('#selection-warning').waitFor({state:'visible'});
    assert.match(await page.locator('#selection-warning').textContent(),/complete identifier/);
    assert.equal(await page.locator('#selection-warning').getAttribute('role'),'status');
    assert.equal(await page.locator('#format-selection').isDisabled(),true);
    await page.keyboard.press('Alt+ArrowDown');
    assert.equal(await page.locator('#effect-picker').isHidden(),true);
    await page.keyboard.press('Escape');
    await page.locator('#selection-warning').waitFor({state:'hidden'});
    assert.equal(await page.locator('#editor').evaluate(node=>node===document.activeElement),true);
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    for(let i=0;i<5;i++)await page.keyboard.press('Shift+ArrowRight');
    assert.equal(await page.evaluate(()=>getSelection().toString()),'Round');
    await page.locator('#selection-tools').waitFor({state:'visible'});
    assert.equal(await page.locator('#selection-warning').isHidden(),true);
    assert.equal(await page.locator('#format-selection').isEnabled(),true);
    await page.keyboard.press('Alt+ArrowDown');
    await page.keyboard.type('marker');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('#editor .fx-marker').textContent(),'Round');
    assert.equal(await page.evaluate(modelText),source);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test('Effects preserves macOS Option-arrow navigation and never opens behind a comment dialog',async()=>{
  const browser=await chromium.launch();
  try {
    const {page,errors}=await openProject(browser,'?id=signals',{},'const value = 42;\n');
    await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=> 'MacIntel'}));
    await page.reload();
    await page.waitForFunction(()=>document.querySelector('#editor').contentEditable==='true');
    await selectPassage(page,'value');
    const native=await page.locator('#editor').evaluate(node=>node.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',altKey:true,bubbles:true,cancelable:true})));
    assert.equal(native,true);
    assert.equal(await page.locator('#effect-picker').isHidden(),true);
    await page.keyboard.press('Meta+Shift+e');
    assert.equal(await page.locator('#effect-query').evaluate(node=>node===document.activeElement),true);
    await page.keyboard.press('Escape');
    await page.locator('#add-comment').click();
    await page.locator('#comment-text').press('Meta+Shift+e');
    assert.equal(await page.locator('#effect-picker').isHidden(),true);
    assert.equal(await page.locator('#comment-dialog').evaluate(node=>node.open),true);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test('effect keyboard navigation, empty search and narrow layout preserve focus and selection',async()=>{
  const browser=await chromium.launch();
  const source='const value = 42;\n';
  try {
    const {page,errors}=await openProject(browser,'?id=signals',{viewport:{width:390,height:844}},source);
    for(const width of [1280,768,390,320]) {
      await page.setViewportSize({width,height:844});
      await selectPassage(page,'value',true);
      await page.locator('#editor').press('ControlOrMeta+Shift+e');
      const box=await page.locator('#effect-picker').boundingBox();
      assert.ok(box.x>=0 && box.x+box.width<=width && box.y>=0 && box.y+box.height<=844);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      const actionBoxes=await page.locator('#edit-mode,#format-selection,#copy-formatted,#save-source').evaluateAll(nodes=>nodes.map(node=>{const r=node.getBoundingClientRect();return {x:r.x,right:r.right};}));
      assert.ok(actionBoxes.every(box=>box.x>=0 && box.right<=width));
      await page.locator('#effect-query').fill('not-an-effect');
      assert.equal(await page.locator('#effect-options [role=option]').count(),1);
      await page.locator('#effect-query').press('Enter');
      assert.match(await page.locator('#effect-message').textContent(),/no author formatting/);
      await page.locator('#effect-query').fill('underline');
      await page.locator('#effect-query').press('ArrowDown');
      assert.equal(await page.locator('#effect-query').getAttribute('aria-activedescendant'),'effect-option-1');
      await page.locator('#effect-query').press('Escape');
      assert.equal(await page.evaluate(()=>getSelection().toString()),'value');
      assert.equal(await page.locator('#editor').evaluate(node=>node===document.activeElement),true);
      await page.locator('#editor').press('ArrowLeft');
    }
    await page.emulateMedia({reducedMotion:'reduce',forcedColors:'active'});
    await selectPassage(page,'value');
    await page.locator('#format-selection').click();
    await page.locator('#effect-query').fill('pulse');
    assert.equal(await page.locator('.effect-sample .fx-pulse').evaluate(node=>getComputedStyle(node).animationName),'none');
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test('native selection popup stays legible without covering its target and dismisses on scroll',async()=>{
  const browser=await chromium.launch();
  const source=Array.from({length:80},(_,i)=>'const item'+i+' = '+i+';').join('\n');
  try {
    const {page,errors}=await openProject(browser,'?id=signals',{viewport:{width:1280,height:900}},source);
    await page.locator('#editor .line:nth-child(11)').getByText('const',{exact:true}).dblclick();
    await page.locator('#selection-tools').click();
    assert.equal(await page.locator('#effect-selection-summary').textContent(),'5 characters \u00b7 const');
    assert.ok((await page.locator('#effect-selection-summary').boundingBox()).height>=15);
    const popup=await page.locator('#effect-picker').boundingBox();
    const selected=await page.locator('.selection-mark').first().boundingBox();
    assert.ok(popup.y+popup.height<=selected.y || popup.y>=selected.y+selected.height,'popup should not cover its selected source');
    await page.locator('#viewport').evaluate(node=>node.scrollTop=1500);
    await page.waitForFunction(()=>document.querySelector('#effect-picker').hidden);
    assert.equal(await page.locator('.selection-mark').count(),0);
    await page.locator('#format-selection').click();
    assert.equal(await page.locator('#effect-picker').isVisible(),true,'toolbar brings an offscreen selection back into view');
    await page.locator('#effect-query').press('Escape');
    await page.locator('#editor').press('ControlOrMeta+a');
    await page.locator('#editor').press('ControlOrMeta+Shift+e');
    assert.equal(await page.locator('#effect-picker').isVisible(),true,'selections larger than the viewport remain actionable');
    await page.locator('#effect-query').fill('marker');
    await page.locator('[data-effect=marker]').click();
    assert.equal(await page.evaluate(modelText),source);
    assert.equal(await page.locator('#editor .fx-marker').count(),80);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test('multiline Unicode formatting follows edits, preserves history and guards formatting-only work',async()=>{
  const browser=await chromium.launch();
  const passage='const rocket = "\ud83d\ude80";\nconst next = rocket;';
  const source=passage+'\n';
  try {
    const {page,errors}=await openProject(browser,'?id=signals',{},source);
    await page.locator('#view-toggle').click();
    await page.locator('#show-formatting').uncheck();
    await page.locator('#view-toggle').click();
    await selectPassage(page,passage,true);
    await page.locator('#format-selection').click();
    await page.locator('[data-effect=marker]').click();
    assert.equal(await page.locator('#show-formatting').isChecked(),true);
    assert.equal(await page.locator('#editor .fx-marker').count(),2);
    await page.locator('#open').click();
    await page.getByRole('option').filter({hasText:'compare.c'}).click();
    assert.equal(await page.locator('#guard').isVisible(),true,'formatting-only edits need a file-switch guard');
    await page.locator('#keep').click();
    await selectPassage(page,'rocket');
    await page.keyboard.insertText('satellite');
    await page.locator('#show-source').click();
    const exported=await page.locator('#formatted-source').inputValue();
    assert.equal(await page.evaluate(text=>parseSource(text,'signals.js').text,exported),source.replace('rocket','satellite'));
    await page.locator('#undo').click();
    assert.equal(await page.evaluate(modelText),source);
    assert.equal(await page.locator('#editor .fx-marker').count(),2);
    await page.locator('#undo').click();
    assert.equal(await page.locator('#modified').textContent(),'');
    await page.locator('#edit-mode').selectOption('view');
    await page.locator('#open').click();
    await page.getByRole('option').filter({hasText:'compare.c'}).click();
    await page.waitForFunction(()=>document.querySelector('#status-file').textContent==='compare.c');
    assert.equal(await page.locator('#editor').getAttribute('contenteditable'),'false');
    assert.equal(await page.locator('#edit-mode').inputValue(),'view');
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test('composition is committed once with undo support and empty documents can download',async()=>{
  const browser=await chromium.launch();
  try {
    const {page,errors}=await openProject(browser,'?id=signals',{},'const value = 1;\n');
    const before=await page.evaluate(modelText);
    await page.locator('#editor').evaluate(node=>{
      node.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));
      const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);walker.nextNode();
      walker.currentNode.textContent='\u5909\u6570';
      node.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true,inputType:'insertCompositionText',data:'\u5909\u6570'}));
      node.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true,data:'\u5909\u6570'}));
    });
    assert.match(await page.evaluate(modelText),/^\u5909\u6570/);
    assert.equal(await page.locator('#modified').textContent(),'Modified');
    await page.locator('#undo').click();
    assert.equal(await page.evaluate(modelText),before);
    await page.goto(base+'?id=signals');
    await page.waitForFunction(()=>document.querySelector('#editor').contentEditable==='true');
    await page.locator('#editor').press('ControlOrMeta+a');
    await page.locator('#editor').press('Backspace');
    assert.equal(await page.evaluate(modelText),'');
    const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#save-source').click()]);
    assert.equal(await fs.readFile(await download.path(),'utf8'),'');
    assert.equal(await page.locator('#modified').textContent(),'');
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test('named scratch documents support UI-authored PowerShell effects and local-only downloads',async()=>{
  const browser=await chromium.launch();
  try {
    const {page,errors}=await openProject(browser);
    await page.locator('#new-document').click();
    await page.locator('#new-filename').fill('example.ps1');
    await page.locator('#new-source').fill('$value = 1\nWrite-Host $value\n');
    await page.getByRole('button',{name:'Create document',exact:true}).click();
    assert.equal(await page.locator('#status-file').textContent(),'example.ps1');
    assert.equal(await page.locator('#modified').textContent(),'Modified');
    assert.equal(await page.locator('#share').isDisabled(),true);
    assert.equal(await page.locator('#raw-source').isVisible(),false);
    assert.equal(await page.locator('#language').textContent(),'PowerShell');
    assert.equal(new URL(page.url()).searchParams.has('id'),false);
    await page.locator('#editor').press('ControlOrMeta+Home');
    await page.locator('#editor').press('Shift+End');
    await page.locator('#editor').press('ControlOrMeta+Shift+e');
    await page.locator('#effect-query').fill('marker');
    await page.locator('[data-effect=marker]').click();
    await page.locator('#show-source').click();
    const exported=await page.locator('#formatted-source').inputValue();
    assert.equal(exported,'<#<span class="marker">#>$value = 1<#</span>#>\nWrite-Host $value\n');
    const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#save-source').click()]);
    assert.equal(download.suggestedFilename(),'example.ps1');
    assert.equal(await fs.readFile(await download.path(),'utf8'),exported);
    assert.equal(await page.locator('#modified').textContent(),'');
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test('scratch creation protects unsaved work, validates names and optionally imports native markers',async()=>{
  const browser=await chromium.launch();
  try {
    const {page,errors}=await openProject(browser,'?id=signals',{},'const value = 1;\n');
    await page.locator('#editor').press('End');
    await page.keyboard.insertText('// keep me');
    await page.locator('#new-document').click();
    await page.locator('#new-filename').fill('../unsafe.ps1');
    await page.getByRole('button',{name:'Create document',exact:true}).click();
    assert.match(await page.locator('#new-document-error').textContent(),/no folder paths/);
    await page.locator('#new-filename').fill('import.ps1');
    await page.locator('#new-source').fill('<#<span class="marker">#>$value = 1<#</span>#>\n');
    await page.locator('#import-formatting').check();
    await page.getByRole('button',{name:'Create document',exact:true}).click();
    assert.equal(await page.locator('#guard').isVisible(),true);
    await page.locator('#keep').click();
    assert.match(await page.evaluate(modelText),/keep me/);
    await page.locator('#new-document').click();
    assert.equal(await page.locator('#new-filename').inputValue(),'import.ps1');
    await page.getByRole('button',{name:'Create document',exact:true}).click();
    await page.locator('#discard').click();
    assert.equal(await page.locator('#status-file').textContent(),'import.ps1');
    assert.equal(await page.locator('#editor .fx-marker').textContent(),'$value = 1');
    await page.locator('#new-document').click();
    await page.locator('#cancel-new-document-bottom').click();
    assert.equal(await page.locator('#status-file').textContent(),'import.ps1');
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test('handbook examples, all effects and exact-copy actions use the published-source renderer', async () => {
  const browser=await chromium.launch();
  try {
    const {page,errors}=await openProject(browser,'guide.html');
    const contract=await page.evaluate(async()=>{
      const sourceText=node=>[...node.children].map(row=>row.textContent).join('\n');
      const cards=[...document.querySelectorAll('#gallery article')].map(card=>{
        const key=card.dataset.effect, snippet=card.querySelector('pre').textContent;
        const parsed=parseSource(snippet,'preview.c');
        return {
          key, id:card.id, text:parsed.text, example:exampleFor(key),
          rendered:sourceText(card.querySelector('.source-render')),
          ranges:parsed.ranges.length, closed:!card.querySelector('details').open,
          classPresent:Boolean(card.querySelector('.fx-'+key)),
          heading:card.querySelector('h4').textContent
        };
      });
      const manifest=parseManifest(await (await fetch('./manifest.txt')).text());
      const published=await Promise.all(manifest.map(async entry=>(await fetch('./shared/'+entry.file.split('/').map(encodeURIComponent).join('/'))).ok));
      const previews=[...document.querySelectorAll('[data-source-preview]')].map(node=>{
        const clean=node.parentElement.querySelector('[data-clean-source]');
        return !clean || clean.textContent===sourceText(node);
      });
      return {cards,published,previews};
    });
    assert.deepEqual(contract.cards.map(card=>card.key).sort(),retained.slice().sort());
    assert.ok(contract.cards.every(card=>card.id==='effect-'+card.key && card.text===card.example && card.rendered===card.text && card.ranges===1 && card.closed && card.classPresent && card.heading));
    assert.equal(contract.published.length,9);
    assert.ok(contract.published.every(Boolean));
    assert.ok(contract.previews.every(Boolean));
    assert.equal(await page.locator('h1').count(),1);
    assert.equal(await page.locator('#effects > #gallery').count(),1);
    assert.equal(await page.locator('#gallery > section > h3').count(),8);
    assert.equal(await page.locator('#keyboard kbd').evaluateAll(nodes=>nodes.some(node=>node.textContent.includes('`'))),false);
    const profiles=await page.locator('.profile-comparisons article').evaluateAll(nodes=>nodes.map(node=>({
      text:[...node.querySelector('.source-render').children].map(row=>row.textContent).join('\n'),
      keyword:getComputedStyle(node.querySelector('.keyword')).color,
      marker:getComputedStyle(node.querySelector('.comment-marker')).color,
      format:getComputedStyle(node.querySelector('.format-specifier')).color
    })));
    assert.equal(new Set(profiles.map(profile=>profile.text)).size,1);
    assert.notEqual(profiles[0].keyword,profiles[1].keyword);
    assert.equal(profiles[0].keyword,profiles[2].keyword);
    assert.equal(new Set(profiles.map(profile=>profile.marker)).size,1);
    assert.notEqual(profiles[0].format,profiles[2].format);
    const customMarkers=await page.locator('[data-source-preview]').evaluateAll(nodes=>{
      const demo=nodes.find(node=>node.textContent.includes('// note:'));
      return [...demo.querySelectorAll('.comment-marker')].map(node=>node.textContent);
    });
    assert.deepEqual(customMarkers,['TODO','note','REVIEW']);
    await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>window.testClipboard=text}}));
    for(const effect of retained) {
      await page.getByRole('button',{name:'Copy '+await page.locator('#effect-'+effect+' h4').textContent()+' snippet',exact:true}).click();
      assert.equal(await page.evaluate(()=>window.testClipboard),await page.locator('#effect-'+effect+' pre').textContent());
    }
    const json=page.locator('#profiles .source-example').filter({has:page.getByRole('button',{name:'Copy JSON',exact:true})}).first();
    const jsonSource=await json.locator('pre').textContent();
    await json.getByRole('button',{name:'Copy JSON',exact:true}).click();
    assert.equal(await page.evaluate(()=>window.testClipboard),jsonSource);
    await page.evaluate(()=>{
      Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw Error('Denied');}}});
      document.execCommand=()=>false;
    });
    const card=page.locator('#effect-pencil-circle');
    await card.getByRole('button',{name:'Copy Pencil circle snippet',exact:true}).click();
    assert.equal(await card.locator('details').getAttribute('open'),'');
    assert.equal(await page.evaluate(()=>getSelection().toString()),await card.locator('pre').textContent());
    assert.match(await page.locator('#guide-copy-status').textContent(),/source is selected/);
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
});

test('guide builder validates passages, preserves edits, resets and synchronizes only guide motion', async () => {
  const browser=await chromium.launch();
  try {
    const {page,errors}=await openProject(browser,'guide.html?effect=bug#builder');
    assert.equal(await page.locator('#preset').inputValue(),'bug');
    assert.equal(await page.locator('#passage').inputValue(),'items[count]');
    await page.locator('#preset').selectOption('pulse');
    assert.equal(await page.locator('#passage').inputValue(),'state.ready');
    assert.equal(await page.locator('#cycle').isEnabled(),true);
    await page.locator('#passage').fill('if (ready) {\n    process(input);\n}');
    await page.locator('#effect-pencil-circle').getByRole('button',{name:'Customize Pencil circle',exact:true}).click();
    assert.equal(await page.locator('#passage').inputValue(),'if (ready) {\n    process(input);\n}');
    assert.equal(await page.locator('#cycle').isDisabled(),true);
    for(const mode of ['c','html']) {
      await page.locator('#syntax-mode').selectOption(mode);
      assert.equal(await page.locator('#copy-generated').isEnabled(),true);
      assert.equal(await page.locator('#live-code').evaluate(node=>[...node.children].map(row=>row.textContent).join('\n')),await page.locator('#passage').inputValue());
    }
    await page.locator('#syntax-mode').selectOption('c');
    for(const passage of ['','"unclosed','/* unclosed','// trailing line comment']) {
      await page.locator('#passage').fill(passage);
      assert.equal(await page.locator('#copy-generated').isDisabled(),true);
    }
    await page.locator('#passage').fill('// trailing line comment\n');
    assert.equal(await page.locator('#copy-generated').isEnabled(),true);
    const literal='<img src=x onerror=alert(1)>\nconst value = 42;';
    await page.locator('#passage').fill(literal);
    assert.equal(await page.locator('#live-code img').count(),0);
    assert.equal(await page.locator('#copy-generated').isEnabled(),true);
    await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>window.testClipboard=text}}));
    await page.locator('#copy-generated').click();
    const snippet=await page.locator('#generated').textContent();
    assert.equal(await page.evaluate(()=>window.testClipboard),snippet);
    assert.equal(await page.locator('#builder-status').textContent(),'Snippet copied.');
    await page.evaluate(()=>{
      Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw Error('Denied');}}});
      document.execCommand=()=>false;
      localStorage.setItem('source-folio-reader',JSON.stringify({version:1,motion:true,profile:'original'}));
      window.savedReader=localStorage.getItem('source-folio-reader');
    });
    await page.locator('#copy-generated').click();
    assert.equal(await page.evaluate(()=>getSelection().toString()),snippet);
    assert.match(await page.locator('#builder-status').textContent(),/snippet is selected/);
    await page.locator('#builder-form button[type=reset]').click();
    assert.equal(await page.locator('#preset').inputValue(),'marker');
    assert.equal(await page.locator('#passage').inputValue(),'validate(input)');
    await page.locator('#preset').selectOption('fire');
    assert.equal(await page.locator('#passage').inputValue(),'rebuildIndex()');
    await page.locator('#guide-animate').check();
    assert.equal(await page.locator('#guide-animate-library').isChecked(),true);
    await page.locator('#guide-animate-library').uncheck();
    assert.equal(await page.locator('#guide-animate').isChecked(),false);
    await page.locator('#guide-animate-library').check();
    assert.equal(await page.evaluate(()=>localStorage.getItem('source-folio-reader')===window.savedReader),true);
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.waitForFunction(()=>!document.querySelector('.reduced-motion-message').hidden);
    assert.equal(await page.locator('.reduced-motion-message').first().isVisible(),true);
    assert.ok(await page.locator('.annotation').evaluateAll(nodes=>nodes.every(node=>['','::before','::after'].every(pseudo=>getComputedStyle(node,pseudo || null).animationName==='none'))));
    await page.goto(base+'guide.html?effect=unknown#builder');
    assert.equal(await page.locator('#preset').inputValue(),'marker');
    assert.equal(await page.locator('#guide-animate').isChecked(),false);
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
});

test('guide navigation, filters, direct effect links and responsive layout remain accessible', async () => {
  const browser=await chromium.launch();
  try {
    const {page,errors}=await openProject(browser,'guide.html#effect-pencil-circle',{viewport:{width:1440,height:900}});
    await page.waitForFunction(()=>document.querySelector('#effect-pencil-circle').getBoundingClientRect().top>=60 && document.querySelector('#effect-pencil-circle').getBoundingClientRect().top<100);
    assert.equal(await page.locator('.guide-sidebar [aria-current]').getAttribute('href'),'#effects');
    await page.locator('#find-effect').fill('performance');
    assert.ok(await page.locator('#effect-slow').isVisible());
    assert.ok(await page.locator('#effect-fire').isVisible());
    await page.locator('#filter-motion').selectOption('still');
    assert.ok(await page.locator('#effect-slow').isVisible());
    assert.equal(await page.locator('#effect-fire').isVisible(),false);
    await page.locator('#find-effect').fill('NO SUCH EFFECT');
    assert.equal(await page.locator('#gallery-empty').isVisible(),true);
    assert.equal(await page.locator('#surprise').isDisabled(),true);
    await page.locator('#clear-filters').click();
    assert.equal(await page.locator('#matches').textContent(),'32 effects');
    await page.locator('#find-effect').fill('performance');
    await page.evaluate(()=>location.hash='effect-marker');
    await page.waitForFunction(()=>document.querySelector('#find-effect').value==='');
    assert.ok(await page.locator('#effect-fire').isVisible());
    await page.locator('#find-effect').fill('code review bug');
    assert.equal(await page.locator('#matches').textContent(),'1 of 32 effects');
    await page.locator('#surprise').click();
    assert.equal(await page.evaluate(()=>document.activeElement.closest('article').id),'effect-bug');
    await page.locator('#clear-filters').evaluate(node=>node.click());
    for(const [width,height] of [[1920,1080],[1440,900],[1280,800],[1024,768],[768,1024],[390,844],[320,568]]) {
      await page.setViewportSize({width,height});
      const metrics=await page.evaluate(()=>({
        overflow:document.documentElement.scrollWidth>innerWidth+1,
        body:parseFloat(getComputedStyle(document.body).fontSize),
        preview:parseFloat(getComputedStyle(document.querySelector('.effect-preview .source-render')).fontSize),
        sidebar:getComputedStyle(document.querySelector('.guide-sidebar')).display,
        cardWidth:document.querySelector('.effect-card').getBoundingClientRect().width,
        columns:getComputedStyle(document.querySelector('.gallery-grid')).gridTemplateColumns.split(' ').length,
        readableMetadata:[...document.querySelectorAll('.effect-card')].every(card=>{
          const metadata=card.querySelector('.effect-motion').getBoundingClientRect(), box=card.getBoundingClientRect();
          return metadata.left>=box.left && metadata.right<=box.right;
        })
      }));
      assert.equal(metrics.overflow,false,'document overflow at '+width);
      assert.equal(metrics.body,17);
      assert.equal(metrics.preview,20);
      assert.equal(metrics.sidebar==='none',width<960);
      assert.ok(metrics.columns===1 || metrics.cardWidth>=360);
      assert.equal(metrics.readableMetadata,true,'clipped motion classification at '+width);
    }
    await page.locator('.guide-mobile-nav summary').click();
    await page.locator('.guide-mobile-nav a[href="#builder"]').click();
    assert.equal(await page.locator('.guide-mobile-nav').getAttribute('open'),null);
    await page.waitForFunction(()=>document.querySelector('#builder').getBoundingClientRect().top>=60 && document.querySelector('#builder').getBoundingClientRect().top<100);
    const hash=await page.evaluate(()=>location.hash);
    await page.locator('#profiles').evaluate(node=>node.scrollIntoView());
    await page.waitForFunction(()=>document.querySelector('.guide-mobile-nav [aria-current]')?.hash==='#profiles');
    assert.equal(await page.evaluate(()=>location.hash),hash);
    await page.emulateMedia({forcedColors:'active'});
    assert.equal(await page.locator('.annotation').first().evaluate(node=>getComputedStyle(node).textShadow),'none');
    assert.notEqual(await page.locator('.guide-mobile-nav [aria-current]').evaluate(node=>getComputedStyle(node).borderLeftColor),'rgba(0, 0, 0, 0)');
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
});

test('reader header compacts progressively and restores at the top without losing controls', async () => {
  const browser=await chromium.launch();
  try {
    const {page,errors}=await openProject(browser,'?id=aoc-day04',{viewport:{width:1280,height:812}});
    const header=page.locator('.toolbar');
    await page.evaluate(async()=>{
      await document.fonts.ready;
      await Promise.all(document.querySelector('.toolbar').getAnimations({subtree:true}).map(animation=>animation.finished));
    });
    const initial=await header.evaluate(node=>node.getBoundingClientRect().height);
    const scrollTo=async top=>{
      await page.locator('#viewport').evaluate((node,top)=>{node.scrollTop=top;},top);
      await page.waitForFunction(top=>Number(document.querySelector('.toolbar').style.getPropertyValue('--header-collapse'))===Math.min(1,top/96),top);
    };
    await scrollTo(48);
    await page.waitForFunction(initial=>{
      const height=document.querySelector('.toolbar').getBoundingClientRect().height;
      return height<initial-5 && height>40;
    },initial);
    await scrollTo(180);
    await page.waitForFunction(()=>document.querySelector('.toolbar').getBoundingClientRect().height<=37);
    await page.waitForFunction(()=>document.querySelector('#selected-date').getBoundingClientRect().height===0);
    assert.equal(await page.locator('#selected-date').evaluate(node=>node.getBoundingClientRect().height),0);
    assert.ok(await page.locator('#viewport').evaluate(node=>Math.abs(node.scrollTop-180)<1));
    await page.locator('#view-toggle').click();
    assert.equal(await page.locator('#view-panel').isVisible(),true);
    await page.keyboard.press('Escape');
    await scrollTo(48);
    await page.waitForFunction(()=>document.querySelector('.toolbar').getBoundingClientRect().height>40);
    await scrollTo(0);
    await page.waitForFunction(initial=>Math.abs(document.querySelector('.toolbar').getBoundingClientRect().height-initial)<.5,initial);
    for(const width of [1024,390]) {
      await page.setViewportSize({width,height:812});
      await scrollTo(180);
      await page.waitForFunction(()=>document.querySelector('.toolbar').getBoundingClientRect().height<=37);
      const controls=await page.locator('#open,#view-toggle,#share,#copy,.toolbar .guide-link').evaluateAll(nodes=>nodes.map(node=>{
        const box=node.getBoundingClientRect();
        return {left:box.left,right:box.right,height:box.height};
      }));
      assert.ok(controls.every(box=>box.left>=0 && box.right<=width && box.height>=24));
      await scrollTo(0);
    }
    await page.emulateMedia({reducedMotion:'reduce'});
    await scrollTo(180);
    assert.equal(await header.evaluate(node=>getComputedStyle(node).transitionDuration),'0s');
    await page.locator('#open').click();
    await page.getByRole('option').filter({hasText:'signals.js'}).click();
    await page.waitForFunction(()=>document.querySelector('#status-file').textContent==='signals.js');
    assert.equal(await header.evaluate(node=>Number(node.style.getPropertyValue('--header-collapse'))),0);
    await page.goto(base+'?id=aoc-day04&line=100');
    await page.waitForFunction(()=>document.querySelector('.toolbar').style.getPropertyValue('--header-collapse')==='1');
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
});

test('profile normalization, marker variants, inheritance and contrast warnings', async () => {
  const browser = await chromium.launch();
  try {
    const {page,errors} = await openProject(browser);
    const result = await page.evaluate(()=>{
      const profile=validateCustomProfile({name:'Terms',syntax:{
        default:{color:'#d8d8d8'},comment:{color:'#91a653'},
        commentMarker:{color:'inherit',fontWeight:'bold',tokens:['TODO:','!TODO','TODO','NOTE'],caseSensitive:false}
      }});
      const source='// TODO: !TODO TODO! todo NOTE XTODO TODO_item TODO:fix\nconst TODO="TODO";';
      const markers=styledTokens(source,'probe.js',profile).filter(token=>token.kind==='comment-marker').map(token=>source.slice(token.start,token.end));
      const languages=['probe.c','probe.js','probe.html','probe.py','probe.sh','probe.yaml'].map(file=>{
        const text=file.endsWith('.html')?'<!-- NOTE: !TODO -->':/\.(py|sh|yaml)$/.test(file)?'# NOTE: !TODO':'/* NOTE: !TODO */';
        return styledTokens(text,file,profile).filter(token=>token.kind==='comment-marker').length;
      });
      const invalid=[{syntax:[]},{commentMarker:{tokens:['']}},{commentMarker:{caseSensitive:'false'}},{keyword:{fontSize:'2em'}}].map(value=>{
        try{validateCustomProfile(value);return false;}catch{return true;}
      });
      return {markers,languages,invalid};
    });
    assert.deepEqual(result.markers,['TODO:','!TODO','TODO','todo','NOTE','TODO']);
    assert.deepEqual(result.languages,[2,2,2,2,2,2]);
    assert.ok(result.invalid.every(Boolean));
    await page.locator('#view-toggle').click();
    await page.locator('#customize-profile').click();
    await page.locator('#profile-json').fill(JSON.stringify({name:'Contrast',syntax:{default:{color:'#181818',backgroundColor:'#181818'},comment:{color:'#181818'}}}));
    await page.locator('#apply-profile').click();
    assert.match(await page.locator('#profile-error').textContent(),/Low contrast/);
    assert.equal(await page.locator('#syntax-profile').inputValue(),'custom');
    await page.locator('#profile-json').fill(JSON.stringify({syntax:{default:{color:'#d8d8d8'},comment:{color:'#91a653'},commentMarker:{color:'inherit',tokens:['NOTE']}}}));
    await page.locator('#apply-profile').click();
    const computed=await page.evaluate(()=>{
      const source='// NOTE: still a comment\nprintf("%d", 1);';
      const fixture=document.createElement('div');
      document.querySelector('#editor').append(fixture);
      const profile=validateCustomProfile({commentMarker:{tokens:['NOTE']}});
      renderBuffer(fixture,source,[],'probe.c',profile);
      const answer={
        marker:getComputedStyle(fixture.querySelector('.comment-marker')).color,
        comment:getComputedStyle(fixture.querySelector('.comment')).color,
        special:getComputedStyle(fixture.querySelector('.format-specifier')).fontStyle
      };
      fixture.remove();return answer;
    });
    assert.equal(computed.marker,computed.comment);
    assert.equal(computed.special,'normal');
    await page.reload();
    await page.waitForFunction(()=>document.querySelector('#editor').contentEditable==='true');
    assert.equal(await page.locator('#syntax-profile').inputValue(),'custom');
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
});

test('contextual format strings, raw strings and macros do not guess ordinary text', async () => {
  const browser = await chromium.launch();
  try {
    const {page} = await openProject(browser);
    const findings = await page.evaluate(()=>{
      const inspect=(source,file)=>styledTokens(source,file).filter(token=>['format-specifier','escape','macro'].includes(token.kind)).map(token=>({kind:token.kind,text:source.slice(token.start,token.end)}));
      return {
        plain:inspect('const char *s = "%d";','probe.c'),
        c:inspect('printf("%d\\n", n); fprintf(stderr, "%s", s); snprintf(buf, 10, "%02x", n);','probe.c'),
        raw:inspect('s := `\\n %d`','probe.go'),
        go:inspect('fmt.Printf("%d\\n", n); fmt.Fprintf(w, "%q", s); s := "%d";','probe.go'),
        nested:inspect('printf("%d", f(1,2)); printf("%s", s);','probe.c'),
        macro:inspect('/*\n#define FAKE 1\n*/\n#define REAL 1\nconst char *s = "\\n#define ALSO_FAKE";','probe.c')
      };
    });
    assert.deepEqual(findings.plain,[]);
    assert.deepEqual(findings.raw,[]);
    assert.deepEqual(findings.c,[{kind:'format-specifier',text:'%d'},{kind:'escape',text:'\\n'},{kind:'format-specifier',text:'%s'},{kind:'format-specifier',text:'%02x'}]);
    assert.deepEqual(findings.go,[{kind:'format-specifier',text:'%d'},{kind:'escape',text:'\\n'},{kind:'format-specifier',text:'%q'}]);
    assert.deepEqual(findings.nested,[{kind:'format-specifier',text:'%d'},{kind:'format-specifier',text:'%s'}]);
    assert.deepEqual(findings.macro.filter(token=>token.kind==='macro'),[{kind:'macro',text:'#define'}]);
  } finally {await browser.close();}
});

test('curated guide, builder and restrained padded effects share one vocabulary', async () => {
  const browser = await chromium.launch();
  try {
    const {page,errors} = await openProject(browser,'guide.html');
    await page.waitForFunction(()=>document.querySelectorAll('#gallery article').length===32);
    assert.deepEqual(await page.evaluate(()=>[...classes].sort()),retained.slice().sort());
    assert.equal(await page.locator('#matches').textContent(),'32 effects');
    for(const effect of retained) {
      await page.locator('#preset').selectOption(effect);
      assert.ok(await page.locator('#live-code .fx-'+effect).count());
      assert.equal(await page.locator('#copy-generated').isEnabled(),true);
    }
    assert.equal(await page.locator('#effect-pulse .fx-pulse').evaluate(node=>getComputedStyle(node).animationName),'none');
    await page.locator('#guide-animate').check();
    assert.equal(await page.locator('#effect-pulse .fx-pulse').evaluate(node=>getComputedStyle(node).animationDuration),'6s');
    assert.equal(await page.locator('.fx-viewfinder').first().evaluate(node=>getComputedStyle(node,'::after').animationName),'target');
    const bulbs = await page.locator('.fx-bulbs').first().evaluate(node=>({
      padding:parseFloat(getComputedStyle(node).paddingTop),
      before:getComputedStyle(node,'::before').animationDuration,
      after:getComputedStyle(node,'::after').animationDuration,
      delay:getComputedStyle(node,'::after').animationDelay
    }));
    assert.ok(bulbs.padding>0);
    assert.notEqual(bulbs.before,bulbs.after);
    assert.notEqual(bulbs.delay,'0s');
    const scannerContrast=await page.locator('.fx-scan').first().evaluate(node=>{
      const style=getComputedStyle(node);
      const luminance=color=>{
        const values=color.match(/[\d.]+/g).slice(0,3).map(Number).map(value=>{value/=255;return value<=.04045?value/12.92:((value+.055)/1.055)**2.4;});
        return values[0]*.2126+values[1]*.7152+values[2]*.0722;
      };
      const ink=luminance(style.color);
      return Math.min(...style.backgroundImage.match(/rgb\([^)]+\)/g).map(color=>{
        const background=luminance(color);
        return (Math.max(ink,background)+.05)/(Math.min(ink,background)+.05);
      }));
    });
    assert.ok(scannerContrast>=4.5,'scanner beam must not wash out the source');
    const circle=await page.locator('.fx-pencil-circle').first().evaluate(node=>({padding:parseFloat(getComputedStyle(node).paddingLeft),lineHeight:parseFloat(getComputedStyle(node).lineHeight),fontSize:parseFloat(getComputedStyle(node).fontSize)}));
    assert.ok(circle.padding>0 && circle.lineHeight>circle.fontSize);
    assert.match(await page.locator('.fx-dead').first().evaluate(node=>getComputedStyle(node,'::before').content),/☠/);
    await page.emulateMedia({reducedMotion:'reduce'});
    const motion = await page.locator('.annotation').evaluateAll(nodes=>nodes.flatMap(node=>['','::before','::after'].map(pseudo=>getComputedStyle(node,pseudo || null).animationName)));
    assert.ok(motion.every(name=>name==='none'));
    await page.emulateMedia({forcedColors:'active'});
    assert.equal(await page.locator('.annotation').first().evaluate(node=>getComputedStyle(node).textShadow),'none');
    await page.locator('#find-effect').fill('nonexistent effect');
    assert.equal(await page.locator('#surprise').isDisabled(),true);
    assert.match(await page.locator('#matches').textContent(),/No matching/);
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
});

test('literal marker safety, immediate editing and legacy settings migration', async () => {
  const browser = await chromium.launch();
  try {
    const {page,context,errors} = await openProject(browser);
    const parsed=await page.evaluate(()=>({
      invalid:parseSource('x /*<span class="box">*/y/*</span>*/','probe.c').text,
      unmatched:parseSource('x /*<b>*/y','probe.c').text,
      valid:parseSource('x /*<span class="large added">*/y/*</span>*/','probe.c').text
    }));
    assert.equal(parsed.invalid,'x /*<span class="box">*/y/*</span>*/');
    assert.equal(parsed.unmatched,'x /*<b>*/y');
    assert.equal(parsed.valid,'x y');
    await page.locator('#editor').press('ControlOrMeta+End');
    await page.keyboard.insertText('/*<b>*/literal/*</b>*/');
    assert.match(await page.evaluate(modelText),/\/\*<b>\*\/literal\/\*<\/b>\*\//);
    await page.locator('#open').click();
    await page.getByRole('option').filter({hasText:'compare.c'}).click();
    assert.equal(await page.locator('#guard').isVisible(),true);
    await page.locator('#keep').click();
    assert.equal(await page.locator('#status-file').textContent(),'signals.js');
    await page.evaluate(()=>{
      localStorage.removeItem('source-folio-reader');
      localStorage.setItem('source-folio-view',JSON.stringify({mode:'clean',profile:'custom',customProfile:{comment:{color:'#91a653'}},layers:{motion:true}}));
    });
    page.once('dialog',dialog=>dialog.accept());
    await page.goto(base+'?id=compare');
    await page.waitForFunction(()=>document.querySelector('#status-file').textContent==='compare.c');
    assert.equal(await page.locator('#show-formatting').isChecked(),false);
    assert.equal(await page.locator('#animate-effects').isChecked(),false);
    assert.equal(await page.locator('#syntax-profile').inputValue(),'custom');
    await context.close();
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
});
