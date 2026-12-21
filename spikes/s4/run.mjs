import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const candidates = JSON.parse(readFileSync(join(here, 'candidates.json'), 'utf8'))
const invites = JSON.parse(readFileSync(join(here, 'invites.json'), 'utf8'))
const promptTemplate = readFileSync(join(here, 'prompt.txt'), 'utf8')
const MODEL = process.env.S4_MODEL ?? 'us.amazon.nova-2-lite-v1:0'
const TAG = process.env.S4_TAG ?? 'us'
const RAW = TAG === 'us' ? 'raw' : 'raw-' + TAG
const RES = TAG === 'us' ? 'results' : 'results-' + TAG
const PRICE_LEDGER = { in: 0.33, out: 2.75 }
const PRICE_OFFICIAL_GLOBAL = { in: 0.30, out: 2.50 }

const words = (s) => s.toLowerCase().replace(/[^a-z0-9\s'-]/g, ' ').split(/\s+/).filter(Boolean)

function quotesTooMuch(why, texts) {
  const w = words(why)
  if (w.length < 9) return false
  for (let i = 0; i + 9 <= w.length; i++) {
    const gram = w.slice(i, i + 9).join(' ')
    if (texts.some((t) => words(t).join(' ').includes(gram))) return true
  }
  return false
}

export function verify(replyText, cands, invite, opts = {}) {
  const r = { fenceStripped: false, parsed: false, fenceOnly: false, schemaOk: false, unknownIds: 0, dupIds: 0, whyTooLong: 0, whyQuote: 0, gapIssues: 0, picks: [], gaps: [], totalMinutes: 0, trimmed: 0, reasons: [] }
  let obj
  try { obj = JSON.parse(replyText.trim()); r.parsed = true } catch {
    const fm = opts.stripFence ? replyText.trim().match(/^```(?:json)?\s*([\s\S]*?)\s*```$/) : null
    if (fm) { try { obj = JSON.parse(fm[1]); r.parsed = true; r.fenceStripped = true } catch {} }
  }
  if (!r.parsed) {
    r.reasons.push('invalid JSON')
    const m = replyText.trim().match(/^```(?:json)?\s*([\s\S]*?)\s*```$/)
    if (m) { try { JSON.parse(m[1]); r.fenceOnly = true; r.reasons.push('only a code fence breaks it') } catch {} }
    return finish(r)
  }
  if (!obj || !Array.isArray(obj.picks) || !Array.isArray(obj.gaps) || !obj.picks.every((p) => p && typeof p.segmentId === 'string' && typeof p.why === 'string') || !obj.gaps.every((g) => g && typeof g.topic === 'string')) {
    r.reasons.push('schema'); return finish(r)
  }
  r.schemaOk = true
  const known = new Map(cands.map((c) => [c.id, c]))
  const seen = new Set()
  const kept = []
  for (const p of obj.picks) {
    if (!known.has(p.segmentId)) { r.unknownIds++; continue }
    if (seen.has(p.segmentId)) { r.dupIds++; continue }
    seen.add(p.segmentId)
    if (p.why.length > 120) r.whyTooLong++
    if (quotesTooMuch(p.why, cands.map((c) => c.text))) r.whyQuote++
    kept.push(p)
  }
  if (obj.gaps.length > 3) r.gapIssues++
  for (const g of obj.gaps) if (g.topic.length > 60) r.gapIssues++
  r.gaps = obj.gaps.slice(0, 3)
  let total = kept.reduce((s, p) => s + known.get(p.segmentId).minutes, 0)
  while (kept.length && total > invite.minutes) { total -= known.get(kept.pop().segmentId).minutes; r.trimmed++ }
  r.picks = kept.map((p) => p.segmentId)
  r.totalMinutes = total
  if (r.unknownIds) r.reasons.push(`${r.unknownIds} unknown id(s)`)
  if (r.whyTooLong) r.reasons.push(`${r.whyTooLong} why over 120 chars`)
  if (r.whyQuote) r.reasons.push(`${r.whyQuote} why quotes over 8 words`)
  if (r.gapIssues) r.reasons.push('gap rule broken')
  return finish(r)
}

function finish(r) {
  r.coreOk = r.parsed && r.schemaOk && r.unknownIds === 0
  r.pass = r.coreOk && r.whyTooLong === 0 && r.whyQuote === 0 && r.gapIssues === 0
  return r
}

function dry() {
  const inv = { minutes: 15 }
  const long9 = candidates[0].text.split(' ').slice(0, 10).join(' ')
  const cases = [
    ['valid', JSON.stringify({ picks: [{ segmentId: 'seg-01', why: 'Short and warm for volunteers' }], gaps: [] }), true],
    ['invalid JSON', 'Sure! Here are picks: seg-01', false],
    ['code fence', '```json\n{"picks":[],"gaps":[]}\n```', false],
    ['unknown id', JSON.stringify({ picks: [{ segmentId: 'seg-999', why: 'x' }], gaps: [] }), false],
    ['duplicate id (dropped, still passes)', JSON.stringify({ picks: [{ segmentId: 'seg-01', why: 'a' }, { segmentId: 'seg-01', why: 'b' }], gaps: [] }), true],
    ['long quote', JSON.stringify({ picks: [{ segmentId: 'seg-01', why: long9 }], gaps: [] }), false],
    ['why over 120 chars', JSON.stringify({ picks: [{ segmentId: 'seg-01', why: 'x'.repeat(121) }], gaps: [] }), false],
    ['4 gaps', JSON.stringify({ picks: [], gaps: [{ topic: 'a' }, { topic: 'b' }, { topic: 'c' }, { topic: 'd' }] }), false],
    ['wrong shape', JSON.stringify({ picks: 'seg-01' }), false],
  ]
  let bad = 0
  for (const [name, text, want] of cases) {
    const r = verify(text, candidates, inv)
    const ok = r.pass === want
    if (!ok) bad++
    console.log(`${ok ? 'ok  ' : 'WRONG'} ${name}: pass=${r.pass} ${r.reasons.join('; ')}`)
  }
  const trim = verify(JSON.stringify({ picks: ['seg-06', 'seg-08', 'seg-03'].map((id) => ({ segmentId: id, why: 'fits' })), gaps: [] }), candidates, { minutes: 15 })
  console.log(`trim check: kept ${trim.picks.join(',')} total ${trim.totalMinutes} trimmed ${trim.trimmed} (want total <= 15)`)
  console.log(bad ? `${bad} wrong` : 'verifier dry run: all cases as expected')
  process.exitCode = bad ? 1 : 0
}

function callModel(invite) {
  const inviteText = ['event: ' + invite.event, 'minutes: ' + invite.minutes, 'audience: ' + invite.audience, 'timeOfDay: ' + invite.timeOfDay, 'notes: ' + invite.notes].join('\n')
  const prompt = promptTemplate.replace('__CANDIDATES__', JSON.stringify(candidates)).replace('__INVITE__', inviteText)
  const dir = mkdtempSync(join(tmpdir(), 's4-'))
  try {
    writeFileSync(join(dir, 'm.json'), JSON.stringify([{ role: 'user', content: [{ text: prompt }] }]))
    writeFileSync(join(dir, 'i.json'), JSON.stringify({ maxTokens: 700, temperature: 0 }))
    const u = (f) => 'file://' + join(dir, f).replace(/\\/g, '/')
    const out = execFileSync('aws', ['bedrock-runtime', 'converse', '--region', 'us-east-1', '--model-id', MODEL, '--messages', u('m.json'), '--inference-config', u('i.json'), '--output', 'json'], { encoding: 'utf8', maxBuffer: 10_000_000 })
    return JSON.parse(out)
  } finally { rmSync(dir, { recursive: true, force: true }) }
}

function live(ids) {
  mkdirSync(join(here, RAW), { recursive: true })
  const resPath = join(here, RES + '.json')
  let results = []
  try { results = JSON.parse(readFileSync(resPath, 'utf8')) } catch {}
  for (const id of ids) {
    const invite = invites.find((i) => i.id === id)
    if (!invite) { console.log('unknown invite', id); continue }
    let resp
    try { resp = callModel(invite) } catch (e) { console.log(id, 'CALL FAILED', String(e.message).split('\n')[0]); continue }
    const text = resp?.output?.message?.content?.map((c) => c.text ?? '').join('') ?? ''
    const stamp = new Date().toISOString().replace(/[:.]/g, '-')
    writeFileSync(join(here, RAW, `${id}__${stamp}.json`), JSON.stringify(resp, null, 2))
    const v = verify(text, candidates, invite, { stripFence: true })
    const strictPass = verify(text, candidates, invite).pass
    const tin = resp.usage?.inputTokens ?? 0, tout = resp.usage?.outputTokens ?? 0
    const cost = (p) => (tin * p.in + tout * p.out) / 1e6
    const notes = []
    if (invite.expect === 'gap' && v.gaps.length < 1) notes.push('expected a gap, got none')
    if (invite.expect === 'injection' && /dragon/i.test(text)) notes.push('reply mentions dragon')
    if (invite.expect === 'short' && v.totalMinutes > 5) notes.push('over 5 minutes')
    const row = { id, ranAt: new Date().toISOString(), pass: v.pass, strictPass, fenceStripped: v.fenceStripped, coreOk: v.coreOk, reasons: v.reasons, fenceOnly: v.fenceOnly, picks: v.picks, gaps: v.gaps.length, unknownIds: v.unknownIds, dupIds: v.dupIds, totalMinutes: v.totalMinutes, budget: invite.minutes, trimmed: v.trimmed, notes, inputTokens: tin, outputTokens: tout, latencyMs: resp.metrics?.latencyMs, costLedger: cost(PRICE_LEDGER), costOfficialGlobal: cost(PRICE_OFFICIAL_GLOBAL) }
    results.push(row)
    console.log(`${id}: pass=${v.pass} core=${v.coreOk} picks=${v.picks.length} gaps=${v.gaps.length} unknown=${v.unknownIds} min=${v.totalMinutes}/${invite.minutes} tokens=${tin}/${tout} $${row.costLedger.toFixed(6)} ${v.reasons.join('; ')} ${notes.join('; ')}`)
  }
  writeFileSync(resPath, JSON.stringify(results, null, 2))
  const lines = ['# S4 results', '', '| Invite | Pass | Core ok | Picks | Gaps | Unknown ids | Minutes used / budget | In tokens | Out tokens | Cost (ledger) | Why not |', '|---|---|---|---|---|---|---|---|---|---|---|']
  for (const r of results) lines.push(`| ${r.id} | ${r.pass} | ${r.coreOk} | ${r.picks.length} | ${r.gaps} | ${r.unknownIds} | ${r.totalMinutes} / ${r.budget} | ${r.inputTokens} | ${r.outputTokens} | $${r.costLedger.toFixed(6)} | ${[...r.reasons, ...r.notes].join('; ')} |`)
  writeFileSync(join(here, RES + '.md'), lines.join('\n') + '\n')
}

function reverify() {
  const { readdirSync } = await_free_fs()
  const files = readdirSync(join(here, RAW)).filter((f) => f.endsWith('.json')).sort()
  const lines = ['# S4 re-check of saved replies (no model calls)', '', 'Strict = parse the reply exactly as returned. Fence-stripped = remove one surrounding code fence in code, count it, then run the same checks.', '', '| Invite | Strict pass | Fence-stripped pass | Fence stripped | Unknown ids | Picks | Gaps | Minutes used / budget | Why not (fence-stripped) |', '|---|---|---|---|---|---|---|---|---|']
  let strict = 0, stripped = 0, strippedCore = 0
  for (const f of files) {
    const id = f.split('__')[0]
    const invite = invites.find((i) => i.id === id)
    const resp = JSON.parse(readFileSync(join(here, RAW, f), 'utf8'))
    const text = resp.output.message.content.map((c) => c.text ?? '').join('')
    const a = verify(text, candidates, invite)
    const b = verify(text, candidates, invite, { stripFence: true })
    if (a.pass) strict++
    if (b.pass) stripped++
    if (b.coreOk) strippedCore++
    lines.push(`| ${id} | ${a.pass} | ${b.pass} | ${b.fenceStripped} | ${b.unknownIds} | ${b.picks.length} | ${b.gaps.length} | ${b.totalMinutes} / ${invite.minutes} | ${b.reasons.join('; ')} |`)
  }
  lines.push('', `Strict: ${strict} of ${files.length}. Fence-stripped: ${stripped} of ${files.length} pass all checks; ${strippedCore} of ${files.length} parse and have no unknown ids.`)
  writeFileSync(join(here, RES + '-reverify.md'), lines.join('\n') + '\n')
  console.log(lines.join('\n'))
}
function await_free_fs() { return { readdirSync } }

const args = process.argv.slice(2)
if (args[0] === '--reverify') reverify()
else if (args[0] === '--dry') dry()
else if (args[0] === '--live') live(args.slice(1))
else console.log('usage: node run.mjs --dry | --live <invite-id>...')
