import type { GenerationJob, JobStatus, JobTask } from "./types";

/**
 * In-memory job registry. Serverless instances are not shared, so the client
 * also sends the Tripo task ids back when polling (see /api/generate GET).
 */
const g = globalThis as unknown as { __sapJobs?: Map<string, GenerationJob> };
export const jobs: Map<string, GenerationJob> = g.__sapJobs ?? (g.__sapJobs = new Map());

export function newId(prefix = ""): string {
  const s = Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  return prefix ? `${prefix}_${s}` : s;
}

export function aggregate(tasks: JobTask[]): JobStatus {
  if (tasks.some((t) => t.status === "failed")) return "failed";
  if (tasks.every((t) => t.status === "success")) return "success";
  if (tasks.some((t) => t.status === "running" || t.progress > 0)) return "running";
  return "queued";
}

/** Simple per-day generation cap to protect the Tripo balance. */
const day = { key: "", count: 0 };
export function allowGeneration(tasksWanted: number): boolean {
  const limit = Number(process.env.TRIPO_DAILY_TASK_LIMIT || 60);
  const today = new Date().toISOString().slice(0, 10);
  if (day.key !== today) {
    day.key = today;
    day.count = 0;
  }
  if (day.count + tasksWanted > limit) return false;
  day.count += tasksWanted;
  return true;
}

/** Mock progress curve: ~14s for a figurine, ~10s for memory objects. */
export function mockProgress(createdAt: number, index: number, now = Date.now()): { progress: number; status: JobStatus } {
  const elapsed = (now - createdAt) / 1000;
  const start = 1 + index * 0.8;
  const duration = index === 0 ? 14 : 10;
  const p = Math.max(0, Math.min(1, (elapsed - start) / duration));
  const eased = 1 - Math.pow(1 - p, 1.6);
  const progress = Math.round(eased * 100);
  return { progress, status: progress >= 100 ? "success" : progress > 0 ? "running" : "queued" };
}
