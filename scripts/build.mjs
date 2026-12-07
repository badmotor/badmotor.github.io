import { readdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import less from "less";
import { minify } from "terser";

const require = createRequire(import.meta.url);
const CleanCSSPlugin = require("less-plugin-clean-css");

const lessFile = new URL("../assets/less/main.less", import.meta.url);
const pluginDirectory = new URL("../assets/js/plugins/", import.meta.url);
const jsDirectory = new URL("../assets/js/", import.meta.url);
const cssOutput = new URL("../assets/css/main.min.css", import.meta.url);
const jsOutput = new URL("../assets/js/scripts.min.js", import.meta.url);

const { css } = await less.render(await readFile(lessFile, "utf8"), {
  filename: fileURLToPath(lessFile),
  plugins: [new CleanCSSPlugin({ advanced: false })]
});

const pluginFiles = (await readdir(pluginDirectory))
  .filter(file => file.endsWith(".js"))
  .sort();
const siteFiles = (await readdir(jsDirectory))
  .filter(file => /^_.*\.js$/.test(file))
  .sort();
const jsFiles = [
  ...pluginFiles.map(file => new URL(file, pluginDirectory)),
  ...siteFiles.map(file => new URL(file, jsDirectory))
];
const jsSource = (await Promise.all(jsFiles.map(file => readFile(file, "utf8")))).join("\n");
const { code } = await minify(jsSource);

if (code === undefined) {
  throw new Error("JavaScript minification did not produce output");
}

await Promise.all([
  writeFile(cssOutput, css),
  writeFile(jsOutput, code)
]);
