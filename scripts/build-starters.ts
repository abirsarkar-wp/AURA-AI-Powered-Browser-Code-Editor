// Bundles vibecode-starters/ into lib/starters.json: Cloudflare Workers can't read project files at runtime.
// Run after editing a starter: npm run starters
import { writeFileSync } from "fs";
import path from "path";
import { templatePaths } from "../lib/template";
import { scanTemplateDirectory, type TemplateFolder } from "../modules/playground/lib/path-to-json";

(async () => {
  const out: Record<string, TemplateFolder> = {};
  for (const [key, p] of Object.entries(templatePaths)) {
    out[key] = await scanTemplateDirectory(path.join(process.cwd(), p));
    if (!out[key].items.length) throw new Error(`Starter ${key} is empty`);
  }
  writeFileSync("lib/starters.json", JSON.stringify(out));
  console.log("Wrote lib/starters.json:", Object.keys(out).join(", "));
})();
