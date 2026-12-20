// Gera os ícones PNG do app a partir de public/icon.svg (rode: node scripts/make-icons.mjs).
import sharp from "sharp";
const sizes = { "icon-192.png": 192, "icon-512.png": 512, "apple-touch-icon.png": 180 };
for (const [file, size] of Object.entries(sizes)) {
  await sharp("public/icon.svg").resize(size, size).png().toFile(`public/${file}`);
}
