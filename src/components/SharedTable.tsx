"use client";
import { useEffect, useState } from "react";
import Experience from "./Experience";
import { DEMO_TABLE } from "@/lib/demo-table";
import { paramToTable } from "@/lib/share";
import type { TableData } from "@/lib/types";

export default function SharedTable({ id }: { id: string }) {
  const [table, setTable] = useState<TableData | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    (async () => {
      if (id === "family") return setTable(DEMO_TABLE);
      const hash = location.hash.slice(1);
      if (hash) {
        const t = await paramToTable(hash, id);
        if (t) return setTable(t);
      }
      if (id && id !== "s") {
        try {
          const r = await fetch(`/api/tables?id=${encodeURIComponent(id)}`, { cache: "no-store" });
          if (r.ok) {
            const t = (await r.json()) as TableData;
            if (t && Array.isArray(t.places)) return setTable(t);
          }
        } catch {
          /* fall through to missing */
        }
      }
      setMissing(true);
    })();
  }, [id]);

  if (missing)
    return (
      <main className="missing">
        <h1>This table couldn&apos;t be found</h1>
        <a className="btn btn-primary" href="/">
          Visit the family table
        </a>
      </main>
    );
  if (!table) return <div className="scene-loading">Loading the table…</div>;
  return <Experience initialTable={table} skipIntro />;
}
