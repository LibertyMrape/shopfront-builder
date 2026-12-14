// Renders assets/app-icon.svg to the PNG sizes the web app and the store shells need.
// Run with: node scripts/make-icons.mjs
import { mkdirSync } from "node:fs";
import sharp from "sharp";

const src = "assets/app-icon.svg";
const out = [
  ["public/icons/icon-192.png", 192],
  ["public/icons/icon-512.png", 512],
  ["src/app/apple-icon.png", 180],
  ["mobile/resources/icon.png", 1024], // App Store and Play listing icon source
];
for (const [file, size] of out) {
  mkdirSync(file.slice(0, file.lastIndexOf("/")), { recursive: true });
  await sharp(src, { density: 1200 }).resize(size, size).flatten({ background: "#4f46e5" }).png().toFile(file);
  console.log(`${file} ${size}x${size}`);
}
