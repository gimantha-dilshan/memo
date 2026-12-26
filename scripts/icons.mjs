// Builds PWA icons from app/icon.png. Run once: node scripts/icons.mjs
import sharp from "sharp";

const src = "app/icon.png";
await sharp("assets/memo.svg").png().toFile(src);
for (const size of [192, 512]) {
  await sharp(src).resize(size, size).png().toFile(`public/icons/icon-${size}.png`);
}
// Maskable icons need safe space around the mark.
const inner = await sharp(src).resize(360, 360).png().toBuffer();
await sharp({ create: { width: 512, height: 512, channels: 4, background: "#ffffff" } })
  .composite([{ input: inner }])
  .png()
  .toFile("public/icons/maskable-512.png");
