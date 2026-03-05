#!/usr/bin/env node

import { execSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { parseArgs } from "node:util";
import sharp from "sharp";

// Shorter ramp = higher contrast, clearer letter shapes
const CHAR_RAMP = " .:+*#%@";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    cols: { type: "string", default: "80" },
    fps: { type: "string", default: "15" },
    name: { type: "string" },
    help: { type: "boolean", short: "h", default: false },
  },
});

if (values.help || positionals.length === 0) {
  console.log(
    `Usage: node scripts/video-to-ascii.mjs <input.mp4> [options]

Options:
  --cols <n>    ASCII width in characters (default: 80)
  --fps <n>     Frames per second to sample (default: 15)
  --name <s>    Output filename without extension (default: derived from input)
  -h, --help    Show this help message`,
  );
  process.exit(0);
}

const inputPath = positionals[0];
const cols = parseInt(values.cols, 10);
const fps = parseInt(values.fps, 10);
const name =
  values.name || inputPath.replace(/^.*[\\/]/, "").replace(/\.[^.]+$/, "");
const outDir = join(import.meta.dirname, "..", "src", "assets", "ascii");
const outPath = join(outDir, `${name}.json`);

// Aspect ratio: terminal characters are roughly twice as tall as wide,
// so we halve the row count to avoid vertical stretching.
const CHAR_ASPECT = 0.5;

async function run() {
  const tmpDir = mkdtempSync(join(tmpdir(), "ascii-"));

  try {
    console.log(`Extracting frames at ${fps} fps...`);
    execSync(
      `ffmpeg -i "${inputPath}" -vf "fps=${fps}" "${join(tmpDir, "frame-%04d.png")}" -loglevel error`,
    );

    const files = readdirSync(tmpDir)
      .filter((f) => f.endsWith(".png"))
      .sort();

    if (files.length === 0) {
      console.error("No frames extracted. Is ffmpeg installed and the input valid?");
      process.exit(1);
    }

    console.log(`Processing ${files.length} frames (${cols} cols)...`);

    let rows = 0;
    const frames = [];

    for (const file of files) {
      const img = sharp(join(tmpDir, file))
        .greyscale()
        .resize(cols, null, { fit: "inside" });

      const { width, height } = await img.metadata();
      const resizedHeight = Math.round(
        (height / width) * cols * CHAR_ASPECT,
      );
      const buf = await img
        .resize(cols, resizedHeight, { fit: "fill" })
        .raw()
        .toBuffer();

      rows = resizedHeight;

      let frame = "";
      for (let y = 0; y < resizedHeight; y++) {
        for (let x = 0; x < cols; x++) {
          const lum = buf[y * cols + x]; // greyscale = single channel
          const idx = Math.round((lum / 255) * (CHAR_RAMP.length - 1));
          frame += CHAR_RAMP[idx];
        }
        if (y < resizedHeight - 1) frame += "\n";
      }

      frames.push(frame);
    }

    execSync(`mkdir -p "${outDir}"`);
    const data = JSON.stringify({ fps, cols, rows, frames });
    writeFileSync(outPath, data);

    const sizeKB = (Buffer.byteLength(data) / 1024).toFixed(1);
    console.log(
      `Done! ${files.length} frames -> ${outPath} (${sizeKB} KB)`,
    );
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
