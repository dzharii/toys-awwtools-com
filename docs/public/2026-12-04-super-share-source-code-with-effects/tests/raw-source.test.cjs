const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { test } = require('node:test');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');

// Run with node --test tests/raw-source.test.cjs and an installed Playwright module.
test('raw source follows the successfully opened published file', async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    const root = path.resolve(__dirname, '..');
    const base = 'http://source-folio.test/project/';
    let failInitial = true;
    await context.route(base + '**', async route => {
      const url = new URL(route.request().url());
      const file = decodeURIComponent(url.pathname.slice('/project/'.length)) || 'index.html';
      if (file === 'manifest.txt') {
        await route.fulfill({ contentType: 'text/plain', body:
          'first compare.c\nsecond nested/a #?%.js\nmissing missing.c' });
      } else if (file.endsWith('.folio.json')) {
        await route.fulfill({ status: 404, body: 'No companion metadata' });
      } else if (file === 'shared/missing.c' || (file === 'shared/compare.c' && failInitial)) {
        await route.fulfill({ status: 404, body: 'Not found' });
      } else if (file === 'shared/nested/a #?%.js') {
        await route.fulfill({ contentType: 'text/plain', body: 'const second = true;\n' });
      } else {
        const contentType = ({
          '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.c': 'text/plain'
        })[path.extname(file)] || 'application/octet-stream';
        await route.fulfill({ contentType, body: await fs.readFile(path.join(root, file)) });
      }
    });

    await page.goto(base);
    await page.waitForFunction(() => document.querySelector('#notice').textContent.includes('HTTP 404'));
    const raw = page.getByRole('link', { name: 'Raw source', exact: true });
    assert.equal(await raw.count(), 0, 'no raw link before a successful load');

    failInitial = false;
    await page.reload();
    await raw.waitFor();
    assert.equal(await raw.getAttribute('href'), './shared/compare.c');
    const [popup] = await Promise.all([page.waitForEvent('popup'), raw.click()]);
    await popup.waitForLoadState();
    assert.equal(popup.url(), base + 'shared/compare.c');
    assert.equal(await popup.locator('body').textContent(), await fs.readFile(path.join(root, 'shared/compare.c'), 'utf8'));
    await popup.close();

    async function choose(name) {
      await page.locator('#open').click();
      await page.getByRole('option').filter({ hasText: name }).click();
    }
    await choose('nested/a #?%.js');
    await page.waitForFunction(() => document.querySelector('#status-file').textContent === 'nested/a #?%.js');
    assert.equal(await raw.evaluate(link => link.href), base + 'shared/nested/a%20%23%3F%25.js');

    await page.locator('#editor').press('End');
    await page.keyboard.type('// local edit');
    assert.equal(await raw.evaluate(link => link.href), base + 'shared/nested/a%20%23%3F%25.js');
    await choose('missing.c');
    await page.locator('#discard').click();
    await page.waitForFunction(() => document.querySelector('#notice').textContent.includes('HTTP 404'));
    assert.equal(await raw.evaluate(link => link.href), base + 'shared/nested/a%20%23%3F%25.js',
      'failed loads keep the link matched to the still-open file');

    await page.setViewportSize({ width: 375, height: 812 });
    const bounds = await raw.boundingBox();
    assert.ok(bounds && bounds.x >= 0 && bounds.x + bounds.width <= 375,
      'the raw link remains visible on a narrow screen');
  } finally {
    await browser.close();
  }
});
