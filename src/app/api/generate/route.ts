import { NextRequest, NextResponse } from "next/server";
import { deriveMemoryObjects, figurinePrompt } from "@/lib/memory";
import { aggregate, allowGeneration, jobs, mockProgress, newId } from "@/lib/jobs";
import { getTask, hasTripoKey, imageToModel, modelUrlOf, textToModel, TripoError, uploadFile } from "@/lib/tripo";
import { persistModel } from "@/lib/storage";
import type { GenerationJob, JobTask } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

function clean(s: unknown, max: number): string {
  return String(s ?? "").replace(/\s+/g, " ").trim().slice(0, max);
}

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const name = clean(form.get("name"), 40);
    const relation = clean(form.get("relation"), 40);
    const memory = clean(form.get("memory"), 400);
    const photo = form.get("photo");
    const hasPhoto = photo instanceof File && photo.size > 0;

    if (!name) return NextResponse.json({ error: "Please add a name." }, { status: 400 });
    if (!memory) return NextResponse.json({ error: "Please write a short memory." }, { status: 400 });
    if (hasPhoto) {
      if (photo.size > MAX_PHOTO_BYTES) return NextResponse.json({ error: "Photo must be under 8 MB." }, { status: 400 });
      if (!/^image\/(png|jpe?g|webp)$/.test(photo.type))
        return NextResponse.json({ error: "Photo must be a PNG, JPEG or WebP image." }, { status: 400 });
    }

    const objects = deriveMemoryObjects(memory, 2);
    const live = hasTripoKey();
    if (live && !allowGeneration(1 + objects.length)) {
      return NextResponse.json({ error: "Daily generation limit reached. Please try again tomorrow." }, { status: 429 });
    }

    const id = newId("job");
    const tasks: JobTask[] = [
      {
        id: `${id}_fig`,
        kind: "figurine",
        label: hasPhoto ? `${name}'s figurine (from photo)` : `${name}'s figurine`,
        prompt: figurinePrompt(name, relation, memory),
        feature: live ? (hasPhoto ? "image_to_model" : "text_to_model") : "mock",
        status: "queued",
        progress: 0,
      },
      ...objects.map<JobTask>((o, i) => ({
        id: `${id}_obj${i}`,
        kind: "memory",
        label: o.label,
        prompt: o.prompt,
        feature: live ? "text_to_model" : "mock",
        status: "queued",
        progress: 0,
      })),
    ];

    if (live) {
      let fileToken: string | undefined;
      if (hasPhoto) {
        const buf = await photo.arrayBuffer();
        const ext = photo.type === "image/png" ? "png" : photo.type === "image/webp" ? "webp" : "jpg";
        fileToken = await uploadFile(buf, `photo.${ext}`, photo.type);
      }
      // Start all Tripo tasks in parallel.
      await Promise.all(
        tasks.map(async (t) => {
          if (t.kind === "figurine" && fileToken) {
            t.tripoTaskId = await imageToModel(fileToken);
          } else {
            t.tripoTaskId = await textToModel(t.prompt);
          }
          t.status = "queued";
        }),
      );
    }

    const job: GenerationJob = {
      id,
      mode: live ? "live" : "mock",
      status: "queued",
      tasks,
      createdAt: Date.now(),
      input: { name, relation, memory, hasPhoto },
    };
    jobs.set(id, job);
    return NextResponse.json(publicJob(job));
  } catch (err) {
    const e = err as TripoError;
    console.error("generate failed", e);
    return NextResponse.json(
      { error: e.message || "Generation failed", code: e.code, status: e.status },
      { status: 502 },
    );
  }
}

/**
 * Poll a job. Because serverless instances don't share memory, the client passes
 * the Tripo task ids: ?id=<job>&t=<taskId:kind:label,...>
 */
export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id") || "";
  let job = jobs.get(id);

  if (!job) {
    const packed = req.nextUrl.searchParams.get("t");
    const started = Number(req.nextUrl.searchParams.get("s"));
    if (!packed && started > 0) {
      // Mock job on a different serverless instance: rebuild it from the start time in the URL.
      const objects = deriveMemoryObjects(req.nextUrl.searchParams.get("m") || "", 2);
      const tasks: JobTask[] = [
        { id: `${id}_fig`, kind: "figurine", label: "Figurine", prompt: "", feature: "mock", status: "queued", progress: 0 },
        ...objects.map<JobTask>((o, i) => ({
          id: `${id}_obj${i}`,
          kind: "memory",
          label: o.label,
          prompt: o.prompt,
          feature: "mock",
          status: "queued",
          progress: 0,
        })),
      ];
      job = {
        id,
        mode: "mock",
        status: "queued",
        tasks,
        createdAt: started,
        input: { name: "", relation: "", memory: "", hasPhoto: false },
      };
      jobs.set(id, job);
    }
  }

  if (!job) {
    const packed = req.nextUrl.searchParams.get("t");
    if (!packed || !hasTripoKey()) return NextResponse.json({ error: "Unknown job" }, { status: 404 });
    const tasks: JobTask[] = packed.split(",").map((part, i) => {
      const [tripoTaskId, kind, label] = part.split(":");
      return {
        id: `${id}_${i}`,
        kind: kind === "figurine" ? "figurine" : "memory",
        label: decodeURIComponent(label || ""),
        prompt: "",
        feature: kind === "figurine" ? "image_to_model" : "text_to_model",
        tripoTaskId,
        status: "queued",
        progress: 0,
      };
    });
    job = {
      id,
      mode: "live",
      status: "queued",
      tasks,
      createdAt: Date.now(),
      input: { name: "", relation: "", memory: "", hasPhoto: false },
    };
    jobs.set(id, job);
  }

  if (job.mode === "mock") {
    job.tasks = job.tasks.map((t, i) => {
      const m = mockProgress(job!.createdAt, i);
      return { ...t, ...m };
    });
  } else {
    await Promise.all(
      job.tasks.map(async (t) => {
        if (!t.tripoTaskId || t.status === "success" || t.status === "failed") return;
        try {
          const r = await getTask(t.tripoTaskId);
          t.progress = Math.max(t.progress, r.progress ?? 0);
          if (r.status === "success") {
            const src = modelUrlOf(r);
            if (src && !t.modelUrl) {
              const saved = await persistModel(src, `${job!.id}-${t.kind}-${t.id}`);
              t.modelUrl = saved.url;
            }
            t.status = src ? "success" : "failed";
            if (!src) t.error = r.files_expired ? "Tripo output expired" : "No model URL in Tripo output";
            t.credits = r.credits_consumed;
            t.progress = 100;
          } else if (r.status === "failed" || r.status === "cancelled" || r.status === "banned" || r.status === "expired") {
            t.status = "failed";
            t.error = r.error_message || `Tripo task ${r.status}`;
          } else {
            t.status = r.status === "running" ? "running" : "queued";
          }
        } catch (err) {
          // Transient polling error: keep previous state.
          console.error("poll failed", err);
        }
      }),
    );
  }
  job.status = aggregate(job.tasks);
  return NextResponse.json(publicJob(job));
}

function publicJob(job: GenerationJob) {
  return {
    id: job.id,
    mode: job.mode,
    status: job.status,
    createdAt: job.createdAt,
    tasks: job.tasks.map((t) => ({
      id: t.id,
      kind: t.kind,
      label: t.label,
      prompt: t.prompt,
      feature: t.feature,
      tripoTaskId: t.tripoTaskId,
      status: t.status,
      progress: t.progress,
      modelUrl: t.modelUrl,
      credits: t.credits,
      error: t.error,
    })),
    memory: job.input.memory,
    packed: job.tasks
      .filter((t) => t.tripoTaskId)
      .map((t) => `${t.tripoTaskId}:${t.kind}:${encodeURIComponent(t.label)}`)
      .join(","),
  };
}
