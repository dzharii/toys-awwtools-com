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
    assert.ok(await page.locator('.folio-note-card').count() >= 1);
    assert.ok(await page.locator('.folio-value').count() >= 1);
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
    await page.waitForFunction(() => document.querySelector('.folio-note-card.is-open'));
    await page.setViewportSize({ width: 375, height: 812 });
    await page.waitForFunction(() => {
      const note=document.querySelector('.folio-note-card.is-open'), tour=document.querySelector('.folio-tour');
      return note && tour && getComputedStyle(note).display!=='none';
    });
    const bounds = await page.evaluate(() => {
      const note=document.querySelector('.folio-note-card.is-open').getBoundingClientRect();
      const tour=document.querySelector('.folio-tour').getBoundingClientRect();
      return {noteBottom:note.bottom,tourTop:tour.top};
    });
    assert.ok(bounds.noteBottom <= bounds.tourTop, 'the note stacks above the mobile tour dock');
    await page.setViewportSize({ width: 1280, height: 858 });
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await page.waitForFunction(() => document.querySelectorAll('.folio-connection').length === 1);
    assert.equal(await page.locator('.folio-note-card.is-open').count(), 0, 'tour-owned notes close with their step');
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
    await page.goto(base + '?id=aoc-day04&view=guided');
    await page.waitForFunction(() => document.querySelector('#status-file')?.textContent === 'advent-of-code-2026-day04.c');
    const text = await page.locator('#editor').textContent();
    assert.equal((text.match(/int main\(void\)/g) || []).length, 2);
    assert.match(text, /https:\/\/adventofcode\.com\/2026\/day\/4/);
    assert.match(text, /PART 1/);
    assert.match(text, /PART 2/);
    assert.doesNotMatch(text, /<anchor|<note|<scope/);
    assert.equal(await page.locator('#diagnostics').isVisible(), false);
    assert.equal(await page.locator('.folio-connection').count(), 5);
    assert.equal(await page.locator('.folio-badge').count(), 2);
    const labelOverflow = await page.locator('.folio-connection-label,.folio-badge').evaluateAll(nodes =>
      nodes.some(node => { const box=node.getBoundingClientRect(); return box.left < 0 || box.right > innerWidth; }));
    assert.equal(labelOverflow, false, 'floating labels stay inside the visible viewport');

    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('.folio-note-card.is-open'));
    assert.match(await page.locator('.folio-note-card.is-open').textContent(), /brute force/i);
    assert.equal(await page.locator('.folio-connection').count(), 1);

    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await page.waitForFunction(() => document.querySelectorAll('.folio-note-card.is-open').length === 0);
    assert.match(await page.locator('.folio-connection-label').textContent(), /Strip newline, append/);
  } finally {
    await browser.close();
  }
});
