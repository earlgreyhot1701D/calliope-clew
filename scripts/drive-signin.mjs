// Job: Drive the deployed preview in headless Edge: sign in through the page, save through our routes, one live pick as a second speaker, the Data API boundary, and screenshots.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { randomBytes } from 'node:crypto';
import { createClient } from '@aws-amplifygen3/backend-client-js';
import { buildCandidates } from '../lib/candidates.js';
import { combine } from '../lib/ingest/combine.js';
import { readDraft } from '../lib/ingest/draft.js';
import { draftsFromGroups } from '../lib/segments.js';

const root = resolve(import.meta.dirname, '..');
const PORT = 3125;
const DEBUG_PORT = 9338;
const OUT = join(root, 'screenshots', 'block-7');
const WORK = join(root, 'node_modules', '.cache', 'calliope-drive-signin');
const MOCKS = {
  gig: { file: join(root, 'design', 'mockup-additions', 'gig.html'), hash: '' },
  memory: { file: join(root, 'design', 'studio-mockup', 'CalliopeClewStudio.html'), hash: '#memory' },
  segment: { file: join(root, 'design', 'studio-mockup', 'CalliopeClewStudio.html'), hash: '#segment0' },
  build: { file: join(root, 'design', 'studio-mockup', 'CalliopeClewStudio.html'), hash: '#build' },
};
const args = process.argv.slice(2);
// Against the deployed preview. --csp fakes every /api/pick reply and skips the forged-IP picks, so a CSP pass costs no model call.
const cspMode = args.includes('--csp');
const live = !cspMode;
const BASE = (args.find((a) => a.startsWith('--url='))?.slice('--url='.length) ?? '').replace(/\/$/, '');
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
  if (!/^https:\/\//.test(BASE)) fail('drive-signin needs --url=<the preview Visit URL from the CLI>.');
  rmSync(WORK, { recursive: true, force: true });
  mkdirSync(WORK, { recursive: true });
  mkdirSync(OUT, { recursive: true });
  const server = null;
  const browser = spawn(edge, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--remote-allow-origins=*', `--remote-debugging-port=${DEBUG_PORT}`, `--user-data-dir=${join(WORK, 'profile')}`, 'about:blank'], { stdio: 'ignore' });
  const results = [];
  const check = (name, ok, detail = '') => {
    results.push({ name, ok });
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
  };
  try {
    await waitFor(async () => (await fetch(`${BASE}/`, { signal: AbortSignal.timeout(5000) })).ok, 'the preview');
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
    const dana = JSON.parse(readFileSync(join(root, 'demo', 'dana-okafor.json'), 'utf8'));
    const fillField = (label, value) => run(`(() => {
      const wrap = [...document.querySelectorAll('label.field')].find((l) => l.querySelector('span').textContent === ${JSON.stringify(label)});
      const el = wrap.querySelector('input,select,textarea');
      const proto = el.tagName === 'SELECT' ? HTMLSelectElement : HTMLInputElement;
      Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(el, ${JSON.stringify(value)});
      el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
      return true;
    })()`);
    const clickSel = (selector) => run(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return false; el.click(); return true; })()`);
    const cfgFile = args.find((a) => a.startsWith('--backend-file='))?.slice('--backend-file='.length);
    if (!cfgFile) fail('drive-signin needs --backend-file=<json with url and key> and --url=<Visit URL>.');
    const cfg = JSON.parse(readFileSync(cfgFile, 'utf8'));
    const lines = [];
    const note = (line) => {
      lines.push(line);
      console.log(line);
    };
    // One throwaway password for this run, in memory only: never printed, logged or written.
    const password = randomBytes(18).toString('base64url');
    const speakers = [];
    async function makeSpeaker(tag) {
      const email = `check-preview-${tag.toLowerCase()}-${Date.now()}@example.com`;
      const client = createClient(cfg.url, cfg.key);
      const up = await client.auth.signUp.email({ email, password, name: `Speaker ${tag}` });
      if (up.error) throw new Error(`sign-up ${tag} ${up.error.code ?? up.error.status}`);
      if (!up.data?.session) {
        const inn = await client.auth.signIn.email({ email, password });
        if (inn.error) throw new Error(`sign-in ${tag} ${inn.error.code ?? inn.error.status}`);
      }
      const who = { tag, email, name: `Speaker ${tag}`, client };
      speakers.push(who);
      note(`test user: ${email}`);
      return who;
    }
    const talkBody = (title, text) => {
      const versionId = `ver-n${randomBytes(4).toString('hex')}`;
      const draft = readDraft(text);
      const merged = combine({ draft: draft.paragraphs, deck: null, versionId });
      const half = Math.max(1, Math.floor(merged.paragraphs.length / 2));
      const drafts = draftsFromGroups([{ title: `${title} opening`, paragraphIds: merged.paragraphs.slice(0, half).map((p) => p.id) }, { title: `${title} close`, paragraphIds: merged.paragraphs.slice(half).map((p) => p.id) }], merged.paragraphs);
      return { title, versionId, sourceKind: merged.sourceKind, sourceText: merged.sourceText, paragraphs: merged.paragraphs, drafts, gigs: [] };
    };
    const inPage = (path, method, body) => run(`fetch(${JSON.stringify(path)}, { method: ${JSON.stringify(method)}, headers: { 'content-type': 'application/json' }, credentials: 'same-origin'${body === undefined ? '' : `, body: ${JSON.stringify(JSON.stringify(body))}`} }).then(async (r) => ({ status: r.status, body: await r.json().catch(() => null) }))`);
    async function browserSignIn(who) {
      await go('/signin');
      await fillField('Email', who.email);
      await fillField('Password', password);
      await clickSel('form.note .stamp');
      await waitFor(async () => (await text()).includes(`Signed in as ${who.name}`), `${who.tag} signed in`, 60);
    }
    // The page must be loaded and its buttons wired before Sign out is pressed; press again if the first press came too early.
    async function signOut() {
      await run("document.readyState === 'complete' || new Promise((r) => addEventListener('load', r, { once: true }))");
      for (let tries = 0; tries < 3; tries++) {
        await sleep(1500);
        await click('Sign out');
        try {
          await waitFor(async () => (await text()).includes('Demo mode, sample speaker'), 'signed out', 16);
          return;
        } catch {
          // try the click again
        }
      }
      throw new Error('timed out waiting for signed out');
    }
    const pickBodies = [];
    client.on(async (m) => {
      if (m.sessionId !== sessionId || m.method !== 'Network.loadingFinished') return;
      if (!requests.some((r) => r.id === m.params.requestId && r.url.endsWith('/api/pick'))) return;
      try {
        pickBodies.push(JSON.parse((await page('Network.getResponseBody', { requestId: m.params.requestId })).body));
      } catch {
        // a reply that cannot be read is reported as missing below
      }
    });
    const made = [];
    try {
      console.log('--- signed out: the sign-in page');
      await go('/signin');
      await run('localStorage.clear(); true');
      await go('/signin');
      const signinText = await text();
      check('the sign-in page shows the note, the fields and the stamp', ['Sign in', 'Email', 'Password', 'New here? Make an account'].every((s) => signinText.includes(s)));
      await pairs('signin', 'build', [390, 1440]);
      console.log('--- cold-signup: one account made through the real form');
      await go('/signin');
      await run('localStorage.clear(); true');
      await go('/signin');
      const coldEmail = `check-cold-${Date.now()}@example.com`;
      note(`test user: ${coldEmail}`);
      await click('New here? Make an account');
      await sleep(300);
      await fillField('Name', 'Cold Check');
      await fillField('Email', coldEmail);
      await fillField('Password', password);
      await clickSel('form.note .stamp');
      let coldText = '';
      for (let i = 0; i < 60; i++) {
        await sleep(500);
        coldText = await text();
        if (coldText.includes('Signed in as Cold Check') || coldText.includes('Check your email')) break;
      }
      check('a cold sign-up through the real form lands signed in, with no "Check your email" step', coldText.includes('Signed in as Cold Check') && !coldText.includes('Check your email'));
      if (coldText.includes('Signed in as Cold Check')) await signOut();
      const a = await makeSpeaker('A');
      const b = await makeSpeaker('B');

      console.log('--- A: sign in through the page, save through our routes, see only A');
      await browserSignIn(a);
      const talkA = await inPage('/api/save/talk', 'POST', talkBody('Preview Talk A', '# Printer\n\nThe printer ate my slides at 8:55.\n\nSo I asked the room what they needed.\n\n# Close\n\nI still ask the question first.\n'));
      check('A saves a talk through the deployed save route', talkA.status === 200, `${talkA.status} ${talkA.body?.code ?? ''}`);
      if (talkA.body?.ids) made.push(['A', 'talk', talkA.body.ids.talkId]);
      const outlineA = await inPage('/api/save/outline', 'POST', { invite: { event: 'Preview Meetup', minutes: 15, audience: 'Library staff', timeOfDay: 'Evening', notes: '' }, rows: [{ segmentId: talkA.body?.ids?.firstSegmentId, minutes: 1, why: 'A short story that fits the room.' }], gaps: ['Working with volunteers'] });
      check('A saves an outline through the deployed save route', outlineA.status === 200, `${outlineA.status} ${outlineA.body?.code ?? ''}`);
      if (outlineA.body?.ids) made.push(['A', 'outline', outlineA.body.ids.outlineId]);
      await go('/');
      const buildA = await text();
      check("the server renders A's own outline on Build: the session reached server code", buildA.includes('Signed in as Speaker A') && buildA.includes('Preview Talk A opening') && !buildA.includes('Dana Okafor'));
      await pairs('signed-in-build', 'build', [390, 1440]);
      await go('/');
      const exportA = await inPage('/api/export', 'GET');
      const idsA = new Set((exportA.body?.segments ?? []).map((s) => s.id));
      check("A's export holds A's talk and segments", exportA.status === 200 && idsA.size === 2, `${exportA.status} ${idsA.size} segments`);
      await signOut();

      console.log("--- B: sign in, save a different talk, build once (live): none of A's segments");
      await browserSignIn(b);
      const talkB = await inPage('/api/save/talk', 'POST', talkBody('Preview Talk B', '# Gardens\n\nStart with one bed of native plants.\n\nWater less once the roots are in.\n\n# Close\n\nAsk which plants the room already grows.\n'));
      check('B saves a talk through the deployed save route', talkB.status === 200, `${talkB.status} ${talkB.body?.code ?? ''}`);
      if (talkB.body?.ids) made.push(['B', 'talk', talkB.body.ids.talkId]);
      const exportB = await inPage('/api/export', 'GET');
      const idsB = new Set((exportB.body?.segments ?? []).map((s) => s.id));
      check("B's export holds none of A's rows", exportB.status === 200 && ![...idsA].some((id) => idsB.has(id)) && (exportB.body?.outlines ?? []).length === 0, `${idsB.size} segments, ${(exportB.body?.outlines ?? []).length} outlines`);
      await go('/');
      const before = pickBodies.length;
      await click('Build it');
      if (cspMode) await sleep(2500);
      else await waitFor(async () => pickBodies.length > before, "B's pick reply", 90);
      const replyB = pickBodies[pickBodies.length - 1] ?? { source: 'faked' };
      const picked = (replyB.picks ?? []).map((p) => p.segmentId);
      note(`B's live pick: source=${replyB.source} reason=${replyB.reason ?? ''} picks=${picked.length} gaps=${(replyB.gaps ?? []).length} in=${replyB.usage?.inputTokens ?? ''} out=${replyB.usage?.outputTokens ?? ''}`);
      if (cspMode) {
        check("B's build shows cards from the faked reply (CSP mode)", (await run('document.querySelectorAll("#builder .row").length')) > 0);
      } else {
        check("B's signed-in pick is a verified model reply from the deployed app", replyB.source === 'model', replyB.source);
        check("B's pick names only B's segments and none of A's", picked.every((id) => idsB.has(id)) && !picked.some((id) => idsA.has(id)), picked.join(','));
      }
      await signOut();

      if (!cspMode) {
      console.log('--- the client IP: two demo picks with forged leftmost x-forwarded-for values (live)');
      const candidates = buildCandidates(dana).candidates.map((c) => ({ id: c.id, title: c.title, minutes: c.minutes, text: c.text, talkId: c.talkId, average: c.average, gigs: c.gigs }));
      for (const forged of ['203.0.113.1', '203.0.113.2']) {
        const r = await fetch(`${BASE}/api/pick`, { method: 'POST', headers: { origin: BASE, 'sec-fetch-site': 'same-origin', 'content-type': 'application/json', 'x-forwarded-for': forged }, body: JSON.stringify({ invite: { event: 'Library volunteers night', minutes: 15, audience: 'Library volunteers', timeOfDay: 'Evening', notes: '' }, candidates }) });
        const body = await r.json().catch(() => ({}));
        note(`demo pick with forged leftmost ${forged.replace(/\d+$/, 'x')}: ${r.status} source=${body.source} reason=${body.reason ?? ''} in=${body.usage?.inputTokens ?? ''} out=${body.usage?.outputTokens ?? ''}`);
      }

      }
      console.log('--- the Data API half of the two-user check, on the preview backend');
      const talkIdA = talkA.body?.ids?.talkId;
      const readA = await a.client.from('talk').select('id,title');
      const readB = await b.client.from('talk').select('id,title');
      check('A reads only its own talk', !readA.error && readA.data.length === 1 && readA.data[0].title === 'Preview Talk A', readA.error ? readA.error.code : readA.data.map((t) => t.title).join(','));
      check("B reads only its own talk, never A's", !readB.error && readB.data.every((t) => t.title === 'Preview Talk B'), readB.error ? readB.error.code : readB.data.map((t) => t.title).join(','));
      const anon = await createClient(cfg.url, cfg.key).from('talk').select('id');
      check('with no session, the Data API gives no rows', !anon.data || anon.data.length === 0, anon.error ? anon.error.code : `${anon.data.length} rows`);
      const bUpdate = await b.client.from('talk').update({ title: 'Taken' }).eq('id', talkIdA).select('id');
      check("B's update of A's talk changes 0 rows", !bUpdate.error && bUpdate.data.length === 0, bUpdate.error ? bUpdate.error.code : `${bUpdate.data.length} rows`);
      const bDelete = await b.client.from('talk').delete().eq('id', talkIdA).select('id');
      check("B's delete of A's talk removes 0 rows", !bDelete.error && bDelete.data.length === 0, bDelete.error ? bDelete.error.code : `${bDelete.data.length} rows`);
      const bInsert = await b.client.from('outline').insert({ invite: { event: 'x', minutes: 5, audience: 'x', timeOfDay: 'x', notes: '' }, picks: [], gaps: [], total_minutes: 0, owner_id: (await a.client.auth.getSession()).data?.session?.user?.id }).select('id');
      check("B's insert of a row owned by A is refused", Boolean(bInsert.error), bInsert.error ? bInsert.error.code : 'inserted');
      const bGuard = await b.client.rpc('take_model_call', { p_day: '2020-01-01', p_scopes: ['global'], p_limits: [1] });
      check('a signed-in speaker cannot run take_model_call on the preview', Boolean(bGuard.error), bGuard.error ? bGuard.error.code : 'ran');
    } catch (error) {
      check('the preview run finished', false, error.message);
    } finally {
      // Rows go by key as their owner, pass or fail; the outline first, then each talk (the rest cascades).
      for (const [tag, table, id] of [...made].reverse()) {
        const who = speakers.find((s) => s.tag === tag);
        if (who && id) {
          const { data, error } = await who.client.from(table).delete().eq('id', id).select('id');
          note(`cleanup ${tag} ${table}: ${error ? error.code : `${data.length} deleted`}`);
        }
      }
      writeFileSync(join(root, 'node_modules', '.cache', 'calliope-preview.txt'), `${lines.join('\n')}\n${results.map((r) => `${r.ok ? 'PASS' : 'FAIL'}  ${r.name}`).join('\n')}\n`);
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
