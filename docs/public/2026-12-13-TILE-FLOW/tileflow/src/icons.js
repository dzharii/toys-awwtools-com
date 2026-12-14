/**
 * The validator, gallery, authoring guide and schema use the same icon names. A
 * diagram selects a name. Only this file supplies the SVG.
 *
 * Keep old names so existing diagrams still open. Choose an image that readers can
 * recognize at a small size. Run node reference.mjs after adding a name.
 */
(() => {
  const basePaths = {
    talk: 'M6 12Q6 5 15 5H46Q54 5 54 13V35Q54 42 45 42H26L13 54V42Q6 42 6 35ZM17 18H43M17 29H33',
    bulb: 'M23 44C23 35 10 34 10 21A19 19 0 0 1 48 21C48 34 35 35 35 44ZM23 50H35M26 55H32M29 43V28L22 21M29 28L36 21',
    lens: 'M41 23A18 18 0 1 1 5 23 18 18 0 1 1 41 23M36 36L53 53 48 57 31 40M14 22Q14 15 23 13',
    stair: 'M4 53V41H16V29H29V17H42V5H54V53ZM6 27L26 7M15 7H26V18',
    wall: 'M3 11H55V49H3ZM3 24H55M3 37H55M20 11V24M40 11V24M11 24V37M30 24V37M48 24V37M20 37V49M40 37V49',
    star: 'M29 3L37 20 56 23 42 36 46 55 29 46 12 55 16 36 2 23 21 20Z',
    case: 'M4 16H54V50H4ZM19 16V8H39V16M4 26L29 33 54 26M26 28H32V37H26Z',
    turn: 'M8 22A22 22 0 0 1 49 19L51 7M49 19L37 17M50 37A22 22 0 0 1 9 40L7 52M9 40L21 42',
    scale:
      'M29 4V53M16 53H42M5 13H53M13 14L3 36Q13 50 23 36ZM36 36L45 14 55 36Q45 50 36 36ZM3 36H23M36 36H55',
    grid: 'M5 5H25V25H5ZM33 5H53V25H33ZM5 33H25V53H5ZM33 33H53V53H33Z',
    pen: 'M5 53L9 37 41 5Q44 2 51 9Q57 15 53 18L21 50ZM9 37L21 50M34 12L46 25M14 42L39 18',
    hat: 'M3 21L29 6 56 21 29 35ZM13 28V43Q29 55 45 43V28M54 22V42',
    target:
      'M54 29A25 25 0 1 1 29 4A25 25 0 0 1 54 29ZM44 29A15 15 0 1 1 29 14A15 15 0 0 1 44 29ZM29 29L54 4',
    tree: 'M22 4H36V16H22ZM29 16V27M11 41V27H47V41M29 27V41M4 41H18V54H4ZM22 41H36V54H22ZM40 41H54V54H40Z',
    shoe: 'M8 6H27L30 28 51 36Q56 39 54 51H5L8 29ZM6 44H53M20 17H28M20 25H29M26 34L32 29',
    book: 'M29 12Q16 4 4 8V47Q16 43 29 52Q42 43 54 47V8Q42 4 29 12V52M11 18L22 21M11 26L22 29',
    check: 'M6 8H41V53H6ZM15 28L24 37 54 7M14 17H25',
    page: 'M9 4H36L49 17V54H9ZM36 4V17H49M17 24H39M17 33H39M17 42H29',
    scroll:
      'M12 11Q12 4 19 4H51Q57 4 54 17H45M45 11V47Q45 54 38 54H10Q2 54 4 42H35V47Q35 54 38 54M12 11V42M20 17H36M20 26H32',
    box: 'M4 16L29 3 54 16V43L29 56 4 43ZM4 16L29 29 54 16M29 29V56M16 10L41 23V32',
    shield: 'M29 3Q39 10 52 10Q54 44 29 55Q4 44 6 10Q19 10 29 3ZM29 12V45',
    cloud: 'M15 47C0 47 -2 27 13 24C15 3 44 3 45 24C60 24 59 47 44 47Z',
    door: 'M6 54V5H46V53M6 5L34 11V56L6 50M25 31H26',
    graph: 'M5 5V53H55M12 43L24 27 34 35 53 11M40 11H53V24',
    clock: 'M54 29A25 25 0 1 1 4 29A25 25 0 1 1 54 29M29 12V29L41 36',
    pipe: 'M4 7H54L35 31V47L23 54V31ZM12 17H46',
    map: 'M4 12L21 4 37 12 54 4V46L37 54 21 46 4 54ZM21 4V46M37 12V54',
    bone: 'M19 8Q3 0 8 17Q-2 27 13 30L30 47Q33 60 43 51Q59 55 51 40Q59 26 42 30L27 15Q31 1 19 8Z',
    flask: 'M18 5H40M21 5V23L5 48Q2 54 12 54H46Q56 54 53 48L37 23V5M15 33H43M24 42H26',
    bird: 'M3 31Q15 36 26 28C15 5 48 -3 47 20L56 24 46 28Q45 55 17 52ZM15 38Q25 50 32 36M37 16H38',
    frame: 'M4 7H54V51H4ZM4 42L20 22 34 37 42 28 54 42M42 17A4 4 0 1 1 34 17 4 4 0 1 1 42 17',
    leaf: 'M10 47Q-2 9 53 5Q53 56 10 47ZM4 54L39 20M20 38V25M30 28H41',
    bolt: 'M32 3L7 34H25L21 56 52 22H33Z',
    plug: 'M11 19H47V27Q47 43 29 43Q11 43 11 27ZM19 19V4M39 19V4M29 43V55',
    edge: 'M5 6V52M52 6V52M5 29H52M16 19L5 29 16 39M41 19L52 29 41 39',
    dice: 'M6 6H52V52H6ZM17 17H19M28 29H30M40 41H42M17 41H19M40 17H42',
    bug: 'M14 22H44V37A15 15 0 0 1 14 37ZM19 22Q20 4 39 14L40 22M29 23V52M14 31H3M44 31H55M14 40L4 50M44 40L54 50M14 22L4 12M44 22L54 12',
    dial: 'M6 46A25 25 0 1 1 52 46ZM29 36L44 18M12 27L16 29M29 14V19',
    horn: 'M5 21H18L50 6V49L18 35H5ZM18 21V35L26 53H15L9 35',
    eye: 'M2 29Q29 -11 56 29Q29 69 2 29ZM40 29A11 11 0 1 1 18 29 11 11 0 1 1 40 29',
    key: 'M31 25A14 14 0 1 0 24 32L46 54 55 45 48 38 42 43 36 37 41 32ZM15 16H17',
    ear: 'M10 24C8 -3 51 -3 48 23Q47 31 36 40C31 59 14 58 12 43M20 23C20 9 42 13 36 24L27 32V38',
    mail: 'M4 10H54V48H4ZM4 10L29 33 54 10M4 48L22 27M54 48L36 27',
    flag: 'M8 55V5Q19 0 30 8T53 8V36Q40 42 30 35T8 33',
    heart: 'M29 53C-24 20 17 -11 29 16C41 -11 82 20 29 53Z',
  };

  // Store drawn paths and local images as SVG strings. Registering a name twice
  // replaces the first image.
  const icons = (globalThis.artwork = {});
  const palette = ['#FFD366', '#93C9FF', '#BCA6FA', '#80DBB0', '#FFAB8D'];
  function registerIcon(iconName, content) {
    icons[iconName] =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 82" fill="none" stroke="#222628" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><ellipse cx="48" cy="74" rx="31" ry="3.8" fill="#ebedea" stroke="none"/>' +
      content +
      '</svg>';
  }
  Object.entries(basePaths).forEach(([iconName, pathData], index) =>
    registerIcon(
      iconName,
      '<g transform="translate(18 10) rotate(-6 29 29)"><path d="' +
        pathData +
        '" fill="' +
        palette[index % 5] +
        '"/></g>',
    ),
  );
  registerIcon(
    'cookie',
    '<path fill="#E49347" d="M56 12Q59 26 73 33Q70 43 82 46C82 66 61 79 40 74C15 69 6 46 19 26Q31 7 56 12Z"/><path fill="#FFD590" d="M55 8Q52 19 65 22Q60 32 74 34Q73 42 81 42C75 69 42 81 23 59C3 36 24 4 55 8Z"/><path fill="#825035" d="M31 24l6-4 6 5-4 6-7-1ZM49 42l7-5 6 5-4 6-7-1ZM28 48l5-4 5 6-6 4ZM47 60l3-4 5 3-3 4ZM71 8l6 3-2 5-6-2Z"/><path d="M45 34h1m-21 4h1m39 13h1M82 24h2M46 16h1"/>',
  );
  registerIcon(
    'folder',
    '<path fill="#f4ac33" d="M12 61V16Q12 11 18 11H38L46 20H78Q83 20 83 25V63Z"/><path fill="#fff" d="M26 47V24L62 8 75 39Z"/><path fill="#ffd765" d="M10 29H36L44 35H85L80 67H15Z"/><path d="M23 40h12" stroke="#fff"/><g transform="rotate(-11 64 53)"><rect x="44" y="43" width="43" height="24" rx="4" fill="white"/><text x="65" y="60" fill="#222" stroke="none" font-family="monospace" font-size="15" font-weight="bold" text-anchor="middle">none</text></g>',
  );
  registerIcon(
    'scissors',
    '<g transform="rotate(12 47 42)"><path fill="#d9e1eb" d="M41 52L27 9Q37 9 49 31L61 53 56 59ZM40 60L71 10Q74 21 51 55Z"/><circle cx="49" cy="42" r="3" fill="#ffd656"/><g fill="#7cdaa5"><circle cx="32" cy="61" r="13"/><circle cx="65" cy="59" r="13"/></g><circle cx="32" cy="61" r="6" fill="white"/><circle cx="65" cy="59" r="6" fill="white"/></g><path d="M12 34h5m-2-12 6 4m60 12 6-2"/>',
  );
  registerIcon(
    'shield',
    '<path fill="#86bcff" d="M46 6Q56 14 77 17Q79 58 46 73Q12 59 15 17Q34 14 46 6Z"/><path fill="#bcdeff" d="M46 15Q34 22 23 23Q22 49 46 64Z"/><rect x="34" y="32" width="26" height="21" rx="4" fill="#ffda66"/><path d="M39 32v-5a8 8 0 1 1 16 0v5M47 40v5"/><circle cx="72" cy="57" r="14" fill="#ff8276"/><path d="M72 49v9m0 6h.1" stroke-width="3.6"/>',
  );
  registerIcon(
    'cache',
    '<path fill="#9d9af1" d="M17 17V57a29 11 0 0 0 58 0V17Z"/><ellipse cx="46" cy="17" rx="29" ry="11" fill="#d3c8ff"/><path d="M17 31a29 11 0 0 0 58 0M17 45a29 11 0 0 0 58 0M25 32l4 1m-4 13 4 1m-4 13 4 1"/><circle cx="70" cy="54" r="18" fill="#fff6d4"/><path d="M70 43v12l8 4M56 54h1m26 0h1M70 68v-1"/>',
  );
  registerIcon(
    'eraser',
    '<path fill="#ff9eaf" d="M16 48L52 10Q56 6 62 10L84 29 46 70H33Z"/><path fill="#f9778f" d="M39 70L78 24 85 30Q89 35 84 41L57 70Z"/><path fill="#9adda9" d="M15 47L33 27 59 49 40 70H32L15 56Z"/><path fill="#58b78f" d="M40 70L59 49 66 60 57 70Z"/><path d="M32 70H11m63-3 6-2m-60-5-8 2M29 41l7-7" />',
  );
  registerIcon(
    'barrier',
    '<path d="M24 17v53m48-53v53M14 71h20m28 0h20" stroke-width="5"/><rect x="8" y="27" width="80" height="25" rx="4" fill="white"/><path fill="#ff8972" d="M9 47L24 27H37L19 52H9ZM34 52L52 27H65L47 52ZM62 52L80 27H87V35L75 52Z"/><circle cx="24" cy="17" r="7" fill="#ffcb45"/><circle cx="72" cy="17" r="7" fill="#ffcb45"/><path d="M9 10l3 2m23-3 2-3m48 6 3-2"/>',
  );
  registerIcon(
    'list',
    '<g transform="rotate(-9 48 40)"><rect x="22" y="10" width="52" height="61" rx="5" fill="#8bc3ff"/><rect x="28" y="17" width="40" height="47" rx="2" fill="white"/><rect x="36" y="6" width="24" height="13" rx="4" fill="#ffd269"/><path d="M35 27h6v6h-6ZM35 39h6v6h-6ZM35 51h6v6h-6ZM48 30h13M48 42h13M48 54h9"/></g><circle cx="71" cy="57" r="14" fill="#fff"/><path d="M64 57h14" stroke-width="4"/>',
  );
  registerIcon(
    'sliders',
    '<rect x="13" y="12" width="70" height="57" rx="8" fill="#8edcbd"/><path d="M24 26H72M24 41H72M24 56H72"/><circle cx="37" cy="26" r="7" fill="#fff"/><circle cx="62" cy="41" r="7" fill="#ffdc61"/><circle cx="46" cy="56" r="7" fill="#fff"/>',
  );
  registerIcon(
    'banana',
    '<path fill="#ffda48" d="M10 55Q62 61 65 11L62 6 72 5 74 14Q89 56 48 68Q28 74 10 61Z"/><path d="M15 58Q65 72 73 19M64 13l9-1M10 55l5 5-3 3"/>',
  );
  registerIcon(
    'strawberry',
    '<path fill="#ff7970" d="M20 26C1 47 45 74 48 74S93 46 76 26Q64 15 20 26Z"/><path fill="#83dc8e" d="M48 21Q39 5 24 10L36 22 17 25Q26 35 41 29L49 40 55 29 78 28 62 20 72 9Q56 9 48 21Z"/><path d="M31 40v3m15 5v3m13-13v3m6 7v3M49 60v2m-11-9v1" stroke="#ffe995" stroke-width="4"/>',
  );
  registerIcon(
    'apple',
    '<path fill="#ff8577" d="M49 25C13 5 10 44 26 64Q34 76 48 69Q71 80 78 45Q83 14 49 25Z"/><path d="M48 28Q48 18 40 9"/><path fill="#94dc86" d="M49 22Q73 24 70 6Q48 6 49 22Z"/><path stroke="white" d="M29 31l-3 7"/>',
  );
  registerIcon(
    'basket',
    '<path fill="#89d0fa" d="M13 34H83L75 68H21Z"/><path d="M24 34L40 12M72 34L56 12M32 45l2 12m14-12v12m16-12-2 12" stroke-width="4"/><rect x="8" y="29" width="80" height="9" rx="4" fill="#ffe088"/>',
  );
  registerIcon(
    'database',
    '<path fill="#9adeba" d="M18 18V59a30 12 0 0 0 60 0V18Z"/><ellipse cx="48" cy="18" rx="30" ry="12" fill="#c3f6d4"/><path d="M18 32a30 12 0 0 0 60 0M18 46a30 12 0 0 0 60 0"/>',
  );
  registerIcon(
    'server',
    [10, 31, 52]
      .map(
        (y) =>
          '<g transform="translate(14 ' +
          y +
          ')"><rect width="68" height="19" rx="4" fill="#c2b2fc"/><circle cx="11" cy="9" r="3" fill="#ffe392"/><path d="M40 9h17"/></g>',
      )
      .join(''),
  );
  registerIcon(
    'card',
    '<g transform="rotate(-12 48 40)"><rect x="10" y="15" width="76" height="50" rx="8" fill="#ffd96b"/><path d="M10 25H86V34H10Z" fill="#363f41"/><path d="M20 53h12m8 0h12m8 0h10"/></g>',
  );
  registerIcon(
    'rocket',
    '<path fill="#fb915e" d="M32 46L11 70 40 60M39 29L18 28 9 43 32 44M52 49L51 69 66 60 65 39"/><path fill="#a3dafa" d="M24 44Q48 5 84 7Q84 40 43 60Z"/><circle cx="59" cy="28" r="9" fill="#fff"/><path d="M65 10L81 25"/>',
  );
})();
(() => {
  // Read objects.webp across each row of five images, starting at the top left. Index 5
  // starts the second row. Sorting these names would attach them to the wrong images.
  let spriteNames =
    'socrates idea calculator duck pyramid scene magnifier brain launch sapling manual goal microscope cone compass megaphone pencil balance puzzle telescope records beetle checklist hourglass crane'.split(
      ' ',
    );
  spriteNames.forEach(
    (iconName, index) =>
      (artwork[iconName] =
        '<svg viewBox="0 0 100 100" aria-hidden="true"><image href="art/objects.webp" width="500" height="500" x="' +
        -100 * (index % 5) +
        '" y="' +
        -100 * Math.floor(index / 5) +
        '"/></svg>'),
  );
  let imageNames =
    'notebook toolkit warehouse pie dates hierarchy tasks bin suitcase photos loading sketches landscape robot trend colleagues recorder vault signals messenger photo-map schedule receipt microphone portrait headphones editing parcel ticket trail data-center builder calendars difference printer sketchpad roadmap catalog translate vinyl seat kiosk books cables film badge board delivery keyboard postcard typewriter index adapter weight cursor reader newspaper cinema survey notes desk binders broadcast labels folders departure tablet museum camera voucher identity stamp video restaurant backpack projector letters bars railway terminal history journal mobile payment studio laptop traveller packages form swatches review archive dialogue operator cart alerts interview dashboard class report'.split(
      ' ',
    );

  // The array index is the filename. The first name loads art/0.webp. Append new names
  // and update the count. This check cannot detect a missing file or a name in the
  // wrong position.
  if (imageNames.length !== 100) {
    throw Error(imageNames.length);
  }
  imageNames.forEach(
    (iconName, index) =>
      (artwork[iconName] =
        '<svg viewBox="0 0 100 100" aria-hidden="true"><image href="art/' +
        index +
        '.webp" width="100" height="100"/></svg>'),
  );
})();
