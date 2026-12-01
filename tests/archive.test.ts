// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { createArchive } from '../src/inspector/archive';

/** Read the central directory, then locate each entry through its independent local offset. */
function readStoredArchive(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  expect(bytes.byteLength).toBeGreaterThanOrEqual(22);
  const end = bytes.byteLength - 22;
  expect(view.getUint32(end, true)).toBe(0x06054b50);
  const count = view.getUint16(end + 10, true);
  let cursor = view.getUint32(end + 16, true);
  const entries = [];
  for (let index = 0; index < count; index++) {
    expect(view.getUint32(cursor, true)).toBe(0x02014b50);
    const nameSize = view.getUint16(cursor + 28, true);
    const local = view.getUint32(cursor + 42, true);
    const localNameSize = view.getUint16(local + 26, true);
    const start = local + 30 + localNameSize + view.getUint16(local + 28, true);
    const size = view.getUint32(cursor + 24, true);
    expect(view.getUint16(cursor + 10, true)).toBe(0);
    expect(view.getUint32(local, true)).toBe(0x04034b50);
    expect(view.getUint16(local + 8, true)).toBe(0);
    expect(view.getUint32(local + 22, true)).toBe(size);
    const name = new TextDecoder().decode(bytes.subarray(cursor + 46, cursor + 46 + nameSize));
    expect(new TextDecoder().decode(bytes.subarray(local + 30, local + 30 + localNameSize))).toBe(
      name,
    );
    entries.push({
      name,
      data: bytes.slice(start, start + size),
      crc: view.getUint32(cursor + 16, true),
      localCRC: view.getUint32(local + 14, true),
      flags: view.getUint16(cursor + 8, true),
    });
    cursor += 46 + nameSize + view.getUint16(cursor + 30, true) + view.getUint16(cursor + 32, true);
  }
  expect(cursor).toBe(end);
  return entries;
}

describe('portable target archive', () => {
  it('stores UTF-8 text and binary bytes with valid offsets and independently known CRC values', async () => {
    const archive = await createArchive([
      { name: 'HANDOFF.md', data: '123456789' },
      { name: 'screenshot.png', data: new Blob([new Uint8Array([0, 1, 2, 255])]) },
      { name: 'résumé.txt', data: 'Design → QML' },
    ]);
    expect(archive.type).toBe('application/zip');
    const entries = readStoredArchive(new Uint8Array(await archive.arrayBuffer()));
    expect(entries.map((entry) => entry.name)).toEqual([
      'HANDOFF.md',
      'résumé.txt',
      'screenshot.png',
    ]);
    expect(new TextDecoder().decode(entries[0].data)).toBe('123456789');
    // CRC-32's published check value for the ASCII string "123456789".
    expect(entries[0].crc).toBe(0xcbf43926);
    expect(entries[0].localCRC).toBe(0xcbf43926);
    expect(new TextDecoder().decode(entries[1].data)).toBe('Design → QML');
    expect(entries[1].flags & 0x0800).toBe(0x0800);
    expect([...entries[2].data]).toEqual([0, 1, 2, 255]);
    // Independently computed with Python's zlib.crc32 for these four bytes.
    expect(entries[2].crc).toBe(0x3fb23824);
  });

  it('emits identical bytes for the same file set in a different input order', async () => {
    const files = [
      { name: 'Design.tsx', data: 'export default function Design() { return null; }' },
      { name: 'design.json', data: '{"name":"Portable"}' },
    ];
    const first = await createArchive(files);
    const second = await createArchive([...files].reverse());
    expect(new Uint8Array(await second.arrayBuffer())).toEqual(
      new Uint8Array(await first.arrayBuffer()),
    );
  });

  it.each([
    '../escape.txt',
    '/absolute.txt',
    'C:\\escape.txt',
    'folder/../escape.txt',
    'nul.txt',
    'bad\0name',
    'trailing.',
  ])('rejects unsafe archive filename %j', async (name) => {
    await expect(createArchive([{ name, data: 'content' }])).rejects.toThrow('filename');
  });

  it('rejects case-insensitive duplicate filenames before extraction can overwrite an entry', async () => {
    await expect(
      createArchive([
        { name: 'Design.tsx', data: 'first' },
        { name: 'design.tsx', data: 'second' },
      ]),
    ).rejects.toThrow('Duplicate');
  });

  it('produces a valid empty archive', async () => {
    const archive = await createArchive([]);
    expect(readStoredArchive(new Uint8Array(await archive.arrayBuffer()))).toEqual([]);
  });
});
