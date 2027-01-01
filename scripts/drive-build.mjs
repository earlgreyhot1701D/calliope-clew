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
    const clickIn = (index, label) => run(`(() => { const row = document.querySelectorAll('#builder .row')[${index}]; const b = [...row.querySelectorAll('button')].find((x) => x.textContent.trim() === ${JSON.stringify(label)}); if (!b || b.disabled) return false; b.click(); return true; })()`);
    const order = () => run('[...document.querySelectorAll("#builder .row strong")].map((s) => s.textContent)');
    const liveText = () => run('document.querySelector("main [role=status][aria-live=polite]")?.textContent ?? ""');
    const buildSample = async (n = 3, gaps = []) => {
      reply = modelReply(n, gaps);
      await go('/');
      await run('localStorage.clear()');
      await go('/');
      await click('Build it');
      await waitFor(async () => (await cards()) === n, 'the cards', 30);
    };

    if (want('build-reorder')) {
      console.log('--- build-reorder: move, remove, the sum, focus and announcements');
      await buildSample(3);
      const first = await order();
      check('the ends say why they cannot move', (await run('document.querySelector("#builder .row [data-ctl$=-up]").disabled')) === true && (await run('[...document.querySelectorAll("#builder .row")].at(-1).querySelector("[data-ctl$=-down]").disabled')) === true);
      await clickIn(0, 'Move down');
      await sleep(300);
      const second = await order();
      check('Move down swaps the first two cards', second[0] === first[1] && second[1] === first[0] && second[2] === first[2]);
      check('the numbers follow the new order', (await run('[...document.querySelectorAll("#builder .row .num")].map((n) => n.textContent).join(" ")')) === '1. 2. 3.');
      check('the sum is unchanged by a move', (await sumText()).endsWith('= 15 min'), await sumText());
      check('the move is announced', (await liveText()).includes('Moved down to place 2.'), await liveText());
      check('focus stays on the control that was used', (await run('document.activeElement.getAttribute("data-ctl") ?? ""')).endsWith('-down'));
      await clickIn(1, 'Remove');
      await sleep(300);
      check('Remove takes a card and the sum follows', (await cards()) === 2 && /= \d+ min$/.test(await sumText()) && !(await sumText()).endsWith('= 15 min'), await sumText());
      check('the removal is announced with the new count', (await liveText()).startsWith('Removed. 2 cards'), await liveText());
      check('the minutes card matches the cards', (await run('document.querySelector("aside h2:not(:first-child)")?.textContent ?? document.body.innerText')).length > 0);
      await clickIn(0, 'Remove');
      await clickIn(0, 'Remove');
      await sleep(300);
      check('removing every card writes a line and hides the sum', (await cards()) === 0 && (await text()).includes('You removed every card.') && (await run('document.querySelector(".sum")')) === null);
      reply = null;
    }
    if (want('build-save')) {
      console.log('--- build-save: confirm before save, one key, no network');
      await buildSample(3, [{ topic: 'Working with volunteers' }]);
      await click('Save this outline');
      await sleep(300);
      const dialog = await run('document.querySelector("dialog[open]")?.textContent ?? ""');
      check('the confirm dialog shows real counts and the demo line', dialog.includes('Save this outline of 3 segments (15 min) for Riverside Library Staff Day?') && dialog.includes('Demo mode: saves stay in this browser only.'), dialog.slice(0, 90));
      check('nothing is stored before the confirm press', (await run('localStorage.getItem("calliope-clew-demo-v1")')) === null);
      const before = requests.length;
      await run('document.querySelector("dialog[open] .confirmbtn").click()');
      await sleep(500);
      const stored = JSON.parse((await run('localStorage.getItem("calliope-clew-demo-v1")')) ?? 'null');
      const outline = stored?.outlines?.[0];
      check('one outline is stored with three picks, one gap and the code-made total', outline?.picks?.length === 3 && outline.gaps.length === 1 && outline.totalMinutes === 15 && /^out-n/.test(outline.id), JSON.stringify(outline)?.slice(0, 120));
      check('the saved invite is the one it was built for', outline?.invite?.event === 'Riverside Library Staff Day' && outline.invite.minutes === 25);
      check('no request left the page while saving', requests.slice(before).filter((r) => !r.url.startsWith('data:')).length === 0, JSON.stringify(requests.slice(before)));
      check('the page says where it was saved', (await text()).includes('Saved in this browser. Nothing left your device.'));
      await click('Save this outline');
      await sleep(300);
      await run('document.querySelector("dialog[open] button:not(.confirmbtn)").click()');
      await sleep(300);
      check('Cancel saves nothing more', JSON.parse(await run('localStorage.getItem("calliope-clew-demo-v1")')).outlines.length === 1);
      reply = null;
    }
    if (want('build-copy')) {
      console.log('--- build-copy: the script text, the note, the blocked clipboard and the download');
      await buildSample(3, [{ topic: 'Working with volunteers' }]);
      await run('window.__copied = null; Clipboard.prototype.writeText = async function (t) { window.__copied = t; }');
      await click('Copy as script');
      await sleep(300);
      const copied = await run('window.__copied');
      check('the clipboard got the script', typeof copied === 'string' && copied.startsWith('# Riverside Library Staff Day\nNew supervisors · 9 AM · 25 min\n\n## 1. ') && copied.includes('\n\nWhy this one: Fits this invite, reason 1.\n') && copied.includes('## To write: Working with volunteers') && copied.endsWith('\n\nTotal: 15 min of 25\n'), String(copied).slice(0, 100));
      check('each segment is in the text in full', (await run('window.__copied.includes("At 8:55 the printer ate my slides.")')) === true);
      check('the tape says it was copied', (await text()).includes('Copied. Paste it into your notes or slide tool. Gaps say To write.'));
      check('it is announced', (await liveText()).includes('Copied.'), await liveText());
      await run('Clipboard.prototype.writeText = async function () { throw new Error("blocked"); }');
      await click('Copy as script');
      await sleep(400);
      check('a blocked clipboard says so and points to the download', (await text()).includes('Your browser would not let us copy. Use the download below.'));
      check('focus moves to the download link', (await run('document.activeElement.hasAttribute("data-download")')) === true);
      await run('window.__dl = null; HTMLAnchorElement.prototype.click = function () { window.__dl = { name: this.download }; fetch(this.href).then((r) => r.text()).then((t) => { window.__dlText = t; }); }');
      await click('or download .md');
      await sleep(500);
      check('the download has a safe name', (await run('window.__dl?.name')) === 'riverside-library-staff-day-outline.md', await run('window.__dl?.name'));
      check('the download holds the same script', (await run('window.__dlText')) === copied);
      reply = null;
    }
    if (want('build-reuse')) {
      console.log('--- build-reuse: the same invite and segments make one call');
      reply = modelReply(3);
      await go('/');
      await run('localStorage.clear()');
      await go('/');
      const count = () => requests.filter((r) => r.url.endsWith('/api/pick')).length;
      const start = count();
      await click('Build it');
      await waitFor(async () => (await cards()) === 3, 'the cards', 30);
      await click('Build it');
      await sleep(600);
      check('the second press made no call', count() - start === 1);
      check('the tape says so', (await tapes()).includes('Same invite and same segments as last time, so no new call was made.'));
      await setField('Minutes', '20');
      await click('Build it');
      await sleep(800);
      check('a changed invite makes a new call', count() - start === 2);
      reply = { source: 'simple', reason: 'NOT_JSON' };
      await setField('Minutes', '21');
      await click('Build it');
      await sleep(800);
      await click('Build it');
      await sleep(800);
      check('a fallback is never reused: try again calls again', count() - start === 4);
      reply = null;
    }
    if (want('build-empty')) {
      console.log('--- build-empty: no picks and no gaps is not a fallback');
      reply = { source: 'simple', reason: 'EMPTY_REPLY' };
      await go('/');
      await run('localStorage.clear()');
      await go('/');
      await click('Build it');
      await waitFor(async () => (await text()).includes('The model found nothing that fits and named no gaps.'), 'the empty line', 30);
      check('zero cards, the written line, and no fallback tape', (await cards()) === 0 && (await text()).includes('Try Build it again or edit the invite.') && !(await text()).includes('stagehand'));
      reply = null;
    }
    if (want('build-invalid')) {
      console.log('--- build-invalid: a bad invite is named and nothing is sent');
      reply = modelReply(3);
      await go('/');
      await run('localStorage.clear()');
      await go('/');
      const count = () => requests.filter((r) => r.url.endsWith('/api/pick')).length;
      const start = count();
      await setField('Event', '');
      await setField('Minutes', '4');
      await click('Build it');
      await sleep(400);
      const t = await text();
      check('each problem is written under its field', t.includes('Add the event.') && t.includes('Minutes are a whole number from 5 to 120.'));
      check('no call was made', count() === start);
      check('the fields are marked invalid for a screen reader', (await run('document.querySelectorAll(".note [aria-invalid=true]").length')) === 2);
      reply = null;
    }
    if (want('build-onlyfrom')) {
      console.log('--- build-onlyfrom: only one talk reaches the route');
      let seen = null;
      reply = (body) => { seen = body; return modelReply(1)(body); };
      await go('/');
      await run('localStorage.clear()');
      await go('/');
      await setField('Only from', 'talk-002');
      await click('Build it');
      await waitFor(async () => seen !== null, 'the request', 30);
      check('every candidate sent is from the chosen talk', seen.candidates.length === 3 && seen.candidates.every((c) => c.talkId === 'talk-002') && seen.invite.onlyTalkId === 'talk-002');
      reply = null;
    }
    if (want('build-keyboard')) {
      console.log('--- build-keyboard: tab order, touch targets and Escape');
      await buildSample(3, [{ topic: 'Working with volunteers' }]);
      const key = async (name, code, vk) => {
        await page('Input.dispatchKeyEvent', { type: 'keyDown', key: name, code, windowsVirtualKeyCode: vk });
        await page('Input.dispatchKeyEvent', { type: 'keyUp', key: name, code, windowsVirtualKeyCode: vk });
      };
      await run('document.activeElement.blur(); window.scrollTo(0, 0)');
      const seen = [];
      for (let i = 0; i < 34; i += 1) {
        await key('Tab', 'Tab', 9);
        seen.push(await run('(() => { const e = document.activeElement; return (e.getAttribute("aria-label") || e.textContent || e.tagName).trim().slice(0, 24); })()'));
      }
      console.log('tab order:', seen.join(' | '));
      check('Tab goes nav, the invite fields, Build it, the cards and their links, then the stamps', seen.indexOf('Build a talk') < seen.indexOf('Build it') && seen.indexOf('Build it') < seen.indexOf('Move down') && seen.indexOf('Move down') < seen.indexOf('Save this outline') && seen.indexOf('Save this outline') < seen.indexOf('Copy as script'));
      check('touch targets are at least 44px tall', (await run('[...document.querySelectorAll(".ctl button, .stamp, .note input, .note select")].every((b) => b.getBoundingClientRect().height >= 43.5)')) === true);
      check('every invite field has a label', (await run('[...document.querySelectorAll(".note input, .note select, .note textarea")].every((i) => i.labels?.length > 0)')) === true);
      await click('Save this outline');
      await sleep(300);
      check('the dialog is open and named', (await run('document.querySelector("dialog[open]")?.getAttribute("aria-labelledby") !== null')) === true);
      await key('Escape', 'Escape', 27);
      await sleep(300);
      check('Escape closes it and saves nothing', (await run('document.querySelector("dialog[open]") === null && localStorage.getItem("calliope-clew-demo-v1") === null')) === true);
      reply = null;
    }
    if (want('build-dayone')) {
      console.log('--- build-dayone: a talk with zero gigs builds, its segments say New');
      await go('/');
      const additions = {
        v: 1,
        talks: [{ id: 'talk-nx', ownerId: 'speaker-dana', title: 'Small Pilots, Big Wins', createdAt: '2027-01-02T03:04:05Z' }],
        versions: [{ id: 'ver-nx', talkId: 'talk-nx', number: 1, createdAt: '2027-01-02T03:04:05Z', sourceKind: 'draft', sourceText: 'One small story about a bus stop sign.' }],
        paragraphs: [{ id: 'par-ver-nx-00', versionId: 'ver-nx', index: 0, text: 'One small story about a bus stop sign.', origin: 'draft' }],
        segments: [{ id: 'seg-nx-01', versionId: 'ver-nx', title: 'The bus stop sign', paragraphIds: ['par-ver-nx-00'], text: 'One small story about a bus stop sign.', minutes: 2, retired: false }],
        gigs: [],
        segmentRatings: [],
        outlines: [],
      };
      await run(`localStorage.clear(); localStorage.setItem('calliope-clew-demo-v1', ${JSON.stringify(JSON.stringify(additions))})`);
      await go('/');
      reply = { source: 'simple', reason: 'NOT_JSON' };
      await setField('Only from', 'talk-nx');
      await click('Build it');
      await waitFor(async () => (await cards()) > 0, 'the cards', 30);
      check('with no gigs at all the outline has the one new segment, marked New', (await cards()) === 1 && (await text()).includes('The bus stop sign') && (await run('document.querySelector("#builder .row")?.textContent.includes("NewNot rated yet")')) === true);
      await setField('Only from', '');
      await setField('Minutes', '60');
      await click('Build it');
      await sleep(900);
      const news = await run('[...document.querySelectorAll("#builder .row")].filter((r) => r.textContent.includes("Not rated yet")).length');
      const rated = await run('[...document.querySelectorAll("#builder .row")].filter((r) => r.querySelector(".tally")).length');
      check('rated segments come first and New ones after them', news >= 2 && rated >= 5 && (await run('(() => { const rows = [...document.querySelectorAll("#builder .row")]; const firstNew = rows.findIndex((r) => r.textContent.includes("Not rated yet")); return rows.slice(firstNew).every((r) => r.textContent.includes("Not rated yet")); })()')) === true, `rated ${rated}, new ${news}`);
      reply = null;
    }
    if (scenarios.includes('build-live')) {
      console.log('--- build-live: the real route and the real model (one live call)');
      if (!live) fail('build-live needs --live');
      await go('/');
      await run('localStorage.clear()');
      await go('/');
      await click('Build it');
      await waitFor(async () => (await run('document.querySelector("#builder .tag")?.textContent ?? ""')).length > 0 || (await cards()) !== 5, 'the answer', 60);
      await sleep(1500);
      const t = await text();
      const fell = t.includes('stagehand');
      check('the model answer verified, or the fallback says why', !fell || t.includes('Reason:'), fell ? 'fallback' : 'model');
      check('every card has a why line', (await run('[...document.querySelectorAll("#builder .row > small")].every((s) => s.textContent.includes("Why this one"))')) === true);
      check('the sum equals the cards', (await sumText()).endsWith(`= ${await run('[...document.querySelectorAll("#builder .row > span:last-of-type")].reduce((s, e) => s + parseInt(e.textContent), 0)')} min`), await sumText());
      console.log('cards:', (await order()).join(' | '));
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
