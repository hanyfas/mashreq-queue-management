#!/usr/bin/env node
/**
 * Writes screen backend URL + Base64-encoded API key into index.html and cms.html (field `h`, not plaintext).
 * Key source (first match): env SCREEN_API_KEY, or one-line file scripts/.embedded-key.local (gitignored).
 *   SCREEN_API_KEY='secret' node scripts/inject-embedded-defaults.js
 *   SCREEN_BACKEND_URL=https://...  (optional)
 */
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const indexPath = path.join(root, "index.html");
const cmsPath = path.join(root, "cms.html");
const localKeyPath = path.join(__dirname, ".embedded-key.local");

const url = (process.env.SCREEN_BACKEND_URL || "https://studio-4604355629-9a458.web.app")
  .trim()
  .replace(/\/+$/, "");

let apiKey = (process.env.SCREEN_API_KEY || "").trim();
if (!apiKey && fs.existsSync(localKeyPath)) {
  apiKey = fs.readFileSync(localKeyPath, "utf8").trim();
}

const h = apiKey ? Buffer.from(apiKey, "utf8").toString("base64") : "";

const blob = "window.__EMBEDDED_SCREEN_DEFAULTS__ = " + JSON.stringify({ url, h });
const re = /window\.__EMBEDDED_SCREEN_DEFAULTS__\s*=\s*\{[^}]*\}/;

let html = fs.readFileSync(indexPath, "utf8");
if (!re.test(html)) {
  console.error("Could not find window.__EMBEDDED_SCREEN_DEFAULTS__ = {...} in index.html");
  process.exit(1);
}
html = html.replace(re, blob);
fs.writeFileSync(indexPath, html, "utf8");
console.log("Updated index.html embedded defaults:", url, h ? "(key stored as Base64 in h)" : "(h empty — set scripts/.embedded-key.local or SCREEN_API_KEY)");

if (fs.existsSync(cmsPath)) {
  let cmsHtml = fs.readFileSync(cmsPath, "utf8");
  if (re.test(cmsHtml)) {
    cmsHtml = cmsHtml.replace(re, blob);
    fs.writeFileSync(cmsPath, cmsHtml, "utf8");
    console.log("Updated cms.html embedded defaults (same bundle).");
  } else {
    console.warn("cms.html: no __EMBEDDED_SCREEN_DEFAULTS__ marker — skipped.");
  }
}
