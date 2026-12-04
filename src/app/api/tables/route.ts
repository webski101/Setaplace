import { NextRequest, NextResponse } from "next/server";
import { hasBlob, persistJson, readJson } from "@/lib/storage";
import { newId } from "@/lib/jobs";
import type { TableData } from "@/lib/types";

export const dynamic = "force-dynamic";

/** Save a table to Vercel Blob (if connected). Returns a short id for /t/<id>. */
export async function POST(req: NextRequest) {
  const table = (await req.json()) as TableData;
  if (!table || !Array.isArray(table.places)) return NextResponse.json({ error: "Invalid table" }, { status: 400 });
  if (!hasBlob()) return NextResponse.json({ stored: false });
  const id = newId();
  const url = await persistJson(id, { ...table, id });
  return NextResponse.json({ stored: Boolean(url), id, url });
}

/** Load a blob-stored table: ?id=<id>&u=<blob url>. */
export async function GET(req: NextRequest) {
  const u = req.nextUrl.searchParams.get("u");
  if (!u) return NextResponse.json({ error: "missing u" }, { status: 400 });
  // Only allow reading from Vercel Blob hosts.
  let host = "";
  try {
    host = new URL(u).host;
  } catch {
    return NextResponse.json({ error: "bad url" }, { status: 400 });
  }
  if (!host.endsWith(".blob.vercel-storage.com")) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const data = await readJson<TableData>(u);
  if (!data) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json(data);
}
