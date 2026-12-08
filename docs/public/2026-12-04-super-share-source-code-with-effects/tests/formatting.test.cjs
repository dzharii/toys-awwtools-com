const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { spawnSync } = require('node:child_process');
const { test } = require('node:test');
const context = vm.createContext({document:{querySelector:()=>null},CSS:{supports:()=>true}});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../app.js'),'utf8'),context);
const run = code => JSON.parse(JSON.stringify(vm.runInContext(code,context)));

test('side comments roundtrip arbitrary word selections without touching executable tokens',()=>{
  for(const [file,text] of [['x.js','const value = "example";'],['x.ps1','$value = "example"'],['x.html','<p title="example">value</p>']]) {
    const model={text,ranges:[],comments:[{id:'c1',start:2,end:5,text:'Explain <script>, */ and #> safely.\nA second line.'}]};
    const result=run(`(()=>{
      const model=${JSON.stringify(model)},source=serializeSource(model,${JSON.stringify(file)});
      return {source,parsed:parseSource(source,${JSON.stringify(file)})};
    })()`);
    assert.equal(result.parsed.text,text);
    assert.deepEqual(result.parsed.comments,model.comments);
    assert.ok(result.source.startsWith(text+'\n'));
    assert.equal((result.source.match(/<folio-comments>/g)||[]).length,1);
  }
});

test('side comment anchors track edits, disappear with deleted text, and reject stale metadata',()=>{
  assert.deepEqual(run(`(()=>{
    const notes=[{id:'c1',start:6,end:11,text:'A note'}];
    return [moveRanges(notes,0,0,3),moveRanges(notes,7,9,1),moveRanges(notes,6,11,0)];
  })()`),[
    [{id:'c1',start:9,end:14,text:'A note'}],
    [{id:'c1',start:6,end:10,text:'A note'}],[]
  ]);
  const result=run(`(()=>{
    const source=serializeSource({text:'alpha + beta',ranges:[],comments:[{id:'c1',start:0,end:5,text:'Why alpha?'}]},'x.js');
    return parseSource(source.replace('alpha','gamma'),'x.js');
  })()`);
  assert.equal(result.comments,undefined);
  assert.match(result.text,/<folio-comments>/);
  for(const comments of [[{id:'c1',start:0,end:6,text:'Note'}],[{id:'c1',start:0,end:1,text:' '}],[{id:'c1',start:0,end:1,text:'x'},{id:'c1',start:1,end:2,text:'y'}]])
    assert.throws(()=>run(`serializeSource({text:'value',ranges:[],comments:${JSON.stringify(comments)}},'x.js')`));
  assert.throws(()=>run(`serializeSource({text:'\\uD83D\\uDE00',ranges:[],comments:[{id:'c1',start:0,end:1,text:'A split character'}]},'x.js')`));
  assert.equal(run(`parseSource(serializeSource({text:'\\uD83D\\uDE00',ranges:[],comments:[{id:'c1',start:0,end:2,text:'A complete character'}]},'x.js'),'x.js').comments.length`),1);
});

test('side comments stack without collisions even when neighboring anchors share a line',()=>{
  assert.deepEqual(run(`stackCommentPositions([{top:20,height:100},{top:20,height:220},{top:50,height:80},{top:700,height:40}])`),[20,132,364,700]);
});

test('UI-authored PowerShell walkthrough retains nested effects and executable sample results',t=>{
  const file='advent-of-code-2026-day07-part1.ps1';
  const source=fs.readFileSync(path.join(__dirname,'../shared',file),'utf8');
  const result=run(`(()=>{
    const parsed=parseSource(${JSON.stringify(source)},${JSON.stringify(file)});
    return {text:parsed.text,stable:modelSignature(parsed)===modelSignature(parseSource(serializeSource(parsed,${JSON.stringify(file)}),${JSON.stringify(file)})),nested:parsed.ranges.filter(r=>r.spec.classes.includes('underline') && parsed.text.slice(r.start,r.end)==='2').length};
  })()`);
  assert.equal(result.stable,true);
  assert.equal(result.nested,1);
  assert.doesNotMatch(result.text,/<#<\/?span/);
  const execution=spawnSync('pwsh',['-NoLogo','-NoProfile','-File',path.join(__dirname,'../shared',file)],{encoding:'utf8'});
  if(execution.error?.code==='ENOENT') {t.diagnostic('PowerShell runtime unavailable; native execution check omitted');return;}
  assert.equal(execution.status,0,execution.stderr);
  for(const expected of ['SHOVEL = 10 14','A = 10 20','B = 14 18','C = 6 10','UNRESOLVED U','UNRESOLVED V','Total calculated = 4','Total unresolved = 2'])assert.ok(execution.stdout.split(/\r?\n/).includes(expected),expected);
});

test('nested and crossing ranges export with exact source and effects',()=>{
  const result=run(`(()=>{
    let model={text:'alpha + beta + gamma',ranges:[]};
    model=applyEffect(model,0,12,'marker');
    model=applyEffect(model,8,20,'underline');
    const source=serializeSource(model,'example.js'), parsed=parseSource(source,'example.js');
    return {source,parsed,again:serializeSource(parsed,'example.js')};
  })()`);
  assert.equal(result.parsed.text,'alpha + beta + gamma');
  assert.equal(result.again,result.source);
  assert.deepEqual(result.parsed.ranges.map(r=>[r.start,r.end,r.spec.classes[0]]),[[0,12,'marker'],[8,12,'underline'],[12,20,'underline']]);
});

test('partial clear splits annotations without removing outside styles',()=>{
  const result=run(`(()=>{
    let model=applyEffect({text:'alpha + beta + gamma',ranges:[]},0,20,'marker');
    model={...model,ranges:clearFormatting(model.ranges,8,12)};
    return {model,parsed:parseSource(serializeSource(model,'example.js'),'example.js')};
  })()`);
  assert.deepEqual(result.model.ranges.map(r=>[r.start,r.end]),[[0,8],[12,20]]);
  assert.equal(result.parsed.text,result.model.text);
  assert.deepEqual(result.parsed.ranges.map(r=>[r.start,r.end]),[[0,8],[12,20]]);
});

test('duplicate application is a no-op and equal boundaries have stable nesting',()=>{
  assert.deepEqual(run(`(()=>{
    const a=applyEffect({text:'value',ranges:[]},0,5,'marker');
    const b=applyEffect(a,0,5,'marker'), c=applyEffect(b,0,5,'underline');
    return [a===b,parseSource(serializeSource(c,'x.js'),'x.js').ranges.map(r=>r.spec.classes[0])];
  })()`),[true,['marker','underline']]);
});

test('extending an existing effect covers only unformatted gaps, never duplicate layers',()=>{
  assert.deepEqual(run(`(()=>{
    let model=applyEffect({text:'alpha + beta',ranges:[]},0,5,'marker');
    model=applyEffect(model,0,12,'marker');
    const same=applyEffect(model,0,12,'marker');
    return [model===same,model.ranges.map(r=>[r.start,r.end])];
  })()`),[true,[[0,5],[5,12]]]);
});

test('export rejects unsafe lexical boundaries, unsupported languages and literal markers',()=>{
  for(const [text,from,to,file] of [
    ['firstName',5,9,'x.js'],['12345',1,3,'x.c'],['"some text"',1,5,'x.js'],
    ['// comment\n',3,6,'x.js'],['// comment\n',0,10,'x.js'],
    ['print(value)',6,11,'x.py'],['#include <stdio.h>\n',10,15,'x.c'],
    ['#define SUM(a,b) \\\n ((a) + (b))\n',22,23,'x.c'],
    ['<div title="value">hello</div>',12,17,'x.html'],['hello &amp; world',8,10,'x.html'],
    ['count++',5,6,'x.js'],['x === y',2,3,'x.js'],['1e-3',2,3,'x.js'],
    ['.25',1,3,'x.c'],['caf\u00e9',3,4,'x.js'],['obj.#field',5,10,'x.js'],
    ['<script>run();</script>',8,11,'x.html'],['\ud83d\ude80',0,1,'x.html']
  ]) {
    assert.throws(()=>vm.runInContext(`serializeSource(applyEffect({text:${JSON.stringify(text)},ranges:[]},${from},${to},'marker'),${JSON.stringify(file)})`,context),undefined,text);
  }
  assert.throws(()=>vm.runInContext(`serializeSource({text:'/*<b>*/literal/*</b>*/',ranges:[]},'x.js')`,context));
});

test('whole strings, line comments with newline, HTML text and original styles roundtrip',()=>{
  for(const [text,from,to,file] of [
    ['"some text"',0,11,'x.js'],['// comment\n',0,11,'x.js'],
    ['<div>hello world</div>',7,9,'x.html'],['value',0,5,'x.ts']
  ])assert.equal(run(`parseSource(serializeSource(applyEffect({text:${JSON.stringify(text)},ranges:[]},${from},${to},'marker'),${JSON.stringify(file)}),${JSON.stringify(file)}).text`),text);
  assert.equal(run(`(()=>{
    const model=parseSource('/*<font color="#abcdef" size="large">*/value/*</font>*/','x.c');
    return modelSignature(parseSource(serializeSource(model,'x.c'),'x.c'))===modelSignature(model);
  })()`),true);
});

test('PowerShell uses native block markers and protects language tokens and strings',()=>{
  assert.deepEqual(run(`(()=>{
    const text='$value = 1\\nWrite-Host $value\\n';
    const model=applyEffect({text,ranges:[]},0,10,'marker');
    const source=serializeSource(model,'example.ps1');
    return [source,parseSource(source,'example.ps1').text,buildSnippet('underline','$value','powershell',[])];
  })()`),[
    '<#<span class="marker">#>$value = 1<#</span>#>\nWrite-Host $value\n',
    '$value = 1\nWrite-Host $value\n',
    '<#<span class="underline">#>$value<#</span>#>'
  ]);
  for(const [text,from,to] of [['Write-Host $value',6,10],['$value = 1',1,6],['$value = "hello"',10,14],['1..10',1,2]])
    assert.throws(()=>vm.runInContext(`serializeSource(applyEffect({text:${JSON.stringify(text)},ranges:[]},${from},${to},'marker'),'example.ps1')`,context));
});

test('PowerShell recognizes nested comments, here strings, doubled quotes and backtick escapes',()=>{
  const source='<# outer <# nested #> comment #>\n$value = \'it\'\'s # literal\'\n$here = @"\n<#<b>#>literal<#</b>#>\n"@\n$quoted = "a`"b`n"\n# TODO: explain\n';
  const findings=run(`(()=>{
    const source=${JSON.stringify(source)};
    return {
      clean:parseSource(source,'x.ps1').text,
      comments:microlight(source,'x.ps1').filter(t=>t.kind==='comment').map(t=>source.slice(t.start,t.end)),
      strings:microlight(source,'x.ps1').filter(t=>t.kind==='string').map(t=>source.slice(t.start,t.end)),
      escapes:styledTokens(source,'x.ps1').filter(t=>t.kind==='escape').map(t=>source.slice(t.start,t.end))
    };
  })()`);
  assert.equal(findings.clean,source);
  assert.deepEqual(findings.comments,['<# outer <# nested #> comment #>','# TODO: explain']);
  assert.deepEqual(findings.strings,["'it''s # literal'",'@"\n<#<b>#>literal<#</b>#>\n"@','"a`"b`n"']);
  assert.deepEqual(findings.escapes,['`"','`n']);
});

test('scratch filenames reject paths and reserved names while retaining descriptive extensions',()=>{
  assert.equal(run(`scratchFilename(' advent-of-code-2026-day07-part1.ps1 ')`),'advent-of-code-2026-day07-part1.ps1');
  for(const file of ['../x.ps1','x/y.ps1','x\\y.ps1','CON.ps1','file?.js','untitled','name.js.',''])
    assert.throws(()=>vm.runInContext(`scratchFilename(${JSON.stringify(file)})`,context));
});

test('every published source can export and reopen without losing code or effects',()=>{
  const project=path.join(__dirname,'..');
  const files=fs.readFileSync(path.join(project,'manifest.txt'),'utf8').split('\n').filter(line=>line.trim() && !line.trimStart().startsWith('#')).map(line=>line.trim().split(/\s+/)[1]);
  for(const file of files) {
    const source=fs.readFileSync(path.join(project,'shared',file),'utf8').replace(/\r\n?/g,'\n');
    assert.equal(run(`(()=>{
      const model=parseSource(${JSON.stringify(source)},${JSON.stringify(file)});
      return parseSource(serializeSource(model,${JSON.stringify(file)}),${JSON.stringify(file)}).text;
    })()`),run(`parseSource(${JSON.stringify(source)},${JSON.stringify(file)}).text`),file);
  }
});
