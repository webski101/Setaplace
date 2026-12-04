export type TaskKind = "figurine" | "memory";

export type TripoFeature =
  | "image_to_model"
  | "text_to_model"
  | "texture_model"
  | "convert_model"
  | "mock";

export interface ModelAsset {
  /** URL of a GLB. Relative for prebuilt assets, absolute (Vercel Blob) for live ones. */
  url: string;
  /** Which Tripo feature produced it. */
  feature: TripoFeature;
  taskId?: string;
  credits?: number;
  prompt?: string;
}

export interface MemoryObject {
  id: string;
  label: string;
  prompt: string;
  asset?: ModelAsset;
}

export interface Place {
  id: string;
  name: string;
  relation: string;
  memory: string;
  /** Accent colour used for the chair fabric / place card. */
  color: string;
  figurine: ModelAsset;
  objects: MemoryObject[];
  createdAt: string;
}

export interface TableData {
  id: string;
  title: string;
  host: string;
  message?: string;
  places: Place[];
}

export type JobStatus = "queued" | "running" | "success" | "failed";

export interface JobTask {
  id: string;
  kind: TaskKind;
  label: string;
  prompt: string;
  feature: TripoFeature;
  tripoTaskId?: string;
  status: JobStatus;
  progress: number;
  modelUrl?: string;
  credits?: number;
  error?: string;
}

export interface GenerationJob {
  id: string;
  mode: "live" | "mock";
  status: JobStatus;
  tasks: JobTask[];
  createdAt: number;
  input: {
    name: string;
    relation: string;
    memory: string;
    hasPhoto: boolean;
  };
}
