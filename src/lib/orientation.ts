import type { TripoFeature } from "./types";

/**
 * Tripo v3.1 text/image-to-model outputs face +x, while our clay placeholders face +z
 * (outward toward the viewer). Rotate real Tripo figurines -90° about Y so faces point outward.
 */
export const TRIPO_FIGURINE_YAW = -Math.PI / 2;

export function tripoYaw(feature: TripoFeature | undefined): number {
  return feature && feature !== "mock" ? TRIPO_FIGURINE_YAW : 0;
}
