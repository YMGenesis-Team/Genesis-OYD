import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const assetsDir = path.join(rootDir, "assets");
const mainJsPath = path.join(rootDir, "main.js");

const GROUPS = ["covers", "transport", "player", "nav", "brand", "ui", "fonts"];
const ALLOWED_EXTS = new Set([".svg", ".png", ".webp", ".jpg", ".jpeg", ".woff2"]);
const MIME_BY_EXT = {
  ".png": "image/png",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".woff2": "font/woff2",
};

const START_MARKER = "/* OYD_ASSETS_START */";
const END_MARKER = "/* OYD_ASSETS_END */";

function normalizeMonochromeSvg(rawSvg) {
  let svg = rawSvg.replace(/^\uFEFF/, "").replace(/<!--[\s\S]*?-->/g, "");

  // Unwrap Yandex Music DOM-exported <symbol viewBox="..."><...>...</symbol> + <use .../>
  const symbolMatch = svg.match(/<symbol\b([^>]*)>([\s\S]*?)<\/symbol>/i);
  if (symbolMatch && /<use\b/i.test(svg)) {
    const viewBoxMatch = symbolMatch[1].match(/viewBox="([^"]+)"/i);
    const viewBoxAttr = viewBoxMatch ? ` viewBox="${viewBoxMatch[1]}"` : "";
    svg = `<svg xmlns="http://www.w3.org/2000/svg"${viewBoxAttr}>${symbolMatch[2]}</svg>`;
  }

  // Strip fill-opacity attributes on <svg> so CSS masks stay 100% opaque
  svg = svg.replace(/(<svg\b[^>]*?)\s+fill-opacity="[^"]*"/gi, "$1");

  // Strip empty <defs> and broken clip-path references when no <clipPath exists
  svg = svg.replace(/<defs>\s*<\/defs>/gi, "");
  if (!/<clipPath\b/i.test(svg)) {
    svg = svg.replace(/\s+clip-path="url\(#[^)]+\)"/gi, "");
  }

  // Strip <rect> elements without explicit fill (Yandex sprite bounding boxes)
  svg = svg.replace(/<rect\b(?![^>]*\bfill=)[^>]*?(?:\/>|>\s*<\/rect>)/gi, "");

  return svg;
}

function encodeSvgDataUri(rawSvg, isColor) {
  const source = isColor ? rawSvg : normalizeMonochromeSvg(rawSvg);
  const compact = source
    .replace(/^\uFEFF/, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\s+/g, " ")
    .trim();
  const encoded = compact
    .replace(/%/g, "%25")
    .replace(/#/g, "%23")
    .replace(/</g, "%3C")
    .replace(/>/g, "%3E")
    .replace(/"/g, "%22")
    .replace(/\r?\n/g, " ");
  return `data:image/svg+xml;utf8,${encoded}`;
}

function collectAssets() {
  const assets = {};
  for (const group of GROUPS) {
    const dir = path.join(assetsDir, group);
    if (!fs.existsSync(dir)) continue;

    const files = fs.readdirSync(dir).sort();
    for (const file of files) {
      if (file === ".gitkeep" || file.toLowerCase() === "readme.md") continue;
      const ext = path.extname(file).toLowerCase();
      if (!ALLOWED_EXTS.has(ext)) continue;

      const fullPath = path.join(dir, file);
      if (!fs.statSync(fullPath).isFile()) continue;

      const baseName = file.slice(0, -ext.length);
      const isColorSvg = ext === ".svg" && baseName.endsWith(".color");
      const cleanName = isColorSvg ? baseName.slice(0, -".color".length) : baseName;
      const key = `${group}/${cleanName}`;

      if (ext === ".svg") {
        const raw = fs.readFileSync(fullPath, "utf8");
        const isColor = isColorSvg || group === "covers" || group === "brand";
        assets[key] = {
          url: encodeSvgDataUri(raw, isColor),
          color: isColor,
        };
      } else {
        const buf = fs.readFileSync(fullPath);
        const mime = MIME_BY_EXT[ext] ?? "application/octet-stream";
        assets[key] = {
          url: `data:${mime};base64,${buf.toString("base64")}`,
          color: ext !== ".woff2",
        };
      }
    }
  }
  return assets;
}

function main() {
  if (!fs.existsSync(mainJsPath)) {
    throw new Error(`main.js not found at ${mainJsPath}`);
  }

  const assets = collectAssets();
  const keys = Object.keys(assets).sort();
  const mainJs = fs.readFileSync(mainJsPath, "utf8");

  const startIdx = mainJs.indexOf(START_MARKER);
  const endIdx = mainJs.indexOf(END_MARKER);
  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
    throw new Error(`Missing ${START_MARKER} / ${END_MARKER} markers in main.js`);
  }

  const serialized = JSON.stringify(assets, null, 2)
    .split("\n")
    .map((line, idx) => (idx === 0 ? line : `  ${line}`))
    .join("\n");

  const replacement = `${START_MARKER}\n  var ASSETS = ${serialized};\n  ${END_MARKER}`;
  const updated =
    mainJs.slice(0, startIdx) + replacement + mainJs.slice(endIdx + END_MARKER.length);

  fs.writeFileSync(mainJsPath, updated, "utf8");
  console.log(`[oyd] Synced ${keys.length} asset(s) into main.js.`);
  if (keys.length > 0) {
    for (const k of keys) {
      console.log(`  - ${k} (${assets[k].color ? "color" : "tint"})`);
    }
  }
}

main();
