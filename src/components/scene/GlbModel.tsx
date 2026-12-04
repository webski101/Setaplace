"use client";
import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";

interface Props {
  url: string;
  /** Target size in scene units along the chosen axis. */
  size: number;
  fit?: "height" | "max";
  /** Animate a pop-in when it first appears. */
  popIn?: boolean;
  onLoaded?: () => void;
  /** Extra yaw (radians) applied around the model's vertical axis, e.g. to face the viewer. */
  yaw?: number;
}

function Inner({ url, size, fit = "height", popIn = true, onLoaded, yaw = 0 }: Props) {
  const { scene } = useGLTF(url);
  const group = useRef<THREE.Group>(null);
  const t0 = useRef<number | null>(null);

  const { cloned, scale, offset } = useMemo(() => {
    const cloned = scene.clone(true);
    cloned.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = true;
        m.receiveShadow = true;
      }
    });
    const box = new THREE.Box3().setFromObject(cloned);
    const s = box.getSize(new THREE.Vector3());
    const c = box.getCenter(new THREE.Vector3());
    const basis = fit === "height" ? s.y : Math.max(s.x, s.y, s.z);
    const scale = basis > 0 ? size / basis : 1;
    // Put the bottom-centre of the model at the origin.
    const offset = new THREE.Vector3(-c.x, -box.min.y, -c.z);
    return { cloned, scale, offset };
  }, [scene, size, fit]);

  useEffect(() => {
    onLoaded?.();
  }, [onLoaded]);

  useFrame((state) => {
    if (!popIn || !group.current) return;
    if (t0.current === null) t0.current = state.clock.elapsedTime;
    const t = Math.min(1, (state.clock.elapsedTime - t0.current) / 0.9);
    // ease-out-back
    const c1 = 1.70158;
    const c3 = c1 + 1;
    const e = 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    group.current.scale.setScalar(Math.max(0.0001, e));
  });

  return (
    <group ref={group}>
      <group scale={scale} rotation-y={yaw}>
        <primitive object={cloned} position={offset} />
      </group>
    </group>
  );
}

class Boundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** Loads a GLB, auto-scales it to `size`, sits it on y=0. Falls back if the file is missing. */
export function GlbModel(props: Props & { fallback?: ReactNode }) {
  return (
    <Boundary fallback={props.fallback ?? null}>
      <Suspense fallback={null}>
        <Inner {...props} />
      </Suspense>
    </Boundary>
  );
}
