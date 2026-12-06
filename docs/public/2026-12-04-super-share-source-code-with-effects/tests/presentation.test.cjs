const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { test } = require('node:test');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const project = path.resolve(__dirname, '..');
const base = 'http://source-folio.test/project/';
const retained = 'marker underline warning strike large added removed breakpoint spotlight scan pulse draw march smell poop bug slow debt dead idea manicule big-arrow viewfinder pencil-circle coupon ribbon bulbs radar confetti orbit sparkle fire'.split(' ');
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.woff':'font/woff' };

async function openProject(browser, url = '?id=signals', options = {}) {
  const context = await browser.newContext({ permissions:['clipboard-read','clipboard-write'], ...options });
  await context.route(base + '**', async route => {
    const file = decodeURIComponent(new URL(route.request().url()).pathname.slice('/project/'.length)) || 'index.html';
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
    assert.equal(contract.published.length,8);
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
