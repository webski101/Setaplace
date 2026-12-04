"use client";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useUI } from "@/lib/store";
import type { TableData } from "@/lib/types";
import { GeneratePanel } from "./ui/GeneratePanel";
import { Intro, MemoryCard, SeatStrip, ShareDialog, TopBar } from "./ui/Overlay";

const TableScene = dynamic(() => import("./scene/TableScene"), {
  ssr: false,
  loading: () => <div className="scene-loading">Setting the table…</div>,
});

export default function Experience({ initialTable, skipIntro = false }: { initialTable: TableData; skipIntro?: boolean }) {
  const setTable = useUI((s) => s.setTable);
  const introDone = useUI((s) => s.introDone);
  const setIntroDone = useUI((s) => s.setIntroDone);
  const [shareOpen, setShareOpen] = useState(false);
  const [live, setLive] = useState(false);

  useEffect(() => {
    setTable(initialTable);
    if (skipIntro) setIntroDone(true);
  }, [initialTable, setTable, skipIntro, setIntroDone]);

  useEffect(() => {
    fetch("/api/config")
      .then((r) => r.json())
      .then((c) => setLive(c.tripo === "live"))
      .catch(() => {});
  }, []);

  // Keyboard: arrows move between places, Esc closes.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = useUI.getState();
      if ((e.target as HTMLElement)?.tagName === "INPUT" || (e.target as HTMLElement)?.tagName === "TEXTAREA") return;
      const n = s.table.places.length;
      if (!n) return;
      const idx = s.table.places.findIndex((p) => p.id === s.selectedId);
      if (e.key === "ArrowRight") s.select(s.table.places[(idx + 1 + n) % n].id);
      if (e.key === "ArrowLeft") s.select(s.table.places[(idx - 1 + n) % n].id);
      if (e.key === "Escape") s.select(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <main className="experience">
      <div className="scene-wrap">
        <TableScene />
      </div>
      {introDone && (
        <>
          <TopBar onShare={() => setShareOpen(true)} />
          <SeatStrip />
          <MemoryCard />
        </>
      )}
      <Intro onStart={() => setIntroDone(true)} />
      <GeneratePanel live={live} />
      <ShareDialog open={shareOpen} onClose={() => setShareOpen(false)} />
      <footer className="credit">3D models generated with the Tripo API</footer>
    </main>
  );
}
