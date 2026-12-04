"use client";
import { useEffect, useState } from "react";
import { seatAngle, useUI } from "@/lib/store";
import { tableToParam } from "@/lib/share";

export function TopBar({ onShare }: { onShare: () => void }) {
  const table = useUI((s) => s.table);
  const setPanelOpen = useUI((s) => s.setPanelOpen);
  const mode = useUI((s) => s.cameraMode);
  const setMode = useUI((s) => s.setCameraMode);
  const labels = useUI((s) => s.labels);
  const toggleLabels = useUI((s) => s.toggleLabels);
  const select = useUI((s) => s.select);

  return (
    <header className="topbar">
      <button className="brand" onClick={() => select(null)} aria-label="Overview">
        <span className="brand-mark">✦</span>
        <span>
          <strong>SetAPlace</strong>
          <small>{table.title}</small>
        </span>
      </button>
      <nav className="topbar-actions">
        <button className={`btn btn-ghost ${mode === "tour" ? "is-on" : ""}`} onClick={() => setMode(mode === "tour" ? "orbit" : "tour")}>
          {mode === "tour" ? "❚❚ Pause tour" : "↻ Walk around"}
        </button>
        <button className={`btn btn-ghost hide-sm ${labels ? "is-on" : ""}`} onClick={toggleLabels}>
          Labels
        </button>
        <button className="btn btn-ghost" onClick={onShare}>
          Share
        </button>
        <button className="btn btn-primary" onClick={() => setPanelOpen(true)}>
          + Set a place
        </button>
      </nav>
    </header>
  );
}

export function SeatStrip() {
  const table = useUI((s) => s.table);
  const selectedId = useUI((s) => s.selectedId);
  const select = useUI((s) => s.select);
  return (
    <div className="seat-strip" role="tablist" aria-label="Places at the table">
      <button className={`seat-chip ${!selectedId ? "is-active" : ""}`} onClick={() => select(null)}>
        Whole table
      </button>
      {table.places.map((p) => (
        <button
          key={p.id}
          className={`seat-chip ${selectedId === p.id ? "is-active" : ""}`}
          style={{ ["--chip" as string]: p.color }}
          onClick={() => select(selectedId === p.id ? null : p.id)}
        >
          <span className="dot" />
          {p.name}
        </button>
      ))}
    </div>
  );
}

export function MemoryCard() {
  const table = useUI((s) => s.table);
  const selectedId = useUI((s) => s.selectedId);
  const select = useUI((s) => s.select);
  const idx = table.places.findIndex((p) => p.id === selectedId);
  if (idx < 0) return null;
  const p = table.places[idx];
  const n = table.places.length;
  const go = (d: number) => select(table.places[(idx + d + n) % n].id);
  void seatAngle;

  return (
    <article className="memory-card" style={{ ["--accent" as string]: p.color }}>
      <button className="icon-btn memory-close" onClick={() => select(null)} aria-label="Close memory">
        ×
      </button>
      <p className="eyebrow">A place set for</p>
      <h2>{p.name}</h2>
      <p className="relation">my {p.relation}</p>
      <blockquote>“{p.memory}”</blockquote>
      {p.objects.length > 0 && (
        <div className="memory-objects">
          <span>On their plate:</span>
          {p.objects.map((o) => (
            <span key={o.id} className="pill">
              {o.label}
            </span>
          ))}
        </div>
      )}
      <p className="tripo-credit">
        Figurine: {featureName(p.figurine.feature)}
        {p.objects.length > 0 && <> · Memory objects: {featureName(p.objects[0].asset?.feature ?? "text_to_model")}</>}
      </p>
      <div className="memory-nav">
        <button className="btn btn-ghost" onClick={() => go(-1)}>
          ← Previous
        </button>
        <span>
          {idx + 1} / {n}
        </span>
        <button className="btn btn-ghost" onClick={() => go(1)}>
          Next →
        </button>
      </div>
    </article>
  );
}

function featureName(f: string) {
  switch (f) {
    case "image_to_model":
      return "Tripo image-to-model";
    case "text_to_model":
      return "Tripo text-to-model";
    case "mock":
      return "preview model (Tripo key pending)";
    default:
      return `Tripo ${f}`;
  }
}

export function Intro({ onStart }: { onStart: () => void }) {
  const table = useUI((s) => s.table);
  const done = useUI((s) => s.introDone);
  const [hide, setHide] = useState(false);
  useEffect(() => {
    if (done) {
      const t = setTimeout(() => setHide(true), 900);
      return () => clearTimeout(t);
    }
  }, [done]);
  if (hide) return null;
  return (
    <div className={`intro ${done ? "intro-out" : ""}`}>
      <div className="intro-inner">
        <p className="eyebrow">A 3D gratitude table · made with Tripo AI</p>
        <h1>
          Set a place for <em>someone you&apos;re thankful for</em>
        </h1>
        <p className="intro-msg">{table.message || `Hosted by ${table.host}`}</p>
        <button className="btn btn-primary btn-lg" onClick={onStart}>
          Take a seat at the table
        </button>
        <p className="intro-hint">Drag to orbit · click a place to read its memory</p>
      </div>
    </div>
  );
}

export function ShareDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const table = useUI((s) => s.table);
  const [url, setUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [storedInBlob, setStoredInBlob] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    (async () => {
      const param = await tableToParam(table);
      let link = `${location.origin}/t/s#${param}`;
      // Prefer a short blob-backed link when storage is connected.
      try {
        const r = await fetch("/api/tables", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(table) });
        const j = await r.json();
        if (j.stored && j.id) {
          link = `${location.origin}/t/${j.id}`;
          if (!cancelled) setStoredInBlob(true);
        } else if (!cancelled) setStoredInBlob(false);
      } catch {
        /* fall back to hash link */
      }
      if (!cancelled) setUrl(link);
    })();
    return () => {
      cancelled = true;
    };
  }, [open, table]);

  if (!open) return null;
  return (
    <div className="panel-backdrop center" onClick={onClose}>
      <div className="share-dialog" onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn panel-close" onClick={onClose} aria-label="Close">
          ×
        </button>
        <p className="eyebrow">Share the table</p>
        <h2 className="panel-title">Invite them to walk around</h2>
        <p className="panel-sub">Anyone with this link can orbit the table and read every memory. No sign-in needed.</p>
        <div className="share-row">
          <input readOnly value={url || "Preparing link…"} onFocus={(e) => e.target.select()} />
          <button
            className="btn btn-primary"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(url);
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              } catch {
                /* ignore */
              }
            }}
          >
            {copied ? "Copied ✓" : "Copy"}
          </button>
        </div>
        <p className="fineprint">
          {storedInBlob
            ? "This short link opens the table saved in SetAPlace's cloud storage (Vercel Blob). No account needed."
            : "The whole table is stored inside the link itself, so it works without an account."}
        </p>
      </div>
    </div>
  );
}
