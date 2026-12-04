import sharp from 'sharp';
const [out, ...files] = process.argv.slice(2);
const T = 260;
const tiles = await Promise.all(files.map(f => sharp(f).resize(T, T, { fit: 'contain', background: '#333' }).png().toBuffer()));
const cols = Math.min(5, tiles.length), rows = Math.ceil(tiles.length / cols);
await sharp({ create: { width: cols * T, height: rows * T, channels: 3, background: '#111' } })
  .composite(tiles.map((b, i) => ({ input: b, left: (i % cols) * T, top: Math.floor(i / cols) * T })))
  .jpeg({ quality: 70 }).toFile(out);
