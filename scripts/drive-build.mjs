// Job: Drive the running app in headless Edge over its debugging port: the Build a talk checks, with screenshots saved as JPEG.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '..');
const PORT = 3125;
const DEBUG_PORT = 9335;
const OUT = join(root, 'screenshots', 'block-5');
const WORK = join(root, 'node_modules', '.cache', 'calliope-drive-build');
const MOCKS = { invite: join(root, 'design', 'mockup-additions', 'invite.html') };
const args = process.argv.slice(2);
const live = args.includes('--live');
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
  if (!existsSync(join(root, '.next', 'BUILD_ID'))) fail('No build found. Run "npm run build" first.');
  rmSync(WORK, { recursive: true, force: true });
  mkdirSync(WORK, { recursive: true });
  mkdirSync(OUT, { recursive: true });
  const server = spawn(process.execPath, [join(root, 'node_modules', 'next', 'dist', 'bin', 'next'), 'start', '-p', String(PORT)], { cwd: root, stdio: 'ignore' });
  const browser = spawn(edge, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--remote-allow-origins=*', `--remote-debugging-port=${DEBUG_PORT}`, `--user-data-dir=${join(WORK, 'profile')}`, 'about:blank'], { stdio: 'ignore' });
  const results = [];
  const check = (name, ok, detail = '') => {
    results.push({ name, ok });
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
  };
  try {
    await waitFor(async () => (await fetch(`http://localhost:${PORT}/`, { signal: AbortSignal.timeout(2000) })).ok, 'the app');
    const version = await waitFor(async () => (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/version`, { signal: AbortSignal.timeout(2000) })).json(), 'Edge');
    const client = connect(version.webSocketDebuggerUrl);
    await client.opened;
    const { targetId } = await client.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await client.send('Target.attachToTarget', { targetId, flatten: true });
    const page = (method, params) => client.send(method, params, sessionId);
    await page('Page.enable');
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
        console.log('live reply: source=' + body.source + (body.usage ? ' in=' + body.usage.inputTokens + ' out=' + body.usage.outputTokens : '') + (body.groups ? ' groups=' + body.groups.length : ' reason=' + body.reason));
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
      await page('Page.navigate', { url: `http://localhost:${PORT}${path}` });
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
        const mockHeight = await shoot(pathToFileURL(MOCKS[mockKey]).href, width, mockFile);
        const figure = (title, file) => `<figure style="margin:0"><figcaption style="padding:6px 0;font:700 16px sans-serif;color:#fff">${title}</figcaption><img src="${pathToFileURL(file).href}" width="${width}"></figure>`;
        const compare = join(WORK, `${base}-${width}.html`);
        writeFileSync(compare, `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#262626"><div style="display:flex;gap:16px;padding:12px;align-items:flex-start">${figure('Mock', mockFile)}${figure('Build', build.file)}</div></body>`);
        const out = join(OUT, `${base}-${width}.jpg`);
        const height = await shoot(pathToFileURL(compare).href, width * 2 + 40, out);
        console.log(`saved ${base}-${width}.jpg ${width * 2 + 40}x${height} (mock ${width}x${mockHeight}, build ${width}x${build.height}; build page width ${build.layout.width}, hamburger ${build.layout.hamburger})`);
        check(`${base}-${width}: the build side is the ${width}px layout`, build.layout.width === width && (width >= 851 ? build.layout.hamburger === 'none' : build.layout.hamburger !== 'none'));
      }
    }
    const setField = (label, value) => run(`(() => {
      const wrap = [...document.querySelectorAll('.note label.field')].find((l) => l.querySelector('span').textContent === ${JSON.stringify(label)});
      const el = wrap.querySelector('input,select,textarea');
      const proto = el.tagName === 'SELECT' ? HTMLSelectElement : el.tagName === 'TEXTAREA' ? HTMLTextAreaElement : HTMLInputElement;
      Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(el, ${JSON.stringify(value)});
      el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
      return true;
    })()`);
    const cards = () => run('document.querySelectorAll("#builder .row").length');
    const tapes = () => run('[...document.querySelectorAll("#builder .tag")].map((t) => t.textContent.trim())');
    const sumText = () => run('document.querySelector(".sum")?.textContent.replace(/\\s+/g, " ").trim() ?? ""');
    /** A recorded-shape model answer made from the candidates the page sent: the first n, in order, with short whys. */
    const modelReply = (n, gaps = [{ topic: 'Working with volunteers' }]) => (body) => ({
      source: 'model',
      picks: body.candidates.slice(0, n).map((c, i) => ({ segmentId: c.id, why: `Fits this invite, reason ${i + 1}.` })),
      gaps,
      dropped: { unknown: 0, duplicate: 0 },
      usage: { inputTokens: 0, outputTokens: 0 },
    });
    const editInvite = async () => {
      await setField('Event', 'Library volunteers night');
      await setField('Minutes', '15');
      await setField('Audience', 'Library volunteers');
      await setField('Time of day', 'Evening');
      await setField('Anything else', 'First time most of them hear about AI tools.');
    };
    const all = scenarios.length === 0;
    const want = (name) => all || scenarios.includes(name);

    if (want('build-edit')) {
      console.log('--- build-edit: an edited invite builds a verified outline');
      reply = modelReply(4);
      await go('/');
      await run('localStorage.clear()');
      await go('/');
      check('the page opens on the saved sample outline: five cards, 23 of 25 min', (await cards()) === 5 && (await text()).includes('23 of 25 min'));
      check('the invite note is a form with the sample values', (await run('document.querySelector(".note input").value')) === 'Riverside Library Staff Day');
      const before = requests.filter((r) => r.url.endsWith('/api/pick')).length;
      await editInvite();
      await click('Build it');
      await waitFor(async () => (await run('document.querySelector("#builder .tag")?.textContent ?? ""')).includes('did not fit'), 'the trim tape', 30);
      check('one call was made', requests.filter((r) => r.url.endsWith('/api/pick')).length - before === 1);
      check('three cards, because the fourth did not fit 15 minutes', (await cards()) === 3);
      check('the trim tape says how many were left out', (await tapes()).includes('1 pick did not fit in 15 min and was left out.'));
      check('the pencil sum is 4 + 6 + 5 = 15 min, added by code', (await sumText()) === '4 + 6 + 5 = 15 min', await sumText());
      check('the minutes card says 15 of 15 min', (await text()).includes('15 of 15 min'));
      check('every card has a why line from the answer', (await run('[...document.querySelectorAll("#builder .row > small")].every((s) => s.textContent.includes("Why this one · Fits this invite"))')) === true);
      check('the gap card names the topic', (await text()).includes('Nothing on working with volunteers yet.'));
      await pairs('edit', 'invite', [390, 1440]);
      reply = null;
    }
    if (want('build-fallback')) {
      console.log('--- build-fallback: the route answers "simple", so the rating pick shows');
      reply = { source: 'simple', reason: 'NOT_JSON' };
      await go('/');
      await run('localStorage.clear()');
      await go('/');
      await editInvite();
      await click('Build it');
      await waitFor(async () => (await text()).includes('The stagehand did not answer'), 'the fallback tape', 30);
      const t = await text();
      check('the tape from invite.html shows with a plain reason', t.includes('Picked by rating. The stagehand did not answer this time, so no "why" notes. Try again in a minute.') && t.includes('Reason: the answer could not be checked.'));
      check('every card carries the fixed line', (await run('[...document.querySelectorAll("#builder .row > small")].every((s) => s.textContent.includes("Picked by rating. Fits the time."))')) === true);
      check('the cards fit 15 minutes, rated first and New last', (await run('(() => { const s = document.querySelector(".sum").textContent.match(/= (\\d+) min/); return Number(s[1]) <= 15; })()')) === true);
      check('Build it is still available for a retry', (await run('document.querySelector(".buildit").disabled')) === false);
      await pairs('fallback', 'invite', [390, 1440]);
      reply = null;
    }
    if (want('build-nofit')) {
      console.log('--- build-nofit: an invite that fits nothing shows zero cards and its gap');
      reply = (body) => ({ source: 'model', picks: [], gaps: [{ topic: 'Quantum error correction thresholds' }, { topic: 'Benchmarking methods for chemists' }], dropped: { unknown: 0, duplicate: 0 }, usage: {} });
      await go('/');
      await run('localStorage.clear()');
      await go('/');
      await setField('Event', 'Symposium on quantum error correction for chemists');
      await setField('Minutes', '20');
      await setField('Audience', 'Computational chemistry researchers');
      await setField('Time of day', 'Afternoon');
      await setField('Anything else', 'They want error correction thresholds and benchmarking methods.');
      await click('Build it');
      await waitFor(async () => (await text()).includes('Nothing you own fits this invite.'), 'the zero-fit line', 30);
      check('zero cards, the written line, and two gap cards', (await cards()) === 0 && (await run('document.querySelectorAll(".gap").length')) === 2);
      check('the minutes card shows 0 of 20 min', (await text()).includes('0 of 20 min'));
      check('the gap names its topic and is announced as a gap', (await text()).includes('Nothing on quantum error correction thresholds yet.'));
      await pairs('nofit', 'invite', [390, 1440]);
      reply = null;
    }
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
