/**
 * Minimal Tripo OpenAPI v3 client (https://openapi.tripo3d.com/v3).
 * Docs: https://developers.tripo3d.com/en/docs/quick-start
 *
 * Features used by SetAPlace:
 *  - POST /files                      upload a photo -> file_token
 *  - POST /generation/image-to-model  photo -> 3D figurine
 *  - POST /generation/text-to-model   memory text -> 3D memory objects
 *  - GET  /tasks/{task_id}            poll status / progress / output
 *  - GET  /account/balance            credit balance (spend tracking)
 */

const BASE = process.env.TRIPO_API_BASE || "https://openapi.tripo3d.com/v3";
export const TRIPO_MODEL = process.env.TRIPO_MODEL || "v3.1-20260211";

export class TripoError extends Error {
  constructor(
    message: string,
    public status?: number,
    public code?: number,
  ) {
    super(message);
    this.name = "TripoError";
  }
}

export function hasTripoKey(): boolean {
  return Boolean(process.env.TRIPO_API_KEY && process.env.TRIPO_API_KEY.trim());
}

function authHeaders(): Record<string, string> {
  const key = process.env.TRIPO_API_KEY?.trim();
  if (!key) throw new TripoError("TRIPO_API_KEY is not configured");
  return { Authorization: `Bearer ${key}` };
}

async function parse<T>(res: Response): Promise<T> {
  const text = await res.text();
  let json: { code?: number; message?: string; data?: T } = {};
  try {
    json = JSON.parse(text);
  } catch {
    throw new TripoError(`Tripo returned non-JSON (${res.status}): ${text.slice(0, 200)}`, res.status);
  }
  if (!res.ok || (json.code !== undefined && json.code !== 0)) {
    throw new TripoError(json.message || `Tripo error ${res.status}`, res.status, json.code);
  }
  return json.data as T;
}

export async function uploadFile(bytes: ArrayBuffer | Uint8Array, filename: string, mime: string): Promise<string> {
  const form = new FormData();
  form.append("file", new Blob([bytes as BlobPart], { type: mime }), filename);
  const res = await fetch(`${BASE}/files`, { method: "POST", headers: authHeaders(), body: form });
  const data = await parse<{ file_token: string }>(res);
  return data.file_token;
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { ...authHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return parse<T>(res);
}

export interface GenOptions {
  faceLimit?: number;
  textureQuality?: "fast" | "standard" | "detailed";
}

/** Photo (file_token or public URL) -> 3D figurine. */
export async function imageToModel(input: string, opts: GenOptions = {}): Promise<string> {
  const data = await postJson<{ task_id: string }>("/generation/image-to-model", {
    input,
    model: TRIPO_MODEL,
    texture: true,
    pbr: true,
    texture_quality: opts.textureQuality ?? "standard",
    face_limit: opts.faceLimit ?? 30000,
    compress: "geometry", // meshopt-compressed GLB: smaller downloads for share links
  });
  return data.task_id;
}

/** Text prompt -> 3D model. */
export async function textToModel(prompt: string, opts: GenOptions = {}): Promise<string> {
  const data = await postJson<{ task_id: string }>("/generation/text-to-model", {
    prompt: prompt.slice(0, 1024),
    model: TRIPO_MODEL,
    texture: true,
    pbr: true,
    texture_quality: opts.textureQuality ?? "standard",
    face_limit: opts.faceLimit ?? 20000,
    compress: "geometry",
  });
  return data.task_id;
}

export type TripoStatus = "queued" | "running" | "success" | "failed" | "cancelled" | string;

export interface TripoTask {
  task_id: string;
  type: string;
  status: TripoStatus;
  progress: number;
  error_code?: number;
  error_message?: string;
  output?: {
    model_url?: string;
    pbr_model?: string;
    base_model?: string;
    rendered_image_url?: string;
  };
  credits_consumed?: number;
  files_expired?: boolean;
}

export async function getTask(taskId: string): Promise<TripoTask> {
  const res = await fetch(`${BASE}/tasks/${encodeURIComponent(taskId)}`, { headers: authHeaders() });
  return parse<TripoTask>(res);
}

export async function getBalance(): Promise<{ balance: number; frozen: number }> {
  const res = await fetch(`${BASE}/account/balance`, { headers: authHeaders() });
  return parse<{ balance: number; frozen: number }>(res);
}

export function modelUrlOf(task: TripoTask): string | undefined {
  return task.output?.model_url || task.output?.pbr_model || task.output?.base_model;
}
