import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { copyFileSync } from "node:fs";
execFileSync(
  process.execPath,
  [
    "node_modules/assemblyscript/bin/asc.js",
    "Web/physics.ts",
    "-O3",
    "--runtime",
    "stub",
    "--noAssert",
    "-o",
    "docs/Build/island.wasm",
  ],
  { stdio: "inherit" },
);
for (const [name, weight] of [
  ["anton", 400],
  ["barlow-condensed", 600],
  ["ibm-plex-mono", 500],
]) {
  const dir = "node_modules/@fontsource/" + name;
  copyFileSync(
    dir + "/files/" + name + "-latin-" + weight + "-normal.woff2",
    "docs/TemplateData/" + name + ".woff2",
  );
  copyFileSync(dir + "/LICENSE", "docs/TemplateData/" + name + "-LICENSE.txt");
}
for (const w of [600, 900]) {
  const dir = "node_modules/@fontsource/noto-sans-sinhala/";
  copyFileSync(
    dir + "files/noto-sans-sinhala-sinhala-" + w + "-normal.woff2",
    "docs/TemplateData/sinhala-" + w + ".woff2",
  );
  copyFileSync(dir + "LICENSE", "docs/TemplateData/sinhala-LICENSE.txt");
}
copyFileSync("node_modules/three/LICENSE", "docs/Build/three-LICENSE.txt");
await build({
  entryPoints: ["Web/game.js"],
  bundle: true,
  format: "esm",
  minify: true,
  outfile: "docs/Build/game.js",
  target: "es2020",
});
