import fs from "node:fs";
import path from "node:path";

const assetsDir = path.resolve("dist/assets");
if (!fs.existsSync(assetsDir)) {
  console.error("Missing dist/assets directory — run npm run build first.");
  process.exit(1);
}

const files = fs.readdirSync(assetsDir);
const mainEntry = files.find((f) => /^index-.*\.js$/.test(f));
const i18nChunk = files.find((f) => /^i18n-pack-.*\.js$/.test(f));

if (!mainEntry || !i18nChunk) {
  console.error("Missing expected chunks (index-*.js / i18n-pack-*.js):", files);
  process.exit(1);
}

const mainKb = fs.statSync(path.join(assetsDir, mainEntry)).size / 1024;
const i18nKb = fs.statSync(path.join(assetsDir, i18nChunk)).size / 1024;

if (mainKb >= 400) {
  console.error(`Bundle budget exceeded: ${mainEntry} = ${mainKb.toFixed(2)} KB (limit < 400 KB)`);
  process.exit(1);
}

console.log(`Bundle budget PASS: ${mainEntry} (${mainKb.toFixed(2)} KB < 400 KB), ${i18nChunk} (${i18nKb.toFixed(2)} KB)`);
