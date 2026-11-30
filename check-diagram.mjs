// Renders the "how it works" diagram in every state and language to PNG files, for a visual check:
//   node check-diagram.mjs <out-dir>     (needs rsvg-convert)
import { flowSvg } from "./diagram.mjs";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
const out = process.argv[2] || ".";
const C = { bg: "#14181E", box: "#0B0D10", dim: "#262D36", on: "#E4E8EC", sub: "#8B96A3", ok: "#7CC08E", crit: "#E5604D" };
for (const lang of ["en", "pt"]) {
  for (const step of ["observe", "propose", "rehearse", "apply"]) {
    const svg = flowSvg(lang).replace(/^<div class="diagram">/, "").replace(/<\/div>$/, "")
      .replace('<svg class="dg"', '<svg xmlns="http://www.w3.org/2000/svg" class="dg" width="1400" height="600"');
    const style = `<style>
      svg { background: ${C.bg}; font-family: "JetBrains Mono", "DejaVu Sans Mono", monospace; }
      rect.box { fill: ${C.box}; stroke: ${C.dim}; stroke-width: 1.5; }
      .line { fill: none; stroke: ${C.dim}; stroke-width: 1.5; } .head { fill: ${C.dim}; }
      .t { fill: ${C.sub}; font-size: 12.5px; } .s { fill: ${C.sub}; font-size: 11px; } .lbl { fill: ${C.sub}; font-size: 11px; }
      .region { fill: none; stroke: ${C.dim}; stroke-dasharray: 4 4; } .rl { fill: ${C.sub}; font-size: 10.5px; }
      .on-${step} rect.box, .on-${step} .line { stroke: ${C.on}; } .on-${step} .head { fill: ${C.on}; } .on-${step} .t, .on-${step} .lbl { fill: ${C.on}; }
      .deny .line { stroke: ${C.crit}; } .deny .head, .deny .lbl { fill: ${C.crit}; }
      .allow .line { stroke: ${C.ok}; } .allow .head, .allow .lbl { fill: ${C.ok}; }
      .only-rehearse, .only-apply { display: none; } ${step === "rehearse" ? ".only-rehearse { display: inline; }" : ""} ${step === "apply" ? ".only-apply { display: inline; }" : ""}
    </style>`;
    const file = `${out}/diagram-${lang}-${step}`;
    fs.writeFileSync(`${file}.svg`, svg.replace(/(<svg[^>]*>)/, `$1${style}`));
    execFileSync("rsvg-convert", ["-o", `${file}.png`, `${file}.svg`]);
  }
}
console.log(`wrote ${out}/diagram-*.png`);
