import { readFile, mkdir, copyFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = process.cwd();
const svg = await readFile(path.join(root, "public", "icons", "icon.svg"));
const outDir = path.join(root, "public", "icons");
await mkdir(outDir, { recursive: true });

const sizes = [
  { name: "icon-192.png", size: 192 },
  { name: "icon-512.png", size: 512 },
  { name: "icon-maskable-512.png", size: 512 },
  { name: "apple-touch-icon.png", size: 180 },
];

for (const { name, size } of sizes) {
  await sharp(svg).resize(size, size).png({ compressionLevel: 9 }).toFile(path.join(outDir, name));
}

await sharp(svg).resize(512, 512).png({ compressionLevel: 9 }).toFile(path.join(root, "app", "icon.png"));
await copyFile(path.join(outDir, "icon-192.png"), path.join(root, "public", "favicon.png"));
console.log("Generated PWA icons.");
