import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const outDir = path.join(__dirname, "public");
const backendUrl = (process.env.NEXT_PUBLIC_BACKEND_URL || process.env.VITE_BACKEND_URL || "").replace(/\/+$/, "");

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(path.join(outDir, "static"), { recursive: true });

// Copy static assets
fs.cpSync(path.join(rootDir, "static"), path.join(outDir, "static"), { recursive: true });
if (fs.existsSync(path.join(rootDir, "manifest.json"))) {
  fs.copyFileSync(path.join(rootDir, "manifest.json"), path.join(outDir, "manifest.json"));
}
if (fs.existsSync(path.join(rootDir, "service-worker.js"))) {
  fs.copyFileSync(path.join(rootDir, "service-worker.js"), path.join(outDir, "service-worker.js"));
}

// Generate runtime config from NEXT_PUBLIC_BACKEND_URL
const configJs = `window.NEXT_PUBLIC_BACKEND_URL = ${JSON.stringify(backendUrl)};\n`;
fs.writeFileSync(path.join(outDir, "static", "config.js"), configJs, "utf-8");

// Copy entry HTML for static Vercel hosting & rewrite Flask static URLs
let indexHtml = fs.readFileSync(path.join(rootDir, "templates", "index.html"), "utf-8");
indexHtml = indexHtml
  .replace(/\{\{\s*url_for\('static',\s*filename='([^']+)'\)\s*\}\}/g, "/static/$1")
  .replace(/\{%[\s\S]*?%\}/g, "")
  .replace(/\{\{[\s\S]*?\}\}/g, "");
fs.writeFileSync(path.join(outDir, "index.html"), indexHtml, "utf-8");

console.log(`Built Vercel frontend in ${outDir} (NEXT_PUBLIC_BACKEND_URL=${backendUrl || "<relative>"})`);
