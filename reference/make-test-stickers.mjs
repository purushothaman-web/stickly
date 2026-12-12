#!/usr/bin/env node
/**
 * make-test-stickers.mjs
 * Makes sample WhatsApp-sized stickers for the share test (docs/07) and
 * documents the exact ffmpeg settings the app's exporter should use (docs/06).
 *
 * Needs: Node 18+ and ffmpeg on PATH. No npm packages.
 *
 * Usage:
 *   node tools/make-test-stickers.mjs                 # makes samples in ./out
 *   node tools/make-test-stickers.mjs clip.mp4 out    # converts your own clip/GIF/image
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, statSync } from "node:fs";
import { join, extname } from "node:path";

const SIZE = 512;
const STATIC_LIMIT = 100 * 1024;
const ANIM_LIMIT = 500 * 1024;
const MAX_SECONDS = 10;

const [, , inputArg, outArg] = process.argv;
const outDir = outArg ?? (inputArg && !inputArg.includes(".") ? inputArg : "out");
const input = inputArg && inputArg.includes(".") ? inputArg : null;
mkdirSync(outDir, { recursive: true });

const ffmpeg = (args) => execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...args]);
const kb = (p) => Math.round(statSync(p).size / 1024);

const fit = `scale=${SIZE}:${SIZE}:force_original_aspect_ratio=decrease:flags=lanczos,` +
  `pad=${SIZE}:${SIZE}:(ow-iw)/2:(oh-ih)/2:color=0x00000000,format=yuva420p`;

// Same ladder as docs/06
const STATIC_QUALITY = [95, 90, 85, 80, 75, 70, 60, 50, 40, 30];
const ANIM_LADDER = [[15, 60], [15, 45], [12, 40], [10, 30], [8, 20], [8, 10]];

function makeStatic(src, out) {
  for (const q of STATIC_QUALITY) {
    ffmpeg(["-i", src, "-frames:v", "1", "-vf", fit, "-c:v", "libwebp", "-quality", String(q), out]);
    if (statSync(out).size <= STATIC_LIMIT) return q;
  }
  throw new Error("Could not fit static sticker under 100 KB");
}

function makeAnimated(src, out) {
  for (const [fps, q] of ANIM_LADDER) {
    ffmpeg([
      "-i", src, "-t", String(MAX_SECONDS), "-vf", `fps=${fps},${fit}`,
      "-loop", "0", "-an", "-c:v", "libwebp", "-lossless", "0",
      "-quality", String(q), "-compression_level", "6", out,
    ]);
    if (statSync(out).size <= ANIM_LIMIT) return { fps, q };
  }
  throw new Error("Could not fit animated sticker under 500 KB");
}

try {
const isImage = input && [".png", ".jpg", ".jpeg", ".webp"].includes(extname(input).toLowerCase());

if (input) {
  const out = join(outDir, "sticker.webp");
  const info = isImage ? makeStatic(input, out) : makeAnimated(input, out);
  console.log(`${out}: ${kb(out)} KB`, info);
} else {
  // Generate sample sources (smaller than 512 so the corners are transparent)
  const img = join(outDir, "_src.png");
  const vid = join(outDir, "_src.mp4");
  ffmpeg(["-f", "lavfi", "-i", "testsrc=size=400x300:rate=1", "-frames:v", "1", img]);
  ffmpeg(["-f", "lavfi", "-i", "testsrc=duration=3:size=400x300:rate=24", vid]);
  const s = join(outDir, "static.webp");
  const a = join(outDir, "animated.webp");
  makeStatic(img, s);
  makeAnimated(vid, a);
  console.log(`${s}: ${kb(s)} KB (limit 100)`);
  console.log(`${a}: ${kb(a)} KB (limit 500)`);
}
} catch (e) {
  console.error("Failed:", (e.stderr?.toString() || e.message).trim());
  process.exit(1);
}
