# Submission draft — Tripo Hackathon @ UCLA, Track 1 (Tripo API Challenge)

**Project name:** SetAPlace

**One-line pitch:** Set a place at a 3D gratitude dinner table for someone you're thankful for: Tripo turns their photo into a figurine and your memory into objects on their plate, and you share the table with a link.

**Description:**
SetAPlace is a shareable 3D gratitude dinner table. You choose someone you're thankful for, upload a photo and write a short memory. The Tripo API (v3) turns the photo into a 3D figurine with image-to-model, and text-to-model sculpts one or two objects drawn from the memory, like a lunch box, an old radio or an umbrella, which are placed on that person's plate. The app opens on a pre-built Nigerian family table (the Adeyemi family, fictional illustrated characters), so visitors see a full table right away. Anyone with the share link can orbit the table or take a slow walk-around tour and read each memory.

**How Tripo is used:**
- `POST /v3/files` — upload the photo
- `POST /v3/generation/image-to-model` — photo → figurine
- `POST /v3/generation/text-to-model` — memory → objects on the plate (and a figurine when there's no photo)
- `GET /v3/tasks/{id}` — live progress shown per task in the UI
- Web-optimised output (meshopt compression, sensible face limits)

**Links:**
- Live demo: https://setaplace.vercel.app
- Public repo: https://github.com/webski101/setaplace
- Demo video: <VIDEO_URL>
- Shared table from the demo video (family + Uncle Tunde, added live): https://setaplace.vercel.app/t/e43j5ih01z

**Tripo task ids from the demo video's live generation (Uncle Tunde):**
- Figurine (image-to-model): `2c7c564e-a847-47fc-a14b-2b139a908971`
- Savings tin (text-to-model): `6b3c6b38-94d7-4057-ab11-0e9b866d7655`
- Bicycle (text-to-model): `703fd729-538c-4ab6-8f82-b36d90d14cec`

The 9 pre-built family-table assets are listed with their task ids in `docs/tripo-usage.json`.

**Team:** solo — Chisom Mmadubuike
