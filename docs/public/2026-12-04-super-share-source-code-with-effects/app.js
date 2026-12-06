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
                tokens.push({start, end:pos-1, kind, raw:tokenType===11 && go});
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

const groups = [
  {name:'Practical', description:'Everyday formatting for technical explanations, important values, code comparisons and places that deserve closer inspection.', effects:[
    {key:'marker', title:'Marker', example:'validate(input)', description:'Highlight a key expression with a muted background while preserving the readability of the source.', keywords:['highlight','emphasis']},
    {key:'underline', title:'Underline', example:'parseResponse(data)', description:'Draw attention to a function, identifier or operation without changing its background.', keywords:['highlight','emphasis']},
    {key:'warning', title:'Warning', example:'items[index]', description:'Mark an expression that requires additional verification, such as an unchecked index or an uncertain assumption.', keywords:['validation','bounds','review','caution']},
    {key:'strike', title:'Strikeout', example:'legacyHandler()', description:'Identify obsolete or superseded source while keeping the original text visible and readable.', keywords:['deprecated','obsolete']},
    {key:'large', title:'Large type', example:'MAX_RETRIES', description:'Enlarge an important identifier or expression to establish a stronger visual hierarchy.', keywords:['size','emphasis']},
    {key:'added', title:'Diff addition', example:'cache.set(key, value)', description:'Identify an addition in an author-prepared code comparison using a green background and side rule.', note:'Author-applied comparison marker; does not calculate a diff.', keywords:['compare','new']},
    {key:'removed', title:'Diff removal', example:'cache.clear()', description:'Identify source being removed or replaced using a red treatment and strike-through.', note:'Author-applied comparison marker; does not calculate a diff.', keywords:['compare','delete']},
    {key:'breakpoint', title:'Breakpoint', example:'process(request)', description:"Mark a point where the reader should pause and examine the program's behavior.", note:'Visual annotation only; does not set a debugger breakpoint.', keywords:['pause','inspect']}
  ]},
  {name:'Expressive', description:'More pronounced visual emphasis for important expressions, demonstrations and guided explanations. Animated effects remain still until preview animation is enabled.', effects:[
    {key:'spotlight', title:'Spotlight', example:'result.total', description:'Place a soft area of illumination behind the central expression of an explanation.', keywords:['highlight','focus']},
    {key:'scan', title:'Scanner', example:'buffer.length', description:'Sweep a restrained band of light over source to draw attention to an inspection or validation step.', keywords:['inspection','validation']},
    {key:'pulse', title:'Pulse', example:'state.ready', description:'Use a slow, subtle halo to emphasize an important state or condition without moving the source text.', keywords:['halo','state']},
    {key:'draw', title:'Pen stroke', example:'normalize(input)', description:'Emphasize an operation with a hand-drawn underline that gradually extends beneath the source.', keywords:['underline','handwritten']},
    {key:'march', title:'Marching ants', example:'selectedRange', description:'Mark a selected expression with moving dashed boundaries along its top and bottom edges.', keywords:['selection','border']}
  ]},
  {name:'Code review', description:'Visual review annotations for communicating suspected problems, confirmed defects, maintenance concerns and possible improvements.', effects:[
    {key:'smell', title:'Code smell', example:'mutateGlobalState()', description:'Flag a design or implementation pattern that deserves discussion, without asserting that it is necessarily incorrect.', keywords:['design','suspicious']},
    {key:'poop', title:'Poo code', example:'retryWithSleep()', description:'Informally identify a particularly awkward workaround or implementation that should be reconsidered.', keywords:['messy','workaround']},
    {key:'bug', title:'Confirmed bug', example:'items[count]', description:'Identify a passage associated with a reproduced defect or a known incorrect result.', keywords:['defect','bounds']},
    {key:'slow', title:'Slow path', example:'rows.find(match)', description:'Identify an operation that may be expensive or that deserves performance measurement.', keywords:['performance','profiling','cost']},
    {key:'debt', title:'Technical debt', example:'legacyFallback()', description:'Mark an intentional shortcut, compatibility workaround or maintenance obligation to revisit later.', keywords:['maintenance','legacy']},
    {key:'dead', title:'Unreachable path', example:'return unreachable;', language:'c', description:"Identify source that the author believes cannot be reached during execution, while preserving the text's readability.", keywords:['dead','skull']},
    {key:'idea', title:'Refactor idea', example:'extractParser()', description:'Draw attention to an expression or operation that suggests a possible structural improvement.', keywords:['refactor','improvement']}
  ]},
  {name:'Pointers', description:'Direct attention to an exact location in the source, such as an entry point, a significant operand or a value that should be inspected.', effects:[
    {key:'manicule', title:"Printer's hand", example:'parseArea(input)', description:'Use a traditional pointing-hand symbol to identify an important entry point or expression.', keywords:['pointer','entry']},
    {key:'big-arrow', title:'Bouncing arrow', example:'request.timeout', description:'Point toward a specific operand with a large arrow that moves gently without displacing the source text.', keywords:['pointer','operand']},
    {key:'viewfinder', title:'Viewfinder', example:'response.status', description:'Surround a value with a softly fading inspection frame that keeps the expression continuously readable.', keywords:['inspect','frame']}
  ]},
  {name:'Print and retail', description:'Formatting inspired by printed annotations, coupons and editorial ribbons, adapted to short passages of source code.', effects:[
    {key:'pencil-circle', title:'Pencil circle', example:'timeoutMs', description:'Circle a specific value with an irregular red outline, resembling a handwritten review mark.', keywords:['handwritten','review','circle']},
    {key:'coupon', title:'Coupon edge', example:'slice(start, end)', description:'Surround a reusable expression with a perforated-looking border that visually separates it from surrounding source.', keywords:['border','reuse']},
    {key:'ribbon', title:'Ribbon', example:'DEFAULT_LIMIT', description:'Give an important constant or short identifier the appearance of a folded editorial ribbon.', keywords:['constant','headline']}
  ]},
  {name:'Signs and early web', description:'Decorative effects inspired by illuminated signs and early interactive interfaces. These are best reserved for short, deliberately emphasized passages.', effects:[
    {key:'bulbs', title:'Marquee bulbs', example:'return winner;', language:'c', description:'Surround a significant result with padded rows of warm lights that fade in staggered groups.', keywords:['lights','result']},
    {key:'radar', title:'Radar beacon', example:'emit(signal)', description:'Mark the origin of an event or signal with a small beacon and expanding rings.', keywords:['event','signal']}
  ]},
  {name:'Playful', description:'Informal visual treatments for demonstrations, tutorials and source examples where a more expressive presentation is appropriate.', effects:[
    {key:'confetti', title:'Confetti', example:'return success;', language:'c', description:'Celebrate a successful branch, completed operation or deliberately emphasized result with small animated particles.', keywords:['celebrate','success']},
    {key:'orbit', title:'Satellite', example:'currentState', description:'Draw attention to a short expression with a small light that travels around its boundary.', keywords:['light','orbit']},
    {key:'sparkle', title:'Sparkle', example:'optimizedResult', description:'Add a subtle decorative glint to a result or expression that deserves a moment of attention.', keywords:['glint','result']}
  ]},
  {name:'Materials and light', description:'Material-inspired visual emphasis for passages associated with urgency, heat or intensive activity.', effects:[
    {key:'fire', title:'Fire', example:'rebuildIndex()', description:'Emphasize a hot path, expensive operation or urgent issue with a warm animated edge beneath the source.', keywords:['urgent','heat','performance']}
  ]}
];
const effectsByKey = new Map(groups.flatMap(group=>group.effects.map(effect=>[effect.key,effect])));
const classes = new Set(effectsByKey.keys());
const formatTags = new Set(['span','font','b','strong','i','em','u','s','mark']);
const animatedEffects = new Set(['scan','pulse','draw','march','smell','big-arrow','viewfinder','bulbs','radar','confetti','orbit','sparkle','fire']);
const builtinTypes = /^(?:bool|byte|chan|double|error|float(?:32|64)?|int(?:8|16|32|64)?|long|rune|string|uint(?:8|16|32|64|ptr)?|void)$/;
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
  if (!formatTags.has(name) || (tag[1] && tag[3].trim())) return;
  const spec = {name, close: !!tag[1], classes: [], style: []};
  for (const [,key,,value] of tag[3].matchAll(/([\w-]+)\s*=\s*(["'])(.*?)\2/g)) {
    if (key === 'class' && name === 'span') {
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
  const stack=[], pairs=[], removed=[];
  for (const token of microlight(source,file)) {
    if (token.kind!=='comment') continue;
    const spec=marker(source.slice(token.start,token.end));
    if (!spec) continue;
    if (!spec.close) stack.push({...token,spec});
    else if (stack.at(-1)?.spec.name===spec.name) {
      const open=stack.pop();
      pairs.push({open,close:token});removed.push(open,token);
    }
  }
  removed.sort((a,b)=>a.start-b.start);
  let text='', from=0;
  for (const token of removed) {
    text+=source.slice(from,token.start);token.visible=text.length;from=token.end;
  }
  text+=source.slice(from);
  const ranges=pairs.sort((a,b)=>a.open.start-b.open.start).map(({open,close})=>({
    start:open.visible,end:close.visible,order:open.start,spec:open.spec
  }));
  return {text,ranges};
}
function decorate(spec) {
  const span=document.createElement('span');
  span.classList.add('annotation','tag-'+spec.name,...spec.classes.map(name=>'fx-'+name));
  for (const [name,value] of spec.style) {
    span.style.setProperty(name,value);
    if (name==='color') span.classList.add('custom-ink');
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
function exampleFor(key) {return effectsByKey.get(key)?.example || effectsByKey.get('marker').example;}

function buildSnippet(effect, code, mode, styles) {
  const declarations = styles.map(([property,value])=>property+': '+value).join('; ');
  const open = '<span class="'+effect+'"'+(declarations?' style="'+declarations+'"':'')+'>';
  const wrap = tag => mode==='html'?'<!--'+tag+'-->':'/*'+tag+'*/';
  return wrap(open)+code+wrap('</span>');
}

function initBuilder() {
  const $ = id => document.getElementById(id);
  const preset=$('preset'), form=$('builder-form'), copy=$('copy-generated');
  for (const group of groups) {
    const choices=element('optgroup'); choices.label=group.name;
    for (const effect of group.effects) choices.append(new Option(effect.title,effect.key));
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
    const file=mode==='html'?'preview.html':'preview.'+(effectsByKey.get(effect).language || 'js');
    const {text,ranges}=parseSource(snippet,file);
    const valid=Boolean(code) && text===code && ranges.some(r=>r.start===0 && r.end===code.length);
    $('generated').textContent=code?snippet:'';
    renderBuffer($('live-code'),code,valid?ranges:[],file);
    copy.disabled=!valid;
    copy.textContent='Copy snippet';
    $('cycle-help').textContent=animatedEffects.has(effect)?
      'Preset timing is recommended. Longer cycles are generally less distracting.':'This effect does not use animation.';
    $('builder-status').dataset.invalid=String(!valid);
    $('builder-status').textContent=valid?'Ready to copy.':code?
      'The formatting markers cannot surround this passage. Check for an unclosed string or comment. If the passage ends with a line comment, add a newline.':'Enter the source you want to emphasize.';
  }
  form.addEventListener('submit',event=>event.preventDefault());
  form.addEventListener('input',event=>{
    if (event.target===$('passage')) customPassage=true;
    if (event.target===preset && !customPassage) $('passage').value=exampleFor(preset.value);
    if (event.target===$('ink')) $('use-ink').checked=true;
    update();
  });
  form.addEventListener('reset',()=>{customPassage=false;queueMicrotask(update);});
  copy.onclick=async()=>{
    try {
      await copyPlain($('generated').textContent);
      $('builder-status').textContent='Snippet copied.';copy.textContent='Copied';
      setTimeout(()=>copy.textContent='Copy snippet',1800);
    } catch {
      selectSource($('generated'));
      $('builder-status').textContent='Automatic copying is unavailable. The snippet is selected; press Ctrl+C or Cmd+C to copy it.';
    }
  };
  update();
  return (key,example)=>{
    if (!customPassage) $('passage').value=example;
    preset.value=key;update();location.hash='builder';preset.focus({preventScroll:true});
  };
}

function selectSource(node) {
  node.focus({preventScroll:true});
  const range=document.createRange();range.selectNodeContents(node);
  const selection=getSelection();selection.removeAllRanges();selection.addRange(range);
}

function guidePage() {
  const customize = initBuilder();
  const gallery = document.querySelector('#gallery');
  const animationControls=[document.getElementById('guide-animate'),document.getElementById('guide-animate-library')];
  for(const control of animationControls)control.onchange=()=>{
    for(const other of animationControls)other.checked=control.checked;
    document.body.dataset.motion=control.checked?'on':'off';
  };
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const showMotionPreference=()=>{
    document.querySelectorAll('.reduced-motion-message').forEach(node=>node.hidden=!reducedMotion.matches);
  };
  reducedMotion.addEventListener('change',showMotionPreference);showMotionPreference();
  const status=document.getElementById('guide-copy-status');
  let statusTimer;
  function copyAction(button, source, disclosure) {
    const label=button.textContent;
    button.onclick=async()=>{
      try {
        await copyPlain(source.textContent);button.textContent='Copied';
        setTimeout(()=>button.textContent=label,1800);
        status.textContent='Copied.';
      } catch {
        if(disclosure)disclosure.open=true;
        selectSource(source);
        source.scrollIntoView({block:'nearest'});
        status.textContent='Automatic copying is unavailable. The source is selected; press Ctrl+C or Cmd+C to copy it.';
      }
      clearTimeout(statusTimer);statusTimer=setTimeout(()=>status.textContent='',6000);
    };
  }
  document.querySelector('#surprise').onclick = () => {
    const cards = [...gallery.querySelectorAll('article:not([hidden])')];
    if (!cards.length) return;
    const chosen = cards[Math.floor(Math.random()*cards.length)];
    chosen.scrollIntoView({block:'center'});
    chosen.querySelector('.effect-actions button').focus({preventScroll:true});
  };
  for (const group of groups) {
    const section = element('section'), grid = element('div','gallery-grid');
    section.id = group.name.toLowerCase().replaceAll(' ','-');
    section.className='effect-category';
    section.append(element('h3','',group.name),element('p','guide-prose',group.description),grid);
    for (const effect of group.effects) {
      const {key,title,example,description}=effect;
      const card = element('article','effect-card');
      card.id='effect-'+key;card.dataset.effect=key;
      card.dataset.motion=animatedEffects.has(key)?'animated':'still';
      card.dataset.search=[group.name,key,title,description,example,...effect.keywords].join(' ').toLowerCase();
      const snippet=buildSnippet(key,example,'c',[]);
      const heading=element('div','effect-heading');
      heading.append(element('h4','',title),element('span','effect-motion',animatedEffects.has(key)?'Animated':'Static'));
      const overview=element('div','effect-overview');
      overview.append(heading,element('p','effect-description',description));
      const demo=element('div','effect-preview');
      demo.tabIndex=0;demo.setAttribute('role','region');demo.setAttribute('aria-label',title+' preview');
      const preview=element('div','source-render');
      const parsed=parseSource(snippet,'preview.'+(effect.language || 'js'));
      renderBuffer(preview,parsed.text,parsed.ranges,'preview.'+(effect.language || 'js'));demo.append(preview);
      const body=element('div','effect-reference');
      const className=element('p','effect-class','Effect class ');className.append(element('code','',key));
      const disclosure=element('details','effect-syntax');
      const source=element('pre','',snippet);source.tabIndex=0;source.setAttribute('aria-label',title+' source snippet');
      disclosure.append(element('summary','','Show syntax'),source);
      body.append(className);
      if(effect.note)body.append(element('p','guide-caption',effect.note));
      body.append(disclosure);
      const edit=element('button','guide-button','Customize');
      edit.setAttribute('aria-label','Customize '+title);
      edit.onclick=()=>customize(key,example);
      const button=element('button','guide-button primary','Copy snippet');
      button.setAttribute('aria-label','Copy '+title+' snippet');copyAction(button,source,disclosure);
      const actions=element('div','effect-actions');actions.append(edit,button);
      card.append(overview,demo,body,actions); grid.append(card);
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
    const filtered=search.value.trim() || motion.value;
    document.getElementById('matches').textContent=visible?(filtered?visible+' of '+classes.size+' effects':visible+' effects'):'No matching effects.';
    document.getElementById('gallery-empty').hidden=visible>0;
  }
  search.oninput=motion.onchange=filterGallery;filterGallery();
  document.getElementById('clear-filters').onclick=()=>{
    search.value='';motion.value='';filterGallery();search.focus();
  };
  for(const node of document.querySelectorAll('[data-source-preview]')) {
    const source=node.textContent, file=node.dataset.file || 'preview.c';
    node.tabIndex=0;node.setAttribute('role','region');
    const previewTitle=node.closest('article')?.querySelector('h4')?.textContent;
    node.setAttribute('aria-label',previewTitle?previewTitle+' source preview':'Reader appearance');
    const parsed=parseSource(source,file);
    const custom=node.closest('figure')?.previousElementSibling;
    let profile;
    if(source.includes('// note:') && custom?.querySelector('pre')) {
      profile=validateCustomProfile(JSON.parse(custom.querySelector('pre').textContent));
    }
    renderBuffer(node,parsed.text,parsed.ranges,file,profile);
    if(profile)for(const marker of node.querySelectorAll('.comment-marker'))marker.style.color=profile.commentMarker.color;
    const clean=node.parentElement.querySelector('[data-clean-source]');
    if(clean)clean.textContent=parsed.text;
  }
  for(const figure of document.querySelectorAll('.source-example')) {
    const button=figure.querySelector('[data-copy-source]'), source=figure.querySelector('pre');
    if(button && source) {
      if(source.textContent.trimStart().startsWith('{'))button.textContent='Copy JSON';
      copyAction(button,source);
    }
  }
  const mobileNav=document.querySelector('.guide-mobile-nav');
  function resolveFragment(force=false) {
    let id;
    try{id=decodeURIComponent(location.hash.slice(1));}catch{return;}
    const target=document.getElementById(id);
    if(!target || !document.querySelector('#guide-main').contains(target))return;
    if(target.closest('#gallery') && (target.hidden || target.closest('.effect-category')?.hidden)) {
      search.value='';motion.value='';filterGallery();
      force=true;
    }
    if(force)target.scrollIntoView({block:'start'});
  }
  document.querySelectorAll('.guide-nav-group a,.catalog-links a,.guide-actions a,.skip-link').forEach(link=>{
    link.addEventListener('click',()=>{
      mobileNav.open=false;
      if(link.hash===location.hash)resolveFragment(true);
    });
  });
  window.addEventListener('hashchange',()=>resolveFragment());
  const sections=[...document.querySelectorAll('.guide-main > section[id]')];
  function trackSection() {
    const active=sections.findLast(section=>section.getBoundingClientRect().top<=100) || sections[0];
    document.querySelectorAll('.guide-nav-group a').forEach(link=>{
      if(link.hash==='#'+active.id)link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
  }
  let trackingFrame=0;
  window.addEventListener('scroll',()=>{
    if(!trackingFrame)trackingFrame=requestAnimationFrame(()=>{trackingFrame=0;trackSection();});
  },{passive:true});
  trackSection();document.fonts.ready.then(()=>resolveFragment(true));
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
function moveRanges(ranges, from, to, inserted, preserveEmpty=false) {
  const delta = inserted - (to-from);
  return ranges.flatMap(r => {
    if (to < r.start || (to === r.start && to !== from)) return [{...r,start:r.start+delta,end:r.end+delta}];
    if (from > r.end || (from === r.end && from !== to)) return [r];
    // A replacement inherits formatting when it starts and ends inside it.
    // Crossing an edge preserves only the surviving side of the annotation.
    const inside = from >= r.start && to <= r.end;
    const start = r.start < from ? r.start : inside ? from : from+inserted;
    const end = r.end > to ? r.end+delta : inside ? from+inserted : from;
    return end > start || preserveEmpty ? [{...r,start,end}] : [];
  });
}

const defaultCustomProfile={
  default:{color:'#D8D8D8'},
  keyword:{fontWeight:'bold'},builtinType:{fontWeight:'bold'},
  comment:{color:'#91A653'},string:{fontStyle:'italic'},
  escapeSequence:{color:'#72AABD'},formatSpecifier:{color:'#72AABD'},macro:{color:'#72AABD'},
  commentMarker:{color:'#F1CE79',fontWeight:'bold',tokens:['TODO','FIXME','XXX'],caseSensitive:true}
};
const syntaxClasses={default:'',keyword:'keyword',builtinType:'builtin-type',comment:'comment',string:'string',escapeSequence:'escape',formatSpecifier:'format-specifier',macro:'macro',commentMarker:'comment-marker'};
const customProperties={color:'color',backgroundColor:'background-color',fontWeight:'font-weight',fontStyle:'font-style',textDecorationLine:'text-decoration-line',textDecorationColor:'text-decoration-color',textDecorationStyle:'text-decoration-style'};
function validateCustomProfile(value) {
  if(!value || typeof value!=='object' || Array.isArray(value))throw Error('The custom profile must be a JSON object.');
  if('syntax' in value) {
    if(Object.keys(value).some(key=>!['name','syntax'].includes(key)))throw Error('The profile wrapper supports name and syntax only.');
    if(value.name!==undefined && (typeof value.name!=='string' || !value.name.trim() || value.name.length>80))throw Error('Profile name must be 1-80 characters.');
    value=value.syntax;
    if(!value || typeof value!=='object' || Array.isArray(value))throw Error('syntax must be a JSON object.');
  }
  const result={};
  for(const [category,rules] of Object.entries(value)) {
    if(!Object.hasOwn(syntaxClasses,category))throw Error('Unknown syntax category "'+category+'".');
    if(!rules || typeof rules!=='object' || Array.isArray(rules))throw Error('Rules for "'+category+'" must be an object.');
    result[category]={};
    for(const [property,raw] of Object.entries(rules)) {
      if(category==='commentMarker' && property==='tokens') {
        if(!Array.isArray(raw) || !raw.length || raw.length>40 || raw.some(term=>typeof term!=='string' || !term.trim() || term.length>40 || /[\s\x00-\x1f<>]/.test(term)))throw Error('Comment tokens must contain 1-40 nonempty literal terms, at most 40 characters each, without whitespace or angle brackets.');
        result[category].tokens=[...new Set(raw)];continue;
      }
      if(category==='commentMarker' && property==='caseSensitive') {
        if(typeof raw!=='boolean')throw Error('caseSensitive must be true or false.');
        result[category].caseSensitive=raw;continue;
      }
      const cssProperty=customProperties[property], cssValue=String(raw);
      if(!cssProperty)throw Error('Unsupported property "'+property+'".');
      if(cssValue!=='inherit' && !safeStyle(cssProperty,cssValue))throw Error('Invalid '+property+' value for "'+category+'".');
      result[category][property]=cssValue;
    }
  }
  return result;
}
function loadReaderSettings() {
  const fallback={version:1,profile:'minimal',formatting:true,motion:false,customProfile:structuredClone(defaultCustomProfile)};
  try {
    const current=JSON.parse(localStorage.getItem('source-folio-reader') || 'null');
    const saved=current || JSON.parse(localStorage.getItem('source-folio-view') || 'null');
    if(!saved || !['minimal','original','monochrome','custom'].includes(saved.profile))return fallback;
    const migrated={...fallback,profile:saved.profile,customProfile:validateCustomProfile(saved.customProfile || defaultCustomProfile),
      formatting:current?typeof saved.formatting==='boolean'?saved.formatting:true:saved.mode!=='clean',
      motion:current?typeof saved.motion==='boolean'?saved.motion:false:false};
    if(!current)try{localStorage.setItem('source-folio-reader',JSON.stringify(migrated));}catch{}
    return migrated;
  } catch {return fallback;}
}
function commentMarkers(source, profile) {
  const rules=profile?.commentMarker, terms=rules?.tokens || ['TODO','FIXME','XXX'];
  const escape=term=>term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const alternatives=terms.slice().sort((a,b)=>b.length-a.length).map(term=>escape(term)+'(?![\\p{L}\\p{N}_])').join('|');
  const pattern=new RegExp('(?<![\\p{L}\\p{N}_])(?:'+alternatives+')',rules?.caseSensitive===false?'giu':'gu');
  return [...source.matchAll(pattern)];
}
function formatStringStarts(text, file, tokens) {
  const c=/\.(?:c|cc|cpp|cxx|h|hh|hpp)$/i.test(file), go=/\.go$/i.test(file);
  if(!c && !go)return new Set();
  const cCalls={printf:0,vprintf:0,fprintf:1,vfprintf:1,sprintf:1,vsprintf:1,snprintf:2,vsnprintf:2};
  const goCalls={Printf:0,Sprintf:0,Fprintf:1,Errorf:0};
  const significant=tokens.filter(token=>token.kind!=='comment' && text.slice(token.start,token.end).trim());
  const stack=[], starts=new Set();
  for(let index=0;index<significant.length;index++) {
    const token=significant[index], part=text.slice(token.start,token.end);
    if(part==='(') {
      const previous=significant[index-1], name=previous?text.slice(previous.start,previous.end):'';
      const isCall=/^[A-Za-z_]\w*$/.test(name);
      const qualified=go && index>=3 && text.slice(significant[index-2].start,significant[index-2].end)==='.' && text.slice(significant[index-3].start,significant[index-3].end)==='fmt';
      stack.push({close:')',call:isCall,arg:0,format:c?cCalls[name]:qualified?goCalls[name]:undefined});
    } else if(part==='[' || part==='{')stack.push({close:part==='['?']':'}'});
    else if(part===stack.at(-1)?.close)stack.pop();
    else if(part===',' && stack.at(-1)?.call)stack.at(-1).arg++;
    else if(token.kind==='string') {
      const call=stack.findLast(item=>item.call);
      if(call && call.format!==undefined && call.arg===call.format && !token.raw)starts.add(token.start);
    }
  }
  return starts;
}
function styledTokens(text, file, profile) {
  const styled=[], tokens=microlight(text,file), macros=[];
  const formatStarts=formatStringStarts(text,file,tokens);
  if(/\.(?:c|cc|cpp|cxx|h|hh|hpp)$/i.test(file)) {
    for(const match of text.matchAll(/^[ \t]*#\s*[A-Za-z_]\w*/gm)) {
      const start=match.index, end=start+match[0].length;
      if(tokens.some(token=>['comment','string'].includes(token.kind) && token.start<end && token.end>start))continue;
      macros.push({start,end,kind:'macro'});styled.push(macros.at(-1));
    }
  }
  for(const token of tokens) {
    if(macros.some(macro=>token.start>=macro.start && token.end<=macro.end))continue;
    let kind=token.kind;
    const source=text.slice(token.start,token.end);
    if(kind==='keyword' && builtinTypes.test(source))kind='builtin-type';
    if(!kind)continue;
    if(kind==='comment' || kind==='string') {
      const matches=kind==='comment'?commentMarkers(source,profile):token.raw?[]:[...source.matchAll(/\\(?:x[\da-fA-F]{2}|u[\da-fA-F]{4}|U[\da-fA-F]{8}|[0-7]{1,3}|.)/g)];
      if(kind==='string' && formatStarts.has(token.start)) {
        const pattern=/\.go$/i.test(file)?/%(?:\[\d+\])?[-+# 0]*(?:\d+|\*)?(?:\.(?:\d+|\*))?(?:\[\d+\])?[vTtbcdoOxXUeEfFgGspq%]/g:
          /%[-+# 0'"]*(?:\d+|\*)?(?:\.(?:\d+|\*))?(?:hh|h|ll|l|L|z|j|t)?[diuoxXfFeEgGaAcspn%]/g;
        matches.push(...source.matchAll(pattern));
      }
      matches.sort((a,b)=>a.index-b.index || b[0].length-a[0].length);
      let offset=0;
      for(const match of matches) {
        if(match.index<offset)continue;
        const start=token.start+match.index;
        if(match.index>offset)styled.push({start:token.start+offset,end:start,kind});
        styled.push({start,end:start+match[0].length,kind:kind==='comment'?'comment-marker':match[0].startsWith('\\')?'escape':'format-specifier'});
        offset=match.index+match[0].length;
      }
      if(offset<source.length)styled.push({start:token.start+offset,end:token.end,kind});
    } else styled.push({...token,kind});
  }
  return styled.sort((a,b)=>a.start-b.start || b.end-a.end);
}
function profileContrastWarnings(editor) {
  const rgb=value=>value.match(/[\d.]+/g)?.map(Number);
  const luminance=channels=>{
    const linear=channels.slice(0,3).map(value=>{value/=255;return value<=.04045?value/12.92:((value+.055)/1.055)**2.4;});
    return linear[0]*.2126+linear[1]*.7152+linear[2]*.0722;
  };
  const composite=(front,back)=>front.slice(0,3).map((value,index)=>value*(front[3]??1)+back[index]*(1-(front[3]??1)));
  const background=node=>{
    const layers=[];
    for(let parent=node;parent;parent=parent.parentElement)layers.push(rgb(getComputedStyle(parent).backgroundColor));
    return layers.reverse().reduce((color,layer)=>layer?composite(layer,color):color,[24,24,24]);
  };
  const warnings=[];
  for(const [category,className] of Object.entries(syntaxClasses)) {
    const outer=element('span',category==='commentMarker'?'comment':'');
    const probe=element('span',className,'Preview');
    outer.style.cssText='position:absolute;visibility:hidden;pointer-events:none';outer.append(probe);editor.append(outer);
    const back=background(probe), ink=rgb(getComputedStyle(probe).color);
    if(ink) {
      const a=luminance(composite(ink,back)), b=luminance(back);
      const ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
      if(ratio<4.5)warnings.push(category+' '+ratio.toFixed(2)+':1');
    }
    outer.remove();
  }
  return warnings;
}
function renderBuffer(editor, text, ranges, file, profile) {
  const boundaries = new Set([0,text.length]), starts = [0], opens = new Map(), closes = new Map();
  const styled = styledTokens(text,file,profile);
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
    for (const r of active) { const span=decorate(r.spec,r); parent.append(span); parent=span; }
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
    if (token && token.start <= pos && pos < token.end) {
      const span=element('span',token.kind,part);
      if (token.kind==='comment-marker' || token.kind==='escape' || token.kind==='format-specifier') {
        const outer=element('span',token.kind==='comment-marker'?'comment':'string');
        outer.append(span);parent.append(outer);
      } else parent.append(span);
    }
    else parent.append(document.createTextNode(part));
  }
  if (!content.textContent) content.append(element('br'));
  editor.style.setProperty('--digits',Math.max(2,String(starts.length).length));
  editor.replaceChildren(fragment);
  return starts;
}
function editorPage() {
  const $ = id => document.getElementById(id);
  const editor=$('editor'), viewport=$('viewport'), block=$('block'), toolbar=document.querySelector('.toolbar');
  let files=[], current, original='', model={text:'',ranges:[]}, starts=[0];
  let past=[], future=[], composing=false, dirty=false, request=0;
  let options=[], active=0, pending=null, timer, frame=0, headerFrame=0;
  let view=loadReaderSettings();
  function updateHeader() {
    const progress=Math.min(1,Math.max(0,viewport.scrollTop)/96);
    toolbar.style.setProperty('--header-collapse',String(progress));
  }
  function queueHeader() {
    if(headerFrame)return;
    headerFrame=requestAnimationFrame(()=>{headerFrame=0;updateHeader();});
  }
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
  function saveView() {
    try { localStorage.setItem('source-folio-reader',JSON.stringify(view)); } catch {}
  }
  function applyCustomProfileStyles() {
    let style=document.getElementById('custom-syntax-profile');
    if (!style) {
      style=element('style');style.id='custom-syntax-profile';document.head.append(style);
    }
    while (style.sheet.cssRules.length) style.sheet.deleteRule(0);
    for (const [category,rules] of Object.entries(view.customProfile || {})) {
      let declarations=Object.entries(rules).filter(([property])=>customProperties[property]).map(([property,value])=>customProperties[property]+':'+value).join(';');
      if(category==='default' && rules.backgroundColor && rules.backgroundColor!=='inherit')declarations+=';--source-paper:'+rules.backgroundColor;
      style.sheet.insertRule('html[data-syntax-profile="custom"] #editor'+(category==='default'?'':' .'+syntaxClasses[category])+'{'+declarations+'}',0);
    }
  }
  function syncViewControls() {
    document.documentElement.dataset.syntaxProfile=view.profile;
    editor.dataset.motion=view.motion?'on':'off';
    $('syntax-profile').value=view.profile;
    $('show-formatting').checked=view.formatting;
    $('animate-effects').checked=view.motion;
    applyCustomProfileStyles();
  }
  function applyView() {const selected=selection();syncViewControls();saveView();paint();if(selected)place(selected.anchor,selected.focus);queueCaret();}
  $('view-toggle').onclick=()=>{
    $('view-panel').hidden=!$('view-panel').hidden;
    $('view-toggle').setAttribute('aria-expanded',String(!$('view-panel').hidden));
  };
  document.addEventListener('pointerdown',event=>{
    if(!event.target.closest('.view-control')) {
      $('view-panel').hidden=true;$('view-toggle').setAttribute('aria-expanded','false');
    }
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape' && !$('view-panel').hidden) {
      $('view-panel').hidden=true;$('view-toggle').setAttribute('aria-expanded','false');$('view-toggle').focus();
    }
  });
  $('syntax-profile').onchange=event=>{view.profile=event.target.value;applyView();};
  $('show-formatting').onchange=event=>{view.formatting=event.target.checked;applyView();};
  $('animate-effects').onchange=event=>{view.motion=event.target.checked;applyView();};
  $('customize-profile').onclick=()=>{
    $('profile-editor').hidden=!$('profile-editor').hidden;
    if(!$('profile-editor').hidden) {
      $('profile-json').value=JSON.stringify({syntax:view.customProfile},null,2);$('profile-json').focus();
    }
  };
  $('apply-profile').onclick=()=>{
    try {
      view={...view,profile:'custom',customProfile:validateCustomProfile(JSON.parse($('profile-json').value))};
      applyView();
      const warnings=profileContrastWarnings(editor);
      $('profile-error').textContent='Custom profile applied.'+(warnings.length?' Low contrast: '+warnings.join(', ')+'. Aim for at least 4.5:1.':'');
    } catch(error) {$('profile-error').textContent=error.message;}
  };
  $('reset-profile').onclick=()=>{
    view={...view,profile:'minimal',customProfile:structuredClone(defaultCustomProfile)};
    $('profile-json').value=JSON.stringify({syntax:view.customProfile},null,2);
    $('profile-error').textContent='Custom profile reset.';applyView();
  };
  $('reset-view').onclick=()=>{view={...view,profile:'minimal',formatting:true,motion:false};applyView();};
  syncViewControls();
  function paint() {
    starts=renderBuffer(editor,model.text,view.formatting?model.ranges:[],current?.file||'',view.profile==='custom'?view.customProfile:undefined);
    trackChanges();
  }
  function snapshot(s=selection()) { return {model,anchor:s?.anchor??0,focus:s?.focus??0}; }
  function replace(from,to,value,after,previous) {
    value=value.replace(/\r\n?/g,'\n');
    past.push(previous||snapshot()); if(past.length>200) past.shift(); future=[];
    model={...model,text:model.text.slice(0,from)+value+model.text.slice(to),ranges:moveRanges(model.ranges,from,to,value.length)};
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
    if(e.key==='Escape') {
      $('open').focus();return;
    }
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
    model={...model,text,ranges};paint();
    if(s.from===s.to) place(Math.max(begin,s.from+delta));
    else place(begin,end+delta);
    updateCaret(true);
  });
  document.addEventListener('selectionchange',queueCaret);
  for(const event of ['focus','blur']) editor.addEventListener(event,queueCaret);
  window.addEventListener('resize',queueCaret);document.fonts.ready.then(queueCaret);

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
  document.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openPicker();}
  });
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
      current=item;model=parsed;original=parsed.text;past=[];future=[];
      paint();
      editor.contentEditable='true';$('filename').textContent=item.file;displayAddedDate($('selected-date'),item.added);$('status-file').textContent=item.file;
      $('raw-source').href='./shared/'+path;$('raw-source').hidden=false;
      const ext=item.file.split('.').pop().toLowerCase();
      $('language').textContent=({go:'Go',c:'C',js:'JavaScript',ts:'TypeScript',py:'Python',html:'HTML',css:'CSS',md:'Markdown',rs:'Rust',cpp:'C++'})[ext] || ext;
      document.title=item.file+' | Source Folio';
      const url=new URL(location.href), requested=initial?Number(url.searchParams.get('line')):0;
      const line=Math.min(starts.length,Math.max(1,Math.trunc(requested)||1));
      const caret=line;
      if (!initial) { url.searchParams.delete('file');url.searchParams.set('id',item.id); }
      if(!initial) url.searchParams.delete('line');
      history.replaceState(null,'',url);
      await document.fonts.ready;if(serial!==request) return;
      editor.focus({preventScroll:true});place(starts[caret-1]);
      viewport.scrollTop=line===1?0:editor.children[line-1].offsetTop-12;viewport.scrollLeft=0;updateHeader();updateCaret();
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
    const url=new URL(location.href);url.search='';url.searchParams.set('id',current.id);
    const line=new URL(location.href).searchParams.get('line');if(line)url.searchParams.set('line',line);
    try {await copyPlain(url.href);announce('File link copied');} catch {announce(url.href,true);}
  };
  async function init() {
    try {
      const r=await fetch('./manifest.txt');if(!r.ok) throw Error('Could not load manifest.txt (HTTP '+r.status+').');
      files=parseManifest(await r.text());if(!files.length) throw Error('No files listed in manifest.txt.');
      const params=new URL(location.href).searchParams;
      const requestedProfile=params.get('profile');
      if(['minimal','original','monochrome','custom'].includes(requestedProfile))view.profile=requestedProfile;
      if(params.has('view'))view.formatting=params.get('view')!=='clean';
      syncViewControls();
      const id=params.get('id'), file=params.get('file');
      const entry=id!==null?files.find(x=>x.id===id):file!==null?files.find(x=>x.file===file):files[0];
      if(!entry) throw Error('File not found in manifest.txt. Choose a shared file above.');
      await load(entry,true);
    } catch(error) {announce(error.message,true);}
  }
  viewport.addEventListener('scroll',()=>{queueHeader();queueCaret();},{passive:true});
  init();
}
if (document.querySelector('#editor')) editorPage();
if (document.querySelector('#gallery')) guidePage();
