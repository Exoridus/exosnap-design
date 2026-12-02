export interface ArchiveFile {
  name: string;
  data: Blob | string;
}

const encoder = new TextEncoder();
const crcTable = Uint32Array.from({ length: 256 }, (_, value) => {
  for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  return value >>> 0;
});

function crc32(bytes: Uint8Array) {
  let value = 0xffffffff;
  for (const byte of bytes) value = crcTable[(value ^ byte) & 0xff] ^ (value >>> 8);
  return (value ^ 0xffffffff) >>> 0;
}

function filename(name: string) {
  const bytes = encoder.encode(name);
  if (
    bytes.length > 0xffff ||
    /[<>:"\\|?*]/.test(name) ||
    [...name].some(
      (character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127,
    ) ||
    name
      .split('/')
      .some(
        (part) =>
          !part ||
          part === '.' ||
          part === '..' ||
          /[. ]$/.test(part) ||
          /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part),
      )
  )
    throw new Error('Unsafe archive filename. Use a relative filename without reserved segments.');
  return bytes;
}

/** A deterministic, uncompressed ZIP for portable design handoff files. */
export async function createArchive(files: readonly ArchiveFile[]): Promise<Blob> {
  if (files.length > 0xffff) throw new Error('The handoff archive contains too many files.');
  const seen = new Set<string>();
  const entries = [...files]
    .sort((left, right) => (left.name < right.name ? -1 : left.name > right.name ? 1 : 0))
    .map((file) => {
      const name = filename(file.name);
      const identity = file.name.normalize('NFC').toLowerCase();
      if (seen.has(identity)) throw new Error('Duplicate archive filename.');
      seen.add(identity);
      return { ...file, name };
    });
  const contents: BlobPart[] = [],
    directory: BlobPart[] = [];
  let offset = 0,
    directorySize = 0;
  for (const file of entries) {
    const bytes =
      typeof file.data === 'string'
        ? encoder.encode(file.data)
        : new Uint8Array(await file.data.arrayBuffer());
    const size = bytes.byteLength;
    if (offset + size + 30 + file.name.length > 0xffffffff)
      throw new Error('The handoff archive exceeds the supported ZIP size.');
    const crc = crc32(bytes);
    const local = new Uint8Array(30 + file.name.length);
    const header = new DataView(local.buffer);
    header.setUint32(0, 0x04034b50, true);
    header.setUint16(4, 20, true);
    header.setUint16(6, 0x0800, true); // UTF-8 filenames; stored data needs no compression engine.
    header.setUint16(12, 0x0021, true); // Fixed 1980-01-01 00:00:00 for reproducible bytes.
    header.setUint32(14, crc, true);
    header.setUint32(18, size, true);
    header.setUint32(22, size, true);
    header.setUint16(26, file.name.length, true);
    local.set(file.name, 30);

    const central = new Uint8Array(46 + file.name.length);
    const record = new DataView(central.buffer);
    record.setUint32(0, 0x02014b50, true);
    record.setUint16(4, 20, true);
    record.setUint16(6, 20, true);
    record.setUint16(8, 0x0800, true);
    record.setUint16(14, 0x0021, true);
    record.setUint32(16, crc, true);
    record.setUint32(20, size, true);
    record.setUint32(24, size, true);
    record.setUint16(28, file.name.length, true);
    record.setUint32(42, offset, true);
    central.set(file.name, 46);
    contents.push(local, bytes);
    directory.push(central);
    offset += local.byteLength + size;
    directorySize += central.byteLength;
  }
  if (offset + directorySize + 22 > 0xffffffff)
    throw new Error('The handoff archive exceeds the supported ZIP size.');
  const end = new Uint8Array(22);
  const footer = new DataView(end.buffer);
  footer.setUint32(0, 0x06054b50, true);
  footer.setUint16(8, entries.length, true);
  footer.setUint16(10, entries.length, true);
  footer.setUint32(12, directorySize, true);
  footer.setUint32(16, offset, true);
  return new Blob([...contents, ...directory, end], { type: 'application/zip' });
}
