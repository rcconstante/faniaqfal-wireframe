const fs = require('fs'),
  path = require('path'),
  esbuild = require('esbuild'),
  sharp = require('sharp');
const { chromium } = require('playwright-core');

const dir = path.resolve('tools/.cache');
const fixture = path.resolve('tools/shims.jsx');
fs.mkdirSync(dir, { recursive: true });
async function build() {
  await esbuild.build({
    resolveExtensions: ['.web.js', '.js', '.jsx', '.json'],
    entryPoints: ['tools/entry.jsx'],
    bundle: true,
    jsx: 'automatic',
    outfile: dir + '/app.js',
    loader: {
      '.js': 'jsx',
      '.jpg': 'file',
      '.png': 'file',
      '.webp': 'file',
      '.gif': 'file',
    },
    define: { __DEV__: 'false', 'process.env.NODE_ENV': '"production"' },
    alias: {
      leaflet: 'leaflet',
      'react-native': 'react-native-web',
      react: 'react',
      'react-native-safe-area-context': fixture,
      'expo-file-system': fixture,
      'expo-image-picker': fixture,
    },
    plugins: [
      {
        name: 'states',
        setup(b) {
          b.onResolve({ filter: /^@expo\/vector-icons$/ }, () => ({
            path: fixture,
          }));

          b.onLoad(
            { filter: /apps[\\/](customer|technician)[\\/]src[\\/].*\.js$/ },
            ({ path: p }) => {
              let code = fs
                .readFileSync(p, 'utf8')
                // Technician navigation groups the stack and transition in one state object.
                .replace(
                  "stack: [view('splash')], motion:",
                  'stack: window.cfg.state.stack, motion:',
                )
                .replace(
                  /const \[(\w+), (\w+)\] = useState\((.*)\);/g,
                  (_, key, set, init) =>
                    'const [' +
                    key +
                    ', ' +
                    set +
                    '] = useState(window.cfg.state.' +
                    key +
                    ' ?? (' +
                    init +
                    '));',
                )
                .replace(
                  /const reduceMotion = useReduceMotion\(\);/g,
                  'const reduceMotion=true;',
                )
                .replace(
                  "useState([view('splash')])",
                  'useState([view(window.cfg.route,window.cfg.params)])',
                )
                .replace(
                  "useState(() => [view('splash')])",
                  'useState(()=>[view(window.cfg.route,window.cfg.params)])',
                )
                .replace(
                  'const reviewRequired = booking?',
                  "const reviewRequired = window.cfg.route !== 'home' && booking?",
                )

                .replace(
                  'useState(window.cfg.state.showReviewThanks ?? (false))',
                  'useState(!!window.cfg.thanks)',
                )
                .replace(/(1100|1450|1300)\);/g, '60000);');
              code = code
                .replace(
                  'onAvailability(true)',
                  'onAvailability(!window.cfg.mapError)',
                )
                .replace(
                  'useReducer(jobReducer, initialWork)',
                  'useReducer(jobReducer, window.cfg.state.work)',
                );
              if (p.endsWith('BookingLocation.js'))
                code = code.replace(
                  'new Animated.Value(0)',
                  'new Animated.Value(window.cfg.state.expanded===false?1:0)',
                );
              return { contents: code, loader: 'jsx' };
            },
          );
        },
      },
    ],
  });
  fs.copyFileSync(
    'node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/Ionicons.ttf',
    dir + '/icons.ttf',
  );
  fs.writeFileSync(
    dir + '/preview.html',
    '<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="app.css"><style>@font-face{font-family:Ionicons;src:url(icons.ttf)}html,body,#root{margin:0;height:100%;display:flex;flex-direction:column;font-family:Arial,sans-serif}*::-webkit-scrollbar{display:none}body{background:#edf3f5}</style><div id="root"></div><script src="app.js"></script>',
  );
}
async function main() {
  await build();
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
  });
  try {
    const page = await browser.newPage({
      userAgent:
        'FaniAqfalWireframe/1.0 (+https://github.com/rcconstante/faniaqfal-wireframe) ',
      viewport: { width: 390, height: 810 },
      deviceScaleFactor: 2,
    });
    let errors = [];
    page.on('pageerror', (e) => errors.push(e.message.slice(0, 180)));

    const local = 'http://localhost:4188/';
    await page.route(local + '**', (r) => {
      const file = path.join(dir, path.basename(r.request().url()));
      return fs.existsSync(file) ? r.fulfill({ path: file }) : r.abort();
    });
    await page.goto(local + 'preview.html');
    await page.evaluate(() => document.fonts.load('16px Ionicons'));
    const tiles = new Map();
    const cacheDir = path.join(dir, 'osm');
    fs.mkdirSync(cacheDir, { recursive: true });
    async function tile(r, url) {
      const file = path.join(
        cacheDir,
        new URL(url).pathname.slice(1).replaceAll('/', '-'),
      );
      if (
        fs.existsSync(file) &&
        Date.now() - fs.statSync(file).mtimeMs < 7 * 86400000
      )
        return fs.readFileSync(file);
      const response = await r.fetch({ timeout: 16000 });
      if (!response.ok()) throw Error('Tile ' + response.status());
      const buffer = await response.body();
      if (buffer[0] !== 137) throw Error('Invalid tile');
      fs.writeFileSync(file, buffer);
      return buffer;
    }
    await page.route('https://tile.openstreetmap.org/**', async (r) => {
      const url = r.request().url();
      if (!tiles.has(url)) tiles.set(url, tile(r, url));
      try {
        await r.fulfill({
          body: await tiles.get(url),
          contentType: 'image/png',
        });
      } catch (e) {
        console.error(String(e));
        await r.abort();
      }
    });

    const routes = await page.evaluate(() => window.routes);
    if (!routes) throw Error(errors.join('\n'));
    fs.writeFileSync(dir + '/routes.json', JSON.stringify(routes));
    const boards = require('./flows.cjs');
    const all = boards.flatMap((b) => b.nodes);
    const missing = Object.entries(routes).flatMap(([role, names]) =>
      names.filter(
        (name) => !all.some((n) => n.role === role && n.route === name),
      ),
    );
    console.log(
      'Routes:',
      routes.c.length,
      routes.t.length,
      'Unmapped:',
      missing.join(','),
    );

    if (process.env.SMOKE) {
      for (const dark of [false, true]) {
        for (const [role, tabs] of Object.entries({
          c: ['Services', 'Bookings', 'Profile', 'Home'],
          t: ['Requests', 'Jobs', 'Earnings', 'Profile', 'Home'],
        })) {
          const home = all.find((n) => n.id === role + '-home');
          await page.evaluate(
            ([node, theme]) => window.draw(node, theme),
            [home, dark],
          );
          for (const name of tabs) {
            const selector = '[role="tab"][aria-label="' + name + '"]';
            await page.locator(selector).click({ timeout: 4000 });
            await page
              .locator(selector + '[aria-selected="true"]')
              .waitFor({ timeout: 4000 });
          }
          if (errors.length) throw Error(errors.join(','));
          console.log(role, dark ? 'dark' : 'light', 'navigation passed');
        }
      }
      return;
    }
    for (const dark of [false, true]) {
      if (process.env.SAMPLE && dark) break;
      const folder = 'public/frames/' + (dark ? 'dark' : 'light');
      fs.mkdirSync(folder, { recursive: true });
      for (const node of all) {
        if (process.env.ONLY && !process.env.ONLY.split(',').includes(node.id))
          continue;
        if (!routes[node.role].includes(node.route))
          throw Error(node.id + ' has invalid route ' + node.route);
        errors = [];
        await page.evaluate(([n, d]) => window.draw(n, d), [node, dark]);
        await page.waitForTimeout(160);
        if (await page.locator('.leaflet-container').count()) {
          await page.waitForFunction(
            () =>
              [...document.querySelectorAll('.leaflet-tile')].some(
                (t) => t.naturalWidth > 0,
              ),
            null,
            { timeout: 12000 },
          );
          await page.waitForTimeout(320);
        }
        await page.evaluate(async () => {
          await document.fonts.ready;
          await Promise.all(
            [...document.images].map((im) => im.decode().catch(() => {})),
          );
        });
        if (errors.length) throw Error(node.id + ' ' + errors.join(','));
        const text = await page.locator('body').innerText();
        if (node.mapError)
          await page.evaluate(() => {
            document
              .querySelectorAll('.leaflet-tile-pane')
              .forEach((el) => (el.style.opacity = '0'));
          });
        const expected = {
          't-requests': ['My bids', 'On demand', 'FA-1054'],
          't-scheduled': ['My bids', 'FA-1051', '10:00'],
          't-earnings': [
            'SAR 272',
            'Payment breakdown',
            'Jobs by service area',
            'Recent transactions',
          ],
          't-total': ['SAR 544', 'As Sulaymaniyah'],
          't-month': ['SAR 340', 'Recent transactions'],
          't-bids': ['My bids', 'Edit offer'],
        };
        for (const label of expected[node.id] || [])
          if (!text.includes(label)) throw Error(node.id + ' missing ' + label);
        if (node.route === 'createTicket' && node.params?.job) {
          const job = await page
            .locator('input, textarea')
            .evaluateAll((fields) => fields.map((f) => f.value));
          if (!job.includes(node.params.job))
            throw Error(node.id + ' missing job reference ' + node.params.job);
        }
        if (text.includes('Sample map')) throw Error('Unexpected sample map');
        if (!dark) fs.writeFileSync(dir + '/' + node.id + '.txt', text);
        if (!text.trim() && node.route !== 'splash')
          throw Error('Blank ' + node.id);
        const overflow = await page.evaluate(() => {
          const v = [...document.querySelectorAll('div')]
            .filter(
              (x) =>
                x.clientHeight > 110 &&
                x.scrollHeight > x.clientHeight + 5 &&
                ['scroll', 'auto'].includes(getComputedStyle(x).overflowY),
            )
            .sort((a, b) => b.clientHeight - a.clientHeight)[0];
          if (!v) return null;
          window.scroller = v;
          return {
            top: Math.round(v.getBoundingClientRect().top),
            h: v.clientHeight,
            total: v.scrollHeight,
          };
        });
        const file = folder + '/' + node.id + '.webp';
        // Floating tabs belong at the end of a stitched capture, never over a row.
        const floating =
          overflow &&
          overflow.top >= 0 &&
          overflow.top + overflow.h <= 810 &&
          (await page.evaluate(() => {
            const tabs = [
              ...document.querySelectorAll('[role="tablist"]'),
            ].find((el) => getComputedStyle(el).position === 'absolute');
            if (!tabs) return false;
            tabs.style.visibility = 'hidden';
            window.floatingTabs = tabs;
            return true;
          }));
        const buffer = await page.screenshot({ animations: 'disabled' });
        if (!overflow || overflow.top < 0 || overflow.top + overflow.h > 810) {
          await sharp(buffer).webp({ quality: 86 }).toFile(file);
          continue;
        }
        const { top, h, total } = overflow;
        const strip = async (buf, y, height) =>
          sharp(buf)
            .extract({ left: 0, top: y * 2, width: 780, height: height * 2 })
            .png()
            .toBuffer();
        const first = floating ? Math.min(h, total - 116) : h;
        const parts = [
          { input: await strip(buffer, 0, top + first), top: 0, left: 0 },
        ];
        let done = first;
        while (done < total) {
          const offset = await page.evaluate((pos) => {
            const el = window.scroller;
            el.scrollTop = pos;
            return Math.round(el.scrollTop);
          }, done);
          const left = total - done;
          const size =
            floating && left > h ? Math.min(h, left - 116) : Math.min(left, h);
          if (floating && size === left)
            await page.evaluate(() => {
              window.floatingTabs.style.visibility = '';
            });
          if (offset + h < done + size) throw Error('Scroll failed ' + node.id);
          await page.waitForTimeout(45);
          const next = await page.screenshot({ animations: 'disabled' });
          parts.push({
            input: await strip(next, top + done - offset, size),
            top: (top + done) * 2,
            left: 0,
          });
          done += size;
        }
        if (top + h < 810)
          parts.push({
            input: await strip(buffer, top + h, 810 - top - h),
            left: 0,
            top: (top + total) * 2,
          });
        await sharp({
          create: {
            width: 780,
            height: (810 + total - h) * 2,
            channels: 3,
            background: 'white',
          },
        })
          .composite(parts)
          .webp({ quality: 86 })
          .toFile(file);
      }
      console.log(folder, 'done');
    }
    if (missing.length && !process.env.SAMPLE) throw Error('Missing routes');
    if (!process.env.SAMPLE && !process.env.ONLY)
      fs.writeFileSync(
        'tools/routes.json',
        JSON.stringify(routes, null, 2) + '\n',
      );
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
