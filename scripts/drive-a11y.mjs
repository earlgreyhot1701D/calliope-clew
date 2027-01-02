// Job: Drive the built app in headless Edge and check Build, Add and Segments with the keyboard: tab order, focus rings, 44px targets, labels, and the dimmed rows' contrast.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '..');
const PORT = 3126;
const DEBUG_PORT = 9337;
const OUT = join(root, 'screenshots', 'block-7');
const WORK = join(root, 'node_modules', '.cache', 'calliope-drive-a11y');
const MOCKS = {
  gig: { file: join(root, 'design', 'mockup-additions', 'gig.html'), hash: '' },
  memory: { file: join(root, 'design', 'studio-mockup', 'CalliopeClewStudio.html'), hash: '#memory' },
  segment: { file: join(root, 'design', 'studio-mockup', 'CalliopeClewStudio.html'), hash: '#segment0' },
  build: { file: join(root, 'design', 'studio-mockup', 'CalliopeClewStudio.html'), hash: '#build' },
};
const args = process.argv.slice(2);
const live = args.includes('--live');
// --url=<https address> drives a deployed copy instead of a local `next start`.
const REMOTE = (args.find((a) => a.startsWith('--url='))?.slice('--url='.length) ?? '').replace(/\/$/, '');
const scenarios = args.filter((a) => !a.startsWith('--'));
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

function fail(message) {
  console.error(message);
  process.exit(1);
}
function findEdge() {
  const fromEnv = process.env.EDGE_PATH;
  if (fromEnv) return existsSync(fromEnv) ? fromEnv : null;
  return ['C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'].find((p) => existsSync(p)) ?? null;
}
async function waitFor(check, what, tries = 60) {
  for (let i = 0; i < tries; i += 1) {
    try {
      const value = await check();
      if (value) return value;
    } catch {
      // not ready yet
    }
    await sleep(500);
  }
  throw new Error(`timed out waiting for ${what}`);
}
function killTree(child) {
  if (!child || child.pid === undefined) return;
  if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  else child.kill('SIGKILL');
}
/** A tiny DevTools client over the browser's WebSocket endpoint. */
function connect(url) {
  const socket = new WebSocket(url);
  let nextId = 1;
  const waiting = new Map();
  const listeners = [];
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(String(event.data));
    if (message.id && waiting.has(message.id)) {
      const { resolve: ok, reject } = waiting.get(message.id);
      waiting.delete(message.id);
      if (message.error) reject(new Error(message.error.message));
      else ok(message.result);
    } else if (message.method) {
      for (const listener of listeners) listener(message);
    }
  });
  const opened = new Promise((ok, reject) => {
    socket.addEventListener('open', () => ok());
    socket.addEventListener('error', () => reject(new Error('could not open the DevTools socket')));
  });
  return {
    opened,
    on: (listener) => listeners.push(listener),
    close: () => socket.close(),
    send(method, params = {}, sessionId) {
      const id = nextId++;
      return new Promise((ok, reject) => {
        waiting.set(id, { resolve: ok, reject });
        socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
        setTimeout(() => waiting.delete(id) && reject(new Error(`${method} timed out`)), 30000);
      });
    },
  };
}

async function main() {
  const edge = findEdge();
  if (!edge) fail('Edge was not found. Install Microsoft Edge or set EDGE_PATH to msedge.exe.');
  if (!REMOTE && !existsSync(join(root, '.next', 'BUILD_ID'))) fail('No build found. Run "npm run build" first.');
  const BASE = REMOTE || `http://localhost:${PORT}`;
  rmSync(WORK, { recursive: true, force: true });
  mkdirSync(WORK, { recursive: true });
  mkdirSync(OUT, { recursive: true });
  const server = REMOTE ? null : spawn(process.execPath, [join(root, 'node_modules', 'next', 'dist', 'bin', 'next'), 'start', '-p', String(PORT)], { cwd: root, stdio: 'ignore' });
  const browser = spawn(edge, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--remote-allow-origins=*', `--remote-debugging-port=${DEBUG_PORT}`, `--user-data-dir=${join(WORK, 'profile')}`, 'about:blank'], { stdio: 'ignore' });
  const results = [];
  const check = (name, ok, detail = '') => {
    results.push({ name, ok });
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
  };
  try {
    await waitFor(async () => (await fetch(`${BASE}/`, { signal: AbortSignal.timeout(5000) })).ok, 'the app');
    const version = await waitFor(async () => (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/version`, { signal: AbortSignal.timeout(2000) })).json(), 'Edge');
    const client = connect(version.webSocketDebuggerUrl);
    await client.opened;
    const { targetId } = await client.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await client.send('Target.attachToTarget', { targetId, flatten: true });
    const page = (method, params) => client.send(method, params, sessionId);
    await page('Page.enable');
    await page('Runtime.enable');
    await page('Page.addScriptToEvaluateOnNewDocument', { source: "document.addEventListener('securitypolicyviolation', (e) => console.error('CSP-VIOLATION ' + e.violatedDirective + ' ' + (e.blockedURI || '').slice(0, 80)));" });
    const cspViolations = [];
    client.on((m) => {
      if (m.sessionId === sessionId && m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
        const text = (m.params.args ?? []).map((a) => a.value ?? '').join(' ');
        if (text.startsWith('CSP-VIOLATION')) cspViolations.push(text);
      }
    });
    await page('Network.enable');
    await page('DOM.enable');
    const requests = [];
    let loaded = null;
    let reply = null; // what to answer /api/pick with when it is not live: an object, or a function of the request body
    client.on(async (m) => {
      if (m.sessionId !== sessionId) return;
      if (m.method === 'Page.loadEventFired' && loaded) loaded();
      if (m.method === 'Network.requestWillBeSent') requests.push({ method: m.params.request.method, url: m.params.request.url, id: m.params.requestId });
      if (m.method === 'Network.loadingFinished' && live && requests.some((r) => r.id === m.params.requestId && r.url.endsWith('/api/pick'))) {
        const body = JSON.parse((await page('Network.getResponseBody', { requestId: m.params.requestId })).body);
        console.log('live reply: source=' + body.source + (body.usage ? ' in=' + body.usage.inputTokens + ' out=' + body.usage.outputTokens : '') + (body.picks ? ' picks=' + body.picks.length + ' gaps=' + body.gaps.length : ' reason=' + body.reason));
      }
      if (m.method === 'Fetch.requestPaused') {
        const sent = reply ? (typeof reply === 'function' ? reply(JSON.parse(m.params.request.postData ?? '{}')) : reply) : { source: 'simple', reason: 'NOT_JSON' };
        const body = Buffer.from(JSON.stringify(sent)).toString('base64');
        await page('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'content-type', value: 'application/json' }], body });
      }
    });
    if (!live) await page('Fetch.enable', { patterns: [{ urlPattern: '*/api/pick', requestStage: 'Request' }] });
    const run = async (expression) => {
      const r = await page('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(`page error: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
      return r.result.value;
    };
    const go = async (path, width = 1440) => {
      await page('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false });
      const done = new Promise((ok) => { loaded = ok; });
      await page('Page.navigate', { url: `${BASE}${path}` });
      await Promise.race([done, sleep(20000)]);
      await run('document.fonts.ready.then(() => true)');
      await sleep(400);
    };
    const click = (text) => run(`(() => { const b = [...document.querySelectorAll('button,a')].find((x) => x.textContent.trim() === ${JSON.stringify(text)}); if (!b) return false; b.click(); return true; })()`);
    const setValue = (selector, value, proto) => run(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); const set = Object.getOwnPropertyDescriptor(${proto}.prototype, 'value').set; set.call(el, ${JSON.stringify(value)}); el.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
    const text = () => run('document.body.innerText');
    const setFile = async (selector, file) => {
      const { root: doc } = await page('DOM.getDocument');
      const { nodeId } = await page('DOM.querySelector', { nodeId: doc.nodeId, selector });
      await page('DOM.setFileInputFiles', { nodeId, files: [file] });
    };
    async function shoot(url, width, file) {
      await page('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false });
      if (url) {
        const done = new Promise((ok) => { loaded = ok; });
        await page('Page.navigate', { url });
        await Promise.race([done, sleep(20000)]);
        await run('document.fonts.ready.then(() => true)');
      }
      await sleep(300);
      const height = await run('Math.ceil(document.documentElement.scrollHeight)');
      await page('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
      await sleep(300);
      const { data } = await page('Page.captureScreenshot', { format: 'jpeg', quality: 72 });
      writeFileSync(file, Buffer.from(data, 'base64'));
      return height;
    }
    /**
     * The built screen (already on the page, with its state) next to its mock, one JPEG per width.
     * Every width of the build is shot first, while the page is still open: a navigation would lose the state,
     * and shooting a later width from the comparison page of an earlier one shows the wrong layout.
     */
    async function pairs(base, mockKey, widths) {
      const builds = new Map();
      for (const width of widths) {
        const buildFile = join(WORK, `${base}-${width}-build.jpg`);
        builds.set(width, { file: buildFile, height: await shoot(null, width, buildFile), layout: await run('({ hamburger: getComputedStyle(document.querySelector("#menu")).display, columns: getComputedStyle(document.querySelector("main")).display, width: document.documentElement.clientWidth })') });
      }
      for (const width of widths) {
        const build = builds.get(width);
        const mockFile = join(WORK, `${base}-${width}-mock.jpg`);
        const mockHeight = await shoot(pathToFileURL(MOCKS[mockKey].file).href + MOCKS[mockKey].hash, width, mockFile);
        const figure = (title, file) => `<figure style="margin:0"><figcaption style="padding:6px 0;font:700 16px sans-serif;color:#fff">${title}</figcaption><img src="${pathToFileURL(file).href}" width="${width}"></figure>`;
        const compare = join(WORK, `${base}-${width}.html`);
        writeFileSync(compare, `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#262626"><div style="display:flex;gap:16px;padding:12px;align-items:flex-start">${figure('Mock', mockFile)}${figure('Build', build.file)}</div></body>`);
        const out = join(OUT, `${base}-${width}.jpg`);
        const height = await shoot(pathToFileURL(compare).href, width * 2 + 40, out);
        console.log(`saved ${base}-${width}.jpg ${width * 2 + 40}x${height} (mock ${width}x${mockHeight}, build ${width}x${build.height}; build page width ${build.layout.width}, hamburger ${build.layout.hamburger})`);
        check(`${base}-${width}: the build side is the ${width}px layout`, build.layout.width === width && (width >= 851 ? build.layout.hamburger === 'none' : build.layout.hamburger !== 'none'));
      }
    }
    const all = scenarios.length === 0;
    const want = (name) => all || scenarios.includes(name);
    /** Tab through main and record each stop: its label, its ring, its size, and whether it came after the last stop in the page. */
    const tabWalk = async (stops) => {
      await run('document.activeElement && document.activeElement.blur(); window.scrollTo(0, 0); true');
      await run('window.__order = []; true');
      const seen = [];
      for (let i = 0; i < stops; i += 1) {
        await page('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
        await page('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
        await sleep(40);
        seen.push(await run(`(() => {
          const e = document.activeElement;
          if (!e || e === document.body) return null;
          const cs = getComputedStyle(e);
          const r = e.getBoundingClientRect();
          const all = [...document.querySelectorAll('*')];
          const label = (e.labels && e.labels[0] ? e.labels[0].textContent.trim() : '') || e.getAttribute('aria-label') || e.textContent.trim();
          const isForm = ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.tagName) && e.type !== 'hidden';
          return { label: label.slice(0, 40), tag: e.tagName, pos: all.indexOf(e), inMain: Boolean(e.closest('main')), ring: cs.outlineStyle + ' ' + parseFloat(cs.outlineWidth), width: Math.round(r.width), height: Math.round(r.height), labelled: !isForm || (e.labels && e.labels.length > 0) || e.hasAttribute('aria-label') };
        })()`));
      }
      return seen.filter(Boolean);
    };
    const pages = [['build', '/'], ['add', '/add'], ['segments', '/segments/seg-001']];
    for (const [name, path] of pages) {
      if (!want(`a11y-${name}`)) continue;
      for (const width of [390, 1440]) {
        console.log(`--- a11y-${name} at ${width}`);
        await go(path, width);
        await run('localStorage.clear(); true');
        await go(path, width);
        const stops = (await tabWalk(70)).filter((s) => s.inMain);
        const unique = stops.filter((s, i) => stops.findIndex((t) => t.pos === s.pos) === i);
        // Tab order: each new stop sits later in the page than the one before, until focus wraps back to the top.
        let wraps = 0;
        for (let i = 1; i < unique.length; i++) if (unique[i].pos < unique[i - 1].pos) wraps++;
        check(`${name} ${width}: Tab follows the page order (${unique.length} controls in main)`, unique.length > 3 && wraps === 0, unique.slice(0, 6).map((s) => s.label).join(' | '));
        const noRing = unique.filter((s) => !(s.ring.startsWith('solid') && Number(s.ring.split(' ')[1]) >= 3));
        check(`${name} ${width}: every focused control shows a solid ring of 3px or more`, noRing.length === 0, noRing.map((s) => `${s.tag} ${s.label} ${s.ring}`).join('; '));
        const small = unique.filter((s) => s.height < 44);
        check(`${name} ${width}: every control is at least 44px tall`, small.length === 0, small.map((s) => `${s.tag} "${s.label}" ${s.height}px`).join('; '));
        const unlabelled = unique.filter((s) => !s.labelled);
        check(`${name} ${width}: every field has a label`, unlabelled.length === 0, unlabelled.map((s) => `${s.tag} ${s.label}`).join('; '));
      }
    }
    if (want('a11y-contrast')) {
      console.log('--- a11y-contrast: the dimmed rows on Log a gig');
      await go('/memory/log');
      await run('localStorage.clear(); true');
      await go('/memory/log');
      const measured = await run(`(() => {
        const span = document.querySelector('.unused > span');
        if (!span) return null;
        const rgb = (s) => (s.match(/[\\d.]+/g) || []).slice(0, 4).map(Number);
        let paper = null;
        for (let e = span; e; e = e.parentElement) {
          const bg = getComputedStyle(e).backgroundColor;
          const c = rgb(bg);
          if (c.length >= 3 && (c.length === 3 || c[3] > 0.9)) { paper = c; break; }
        }
        if (!paper) paper = [255, 249, 235];
        const ink = rgb(getComputedStyle(span).color);
        const alpha = parseFloat(getComputedStyle(span).opacity) * (ink[3] ?? 1);
        const mixed = [0, 1, 2].map((i) => ink[i] * alpha + paper[i] * (1 - alpha));
        const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
        const [hi, lo] = [lum(mixed), lum(paper)].sort((x, y) => y - x);
        return { ink: ink.slice(0, 3), paper: paper.slice(0, 3), opacity: alpha, ratio: Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100 };
      })()`);
      console.log('dimmed row:', JSON.stringify(measured));
      check('the dimmed rows keep a contrast of at least 4.5:1', Boolean(measured) && measured.ratio >= 4.5, measured ? `${measured.ratio}:1` : 'no dimmed row found');
    }
    check('no Content-Security-Policy violation on any page', cspViolations.length === 0, [...new Set(cspViolations)].slice(0, 5).join(' | '));
    client.close();
  } finally {
    killTree(browser);
    killTree(server);
  }
  const failed = results.filter((r) => !r.ok).length;
  console.log(`${results.length - failed} passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
}
main().catch((error) => fail(`drive failed: ${error.message}`));
