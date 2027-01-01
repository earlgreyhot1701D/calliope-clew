// Job: Read the entries of a zip file held in memory, using only built-ins, with size guards against zip bombs.
const EOCD = 0x06054b50;
const CENTRAL = 0x02014b50;
const LOCAL = 0x04034b50;
const NAME = new TextDecoder('utf-8');

/**
 * List the entries of a zip. Never throws.
 * @param {Uint8Array} bytes
 * @param {{maxEntries?: number}} [options]
 * @returns {{ok: true, entries: Map<string, {name: string, method: number, compressed: number, size: number, offset: number}>} | {ok: false, code: string}}
 */
export function readZip(bytes, { maxEntries = 2000 } = {}) {
  try {
    if (!(bytes instanceof Uint8Array) || bytes.length < 22) return { ok: false, code: 'NOT_ZIP' };
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let end = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 65535); i--) {
      if (view.getUint32(i, true) === EOCD) {
        end = i;
        break;
      }
    }
    if (end < 0) return { ok: false, code: 'NOT_ZIP' };
    const count = view.getUint16(end + 10, true);
    const centralOffset = view.getUint32(end + 16, true);
    if (count === 0xffff || centralOffset === 0xffffffff) return { ok: false, code: 'UNSUPPORTED' };
    if (count > maxEntries) return { ok: false, code: 'TOO_BIG' };
    const entries = new Map();
    let pos = centralOffset;
    for (let i = 0; i < count; i++) {
      if (pos + 46 > bytes.length || view.getUint32(pos, true) !== CENTRAL) return { ok: false, code: 'CORRUPT' };
      const flags = view.getUint16(pos + 8, true);
      const method = view.getUint16(pos + 10, true);
      const compressed = view.getUint32(pos + 20, true);
      const size = view.getUint32(pos + 24, true);
      const nameLength = view.getUint16(pos + 28, true);
      const extraLength = view.getUint16(pos + 30, true);
      const commentLength = view.getUint16(pos + 32, true);
      const offset = view.getUint32(pos + 42, true);
      if (pos + 46 + nameLength > bytes.length) return { ok: false, code: 'CORRUPT' };
      if ((flags & 1) !== 0) return { ok: false, code: 'UNSUPPORTED' };
      const name = NAME.decode(bytes.subarray(pos + 46, pos + 46 + nameLength));
      entries.set(name, { name, method, compressed, size, offset });
      pos += 46 + nameLength + extraLength + commentLength;
    }
    return { ok: true, entries };
  } catch {
    return { ok: false, code: 'CORRUPT' };
  }
}

/**
 * Inflate one entry, stopping as soon as the output passes maxBytes (so a lying header cannot help a bomb). Never throws.
 * @returns {Promise<{ok: true, data: Uint8Array} | {ok: false, code: string}>}
 */
export async function inflateEntry(bytes, entry, maxBytes) {
  try {
    if (entry.size > maxBytes) return { ok: false, code: 'TOO_BIG' };
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (entry.offset + 30 > bytes.length || view.getUint32(entry.offset, true) !== LOCAL) return { ok: false, code: 'CORRUPT' };
    const start = entry.offset + 30 + view.getUint16(entry.offset + 26, true) + view.getUint16(entry.offset + 28, true);
    if (start + entry.compressed > bytes.length) return { ok: false, code: 'CORRUPT' };
    const slice = bytes.subarray(start, start + entry.compressed);
    if (entry.method === 0) return { ok: true, data: slice.slice() };
    if (entry.method !== 8) return { ok: false, code: 'UNSUPPORTED' };
    const reader = new Blob([slice]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
    const chunks = [];
    let total = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.length;
      if (total > maxBytes) {
        await reader.cancel();
        return { ok: false, code: 'TOO_BIG' };
      }
      chunks.push(value);
    }
    if (total !== entry.size) return { ok: false, code: 'CORRUPT' };
    const data = new Uint8Array(total);
    let at = 0;
    for (const chunk of chunks) {
      data.set(chunk, at);
      at += chunk.length;
    }
    return { ok: true, data };
  } catch {
    return { ok: false, code: 'CORRUPT' };
  }
}
