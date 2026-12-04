import type { TableData } from "./types";
import { hasBlob } from "./storage";

/** Compact share payload: keeps URLs short by using relative paths and dropping prompts. */
export interface SharePayload {
  v: 1;
  t: string; // title
  h: string; // host
  m?: string; // message
  p: {
    n: string;
    r: string;
    m: string;
    c: string;
    f: string;
    ff?: string;
    o: [string, string][]; // [label, url]
  }[];
}

export function encodeTable(table: TableData): SharePayload {
  return {
    v: 1,
    t: table.title,
    h: table.host,
    m: table.message,
    p: table.places.map((p) => ({
      n: p.name,
      r: p.relation,
      m: p.memory,
      c: p.color,
      f: p.figurine.url,
      ff: p.figurine.feature,
      o: p.objects.filter((o) => o.asset?.url).map((o) => [o.label, o.asset!.url] as [string, string]),
    })),
  };
}

export function decodeTable(payload: SharePayload, id: string): TableData {
  return {
    id,
    title: payload.t,
    host: payload.h,
    message: payload.m,
    places: payload.p.map((p, i) => ({
      id: `p${i}`,
      name: p.n,
      relation: p.r,
      memory: p.m,
      color: p.c,
      figurine: { url: p.f, feature: (p.ff as TableData["places"][number]["figurine"]["feature"]) || "text_to_model" },
      objects: p.o.map(([label, url], j) => ({
        id: `p${i}o${j}`,
        label,
        prompt: "",
        asset: { url, feature: "text_to_model" },
      })),
      createdAt: "",
    })),
  };
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(s: string): Uint8Array {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function pipe(bytes: Uint8Array, stream: TransformStream<Uint8Array, Uint8Array>): Promise<Uint8Array> {
  const writer = stream.writable.getWriter();
  writer.write(bytes as Uint8Array<ArrayBuffer>).catch(() => {});
  writer.close().catch(() => {});
  const reader = stream.readable.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    chunks.push(value);
    total += value.length;
  }
  const out = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) {
    out.set(c, off);
    off += c.length;
  }
  return out;
}

/** Encode a table into a URL-safe string (deflate-compressed JSON). */
export async function tableToParam(table: TableData): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(encodeTable(table)));
  if (typeof CompressionStream !== "undefined") {
    const compressed = await pipe(json, new CompressionStream("deflate-raw") as unknown as TransformStream<Uint8Array, Uint8Array>);
    return "z" + toBase64Url(compressed);
  }
  return "j" + toBase64Url(json);
}

export async function paramToTable(param: string, id = "shared"): Promise<TableData | null> {
  try {
    const kind = param[0];
    const bytes = fromBase64Url(param.slice(1));
    let json: Uint8Array;
    if (kind === "z") {
      json = await pipe(bytes, new DecompressionStream("deflate-raw") as unknown as TransformStream<Uint8Array, Uint8Array>);
    } else {
      json = bytes;
    }
    const payload = JSON.parse(new TextDecoder().decode(json)) as SharePayload;
    if (payload.v !== 1 || !Array.isArray(payload.p)) return null;
    return decodeTable(payload, id);
  } catch {
    return null;
  }
}

export { hasBlob };
