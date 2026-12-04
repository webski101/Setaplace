"use client";
import { useEffect, useRef, useState } from "react";
import { MAX_SEATS, SEAT_COLORS } from "@/lib/demo-table";
import { useUI } from "@/lib/store";
import type { Place, TripoFeature } from "@/lib/types";
import { placeholderFigurine, placeholderObject } from "@/lib/asset-map";

interface TaskView {
  id: string;
  kind: "figurine" | "memory";
  label: string;
  prompt: string;
  feature: TripoFeature;
  tripoTaskId?: string;
  status: "queued" | "running" | "success" | "failed";
  progress: number;
  modelUrl?: string;
  credits?: number;
  error?: string;
}

interface JobView {
  id: string;
  mode: "live" | "mock";
  status: string;
  tasks: TaskView[];
  packed: string;
  memory?: string;
  createdAt: number;
}

const RELATIONS = ["mother", "father", "grandmother", "grandfather", "sister", "brother", "friend", "teacher", "uncle", "aunt", "partner", "mentor"];

const FEATURE_LABEL: Record<TripoFeature, string> = {
  image_to_model: "Tripo image-to-model",
  text_to_model: "Tripo text-to-model",
  texture_model: "Tripo texture",
  convert_model: "Tripo convert",
  mock: "Demo preview (mock)",
};

const EXAMPLES = [
  "She walked me to school every morning and waited at the gate until I went in.",
  "He saved up for a year to buy me my first bicycle.",
  "My teacher stayed after class to help me with maths before my exams.",
];

export function GeneratePanel({ live }: { live: boolean }) {
  const open = useUI((s) => s.panelOpen);
  const setOpen = useUI((s) => s.setPanelOpen);
  const table = useUI((s) => s.table);
  const setTable = useUI((s) => s.setTable);
  const select = useUI((s) => s.select);

  const [name, setName] = useState("");
  const [relation, setRelation] = useState("mother");
  const [memory, setMemory] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [job, setJob] = useState<JobView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [added, setAdded] = useState<Place | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const finishedRef = useRef(false);

  const full = table.places.length >= MAX_SEATS;

  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  function reset() {
    if (pollRef.current) clearInterval(pollRef.current);
    finishedRef.current = false;
    setJob(null);
    setAdded(null);
    setError(null);
    setName("");
    setMemory("");
    setPhoto(null);
    setPhotoUrl(null);
  }

  async function onPhoto(file: File | null) {
    if (!file) return;
    try {
      const bmp = await createImageBitmap(file);
      const max = 1024;
      const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
      const c = document.createElement("canvas");
      c.width = Math.round(bmp.width * scale);
      c.height = Math.round(bmp.height * scale);
      c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
      const blob: Blob = await new Promise((res) => c.toBlob((b) => res(b!), "image/jpeg", 0.9));
      const f = new File([blob], "photo.jpg", { type: "image/jpeg" });
      setPhoto(f);
      setPhotoUrl(URL.createObjectURL(f));
    } catch {
      setPhoto(file);
      setPhotoUrl(URL.createObjectURL(file));
    }
  }

  function finish(j: JobView) {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const fig = j.tasks.find((t) => t.kind === "figurine");
    const objs = j.tasks.filter((t) => t.kind === "memory");
    const current = useUI.getState().table;
    const color = SEAT_COLORS[current.places.length % SEAT_COLORS.length];
    const place: Place = {
      id: `p_${Date.now().toString(36)}`,
      name,
      relation,
      memory,
      color,
      figurine: {
        url: fig?.modelUrl || placeholderFigurine(name),
        feature: fig?.modelUrl ? fig.feature : "mock",
        taskId: fig?.tripoTaskId,
        credits: fig?.credits,
      },
      objects: objs.map((o) => ({
        id: o.id,
        label: o.label,
        prompt: o.prompt,
        asset: {
          url: o.modelUrl || placeholderObject(o.label),
          feature: o.modelUrl ? o.feature : "mock",
          taskId: o.tripoTaskId,
          credits: o.credits,
        },
      })),
      createdAt: new Date().toISOString(),
    };
    setTable({ ...current, places: [...current.places, place] });
    setAdded(place);
    setTimeout(() => select(place.id), 400);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !memory.trim()) {
      setError("Add a name and a short memory.");
      return;
    }
    setSubmitting(true);
    finishedRef.current = false;
    try {
      const fd = new FormData();
      fd.set("name", name);
      fd.set("relation", relation);
      fd.set("memory", memory);
      if (photo) fd.set("photo", photo);
      const res = await fetch("/api/generate", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not start generation");
      setJob(data);
      pollRef.current = setInterval(async () => {
        try {
          const q = new URLSearchParams({ id: data.id });
          if (data.packed) q.set("t", data.packed);
          else {
            q.set("s", String(data.createdAt));
            q.set("m", memory);
          }
          const r = await fetch(`/api/generate?${q}`);
          if (!r.ok) return;
          const j: JobView = await r.json();
          setJob(j);
          if (j.status === "success" || j.status === "failed") {
            if (pollRef.current) clearInterval(pollRef.current);
            if (j.status === "success") finish(j);
          }
        } catch {
          /* keep polling */
        }
      }, 2000);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) return null;

  return (
    <div className="panel-backdrop">
      <aside className="panel" role="dialog" aria-label="Set a place">
        <button
          className="icon-btn panel-close"
          onClick={() => {
            setOpen(false);
            if (added) reset();
          }}
          aria-label="Close"
        >
          ×
        </button>

        {!job && (
          <form onSubmit={submit}>
            <p className="eyebrow">Set a place</p>
            <h2 className="panel-title">Who are you thankful for?</h2>
            <p className="panel-sub">
              Add a photo and a short memory. Tripo turns the photo into a 3D figurine and sculpts objects from your memory to
              place on their plate.
            </p>

            {full && <p className="error">The table is full ({MAX_SEATS} seats).</p>}

            <label className="field">
              <span>Their name</span>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Mama" maxLength={40} />
            </label>

            <label className="field">
              <span>They are my…</span>
              <select value={relation} onChange={(e) => setRelation(e.target.value)}>
                {RELATIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>A memory you&apos;re grateful for</span>
              <textarea
                value={memory}
                onChange={(e) => setMemory(e.target.value)}
                placeholder="e.g. She woke before sunrise to pack my lunch every school day."
                maxLength={400}
                rows={3}
              />
            </label>
            <div className="examples">
              {EXAMPLES.map((ex) => (
                <button type="button" key={ex} onClick={() => setMemory(ex)}>
                  {ex}
                </button>
              ))}
            </div>

            <div className="field">
              <span>Photo of them (optional)</span>
              <label className="photo-drop">
                {photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photoUrl} alt="Preview" />
                ) : (
                  <div className="photo-hint">
                    <strong>Upload a photo</strong>
                    <small>Tripo image-to-model turns it into a figurine. No photo? We sculpt one from your words.</small>
                  </div>
                )}
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => onPhoto(e.target.files?.[0] ?? null)} hidden />
              </label>
              <small className="fineprint">
                Only upload photos you have permission to use. Photos are sent to Tripo to generate the 3D model and are not stored by
                SetAPlace.
              </small>
            </div>

            {error && <p className="error">{error}</p>}

            <button className="btn btn-primary btn-block" disabled={submitting || full} type="submit">
              {submitting ? "Starting…" : "Set their place ✦"}
            </button>
            <p className="mode-note">
              {live ? "Live mode: real Tripo API generation (about 1–3 min)." : "Demo mode: no Tripo key configured, preview models are used."}
            </p>
          </form>
        )}

        {job && (
          <div>
            <p className="eyebrow">{added ? "Place set" : "Tripo is sculpting"}</p>
            <h2 className="panel-title">{added ? `Welcome to the table, ${added.name}` : `Setting a place for ${name}`}</h2>

            <ul className="tasks">
              {job.tasks.map((t) => (
                <li key={t.id} className={`task task-${t.status}`}>
                  <div className="task-head">
                    <span className="task-label">
                      {t.kind === "figurine" ? "Figurine · " : "On the plate · "}
                      {t.label}
                    </span>
                    <span className="task-feature">{FEATURE_LABEL[t.feature]}</span>
                  </div>
                  <div className="bar">
                    <div className="bar-fill" style={{ width: `${t.progress}%` }} />
                  </div>
                  <div className="task-foot">
                    <span>{t.status === "success" ? "Done" : t.status === "failed" ? "Failed" : `${t.progress}%`}</span>
                    {t.tripoTaskId && <TaskId id={t.tripoTaskId} />}
                    {typeof t.credits === "number" && <span>{t.credits} credits</span>}
                  </div>
                  {t.prompt && <p className="task-prompt">Prompt: “{t.prompt.split(", stylized")[0]}”</p>}
                  {t.error && <p className="error">{t.error}</p>}
                </li>
              ))}
            </ul>

            {job.mode === "mock" && (
              <p className="mode-note">Demo mode: progress is simulated and preview models are used until a Tripo API key is added.</p>
            )}

            {added && (
              <div className="panel-actions">
                <button
                  className="btn btn-primary"
                  onClick={() => {
                    setOpen(false);
                    reset();
                  }}
                >
                  See them at the table
                </button>
                <button className="btn" onClick={reset}>
                  Set another place
                </button>
              </div>
            )}
            {job.status === "failed" && !added && (
              <div className="panel-actions">
                <button className="btn" onClick={reset}>
                  Try again
                </button>
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}

/** Full Tripo task id, wrapping if needed; click to copy. */
function TaskId({ id }: { id: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="task-id"
      title="Tripo task id — click to copy"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(id);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          /* clipboard unavailable */
        }
      }}
    >
      <span className="task-id-label">Task ID</span>
      <code>{id}</code>
      <span className="task-id-copy">{copied ? "copied ✓" : "copy"}</span>
    </button>
  );
}
