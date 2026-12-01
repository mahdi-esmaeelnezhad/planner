// Removes the flat white background of generated illustrations (flood fill from the edges).
// Usage: node scripts/cutout.mjs <input> <output.png> [maxWidth]
import sharp from "sharp";

const [input, output, maxWidth = "640"] = process.argv.slice(2);
const { data, info } = await sharp(input).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: w, height: h } = info;
const rgba = Buffer.alloc(w * h * 4);
const bg = new Uint8Array(w * h);

const minC = (i) => Math.min(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]);
const chroma = (i) =>
  Math.max(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]) - minC(i);
const MAX_CHROMA = Number(process.env.CUTOUT_CHROMA ?? 9);
const isBg = (i) => minC(i) > 200 && chroma(i) < MAX_CHROMA;

const stack = [];
for (let x = 0; x < w; x++) stack.push(x, (h - 1) * w + x);
for (let y = 0; y < h; y++) stack.push(y * w, y * w + w - 1);
while (stack.length) {
  const i = stack.pop();
  if (bg[i] || !isBg(i)) continue;
  bg[i] = 1;
  const x = i % w;
  if (x > 0) stack.push(i - 1);
  if (x < w - 1) stack.push(i + 1);
  if (i >= w) stack.push(i - w);
  if (i < w * (h - 1)) stack.push(i + w);
}

for (let i = 0; i < w * h; i++) {
  rgba[i * 4] = data[i * 3];
  rgba[i * 4 + 1] = data[i * 3 + 1];
  rgba[i * 4 + 2] = data[i * 3 + 2];
  let a = bg[i] ? 0 : 255;
  if (!bg[i] && chroma(i) < MAX_CHROMA + 6) {
    const x = i % w;
    const touches = (x > 0 && bg[i - 1]) || (x < w - 1 && bg[i + 1]) || bg[i - w] || bg[i + w];
    if (touches) a = Math.round(Math.min(1, Math.max(0, (235 - minC(i)) / 60)) * 255);
  }
  rgba[i * 4 + 3] = a;
}

await sharp(rgba, { raw: { width: w, height: h, channels: 4 } })
  .trim()
  .resize({ width: Number(maxWidth), withoutEnlargement: true })
  .png({ compressionLevel: 9 })
  .toFile(output);
console.log("wrote", output);
