"use client";
import { create } from "zustand";
import type { TableData } from "./types";

export type CameraMode = "orbit" | "tour";

interface UIState {
  table: TableData;
  selectedId: string | null;
  hoveredId: string | null;
  panelOpen: boolean;
  cameraMode: CameraMode;
  labels: boolean;
  introDone: boolean;
  shareOpen: boolean;
  setTable: (t: TableData) => void;
  select: (id: string | null) => void;
  hover: (id: string | null) => void;
  setPanelOpen: (v: boolean) => void;
  setCameraMode: (m: CameraMode) => void;
  toggleLabels: () => void;
  setIntroDone: (v: boolean) => void;
  setShareOpen: (v: boolean) => void;
}

export const useUI = create<UIState>((set) => ({
  table: { id: "", title: "", host: "", places: [] },
  selectedId: null,
  hoveredId: null,
  panelOpen: false,
  cameraMode: "orbit",
  labels: true,
  introDone: false,
  shareOpen: false,
  setTable: (table) => set({ table }),
  select: (selectedId) => set({ selectedId }),
  hover: (hoveredId) => set({ hoveredId }),
  setPanelOpen: (panelOpen) => set({ panelOpen }),
  setCameraMode: (cameraMode) => set({ cameraMode }),
  toggleLabels: () => set((s) => ({ labels: !s.labels })),
  setIntroDone: (introDone) => set({ introDone }),
  setShareOpen: (shareOpen) => set({ shareOpen }),
}));

import { MAX_SEATS } from "./demo-table";

/**
 * Number of slots around the table: the occupied places plus up to 2 empty
 * "invitation" seats while there is room. Must match TableScene.
 */
export function slotCount(places: number): number {
  return places + Math.max(0, Math.min(2, MAX_SEATS - places));
}

/** Seat angle for index i of n seats. Seat 0 faces the default camera (+z). */
export function seatAngle(i: number, n: number): number {
  return (i / Math.max(1, n)) * Math.PI * 2;
}
