const paths={
 sound:'M11 4 5.5 9H2v6h3.5l5.5 5z M15 8q4 4 0 8 M18 5q7 7 0 14',
 muted:'M11 4 5.5 9H2v6h3.5l5.5 5z M16 9l6 6m-6 0 6-6',
 focus:'M10.5 3a7.5 7.5 0 1 0 0 15 7.5 7.5 0 1 0 0-15M16 16l5 5M7 10.5h7M10.5 7v7',
 unzoom:'M10.5 3a7.5 7.5 0 1 0 0 15 7.5 7.5 0 1 0 0-15M16 16l5 5M7 10.5h7',
 settings:'M10 2h4l.6 2.4 2 .9 2.2-1.2 2.8 3-1.4 2 .8 2 2 .6v3.5l-2.4.7-.9 1.7 1 2.1-2.8 2.4-2.1-1.1-1.8.7-.6 2.3h-3.6l-.7-2.3-2-.9-2 1.1-2.7-2.7 1.1-2.1-.8-1.9L.5 14v-3.5l2.3-.7.9-2-1-2.1L5.5 3l2.1 1.1 1.8-.7z M15.8 12.5a3.9 3.9 0 1 0-7.8 0 3.9 3.9 0 1 0 7.8 0',
 expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 restore:'M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6',
 pen:'M3 21l3-11 9-4 4 4-4 9-12 2z M13 7l3-4 5 5-4 3M3 21l7-7m3-1.7a1.7 1.7 0 1 1-3.4 0 1.7 1.7 0 1 1 3.4 0',
 book:'M12 6C9 4 5 4 2 4.5V19c4-1 7-.5 10 1.3 3-1.8 6-2.3 10-1.3V4.5C19 4 15 4 12 6v14',
 journal:'M19 21H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h13v14H6a2 2 0 0 0 0 4M17 17v4M8 3v14M11 7h5',
 tray:'M2 13h6l2 3h4l2-3h6v7H2zM2 13l3-8h14l3 8M8 9h8',
 more:'M5 12h.01M12 12h.01M19 12h.01',
 close:'M5 5l14 14M19 5 5 19',
 plus:'M12 4v16M4 12h16',
 check:'m4 12 5 5L20 6',
 copy:'M9 8h11v13H9zM15 5V3H4v13h2',
 save:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
 upload:'M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5',
 folder:'M3 7h18v13H3zM3 7V4h6l3 3M9 11h6',
 sun:'M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
 help:'M9 9c0-5 7-4 6 .1-.3 1.6-3 1.9-3 4.1M12 17h.01 M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0',
 pages:'M6 3h12v18H6z M9 8h6m-6 4h6m-6 4h4',
 eject:'M3 15h18L12 4zM3 20h18'
}
export function icon(name){return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="'+(name==='more'?3.7:1.65)+'"><path d="'+paths[name]+'"/></svg>'}
export function addIcons(){document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)))}

