/* Microlight 0.0.7, adapted from the supplied reference editor.
 * Copyright 2016 asvd. MIT license, see MICROLIGHT-LICENSE.txt.
 * The original scanner returns token offsets here so the editor can compose
 * syntax and author annotations without treating source text as DOM markup.
 */
const keyword = /^(a(bstract|lias|nd|rguments|rray|s(m|sert)?|uto)|b(ase|egin|ool(ean)?|reak|yte)|c(ase|atch|har|hecked|lass|lone|ompl|onst|ontinue)|de(bugger|cimal|clare|f(ault|er)?|init|l(egate|ete)?)|do|double|e(cho|ls?if|lse(if)?|nd|nsure|num|vent|x(cept|ec|p(licit|ort)|te(nds|nsion|rn)))|f(allthrough|alse|inal(ly)?|ixed|loat|or(each)?|riend|rom|unc(tion)?)|global|goto|guard|i(f|mp(lements|licit|ort)|n(it|clude(_once)?|line|out|stanceof|t(erface|ernal)?)?|s)|l(ambda|et|ock|ong)|m(icrolight|odule|utable)|NaN|n(amespace|ative|ext|ew|il|ot|ull)|o(bject|perator|r|ut|verride)|p(ackage|arams|rivate|rotected|rotocol|ublic)|r(aise|e(adonly|do|f|gister|peat|quire(_once)?|scue|strict|try|turn))|s(byte|ealed|elf|hort|igned|izeof|tatic|tring|truct|ubscript|uper|ynchronized|witch)|t(emplate|hen|his|hrows?|ransient|rue|ry|ype(alias|def|id|name|of))|u(n(checked|def(ined)?|ion|less|signed|til)|se|sing)|v(ar|irtual|oid|olatile)|w(char_t|hen|here|hile|ith)|xor|yield)$/;
function microlight(text, file = '') {
    const tokens = [];
    const hashComments = /\.(py|sh|rb|ya?ml|toml|conf)$/i.test(file);
    const javascript = /\.[cm]?[jt]sx?$/i.test(file);
    const go = /\.go$/i.test(file);
    let pos=0, next1=text[0], chr=1, prev1, prev2;
    let token='', tokenType=0, lastTokenType, multichar;
    while (prev2 = prev1,
           // escaping if needed (with except for comments)
           // pervious character will not be therefore
           // recognized as a token finalize condition
           prev1 = (tokenType < 7 || (tokenType === 11 && !go)) && prev1 == '\\' ? 1 : chr
    ) {
        chr = next1;
        next1=text[++pos];
        multichar = token.length > 1;

        // checking if current token should be finalized
        if (!chr  || // end of content
            // types 9-10 (single-line comments) end with a
            // newline
            (tokenType > 8 && tokenType < 11 && chr == '\n') ||
            [ // finalize conditions for other token types
                // 0: whitespaces
                /\S/.test(chr),  // merged together
                // 1: operators
                1,                // consist of a single character
                // 2: braces
                1,                // consist of a single character
                // 3: (key)word
                !/[$\w]/.test(chr),
                // 4: regex
                (prev1 == '/' || prev1 == '\n') && multichar,
                // 5: string with "
                prev1 == '"' && multichar,
                // 6: string with '
                prev1 == "'" && multichar,
                // 7: xml comment
                text[pos-4]+prev2+prev1 == '-->',
                // 8: multiline comment
                prev2+prev1 == '*/' && token.length >= 4,
                false, false,
                prev1 == '`' && multichar
            ][tokenType]
        ) {
            // appending the token to the result
            if (token) {
                const start = pos - 1 - token.length;
                const word = keyword.test(token) || /^(map|error|chan|defer|range|select|go)$/.test(token);
                const kind = tokenType >= 7 && tokenType <= 10 ? 'comment'
                  : tokenType === 11 || (tokenType >= 4 && tokenType <= 6) ? 'string'
                  : tokenType === 3 && word && !/^(true|false|nil|null)$/.test(token) ? 'keyword' : '';
                tokens.push({start, end:pos-1, kind});
            }

            // saving the previous token type
            // (skipping whitespaces and comments)
            lastTokenType =
                (tokenType && tokenType < 7) ?
                tokenType : lastTokenType;

            // initializing a new token
            token = '';

            // determining the new token type (going up the
            // list until matching a token type start
            // condition)
            tokenType = 12;
            while (![
                1,                   //  0: whitespace
                                     //  1: operator or braces
                /[\/{}[(\-+*=<>:;|\\.,?!&@~]/.test(chr),
                /[\])]/.test(chr),  //  2: closing brace
                /[$\w]/.test(chr),  //  3: (key)word
                chr == '/' &&        //  4: regex
                    // previous token was an
                    // opening brace or an
                    // operator (otherwise
                    // division, not a regex)
                    (javascript && lastTokenType < 2) &&
                    // workaround for xml
                    // closing tags
                    prev1 != '<',
                chr == '"',          //  5: string with "
                chr == "'",          //  6: string with '
                                     //  7: xml comment
                chr+next1+text[pos+1]+text[pos+2] == '<!--',
                chr+next1 == '/*',   //  8: multiline comment
                chr+next1 == '//',   //  9: single-line comment
                chr == '#' && hashComments, // 10: hash-style comment
                chr == '`'           // 11: raw or template string
            ][--tokenType]);
        }

        token += chr;
    }
    return tokens;
}

const groups = {
  "Practical": [
    ['marker','Marker','An olive wash behind a key value.'],
    ['box','Outline','A fine mint frame around an expression.'],
    ['underline','Underline','A crisp line beneath the important call.'],
    ['warning','Warning','An amber wave for code that deserves a second look.'],
    ['strike','Strikeout','Cross out an obsolete value while keeping it readable.'],
    ['muted','Quiet','Turn down surrounding detail.'],
    ['large','Large type','Enlarge the expression and its editor row.'],
    ['bracket','Brackets','Mint corner marks frame a token.'],
    ['added','Diff addition','A green side rule marks a new expression.'],
    ['removed','Diff removal','A red hatch and strike mark a deleted expression.'],
    ['breakpoint','Breakpoint','A red breakpoint dot flags a place to pause.']
  ],
  "Expressive": [
    ['spotlight','Spotlight','Light a phrase from the center.'],
    ['neon','Neon','Give the letters a soft phosphor glow.'],
    ['aurora','Aurora','Move a cool spectrum through the lettering.'],
    ['scan','Scanner','Sweep a narrow beam over the expression.'],
    ['pulse','Pulse','Breathe a halo around an important value.'],
    ['draw','Pen stroke','Draw and release a hand-marked underline.'],
    ['carbon','Carbon copy','A dark offset print gives the letters a raised edge.'],
    ['measure','Measure','A ruled baseline puts small tick marks under a value.'],
    ['march','Marching ants','A moving dashed line traces the top and bottom edges.']
  ],
  "Code review": [
    ['smell','Code smell','Rising green stink lines flag a suspicious design worth discussing.'],
    ['poop','Poo code','A small poop badge flags a particularly messy workaround in an informal review.'],
    ['bug','Confirmed bug','A red bug marks a reproduced defect or a wrong result.'],
    ['slow','Slow path','A snail marks a costly operation to measure.'],
    ['fragile','Fragile assumption','An amber fault line underlines code that depends on a brittle assumption.'],
    ['debt','Technical debt','A folded amber note marks a shortcut to revisit.'],
    ['dead','Unreachable path','Gray crosshatching identifies a branch you believe can never run.'],
    ['verified','Verified fix','A green circled check marks a fix you tested.'],
    ['idea','Refactor idea','A small light bulb flags an alternative worth exploring.'],
    ['favorite','Elegant solution','A gold star calls out a particularly clear or clever expression.']
  ],
  "Pointers": [
    ['manicule','Printer’s hand','Point to the entry point with an oversized pointing hand from the printed margin.'],
    ['big-arrow','Bouncing arrow','Use a large moving arrow to pick one operand out of a dense condition.'],
    ['viewfinder','Viewfinder','Four camera focus corners settle around the exact expression to inspect.']
  ],
  "Print and retail": [
    ['pencil-circle','Pencil circle','A tilted red oval flags a value for review, like a mark on a paper proof.'],
    ['coupon','Coupon edge','A perforated border sets a reusable fragment apart.'],
    ['page-peel','Page curl','A folded paper corner marks a line for a second look.'],
    ['burst','Sale starburst','A jagged sunburst calls out the single result worth noticing.'],
    ['ribbon','Ribbon','A folded ribbon gives a short identifier the weight of a headline.']
  ],
  "Signs and early web": [
    ['bulbs','Marquee bulbs','Two rows of gold lights chase along the edges of a key result.'],
    ['construction','Under construction','Moving hazard stripes mark a branch that is still a work in progress.'],
    ['new-flag','New flag','A small NEW pennant marks the call introduced in this revision.'],
    ['radar','Radar beacon','Expanding rings draw the eye to the start of a signal or event.']
  ],
  "Playful": [
    ['pointer','Pointer','A small bouncing hand points from above.'],
    ['confetti','Confetti','Scatter colored paper over a winning branch.'],
    ['bounce','Hop','Lift a token off its baseline.'],
    ['glitch','Color split','Briefly separate two colored shadows.'],
    ['orbit','Satellite','Send a tiny light around the text.'],
    ['sparkle','Sparkle','Twinkle a pair of little stars.'],
    ['pendulum','Pendulum','A small bob swings below the marked expression.'],
    ['fireflies','Fireflies','A pair of warm lights drift over the code.']
  ]
};
const classes = new Set(Object.values(groups).flat().map(item => item[0]));
const tags = new Set(['span','font','b','strong','i','em','u','s','mark']);
const animatedEffects = new Set(['aurora','scan','pulse','draw','pointer','confetti','bounce','glitch','orbit','sparkle','march','pendulum','fireflies','big-arrow','viewfinder','bulbs','construction','radar','smell']);
function safeStyle(name, value) {
  if (name === '--fx-cycle') return /^(?:0\.5|1|2|4|6|8)s$/.test(value);
  if (['color','background-color','text-decoration-color'].includes(name))
    return /^(#[\da-f]{3,8}|[a-z]+|(?:rgb|hsl)a?\([\d\s.,%/+\-]+\))$/i.test(value) && CSS.supports(name, value);
  if (name === 'font-size' && /^(?:\d+(?:\.\d+)?|\.\d+)em$/.test(value)) {
    const size = parseFloat(value);
    return size >= .1 && size <= 2;
  }
  return ({
    'font-size': /^(small|medium|large|larger)$/,
    'font-weight': /^(normal|bold|[1-9]00)$/,
    'font-style': /^(normal|italic)$/,
    'text-decoration-line': /^(underline|overline|line-through)$/,
    'text-decoration-style': /^(solid|double|dotted|dashed|wavy)$/
  })[name]?.test?.(value) === true;
}
function marker(token) {
  const raw = token.startsWith('/*') && token.endsWith('*/') ? token.slice(2,-2) :
    token.startsWith('<!--') && token.endsWith('-->') ? token.slice(4,-3) : '';
  const tag = /^<(\/?)([a-z]+)((?:\s+[\w-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*>$/i.exec(raw.trim());
  if (!tag) return;
  const name = tag[2].toLowerCase();
  if (!tags.has(name) || (tag[1] && tag[3].trim())) return;
  const spec = {name, close: !!tag[1], classes: [], style: []};
  for (const [,key,,value] of tag[3].matchAll(/([\w-]+)\s*=\s*(["'])(.*?)\2/g)) {
    if (key === 'class') {
      const names = value.trim().split(/\s+/);
      if (!names.every(n => classes.has(n))) return;
      spec.classes.push(...names);
    } else if (key === 'color' && name === 'font' && safeStyle('color',value)) spec.style.push(['color',value]);
    else if (key === 'size' && name === 'font' && /^(small|medium|large|[1-7])$/.test(value)) {
      const sizes = ['','.75em','.85em','1em','1.2em','1.4em','1.7em','2em'];
      spec.style.push(['font-size',sizes[Number(value)] || ({small:'.85em',medium:'1em',large:'1.25em'})[value]]);
    } else if (key === 'style') {
      for (const declaration of value.split(';').map(v=>v.trim()).filter(Boolean)) {
        const [prop, val, extra] = declaration.split(':').map(v=>v.trim());
        if (!prop || !val || extra !== undefined || !safeStyle(prop,val)) return;
        spec.style.push([prop,val]);
      }
    } else return;
  }
  return spec;
}
function parseSource(source, file) {
  const stack = [], pairs = [], removed = [];
  for (const token of microlight(source,file)) {
    if (token.kind !== 'comment') continue;
    const spec = marker(source.slice(token.start, token.end));
    if (!spec) continue;
    if (!spec.close) stack.push({...token, spec});
    else if (stack.at(-1)?.spec.name === spec.name) {
      const open = stack.pop();
      pairs.push({open,close:token});
      removed.push(open,token);
    } else stack.length = 0;
  }
  removed.sort((a,b)=>a.start-b.start);
  let text = '', from = 0;
  for (const t of removed) {
    text += source.slice(from,t.start);
    t.visible = text.length;
    from = t.end;
  }
  text += source.slice(from);
  return {text, ranges:pairs.map(({open,close})=>({start:open.visible,end:close.visible,spec:open.spec,order:open.start})).sort((a,b)=>a.order-b.order)};
}
function decorate(spec) {
  const span = document.createElement('span');
  span.classList.add('annotation','tag-'+spec.name,...spec.classes.map(n=>'fx-'+n));
  for (const [name,value] of spec.style) {
    span.style.setProperty(name,value);
    if (name === 'color') span.classList.add('custom-ink');
  }
  return span;
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
async function copyPlain(text) {
  try { await navigator.clipboard.writeText(text); }
  catch {
    const focus = document.activeElement;
    const field = element('textarea');
    field.style.cssText = 'position:fixed;left:-100vw;top:0';
    field.value = text; document.body.append(field); field.select();
    const ok = document.execCommand('copy');
    field.remove(); focus?.focus({preventScroll:true});
    if (!ok) throw Error('Clipboard unavailable');
  }
}
const examples = {
  smell: 'mutateGlobalState()',
  poop: 'retryWithSleep()',
  bug: 'items[count]',
  slow: 'rows.find(match)',
  fragile: 'fields[3]',
  debt: 'legacyFallback()',
  dead: 'return unreachable;',
  verified: 'i < count',
  idea: 'extractParser()',
  favorite: 'set.has(key)',
  added: 'cache.set(key, value)',
  removed: 'cache.clear()',
  breakpoint: 'dirty_eq(copy, line)',
  construction: 'return fallback;',
  bulbs: 'return winner;',
  manicule: 'parseArea(input)',
  burst: 'match = true',
  radar: 'emit(signal)',
  measure: 'line_len',
  coupon: 'slice(start, end)',
  ribbon: 'MAX_RETRIES'
};
function exampleFor(key) {return examples[key] || 'notify(value)';}

function buildSnippet(effect, code, mode, styles) {
  const declarations = styles.map(([property,value])=>property+': '+value).join('; ');
  const open = '<span class="'+effect+'"'+(declarations?' style="'+declarations+'"':'')+'>';
  const wrap = tag => mode==='html'?'<!--'+tag+'-->':'/*'+tag+'*/';
  return wrap(open)+code+wrap('</span>');
}

function initBuilder() {
  const $ = id => document.getElementById(id);
  const preset=$('preset'), form=$('builder-form'), copy=$('copy-generated');
  for (const [group,items] of Object.entries(groups)) {
    const choices=element('optgroup'); choices.label=group;
    for (const [key,name] of items) choices.append(new Option(name,key));
    preset.append(choices);
  }
  const initial=new URLSearchParams(location.search).get('effect');
  if (classes.has(initial)) {
    preset.value=initial;
    $('passage').value=exampleFor(initial);
  }
  let customPassage=false;
  function update() {
    const effect=preset.value, code=$('passage').value, mode=$('syntax-mode').value;
    const styles=[];
    if ($('use-ink').checked) styles.push(['color',$('ink').value]);
    if ($('scale').value) styles.push(['font-size',$('scale').value]);
    if ($('bold').checked) styles.push(['font-weight','bold']);
    if ($('italic').checked) styles.push(['font-style','italic']);
    $('cycle').disabled=!animatedEffects.has(effect);
    if (!$('cycle').disabled && $('cycle').value) styles.push(['--fx-cycle',$('cycle').value]);
    const snippet=buildSnippet(effect,code,mode,styles);
    const file=mode==='html'?'preview.html':'preview.c';
    const {text,ranges}=parseSource(snippet,file);
    const valid=Boolean(code) && text===code && ranges.some(r=>r.start===0 && r.end===code.length);
    $('generated').textContent=code?snippet:'';
    renderBuffer($('live-code'),code,valid?ranges:[],file);
    copy.disabled=!valid;
    $('builder-status').textContent=valid?'':code?
      'The markers do not form a pair around this passage. Check for an open string or comment, or add a newline after a line comment.':'Enter some code to generate a snippet.';
  }
  form.addEventListener('submit',event=>event.preventDefault());
  form.addEventListener('input',event=>{
    if (event.target===$('passage')) customPassage=true;
    if (event.target===$('ink')) $('use-ink').checked=true;
    update();
  });
  form.addEventListener('reset',()=>{customPassage=false;queueMicrotask(update);});
  copy.onclick=async()=>{
    try {await copyPlain($('generated').textContent);$('builder-status').textContent='Snippet copied.';}
    catch {$('generated').focus();const r=document.createRange();r.selectNodeContents($('generated'));const sel=getSelection();sel.removeAllRanges();sel.addRange(r);$('builder-status').textContent='Snippet selected. Press Ctrl+C or Cmd+C to copy.';}
  };
  update();
  return (key,example)=>{
    if (!customPassage) $('passage').value=example;
    preset.value=key;update();document.getElementById('builder').scrollIntoView({block:'start'});preset.focus({preventScroll:true});
  };
}

function guidePage() {
  const customize = initBuilder();
  const gallery = document.querySelector('#gallery');
  document.querySelector('#surprise').onclick = () => {
    const cards = [...gallery.querySelectorAll('article:not([hidden])')];
    if (!cards.length) return;
    const chosen = cards[Math.floor(Math.random()*cards.length)];
    chosen.scrollIntoView({block:'center'});
    chosen.querySelector('button').focus({preventScroll:true});
  };
  for (const [name,items] of Object.entries(groups)) {
    const section = element('section'), grid = element('div','gallery-grid');
    section.id = name.toLowerCase().replaceAll(' ','-'); section.append(element('h2','',name),grid);
    for (const [key,title,detail] of items) {
      const card = element('article','sample'), demo = element('div','demo');
      const spec = {name:'span',classes:[key],style:[]};
      const live = decorate(spec);
      demo.append(live);
      const body = element('div','sample-body');
      const button = element('button','','Copy snippet');
      const example=exampleFor(key);
      live.textContent=example;
      card.dataset.motion=animatedEffects.has(key)?'animated':'still';
      card.dataset.search=[name,key,title,detail].join(' ').toLowerCase();
      const snippet=buildSnippet(key,example,'c',[]);
      button.setAttribute('aria-label','Copy '+title+' snippet');
      button.onclick = async () => {
        try { await copyPlain(snippet); button.textContent = 'Copied'; }
        catch { button.textContent = 'Select snippet to copy'; }
        setTimeout(()=>button.textContent='Copy snippet',1800);
      };
      const edit=element('button','','Customize');
      edit.setAttribute('aria-label','Customize '+title);
      edit.onclick=()=>customize(key,example);
      const actions=element('div','sample-actions');actions.append(edit,button);
      body.append(element('h3','',title),element('p','',detail),element('pre','',snippet),actions);
      card.append(demo,body); grid.append(card);
    }
    gallery.append(section);
  }
  const search=document.getElementById('find-effect'), motion=document.getElementById('filter-motion');
  function filterGallery() {
    const words=search.value.trim().toLowerCase().split(/\s+/);
    let visible=0;
    for (const section of gallery.children) {
      let count=0;
      for (const card of section.querySelectorAll('article')) {
        card.hidden=!words.every(word=>card.dataset.search.includes(word)) || (motion.value && card.dataset.motion!==motion.value);
        if (!card.hidden) count++;
      }
      section.hidden=count===0;visible+=count;
      document.querySelector('.catalog-links a[href="#'+section.id+'"]').hidden=!count;
    }
    document.querySelector('#surprise').disabled=!visible;
    document.getElementById('matches').textContent=visible ? visible+' effects' : 'No matching effects. Try another search or motion setting.';
  }
  search.oninput=motion.onchange=filterGallery;filterGallery();
}

function parseManifest(text) {
  const entries = [], ids = new Set();
  for (const line of text.replace(/^\uFEFF/,'').split(/\r?\n/)) {
    if (!line.trim() || line.trimStart().startsWith('#')) continue;
    const pair = /^(\S+)\s+(.+)$/.exec(line.trim());
    if (!pair) throw Error('Each manifest entry needs an ID and filename.');
    const [,id,pathAndDate] = pair;
    // A trailing tab introduces metadata without reserving ordinary filename characters.
    const [path,added = '',extra] = pathAndDate.split('\t');
    const file = path.trimEnd();
    if (extra !== undefined || (added && !validAddedDate(added)))
      throw Error('Use a tab and a YYYY-MM-DD calendar date after the filename in manifest.txt.');
    if (ids.has(id) || /[\\\x00-\x1f]/.test(file) || file.split('/').some(p=>!p || p==='.' || p==='..'))
      throw Error('Invalid filename or duplicate ID in manifest.txt.');
    ids.add(id); entries.push({id,file,added});
  }
  return entries.sort((a,b)=>b.added.localeCompare(a.added));
}

function validAddedDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value+'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === value;
}

const addedDateFormat = new Intl.DateTimeFormat('en-US', {
  month:'short', day:'numeric', year:'numeric', timeZone:'UTC'
});
function displayAddedDate(time, added) {
  time.hidden = !added;
  time.dateTime = added;
  time.textContent = added ? 'Added '+addedDateFormat.format(new Date(added+'T00:00:00Z')) : '';
}

// Map an annotation through one replacement in the plain-text buffer.
function moveRanges(ranges, from, to, inserted) {
  const delta = inserted - (to-from);
  return ranges.flatMap(r => {
    if (to < r.start || (to === r.start && to !== from)) return [{...r,start:r.start+delta,end:r.end+delta}];
    if (from > r.end || (from === r.end && from !== to)) return [r];
    // A replacement inherits formatting when it starts and ends inside it.
    // Crossing an edge preserves only the surviving side of the annotation.
    const inside = from >= r.start && to <= r.end;
    const start = r.start < from ? r.start : inside ? from : from+inserted;
    const end = r.end > to ? r.end+delta : inside ? from+inserted : from;
    return end > start ? [{...r,start,end}] : [];
  });
}
function renderBuffer(editor, text, ranges, file) {
  const boundaries = new Set([0,text.length]), starts = [0], opens = new Map(), closes = new Map();
  const styled = [];
  for (const token of microlight(text,file)) {
    if (!token.kind) continue;
    let offset = token.start;
    if (token.kind === 'string') {
      for (const match of text.slice(token.start,token.end).matchAll(/\\(?:x[\da-fA-F]{2}|u[\da-fA-F]{4}|.)/g)) {
        const pos = token.start+match.index;
        if (pos>offset) styled.push({start:offset,end:pos,kind:'string'});
        offset = pos+match[0].length;
        styled.push({start:pos,end:offset,kind:'escape'});
      }
    }
    if (offset<token.end) styled.push({...token,start:offset});
  }
  for (const t of styled) { boundaries.add(t.start); boundaries.add(t.end); }
  for (let index = text.indexOf('\n'); index !== -1; index = text.indexOf('\n',index+1)) {
    boundaries.add(index); boundaries.add(index+1); starts.push(index+1);
  }
  for (const r of ranges) {
    if (r.start===r.end) continue;
    for (const [map,pos] of [[opens,r.start],[closes,r.end]]) {
      boundaries.add(pos);
      if (!map.has(pos)) map.set(pos,[]);
      map.get(pos).push(r);
    }
  }

  const fragment = document.createDocumentFragment();
  let row, content, parent, active = [], tokenIndex=0;
  function newLine(index) {
    row = element('div','line'); row.dataset.line = index+1;
    content = element('span','line-content'); row.append(content); fragment.append(row);
  }
  function mountActive() {
    parent = content;
    for (const r of active) { const span=decorate(r.spec); parent.append(span); parent=span; }
  }
  let lineIndex=0, newParents=true;
  newLine(lineIndex);
  const points = [...boundaries].sort((a,b)=>a-b);
  for (let i=0;i<points.length-1;i++) {
    const pos = points[i], end = points[i+1];
    if (closes.has(pos)) { active=active.filter(r=>!closes.get(pos).includes(r)); newParents=true; }
    if (opens.has(pos)) { active.push(...opens.get(pos)); newParents=true; }
    const part = text.slice(pos,end);
    if (part === '\n') {
      if (!content.textContent) content.append(element('br'));
      newLine(++lineIndex); newParents=true; continue;
    }
    if (newParents) { mountActive(); newParents=false; }
    while (styled[tokenIndex]?.end <= pos) tokenIndex++;
    const token = styled[tokenIndex];
    if (token && token.start <= pos && pos < token.end) parent.append(element('span',token.kind,part));
    else parent.append(document.createTextNode(part));
  }
  if (!content.textContent) content.append(element('br'));
  editor.style.setProperty('--digits',Math.max(2,String(starts.length).length));
  editor.replaceChildren(fragment);
  return starts;
}
function editorPage() {
  const $ = id => document.getElementById(id);
  const editor=$('editor'), viewport=$('viewport'), block=$('block');
  let files=[], current, original='', model={text:'',ranges:[]}, starts=[0];
  let past=[], future=[], composing=false, dirty=false, request=0;
  let options=[], active=0, pending=null, timer, frame=0;
  const announce = (msg,persistent=false) => {
    clearTimeout(timer); $('notice').textContent=msg; $('notice').hidden=!msg;
    if (msg && !persistent) timer=setTimeout(()=>{$('notice').hidden=true;},2400);
  };
  function beforeLeave(e) { e.preventDefault(); e.returnValue=''; }
  function trackChanges() {
    const changed = model.text !== original;
    if (changed !== dirty) {
      dirty=changed;
      if (dirty) window.addEventListener('beforeunload',beforeLeave);
      else window.removeEventListener('beforeunload',beforeLeave);
    }
    $('modified').textContent=dirty?'Modified':'';
  }
  function offset(node,index) {
    if (node === editor) return starts[index] ?? model.text.length;
    const el=node?.nodeType===1?node:node?.parentElement;
    const line=el?.closest('.line');
    if (!line || !editor.contains(line)) return null;
    const range=document.createRange();
    range.selectNodeContents(line); range.setEnd(node,index);
    return (starts[Number(line.dataset.line)-1] ?? 0)+range.toString().length;
  }
  function selection() {
    const s=window.getSelection();
    if (!s.rangeCount) return null;
    const anchor=offset(s.anchorNode,s.anchorOffset), focus=offset(s.focusNode,s.focusOffset);
    return anchor===null || focus===null ? null : {anchor,focus,from:Math.min(anchor,focus),to:Math.max(anchor,focus)};
  }
  function lineAt(pos) {
    let lo=0,hi=starts.length;
    while (lo+1<hi) { const mid=(lo+hi)>>1; if (starts[mid]<=pos) lo=mid; else hi=mid; }
    return lo;
  }
  function point(pos) {
    pos=Math.max(0,Math.min(pos,model.text.length));
    const line=lineAt(pos), wrapper=editor.children[line].firstChild;
    let left=pos-starts[line];
    const walk=document.createTreeWalker(wrapper,NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const n=walk.currentNode;
      if (left<=n.length) return [n,left];
      left-=n.length;
    }
    return [wrapper,0];
  }
  function place(anchor,focus=anchor) {
    const a=point(anchor), f=point(focus);
    window.getSelection().setBaseAndExtent(...a,...f);
  }
  function updateCaret(reveal=false) {
    const s=selection(), focused=document.activeElement===editor;
    block.hidden=true; editor.classList.remove('block-active');
    if (!s || composing) return;
    const line=lineAt(s.focus);
    const prefix=model.text.slice(starts[line],s.focus);
    let col=0; for (const c of prefix) col=c==='\t'?col+8-col%8:col+1;
    $('position').textContent='Ln '+(line+1)+', Col '+(col+1);
    if (!focused || s.from!==s.to) return;
    const r=document.createRange(), p=point(s.focus);
    r.setStart(...p); r.collapse(true);
    let rect=r.getBoundingClientRect();
    if (!rect.height) rect=editor.children[line].firstChild.getBoundingClientRect();
    const view=viewport.getBoundingClientRect(), row=editor.children[line].getBoundingClientRect();
    const size=parseFloat(getComputedStyle(editor).fontSize);
    if (reveal) {
      if (row.top<view.top) viewport.scrollTop+=row.top-view.top-3;
      else if (row.bottom>view.top+viewport.clientHeight) viewport.scrollTop+=row.bottom-view.top-viewport.clientHeight+3;
      const inset=(Number(editor.style.getPropertyValue('--digits'))+2)*size*.602;
      if (rect.left<view.left+inset) viewport.scrollLeft+=rect.left-view.left-inset;
      if (rect.left>view.left+viewport.clientWidth-size) viewport.scrollLeft+=rect.left-view.left-viewport.clientWidth+size;
      if (row.top<view.top || row.bottom>view.bottom || rect.left<view.left || rect.right>view.right) { queueCaret(); return; }
    }
    block.style.left=(rect.left-view.left+viewport.scrollLeft)+'px';
    block.style.top=(row.top-view.top+viewport.scrollTop)+'px';
    block.style.width=(size*.602)+'px'; block.style.height=row.height+'px';
    block.hidden=false; editor.classList.add('block-active');
  }
  function queueCaret() { cancelAnimationFrame(frame); frame=requestAnimationFrame(()=>updateCaret()); }
  function paint() { starts=renderBuffer(editor,model.text,model.ranges,current?.file||''); trackChanges(); }
  function snapshot(s=selection()) { return {model,anchor:s?.anchor??0,focus:s?.focus??0}; }
  function replace(from,to,value,after,previous) {
    value=value.replace(/\r\n?/g,'\n');
    past.push(previous||snapshot()); if(past.length>200) past.shift(); future=[];
    model={text:model.text.slice(0,from)+value+model.text.slice(to),ranges:moveRanges(model.ranges,from,to,value.length)};
    paint(); const destination=after??[from+value.length,from+value.length];
    place(...destination); updateCaret(true);
  }
  function historyStep(back) {
    const stack=back?past:future;
    if (!stack.length) return;
    (back?future:past).push(snapshot());
    const item=stack.pop(); model=item.model; paint(); place(item.anchor,item.focus); updateCaret(true);
  }
  function selectedReplace(value) { const s=selection(); if(s) replace(s.from,s.to,value); }
  editor.addEventListener('beforeinput',e=>{
    if (composing || e.isComposing || !e.cancelable) return;
    const type=e.inputType, s=selection(); if (!s) return;
    if (type==='historyUndo' || type==='historyRedo') { e.preventDefault(); historyStep(type==='historyUndo'); return; }
    let from=s.from,to=s.to;
    const dest=e.getTargetRanges?.()[0];
    if (dest) {
      from=offset(dest.startContainer,dest.startOffset)??from;
      to=offset(dest.endContainer,dest.endOffset)??to;
    }
    let value;
    if (type==='insertText' || type==='insertReplacementText') value=e.data??e.dataTransfer?.getData('text/plain')??'';
    else if (type==='insertParagraph' || type==='insertLineBreak') {
      value='\n'+(/^\s*/.exec(model.text.slice(starts[lineAt(from)],from))[0]);
    } else if (type.startsWith('delete')) {
      value='';
      if (from===to) {
        if (/Backward$/.test(type)) from=Math.max(0,from-([...model.text.slice(0,from)].at(-1)?.length||0));
        else if (/Forward$/.test(type)) to+=String.fromCodePoint(model.text.codePointAt(to)??0).length;
      }
    } else { e.preventDefault(); return; }
    e.preventDefault(); replace(from,to,value);
  });
  let compositionSnapshot=null;
  editor.addEventListener('compositionstart',()=>{compositionSnapshot=snapshot();composing=true;block.hidden=true;editor.classList.remove('block-active');});
  function reconcile() {
    const next=Array.from(editor.children).every(n=>n.classList.contains('line')) ?
      Array.from(editor.children,n=>n.textContent).join('\n') : editor.innerText;
    if (next===model.text) return;
    let from=0,oldEnd=model.text.length,newEnd=next.length;
    while(from<oldEnd&&from<newEnd&&model.text[from]===next[from]) from++;
    while(oldEnd>from&&newEnd>from&&model.text[oldEnd-1]===next[newEnd-1]) {oldEnd--;newEnd--;}
    replace(from,oldEnd,next.slice(from,newEnd),null,compositionSnapshot);
  }
  editor.addEventListener('compositionend',()=>{composing=false;reconcile();compositionSnapshot=null;});
  editor.addEventListener('input',()=>{if(!composing) reconcile();});
  editor.addEventListener('paste',e=>{e.preventDefault();selectedReplace(e.clipboardData.getData('text/plain'));});
  for (const action of ['copy','cut']) editor.addEventListener(action,e=>{
    const s=selection(); if(!s) return;
    e.preventDefault();e.clipboardData.setData('text/plain',model.text.slice(s.from,s.to));
    if(action==='cut' && s.from<s.to) replace(s.from,s.to,'');
  });
  editor.addEventListener('drop',e=>e.preventDefault());
  editor.addEventListener('keydown',e=>{
    if (e.isComposing) return;
    const cmd=e.ctrlKey||e.metaKey, key=e.key.toLowerCase();
    if(cmd && (key==='z'||key==='y')) { e.preventDefault();historyStep(key==='z' && !e.shiftKey);return; }
    if(cmd && key==='a') {e.preventDefault();place(0,model.text.length);return;}
    if(e.key==='Escape') {$('open').focus();return;}
    if(e.key!=='Tab') return;
    e.preventDefault(); const s=selection(); if (!s) return;
    if(!e.shiftKey && s.from===s.to) {selectedReplace('\t');return;}
    const begin=starts[lineAt(s.from)], last=lineAt(Math.max(s.from,s.to-1));
    const end=starts[last+1]===undefined?model.text.length:starts[last+1]-1;
    let text=model.text, ranges=model.ranges;
    for (let line=last;line>=lineAt(begin);line--) {
      const pos=starts[line];
      const remove=e.shiftKey ? (/^(?:\t| {1,8})/.exec(text.slice(pos))?.[0].length||0) : 0;
      const insert=e.shiftKey?'':'\t';
      if (!remove && !insert) continue;
      ranges=moveRanges(ranges,pos,pos+remove,insert.length);
      text=text.slice(0,pos)+insert+text.slice(pos+remove);
    }
    if (text===model.text) return;
    past.push(snapshot(s)); if (past.length>200) past.shift(); future=[];
    const delta=text.length-model.text.length;
    model={text,ranges};paint();
    if(s.from===s.to) place(Math.max(begin,s.from+delta));
    else place(begin,end+delta);
    updateCaret(true);
  });
  document.addEventListener('selectionchange',queueCaret);
  for(const event of ['focus','blur']) editor.addEventListener(event,queueCaret);
  window.addEventListener('resize',queueCaret); document.fonts.ready.then(queueCaret);

  function closePicker(focus=false) {
    $('panel').hidden=true;$('open').setAttribute('aria-expanded','false');$('query').setAttribute('aria-expanded','false');
    if(focus) $('open').focus();
  }
  function showOptions() {
    const q=$('query').value.trim().toLowerCase();
    options=files.filter(x=>(x.file+' '+x.id).toLowerCase().includes(q));
    active=Math.min(Math.max(active,0),Math.max(0,options.length-1));
    const list=$('file-list');list.replaceChildren();
    options.forEach((item,i)=>{
      const opt=element('div');opt.id='option-'+i;opt.setAttribute('role','option');opt.setAttribute('aria-selected',i===active);
      const label=element('span','file-label');
      const time=element('time','added-date');
      displayAddedDate(time,item.added);
      label.append(element('span','',item.file),time);
      opt.append(label,element('small','',item.id));opt.onmousedown=e=>e.preventDefault();opt.onclick=()=>choose(item);
      list.append(opt);
    });
    if(!options.length) {list.append(element('div','empty','No matching files'));$('query').removeAttribute('aria-activedescendant');}
    else {$('query').setAttribute('aria-activedescendant','option-'+active);list.children[active].scrollIntoView({block:'nearest'});}
  }
  function openPicker() {
    $('panel').hidden=false;$('query').value='';active=Math.max(0,files.indexOf(current));$('open').setAttribute('aria-expanded','true');
    $('query').setAttribute('aria-expanded','true');showOptions();$('query').focus();
  }
  $('open').onclick=()=>$('panel').hidden?openPicker():closePicker(true);
  $('query').oninput=()=>{active=0;showOptions();};
  $('query').onkeydown=e=>{
    if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){
      e.preventDefault();active=e.key==='Home'?0:e.key==='End'?options.length-1:active+(e.key==='ArrowDown'?1:-1);showOptions();
    } else if(e.key==='Enter' && options[active]) {e.preventDefault();choose(options[active]);}
    else if(e.key==='Escape') {e.preventDefault();closePicker(true);}
  };
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('.picker')) closePicker();});
  document.querySelector('.picker').addEventListener('focusout',e=>{if(!e.currentTarget.contains(e.relatedTarget)) closePicker();});
  document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openPicker();}});
  function choose(file) {
    closePicker();
    if(file===current) {++request;dirtyGuardOff();editor.contentEditable='true';editor.focus();return;}
    if(dirty) {
      pending=file;$('guard').hidden=false;$('guard-text').textContent='Discard edits to '+current.file+' and open '+file.file+'?';$('keep').focus();
    } else load(file);
  }
  $('keep').onclick=()=>{pending=null;$('guard').hidden=true;editor.focus();};
  $('discard').onclick=()=>{const next=pending;pending=null;$('guard').hidden=true;if(next) load(next);};
  function dirtyGuardOff() {pending=null;$('guard').hidden=true;}
  async function load(item,initial=false) {
    const serial=++request;
    dirtyGuardOff();editor.contentEditable='false';announce('');
    try {
      const path=item.file.split('/').map(encodeURIComponent).join('/');
      const response=await fetch('./shared/'+path);
      if(!response.ok) throw Error('Could not load '+item.file+' (HTTP '+response.status+').');
      const source=await response.text();
      if(serial!==request) return;
      const parsed=parseSource(source.replace(/\r\n?/g,'\n'),item.file);
      current=item;model=parsed;original=parsed.text;past=[];future=[];paint();
      editor.contentEditable='true';$('filename').textContent=item.file;displayAddedDate($('selected-date'),item.added);$('status-file').textContent=item.file;
      $('raw-source').href='./shared/'+path;$('raw-source').hidden=false;
      const ext=item.file.split('.').pop().toLowerCase();
      $('language').textContent=({go:'Go',c:'C',js:'JavaScript',ts:'TypeScript',py:'Python',html:'HTML',css:'CSS',md:'Markdown',rs:'Rust',cpp:'C++'})[ext] || ext;
      document.title=item.file+' | Source Folio';
      const url=new URL(location.href), requested=initial?Number(url.searchParams.get('line')):0;
      const showcase=initial && !url.searchParams.has('line') && !url.searchParams.has('id') && !url.searchParams.has('file') && item.file==='day03.go';
      const line=Math.min(starts.length,Math.max(1,Math.trunc(requested)|| (showcase?42:1)));
      const caret=showcase?Math.min(line+4,starts.length):line;
      if (!initial) { url.searchParams.delete('file');url.searchParams.set('id',item.id); }
      if(!initial) url.searchParams.delete('line');
      history.replaceState(null,'',url);
      await document.fonts.ready;if(serial!==request) return;
      editor.focus({preventScroll:true});place(starts[caret-1]);
      viewport.scrollTop=line===1?0:editor.children[line-1].offsetTop-12;viewport.scrollLeft=0;updateCaret();
    } catch(error) {
      if(serial!==request) return;
      editor.contentEditable=current?'true':'false';announce(error.message,true);$('open').focus();
    }
  }
  $('copy').onclick=async()=>{
    if(!current) return;
    try {await copyPlain(model.text);announce('Code copied');}
    catch {editor.focus();place(0,model.text.length);announce('Code selected. Press Ctrl+C or Cmd+C to copy.');}
  };
  $('share').onclick=async()=>{
    if(!current) return;
    const url=new URL(location.href);url.searchParams.set('id',current.id);
    try {await copyPlain(url.href);announce('File link copied');} catch {announce(url.href,true);}
  };
  async function init() {
    try {
      const r=await fetch('./manifest.txt');if(!r.ok) throw Error('Could not load manifest.txt (HTTP '+r.status+').');
      files=parseManifest(await r.text());if(!files.length) throw Error('No files listed in manifest.txt.');
      const params=new URL(location.href).searchParams;
      const id=params.get('id'), file=params.get('file');
      const entry=id!==null?files.find(x=>x.id===id):file!==null?files.find(x=>x.file===file):files[0];
      if(!entry) throw Error('File not found in manifest.txt. Choose a shared file above.');
      await load(entry,true);
    } catch(error) {announce(error.message,true);}
  }
  init();
}
if (document.querySelector('#editor')) editorPage();
if (document.querySelector('#gallery')) guidePage();
