import { head, put } from "@vercel/blob";

export function hasBlob(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

/**
 * Tripo output URLs expire after ~7 days, so finished GLBs are copied to
 * Vercel Blob when a Blob store is connected. Otherwise the Tripo URL is
 * returned as-is (fine for demos within the retention window).
 */
export async function persistModel(sourceUrl: string, key: string): Promise<{ url: string; persisted: boolean }> {
  if (!hasBlob()) return { url: sourceUrl, persisted: false };
  try {
    const res = await fetch(sourceUrl);
    if (!res.ok) throw new Error(`download failed ${res.status}`);
    const buf = await res.arrayBuffer();
    const blob = await put(`models/${key}.glb`, Buffer.from(buf), {
      access: "public",
      contentType: "model/gltf-binary",
      addRandomSuffix: true,
    });
    return { url: blob.url, persisted: true };
  } catch (err) {
    console.error("persistModel failed, falling back to source URL", err);
    return { url: sourceUrl, persisted: false };
  }
}

export async function persistJson(key: string, data: unknown): Promise<string | null> {
  if (!hasBlob()) return null;
  const blob = await put(`tables/${key}.json`, JSON.stringify(data), {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
  });
  return blob.url;
}

/** Resolve a blob-stored table by its short id (tables/<id>.json). */
export async function findTableUrl(id: string): Promise<string | null> {
  if (!hasBlob() || !/^[a-z0-9_]{1,64}$/i.test(id)) return null;
  try {
    const meta = await head(`tables/${id}.json`);
    return meta.url;
  } catch {
    return null;
  }
}

export async function readJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}
