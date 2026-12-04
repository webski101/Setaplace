# SetAPlace — a 3D gratitude dinner table

**Set a place for someone you're thankful for.** Upload a photo and write a short memory: the **Tripo API** turns the photo into a 3D figurine (image-to-model) and sculpts 1–2 objects from the memory (text-to-model) that sit on their plate. Share the link and friends and family can orbit or walk around the table and read every memory.

Built for the **Tripo Hackathon @ UCLA — "Gratitude in Every Dimension"**, Track 1 (Tripo API Challenge).

- Live app: https://setaplace.vercel.app
- Stack: Next.js 16 (App Router) · React Three Fiber / drei · Three.js · Zustand · Vercel

## Demo steps (for judges)

1. Open the live URL. The intro shows the pre-built **Adeyemi family table** (fictional Nigerian family). Click **Take a seat at the table**.
2. Drag to orbit, scroll to zoom. Click **↻ Walk around** for a slow automatic tour.
3. Click a figurine or a name chip at the bottom (Mama, Papa, Grandma, Ada) to fly to that place and read the memory card. Use **← Previous / Next →** or the arrow keys.
4. Click **+ Set a place**. Enter a name, relationship and a memory (try an example chip), optionally add a photo, then **Set their place ✦**.
5. Watch the generation progress for the figurine and the memory objects, with the Tripo feature and task id for each.
6. When it's done the new place pops into an empty seat. Click **Share** to copy a link that contains the whole table.

## How it uses Tripo

| Step | Tripo v3 endpoint | Purpose |
| --- | --- | --- |
| Photo upload | `POST /v3/files` | Turns the uploaded photo into a `file_token` |
| Figurine | `POST /v3/generation/image-to-model` | Photo → 3D figurine of the person |
| Figurine (no photo) | `POST /v3/generation/text-to-model` | Words → stylized figurine |
| Memory objects | `POST /v3/generation/text-to-model` | 1–2 objects derived from the memory text, placed on the plate |
| Progress | `GET /v3/tasks/{task_id}` | Status, progress %, output GLB, credits consumed |
| Spend tracking | `GET /v3/account/balance` | Used by the asset script to log credits used |

Model: `v3.1-20260211` (H3.1). Output is requested with `compress: "geometry"` (meshopt) and a face limit suited to the web, so GLBs stay small.

Memory → objects: `src/lib/memory.ts` maps keywords in the memory (lunch, radio, umbrella, bicycle, corn…) to concrete object prompts, so no extra LLM cost is needed.

## Architecture

```
Browser (R3F scene) ──POST /api/generate──▶ Next.js route ──▶ Tripo v3 (upload, image-to-model, text-to-model)
        │  polls GET /api/generate?id=…&t=<tripo task ids>          │
        ◀──────────────────────────────────────────────────────────┘
        │  finished GLB → copied to Vercel Blob if BLOB_READ_WRITE_TOKEN is set
        └── Share: short Vercel Blob link /t/<id> when Blob is connected, else table deflate-compressed into the URL hash (/t/s#…)
```

- **Mock mode:** if `TRIPO_API_KEY` is not set, `/api/generate` simulates progress and uses hand-built clay-style preview GLBs (`public/models/placeholder`). The UI clearly labels this "Demo preview (mock)".
- **Serverless-safe polling:** the client sends the Tripo task ids back when polling, so it works across serverless instances.
- **Spend guard:** `TRIPO_DAILY_TASK_LIMIT` caps how many Tripo tasks the live flow starts per day.

## Run locally

```bash
npm install
cp .env.example .env.local   # add TRIPO_API_KEY for live generation (optional)
npm run dev                  # http://localhost:3000
```

## Generate the pre-built table with Tripo

```bash
# optional: illustrated portraits (AI-generated, not real people) in assets/portraits/mama.png etc.
TRIPO_API_KEY=... node scripts/generate-demo-assets.mjs            # all 9 demo assets
TRIPO_API_KEY=... node scripts/generate-demo-assets.mjs mama radio # a subset
node scripts/generate-demo-assets.mjs --dry-run                   # show plan only
```

The script downloads the GLBs into `public/models/demo/` and writes task ids and credits to `docs/tripo-usage.json`. Then set `feature` for each regenerated asset in `src/lib/demo-table.ts` to `image_to_model` or `text_to_model`.

Current state: all 9 demo assets in `public/models/demo/` are real Tripo **text-to-model** outputs (20 credits each, 180 credits ≈ $1.80 total; balance 1000 → 820). They were web-optimised with gltf-transform (meshopt + WebP textures at 1024px), shrinking ~24 MB to ~2.4 MB with no visible quality loss. Original Tripo downloads are kept outside the repo.

`scripts/proc-assets.mjs` rebuilds the preview (placeholder) GLBs.

## Privacy

Photos are sent to Tripo only to generate the 3D model and are not stored by SetAPlace. The demo family is fictional; no real people's photos are used.
