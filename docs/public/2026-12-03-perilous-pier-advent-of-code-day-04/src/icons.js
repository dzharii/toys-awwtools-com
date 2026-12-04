const glyphs = {
  sound:'<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  voice:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 18v3m-3 0h6"/>',
  book:'<path d="M3 5q4.5-1.5 9 1 4.5-2.5 9-1v14q-4.5-1.5-9 1-4.5-2.5-9-1zm9 1v14"/>',
  cube:'<path d="m12 2 9 5v10l-9 5-9-5V7zm0 10 9-5m-9 5L3 7m9 5v10"/>',
  sliders:'<path d="M3 6h8m4 0h6M3 12h2m4 0h12M3 18h11m4 0h3"/><circle cx="13" cy="6" r="2"/><circle cx="7" cy="12" r="2"/><circle cx="16" cy="18" r="2"/>',
  terminal:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m6 9 3 3-3 3m6 0h5"/>',
  upload:'<path d="M12 15V3m-5 5 5-5 5 5M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/>',
  plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',
  orbit:'<ellipse cx="12" cy="12" rx="10" ry="5" transform="rotate(-27 12 12)"/><circle cx="12" cy="12" r="2"/>',
  layers:'<path d="m12 3 9 5-9 5-9-5zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
  reset:'<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',
  play:'<path d="m6 4 13 8-13 8z"/>',close:'<path d="m5 5 14 14M19 5 5 19"/>',
  file:'<path d="M5 3h10l4 4v14H5zm9 0v5h5M8 12h8m-8 4h6"/>',
  copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V3H3v13h5"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>'
};
document.querySelectorAll('[data-icon]').forEach(el => {
  el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + glyphs[el.dataset.icon] + '</svg>';
});
