/* Microlight 0.0.7, adapted from the supplied reference editor.
 * Copyright 2016 asvd. MIT license, see MICROLIGHT-LICENSE.txt.
 * The original scanner returns token offsets here so the editor can compose
 * syntax and author annotations without treating source text as DOM markup.
 */
const keyword = /^(a(bstract|lias|nd|rguments|rray|s(m|sert)?|uto)|b(ase|egin|ool(ean)?|reak|yte)|c(ase|atch|har|hecked|lass|lone|ompl|onst|ontinue)|de(bugger|cimal|clare|f(ault|er)?|init|l(egate|ete)?)|do|double|e(cho|ls?if|lse(if)?|nd|nsure|num|vent|x(cept|ec|p(licit|ort)|te(nds|nsion|rn)))|f(allthrough|alse|inal(ly)?|ixed|loat|or(each)?|riend|rom|unc(tion)?)|global|goto|guard|i(f|mp(lements|licit|ort)|n(it|clude(_once)?|line|out|stanceof|t(erface|ernal)?)?|s)|l(ambda|et|ock|ong)|m(icrolight|odule|utable)|NaN|n(amespace|ative|ext|ew|il|ot|ull)|o(bject|perator|r|ut|verride)|p(ackage|arams|rivate|rotected|rotocol|ublic)|r(aise|e(adonly|do|f|gister|peat|quire(_once)?|scue|strict|try|turn))|s(byte|ealed|elf|hort|igned|izeof|tatic|tring|truct|ubscript|uper|ynchronized|witch)|t(emplate|hen|his|hrows?|ransient|rue|ry|ype(alias|def|id|name|of))|u(n(checked|def(ined)?|ion|less|signed|til)|se|sing)|v(ar|irtual|oid|olatile)|w(char_t|hen|here|hile|ith)|xor|yield)$/;
function microlight(text, file = '') {
    if(/\.ps(?:1|m1|d1)$/i.test(file))return powershellTokens(text);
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

function powershellTokens(text) {
  const tokens=[];
  let pos=0;
  while(pos<text.length) {
    const start=pos;
    let kind='', raw=false, match;
    if(text.startsWith('<#',pos)) {
      kind='comment';pos+=2;
      let depth=1;
      while(pos<text.length && depth) {
        if(text.startsWith('<#',pos)) {depth++;pos+=2;}
        else if(text.startsWith('#>',pos)) {depth--;pos+=2;}
        else pos++;
      }
    } else if(text[pos]==='#') {
      kind='comment';
      const end=text.indexOf('\n',pos);pos=end<0?text.length:end;
    } else if((match=/^@(["'])\r?\n/.exec(text.slice(pos)))) {
      kind='string';raw=match[1]==="'";
      const close=new RegExp('^'+match[1]+'@','gm');close.lastIndex=pos+match[0].length;
      const end=close.exec(text);pos=end?end.index+2:text.length;
    } else if(text[pos]==='"' || text[pos]==="'") {
      kind='string';
      const quote=text[pos++];raw=quote==="'";
      while(pos<text.length) {
        if(quote==='"' && text[pos]==='`')pos=Math.min(text.length,pos+2);
        else if(text[pos]===quote) {
          pos++;
          if(text[pos]===quote)pos++;
          else break;
        } else pos++;
      }
    } else if((match=/^(?:\s+|\$(?:\{[^}]*\}|[\p{ID_Continue}?:^]+)|-[a-zA-Z]+|[\p{ID_Start}_][\p{ID_Continue}_-]*|(?:0[xX][\da-fA-F]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)[lLdDfF]?|::|\?\?=|\?\?|\?\.|\+\+|--|\.\.|[-+*/%]=|@[({]|`[\s\S])/u.exec(text.slice(pos)))) {
      const part=match[0];
      if(keyword.test(part.toLowerCase()) || /^-[a-z]+$/i.test(part) || /^\$(?:true|false|null)$/i.test(part))kind='keyword';
      pos+=part.length;
    } else pos++;
    tokens.push({start,end:pos,kind,raw});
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
    token.startsWith('<#') && token.endsWith('#>') ? token.slice(2,-2) :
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

function parseFormatting(source, file) {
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
function commentFingerprint(text) {
  let hash=2166136261;
  for(let i=0;i<text.length;i++)hash=Math.imul(hash^text.charCodeAt(i),16777619);
  return text.length+':'+(hash>>>0).toString(16);
}
function validateComments(comments,text) {
  if(!Array.isArray(comments) || comments.length>1000)throw Error('At most 1000 side comments are supported.');
  const ids=new Set();
  const splitsCharacter=offset=>/[\uD800-\uDBFF]/.test(text[offset-1]||'') && /[\uDC00-\uDFFF]/.test(text[offset]||'');
  for(const note of comments) {
    if(!note || !/^c[1-9]\d*$/.test(note.id) || ids.has(note.id) ||
      !Number.isInteger(note.start) || !Number.isInteger(note.end) || note.start<0 || note.end>text.length || note.start>=note.end ||
      splitsCharacter(note.start) || splitsCharacter(note.end) ||
      typeof note.text!=='string' || !note.text.trim() || note.text.length>4000)throw Error('Invalid side comment.');
    ids.add(note.id);
  }
  return comments;
}
function stackCommentPositions(items) {
  let bottom=12;
  return items.map(({top,height})=>{
    const position=Math.max(top,bottom);bottom=position+height+12;return position;
  });
}
function parseSource(source,file) {
  const footer=/\n(\/\*|<!--|<#)<folio-comments>([^\r\n]*)<\/folio-comments>(\*\/|-->|#>)(?:\r?\n)?$/.exec(source);
  if(footer) {
    try {
      const end=source.length-(source.endsWith('\r\n')?2:source.endsWith('\n')?1:0);
      if(!microlight(source,file).some(t=>t.kind==='comment' && t.start===footer.index+1 && t.end===end))throw Error('Not a metadata comment.');
      const data=JSON.parse(decodeURIComponent(footer[2]));
      const parsed=parseFormatting(source.slice(0,footer.index),file);
      if(data.version!==1 || data.source!==commentFingerprint(parsed.text))throw Error('Side comments belong to different source.');
      validateComments(data.comments,parsed.text);
      if(data.comments.some(n=>n.quote!==parsed.text.slice(n.start,n.end)))throw Error('Side comment anchor changed.');
      return {...parsed,comments:data.comments.map(({id,start,end,text})=>({id,start,end,text}))};
    } catch { /* Unrecognized or stale metadata remains ordinary source. */ }
  }
  return parseFormatting(source,file);
}
function decorate(spec,range) {
  const span=document.createElement('span');
  span.classList.add('annotation','tag-'+spec.name,...spec.classes.map(name=>'fx-'+name));
  if(range?.commentId) {span.classList.add('comment-anchor');span.dataset.commentId=range.commentId;}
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
  const wrap = tag => formattingComment(tag,mode);
  return wrap(open)+code+wrap('</span>');
}
function formattingComment(tag,mode) {
  return mode==='html'?'<!--'+tag+'-->':mode==='powershell'?'<#'+tag+'#>':'/*'+tag+'*/';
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
    const file=mode==='html'?'preview.html':mode==='powershell'?'preview.ps1':'preview.'+(effectsByKey.get(effect).language || 'js');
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
function scratchFilename(value) {
  const file=value.trim();
  if(!file || /[\\/:*?"<>|\x00-\x1f]/.test(file) || /[. ]$/.test(file) || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(file) || !/\.[a-z\d]+$/i.test(file))
    throw Error('Use a filename with an extension and no folder paths or reserved filename characters.');
  return file;
}
function languageName(file) {
  const ext=file.split('.').pop().toLowerCase();
  return ({go:'Go',c:'C',js:'JavaScript',ts:'TypeScript',py:'Python',html:'HTML',css:'CSS',md:'Markdown',rs:'Rust',cpp:'C++',ps1:'PowerShell',psm1:'PowerShell',psd1:'PowerShell'})[ext] || ext;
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

function rangeOrder(a,b) {return a.start-b.start || b.end-a.end || a.order-b.order;}
function clearFormatting(ranges, from, to) {
  return ranges.flatMap(range=>{
    if(range.end<=from || range.start>=to)return [range];
    const parts=[];
    if(range.start<from)parts.push({...range,end:from});
    if(range.end>to)parts.push({...range,start:to});
    return parts;
  }).sort(rangeOrder);
}
function applyEffect(model, from, to, effect) {
  if(!classes.has(effect) || from<0 || to>model.text.length || from>=to)throw Error('Select some source text first.');
  let uncovered=[[from,to]];
  for(const range of model.ranges.filter(r=>r.spec.classes.includes(effect)))
    uncovered=uncovered.flatMap(([start,end])=>{
      if(range.end<=start || range.start>=end)return [[start,end]];
      return [...(range.start>start?[[start,range.start]]:[]),...(range.end<end?[[range.end,end]]:[])];
    });
  if(!uncovered.length)return model;
  const order=Math.max(0,...model.ranges.map(r=>r.order))+1;
  return {...model,ranges:[...model.ranges,...uncovered.map(([start,end],index)=>({start,end,order:order+index,spec:{name:'span',classes:[effect],style:[]}}))].sort(rangeOrder)};
}
function modelSignature(model) {
  return JSON.stringify([model.text,model.ranges.filter(r=>r.end>r.start).slice().sort(rangeOrder).map(r=>[r.start,r.end,r.spec.name,r.spec.classes,r.spec.style]),model.comments||[]]);
}
function serializeSource(model, file) {
  const html=/\.(html?|xml|svg)$/i.test(file);
  const powershell=/\.ps(?:1|m1|d1)$/i.test(file);
  const ranges=model.ranges.filter(r=>r.end>r.start).slice().sort(rangeOrder);
  const comments=validateComments(model.comments||[],model.text);
  if((ranges.length || comments.length) && !html && !powershell && !/\.(?:[cm]?[jt]sx?|[ch]|cc|cpp|cxx|hpp|cs|java|go|rs|swift|kt|kts|css|scss|less)$/i.test(file))
    throw Error('This file type has no supported formatting-comment syntax. Copy code is still available.');
  const boundaries=new Set([0,model.text.length]);
  for(const r of ranges) {
    if(!Number.isInteger(r.start) || !Number.isInteger(r.end) || r.start<0 || r.end>model.text.length)throw Error('A formatting range is outside the source.');
    boundaries.add(r.start);boundaries.add(r.end);
  }
  const wrap=tag=>formattingComment(tag,html?'html':powershell?'powershell':'c');
  const open=spec=>'<'+spec.name+(spec.classes.length?' class="'+spec.classes.join(' ')+'"':'')+
    (spec.style.length?' style="'+spec.style.map(([p,v])=>p+': '+v).join('; ')+'"':'')+'>';
  let source='', previous=0, active=[];
  for(const pos of [...boundaries].sort((a,b)=>a-b)) {
    source+=model.text.slice(previous,pos);
    const next=ranges.filter(r=>r.start<=pos && r.end>pos);
    let common=0;
    while(common<active.length && active[common]===next[common])common++;
    for(let i=active.length-1;i>=common;i--)source+=wrap('</'+active[i].spec.name+'>');
    for(const range of next.slice(common))source+=wrap(open(range.spec));
    active=next;previous=pos;
  }
  const parsed=parseSource(source,file);
  if(parsed.text!==model.text)
    throw Error('Formatting cannot be exported here. Select complete strings or comments, including the newline after a line comment. Literal formatting markers must remain inside strings or ordinary comments.');
  if(ranges.length) {
    for(const pos of boundaries)
      if(pos>0 && pos<model.text.length && /[\uD800-\uDBFF]/.test(model.text[pos-1]) && /[\uDC00-\uDFFF]/.test(model.text[pos]))
        throw Error('Select complete characters, not half of a Unicode character.');
    if(html) {
      for(const match of model.text.matchAll(/<!--[\s\S]*?-->|<(?:[^<>"']|"[^"]*"|'[^']*')*>|&[#\w]+;/g))
        if([...boundaries].some(pos=>pos>match.index && pos<match.index+match[0].length))
          throw Error('Select complete HTML tags, comments or character references, not part of one.');
      for(const match of model.text.matchAll(/<(script|style|textarea|title)\b(?:[^<>"']|"[^"]*"|'[^']*')*>[\s\S]*?<\/\1\s*>/gi))
        if([...boundaries].some(pos=>pos>match.index && pos<match.index+match[0].length))
          throw Error('Select the complete script, style, textarea or title element. Formatting comments cannot be inserted inside it.');
    } else {
      for(const pos of boundaries) {
        const before=[...model.text.slice(0,pos)].at(-1) || '', after=String.fromCodePoint(model.text.codePointAt(pos) || 0);
        if(/[$\p{ID_Continue}\u200c\u200d]/u.test(before) && /[$\p{ID_Continue}\u200c\u200d]/u.test(after))
          throw Error('Select a complete identifier or number, not part of one.');
      }
      for(const match of model.text.matchAll(/(?<![\w$])(?:0[xX][\da-fA-F]+(?:\.[\da-fA-F]*)?(?:[pP][+-]?\d+)?|(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)[\w]*|\+\+|--|=>|={2,3}|!={1,2}|[<>]{1,3}=?|[&|?]{2}=?|\?\.|\*\*=?|[-+*/%&|^]=|::|->|##|\.\.\.|#[$\p{ID_Start}_][$\p{ID_Continue}]*/gu))
        if([...boundaries].some(pos=>pos>match.index && pos<match.index+match[0].length))
          throw Error('Select complete numbers and operators, not part of one.');
      const tokens=text=>microlight(text,file).filter(t=>text.slice(t.start,t.end).trim() && !(t.kind==='comment' && marker(text.slice(t.start,t.end)))).map(t=>[t.kind,text.slice(t.start,t.end)]);
      if(JSON.stringify(tokens(source))!==JSON.stringify(tokens(model.text)))
        throw Error('Select complete source tokens, not part of an identifier, number, string or comment.');
      if(/\.(?:[ch]|cc|cpp|cxx|hpp)$/i.test(file)) {
        for(const match of model.text.matchAll(/^[ \t]*#(?:[^\n\\]|\\[^\n]|\\\n)*/gm))
          if([...boundaries].some(pos=>pos>match.index && pos<match.index+match[0].length))
            throw Error('Select the complete preprocessor directive rather than inserting formatting inside it.');
      }
    }
    const signatureAt=(items,pos)=>items.filter(r=>r.start<=pos && r.end>pos).map(r=>JSON.stringify([r.spec.name,r.spec.classes,r.spec.style]));
    const points=[...new Set([...boundaries,...parsed.ranges.flatMap(r=>[r.start,r.end])])].sort((a,b)=>a-b);
    for(let i=0;i<points.length-1;i++)
      if(JSON.stringify(signatureAt(ranges,points[i]))!==JSON.stringify(signatureAt(parsed.ranges,points[i])))
        throw Error('The formatting could not be preserved. Clear the affected formatting and try again.');
  }
  if(comments.length) {
    const data={version:1,source:commentFingerprint(model.text),comments:comments.map(note=>({...note,quote:model.text.slice(note.start,note.end)}))};
    source+='\n'+wrap('<folio-comments>'+encodeURIComponent(JSON.stringify(data))+'</folio-comments>')+'\n';
    const restored=parseSource(source,file);
    if(restored.text!==model.text || JSON.stringify(restored.comments)!==JSON.stringify(comments))
      throw Error('Side comments cannot be safely appended to this source. Check its final string or comment.');
  }
  return source;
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
  const fallback={version:1,profile:'minimal',formatting:true,motion:false,wrap:false,comments:true,customProfile:structuredClone(defaultCustomProfile)};
  try {
    const current=JSON.parse(localStorage.getItem('source-folio-reader') || 'null');
    const saved=current || JSON.parse(localStorage.getItem('source-folio-view') || 'null');
    if(!saved || !['minimal','original','monochrome','custom'].includes(saved.profile))return fallback;
    const migrated={...fallback,profile:saved.profile,customProfile:validateCustomProfile(saved.customProfile || defaultCustomProfile),
      formatting:current?typeof saved.formatting==='boolean'?saved.formatting:true:saved.mode!=='clean',
      motion:current?typeof saved.motion==='boolean'?saved.motion:false:false,
      wrap:typeof saved.wrap==='boolean'?saved.wrap:false,comments:typeof saved.comments==='boolean'?saved.comments:true};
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
      const powershell=/\.ps(?:1|m1|d1)$/i.test(file);
      const matches=kind==='comment'?commentMarkers(source,profile):token.raw?[]:[...source.matchAll(powershell?/`(?:u\{[\da-fA-F]+\}|.)/g:/\\(?:x[\da-fA-F]{2}|u[\da-fA-F]{4}|U[\da-fA-F]{8}|[0-7]{1,3}|.)/g)];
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
        styled.push({start,end:start+match[0].length,kind:kind==='comment'?'comment-marker':powershell || match[0].startsWith('\\')?'escape':'format-specifier'});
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
  for (const r of ranges.slice().sort(rangeOrder)) {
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
    content = element('span','line-content');
    let columns=0;
    for(const char of /^[ \t]*/.exec(text.slice(starts[index]))[0])columns=char==='\t'?columns+8-columns%8:columns+1;
    content.style.setProperty('--wrap-indent',Math.min(columns+2,12)+'ch');
    row.append(content); fragment.append(row);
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
  let past=[], future=[], composing=false, dirty=false, leaveProtected=false, request=0;
  let options=[], active=0, pending=null, timer, frame=0, headerFrame=0;
  let view=loadReaderSettings();
  let mode='edit', loading=false, chosenSelection=null, selecting=false, selectionFrame=0, dismissedSelection='';
  let effectOptions=[], effectActive=0, exportedModel=null, exportedText='', exportError='';
  let selectionValidation=null;
  const canEdit=()=>mode==='edit' && Boolean(current) && !loading;
  const effectPicker=$('effect-picker'), effectQuery=$('effect-query');
  const newDialog=$('new-document-dialog');
  const workspace=$('document-workspace'), track=$('workspace-track'), layout=$('document-layout');
  const gutter=$('gutter-lines'), rail=$('comment-rail'), plane=$('comment-plane'), connectors=$('comment-connectors');
  const commentDialog=$('comment-dialog');
  const apple=/Mac|iPhone|iPad|iPod/.test(navigator.platform||'');
  const effectShortcut=apple?'Cmd+Shift+E':'Alt+\u2193';
  const effectShortcutTitle=apple?'Cmd+Shift+E':'Alt+Down or Ctrl+Shift+E';
  for(const id of ['format-selection','selection-tools']) {
    $(id).querySelector('.shortcut-hint').textContent=effectShortcut;
    $(id).setAttribute('aria-keyshortcuts',(apple?'':'Alt+ArrowDown ')+'Control+Shift+E Meta+Shift+E');
    $(id).title='Format selection ('+effectShortcutTitle+')';
  }
  let commentTarget=null, activeComment='', layoutFrame=0, geometryDirty=true;
  const commentsLabel=element('label'), commentsToggle=element('input');
  commentsToggle.type='checkbox';commentsToggle.id='show-comments';
  commentsLabel.append(commentsToggle,document.createTextNode(' Show side comments'));
  document.querySelector('#view-panel .reader-options').append(commentsLabel);
  function queueLayout(dirty=false) {
    geometryDirty ||= dirty===true;
    if(layoutFrame)return;
    layoutFrame=requestAnimationFrame(layoutDocument);
  }
  function layoutDocument() {
    layoutFrame=0;
    if(geometryDirty) {
      geometryDirty=false;
      const rows=[...editor.children].map(row=>({top:row.offsetTop,height:row.getBoundingClientRect().height}));
      const numbers=rows.map((row,index)=>{
        const number=element('div','',String(index+1));
        number.style.top=row.top+'px';number.style.height=row.height+'px';return number;
      });
      gutter.replaceChildren(...numbers);
      $('line-gutter').style.background=getComputedStyle(editor).getPropertyValue('--source-paper');
      const cards=[...plane.children];
      const metrics=cards.map(card=>{
        const note=(model.comments||[]).find(note=>note.id===card.dataset.commentId);
        const anchor=sourceRange({from:note.start,to:note.end}).getClientRects()[0];
        const top=anchor?anchor.top-viewport.getBoundingClientRect().top+viewport.scrollTop:rows[lineAt(note.start)].top;
        return {top,height:card.offsetHeight};
      });
      const tops=stackCommentPositions(metrics);
      cards.forEach((card,index)=>{card.style.top=tops[index]+'px';});
      const codeBottom=(rows.at(-1)?.top||0)+(rows.at(-1)?.height||0);
      const commentsBottom=cards.length?tops.at(-1)+metrics.at(-1).height:0;
      const padding=Math.max(24,Math.ceil(commentsBottom-codeBottom+24))+'px';
      if(editor.style.paddingBottom!==padding)editor.style.paddingBottom=padding;
      plane.style.height=(editor.scrollHeight+Math.max(0,rail.clientHeight-viewport.clientHeight))+'px';
    }
    gutter.style.transform='translateY('+(-viewport.scrollTop)+'px)';
    if(Math.abs(rail.scrollTop-viewport.scrollTop)>.5)rail.scrollTop=viewport.scrollTop;
    connectors.replaceChildren();
    const bounds=layout.getBoundingClientRect(), viewRect=viewport.getBoundingClientRect();
    for(const card of plane.children) {
      const anchor=editor.querySelector('[data-comment-id="'+card.dataset.commentId+'"]');
      const rect=anchor?.getClientRects()[0], box=card.getBoundingClientRect();
      if(!rect || rect.right<viewRect.left || rect.left>viewRect.right || box.bottom<bounds.top || box.top>bounds.bottom)continue;
      const path=document.createElementNS('http://www.w3.org/2000/svg','path');
      const x=Math.min(rect.right,viewRect.right)-bounds.left, y=rect.bottom-bounds.top-2;
      const edge=rail.getBoundingClientRect().left-bounds.left+8;
      path.setAttribute('d','M '+x+' '+y+' H '+edge+' L '+(box.left-bounds.left)+' '+(box.top-bounds.top+16));
      connectors.append(path);
    }
  }
  function activateComment(id) {
    activeComment=id;
    for(const node of [...plane.children,...editor.querySelectorAll('.comment-anchor')]) {
      const active=node.dataset.commentId===id;
      node.classList.toggle('active',active);node.dataset.active=String(active);
    }
  }
  function renderComments() {
    plane.replaceChildren();
    $('reveal-comments').hidden=!(model.comments||[]).length;
    $('reveal-comments').textContent='Comments '+(model.comments||[]).length;
    const notes=view.comments?(model.comments||[]).slice().sort((a,b)=>a.start-b.start || a.end-b.end || a.id.localeCompare(b.id)):[];
    rail.hidden=!notes.length;layout.classList.toggle('has-comments',!!notes.length);
    for(const note of notes) {
      const card=element('article','side-comment'), header=element('header');
      card.dataset.commentId=note.id;card.setAttribute('aria-label','Comment on line '+(lineAt(note.start)+1));
      const jump=element('button','','Line '+(lineAt(note.start)+1));
      jump.type='button';jump.title='Select the commented source';
      jump.onclick=()=>{
        track.scrollLeft=0;editor.focus({preventScroll:true});place(note.start,note.end);
        editor.children[lineAt(note.start)].scrollIntoView({block:'center',inline:'nearest'});
        activateComment(note.id);queueCaret();queueSelectionTools();
      };
      header.append(jump);
      for(const [action,label] of [['edit','Edit'],['delete','Delete']]) {
        const button=element('button','',label);button.type='button';button.dataset.noteAction=action;
        button.disabled=!canEdit();button.setAttribute('aria-label',label+' comment on line '+(lineAt(note.start)+1));
        button.onclick=()=>action==='edit'?openComment(note):changeComments((model.comments||[]).filter(item=>item.id!==note.id),note);
        header.append(button);
      }
      card.append(header,element('blockquote','',model.text.slice(note.start,note.end).replace(/\s+/g,' ').slice(0,100)),element('p','',note.text));
      card.addEventListener('pointerdown',()=>activateComment(note.id));
      plane.append(card);
    }
    activateComment(activeComment);queueLayout(true);
  }
  function changeComments(comments,selected) {
    if(!canEdit())return;
    const next={...model,comments};
    validateComments(comments,model.text);
    if(comments.length>=(model.comments||[]).length)serializeSource(next,current.file);
    if(modelSignature(next)===modelSignature(model))return;
    past.push(snapshot({anchor:selected.start,focus:selected.end}));if(past.length>200)past.shift();future=[];
    model=next;chosenSelection=null;paint();
    announce(comments.length<(past.at(-1).model.comments||[]).length?'Comment deleted. Undo to restore.':'Comment saved.');
  }
  function openComment(note) {
    if(!canEdit() || composing)return;
    const selected=note?{from:note.start,to:note.end}:rememberSelection();
    if(!selected || selected.from===selected.to)return;
    commentTarget={id:note?.id,start:selected.from,end:selected.to};
    closeEffects();$('view-panel').hidden=true;
    $('comment-dialog-title').textContent=note?'Edit side comment':'Comment on selection';
    $('comment-quote').textContent='Line '+(lineAt(selected.from)+1)+': '+model.text.slice(selected.from,selected.to).replace(/\s+/g,' ').slice(0,160);
    $('comment-text').value=note?.text||'';$('comment-error').textContent='';
    commentDialog.showModal();$('comment-text').focus();syncLeaveProtection();
  }
  $('add-comment').onpointerdown=()=>rememberSelection();
  $('add-comment').onclick=()=>openComment();
  $('cancel-comment').onclick=()=>commentDialog.close();
  commentDialog.addEventListener('close',()=>{
    if(!commentTarget)return;
    dismissedSelection=commentTarget.start+':'+commentTarget.end;
    editor.focus({preventScroll:true});place(commentTarget.start,commentTarget.end);queueCaret();commentTarget=null;
  });
  $('comment-form').onsubmit=event=>{
    event.preventDefault();
    if(!commentTarget || !canEdit())return;
    try {
      const comments=model.comments||[];
      let id=commentTarget.id,index=1;
      if(!id) {while(comments.some(note=>note.id==='c'+index))index++;id='c'+index;}
      const note={...commentTarget,id,text:$('comment-text').value.trim()};
      const next=commentTarget.id?comments.map(item=>item.id===id?note:item):[...comments,note];
      const hidden=!view.comments;
      changeComments(next,note);activeComment=id;view.comments=true;saveView();syncViewControls();
      if(hidden)paint();else renderComments();
      commentDialog.close();
    } catch(error) {$('comment-error').textContent=error.message;}
  };
  editor.addEventListener('click',event=>{
    const anchor=event.target.closest('.comment-anchor');
    if(anchor)activateComment(anchor.dataset.commentId);
  });
  $('reveal-comments').onclick=()=>{
    if(!view.comments) {view.comments=true;applyView();}
    const card=[...plane.children].find(card=>card.dataset.commentId===activeComment)||plane.firstElementChild;
    if(!card)return;
    activateComment(card.dataset.commentId);
    track.scrollLeft=track.scrollWidth;
    viewport.scrollTop=card.offsetTop-12;
    card.querySelector('button').focus({preventScroll:true});
  };
  rail.addEventListener('scroll',()=>{
    if(Math.abs(rail.scrollTop-viewport.scrollTop)>.5)viewport.scrollTop=rail.scrollTop;
  },{passive:true});
  const resizeObserver=new ResizeObserver(()=>{queueLayout(true);queueCaret();});
  resizeObserver.observe(editor);resizeObserver.observe(viewport);
  track.addEventListener('scroll',()=>queueLayout(),{passive:true});
  document.fonts.ready.then(()=>queueLayout(true));
  function updateHeader() {
    const progress=Math.min(1,Math.max(0,viewport.scrollTop)/96);
    toolbar.style.setProperty('--header-collapse',String(progress));
  }
  function queueHeader() {
    if(headerFrame)return;
    headerFrame=requestAnimationFrame(()=>{headerFrame=0;updateHeader();});
  }
  const announce = (msg,persistent=false) => {
    clearTimeout(timer); $('notice').textContent=msg; $('notice').title=msg; $('notice').hidden=!msg;
    if (msg && !persistent) timer=setTimeout(()=>{$('notice').hidden=true;},2400);
  };
  function editorText() {
    return Array.from(editor.children).every(n=>n.classList.contains('line')) ?
      Array.from(editor.children,n=>n.textContent).join('\n') : editor.innerText;
  }
  function hasUnsavedChanges() {
    const note=(model.comments||[]).find(note=>note.id===commentTarget?.id);
    return dirty || (composing && editorText()!==model.text) ||
      (commentDialog.open && $('comment-text').value.trim()!==(note?.text||'')) ||
      (newDialog.open && $('new-source').value!=='') ||
      Boolean(pending?.local && pending.text);
  }
  function beforeLeave(e) {
    if(!hasUnsavedChanges())return;
    e.preventDefault();e.returnValue='';
  }
  function syncLeaveProtection() {
    const changed=Boolean(hasUnsavedChanges());
    if(changed===leaveProtected)return;
    leaveProtected=changed;
    if(changed)window.addEventListener('beforeunload',beforeLeave);
    else window.removeEventListener('beforeunload',beforeLeave);
  }
  for(const dialog of [commentDialog,newDialog]) {
    dialog.addEventListener('input',syncLeaveProtection);
    dialog.addEventListener('close',syncLeaveProtection);
  }
  function trackChanges() {
    dirty=Boolean(current) && modelSignature(model)!==original;
    syncLeaveProtection();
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
  function sourceRange(selected) {
    const range=document.createRange();
    range.setStart(...point(selected.from));range.setEnd(...point(selected.to));
    return range;
  }
  function rememberSelection() {
    const selected=selection();
    if(selected && (selected.from<selected.to || document.activeElement===editor))
      chosenSelection=selected.from<selected.to?selected:null;
    return chosenSelection;
  }
  function selectionKey(selected) {return selected?selected.from+':'+selected.to:'';}
  function syncEditingControls() {
    editor.contentEditable=String(canEdit());
    editor.setAttribute('aria-readonly',String(!canEdit()));
    editor.dataset.editMode=mode;
    $('edit-mode').value=mode;
    const problem=canEdit() && !composing && chosenSelection?selectionProblem(chosenSelection):'';
    $('format-selection').disabled=!canEdit() || composing || !chosenSelection || Boolean(problem);
    $('format-selection').title=problem || 'Format selection ('+effectShortcutTitle+')';
    if(problem)$('format-selection').setAttribute('aria-describedby','selection-warning');
    else $('format-selection').removeAttribute('aria-describedby');
    $('add-comment').disabled=!canEdit() || composing || !chosenSelection;
    for(const button of plane.querySelectorAll('[data-note-action]'))button.disabled=!canEdit();
    $('undo').disabled=!canEdit() || !past.length;
    $('redo').disabled=!canEdit() || !future.length;
    for(const id of ['copy-formatted','save-source','show-source'])$(id).disabled=!current || loading;
    $('share').disabled=!current || loading || Boolean(current.local);
    $('share').title=current?.local?'Local draft: download the source to publish it.':'Copy file link';
    $('editing-hint').textContent=mode==='view'?'View only. Switch to Edit to make changes.':'Select text to format or comment';
  }
  function highlightSelection() {
    const layer=$('selection-layer');layer.replaceChildren();
    if(effectPicker.hidden || !chosenSelection)return;
    const viewportRect=viewport.getBoundingClientRect();
    const rects=[...sourceRange(chosenSelection).getClientRects()].filter(r=>r.width>0 && r.height>0).sort((a,b)=>a.top-b.top || a.left-b.left);
    const merged=[];
    for(const rect of rects) {
      const last=merged.at(-1);
      if(last && Math.abs(last.top-rect.top)<1 && Math.abs(last.bottom-rect.bottom)<1 && rect.left<=last.right+1)last.right=Math.max(last.right,rect.right);
      else merged.push({top:rect.top,bottom:rect.bottom,left:rect.left,right:rect.right});
    }
    for(const rect of merged) {
      const mark=element('span','selection-mark');
      mark.style.cssText='left:'+(rect.left-viewportRect.left+viewport.scrollLeft)+'px;top:'+(rect.top-viewportRect.top+viewport.scrollTop)+'px;width:'+(rect.right-rect.left)+'px;height:'+(rect.bottom-rect.top)+'px';
      layer.append(mark);
    }
  }
  function positionSelectionTools() {
    if(!chosenSelection)return;
    const rects=[...sourceRange(chosenSelection).getClientRects()].filter(r=>r.width && r.height);
    const bounds=viewport.getBoundingClientRect();
    const visible=rects.filter(rect=>rect.bottom>bounds.top && rect.top<bounds.bottom && rect.right>bounds.left && rect.left<bounds.right);
    const rect=chosenSelection.anchor>chosenSelection.focus?visible[0]:visible.at(-1);
    if(!rect) {
      hideSelectionTools();
      if(!effectPicker.hidden)closeEffects();
      return;
    }
    const target=effectPicker.hidden?(!$('selection-warning').hidden?$('selection-warning'):$('selection-tools')):effectPicker;
    const visual=window.visualViewport;
    const minLeft=(visual?.offsetLeft || 0)+8, minTop=Math.max((visual?.offsetTop || 0)+8,bounds.top+4);
    const right=(visual?.offsetLeft || 0)+(visual?.width || innerWidth)-8;
    const bottom=Math.min((visual?.offsetTop || 0)+(visual?.height || innerHeight)-8,bounds.bottom-4);
    const below=rect.bottom+8, availableBelow=bottom-below, availableAbove=rect.top-8-minTop;
    const useBelow=availableBelow>=Math.min(300,Math.max(availableBelow,availableAbove));
    if(!effectPicker.hidden)target.style.maxHeight=Math.min(540,Math.max(180,useBelow?availableBelow:availableAbove),Math.max(100,bottom-minTop))+'px';
    const width=target.offsetWidth, height=target.offsetHeight;
    const left=Math.max(minLeft,Math.min(right-width,rect.left));
    const top=Math.max(minTop,Math.min(bottom-height,useBelow?below:rect.top-height-8));
    target.style.left=left+'px';target.style.top=top+'px';
    highlightSelection();
  }
  function updateSelectionTools() {
    if(!effectPicker.hidden) {positionSelectionTools();return;}
    const selected=selection();
    const focused=document.activeElement;
    if(selected && focused===editor && selectionKey(selected)!==dismissedSelection)dismissedSelection='';
    if(selected && selected.from<selected.to && (focused===editor || editor.contains(focused) || focused?.closest('.editing-bar,.selection-tools')))chosenSelection=selected;
    else if(!focused?.closest('.editing-bar,.selection-tools'))chosenSelection=null;
    syncEditingControls();
    if(canEdit() && !composing && !selecting && chosenSelection && selectionKey(chosenSelection)!==dismissedSelection)showSelectionTools();
    else hideSelectionTools();
  }
  function hideSelectionTools() {
    $('selection-tools').hidden=true;$('selection-warning').hidden=true;
  }
  function selectionProblem(selected) {
    const key=selectionKey(selected);
    if(selectionValidation?.model===model && selectionValidation.file===current.file && selectionValidation.key===key)return selectionValidation.problem;
    let problem='';
    try {
      formattedSource();
      try {
        serializeSource({...model,ranges:[...model.ranges,{start:selected.from,end:selected.to,order:Number.MAX_SAFE_INTEGER,spec:{name:'span',classes:['marker'],style:[]}}]},current.file);
      }catch(error) {
        problem=error.message.startsWith('Formatting cannot be exported here.')?
          'Select a complete string or comment, including the newline after a line comment.':error.message;
      }
    }catch(error) {problem='This source needs attention before formatting: '+error.message;}
    selectionValidation={model,file:current.file,key,problem};return problem;
  }
  function showSelectionTools() {
    const problem=selectionProblem(chosenSelection),warning=$('selection-warning');
    $('selection-tools').hidden=Boolean(problem);warning.hidden=!problem;
    const message=problem?'Cannot apply formatting. '+problem:'';
    if(warning.textContent!==message)warning.textContent=message;
    positionSelectionTools();
  }
  function queueSelectionTools() {
    cancelAnimationFrame(selectionFrame);
    selectionFrame=requestAnimationFrame(updateSelectionTools);
  }
  function closeEffects(restore=false) {
    const wasOpen=!effectPicker.hidden;
    effectPicker.hidden=true;effectQuery.setAttribute('aria-expanded','false');
    $('format-selection').setAttribute('aria-expanded','false');
    hideSelectionTools();$('selection-layer').replaceChildren();
    if(wasOpen)dismissedSelection=selectionKey(chosenSelection);
    if(restore && chosenSelection) {
      editor.focus({preventScroll:true});place(chosenSelection.anchor,chosenSelection.focus);queueCaret();
    }
  }
  function showEffects() {
    if(!canEdit() || composing || !rememberSelection())return;
    if(!effectPicker.hidden) {effectQuery.focus({preventScroll:true});return;}
    const bounds=viewport.getBoundingClientRect();
    if(![...sourceRange(chosenSelection).getClientRects()].some(rect=>rect.bottom>bounds.top && rect.top<bounds.bottom && rect.right>bounds.left && rect.left<bounds.right)) {
      editor.children[lineAt(chosenSelection.focus)].scrollIntoView({block:'nearest',inline:'nearest'});
      const caret=document.createRange();caret.setStart(...point(chosenSelection.focus));caret.collapse(true);
      const rect=caret.getBoundingClientRect();
      if(rect.left<bounds.left || rect.right>bounds.right)viewport.scrollLeft+=rect.left-bounds.left-40;
    }
    if(selectionProblem(chosenSelection)) {
      dismissedSelection='';syncEditingControls();showSelectionTools();return;
    }
    closePicker();$('view-panel').hidden=true;$('view-toggle').setAttribute('aria-expanded','false');
    hideSelectionTools();effectPicker.hidden=false;effectQuery.value='';
    effectQuery.setAttribute('aria-expanded','true');$('format-selection').setAttribute('aria-expanded','true');
    const passage=model.text.slice(chosenSelection.from,chosenSelection.to);
    $('effect-selection-summary').textContent=[...passage].length+' characters \u00b7 '+passage.replace(/\s+/g,' ').slice(0,100);
    $('effect-help').textContent='Add an effect, or clear formatting. Your code stays unchanged.';
    $('effect-help').dataset.error='false';
    $('effect-message').textContent='';$('effect-message').dataset.error='false';
    effectActive=0;showEffectOptions();positionSelectionTools();effectQuery.focus({preventScroll:true});highlightSelection();
  }
  function showEffectOptions() {
    const words=effectQuery.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const matches=groups.flatMap(group=>group.effects.filter(effect=>words.every(word=>
      [effect.key,effect.title,effect.description,group.name,...effect.keywords].join(' ').toLowerCase().includes(word)
    )).map(effect=>({...effect,category:group.name})));
    effectOptions=[{key:'',title:'Clear formatting'},...matches];
    effectActive=Math.max(0,Math.min(effectActive,effectOptions.length-1));
    const selected=chosenSelection, list=$('effect-options');list.replaceChildren();
    const passage=model.text.slice(selected.from,selected.to);
    const sample=passage.split('\n').slice(0,2).join('\n').slice(0,100);
    effectOptions.forEach((effect,index)=>{
      const option=element('div','effect-option');option.id='effect-option-'+index;option.dataset.effect=effect.key || 'clear';option.setAttribute('role','option');
      option.setAttribute('aria-selected',String(index===effectActive));
      const heading=element('div','effect-option-title',effect.title);
      heading.append(element('small','',effect.category || 'Selected text only'));option.append(heading);
      if(!effect.key) {
        const available=model.ranges.some(r=>r.start<selected.to && r.end>selected.from);
        option.setAttribute('aria-disabled',String(!available));
        option.append(element('p','effect-option-description','Remove author styles here; keep syntax highlighting.'));
      } else {
        const preview=element('div','effect-sample');preview.setAttribute('aria-hidden','true');preview.dataset.motion=view.motion?'on':'off';
        const base=model.ranges.filter(r=>r.start<selected.from+sample.length && r.end>selected.from).map(r=>({...r,start:Math.max(0,r.start-selected.from),end:Math.min(sample.length,r.end-selected.from)}));
        const candidate=applyEffect({text:sample,ranges:base},0,sample.length,effect.key);
        renderBuffer(preview,sample,candidate.ranges,current.file,view.profile==='custom'?view.customProfile:undefined);
        option.append(preview,element('p','effect-option-description',effect.description));
      }
      option.onmousedown=event=>event.preventDefault();
      option.onclick=()=>formatSelection(effect.key);
      list.append(option);
    });
    if(!matches.length)list.append(element('p','empty','No matching effects. Try “highlight”, “review” or “underline”.'));
    effectQuery.setAttribute('aria-activedescendant','effect-option-'+effectActive);
    $('effect-message').textContent=matches.length+' matching effect'+(matches.length===1?'':'s')+'. Arrow keys to browse; Enter to apply.';
  }
  function navigateEffects(index) {
    effectActive=(index+effectOptions.length)%effectOptions.length;
    for(const [i,node] of [...$('effect-options').children].entries())if(node.hasAttribute('role'))node.setAttribute('aria-selected',String(i===effectActive));
    const option=$('effect-option-'+effectActive);
    effectQuery.setAttribute('aria-activedescendant',option.id);option.scrollIntoView({block:'nearest'});
  }
  function formatSelection(effect) {
    if(!canEdit() || !chosenSelection)return;
    const selected=chosenSelection;
    try {
      const next=effect?applyEffect(model,selected.from,selected.to,effect):{...model,ranges:clearFormatting(model.ranges,selected.from,selected.to)};
      if(modelSignature(next)===modelSignature(model)) {
        $('effect-message').textContent=effect?'This effect already covers the selection.':'The selection has no author formatting.';
        return;
      }
      serializeSource(next,current.file);
      past.push(snapshot(selected));if(past.length>200)past.shift();future=[];
      model=next;
      if(effect && !view.formatting) {view.formatting=true;syncViewControls();saveView();}
      closeEffects();paint();editor.focus({preventScroll:true});place(selected.anchor,selected.focus);updateCaret();
    } catch(error) {
      $('effect-message').textContent=error.message;$('effect-message').dataset.error='true';
      positionSelectionTools();
    }
  }
  function formattedSource() {
    if(exportedModel!==model) {
      exportedModel=model;exportedText='';exportError='';
      try {exportedText=serializeSource(model,current.file);}catch(error){exportError=error.message;}
    }
    if(exportError)throw Error(exportError);
    return exportedText;
  }
  function updateSourceOutput() {
    if($('source-output').hidden)return;
    try {
      $('formatted-source').value=formattedSource();$('formatted-source').hidden=false;
      $('source-error').hidden=true;
    } catch(error) {
      $('formatted-source').value='';$('formatted-source').hidden=true;
      $('source-error').textContent=error.message+' Copy code remains available.';$('source-error').hidden=false;
    }
  }
  $('show-source').onclick=()=>{
    $('source-output').hidden=!$('source-output').hidden;
    $('show-source').setAttribute('aria-expanded',String(!$('source-output').hidden));
    closeEffects();updateSourceOutput();queueSelectionTools();
  };
  $('close-source').onclick=()=>{$('source-output').hidden=true;$('show-source').setAttribute('aria-expanded','false');$('show-source').focus();};
  $('copy-formatted').onclick=async()=>{
    if(!current || loading)return;
    let source;
    try {source=formattedSource();}catch(error){announce(error.message,true);return;}
    try {await copyPlain(source);announce('Source copied with formatting comments.');}
    catch {
      $('source-output').hidden=false;$('show-source').setAttribute('aria-expanded','true');updateSourceOutput();
      $('formatted-source').focus();$('formatted-source').select();
      announce('Formatted source selected below. Press Ctrl+C or Cmd+C to copy.',true);
    }
  };
  $('save-source').onclick=()=>{
    if(!current || loading)return;
    try {
      const source=formattedSource();
      const blob=new Blob([source],{type:'text/plain;charset=utf-8'});
      const url=URL.createObjectURL(blob), link=element('a');
      link.href=url;link.download=current.file.split('/').at(-1);document.body.append(link);
      try {link.click();}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
      original=modelSignature(model);trackChanges();
      announce('Download started: '+current.file.split('/').at(-1)+'. Published source is unchanged.');
    } catch(error) {announce(error.message,true);}
  };
  $('edit-mode').onchange=()=>{
    if(composing) {composing=false;reconcile();compositionSnapshot=null;}
    syncLeaveProtection();
    mode=$('edit-mode').value;closeEffects();chosenSelection=null;syncEditingControls();queueCaret();
    announce(mode==='view'?'View mode. Your local edits are preserved.':'Edit mode. Select text to add effects.');
  };
  $('new-document').onclick=()=>{
    closeEffects();closePicker();$('new-document-error').textContent='';
    newDialog.showModal();$('new-filename').focus();$('new-filename').select();syncLeaveProtection();
  };
  for(const id of ['cancel-new-document','cancel-new-document-bottom'])$(id).onclick=()=>newDialog.close();
  $('new-document-form').onsubmit=event=>{
    event.preventDefault();
    try {
      const file=scratchFilename($('new-filename').value);
      const item={file,local:true,text:$('new-source').value.replace(/\r\n?/g,'\n'),importFormatting:$('import-formatting').checked};
      newDialog.close();choose(item);
    } catch(error) {$('new-document-error').textContent=error.message;$('new-filename').focus();}
  };
  for(const id of ['format-selection','selection-tools']) {
    $(id).onpointerdown=()=>rememberSelection();
    $(id).onclick=()=>effectPicker.hidden?showEffects():closeEffects(true);
  }
  $('close-effects').onclick=()=>closeEffects(true);
  effectQuery.oninput=()=>{effectActive=0;$('effect-message').dataset.error='false';showEffectOptions();positionSelectionTools();};
  effectQuery.onkeydown=event=>{
    if(event.isComposing || event.altKey || event.ctrlKey || event.metaKey)return;
    if(['ArrowDown','ArrowUp'].includes(event.key)) {event.preventDefault();navigateEffects(effectActive+(event.key==='ArrowDown'?1:-1));}
    else if(event.key==='Enter') {event.preventDefault();formatSelection(effectOptions[effectActive].key);}
  };
  effectPicker.addEventListener('keydown',event=>{
    if(event.key==='Escape' || (!apple && event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey && event.key==='ArrowUp')) {
      event.preventDefault();event.stopPropagation();closeEffects(true);
    }
  });
  effectPicker.addEventListener('focusout',event=>{if(!effectPicker.contains(event.relatedTarget))closeEffects();});
  document.addEventListener('pointerdown',event=>{
    if(!event.target.closest('#effect-picker,#format-selection,#selection-tools'))closeEffects();
  });
  editor.addEventListener('pointerdown',()=>{selecting=true;dismissedSelection='';hideSelectionTools();});
  document.addEventListener('pointerup',()=>{selecting=false;queueSelectionTools();});
  document.addEventListener('pointercancel',()=>{selecting=false;queueSelectionTools();});
  document.addEventListener('selectionchange',queueSelectionTools);
  editor.addEventListener('keyup',queueSelectionTools);
  editor.addEventListener('focus',queueSelectionTools);
  window.addEventListener('resize',()=>{if(!effectPicker.hidden)positionSelectionTools();else queueSelectionTools();});
  for(const event of ['resize','scroll'])window.visualViewport?.addEventListener(event,()=>{if(!effectPicker.hidden)positionSelectionTools();});
  function updateCaret(reveal=false) {
    const s=selection(), focused=document.activeElement===editor && canEdit();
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
    const view=viewport.getBoundingClientRect();
    const size=parseFloat(getComputedStyle(editor).fontSize);
    if (reveal) {
      if(track.scrollLeft) {track.scrollLeft=0;queueCaret(true);return;}
      if (rect.top<view.top) viewport.scrollTop+=rect.top-view.top-3;
      else if (rect.bottom>view.top+viewport.clientHeight) viewport.scrollTop+=rect.bottom-view.top-viewport.clientHeight+3;
      if (rect.left<view.left) viewport.scrollLeft+=rect.left-view.left;
      if (rect.left>view.left+viewport.clientWidth-size) viewport.scrollLeft+=rect.left-view.left-viewport.clientWidth+size;
      if (rect.top<view.top || rect.bottom>view.bottom || rect.left<view.left || rect.right>view.right) { queueCaret(); return; }
    }
    block.style.left=(rect.left-view.left+viewport.scrollLeft)+'px';
    block.style.top=(rect.top-view.top+viewport.scrollTop)+'px';
    block.style.width=(size*.602)+'px'; block.style.height=rect.height+'px';
    block.hidden=false; editor.classList.add('block-active');
  }
  let revealCaret=false;
  function queueCaret(reveal=false) {
    revealCaret ||= reveal===true;
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>{const reveal=revealCaret;revealCaret=false;updateCaret(reveal);});
  }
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
      style.sheet.insertRule('html[data-syntax-profile="custom"] :is(#editor,.effect-sample)'+(category==='default'?'':' .'+syntaxClasses[category])+'{'+declarations+'}',0);
    }
  }
  function syncViewControls() {
    document.documentElement.dataset.syntaxProfile=view.profile;
    editor.dataset.motion=view.motion?'on':'off';
    $('syntax-profile').value=view.profile;
    $('show-formatting').checked=view.formatting;
    $('animate-effects').checked=view.motion;
    $('word-wrap').checked=view.wrap;editor.dataset.wrap=String(view.wrap);
    commentsToggle.checked=view.comments;
    applyCustomProfileStyles();
  }
  function applyView() {
    const selected=selection(), bounds=viewport.getBoundingClientRect();
    const top=[...editor.children].findIndex(row=>row.getBoundingClientRect().bottom>bounds.top);
    const offset=top<0?0:viewport.scrollTop-editor.children[top].offsetTop;
    syncViewControls();saveView();paint();
    if(top>=0)viewport.scrollTop=editor.children[top].offsetTop+Math.min(Math.max(0,offset),editor.children[top].offsetHeight-1);
    if(view.wrap)viewport.scrollLeft=0;
    if(selected)place(selected.anchor,selected.focus);queueCaret();
  }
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
  $('word-wrap').onchange=event=>{view.wrap=event.target.checked;applyView();};
  commentsToggle.onchange=event=>{view.comments=event.target.checked;applyView();};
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
  $('reset-view').onclick=()=>{view={...view,profile:'minimal',formatting:true,motion:false,wrap:false,comments:true};applyView();};
  syncViewControls();
  function paint() {
    const notes=view.comments?(model.comments||[]).map((note,index)=>({start:note.start,end:note.end,order:1e9+index,commentId:note.id,spec:{name:'span',classes:[],style:[]}})):[];
    starts=renderBuffer(editor,model.text,[...(view.formatting?model.ranges:[]),...notes],current?.file||'',view.profile==='custom'?view.customProfile:undefined);
    workspace.style.setProperty('--digits',Math.max(2,String(starts.length).length));
    renderComments();
    trackChanges();syncEditingControls();updateSourceOutput();
  }
  function snapshot(s=selection()) { return {model,anchor:s?.anchor??0,focus:s?.focus??0}; }
  function replace(from,to,value,after,previous) {
    if(!canEdit())return;
    closeEffects();chosenSelection=null;
    value=value.replace(/\r\n?/g,'\n');
    past.push(previous||snapshot()); if(past.length>200) past.shift(); future=[];
    model={...model,text:model.text.slice(0,from)+value+model.text.slice(to),ranges:moveRanges(model.ranges,from,to,value.length),comments:moveRanges(model.comments||[],from,to,value.length)};
    paint(); const destination=after??[from+value.length,from+value.length];
    place(...destination); updateCaret(true);
  }
  function historyStep(back) {
    if(!canEdit())return;
    const stack=back?past:future;
    if (!stack.length) return;
    closeEffects();chosenSelection=null;
    (back?future:past).push(snapshot());
    const item=stack.pop(); model=item.model; paint(); place(item.anchor,item.focus); updateCaret(true);
  }
  function selectedReplace(value) { const s=selection(); if(s) replace(s.from,s.to,value); }
  $('undo').onclick=()=>historyStep(true);
  $('redo').onclick=()=>historyStep(false);
  editor.addEventListener('beforeinput',e=>{
    if(!canEdit()) {e.preventDefault();return;}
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
  editor.addEventListener('compositionstart',()=>{
    if(!canEdit())return;
    closeEffects();chosenSelection=null;compositionSnapshot=snapshot();composing=true;
    syncEditingControls();block.hidden=true;editor.classList.remove('block-active');
  });
  function reconcile() {
    if(!canEdit())return;
    const next=editorText();
    if (next===model.text) return;
    let from=0,oldEnd=model.text.length,newEnd=next.length;
    while(from<oldEnd&&from<newEnd&&model.text[from]===next[from]) from++;
    while(oldEnd>from&&newEnd>from&&model.text[oldEnd-1]===next[newEnd-1]) {oldEnd--;newEnd--;}
    replace(from,oldEnd,next.slice(from,newEnd),null,compositionSnapshot);
  }
  editor.addEventListener('compositionend',()=>{composing=false;reconcile();compositionSnapshot=null;syncEditingControls();syncLeaveProtection();});
  editor.addEventListener('input',()=>{if(composing)syncLeaveProtection();else reconcile();});
  editor.addEventListener('paste',e=>{e.preventDefault();selectedReplace(e.clipboardData.getData('text/plain'));});
  for (const action of ['copy','cut']) editor.addEventListener(action,e=>{
    const s=selection(); if(!s) return;
    e.preventDefault();e.clipboardData.setData('text/plain',model.text.slice(s.from,s.to));
    if(action==='cut' && canEdit() && s.from<s.to) replace(s.from,s.to,'');
  });
  editor.addEventListener('drop',e=>e.preventDefault());
  editor.addEventListener('keydown',e=>{
    if (e.isComposing) return;
    const cmd=e.ctrlKey||e.metaKey, key=e.key.toLowerCase();
    if(cmd && e.altKey && key==='m') {e.preventDefault();openComment();return;}
    if(/^(Arrow(?:Left|Right|Up|Down)|Home|End|PageUp|PageDown)$/.test(e.key))queueCaret(true);
    if(cmd && (key==='z'||key==='y')) { e.preventDefault();historyStep(key==='z' && !e.shiftKey);return; }
    if(cmd && key==='a') {e.preventDefault();place(0,model.text.length);return;}
    if(e.key==='Escape') {
      if(!$('selection-tools').hidden || !$('selection-warning').hidden) {
        e.preventDefault();e.stopPropagation();dismissedSelection=selectionKey(chosenSelection);hideSelectionTools();return;
      }
      $('open').focus();return;
    }
    if(e.key!=='Tab') return;
    if(!canEdit())return;
    e.preventDefault(); const s=selection(); if (!s) return;
    if(!e.shiftKey && s.from===s.to) {selectedReplace('\t');return;}
    const begin=starts[lineAt(s.from)], last=lineAt(Math.max(s.from,s.to-1));
    const end=starts[last+1]===undefined?model.text.length:starts[last+1]-1;
    let text=model.text, ranges=model.ranges, comments=model.comments||[];
    for (let line=last;line>=lineAt(begin);line--) {
      const pos=starts[line];
      const remove=e.shiftKey ? (/^(?:\t| {1,8})/.exec(text.slice(pos))?.[0].length||0) : 0;
      const insert=e.shiftKey?'':'\t';
      if (!remove && !insert) continue;
      ranges=moveRanges(ranges,pos,pos+remove,insert.length);
      comments=moveRanges(comments,pos,pos+remove,insert.length);
      text=text.slice(0,pos)+insert+text.slice(pos+remove);
    }
    if (text===model.text) return;
    closeEffects();chosenSelection=null;past.push(snapshot(s)); if (past.length>200) past.shift(); future=[];
    const delta=text.length-model.text.length;
    model={...model,text,ranges,comments};paint();
    if(s.from===s.to) place(Math.max(begin,s.from+delta));
    else place(begin,end+delta);
    updateCaret(true);
  });
  document.addEventListener('selectionchange',queueCaret);
  editor.addEventListener('keyup',event=>{
    if(/^(Arrow(?:Left|Right|Up|Down)|Home|End|PageUp|PageDown)$/.test(event.key))queueCaret(true);
  });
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
    closeEffects();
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
    if(e.isComposing)return;
    if(newDialog.open || commentDialog.open) {
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s')e.preventDefault();
      return;
    }
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openPicker();}
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s' && !e.altKey) {e.preventDefault();$('save-source').click();}
    const effectTarget=e.target.closest?.('#editor,#format-selection,#selection-tools,#effect-picker');
    const legacyEffectKey=(e.ctrlKey||e.metaKey)&&e.shiftKey&&!e.altKey&&e.key.toLowerCase()==='e';
    const dropdownKey=!apple && e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.key==='ArrowDown';
    if(effectTarget && !composing && (legacyEffectKey || (dropdownKey && rememberSelection()))) {e.preventDefault();showEffects();}
    if(e.key==='Escape' && effectPicker.hidden && !$('source-output').hidden) {$('close-source').click();}
  });
  function choose(file) {
    closePicker();
    if(file===current) {++request;loading=false;dirtyGuardOff();syncEditingControls();editor.focus();return;}
    if(dirty) {
      pending=file;$('guard').hidden=false;$('guard-text').textContent='Discard edits to '+current.file+' and open '+file.file+'?';$('keep').focus();
    } else openItem(file);
  }
  $('keep').onclick=()=>{pending=null;$('guard').hidden=true;syncLeaveProtection();editor.focus();};
  $('discard').onclick=()=>{const next=pending;pending=null;$('guard').hidden=true;if(next) openItem(next);};
  function dirtyGuardOff() {pending=null;$('guard').hidden=true;syncLeaveProtection();}
  function openItem(item) {if(item.local)openScratch(item);else load(item);}
  function openScratch(item) {
    ++request;dirtyGuardOff();closeEffects();chosenSelection=null;loading=false;mode='edit';
    current={file:item.file,id:null,added:'',local:true};
    model=item.importFormatting?parseSource(item.text,item.file):{text:item.text,ranges:[]};
    original=model.text?'':modelSignature(model);past=[];future=[];
    paint();updateDocumentHeader();
    $('raw-source').hidden=true;$('raw-source').removeAttribute('href');
    const url=new URL(location.href);
    for(const param of ['id','file','line'])url.searchParams.delete(param);
    history.replaceState(null,'',url);
    $('new-document-form').reset();
    viewport.scrollTop=0;viewport.scrollLeft=0;updateHeader();
    editor.focus({preventScroll:true});place(0);updateCaret();
    announce('Local draft: '+current.file+'. Save downloads it; nothing is uploaded.');
  }
  function updateDocumentHeader() {
    $('filename').textContent=current.file;
    displayAddedDate($('selected-date'),current.added);
    $('status-file').textContent=current.file;
    $('status-file').title=current.local?'Local draft; Save downloads this document.':'Published source with local edits';
    $('language').textContent=languageName(current.file);
    document.title=current.file+(current.local?' (local)':'')+' | Source Folio';
  }
  async function load(item,initial=false) {
    const serial=++request;
    dirtyGuardOff();closeEffects();chosenSelection=null;loading=true;syncEditingControls();announce('');
    try {
      const path=item.file.split('/').map(encodeURIComponent).join('/');
      const response=await fetch('./shared/'+path);
      if(!response.ok) throw Error('Could not load '+item.file+' (HTTP '+response.status+').');
      const source=await response.text();
      if(serial!==request) return;
      const parsed=parseSource(source.replace(/\r\n?/g,'\n'),item.file);
      current=item;model=parsed;original=modelSignature(parsed);past=[];future=[];loading=false;
      paint();
      updateDocumentHeader();
      $('raw-source').href='./shared/'+path;$('raw-source').hidden=false;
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
      loading=false;syncEditingControls();announce(error.message,true);$('open').focus();
    }
  }
  $('copy').onclick=async()=>{
    if(!current) return;
    try {await copyPlain(model.text);announce('Code copied');}
    catch {editor.focus();place(0,model.text.length);announce('Code selected. Press Ctrl+C or Cmd+C to copy.');}
  };
  $('share').onclick=async()=>{
    if(!current || current.local) return;
    const url=new URL(location.href);url.search='';url.searchParams.set('id',current.id);
    const line=new URL(location.href).searchParams.get('line');if(line)url.searchParams.set('line',line);
    try {await copyPlain(url.href);announce('File link copied');} catch {announce(url.href,true);}
  };
  async function init() {
    try {
      const r=await fetch('./manifest.txt');if(!r.ok) throw Error('Could not load manifest.txt (HTTP '+r.status+').');
      files=parseManifest(await r.text());if(!files.length) throw Error('No files listed in manifest.txt.');
      if(current?.local)return;
      const params=new URL(location.href).searchParams;
      const requestedProfile=params.get('profile');
      if(['minimal','original','monochrome','custom'].includes(requestedProfile))view.profile=requestedProfile;
      if(params.has('view'))view.formatting=params.get('view')!=='clean';
      syncViewControls();
      const id=params.get('id'), file=params.get('file');
      const entry=id!==null?files.find(x=>x.id===id):file!==null?files.find(x=>x.file===file):files[0];
      if(!entry) throw Error('File not found in manifest.txt. Choose a shared file above.');
      await load(entry,true);
    } catch(error) {announce(current?.local?'Published files are unavailable. Local editing still works.':error.message,true);}
  }
  viewport.addEventListener('scroll',()=>{queueHeader();queueCaret();queueSelectionTools();queueLayout();},{passive:true});
  init();
}
if (document.querySelector('#editor')) editorPage();
if (document.querySelector('#gallery')) guidePage();
