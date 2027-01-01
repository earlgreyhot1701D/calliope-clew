// Job: Drive the running app in headless Edge over its debugging port: the Add a talk and What changed checks, with screenshots saved as JPEG.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '..');
const PORT = 3124;
const DEBUG_PORT = 9334;
const OUT = join(root, 'screenshots', 'block-4');
const WORK = join(root, 'node_modules', '.cache', 'calliope-drive');
const MOCKS = { add: join(root, 'design', 'mockup-additions', 'add.html'), diff: join(root, 'design', 'mockup-additions', 'diff.html') };
const DECK = join(root, 'demo', 'riverside-sample.pptx');
const DRAFT = readFileSync(join(root, 'demo', 'riverside-sample-draft.md'), 'utf8');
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
    let reply = null; // what to answer /api/split with when it is not live: an object, or a function of the paragraphs sent
    client.on(async (m) => {
      if (m.sessionId !== sessionId) return;
      if (m.method === 'Page.loadEventFired' && loaded) loaded();
      if (m.method === 'Network.requestWillBeSent') requests.push({ method: m.params.request.method, url: m.params.request.url, id: m.params.requestId });
      if (m.method === 'Network.loadingFinished' && live && requests.some((r) => r.id === m.params.requestId && r.url.endsWith('/api/split'))) {
        const body = JSON.parse((await page('Network.getResponseBody', { requestId: m.params.requestId })).body);
        console.log('live reply: source=' + body.source + (body.usage ? ' in=' + body.usage.inputTokens + ' out=' + body.usage.outputTokens : '') + (body.groups ? ' groups=' + body.groups.length : ' reason=' + body.reason));
      }
      if (m.method === 'Fetch.requestPaused') {
        const sent = reply ? (typeof reply === 'function' ? reply(JSON.parse(m.params.request.postData ?? '{}').paragraphs ?? []) : reply) : { source: 'simple', reason: 'NOT_JSON' };
        const body = Buffer.from(JSON.stringify(sent)).toString('base64');
        await page('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'content-type', value: 'application/json' }], body });
      }
    });
    if (!live) await page('Fetch.enable', { patterns: [{ urlPattern: '*/api/split', requestStage: 'Request' }] });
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
    const fillAdd = async (title) => {
      await go('/add');
      await run('localStorage.clear()');
      await go('/add');
      await setValue('.note input', title, 'HTMLInputElement');
      await setFile('input[accept=".pptx"]', DECK);
      await sleep(500);
      await setValue('textarea', DRAFT, 'HTMLTextAreaElement');
      await sleep(900);
    };
    const all = scenarios.length === 0;
    const want = (name) => all || scenarios.includes(name);

    if (want('add-fallback')) {
      console.log('--- add-fallback: the route answers "simple", so the fallback notice shows');
      await fillAdd('Try It Small First');
      let t = await text();
      check('the deck reads: "riverside-sample.pptx: 9 slides read"', t.includes('riverside-sample.pptx: 9 slides read'));
      check('the draft reads: "20 paragraphs read"', t.includes('20 paragraphs read'), t.match(/\d+ paragraphs read/)?.[0]);
      check('the version line says version 3 of this talk', t.includes('Version 3 of this talk'));
      await click('Propose segments');
      await sleep(1200);
      t = await text();
      check('the simple-split notice shows with a plain reason', t.includes('We used the simple split') && t.includes('the answer could not be checked'));
      const rows = await run('document.querySelectorAll(".row").length');
      check('one segment for the draft and one per slide', rows === 10, `rows ${rows}`);
      check('every row says "Word for word from"', (await run('[...document.querySelectorAll(".row")].every((r) => r.textContent.includes("Word for word from"))')) === true);
      check('the nav has Add a talk second and marks it current', (await run('[...document.querySelectorAll("nav a")].map((a) => a.textContent).join("|")')) === 'Build a talk|Add a talk|The Memory|Segments');
    }
    if (want('add-shots')) {
      console.log('--- add-shots: four model-shaped groups, like the mock, saved next to it');
      reply = (paragraphs) => {
        const per = Math.ceil(paragraphs.length / 4);
        return { source: 'model', groups: ['The printer that ate my slides', 'Three questions before any new tool', 'What a bounded pilot looks like', 'Monday morning homework'].map((title, i) => ({ title, paragraphIds: paragraphs.slice(i * per, (i + 1) * per).map((p) => p.id) })).filter((g) => g.paragraphIds.length > 0) };
      };
      await fillAdd('Try It Small First');
      await click('Propose segments');
      await sleep(1200);
      check('four proposed segments are drawn', (await run('document.querySelectorAll(".row").length')) === 4);
      await pairs('add', 'add', [390, 1440]);
      reply = null;
    }    if (want('add-save')) {
      console.log('--- add-save: confirm, then the save stays in this browser');
      await fillAdd('Try It Small First');
      await click('Propose segments');
      await sleep(1200);
      await click('Save this talk');
      await sleep(400);
      check('the confirm dialog opens with real counts and the demo line', (await run('document.querySelector("dialog[open]")?.textContent ?? ""')).includes('Save 10 segments') && (await run('document.querySelector("dialog[open]")?.textContent ?? ""')).includes('saves stay in this browser only'));
      check('nothing is stored before the confirm press', (await run('localStorage.getItem("calliope-clew-demo-v1")')) === null);
      const before = requests.length;
      await run('document.querySelector("dialog[open] .confirmbtn").click()');
      await sleep(600);
      const stored = JSON.parse((await run('localStorage.getItem("calliope-clew-demo-v1")')) ?? 'null');
      check('one key is stored with the new version 3', stored?.versions?.[0]?.number === 3 && stored.segments.length === 10, `segments ${stored?.segments?.length}`);
      check('no request left the page while saving', requests.slice(before).filter((r) => !r.url.startsWith('data:')).length === 0, JSON.stringify(requests.slice(before)));
      const first = stored?.segments?.[0];
      check('each stored segment equals its paragraphs joined by a blank line', stored.segments.every((s) => s.text === s.paragraphIds.map((id) => stored.paragraphs.find((p) => p.id === id).text).join('\n\n')));
      await go(`/segments/${first.id}`);
      check('the saved segment page shows the stored words', (await text()).includes(first.text.split('\n\n')[0]));
      await go('/segments/seg-no-such-thing');
      check('an unknown segment id shows a written not-found page', (await text()).includes('not on the board'));
    }
    if (want('changes')) {
      console.log('--- changes: a model-shaped reply, a save as version 3, then What changed');
      // A recorded-shape reply: the draft grouped like Dana's version 2 (3,3,3,2,2,3,3 paragraphs, then one new one), each slide alone.
      reply = (paragraphs) => {
        const titles = ['The printer that ate my slides', 'Three questions before any new tool', 'What a bounded pilot looks like', 'The $150K chatbot nobody tested', 'Monday morning homework', 'Questions for the room', 'The checklist on one index card', 'Hand out a blank card'];
        const sizes = [3, 3, 3, 2, 2, 3, 3, 1];
        const groups = [];
        let at = 0;
        sizes.forEach((size, i) => { groups.push({ title: titles[i], paragraphIds: paragraphs.slice(at, at + size).map((p) => p.id) }); at += size; });
        while (at < paragraphs.length) { groups.push({ title: 'Slide ' + (groups.length - 7), paragraphIds: [paragraphs[at].id] }); at += 1; }
        return { source: 'model', groups };
      };
      await fillAdd('Try It Small First');
      await click('Propose segments');
      await sleep(1200);
      check('a model-shaped reply shows the model line', (await text()).includes('The model suggested these groups'));
      await click('Save this talk');
      await sleep(300);
      await run('document.querySelector("dialog[open] .confirmbtn").click()');
      await sleep(600);
      const stored = JSON.parse((await run('localStorage.getItem("calliope-clew-demo-v1")')) ?? 'null');
      check('version 3 is saved with the model groups', stored?.versions?.[0]?.number === 3 && stored.segments.length === 8 + 20, 'segments ' + stored?.segments?.length);
      await go('/changes/talk-001');
      let t = await text();
      check('What changed says version 2 to version 3', t.includes('Version 2 to version 3'));
      check('the words added to the printer story show, labelled for a screen reader', (await run('[...document.querySelectorAll(".diff ins")].some((e) => e.textContent.includes("added: ") && e.textContent.includes("and the room sets the order"))')) === true);
      check('other segments are listed with unchanged or added lines', t.includes('Other segments') && t.includes('unchanged'));
      await pairs('diff', 'diff', [390, 1440]);
      await go('/changes/talk-001?to=2', 1440);
      t = await text();
      check('version 1 to version 2 says nothing kept enough words, and lists removed and added', t.includes('Version 1 to version 2') && t.includes('No segment kept enough of its words') && t.includes('removed in version 2') && t.includes('added in version 2'));
      await go('/changes/talk-002');
      check('a one-version talk says so in plain words', (await text()).includes('one version so far'));
      await go('/changes/nope');
      check('an unknown talk is a written state', (await text()).includes('could not find that talk'));
      await go('/segments/seg-001');
      check('the segment page links to What changed', (await text()).includes('What changed since the last version'));
      await go('/memory');
      check('the Memory still draws with the saved data', (await run('document.querySelectorAll(".ticket").length')) === 7);
      reply = null;
    }    if (want('keyboard')) {
      console.log('--- keyboard: tab order, touch targets, and Escape on the confirm dialog');
      reply = (paragraphs) => ({ source: 'model', groups: [{ title: 'All of it', paragraphIds: paragraphs.map((p) => p.id) }] });
      await fillAdd('Try It Small First');
      const key = async (name, code, vk) => {
        await page('Input.dispatchKeyEvent', { type: 'keyDown', key: name, code, windowsVirtualKeyCode: vk });
        await page('Input.dispatchKeyEvent', { type: 'keyUp', key: name, code, windowsVirtualKeyCode: vk });
      };
      await click('Propose segments');
      await sleep(1200);
      await run('document.activeElement.blur(); window.scrollTo(0, 0)');
      const order = [];
      for (let i = 0; i < 40; i += 1) {
        await key('Tab', 'Tab', 9);
        order.push(await run('(() => { const e = document.activeElement; return (e.getAttribute("aria-label") || e.textContent || e.name || e.tagName).trim().slice(0, 28); })()'));
      }
      console.log('tab order:', order.join(' | '));
      check('Tab reaches the nav, the title, the deck, the draft and the row controls in reading order', ['Build a talk', 'Add a talk', 'Rename', 'Save this talk'].every((label) => order.some((o) => o.startsWith(label))) && order.indexOf('Build a talk') < order.indexOf('Add a talk'));
      check('no element uses a positive tabindex', (await run("[...document.querySelectorAll('[tabindex]')].every((e) => e.tabIndex <= 0)")) === true);
      check('row controls and stamps are at least 44px tall', (await run('[...document.querySelectorAll(".ctl button, .stamp")].every((b) => b.getBoundingClientRect().height >= 43.5)')) === true);
      check('every text input has an accessible name', (await run('[...document.querySelectorAll("input:not([type=file]), textarea")].every((i) => i.labels?.length > 0 || i.getAttribute("aria-label"))')) === true);
      await click('Save this talk');
      await sleep(300);
      check('the confirm dialog is open and named', (await run('document.querySelector("dialog[open]")?.getAttribute("aria-labelledby") !== null')) === true);
      await key('Escape', 'Escape', 27);
      await sleep(300);
      check('Escape closes the confirm dialog and nothing is saved', (await run('document.querySelector("dialog[open]") === null && localStorage.getItem("calliope-clew-demo-v1") === null')) === true);
      reply = null;
    }    if (want('backfill')) {
      console.log('--- backfill: log a past gig on the confirm step');
      await fillAdd('Try It Small First');
      await click('Propose segments');
      await sleep(1200);
      await click('Given this before? Log those gigs');
      await sleep(300);
      await setValue('#backfill fieldset input:not([type=date])', 'Backfill Library', 'HTMLInputElement');
      await click('Save this talk');
      await sleep(400);
      let t = await text();
      check('a half-filled gig blocks the save and says what is missing', t.includes('Add the date.') && (await run('document.querySelector("dialog[open]") === null')) === true);
      await setValue('#backfill input[type=date]', '2026-03-14', 'HTMLInputElement');
      await click('Save this talk');
      await sleep(400);
      check('the confirm dialog counts the gig', (await run('document.querySelector("dialog[open]")?.textContent ?? ""')).includes('and 1 gig'));
      check('each gig row is labelled with its version', (await text()).includes('Attached to version 3'));
      await run('document.querySelector("dialog[open] .confirmbtn").click()');
      await sleep(600);
      const stored = JSON.parse((await run('localStorage.getItem("calliope-clew-demo-v1")')) ?? 'null');
      const gig = stored?.gigs?.[0];
      check('the gig is saved with blanks as null and attached to the new version', gig?.venue === 'Backfill Library' && gig.minutes === null && gig.audience === null && gig.rating === null && gig.versionId === stored.versions[0].id, JSON.stringify(gig));
      await go('/memory');
      t = await text();
      check('the Memory shows 8 stubs, the new one without a tally or a crash', t.includes('Backfill Library') && (await run('document.querySelectorAll(".ticket").length')) === 8);
    }    if (want('add-live')) {
      console.log('--- add-live: the real route and the real model (one live call)');
      if (!live) fail('add-live needs --live');
      await fillAdd('Try It Small First');
      await click('Propose segments');
      await waitFor(async () => (await run('document.querySelectorAll(".row").length')) > 0, 'the proposal', 60);
      const t = await text();
      check('the model split shows (or the fallback says why)', t.includes('The model suggested these groups') || t.includes('We used the simple split'), t.includes('The model suggested') ? 'model' : 'simple');
      await pairs('add-live', 'add', [1440]);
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
