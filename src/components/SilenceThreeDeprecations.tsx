"use client";
import { useEffect } from "react";

/**
 * @react-three/fiber (9.x) still constructs THREE.Clock, which three r183+ marks
 * deprecated in favour of THREE.Timer. Filter just that upstream notice so the
 * console stays clean; every other warning passes through untouched.
 */
const IGNORED = ["Clock: This module has been deprecated"];

declare global {
  interface Window {
    __sapWarnPatched?: boolean;
  }
}

if (typeof window !== "undefined" && !window.__sapWarnPatched) {
  window.__sapWarnPatched = true;
  const original = console.warn.bind(console);
  console.warn = (...args: unknown[]) => {
    const first = typeof args[0] === "string" ? args[0] : "";
    if (IGNORED.some((m) => first.includes(m))) return;
    original(...args);
  };
}

export function SilenceThreeDeprecations() {
  useEffect(() => {}, []);
  return null;
}
