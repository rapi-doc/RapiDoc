// Copies sprout.js into samples.html, so the page works as a single file.
import { readFileSync, writeFileSync } from "node:fs";
const at = (name) => new URL(name, import.meta.url);
const page = readFileSync(at("samples.html"), "utf8"), code = readFileSync(at("sprout.js"), "utf8");
const start = page.indexOf("<script>\n// Sprout, the RapiDoc mascot"), end = page.indexOf("</script>", start);
if (start < 0 || end < 0) throw new Error("samples.html has no copy of sprout.js to replace");
writeFileSync(at("samples.html"), page.slice(0, start) + "<script>\n" + code + page.slice(end));
