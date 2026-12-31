const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const fs = require('fs'),
  assert = require('node:assert/strict'),
  sharp = require('sharp');
const boards = require('../app/atlas.json'),
  frames = boards.flatMap((b) => b.nodes);
const ref = require('./routes.json');
async function test() {
  fs.mkdirSync('tools/.cache', { recursive: true });
  for (const role of ['c', 't']) {
    const mapped = new Set(
      frames.filter((f) => f.id.startsWith(role + '-')).map((f) => f.route),
    );
    assert.deepEqual(mapped, new Set(ref[role]));
  }
  for (const theme of ['light', 'dark']) {
    const dir = 'public/frames/' + theme + '/';
    assert.deepEqual(
      fs.readdirSync(dir).sort(),
      frames.map((n) => n.id + '.webp').sort(),
    );
    for (const f of frames) {
      const image = await sharp(dir + f.id + '.webp').metadata();
      assert.equal(image.width, 780);
      assert.ok(image.height >= 1620);
    }
  }
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 920 },
    });
    page.setDefaultTimeout(6000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(pathToFileURL('Fani-Aqfal.html').href);
    const button = (title) => page.locator('button[title="' + title + '"]');
    const snap = async (key) => {
      await page.waitForTimeout(200);
      await page.screenshot({ path: 'tools/.cache/' + key + '.png' });
    };
    await page.waitForSelector('.node');
    await page.evaluate(() => document.fonts.ready);
    await snap('initial');
    const scale = () => button('Reset view').innerText();
    const z = await scale();
    await button('Zoom in').click();
    assert.notEqual(z, await scale());
    const pos = () => page.locator('.paper').getAttribute('style');
    const before = await pos();
    await page.mouse.move(700, 435);
    await page.mouse.down();
    await page.mouse.move(370, 280, { steps: 8 });
    await page.mouse.up();
    assert.notEqual(before, await pos());
    assert.equal(await page.locator('dialog').count(), 0);
    await page.locator('.wire').click();
    assert.equal(await page.locator('.wires').count(), 0);
    await page.locator('.wire').click();
    await button('Reset view').click();
    await page.locator('.device').first().click();
    await snap('inspect');
    await page.locator('.paths button').first().click();
    assert.equal(await page.locator('dialog h2').innerText(), 'Services');
    await page.keyboard.press('Escape');
    for (const role of ['c', 't']) {
      await page
        .locator('.roles button')
        .nth(role === 'c' ? 0 : 1)
        .click();
      for (const [i, board] of boards.entries()) {
        if (board.role !== role) continue;
        await page.locator('select').selectOption(String(i));
        await button('Fit flow').click();
        assert.equal(await page.locator('.node').count(), board.nodes.length);
        await page.evaluate(() =>
          Promise.all([...document.images].map((i) => i.decode())),
        );
        const collisions = await page.evaluate(() => {
          const boxes = [...document.querySelectorAll('.device')].map((el) =>
            el.getBoundingClientRect(),
          );
          return [...document.querySelectorAll('.wires rect')].filter((el) => {
            const b = el.getBoundingClientRect();
            return boxes.some(
              (a) =>
                a.left < b.right &&
                b.left < a.right &&
                a.top < b.bottom &&
                b.top < a.bottom,
            );
          }).length;
        });
        assert.equal(collisions, 0, board.title);
        if ([1, 3, 8, 11, 12].includes(i)) await snap('flow' + i);
      }
      await button('All screens').click();
      assert.equal(
        await page.locator('.gallery img').count(),
        frames.filter((n) => n.id[0] === role).length,
      );
      await page
        .locator('input')
        .fill(role === 'c' ? 'vehicle' : 'transaction');
      await page.locator('.gallery section div button').first().click();
      await page.locator('.actions button').first().click();
      await page.locator('[aria-label="Switch theme"]').click();
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('.roles button').first().click();
    await snap('mobile');
    await page.locator('.device').first().click();
    await snap('mobile-inspect');
    await button('Next screen').click();
    assert.equal(await page.locator('dialog h2').innerText(), 'Services');
    await button('Close').click();
    await page.setViewportSize({ width: 1440, height: 920 });
    async function follow(id, titles) {
      await page.evaluate((key) => {
        location.hash = key;
      }, id);
      for (const title of titles) {
        await page
          .locator('.paths')
          .getByRole('button', { name: title, exact: true })
          .click();
        assert.equal(await page.locator('dialog h2').innerText(), title);
      }
      await button('Close').click();
    }
    await follow('t-paymentIssue', ['Active job issue']);
    await follow('t-requests', ['Pending bids']);
    await follow('t-earnings', [
      'Cash transactions',
      'Cash details',
      'Cash payment issue',
    ]);
    await follow('t-month', [
      'Online transactions',
      'Key duplication payment',
      'Key payment issue',
    ]);
    await follow('t-total', [
      'Transactions',
      'Safe opening payment',
      'Safe payment issue',
    ]);
    const count = await page.evaluate(async () => {
      const images = Object.values(window.embedded);
      for (let i = 0; i < images.length; i += 6) {
        await Promise.all(
          images.slice(i, i + 6).map((src) => {
            const img = new Image();
            img.src = src;
            return img.decode();
          }),
        );
      }
      return images.length;
    });
    assert.equal(count, frames.length * 2 + 1);
    assert.deepEqual(errors, []);
    console.log(
      'Passed:',
      frames.length,
      'screens in both themes,',
      boards.length,
      'flows. Roles, search, pan, zoom, fit, wires, viewer and mobile controls passed.',
    );
  } finally {
    await browser.close();
  }
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
