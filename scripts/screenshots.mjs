// Job: Take full-height Edge screenshots of each mock screen and the built screen, and join each pair side by side under screenshots/block-3/.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '..');
const PORT = 3123;
const DEBUG_PORT = 9333;
const MOCK = pathToFileURL(join(root, 'design', 'studio-mockup', 'CalliopeClewStudio.html')).href;
const OUT = join(root, 'screenshots', 'block-3');
const WORK = join(root, 'node_modules', '.cache', 'calliope-screens');

// name, width, mock hash, built path, and an optional tab to click before the shot
const SHOTS = [
  { name: 'build', width: 390, hash: '#build', path: '/' },
  { name: 'build', width: 1440, hash: '#build', path: '/' },
  { name: 'memory', width: 390, hash: '#memory', path: '/memory' },
  { name: 'memory', width: 1440, hash: '#memory', path: '/memory' },
  { name: 'segment', width: 390, hash: '#segment0', path: '/segments/seg-001' },
  { name: 'segment', width: 1440, hash: '#segment0', path: '/segments/seg-001' },
  { name: 'segment-back', width: 390, hash: '#segment0', path: '/segments/seg-001', tab: 1 },
];

function fail(message) {
  console.error(message);
  process.exit(1);
}

function findEdge() {
  const fromEnv = process.env.EDGE_PATH;
  if (fromEnv) return existsSync(fromEnv) ? fromEnv : null;
  const known = [
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ];
  return known.find((p) => existsSync(p)) ?? null;
}

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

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
  if (!child || child.killed || child.pid === undefined) return;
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
      if (message.error) reject(new Error(`${message.error.message}`));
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
    send(method, params = {}, sessionId) {
      const id = nextId++;
      const payload = { id, method, params, ...(sessionId ? { sessionId } : {}) };
      return new Promise((ok, reject) => {
        waiting.set(id, { resolve: ok, reject });
        socket.send(JSON.stringify(payload));
        setTimeout(() => {
          if (waiting.delete(id)) reject(new Error(`${method} timed out`));
        }, 30000);
      });
    },
    on(listener) {
      listeners.push(listener);
    },
    close() {
      socket.close();
    },
  };
}

async function main() {
  const edge = findEdge();
  if (!edge) fail('Edge was not found. Install Microsoft Edge or set EDGE_PATH to msedge.exe.');
  if (!existsSync(join(root, '.next', 'BUILD_ID'))) fail('No build found. Run "npm run build" first.');
  const only = process.argv.slice(2);
  const shots = only.length > 0 ? SHOTS.filter((s) => only.includes(s.name)) : SHOTS;
  if (shots.length === 0) fail(`No screen matches: ${only.join(', ')}`);

  rmSync(WORK, { recursive: true, force: true });
  mkdirSync(WORK, { recursive: true });
  mkdirSync(OUT, { recursive: true });

  const server = spawn(process.execPath, [join(root, 'node_modules', 'next', 'dist', 'bin', 'next'), 'start', '-p', String(PORT)], { cwd: root, stdio: 'ignore' });
  const browser = spawn(edge, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--remote-allow-origins=*',
    `--remote-debugging-port=${DEBUG_PORT}`, `--user-data-dir=${join(WORK, 'profile')}`, 'about:blank',
  ], { stdio: 'ignore' });
  const lines = [];
  try {
    await waitFor(async () => (await fetch(`http://localhost:${PORT}/`, { signal: AbortSignal.timeout(2000) })).ok, 'the app on localhost');
    const version = await waitFor(async () => (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/version`, { signal: AbortSignal.timeout(2000) })).json(), 'Edge');
    const client = connect(version.webSocketDebuggerUrl);
    await client.opened;
    const { targetId } = await client.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await client.send('Target.attachToTarget', { targetId, flatten: true });
    const page = (method, params) => client.send(method, params, sessionId);
    await page('Page.enable');
    let loaded = null;
    client.on((m) => {
      if (m.method === 'Page.loadEventFired' && m.sessionId === sessionId && loaded) loaded();
    });
    const evaluate = async (expression) => (await page('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.value;

    async function shoot(url, width, file, tab) {
      await page('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false });
      const done = new Promise((ok) => { loaded = ok; });
      await page('Page.navigate', { url });
      await Promise.race([done, sleep(20000)]);
      await evaluate('document.fonts.ready.then(() => true)');
      await evaluate('Promise.all([...document.images].map((i) => i.decode().catch(() => null))).then(() => true)');
      if (tab !== undefined) {
        await evaluate(`document.querySelectorAll('.tabs button')[${tab}].click()`);
        await sleep(500);
      }
      await sleep(300);
      const height = await evaluate('Math.ceil(document.documentElement.scrollHeight)');
      await page('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
      await sleep(300);
      const { data } = await page('Page.captureScreenshot', { format: 'png' });
      writeFileSync(file, Buffer.from(data, 'base64'));
      return height;
    }

    for (const shot of shots) {
      const label = `${shot.name}-${shot.width}`;
      const mockFile = join(WORK, `${label}-mock.png`);
      const buildFile = join(WORK, `${label}-build.png`);
      const mockHeight = await shoot(`${MOCK}${shot.hash}`, shot.width, mockFile, shot.tab);
      const buildHeight = await shoot(`http://localhost:${PORT}${shot.path}`, shot.width, buildFile, shot.tab);
      const compare = join(WORK, `${label}.html`);
      const figure = (title, file) => `<figure style="margin:0"><figcaption style="padding:6px 0;font:700 16px sans-serif;color:#fff">${title}</figcaption><img src="${pathToFileURL(file).href}" width="${shot.width}"></figure>`;
      writeFileSync(compare, `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#262626"><div style="display:flex;gap:16px;padding:12px;align-items:flex-start">${figure('Mock', mockFile)}${figure('Build', buildFile)}</div></body>`);
      const outFile = join(OUT, `${label}.png`);
      const pageHeight = await shoot(pathToFileURL(compare).href, shot.width * 2 + 40, outFile);
      lines.push(`${label}.png  ${shot.width * 2 + 40}x${pageHeight}  mock ${shot.width}x${mockHeight}  build ${shot.width}x${buildHeight}`);
      console.log(lines[lines.length - 1]);
    }
    client.close();
  } finally {
    killTree(browser);
    killTree(server);
  }
  if (only.length === 0) writeFileSync(join(OUT, 'run.txt'), `${lines.join('\n')}\n`);
}

main().catch((error) => fail(`screenshots failed: ${error.message}`));