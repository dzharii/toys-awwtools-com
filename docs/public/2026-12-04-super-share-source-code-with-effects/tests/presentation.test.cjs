const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { test } = require('node:test');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');

const project = path.resolve(__dirname, '..');
const base = 'http://source-folio.test/project/';
const types = {
  '.html': 'text/html', '.js': 'text/javascript', '.ts': 'text/plain',
  '.css': 'text/css', '.c': 'text/plain', '.txt': 'text/plain',
  '.json': 'application/json', '.woff': 'font/woff'
};

async function installProjectRoutes(context) {
  await context.route(base + '**', async route => {
    const url = new URL(route.request().url());
    const file = decodeURIComponent(url.pathname.slice('/project/'.length)) || 'index.html';
    try {
      const body = await fs.readFile(path.join(project, file));
      await route.fulfill({ contentType: types[path.extname(file)] || 'application/octet-stream', body });
    } catch (error) {
      await route.fulfill({ status: 404, body: error.code === 'ENOENT' ? 'Not found' : String(error) });
    }
  });
}

test('stories compose overlays without contaminating clean source', async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'] });
    await installProjectRoutes(context);
    const page = await context.newPage();
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));

    await page.goto(base + '?id=flow-story&view=showcase');
    await page.waitForFunction(() => document.querySelector('#status-file')?.textContent === 'flow-story.js');
    assert.equal(await page.locator('#view-mode').inputValue(), 'showcase');
    assert.equal(await page.locator('.folio-connection').count(), 2);
    assert.ok(await page.locator('.folio-connection-halo').count() >= 2);
    assert.ok(await page.locator('.folio-note-pin').count() >= 1);
    assert.ok(await page.locator('.folio-value-badge').count() >= 1);
    assert.equal(await page.locator('#diagnostics').isVisible(), false);

    const text = await page.locator('#editor').textContent();
    assert.match(text, /export function summarize/);
    assert.doesNotMatch(text, /@folio|<anchor|<note/);
    await page.getByRole('button', { name: 'Copy code' }).click();
    const copyResult = await page.evaluate(async () => ({
      notice: document.querySelector('#notice').textContent,
      text: navigator.clipboard?.readText ? await navigator.clipboard.readText() : document.querySelector('#editor').textContent
    }));
    assert.match(copyResult.notice, /Code copied|Code selected/);
    assert.match(copyResult.text, /const input = readFile/);
    assert.doesNotMatch(copyResult.text, /@folio|<anchor|<span/);

    await page.locator('#view-toggle').click();
    await page.locator('#view-mode').selectOption('guided');
    await page.waitForFunction(() => document.querySelector('.folio-tour'));
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('.folio-tour-note'));
    assert.equal(await page.locator('.folio-note-card.is-open').count(), 0, 'guided notes render inside the tour dock');
    await page.setViewportSize({ width: 375, height: 812 });
    await page.waitForFunction(() => {
      const note=document.querySelector('.folio-tour-note'), tour=document.querySelector('.folio-tour');
      return note && tour && getComputedStyle(note).display!=='none';
    });
    const bounds = await page.evaluate(() => {
      const note=document.querySelector('.folio-tour-note').getBoundingClientRect();
      const tour=document.querySelector('.folio-tour').getBoundingClientRect();
      return {noteBottom:note.bottom,tourBottom:tour.bottom};
    });
    assert.ok(bounds.noteBottom <= bounds.tourBottom, 'the tour keeps its note inside the mobile dock');
    await page.setViewportSize({ width: 1280, height: 858 });
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await page.waitForFunction(() => document.querySelectorAll('.folio-connection').length === 1);
    assert.equal(await page.locator('.folio-tour-note').count(), 0, 'tour notes change with their step');
    assert.equal(await page.locator('.folio-tour-focus-box').count(), 1, 'guided mode has one focus region');
    await page.locator('#view-toggle').click();
    await page.locator('#syntax-profile').selectOption('monochrome');
    const monochrome = await page.locator('.keyword').first().evaluate(node => getComputedStyle(node).color);
    const editorInk = await page.locator('#editor').evaluate(node => getComputedStyle(node).color);
    assert.equal(monochrome, editorInk);
    await page.locator('#customize-profile').click();
    await page.locator('#profile-json').fill(JSON.stringify({comment: {color: '#ff7f50', fontStyle: 'italic'}}));
    await page.locator('#apply-profile').click();
    assert.match(await page.locator('#profile-error').textContent(), /applied/);
    assert.equal(await page.locator('#syntax-profile').inputValue(), 'custom');
    assert.equal(await page.locator('.comment').first().evaluate(node => getComputedStyle(node).color), 'rgb(255, 127, 80)');
    await page.locator('#view-mode').selectOption('clean');
    await page.waitForFunction(() => !document.querySelector('.folio-connection'));
    assert.equal(await page.locator('.folio-connection').count(), 0);

    await page.goto(base + '?id=signals&view=reading');
    await page.waitForFunction(() => document.querySelector('#status-file')?.textContent === 'signals.js');
    assert.equal(await page.locator('.fx-aurora').evaluate(node => getComputedStyle(node).animationName), 'none');

    await page.goto(base + '?id=flow-story&view=review');
    await page.waitForFunction(() => document.querySelector('.folio-review-panel'));
    assert.equal(await page.locator('.folio-review-panel h3').textContent(), '1 review note');
    await page.locator('.folio-review-item').click();
    await page.waitForFunction(() => document.querySelector('.folio-note-card.is-open'));
    assert.ok(await page.locator('.folio-note-card h3').evaluate(node => parseFloat(getComputedStyle(node).fontSize) >= 16));
    assert.ok(await page.locator('.folio-note-card p').evaluate(node => parseFloat(getComputedStyle(node).fontSize) >= 15));
    await page.locator('.folio-note-close').click();
    await page.waitForFunction(() => !document.querySelector('.folio-note-card.is-open'));
    assert.match(await page.evaluate(() => document.activeElement?.className || ''), /folio-note-pin/);

    await page.goto(base + '?id=trick&view=showcase');
    await page.waitForFunction(() => document.querySelector('#status-file')?.textContent === 'trick.c');
    assert.ok(await page.locator('.folio-folded-line').count() > 0);
    assert.equal(await page.locator('.folio-folded-line').first().getAttribute('aria-hidden'), 'true');
    assert.equal(await page.locator('.folio-folded-line').first().evaluate(node => node.inert), true);
    await page.locator('.folio-fold-control').click();
    await page.waitForFunction(() => !document.querySelector('.folio-folded-line'));
    const spoiler = page.locator('.folio-spoiler-control');
    assert.equal(await spoiler.getAttribute('aria-pressed'), 'false');
    await spoiler.click();
    await page.waitForFunction(() => document.querySelector('.folio-spoiler.is-revealed'));
    assert.equal(await page.locator('#diagnostics').isVisible(), false);

    await page.goto(base + '?id=events&view=showcase');
    await page.waitForFunction(() => document.querySelector('#status-file')?.textContent === 'async-events.ts');
    assert.equal(await page.locator('.folio-connection').count(), 1);
    assert.equal(await page.locator('.folio-badge').textContent(), '1 event -> N listeners');
    assert.equal(await page.locator('#diagnostics').isVisible(), false);

    await page.setViewportSize({ width: 375, height: 812 });
    const pin = page.locator('.folio-note-pin').first();
    await pin.click();
    await page.waitForFunction(() => document.querySelector('.folio-note-card.is-open'));
    assert.equal(await page.locator('.folio-note-card.is-open').isVisible(), true);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('.folio-note-card.is-open'));
    assert.deepEqual(pageErrors, []);
  } finally {
    await browser.close();
  }
});

test('guide catalogs the complete effect vocabulary and examples', async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext();
    await installProjectRoutes(context);
    const page = await context.newPage();
    await page.goto(base + 'guide.html');
    await page.waitForFunction(() => document.querySelectorAll('#gallery article').length > 40);
    assert.ok(await page.getByRole('heading', { name: 'Materials and light' }).isVisible());
    assert.ok(await page.locator('.sample').count() >= 50);
    assert.equal(await page.locator('#matches').textContent(), await page.locator('.sample').count().then(count => count + ' effects'));
    assert.match(await page.locator('#objects').textContent(), /connection/);
    assert.match(await page.locator('#profiles').textContent(), /Monochrome/);
    assert.equal(await page.getByRole('link', { name: 'Open the event example' }).count(), 1);
    assert.match(await page.locator('#reference').textContent(), /Viewing modes and layers/);
  } finally {
    await browser.close();
  }
});

test('invalid companion metadata becomes a diagnostic without hiding code', async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext();
    await installProjectRoutes(context);
    await context.route(base + 'manifest.txt', route => route.fulfill({
      contentType: 'text/plain', body: 'broken broken.js\t2026-12-04'
    }));
    await context.route(base + 'shared/broken.js', route => route.fulfill({
      contentType: 'text/javascript',
      body: 'const value = /*<note ref="bad-note">*/answer()/*</note>*/;\\n'
    }));
    await context.route(base + 'shared/broken.js.folio.json', route => route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({notes: {'bad-note': {tone: 'not a css class', title: 'Unsafe tone'}}})
    }));
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base + '?id=broken&view=showcase');
    await page.waitForFunction(() => document.querySelector('#status-file')?.textContent === 'broken.js');
    assert.match(await page.locator('#editor').textContent(), /const value = answer/);
    assert.equal(await page.locator('.folio-note-pin').count(), 0);
    assert.equal(await page.locator('#diagnostics').isVisible(), true);
    await page.locator('#diagnostics').click();
    assert.match(await page.locator('#notice').textContent(), /unsupported tone/);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});

test('Advent of Code comparison preserves both chapters and explains the delta', async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext();
    await installProjectRoutes(context);
    const page = await context.newPage();
    const pageErrors=[];
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.goto(base + '?id=aoc-day04&view=showcase');
    await page.waitForFunction(() => document.querySelector('#status-file')?.textContent === 'advent-of-code-2026-day04.c');
    const text = await page.locator('#editor').textContent();
    assert.equal((text.match(/int main\(void\)/g) || []).length, 2);
    assert.match(text, /https:\/\/adventofcode\.com\/2026\/day\/4/);
    assert.match(text, /PART 1/);
    assert.match(text, /PART 2/);
    assert.doesNotMatch(text, /<anchor|<note|<scope/);
    assert.equal(await page.locator('#diagnostics').isVisible(), false);
    assert.deepEqual(pageErrors, []);
    assert.equal(await page.locator('.folio-connection').count(), 5);
    assert.equal(await page.locator('.folio-badge').count(), 1);
    assert.equal(await page.locator('.folio-value-badge').count(), 1);
    assert.ok(await page.locator('.folio-folded-line').count() > 0);
    const undersized = await page.locator('.folio-note-pin,.folio-connection-label,.folio-attached,.folio-value-badge,.folio-control,.folio-scope-label').evaluateAll(nodes =>
      nodes.filter(node => node.textContent.trim() && parseFloat(getComputedStyle(node).fontSize) < 12).map(node => node.className));
    assert.deepEqual(undersized, [], 'overlay text never drops below 12px');
    const labelOverflow = await page.locator('.folio-connection-label,.folio-badge').evaluateAll(nodes =>
      nodes.some(node => { const box=node.getBoundingClientRect(); return box.left < 0 || box.right > innerWidth; }));
    assert.equal(labelOverflow, false, 'floating labels stay inside the visible viewport');
    const sourceOverlap = await page.locator('.folio-note-pin,.folio-connection-label,.folio-attached,.folio-value-badge,.folio-control').evaluateAll(nodes => {
      const code=[...document.querySelectorAll('.line-content')]
        .filter(node => node.textContent.trim() && !node.parentElement.classList.contains('folio-folded-line'))
        .flatMap(node => [...node.getClientRects()].map(rect => ({line:node.parentElement.dataset.line,text:node.textContent,rect})))
        .filter(item => item.rect.width && item.rect.height);
      return nodes.flatMap(node => {
        const overlay=node.getBoundingClientRect();
        return code.filter(({rect:source}) => overlay.left < source.right && overlay.right > source.left && overlay.top < source.bottom && overlay.bottom > source.top)
          .map(({line,text,rect}) => ({node:node.textContent?.trim(),className:node.className,line,source:text,overlay:{left:overlay.left,top:overlay.top,right:overlay.right,bottom:overlay.bottom},code:{left:rect.left,top:rect.top,right:rect.right,bottom:rect.bottom}}));
      });
    });
    assert.equal(sourceOverlap.length, 0, 'source glyphs do not sit under opaque annotations: '+JSON.stringify(sourceOverlap));
    const overlayOverlap = await page.locator('.folio-note-pin,.folio-connection-label,.folio-attached,.folio-value-badge,.folio-control').evaluateAll(nodes => {
      return nodes.flatMap((node,index) => nodes.slice(index+1).filter(other => {
        const a=node.getBoundingClientRect(), b=other.getBoundingClientRect();
        return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
      }).map(other => [node.className,other.className]));
    });
    assert.deepEqual(overlayOverlap, [], 'annotations do not cover each other');
    for (const width of [1024, 390]) {
      await page.setViewportSize({ width, height: 812 });
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve))))));
      const collisions = await page.locator('.folio-note-pin,.folio-connection-label,.folio-attached,.folio-value-badge,.folio-control').evaluateAll(nodes => {
        const code=[...document.querySelectorAll('.line-content')]
          .filter(node => node.textContent.trim() && !node.parentElement.classList.contains('folio-folded-line'))
          .flatMap(node => [...node.getClientRects()].map(rect=>({rect,line:node.parentElement.dataset.line,text:node.textContent})));
        const glyphCollision=nodes.flatMap(node => {
          const overlay=node.getBoundingClientRect();
          return code.filter(({rect:source}) => overlay.left < source.right && overlay.right > source.left && overlay.top < source.bottom && overlay.bottom > source.top)
            .map(({line,text,rect})=>({kind:'glyph',node:node.textContent,className:node.className,sourceLine:line,source:text,rect:node.getBoundingClientRect()}));
        });
        const annotationCollision=nodes.flatMap((node,index) => nodes.slice(index+1).filter(other => {
          const a=node.getBoundingClientRect(), b=other.getBoundingClientRect();
          return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
        }).map(other=>({kind:'annotation',node:node.textContent,other:other.textContent})));
        return [...glyphCollision,...annotationCollision];
      });
      assert.deepEqual(collisions, [], 'no source or annotation collision at '+width+'px: '+JSON.stringify(collisions));
    }
    await page.setViewportSize({ width: 1280, height: 858 });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));

    await page.locator('#view-toggle').click();
    await page.locator('#view-mode').selectOption('guided');
    await page.waitForFunction(() => document.querySelector('.folio-tour'));
    assert.equal(await page.locator('.folio-connection').count(), 1);
    assert.equal(await page.locator('.folio-tour-focus-box').count(), 1);
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('.folio-tour-note'));
    assert.match(await page.locator('.folio-tour-note').textContent(), /teach the prefix/i);
    assert.equal(await page.locator('.folio-connection').count(), 0);
    assert.equal(await page.locator('.folio-tour-focus-box').count(), 1);

    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('.folio-tour-note')?.textContent.includes('brute force'));
    assert.equal(await page.locator('.folio-connection').count(), 1);
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await page.waitForFunction(() => !document.querySelector('.folio-tour-note') && document.querySelector('.folio-connection-label'));
    assert.match(await page.locator('.folio-connection-label').textContent(), /Keep bytes/);
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('.folio-tour-note')?.textContent.includes('Flatten lines'));
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('.folio-tour-note')?.textContent.includes('much larger N'));
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('.folio-tour-note')?.textContent.includes('stack'));
    assert.equal(await page.locator('.folio-connection').count(), 0);
  } finally {
    await browser.close();
  }
});
