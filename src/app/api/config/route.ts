import { NextResponse } from "next/server";
import { hasTripoKey } from "@/lib/tripo";
import { hasBlob } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    tripo: hasTripoKey() ? "live" : "mock",
    storage: hasBlob() ? "blob" : "local",
  });
}
