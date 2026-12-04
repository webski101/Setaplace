#!/usr/bin/env node
/**
 * Generates the pre-built Nigerian family table assets with the Tripo API (v3)
 * and saves them to public/models/demo/. Records task ids + credits in
 * docs/tripo-usage.json so the submission can show exactly what Tripo produced.
 *
 * Usage:
 *   TRIPO_API_KEY=... node scripts/generate-demo-assets.mjs            # all assets
 *   TRIPO_API_KEY=... node scripts/generate-demo-assets.mjs mama radio # subset
 *   node scripts/generate-demo-assets.mjs --dry-run                    # list plan only
 *
 * Portraits: put AI-generated / illustrated portraits (NOT real people's photos
 * without consent) in assets/portraits/<id>.png to use image-to-model; otherwise
 * the figurine is generated with text-to-model.
 */
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.TRIPO_API_BASE || "https://openapi.tripo3d.com/v3";
const MODEL = process.env.TRIPO_MODEL || "v3.1-20260211";
const KEY = process.env.TRIPO_API_KEY?.trim();
const STYLE = "stylized miniature collectible, warm hand-painted clay toy look, soft rounded shapes, plain background";

const ASSETS = [
  { id: "mama", kind: "figurine", prompt: `A heartwarming collectible figurine of a kind Nigerian mother in her 40s, full body standing, warm smile, wearing a colourful ankara wrapper and a matching gele head-tie, ${STYLE}` },
  { id: "papa", kind: "figurine", prompt: `A heartwarming collectible figurine of a gentle Nigerian father in his 50s, full body standing, warm smile, wearing a blue senator-style outfit and a yellow fila cap, ${STYLE}` },
  { id: "grandma", kind: "figurine", prompt: `A heartwarming collectible figurine of a sweet Nigerian grandmother, full body standing, kind smile, glasses, green patterned dress and green head-scarf, holding nothing, ${STYLE}` },
  { id: "sister", kind: "figurine", prompt: `A heartwarming collectible figurine of a cheerful Nigerian teenage girl, full body standing, bright smile, braided hair, purple and yellow ankara dress, ${STYLE}` },
  { id: "lunchbox", kind: "object", prompt: `a small metal school lunch box with a handle, slightly worn, cheerful red and cream colours, ${STYLE}` },
  { id: "radio", kind: "object", prompt: `a retro wooden tabletop radio with round dials and a speaker grille, ${STYLE}` },
  { id: "storybook", kind: "object", prompt: `an open storybook with a ribbon bookmark, warm paper pages, ${STYLE}` },
  { id: "mango", kind: "object", prompt: `a ripe mango with a green leaf, ${STYLE}` },
  { id: "umbrella", kind: "object", prompt: `a bright open umbrella with a curved wooden handle, colourful panels, ${STYLE}` },
];

const args = process.argv.slice(2);
const dry = args.includes("--dry-run");
const only = args.filter((a) => !a.startsWith("--"));
const plan = ASSETS.filter((a) => only.length === 0 || only.includes(a.id));

async function api(pathname, init = {}) {
  const res = await fetch(`${BASE}${pathname}`, {
    ...init,
    headers: { Authorization: `Bearer ${KEY}`, ...(init.headers || {}) },
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || (json.code !== undefined && json.code !== 0)) {
    throw new Error(`Tripo ${pathname} failed: HTTP ${res.status} code=${json.code} ${json.message || ""}`);
  }
  return json.data;
}

async function uploadPortrait(file) {
  const form = new FormData();
  const buf = fs.readFileSync(file);
  const mime = file.endsWith(".png") ? "image/png" : "image/jpeg";
  form.append("file", new Blob([buf], { type: mime }), path.basename(file));
  const data = await api("/files", { method: "POST", body: form });
  return data.file_token;
}

async function startTask(asset) {
  const portrait = ["png", "jpg", "jpeg"].map((e) => `assets/portraits/${asset.id}.${e}`).find((f) => fs.existsSync(f));
  if (asset.kind === "figurine" && portrait) {
    const token = await uploadPortrait(portrait);
    const data = await api("/generation/image-to-model", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ input: token, model: MODEL, texture: true, pbr: true, face_limit: 30000, compress: "geometry" }),
    });
    return { taskId: data.task_id, feature: "image_to_model", source: portrait };
  }
  const data = await api("/generation/text-to-model", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: asset.prompt, model: MODEL, texture: true, pbr: true, face_limit: asset.kind === "figurine" ? 30000 : 20000, compress: "geometry" }),
  });
  return { taskId: data.task_id, feature: "text_to_model", source: "prompt" };
}

async function waitFor(taskId) {
  for (;;) {
    const t = await api(`/tasks/${taskId}`);
    process.stdout.write(`\r  ${taskId.slice(0, 8)} ${t.status} ${t.progress ?? 0}%   `);
    if (t.status === "success") return t;
    if (["failed", "cancelled", "banned", "expired"].includes(t.status)) {
      throw new Error(`task ${taskId} ${t.status}: ${t.error_message || ""}`);
    }
    await new Promise((r) => setTimeout(r, 4000));
  }
}

async function download(url, dest) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`download failed ${res.status}`);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
}

const usageFile = "docs/tripo-usage.json";
const usage = fs.existsSync(usageFile) ? JSON.parse(fs.readFileSync(usageFile, "utf8")) : { runs: [] };

console.log(`Plan: ${plan.map((p) => p.id).join(", ")}`);
if (dry) process.exit(0);
if (!KEY) {
  console.error("TRIPO_API_KEY is not set.");
  process.exit(1);
}

const before = await api("/account/balance");
console.log(`Balance before: ${before.balance} credits`);

const started = [];
for (const asset of plan) {
  const s = await startTask(asset);
  console.log(`started ${asset.id}: ${s.feature} task ${s.taskId}`);
  started.push({ asset, ...s });
}

const run = { at: new Date().toISOString(), assets: [] };
for (const s of started) {
  const t = await waitFor(s.taskId);
  const url = t.output?.model_url || t.output?.pbr_model || t.output?.base_model;
  const dest = `public/models/demo/${s.asset.id}.glb`;
  await download(url, dest);
  console.log(`\n  saved ${dest} (${(fs.statSync(dest).size / 1024).toFixed(0)} KB), credits ${t.credits_consumed ?? "?"}`);
  run.assets.push({
    id: s.asset.id,
    feature: s.feature,
    source: s.source,
    taskId: s.taskId,
    credits: t.credits_consumed,
    file: dest,
    prompt: s.source === "prompt" ? s.asset.prompt : undefined,
  });
}

const after = await api("/account/balance");
run.balanceBefore = before.balance;
run.balanceAfter = after.balance;
run.creditsUsed = Number((before.balance - after.balance).toFixed(2));
usage.runs.push(run);
fs.mkdirSync("docs", { recursive: true });
fs.writeFileSync(usageFile, JSON.stringify(usage, null, 2));
console.log(`Balance after: ${after.balance} credits. Used this run: ${run.creditsUsed}. Log: ${usageFile}`);
console.log("Next: set feature to the Tripo feature in src/lib/demo-table.ts for each regenerated asset.");
