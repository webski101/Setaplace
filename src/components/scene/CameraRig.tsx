"use client";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { seatAngle, useUI } from "@/lib/store";

const OVERVIEW_POS = new THREE.Vector3(0, 4.3, 6.1);
const OVERVIEW_TARGET = new THREE.Vector3(0, 0.7, 0);

export function CameraRig() {
  const controls = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const selectedId = useUI((s) => s.selectedId);
  const table = useUI((s) => s.table);
  const mode = useUI((s) => s.cameraMode);
  const introDone = useUI((s) => s.introDone);

  const goalPos = useRef(OVERVIEW_POS.clone());
  const goalTarget = useRef(OVERVIEW_TARGET.clone());
  const animating = useRef(true);

  useEffect(() => {
    const n = table.places.length;
    const idx = table.places.findIndex((p) => p.id === selectedId);
    if (idx >= 0) {
      const a = seatAngle(idx, n);
      // Stand just outside the chair, looking inward at the place.
      const r = 4.3;
      goalPos.current = new THREE.Vector3(Math.sin(a) * r, 2.35, Math.cos(a) * r);
      goalTarget.current = new THREE.Vector3(Math.sin(a) * 1.25, 1.05, Math.cos(a) * 1.25);
    } else {
      goalPos.current = OVERVIEW_POS.clone();
      goalTarget.current = OVERVIEW_TARGET.clone();
    }
    animating.current = true;
  }, [selectedId, table.places]);

  useEffect(() => {
    if (controls.current) controls.current.autoRotate = mode === "tour";
  }, [mode]);

  // Intro: start high and far, glide in.
  useEffect(() => {
    camera.position.set(0, 9, 12);
  }, [camera]);

  useFrame((_, dt) => {
    const c = controls.current;
    if (!c) return;
    if (!introDone) {
      camera.position.lerp(new THREE.Vector3(0, 4.6, 7.0), 1 - Math.pow(0.25, dt));
      c.target.lerp(OVERVIEW_TARGET, 1 - Math.pow(0.25, dt));
      c.update();
      return;
    }
    if (animating.current) {
      const k = 1 - Math.pow(0.02, dt);
      camera.position.lerp(goalPos.current, k);
      c.target.lerp(goalTarget.current, k);
      c.update();
      if (camera.position.distanceTo(goalPos.current) < 0.02 && c.target.distanceTo(goalTarget.current) < 0.02) {
        animating.current = false;
      }
    }
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={2.2}
      maxDistance={11}
      maxPolarAngle={Math.PI / 2 - 0.06}
      autoRotateSpeed={0.6}
      onStart={() => {
        animating.current = false;
      }}
    />
  );
}
