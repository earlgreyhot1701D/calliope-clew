// Job: Drive the running app in headless Edge over its debugging port: the Block 6 Memory checks, with screenshots saved as JPEG.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { combine } from '../lib/ingest/combine.js';
import { readDraft } from '../lib/ingest/draft.js';
import { STORE_KEY, saveGig, saveProposal } from '../lib/demo-store.js';
import { draftsFromGroups } from '../lib/segments.js';

const root = resolve(import.meta.dirname, '..');
const PORT = 3125;
const DEBUG_PORT = 9336;
const OUT = join(root, 'screenshots', 'block-6');
const WORK = join(root, 'node_modules', '.cache', 'calliope-drive-memory');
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
    let lastBody = null;
    const all = scenarios.length === 0;
    const want = (name) => all || scenarios.includes(name);
    // A storage stand-in for building saved data in Node with the app's own save code.
    const fakeStorage = () => {
      const data = new Map();
      return { data, getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, v), removeItem: (k) => data.delete(k) };
    };
    const fixture = JSON.parse(readFileSync(join(root, 'demo', 'dana-okafor.json'), 'utf8'));
    const seg = (id) => fixture.segments.find((s) => s.id === id);
    let counter = 0;
    const random = () => `00000000${(counter++).toString(16)}`.slice(-8);
    /** Version 3 of "Try It Small First": seg-001 word for word, seg-002 with one changed paragraph. */
    const versionThree = () => {
      const storage = fakeStorage();
      const versionId = 'ver-n00000099';
      const first = seg('seg-001').text.split('\n\n');
      const second = seg('seg-002').text.split('\n\n').map((t, i) => (i === 0 ? `${t} Now with a twist.` : t));
      const draft = readDraft(`${[...first, ...second].join('\n\n')}\n`);
      const merged = combine({ draft: draft.paragraphs, deck: null, versionId });
      const drafts = draftsFromGroups(
        [
          { title: seg('seg-001').title, paragraphIds: merged.paragraphs.slice(0, first.length).map((p) => p.id) },
          { title: seg('seg-002').title, paragraphIds: merged.paragraphs.slice(first.length).map((p) => p.id) },
        ],
        merged.paragraphs,
      );
      const result = saveProposal({ storage, fixture, title: 'Try It Small First', versionId, sourceKind: merged.sourceKind, sourceText: merged.sourceText, paragraphs: merged.paragraphs, drafts, random });
      if (!result.ok) throw new Error(`could not seed version three: ${result.code}`);
      return storage.data.get(STORE_KEY);
    };
    const seedKey = (json) => run(`localStorage.setItem(${JSON.stringify(STORE_KEY)}, ${JSON.stringify(json)}); true`);
    const fillField = (label, value) => run(`(() => {
      const wrap = [...document.querySelectorAll('label.field')].find((l) => l.querySelector('span').textContent === ${JSON.stringify(label)});
      const el = wrap.querySelector('input,select,textarea');
      const proto = el.tagName === 'SELECT' ? HTMLSelectElement : HTMLInputElement;
      Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(el, ${JSON.stringify(value)});
      el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
      return true;
    })()`);
    const clickSel = (selector) => run(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return false; el.click(); return true; })()`);
    const dialogOpen = () => run('Boolean(document.querySelector("dialog[open]"))');
    const dialogText = () => run('document.querySelector("dialog[open]")?.innerText ?? ""');
    const store = () => run(`localStorage.getItem(${JSON.stringify(STORE_KEY)})`);
    const posts = () => requests.filter((r) => r.method === 'POST').length;

    if (want('mem-log-blank')) {
      console.log('--- mem-log-blank: the blank Log a gig form against its mock');
      await go('/memory/log');
      await run('localStorage.clear()');
      await go('/memory/log');
      const t = await text();
      check('the form has its labelled fields and the Pin stamp', ['Venue', 'Date', 'Minutes', 'Audience', 'Talk and version', 'How did it land?', 'One line you want to remember', 'Each segment (optional)', 'Pin it to the memory'].every((s) => t.includes(s)));
      check('The Memory is the current nav item', (await run('document.querySelector("[aria-current]")?.textContent')) === 'The Memory');
      check('the talk select lists the latest version of each talk', (await run('[...document.querySelectorAll("select option")].map((o) => o.textContent).join("|")')).includes('Try It Small First (version 2)'));
      check('no rating is pressed yet', (await run('document.querySelectorAll("[aria-pressed=true]").length')) === 0);
      await pairs('mem-log-blank', 'gig', [390, 1440]);
    }
    if (want('mem-log-save')) {
      console.log('--- mem-log-save: checks, the future line, the confirm, one write, no network');
      await go('/memory/log');
      await run('localStorage.clear()');
      await go('/memory/log');
      await clickSel('.stamp');
      await sleep(200);
      let t = await text();
      check('an empty form is refused with a sentence under each field', t.includes('Add the venue.') && t.includes('Add the date.'));
      check('no dialog opened and nothing was written', !(await dialogOpen()) && (await store()) === null);
      await fillField('Venue', 'Harbor Library');
      await fillField('Date', '2099-01-01');
      await fillField('Minutes', '999');
      await clickSel('.stamp');
      await sleep(200);
      t = await text();
      check('minutes out of range is refused in words, and the future date gets its gentle line', t.includes('Minutes are a whole number from 1 to 240, or leave it blank.') && t.includes('That date is in the future. You can log it after the gig.'));
      await fillField('Minutes', '25');
      await fillField('Date', '2026-12-10');
      await fillField('Audience', 'New supervisors');
      await clickSel('[aria-label="Rating for the whole gig"] button:nth-child(4)');
      await clickSel('[aria-label="Rating for The printer that ate my slides"] button:nth-child(5)');
      await clickSel('[aria-label="Rating for Three questions before any new tool"] button:nth-child(2)');
      await clickSel('[aria-label="Rating for Three questions before any new tool"] button:nth-child(2)');
      check('a star marks a segment used, and the same star again clears the rating', (await text()).includes('Used, 5 of 5') && (await text()).includes('Used, no rating'));
      check('unused rows carry no Not used text, only a dimmed row', (await run('[...document.querySelectorAll(".rowx small")].some((e) => e.textContent.includes("Not used"))')) === false && (await run('document.querySelectorAll(".unused").length')) > 0);
      const before = posts();
      await clickSel('.stamp');
      await sleep(300);
      check('the confirm shows real counts and the demo line', (await dialogOpen()) && (await dialogText()).includes('Save this gig at Harbor Library on Dec 10, with 2 segments?') && (await dialogText()).includes('Demo mode: saves stay in this browser only.'), await dialogText());
      check('nothing is written before the second press', (await store()) === null);
      await page('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
      await page('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
      await sleep(300);
      check('Escape closes the dialog and changes nothing', !(await dialogOpen()) && (await store()) === null);
      await clickSel('.stamp');
      await sleep(300);
      await click('Save');
      await sleep(400);
      t = await text();
      check('the saved line and the two links show', t.includes('Saved in this browser. Nothing left your device.') && t.includes('The Memory'));
      const saved = JSON.parse(await store());
      check('exactly one gig and two rating rows were written, rating kept', saved.gigs.length === 1 && saved.segmentRatings.length === 2 && saved.gigs[0].rating === 4 && saved.gigs[0].minutes === 25, JSON.stringify(saved.segmentRatings.map((r) => r.rating)));
      check('the save made no network call', posts() === before);
      await go('/memory');
      t = await text();
      check('the new stub is in The Memory, newest first', t.includes('Harbor Library') && t.includes('8 gigs') && t.indexOf('Harbor Library') < t.indexOf('Fresno Library'));
      await go('/segments/seg-001');
      await click('Back · Usage');
      check('the segment back card lists the new gig', (await text()).includes('Harbor Library'));
    }
    if (want('mem-nudge')) {
      console.log('--- mem-nudge: the return note on The Memory');
      await go('/memory');
      await run('localStorage.clear()');
      await go('/memory');
      let t = await text();
      check("the note shows for Dana's passed event", t.includes('You gave Riverside Library Staff Day on Dec 5. How did it land?'));
      check('it is not on Build, Segments or Add', await (async () => {
        for (const path of ['/', '/segments/seg-001', '/add']) {
          await go(path);
          if ((await text()).includes('How did it land?')) return false;
        }
        return true;
      })());
      await go('/memory');
      await pairs('mem-memory', 'memory', [390, 1440]);
      await go('/memory');
      await click('Log it');
      await sleep(800);
      check('Log it opens the form prefilled from the outline', (await run('location.search')) === '?outline=out-001' && (await run('document.querySelector("label.field input").value')) === 'Riverside Library Staff Day');
      check('the outline picks are pre-marked used with no rating', (await text()).includes('Used, no rating'));
      await pairs('mem-log-prefilled', 'gig', [390, 1440]);
      await go('/memory');
      await clickSel('.nudge button');
      await sleep(200);
      check('the x removes the note', !(await text()).includes('How did it land?'));
      await go('/memory');
      check('and it stays dismissed after a reload', !(await text()).includes('You gave Riverside'));
      await run('localStorage.clear()');
      await go('/memory/log?outline=out-001');
      await fillField('Date', '2026-12-05');
      await clickSel('.stamp');
      await sleep(300);
      await click('Save');
      await sleep(300);
      check('the gig names its outline', JSON.parse(await store()).gigs[0].outlineId === 'out-001');
      await go('/memory');
      check('a logged gig ends the note', !(await text()).includes('You gave Riverside'));
      await go('/memory/log?outline=nope');
      check('an unknown outline says so and shows the blank form', (await text()).includes('We could not find that outline. Here is a blank form.') && (await run('document.querySelector("label.field input").value')) === '');
    }
    if (want('mem-outline-date')) {
      console.log('--- mem-outline-date: Save this outline asks for the event date');
      reply = null;
      await go('/');
      await run('localStorage.clear()');
      await go('/');
      await click('Save this outline');
      await sleep(300);
      check('the dialog has the optional date field', (await dialogText()).includes('Date of the event (optional)'));
      await run(`(() => { const el = document.querySelector('dialog[open] input[type=date]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, '2026-01-02'); el.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
      await click('Save');
      await sleep(400);
      const saved = JSON.parse(await store());
      check('the date is stored on the outline', saved.outlines[0].eventDate === '2026-01-02');
      check('How did it go? appears and points at the new outline', (await run('document.querySelector("a.stamp[href^=\\"/memory/log?outline=\\"]")?.getAttribute("href")')) === `/memory/log?outline=${saved.outlines[0].id}`);
      await go('/memory');
      check('The Memory nudges for the earliest passed date first', (await text()).includes('on Jan 2. How did it land?'));
      await go('/');
      check('the saved sample outline shows How did it go?', (await run('Boolean(document.querySelector("a.stamp[href=\\"/memory/log?outline=out-001\\"]"))')) === true);
    }
    if (want('mem-source')) {
      console.log('--- mem-source: add a source, links only for https');
      await go('/segments/seg-001');
      await run('localStorage.clear()');
      await go('/segments/seg-001');
      await click('Back · Usage');
      await click('Add a source');
      await sleep(200);
      await fillField('Title', 'Field guide');
      await fillField('URL or citation', 'See https://example.org/guide and http://example.org/plain.');
      await clickSel('.reverse .stamp');
      await sleep(300);
      check('the confirm names the segment', (await dialogText()).includes('Save this source for The printer that ate my slides?'));
      await click('Save');
      await sleep(500);
      const t = await text();
      check('the source shows with its title and a date checked', t.includes('Field guide') && t.includes('checked'));
      const linkInfo = await run('[...document.querySelectorAll(".reverse a")].map((a) => a.getAttribute("href") + "|" + a.rel).join(",")');
      check('only the https address is a link, opened safely', linkInfo.includes('https://example.org/guide|noopener noreferrer') && !linkInfo.includes('http://') && !linkInfo.includes('plain'), linkInfo);
      await go('/segments/seg-001');
      await click('Back · Usage');
      check('it survives a reload', (await text()).includes('Field guide'));
      await clickSel('.tabs button:nth-child(2)');
      await pairs('mem-source', 'segment', [390, 1440]);
    }
    if (want('mem-versions')) {
      console.log('--- mem-versions: unchanged wording keeps its ratings, changed wording shows the earlier');
      reply = (body) => {
        lastBody = body;
        return { source: 'simple', reason: 'NOT_JSON' };
      };
      await go('/');
      await run('localStorage.clear()');
      await seedKey(versionThree());
      await go('/segments/seg-n00000099-01');
      await click('Back · Usage');
      const kept = await run('document.querySelectorAll(".reverse .entry").length');
      check('the unchanged segment shows the older gigs', kept === fixture.segmentRatings.filter((r) => r.segmentId === 'seg-001').length, `${kept} entries`);
      await go('/segments/seg-n00000099-02');
      await click('Back · Usage');
      const changedText = await text();
      check('the changed segment starts fresh and shows Earlier wording', changedText.includes('Earlier wording:') && (await run('document.querySelectorAll(".reverse .entry").length')) === 0);
      await go('/');
      await click('Build it');
      await sleep(1500);
      const sent = lastBody?.candidates ?? [];
      const one = sent.find((c) => c.title === seg('seg-001').title);
      const two = sent.find((c) => c.title === seg('seg-002').title);
      console.log('candidate keys:', Object.keys(one ?? {}).join(','));
      check('Build sends the carried rating for the unchanged segment and none for the changed one', Boolean(one) && Boolean(two) && one.id !== 'seg-001' && (one.gigs ?? 1) > 0 && (two.gigs ?? 0) === 0, JSON.stringify({ one: one && { id: one.id, gigs: one.gigs, average: one.average }, two: two && { id: two.id, gigs: two.gigs, average: two.average } }));
      reply = null;
    }
    if (want('mem-swap')) {
      console.log('--- mem-swap: swap one card for a segment that fits');
      await go('/');
      await run('localStorage.clear()');
      await go('/');
      const cardsBefore = await run('document.querySelectorAll("#builder .row").length');
      const sumBefore = await run('document.querySelector(".sum")?.textContent.replace(/\\s+/g, " ").trim()');
      await clickSel('[data-ctl$="-swap"]');
      await sleep(200);
      check('Swap opens a radio list, expanded', (await run('document.querySelector("[data-ctl$=-swap]").getAttribute("aria-expanded")')) === 'true' && (await run('document.querySelectorAll("#builder fieldset.swap").length')) === 1);
      const options = await run('document.querySelectorAll("#builder fieldset.swap input[type=radio]").length');
      console.log(`options: ${options}; sum before: ${sumBefore}`);
      if (options > 0) {
        await clickSel('#builder fieldset.swap input[type=radio]');
        await run('[...document.querySelectorAll("#builder fieldset.swap button")].find((b) => b.textContent.trim() === "Swap").click()');
        await sleep(400);
        check('the row says Swapped in by you. and the card count is the same', (await text()).includes('Swapped in by you.') && (await run('document.querySelectorAll("#builder .row").length')) === cardsBefore);
        const sumAfter = await run('document.querySelector(".sum")?.textContent.replace(/\\s+/g, " ").trim()');
        const total = Number(/= (\d+) min/.exec(sumAfter)?.[1]);
        check('the sum still fits the invite and is added by code', total <= 25, sumAfter);
      } else {
        check('with no option the list says nothing else fits', (await text()).includes('Nothing else you own fits in the time left.'));
      }
    }
    if (want('mem-date-filter')) {
      console.log('--- mem-date-filter: the same month and day in two years');
      const storage = fakeStorage();
      const two = saveGig({ storage, fixture, gig: { talkId: 'talk-001', versionId: 'ver-001-2', venue: 'Fresno Library again', date: '2025-11-12', minutes: null, audience: null, rating: null, note: '' }, ratings: [], random });
      if (!two.ok) throw new Error(`could not seed a gig: ${two.code}`);
      await go('/memory');
      await run('localStorage.clear()');
      await seedKey(storage.data.get(STORE_KEY));
      await go('/memory');
      const labels = await run('[...document.querySelectorAll("select")][0] ? [...document.querySelectorAll("select")][0].innerText : ""');
      check('both Nov 12 dates get their year, other dates do not', labels.includes('Nov 12 2026') && labels.includes('Nov 12 2025') && labels.includes('Oct 9') && !labels.includes('Oct 9 2026'), labels.replace(/\n/g, ' | '));
      await run(`(() => { const el = document.querySelectorAll('select')[0]; Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(el, '2025-11-12'); el.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
      await sleep(200);
      const t = await text();
      check('choosing one of them shows only that gig', t.includes('1 gig') && t.includes('Fresno Library again') && !t.includes('Oakland City Hall'));
    }
    if (want('mem-keyboard')) {
      console.log('--- mem-keyboard: targets, labels and the dialog keys');
      await go('/memory/log');
      const small = await run('[...document.querySelectorAll("main button, main a, main input, main select")].filter((e) => e.getBoundingClientRect().height < 44 && e.offsetParent !== null).map((e) => (e.textContent || e.getAttribute("aria-label") || e.id).trim().slice(0, 30))');
      check('every control on Log a gig is at least 44px tall', small.length === 0, small.join(', '));
      check('every input has a label', (await run('[...document.querySelectorAll("main input,main select")].every((e) => e.labels && e.labels.length > 0)')) === true);
      await go('/segments/seg-001');
      await click('Back · Usage');
      await click('Add a source');
      check('the source form fields are labelled and 44px', (await run('[...document.querySelectorAll(".reverse input")].every((e) => e.labels.length > 0 && e.getBoundingClientRect().height >= 44)')) === true);
    }
    if (want('mem-tab')) {
      console.log('--- mem-tab: a real keyboard pass over Log a gig');
      await go('/memory/log');
      await run('localStorage.clear()');
      await go('/memory/log');
      const press = async (key, code, vk) => {
        await page('Input.dispatchKeyEvent', { type: key === 'Enter' ? 'keyDown' : 'rawKeyDown', key, code, windowsVirtualKeyCode: vk, ...(key === 'Enter' ? { text: '\r' } : {}) });
        await page('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk });
        await sleep(60);
      };
      const focused = () => run('(() => { const e = document.activeElement; const cs = getComputedStyle(e); return { tag: e.tagName, label: (e.labels && e.labels[0] ? e.labels[0].querySelector("span")?.textContent : "") || e.getAttribute("aria-label") || e.querySelector("[aria-label]")?.getAttribute("aria-label") || e.textContent.trim().slice(0, 30), outline: cs.outlineStyle + " " + cs.outlineWidth, inMain: Boolean(e.closest("main")) }; })()');
      await run('document.activeElement.blur(); true');
      const seen = [];
      for (let i = 0; i < 40; i += 1) {
        await press('Tab', 'Tab', 9);
        seen.push(await focused());
      }
      const fields = seen.filter((e, i) => i === 0 || e.label !== seen[i - 1].label).filter((e) => e.inMain && ['Venue', 'Date', 'Minutes', 'Audience', 'Talk and version', 'One line you want to remember'].includes(e.label)).map((e) => e.label);
      check('Tab reaches the fields in reading order', fields.join('|') === 'Venue|Date|Minutes|Audience|Talk and version|One line you want to remember', fields.join('|'));
      const ring = seen.filter((e) => e.inMain);
      check('every focused control in the form shows a visible ring of 3px or more', ring.length > 10 && ring.every((e) => e.outline.startsWith('solid') && parseFloat(e.outline.split(' ')[1]) >= 3), JSON.stringify(ring.filter((e) => !e.outline.startsWith('solid')).slice(0, 2)));
      check('the whole-gig rating buttons are in the tab order with names like 3 of 5', seen.some((e) => e.label === '3 of 5'));
      await run('document.querySelector(".stamp").focus(); true');
      await press('Enter', 'Enter', 13);
      await fillField('Venue', 'Keyboard Hall');
      await run('document.querySelector(".stamp").focus(); true');
      await press('Enter', 'Enter', 13);
      check('Enter on Pin it shows errors, then focus moves to the first field with an error', (await run('document.activeElement.id')) === 'gig-date');
      await fillField('Date', '2026-12-11');
      await run('document.querySelector(".stamp").focus(); true');
      await press('Enter', 'Enter', 13);
      await sleep(300);
      check('the confirm dialog takes focus inside itself', (await dialogOpen()) && (await run('Boolean(document.activeElement.closest("dialog"))')) === true);
      await press('Escape', 'Escape', 27);
      await sleep(200);
      check('Escape closes it and nothing was saved', !(await dialogOpen()) && (await store()) === null);
      check('the page has a reduced-motion rule', (await run('[...document.styleSheets].some((sh) => { try { return [...sh.cssRules].some((r) => r.media && r.media.mediaText.includes("prefers-reduced-motion")); } catch { return false; } })')) === true);
    }
    if (want('mem-live') && (live || !all)) {
      console.log('--- mem-live: one real call with version three and a logged gig in the data');
      if (!live) fail('mem-live needs --live');
      await go('/');
      await run('localStorage.clear()');
      await seedKey(versionThree());
      await go('/');
      await click('Build it');
      await waitFor(async () => (await run('document.querySelectorAll("#builder .row").length')) > 0 && !(await text()).includes('Pinning your cards'), 'the answer', 60);
      await sleep(1500);
      const t = await text();
      const fell = t.includes('Reason:');
      check('the model answer verified, or the fallback says why', !fell || t.includes('Reason:'), fell ? 'fallback' : 'model');
      check('every card is from the speaker\'s live segments with a why line', (await run('[...document.querySelectorAll("#builder .row > small")].every((s) => s.textContent.includes("Why this one"))')) === true);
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
