import * as esbuild from "esbuild";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const watch = process.argv.includes("--watch");

mkdirSync(resolve(root, "dist"), { recursive: true });
const gallery=JSON.parse(readFileSync(resolve(root,'src/config/gallery.json'),'utf8'));
writeFileSync(resolve(root,'src/config/image-bytes.json'),JSON.stringify(Object.fromEntries(gallery.images.map(i=>[i.id,readFileSync(resolve(root,'assets/gallery',i.file)).toString('base64')]))));

writeFileSync(resolve(root,'src/config/brand-artwork.json'),JSON.stringify(Object.fromEntries(['tnf','pat','mhw','rab'].map(id=>[id,readFileSync(resolve(root,'assets/brands',id+'.svg'),'utf8')]))));

/** @type {import("esbuild").BuildOptions} */
const mainOptions = {
  entryPoints: [resolve(root, "src/main/main.ts")],
  bundle: true,
  outfile: resolve(root, "dist/code.js"),
  format: "iife",
  target: "es2019",
  logLevel: "info",
};

/** @type {import("esbuild").BuildOptions} */
const uiOptions = {
  entryPoints: [resolve(root, "src/ui/ui.ts")],
  bundle: true,
  write: false,
  outdir: resolve(root, "dist"),
  format: "iife",
  target: "es2020",
  logLevel: "info",
  plugins: [
    {
      name: "inline-into-html",
      setup(build) {
        build.onEnd((result) => {
          if (result.errors.length > 0) return;
          const js =
            result.outputFiles.find((f) => f.path.endsWith(".js"))?.text ?? "";
          const css =
            result.outputFiles.find((f) => f.path.endsWith(".css"))?.text ?? "";
          const html = readFileSync(resolve(root, "src/ui/ui.html"), "utf8");
          // "</script>" inside the bundle would terminate the inline tag early
          const safeJs = js.replace(/<\/script>/g, "<\\/script>");
          const out = html
            .replace("<!--INLINE_CSS-->", () => `<style>\n${css}\n</style>`)
            .replace("<!--INLINE_JS-->", () => `<script>\n${safeJs}\n</script>`);
          writeFileSync(resolve(root, "dist/ui.html"), out);
          console.log("dist/ui.html written");
        });
      },
    },
  ],
};

if(watch){const a=await esbuild.context(mainOptions),b=await esbuild.context(uiOptions);await Promise.all([a.watch(),b.watch()]);}else{await esbuild.build(mainOptions);await esbuild.build(uiOptions);}
