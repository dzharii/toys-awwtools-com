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
    ['glow','Glow','Add a quiet halo without changing the surrounding layout.'],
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
  ],
  "Materials and light": [
    ['fire','Fire','A warm edge marks a hot path, an urgent issue, or an expensive operation.'],
    ['snow','Frost','An icy outline marks immutable, frozen, or inactive code.'],
    ['water','Water','Small drops suggest leakage, flowing resources, or a continuous stream.'],
    ['sunlight','Sunlight','A restrained glow celebrates an elegant or illuminating solution.'],
    ['ripple','Ripple','Concentric pulses show an event propagating to other parts of the system.'],
    ['dust','Dust','A sparse falling texture marks deprecated or disappearing work.']
  ]
};
const classes = new Set(Object.values(groups).flat().map(item => item[0]));
const formatTags = new Set(['span','font','b','strong','i','em','u','s','mark']);
const structureTags = new Set(['anchor','note','scope','fold','spoiler','value']);
const tags = new Set([...formatTags,...structureTags]);
const animatedEffects = new Set(['aurora','scan','pulse','draw','pointer','confetti','bounce','glitch','orbit','sparkle','march','pendulum','fireflies','big-arrow','viewfinder','bulbs','construction','radar','smell','fire','snow','water','ripple']);
const builtinTypes = /^(?:bool|byte|chan|double|error|float(?:32|64)?|int(?:8|16|32|64)?|long|rune|string|uint(?:8|16|32|64|ptr)?|void)$/;
const structuralAttributes = new Set(['id','ref','label','title','tone','placement','collapsed']);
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
  const spec = {name, close: !!tag[1], classes: [], style: [], attrs: {}};
  for (const [,key,,value] of tag[3].matchAll(/([\w-]+)\s*=\s*(["'])(.*?)\2/g)) {
    if (structureTags.has(name) && structuralAttributes.has(key) && !/[\x00-\x1f<>]/.test(value)) {
      spec.attrs[key] = value;
    } else if (key === 'class' && name === 'span') {
      const names = value.trim().split(/\s+/);
      if (!names.every(n => classes.has(n))) return;
      spec.classes.push(...names);
    } else if (key === 'color' && name === 'font' && safeStyle('color',value)) spec.style.push(['color',value]);
    else if (key === 'size' && name === 'font' && /^(small|medium|large|[1-7])$/.test(value)) {
      const sizes = ['','.75em','.85em','1em','1.2em','1.4em','1.7em','2em'];
      spec.style.push(['font-size',sizes[Number(value)] || ({small:'.85em',medium:'1em',large:'1.25em'})[value]]);
    } else if (key === 'style' && !structureTags.has(name)) {
      for (const declaration of value.split(';').map(v=>v.trim()).filter(Boolean)) {
        const [prop, val, extra] = declaration.split(':').map(v=>v.trim());
        if (!prop || !val || extra !== undefined || !safeStyle(prop,val)) return;
        spec.style.push([prop,val]);
      }
    } else return;
  }
  if (!spec.close) {
    if (name === 'anchor' && !spec.attrs.id) return;
    if ((name === 'note' || name === 'value') && !spec.attrs.ref) return;
    if ((name === 'scope' || name === 'fold' || name === 'spoiler') && !spec.attrs.id) return;
    if (!['true','false',undefined].includes(spec.attrs.collapsed)) return;
  }
  return spec;
}

function folioValue(raw) {
  const value = raw.trim();
  if (!value) return '';
  if (value === 'true') return true;
  if (value === 'false') return false;
  if (/^-?\d+(?:\.\d+)?$/.test(value)) return Number(value);
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
    try { return JSON.parse(value.startsWith("'") ? '"'+value.slice(1,-1).replaceAll('"','\\"')+'"' : value); }
    catch { return value.slice(1,-1); }
  }
  return value;
}

function parseFolioDeclaration(token) {
  const raw = token.startsWith('/*') && token.endsWith('*/') ? token.slice(2,-2) :
    token.startsWith('<!--') && token.endsWith('-->') ? token.slice(4,-3) : '';
  const lines = raw.replace(/\r\n?/g,'\n').trim().split('\n');
  if (lines[0].trim() !== '@folio') return null;
  const definitions = [], diagnostics = [];
  let current, body, bodyIndent = 0;
  for (let index=1;index<lines.length;index++) {
    const line=lines[index], trimmed=line.trim();
    if (body) {
      const indent=line.length-line.trimStart().length;
      if (trimmed && indent<=bodyIndent) {
        body=null;
        index--;
        continue;
      }
      current[body] += (current[body] ? '\n' : '')+line.slice(bodyIndent+4);
      continue;
    }
    if (!trimmed) continue;
    const heading=/^\s*\[([\w.-]+)\]\s*:\s*$/.exec(line);
    if (heading) {
      current={id:heading[1]};
      definitions.push(current);
      continue;
    }
    const property=/^(\s+)([\w-]+)\s*:\s*(.*)$/.exec(line);
    if (!current || !property) {
      diagnostics.push('Malformed @folio declaration near "'+trimmed.slice(0,40)+'".');
      return {definitions:[],diagnostics,valid:false};
    }
    const [,indent,key,value]=property;
    if (value === '|') {
      current[key]=''; body=key; bodyIndent=indent.length;
    } else if (key === 'step') {
      const step={};
      for (const part of value.split(/\s+\|\s+/)) {
        const pair=/^([\w-]+)\s*=\s*(.*)$/.exec(part);
        if (pair) step[pair[1]]=folioValue(pair[2]);
        else step.focus=folioValue(part);
      }
      (current.steps ||= []).push(step);
    } else if (key in current) {
      if (!Array.isArray(current[key])) current[key]=[current[key]];
      current[key].push(folioValue(value));
    } else current[key]=folioValue(value);
  }
  for (const definition of definitions) {
    if (!definition.type) diagnostics.push('Folio definition ['+definition.id+'] needs a type.');
  }
  return {definitions,diagnostics,valid:definitions.length>0 && !diagnostics.length};
}

function sanitizeDefinition(definition) {
  const types=new Set(['note','value','connection','effect','tour','illustration','portal','badge','callout']);
  const id=String(definition.id || ''), type=String(definition.type || '');
  const invalid=message=>({...definition,id,type,invalid:message});
  if (!types.has(type)) return invalid('Unknown folio definition type "'+type+'".');
  if (!/^[\w.-]+$/.test(id)) return invalid('Folio definition IDs may contain only letters, numbers, dot, underscore, and hyphen.');
  if (['connection','effect','illustration','portal','badge','callout'].includes(type)) {
    const references=type==='connection'?[definition.from,definition.to]:[definition.target];
    if (references.some(reference=>!reference || !/^[\w.-]+$/.test(String(reference))))
      return invalid(type+' ['+id+'] needs valid anchor references.');
  }
  if (type==='connection' && definition.route && !['direct','left','right','auto'].includes(definition.route))
    return invalid('Connection ['+id+'] has an unsupported route.');
  const colors=['mint','blue','amber','red','violet'];
  if (definition.color && !colors.includes(definition.color)) return invalid('Folio definition ['+id+'] has an unsupported color.');
  if (definition.tone && !['note','explanation','warning','suggestion','bug','praise','design','decision'].includes(String(definition.tone)))
    return invalid('Folio definition ['+id+'] has an unsupported tone.');
  if (type==='note' && !String(definition.title || '').trim()) return invalid('Note ['+id+'] needs a title.');
  if (type==='value' && (definition.value===undefined || definition.value===null)) return invalid('Value ['+id+'] needs a value.');
  if (['badge','callout'].includes(type) && !String(definition.label || '').trim()) return invalid(type+' ['+id+'] needs a label.');
  if (type==='tour' && !Array.isArray(definition.steps)) return invalid('Tour ['+id+'] needs repeated step definitions.');
  if (type==='illustration' && !safeAssetUrl(definition.src)) return invalid('Illustration ['+id+'] needs a safe relative shared asset.');
  if (type==='portal' && !safePortalHref(definition.href || ''))
    return invalid('Portal ['+id+'] needs a safe relative or same-page link.');
  if (type==='portal' && !String(definition.label || '').trim()) return invalid('Portal ['+id+'] needs a label.');
  if (type==='effect') {
    const names=String(definition.effects || definition.effect || '').split(/[,\s]+/).filter(Boolean);
    if (!names.length || names.some(name=>!classes.has(name))) return invalid('Effect ['+id+'] references an unknown visual effect.');
  }
  return {...definition,id,type};
}

function normalizeCompanion(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return [];
  const definitions=[];
  for (const [collection,items] of Object.entries(value)) {
    const type={notes:'note',values:'value',connections:'connection',effects:'effect',illustrations:'illustration',portals:'portal',tours:'tour',badges:'badge',callouts:'callout'}[collection];
    if (!type || !items) continue;
    if (Array.isArray(items)) {
      for (const item of items) if (item && typeof item==='object') definitions.push({type,...item});
    } else if (typeof items==='object') {
      for (const [id,item] of Object.entries(items)) {
        if (item && typeof item==='object') definitions.push({id,type,...item});
      }
    }
  }
  return definitions;
}

function analyzeFolio(model) {
  const diagnostics=[];
  const anchors=new Map(), definitions=new Map();
  for (const definition of model.definitions || []) {
    if (definition.invalid) {
      diagnostics.push(definition.invalid);
      continue;
    }
    if (!definition.id || definitions.has(definition.id)) diagnostics.push('Duplicate or missing folio definition ID'+(definition.id?' ['+definition.id+']':'')+'.');
    else definitions.set(definition.id,definition);
  }
  for (const object of model.objects || []) {
    if (object.start === object.end) {
      object.state='orphaned';
      diagnostics.push('The '+object.kind+' target '+(object.id || object.ref || '')+' has been removed or collapsed to an empty range.');
    } else object.state='valid';
    if (object.kind === 'anchor') {
      if (anchors.has(object.id)) diagnostics.push('Duplicate anchor ID ['+object.id+'].');
      else anchors.set(object.id,object);
    }
  }
  for (const object of model.objects || []) {
    if ((object.kind==='note' || object.kind==='value') && !definitions.has(object.ref))
      diagnostics.push('Undefined '+object.kind+' reference ['+object.ref+'].');
  }
  for (const definition of model.definitions || []) {
    if (definition.invalid) continue;
    if (definition.type==='connection' && (!anchors.has(definition.from) || !anchors.has(definition.to)))
      diagnostics.push('Connection ['+definition.id+'] must reference two valid anchors.');
    if (['effect','illustration','portal','badge','callout'].includes(definition.type) && !anchors.has(definition.target))
      diagnostics.push(definition.type+' ['+definition.id+'] references an unknown target.');
    if (definition.type==='tour' && !Array.isArray(definition.steps))
      diagnostics.push('Tour ['+definition.id+'] needs at least one step.');
    if (definition.type==='tour') {
      for (const step of definition.steps || []) {
        if (!step.focus || !anchors.has(step.focus)) diagnostics.push('Tour ['+definition.id+'] references an unknown focus anchor ['+step.focus+'].');
        if (step.note && !definitions.has(step.note)) diagnostics.push('Tour ['+definition.id+'] references an unknown note ['+step.note+'].');
        if (step.activate && !definitions.has(step.activate)) diagnostics.push('Tour ['+definition.id+'] activates an unknown object ['+step.activate+'].');
      }
    }
  }
  model.diagnostics=[...(model.parseDiagnostics||[]),...diagnostics];
  return model;
}

function parseSource(source, file, companion) {
  const stack = [], pairs = [], removed = [], definitions = normalizeCompanion(companion), parseDiagnostics=[];
  for (const token of microlight(source,file)) {
    if (token.kind !== 'comment') continue;
    const raw=source.slice(token.start,token.end);
    const declaration=parseFolioDeclaration(raw);
    if (declaration) {
      if (declaration.valid) {
        definitions.push(...declaration.definitions);
        removed.push(token);
      }
      parseDiagnostics.push(...declaration.diagnostics);
      continue;
    }
    const spec = marker(raw);
    if (!spec) continue;
    if (!spec.close) stack.push({...token, spec});
    else if (stack.at(-1)?.spec.name === spec.name) {
      const open = stack.pop();
      pairs.push({open,close:token});
      removed.push(open,token);
    }
  }
  removed.sort((a,b)=>a.start-b.start);
  let text = '', from = 0;
  for (const t of removed) {
    text += source.slice(from,t.start);
    t.visible = text.length;
    from = t.end;
  }
  text += source.slice(from);
  const ranges=[], objects=[];
  for (const {open,close} of pairs.sort((a,b)=>a.open.start-b.open.start)) {
    const common={start:open.visible,end:close.visible,order:open.start,spec:open.spec};
    if (formatTags.has(open.spec.name)) ranges.push(common);
    else objects.push({...common,...open.spec.attrs,kind:open.spec.name,key:'folio-'+objects.length});
  }
  return analyzeFolio({text,ranges:ranges.sort((a,b)=>a.order-b.order),objects,definitions:definitions.map(sanitizeDefinition),parseDiagnostics,diagnostics:[]});
}
function decorate(spec, range) {
  const span = document.createElement('span');
  span.classList.add('annotation','tag-'+spec.name,...spec.classes.map(n=>'fx-'+n));
  if (range?.key) {
    span.classList.add('folio-'+range.kind);
    span.dataset.folioKey=range.key;
    span.dataset.folioKind=range.kind;
    if (range.id) span.dataset.folioId=range.id;
    if (range.ref) span.dataset.folioRef=range.ref;
  }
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

function styledTokens(text, file) {
  const styled=[];
  const macros=[];
  if (/\.(?:c|cc|cpp|cxx|h|hh|hpp)$/i.test(file)) {
    for (const match of text.matchAll(/^[ \t]*#\s*[A-Za-z_]\w*/gm)) {
      macros.push({start:match.index,end:match.index+match[0].length,kind:'macro'});
      styled.push(macros.at(-1));
    }
  }
  for (const token of microlight(text,file)) {
    if (macros.some(macro=>token.start>=macro.start && token.end<=macro.end)) continue;
    let kind=token.kind, source=text.slice(token.start,token.end);
    if (kind==='keyword' && builtinTypes.test(source)) kind='builtin-type';
    if (!kind) continue;
    if (kind==='comment') {
      let offset=0;
      for (const match of source.matchAll(/\b(?:TODO|FIXME|XXX)\b/g)) {
        const start=token.start+match.index;
        if (start>token.start+offset) styled.push({start:token.start+offset,end:start,kind:'comment'});
        styled.push({start,end:start+match[0].length,kind:'comment-marker'});
        offset=match.index+match[0].length;
      }
      if (token.start+offset<token.end) styled.push({start:token.start+offset,end:token.end,kind:'comment'});
    } else if (kind==='string') {
      const matches=[...source.matchAll(/\\(?:x[\da-fA-F]{2}|u[\da-fA-F]{4}|.)/g)];
      if (/\.(?:c|cc|cpp|cxx|h|hh|hpp|go)$/i.test(file))
        matches.push(...source.matchAll(/%[-+# 0'"]*(?:\d+|\*)?(?:\.(?:\d+|\*))?(?:hh|h|ll|l|L|z|j|t)?[diuoxXfFeEgGaAcspnqvTt%]/g));
      matches.sort((a,b)=>a.index-b.index || b[0].length-a[0].length);
      let offset=0;
      for (const match of matches) {
        if (match.index<offset) continue;
        const start=token.start+match.index;
        if (start>token.start+offset) styled.push({start:token.start+offset,end:start,kind:'string'});
        styled.push({start,end:start+match[0].length,kind:match[0].startsWith('\\')?'escape':'format-specifier'});
        offset=match.index+match[0].length;
      }
      if (token.start+offset<token.end) styled.push({start:token.start+offset,end:token.end,kind:'string'});
    } else styled.push({...token,kind});
  }
  return styled.sort((a,b)=>a.start-b.start || b.end-a.end);
}

function allRanges(model) {
  return [...model.ranges,...model.objects].sort((a,b)=>a.order-b.order || (b.end-b.start)-(a.end-a.start));
}

function renderBuffer(editor, text, ranges, file, objects=[]) {
  const boundaries = new Set([0,text.length]), starts = [0], opens = new Map(), closes = new Map();
  const styled = styledTokens(text,file);
  for (const t of styled) { boundaries.add(t.start); boundaries.add(t.end); }
  for (let index = text.indexOf('\n'); index !== -1; index = text.indexOf('\n',index+1)) {
    boundaries.add(index); boundaries.add(index+1); starts.push(index+1);
  }
  for (const r of [...ranges,...objects]) {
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
    if (token && token.start <= pos && pos < token.end) parent.append(element('span',token.kind.replaceAll('_','-'),part));
    else parent.append(document.createTextNode(part));
  }
  if (!content.textContent) content.append(element('br'));
  editor.style.setProperty('--digits',Math.max(2,String(starts.length).length));
  editor.replaceChildren(fragment);
  return starts;
}
const viewPresets = {
  clean: {notes:false,connections:false,scopes:false,illustrations:false,effects:false,motion:false},
  reading: {notes:true,connections:false,scopes:true,illustrations:true,effects:false,motion:false},
  review: {notes:true,connections:false,scopes:true,illustrations:true,effects:false,motion:false},
  diagram: {notes:false,connections:true,scopes:true,illustrations:true,effects:false,motion:false},
  showcase: {notes:true,connections:true,scopes:true,illustrations:true,effects:true,motion:true},
  guided: {notes:true,connections:true,scopes:true,illustrations:true,effects:true,motion:false}
};
const defaultCustomProfile={
  keyword:{fontWeight:'bold'},
  builtinType:{fontWeight:'bold'},
  comment:{color:'#91A653'},
  string:{fontStyle:'italic'},
  escapeSequence:{color:'#72AABD'},
  formatSpecifier:{color:'#72AABD'},
  macro:{color:'#72AABD'},
  commentMarker:{color:'#F1CE79',fontWeight:'bold'}
};
const syntaxClasses={keyword:'keyword',builtinType:'builtin-type',comment:'comment',string:'string',escapeSequence:'escape',formatSpecifier:'format-specifier',macro:'macro',commentMarker:'comment-marker'};
const customProperties={color:'color',backgroundColor:'background-color',fontWeight:'font-weight',fontStyle:'font-style',textDecorationLine:'text-decoration-line',textDecorationColor:'text-decoration-color',textDecorationStyle:'text-decoration-style'};
function validateCustomProfile(value) {
  if (!value || typeof value!=='object' || Array.isArray(value)) throw Error('The custom profile must be a JSON object.');
  const result={};
  for (const [category,rules] of Object.entries(value)) {
    if (!syntaxClasses[category]) throw Error('Unknown syntax category "'+category+'".');
    if (!rules || typeof rules!=='object' || Array.isArray(rules)) throw Error('Rules for "'+category+'" must be an object.');
    result[category]={};
    for (const [property,raw] of Object.entries(rules)) {
      const cssProperty=customProperties[property];
      if (!cssProperty) throw Error('Unsupported property "'+property+'".');
      const cssValue=String(raw);
      if (cssValue!=='inherit' && !safeStyle(cssProperty,cssValue)) throw Error('Invalid '+property+' value for "'+category+'".');
      result[category][property]=cssValue;
    }
  }
  return result;
}
function loadViewSettings() {
  const fallback={mode:'reading',profile:'minimal',customProfile:structuredClone(defaultCustomProfile),layers:{...viewPresets.reading}};
  try {
    const saved=JSON.parse(localStorage.getItem('source-folio-view') || 'null');
    if (!saved || !viewPresets[saved.mode] || !['minimal','original','monochrome','custom'].includes(saved.profile)) return fallback;
    const customProfile=validateCustomProfile(saved.customProfile || defaultCustomProfile);
    return {mode:saved.mode,profile:saved.profile,customProfile,layers:{...viewPresets[saved.mode],...saved.layers}};
  } catch { return fallback; }
}
function svgNode(tag, attributes={}) {
  const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for (const [name,value] of Object.entries(attributes)) node.setAttribute(name,value);
  return node;
}
function safeAssetUrl(source) {
  if (typeof source !== 'string' || !source || /^(?:[a-z]+:|\/|#)/i.test(source) || source.split('/').includes('..')) return null;
  return './shared/'+source.split('/').map(encodeURIComponent).join('/');
}
function safePortalHref(value) {
  if (typeof value!=='string' || !value.trim() || /^(?:[a-z]+:|\/|#)/i.test(value.trim()) || value.replaceAll('\\','/').split('/').includes('..')) return null;
  try {
    const url=new URL(value,location.href);
    return ['http:','https:'].includes(url.protocol) && url.origin===location.origin ? url.href : null;
  } catch { return null; }
}

function editorPage() {
  const $ = id => document.getElementById(id);
  const editor=$('editor'), viewport=$('viewport'), block=$('block'), folioOverlays=$('folio-overlays');
  let files=[], current, original='', model={text:'',ranges:[],objects:[],definitions:[],diagnostics:[]}, starts=[0];
  let past=[], future=[], composing=false, dirty=false, request=0;
  let options=[], active=0, pending=null, timer, frame=0;
  let view=loadViewSettings();
  const foldStates=new Map(), revealedSpoilers=new Set(), openNotes=new Set(), tourOpenNotes=new Set();
  let tourIndex=0, activeTour=null, overlayFrame=0;
  const prefersReducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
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
    if (focused && editor.children[line]?.classList.contains('folio-folded-line')) {
      let visible=line-1;
      while (visible>=0 && editor.children[visible]?.classList.contains('folio-folded-line')) visible--;
      if (visible>=0) place(Math.max(starts[visible],(starts[visible+1] ?? model.text.length)-1));
      return;
    }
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
  function queueOverlays() {
    cancelAnimationFrame(overlayFrame);
    overlayFrame=requestAnimationFrame(renderFolioOverlays);
  }
  function saveView() {
    try { localStorage.setItem('source-folio-view',JSON.stringify(view)); } catch {}
  }
  function applyCustomProfileStyles() {
    let style=document.getElementById('custom-syntax-profile');
    if (!style) {
      style=element('style');style.id='custom-syntax-profile';document.head.append(style);
    }
    while (style.sheet.cssRules.length) style.sheet.deleteRule(0);
    for (const [category,rules] of Object.entries(view.customProfile || {})) {
      const declarations=Object.entries(rules).map(([property,value])=>customProperties[property]+':'+value).join(';');
      style.sheet.insertRule('html[data-syntax-profile="custom"] .'+syntaxClasses[category]+'{'+declarations+'}',0);
    }
  }
  function syncViewControls() {
    document.documentElement.dataset.syntaxProfile=view.profile;
    editor.dataset.presentationMode=view.mode;
    editor.dataset.motion=view.layers.motion?'on':'off';
    $('view-mode').value=view.mode;
    $('syntax-profile').value=view.profile;
    applyCustomProfileStyles();
    for (const control of document.querySelectorAll('[data-layer]')) control.checked=Boolean(view.layers[control.dataset.layer]);
  }
  function setViewMode(mode) {
    if (!viewPresets[mode]) return;
    if (mode!=='guided') tourOpenNotes.clear();
    view={...view,mode,layers:{...view.layers,...viewPresets[mode]}};
    syncViewControls();saveView();paint();queueOverlays();
  }
  function applyView() { syncViewControls();saveView();paint();queueOverlays(); }
  $('view-toggle').onclick=()=> {
    $('view-panel').hidden=!$('view-panel').hidden;
    $('view-toggle').setAttribute('aria-expanded',String(!$('view-panel').hidden));
  };
  document.addEventListener('pointerdown',event=>{
    if (!event.target.closest('.view-control')) {
      $('view-panel').hidden=true;
      $('view-toggle').setAttribute('aria-expanded','false');
    }
  });
  $('view-mode').onchange=event=>setViewMode(event.target.value);
  $('syntax-profile').onchange=event=>{view.profile=event.target.value;applyView();};
  $('customize-profile').onclick=()=>{
    const editor=$('profile-editor');
    editor.hidden=!editor.hidden;
    if (!editor.hidden) {
      $('profile-json').value=JSON.stringify(view.customProfile, null, 2);
      $('profile-error').textContent='';
      $('profile-json').focus();
    }
  };
  $('apply-profile').onclick=()=>{
    try {
      const customProfile=validateCustomProfile(JSON.parse($('profile-json').value));
      view={...view,profile:'custom',customProfile};$('profile-error').textContent='Custom profile applied.';applyView();
    } catch (error) {
      $('profile-error').textContent=error.message;
    }
  };
  $('reset-profile').onclick=()=>{
    view={...view,profile:'minimal',customProfile:structuredClone(defaultCustomProfile)};
    $('profile-json').value=JSON.stringify(view.customProfile, null, 2);$('profile-error').textContent='Custom profile reset.';applyView();
  };
  for (const control of document.querySelectorAll('[data-layer]')) control.onchange=()=>{
    view.layers[control.dataset.layer]=control.checked;applyView();
  };
  $('reset-view').onclick=()=>{view={...view,mode:'reading',profile:'minimal',layers:{...viewPresets.reading}};applyView();};
  syncViewControls();

  function visibleFormattingRanges() {
    return view.mode==='clean' ? [] : model.ranges;
  }
  function paint() {
    starts=renderBuffer(editor,model.text,visibleFormattingRanges(),current?.file||'',model.objects);
    editor.classList.toggle('has-folio',model.objects.some(x=>['note','scope','fold','spoiler','value','anchor'].includes(x.kind)));
    trackChanges();applyObjectStates();queueOverlays();updateDiagnostics();
  }
  function applyObjectStates() {
    for (const segment of editor.querySelectorAll('.is-revealed,.tour-focus')) segment.classList.remove('is-revealed','tour-focus');
    for (const row of editor.children) {
      row.classList.remove('folio-folded-line');
      row.style.removeProperty('padding-bottom');
      row.removeAttribute('aria-hidden');
      row.inert=false;
    }
    if (view.mode==='clean') return;
    for (const object of model.objects) {
      const segments=editor.querySelectorAll('[data-folio-key="'+CSS.escape(object.key)+'"]');
      if (object.kind==='spoiler' && revealedSpoilers.has(object.key)) for (const segment of segments) segment.classList.add('is-revealed');
      if (object.kind==='fold') {
        const collapsed=foldStates.has(object.key) ? foldStates.get(object.key) : object.collapsed==='true';
        if (collapsed) for (let line=lineAt(object.start)+1;line<=lineAt(Math.max(object.start,object.end-1));line++) {
          const row=editor.children[line];
          if (row) {
            row.classList.add('folio-folded-line');
            row.setAttribute('aria-hidden','true');
            row.inert=true;
          }
        }
      }
    }
  }
  function updateDiagnostics() {
    const control=$('diagnostics'), count=model.diagnostics?.length || 0;
    control.hidden=!count;
    control.textContent=count ? count+' annotation '+(count===1?'warning':'warnings') : '';
    control.onclick=()=>announce(model.diagnostics.join(' '),true);
  }
  function rangeGeometry(key) {
    const segments=[...editor.querySelectorAll('[data-folio-key="'+CSS.escape(key)+'"]')];
    const overlayRect=folioOverlays.getBoundingClientRect();
    const rects=segments.flatMap(segment=>[...segment.getClientRects()]).filter(rect=>rect.width || rect.height);
    if (!rects.length) return null;
    const left=Math.min(...rects.map(rect=>rect.left-overlayRect.left+viewport.scrollLeft));
    const right=Math.max(...rects.map(rect=>rect.right-overlayRect.left+viewport.scrollLeft));
    const top=Math.min(...rects.map(rect=>rect.top-overlayRect.top+viewport.scrollTop));
    const bottom=Math.max(...rects.map(rect=>rect.bottom-overlayRect.top+viewport.scrollTop));
    return {left,right,top,bottom,width:right-left,height:bottom-top};
  }
  function lineBandGeometry(object) {
    const range=rangeGeometry(object?.key);if(!range) return null;
    const overlayRect=folioOverlays.getBoundingClientRect();
    const first=lineAt(object.start), last=lineAt(Math.max(object.start,object.end-1));
    const rows=[];
    for (let index=first;index<=last;index++) {
      const row=editor.children[index], content=row?.querySelector('.line-content');
      if (row && content) {
        const contentRect=content.getBoundingClientRect(), rowRect=row.getBoundingClientRect();
        rows.push({
          left:contentRect.left-overlayRect.left+viewport.scrollLeft,
          right:contentRect.right-overlayRect.left+viewport.scrollLeft,
          contentBottom:contentRect.bottom-overlayRect.top+viewport.scrollTop,
          top:rowRect.top-overlayRect.top+viewport.scrollTop,
          bottom:rowRect.bottom-overlayRect.top+viewport.scrollTop,
          height:rowRect.height
        });
      }
    }
    if (!rows.length) return range;
    const rangeCenter=range.top+range.height/2;
    const anchorElement=editor.querySelector('[data-folio-key="'+CSS.escape(object.key)+'"]');
    const anchorRowElement=anchorElement?.closest('.line');
    const explicitLine=Number(anchorRowElement?.dataset.line || 0)-1;
    const directContent=anchorRowElement?.querySelector('.line-content')?.getBoundingClientRect();
    const visibleRows=[...editor.children].flatMap((row,index)=>{
      const rect=row.getBoundingClientRect();
      const content=row.querySelector('.line-content')?.getBoundingClientRect();
      return rect.height ? [{index,top:rect.top-overlayRect.top+viewport.scrollTop,height:rect.height,contentBottom:(content?.bottom || rect.top)-overlayRect.top+viewport.scrollTop}] : [];
    });
    const anchorRow=visibleRows.find(row=>row.index===explicitLine) ||
      visibleRows.sort((a,b)=>Math.abs(a.top+a.height/2-rangeCenter)-Math.abs(b.top+b.height/2-rangeCenter))[0];
    return {
      ...range,
      lineLeft:Math.min(...rows.map(row=>row.left)),
      lineRight:Math.max(...rows.map(row=>row.right)),
      lineContentBottom:rows.at(-1).contentBottom,
      lineTop:rows[0].top,
      lineBottom:rows.at(-1).bottom,
      lineHeight:rows[0].height,
      anchorLineTop:anchorRow?.top ?? rows[0].top,
      anchorLineHeight:anchorRow?.height ?? rows[0].height,
      anchorContentBottom:directContent?directContent.bottom-overlayRect.top+viewport.scrollTop:(anchorRow?.contentBottom ?? range.bottom),
      anchorLine:anchorRow?.index ?? first,
      firstLine: first
    };
  }
  function definitionMap() {
    const definitions=new Map();
    for (const definition of model.definitions) if (!definition.invalid && !definitions.has(definition.id)) definitions.set(definition.id,definition);
    return definitions;
  }
  function anchorMap() { return new Map(model.objects.filter(object=>object.kind==='anchor' && object.start<object.end).map(object=>[object.id,object])); }
  function addOverlayControl(ui, className, text, x, y) {
    const control=element('button','folio-control '+className,text);
    control.style.left=x+'px';control.style.top=y+'px';
    ui.append(control);return control;
  }
  function clearOpenNotes() {
    openNotes.clear();tourOpenNotes.clear();queueOverlays();
  }
  function closeLastOpenNote() {
    const key=[...openNotes].at(-1);
    if (!key) return false;
    openNotes.delete(key);queueOverlays();
    requestAnimationFrame(()=>folioOverlays.querySelector('[data-note-key="'+CSS.escape(key)+'"]')?.focus());
    return true;
  }
  function moveFromCode(node, gutterLeft) {
    const overlay=node.getBoundingClientRect();
    const intersects=[...editor.querySelectorAll('.line-content')].some(content=>{
      const rect=content.getBoundingClientRect();
      return rect.width && rect.height && overlay.left<rect.right && overlay.right>rect.left && overlay.top<rect.bottom && overlay.bottom>rect.top;
    });
    if (intersects) node.style.left=gutterLeft+'px';
  }
  function packOverlay(node, ui, minLeft, maxRight) {
    for (let attempt=0;attempt<8;attempt++) {
      const current=node.getBoundingClientRect();
      const collision=[...ui.children].find(other=>{
        if (other===node || !other.matches('.folio-control,.folio-attached,.folio-value-badge,.folio-connection-label')) return false;
        const rect=other.getBoundingClientRect();
        return current.left<rect.right+8 && current.right>rect.left-8 && current.top<rect.bottom+8 && current.bottom>rect.top-8;
      });
      if (!collision) break;
      const rect=collision.getBoundingClientRect();
      const nextLeft=parseFloat(node.style.left)+rect.right-current.left+8;
      if (nextLeft+current.width<=maxRight) node.style.left=nextLeft+'px';
      else {
        node.style.left=minLeft+'px';
        node.style.top=(parseFloat(node.style.top)+rect.bottom-current.top+8)+'px';
      }
    }
  }
  function relayoutCompactOverlays(ui) {
    if (viewport.clientWidth>630) return;
    const overlayRect=folioOverlays.getBoundingClientRect();
    const nodes=[...ui.querySelectorAll('.folio-note-pin,.folio-value-badge,.folio-attached')];
    for (const node of nodes) {
      const key=node.dataset.overlayKey, target=editor.querySelector('[data-folio-key="'+CSS.escape(key || '')+'"]');
      const row=target?.closest('.line'), content=row?.querySelector('.line-content')?.getBoundingClientRect();
      if (!row || !content) continue;
      const left=content.left-overlayRect.left+viewport.scrollLeft, top=content.bottom-overlayRect.top+viewport.scrollTop;
      node.style.left=left+'px';
      node.style.top=(top+6)+'px';
      packOverlay(node,ui,12,viewport.scrollLeft+viewport.clientWidth-12);
    }
  }
  function settleConnectionLabel(node, ui, originTop) {
    const minTop=viewport.scrollTop+8, maxTop=viewport.scrollTop+viewport.clientHeight-48;
    for (const offset of [0, -42, 42, -84, 84, -126, 126, -168, 168]) {
      node.style.top=Math.max(minTop,Math.min(maxTop,originTop+offset))+'px';
      const current=node.getBoundingClientRect();
      const hitsCode=[...editor.querySelectorAll('.line-content')].some(content=>{
        if (content.parentElement.classList.contains('folio-folded-line')) return false;
        const rect=content.getBoundingClientRect();
        return rect.width && rect.height && current.left<rect.right && current.right>rect.left && current.top<rect.bottom && current.bottom>rect.top;
      });
      const hitsUi=[...ui.children].some(other=>{
        if (other===node || !other.matches('.folio-control,.folio-attached,.folio-value-badge,.folio-connection-label')) return false;
        const rect=other.getBoundingClientRect();
        return current.left<rect.right && current.right>rect.left && current.top<rect.bottom && current.bottom>rect.top;
      });
      if (!hitsCode && !hitsUi) return;
    }
    node.hidden=true;
  }
  function activateTour(definition,index) {
    activeTour=definition;tourIndex=Math.max(0,Math.min(index,(definition.steps?.length || 1)-1));queueOverlays();
    tourOpenNotes.clear();
    const step=definition.steps?.[tourIndex], anchor=anchorMap().get(step?.focus);
    if (step?.note) {
      for (const object of model.objects.filter(item=>item.kind==='note' && item.ref===step.note)) tourOpenNotes.add(object.key);
    }
    if (anchor) {
      const geometry=rangeGeometry(anchor.key);
      if (geometry) viewport.scrollTo({top:Math.max(0,geometry.top-viewport.clientHeight*.25),behavior:prefersReducedMotion.matches?'auto':'smooth'});
    }
  }
  function renderFolioOverlays() {
    for (const focused of editor.querySelectorAll('.tour-focus')) focused.classList.remove('tour-focus');
    for (const target of editor.querySelectorAll('.folio-connection-target')) {
      target.classList.remove('folio-connection-target');
      target.style.removeProperty('--connection-color');
    }
    for (const target of editor.querySelectorAll('.folio-note-target')) target.classList.remove('folio-note-target');
    for (const row of editor.children) row.style.removeProperty('padding-bottom');
    for (const object of model.objects.filter(item=>item.kind==='fold')) {
      const row=editor.children[lineAt(object.start)];
      if (row) row.style.paddingBottom='44px';
    }
    const spacerRight=viewport.scrollLeft+viewport.clientWidth-12, spacerAnchors=anchorMap();
    const compactOverlay=viewport.clientWidth<=630;
    const reserveFactSpace=object=>{
      const band=lineBandGeometry(object);
      if (band && band.lineRight+260>spacerRight) {
        const row=editor.children[band.anchorLine];
        if (row) row.style.paddingBottom=Math.max(parseFloat(row.style.paddingBottom)||0,38)+'px';
      }
    };
    for (const object of model.objects.filter(item=>item.kind==='value')) reserveFactSpace(object);
    for (const definition of model.definitions.filter(item=>['badge','callout'].includes(item.type) && !item.invalid)) reserveFactSpace(spacerAnchors.get(definition.target));
    if (compactOverlay) {
      for (const object of model.objects.filter(item=>item.kind==='note' || item.kind==='value')) {
        const band=lineBandGeometry(object), row=band&&editor.children[band.anchorLine];
        if (row) row.style.paddingBottom=Math.max(parseFloat(row.style.paddingBottom)||0,44)+'px';
      }
      for (const definition of model.definitions.filter(item=>['badge','callout'].includes(item.type) && !item.invalid)) {
        const band=lineBandGeometry(spacerAnchors.get(definition.target)), row=band&&editor.children[band.anchorLine];
        if (row) row.style.paddingBottom=Math.max(parseFloat(row.style.paddingBottom)||0,44)+'px';
      }
    }
    folioOverlays.replaceChildren();
    folioOverlays.classList.remove('folio-overlays-has-tour');
    editor.classList.remove('tour-active');
    editor.style.removeProperty('--tour-dock-height');
    if (!current || view.mode==='clean') return;
    const width=Math.max(viewport.clientWidth,editor.scrollWidth), height=Math.max(viewport.clientHeight,editor.scrollHeight);
    folioOverlays.style.width=width+'px';folioOverlays.style.height=height+'px';
    const svg=svgNode('svg',{class:'folio-svg',width,height,'aria-hidden':'true'});
    const defs=svgNode('defs');
    const colors={mint:'#82c9b5',blue:'#7ea8e8',amber:'#ddb36a',red:'#e98a83',violet:'#b59be2'};
    for (const [name,color] of Object.entries(colors)) {
      const marker=svgNode('marker',{id:'folio-arrow-'+name,viewBox:'0 0 10 10',refX:'8',refY:'5',markerWidth:'5',markerHeight:'5',orient:'auto-start-reverse'});
      marker.append(svgNode('path',{d:'M 0 0 L 10 5 L 0 10 z',fill:color}));defs.append(marker);
    }
    svg.append(defs);folioOverlays.append(svg);
    const ui=element('div','folio-ui');folioOverlays.append(ui);
    const uiViewportLeft=viewport.scrollLeft+12, uiViewportRight=viewport.scrollLeft+viewport.clientWidth-12;
    const definitions=definitionMap(), anchors=anchorMap();
    const tours=[...definitions.values()].filter(definition=>definition.type==='tour');
    if (view.mode==='guided' && !activeTour) activeTour=tours[0] || null;
    const activeStep=view.mode==='guided'?activeTour?.steps?.[tourIndex]:null;
    const connections=[...definitions.values()].filter(definition=>definition.type==='connection' &&
      (view.mode!=='guided' || (activeStep?.activate && definition.id===activeStep.activate)));

    if (view.mode==='review') {
      const review=element('aside','folio-review-panel');
      review.setAttribute('aria-label','Code review annotations');
      const notes=model.objects.filter(object=>object.kind==='note' && definitions.has(object.ref));
      review.append(element('h3','',notes.length+' review '+(notes.length===1?'note':'notes')));
      for (const object of notes) {
        const definition=definitions.get(object.ref), item=element('button','folio-review-item');
        item.append(element('strong','',definition.title || object.ref),element('span','',definition.tone || definition.type || 'note'),element('small','','Line '+(lineAt(object.start)+1)));
        item.onclick=()=>{
          openNotes.add(object.key);renderFolioOverlays();
          const geometry=rangeGeometry(object.key);
          if (geometry) viewport.scrollTo({top:Math.max(0,geometry.top-viewport.clientHeight*.35),behavior:prefersReducedMotion.matches?'auto':'smooth'});
        };
        review.append(item);
      }
      ui.append(review);
    }

    if (view.layers.effects) {
      for (const definition of model.definitions.filter(item=>item.type==='effect' && !item.invalid)) {
        const target=anchors.get(definition.target);
        if (!target) continue;
        for (const name of String(definition.effects || definition.effect || '').split(/[,\s]+/).filter(name=>classes.has(name))) {
          for (const segment of editor.querySelectorAll('[data-folio-key="'+CSS.escape(target.key)+'"]')) segment.classList.add('fx-'+name);
        }
      }
    }

    if (view.layers.scopes) {
      for (const object of model.objects.filter(item=>item.kind==='scope')) {
        const box=rangeGeometry(object.key);if(!box) continue;
        svg.append(svgNode('rect',{x:Math.max(2,box.left-10),y:box.top-6,width:box.width+20,height:box.height+12,rx:'7',class:'folio-scope-box'}));
        const labelY=box.bottom>viewport.scrollTop+36 ? Math.max(viewport.scrollTop+18,box.top-10) : box.top-10;
        const label=svgNode('text',{x:box.left+4,y:labelY,class:'folio-scope-label'});
        label.textContent=object.label || object.title || object.id;svg.append(label);
      }
    }

    if (view.layers.connections) {
      for (const definition of connections) {
        const fromObject=anchors.get(definition.from), toObject=anchors.get(definition.to);
        const from=lineBandGeometry(fromObject), to=lineBandGeometry(toObject);
        if (!from || !to || !fromObject || !toObject) continue;
        const colorName=colors[definition.color]?definition.color: 'mint', color=colors[colorName];
        const route=definition.route==='left'?'right':(definition.route || 'auto');
        let d, startY=from.top+from.height/2, endY=to.top+to.height/2;
        const top=Math.min(startY,endY), bottom=Math.max(startY,endY), overlayRect=folioOverlays.getBoundingClientRect();
        const intersectingLines=[...editor.querySelectorAll('.line-content')]
          .map(node=>node.getBoundingClientRect())
          .filter(rect=>rect.bottom-overlayRect.top+viewport.scrollTop>=top && rect.top-overlayRect.top+viewport.scrollTop<=bottom);
        const occupiedRight=Math.max(from.lineRight || from.right,to.lineRight || to.right,...intersectingLines.map(rect=>rect.right-overlayRect.left+viewport.scrollLeft));
        const visibleRight=viewport.scrollLeft+viewport.clientWidth-18;
        const startX=(from.lineRight || from.right)+8, endX=(to.lineRight || to.right)+8;
        const rightLane=Math.min(width-20,Math.max(visibleRight,occupiedRight+56));
        d=route==='direct' ? `M ${startX} ${startY} L ${endX} ${endY}` :
          `M ${startX} ${startY} C ${rightLane} ${startY}, ${rightLane} ${endY}, ${endX} ${endY}`;
        const connectionClass=['folio-connection',definition.style==='invalid'?'is-invalid':''].join(' ');
        svg.append(svgNode('path',{d,class:'folio-connection-halo'}));
        const path=svgNode('path',{d,class:connectionClass,stroke:color,'marker-end':'url(#folio-arrow-'+colorName+')'});
        if (definition.bidirectional==='true' || definition.bidirectional===true) path.setAttribute('marker-start','url(#folio-arrow-'+colorName+')');
        svg.append(path);
        for (const object of [fromObject,toObject]) {
          for (const segment of editor.querySelectorAll('[data-folio-key="'+CSS.escape(object.key)+'"]')) {
            segment.classList.add('folio-connection-target');
            segment.style.setProperty('--connection-color',color);
          }
        }
        if (definition.label) {
          const pill=element('span','folio-connection-label',definition.label);
          const topBound=viewport.scrollTop+20, bottomBound=viewport.scrollTop+viewport.clientHeight-36;
          const labelTop=Math.max(topBound,Math.min(bottomBound,(startY+endY)/2-12));
          pill.style.left=Math.max(uiViewportLeft,Math.min(width-260,uiViewportRight-250,rightLane-24))+'px';
          pill.style.top=labelTop+'px';pill.style.color=color;ui.append(pill);
          settleConnectionLabel(pill,ui,labelTop);
        }
        if (view.layers.motion && !prefersReducedMotion.matches && /particles|pulse/.test(String(definition.effect || ''))) {
          const count=definition.effect==='pulse'?1:2;
          for (let index=0;index<count;index++) {
            const particle=svgNode('circle',{r:definition.effect==='pulse'?'4':'2.7',fill:color,class:'folio-particle'});
            const motion=svgNode('animateMotion',{dur:(index+3)+'s',repeatCount:'indefinite',begin:(-index*1.3)+'s',path:d});particle.append(motion);svg.append(particle);
          }
        }
      }
    }

    if (view.layers.notes) {
      for (const object of model.objects.filter(item=>item.kind==='note')) {
        const definition=definitions.get(object.ref), box=lineBandGeometry(object);
        if (!definition || !box || (view.mode==='guided' && activeStep?.note===object.ref)) continue;
        const noteOpen=openNotes.has(object.key) || tourOpenNotes.has(object.key);
        const tone=definition.tone || 'explanation';
        const glyph=({warning:'!',suggestion:'!',bug:'×',praise:'◆',design:'◆',decision:'◆'})[tone] || 'i';
        const pinX=box.lineRight+12+28<=uiViewportRight?box.lineRight+12:uiViewportLeft+48;
        const pin=addOverlayControl(ui,'folio-note-pin',glyph,compactOverlay?box.lineLeft:pinX,
          compactOverlay?box.anchorContentBottom+6:box.anchorLineTop+Math.max(0,(box.anchorLineHeight-28)/2));
        pin.dataset.noteKey=object.key;
        pin.dataset.overlayKey=object.key;
        pin.classList.add('tone-'+tone);
        if (!compactOverlay) moveFromCode(pin,Math.max(uiViewportLeft,box.lineLeft-36));
        packOverlay(pin,ui,uiViewportLeft,uiViewportRight);
        pin.setAttribute('aria-expanded',String(noteOpen));
        pin.setAttribute('aria-label',(noteOpen?'Hide ':'Show ')+(definition.title || 'code note'));
        pin.onclick=()=>{
          if (!tourOpenNotes.delete(object.key)) openNotes.has(object.key)?openNotes.delete(object.key):openNotes.add(object.key);
          queueOverlays();
        };
        for (const segment of editor.querySelectorAll('[data-folio-key="'+CSS.escape(object.key)+'"]')) {
          segment.classList.toggle('folio-note-target',noteOpen);
        }
        if (!noteOpen) continue;
        const card=element('article','folio-note-card is-open tone-'+tone);
        const heading=element('span','folio-note-kicker',tone);
        const close=element('button','folio-note-close','×');
        close.type='button';close.setAttribute('aria-label','Close '+(definition.title || 'note'));
        close.onclick=()=>{
          if (!openNotes.delete(object.key)) tourOpenNotes.delete(object.key);
          queueOverlays();
          requestAnimationFrame(()=>folioOverlays.querySelector('[data-note-key="'+CSS.escape(object.key)+'"]')?.focus());
        };
        card.append(heading,close);
        card.append(element('h3','',definition.title || 'Code note'));
        if (definition.body) card.append(element('p','',definition.body));
        ui.append(card);
        if (box.lineRight+24+380<=uiViewportRight) {
          card.style.left=(box.lineRight+24)+'px';card.style.top=box.top+'px';
        } else {
          card.classList.add('is-docked');
          card.style.left=box.lineLeft+'px';
          card.style.top=(box.lineContentBottom+14)+'px';
          const row=editor.children[box.anchorLine];
          if (row) row.style.paddingBottom=(card.offsetHeight+24)+'px';
        }
      }
      for (const object of model.objects.filter(item=>item.kind==='value')) {
        const definition=definitions.get(object.ref), box=lineBandGeometry(object);
        if (!definition || !box) continue;
        const value=element('span','folio-value-badge',(definition.label ? definition.label+': ' : '')+definition.value);
        value.dataset.overlayKey=object.key;
        const inFlow=compactOverlay || box.lineRight+260>uiViewportRight;
        value.style.left=(inFlow?box.lineLeft:box.lineRight+12)+'px';
        value.style.top=(inFlow?box.anchorContentBottom+6:box.anchorLineTop+Math.max(0,(box.anchorLineHeight-28)/2))+'px';ui.append(value);
        packOverlay(value,ui,uiViewportLeft,uiViewportRight);
      }
    }

    for (const object of model.objects.filter(item=>item.kind==='fold')) {
      const box=lineBandGeometry(object);if(!box) continue;
      const collapsed=foldStates.has(object.key)?foldStates.get(object.key):object.collapsed==='true';
      const control=addOverlayControl(ui,'folio-fold-control',(collapsed?'▸ ':'▾ ')+(object.label || object.title || object.id),box.lineLeft,box.lineContentBottom+8);
      control.setAttribute('aria-expanded',String(!collapsed));
      packOverlay(control,ui,uiViewportLeft,uiViewportRight);
      control.onclick=()=>{foldStates.set(object.key,!collapsed);applyObjectStates();queueOverlays();};
    }
    for (const object of model.objects.filter(item=>item.kind==='spoiler')) {
      const box=lineBandGeometry(object);if(!box) continue;
      const revealed=revealedSpoilers.has(object.key);
      const control=addOverlayControl(ui,'folio-spoiler-control',revealed?'Conceal':'Reveal '+(object.label || 'code'),box.lineRight+12,box.anchorLineTop+Math.max(0,(box.anchorLineHeight-28)/2));
      control.setAttribute('aria-pressed',String(revealed));
      packOverlay(control,ui,uiViewportLeft,uiViewportRight);
      control.onclick=()=>{revealed?revealedSpoilers.delete(object.key):revealedSpoilers.add(object.key);applyObjectStates();queueOverlays();};
    }

    if (view.layers.illustrations) {
      for (const definition of model.definitions.filter(item=>item.type==='illustration' && !item.invalid)) {
        const target=anchors.get(definition.target), box=lineBandGeometry(target), src=safeAssetUrl(definition.src);
        if (!box || !src) continue;
        const figure=element('figure','folio-illustration'), image=element('img');
        image.src=src;image.alt=definition.alt || definition.caption || 'Code illustration';image.loading='lazy';
        figure.style.left=(box.lineRight+24)+'px';figure.style.top=box.top+'px';figure.append(image);
        if (definition.caption) figure.append(element('figcaption','',definition.caption));ui.append(figure);
      }
    }

    for (const definition of model.definitions.filter(item=>['portal','badge','callout'].includes(item.type) && !item.invalid)) {
      const target=anchors.get(definition.target), box=lineBandGeometry(target);if(!box) continue;
      const node=definition.type==='portal'?element('a','folio-attached folio-portal'):element('span','folio-attached folio-'+definition.type);
      node.dataset.overlayKey=target.key;
      node.textContent=definition.label || definition.title || definition.type;
      const inFlow=['badge','callout'].includes(definition.type) && (compactOverlay || box.lineRight+260>uiViewportRight);
      node.style.left=(inFlow?box.lineLeft:box.lineRight+12)+'px';
      node.style.top=(inFlow?box.anchorContentBottom+6:box.anchorLineTop+Math.max(0,(box.anchorLineHeight-28)/2))+'px';
      if (definition.type==='portal') {
        const href=safePortalHref(definition.href);
        if (href) {node.href=href;node.rel='noopener noreferrer';node.target='_blank';}
      }
      ui.append(node);packOverlay(node,ui,uiViewportLeft,uiViewportRight);
    }

    if (view.mode==='guided' && activeTour?.steps?.length) {
      folioOverlays.classList.add('folio-overlays-has-tour');
      const definition=activeTour;
      const step=definition.steps[tourIndex];
      const dock=element('nav','folio-tour');
      dock.setAttribute('aria-label',definition.title || 'Guided code tour');
      dock.append(element('strong','',definition.title || 'Guided tour'));
      dock.append(element('span','folio-tour-count',(tourIndex+1)+' of '+definition.steps.length));
      const copy=element('p','',step?.text || 'Follow the highlighted expression.');
      dock.append(copy);
      if (step?.note && definitions.has(step.note)) {
        const note=definitions.get(step.note), noteBox=element('section','folio-tour-note');
        noteBox.append(element('span','folio-note-kicker',note.tone || 'note'),element('h3','',note.title || step.note));
        if (note.body) noteBox.append(element('p','',note.body));
        dock.append(noteBox);
      }
      const previous=element('button','','Previous'), next=element('button','',tourIndex===definition.steps.length-1?'Restart':'Next');
      previous.disabled=tourIndex===0;
      previous.onclick=()=>activateTour(definition,tourIndex-1);
      next.onclick=()=>activateTour(definition,tourIndex===definition.steps.length-1?0:tourIndex+1);
      dock.append(previous,next);ui.append(dock);
      requestAnimationFrame(()=>editor.style.setProperty('--tour-dock-height',Math.ceil(dock.getBoundingClientRect().height)+'px'));
      editor.classList.add('tour-active');
      const focus=anchors.get(step?.focus), box=focus?rangeGeometry(focus.key):null;
      if (box) svg.append(svgNode('rect',{x:box.left-7,y:box.top-4,width:box.width+14,height:box.height+8,rx:'7',class:'folio-tour-focus-box'}));
    } else {
      editor.classList.remove('tour-active');
      editor.style.removeProperty('--tour-dock-height');
    }
    requestAnimationFrame(()=>relayoutCompactOverlays(ui));
  }
  function snapshot(s=selection()) { return {model,anchor:s?.anchor??0,focus:s?.focus??0}; }
  function replace(from,to,value,after,previous) {
    value=value.replace(/\r\n?/g,'\n');
    past.push(previous||snapshot()); if(past.length>200) past.shift(); future=[];
    const movedObjects=moveRanges(model.objects,from,to,value.length,true);
    model={...model,text:model.text.slice(0,from)+value+model.text.slice(to),ranges:moveRanges(model.ranges,from,to,value.length),objects:movedObjects};
    analyzeFolio(model);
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
      if (closeLastOpenNote()) {e.preventDefault();return;}
      $('open').focus();return;
    }
    if(e.key!=='Tab') return;
    e.preventDefault(); const s=selection(); if (!s) return;
    if(!e.shiftKey && s.from===s.to) {selectedReplace('\t');return;}
    const begin=starts[lineAt(s.from)], last=lineAt(Math.max(s.from,s.to-1));
    const end=starts[last+1]===undefined?model.text.length:starts[last+1]-1;
    let text=model.text, ranges=model.ranges, objects=model.objects;
    for (let line=last;line>=lineAt(begin);line--) {
      const pos=starts[line];
      const remove=e.shiftKey ? (/^(?:\t| {1,8})/.exec(text.slice(pos))?.[0].length||0) : 0;
      const insert=e.shiftKey?'':'\t';
      if (!remove && !insert) continue;
      ranges=moveRanges(ranges,pos,pos+remove,insert.length);
      objects=moveRanges(objects,pos,pos+remove,insert.length,true);
      text=text.slice(0,pos)+insert+text.slice(pos+remove);
    }
    if (text===model.text) return;
    past.push(snapshot(s)); if (past.length>200) past.shift(); future=[];
    const delta=text.length-model.text.length;
    model={...model,text,ranges,objects};analyzeFolio(model);paint();
    if(s.from===s.to) place(Math.max(begin,s.from+delta));
    else place(begin,end+delta);
    updateCaret(true);
  });
  document.addEventListener('selectionchange',queueCaret);
  for(const event of ['focus','blur']) editor.addEventListener(event,queueCaret);
  window.addEventListener('resize',()=>{queueCaret();queueOverlays();}); document.fonts.ready.then(()=>{queueCaret();queueOverlays();});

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
    if(e.key==='Escape' && openNotes.size) {e.preventDefault();closeLastOpenNote();return;}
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
      let companion=null, companionWarning='';
      try {
        const metadata=await fetch('./shared/'+path+'.folio.json');
        if (metadata.ok) {
          try { companion=JSON.parse(await metadata.text()); }
          catch { companionWarning='Companion folio metadata is not valid JSON.'; }
        }
      } catch (error) {
        if (!error.message?.includes('404')) companionWarning='Companion folio metadata could not be read: '+error.message;
      }
      if(serial!==request) return;
      const parsed=parseSource(source.replace(/\r\n?/g,'\n'),item.file,companion);
      if (companionWarning) {
        parsed.parseDiagnostics.push(companionWarning);
        analyzeFolio(parsed);
      }
      current=item;model=parsed;original=parsed.text;past=[];future=[];
      foldStates.clear();revealedSpoilers.clear();openNotes.clear();tourOpenNotes.clear();activeTour=null;tourIndex=0;
      paint();
      editor.contentEditable='true';$('filename').textContent=item.file;displayAddedDate($('selected-date'),item.added);$('status-file').textContent=item.file;
      $('raw-source').href='./shared/'+path;$('raw-source').hidden=false;
      const ext=item.file.split('.').pop().toLowerCase();
      $('language').textContent=({go:'Go',c:'C',js:'JavaScript',ts:'TypeScript',py:'Python',html:'HTML',css:'CSS',md:'Markdown',rs:'Rust',cpp:'C++'})[ext] || ext;
      document.title=item.file+' | Source Folio';
      const url=new URL(location.href), requested=initial?Number(url.searchParams.get('line')):0;
      const showcase=initial && !url.searchParams.has('line') && !url.searchParams.has('id') && !url.searchParams.has('file') && item.file==='flow-story.js';
      const line=Math.min(starts.length,Math.max(1,Math.trunc(requested)||1));
      const caret=showcase?Math.min(line+2,starts.length):line;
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
      const requestedMode=params.get('view'), requestedProfile=params.get('profile');
      if (requestedMode && viewPresets[requestedMode]) view.mode=requestedMode,view.layers={...view.layers,...viewPresets[requestedMode]};
      if (requestedProfile && ['minimal','original','monochrome','custom'].includes(requestedProfile)) view.profile=requestedProfile;
      syncViewControls();
      const id=params.get('id'), file=params.get('file');
      const entry=id!==null?files.find(x=>x.id===id):file!==null?files.find(x=>x.file===file):files[0];
      if(!entry) throw Error('File not found in manifest.txt. Choose a shared file above.');
      await load(entry,true);
    } catch(error) {announce(error.message,true);}
  }
  window.addEventListener('scroll',queueOverlays,true);
  viewport.addEventListener('scroll',queueOverlays,{passive:true});
  prefersReducedMotion.addEventListener?.('change',queueOverlays);
  init();
}
if (document.querySelector('#editor')) editorPage();
if (document.querySelector('#gallery')) guidePage();
