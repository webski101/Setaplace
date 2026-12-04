"use client";
import "../SilenceThreeDeprecations";
import { Suspense, useMemo } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { declutterLabels } from "./labelDeclutter";
import { ContactShadows } from "@react-three/drei";
import { seatAngle, slotCount, useUI } from "@/lib/store";
import { MAX_SEATS } from "@/lib/demo-table";
import { CameraRig } from "./CameraRig";
import { Centerpiece, Chair, DiningTable, Room } from "./Furniture";
import { PlaceSetting } from "./PlaceSetting";

/** Runs after drei's Html has positioned the labels for this frame. */
function LabelDeclutter() {
  useFrame((_, dt) => declutterLabels(Math.min(dt, 0.1)));
  return null;
}

function EmptySeatMarker({ angle }: { angle: number }) {
  const setPanelOpen = useUI((s) => s.setPanelOpen);
  return (
    <group rotation-y={angle}>
      <mesh
        position={[0, 0.786, 1.1]}
        rotation-x={-Math.PI / 2}
        onClick={(e) => {
          e.stopPropagation();
          setPanelOpen(true);
        }}
        onPointerOver={() => (document.body.style.cursor = "pointer")}
        onPointerOut={() => (document.body.style.cursor = "auto")}
      >
        <ringGeometry args={[0.3, 0.34, 48, 1, 0, Math.PI * 2]} />
        <meshBasicMaterial color="#f3d9a4" transparent opacity={0.35} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function Contents() {
  const table = useUI((s) => s.table);
  const selectedId = useUI((s) => s.selectedId);
  const hoveredId = useUI((s) => s.hoveredId);
  const labels = useUI((s) => s.labels);
  const select = useUI((s) => s.select);

  const n = table.places.length;
  // Show up to 2 empty seats as invitations while there is room.
  const totalSlots = slotCount(n);
  const emptyCount = totalSlots - n;

  const emptyAngles = useMemo(
    () => Array.from({ length: emptyCount }, (_, k) => seatAngle(n + k, totalSlots)),
    [emptyCount, n, totalSlots],
  );

  return (
    <>
      <color attach="background" args={["#1c110b"]} />
      <fog attach="fog" args={["#1c110b", 12, 26]} />
      <hemisphereLight args={["#ffe6c2", "#3a2212", 0.8]} />
      <directionalLight
        position={[4, 7, 3]}
        intensity={2.2}
        color="#ffd9a8"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-5, 4, -4]} intensity={0.6} color="#9fb7ff" />
      {/* warm pendant above the table */}
      <spotLight position={[0, 5.2, 0]} angle={0.7} penumbra={0.8} intensity={60} color="#ffc98a" distance={12} decay={2} castShadow />
      <mesh position={[0, 5.35, 0]}>
        <coneGeometry args={[0.45, 0.35, 32, 1, true]} />
        <meshStandardMaterial color="#2b2b2b" side={THREE.DoubleSide} metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 6.8, 0]}>
        <cylinderGeometry args={[0.01, 0.01, 2.6, 6]} />
        <meshStandardMaterial color="#111" />
      </mesh>

      <Room />
      <DiningTable />
      <Centerpiece />

      {table.places.map((p, i) => {
        const a = seatAngle(i, totalSlots);
        return (
          <group key={p.id}>
            <PlaceSetting
              place={p}
              angle={a}
              selected={selectedId === p.id}
              hovered={hoveredId === p.id}
              onSelect={() => select(selectedId === p.id ? null : p.id)}
              onHover={(h) => useUI.getState().hover(h ? p.id : null)}
              showLabel={labels && !selectedId}
              labelLift={0}
              order={i}
            />
            <Chair angle={a} color={p.color} />
          </group>
        );
      })}
      {emptyAngles.map((a, i) => (
        <group key={`empty-${i}`}>
          <EmptySeatMarker angle={a} />
          <Chair angle={a} color="#6b4a33" />
        </group>
      ))}

      <ContactShadows position={[0, 0.01, 0]} opacity={0.55} scale={14} blur={2.4} far={4} />
      <CameraRig />
      <LabelDeclutter />
    </>
  );
}

export default function TableScene() {
  const select = useUI((s) => s.select);
  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 1.75]}
      camera={{ position: [0, 9, 12], fov: 40, near: 0.1, far: 60 }}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      onPointerMissed={() => select(null)}
    >
      <Suspense fallback={null}>
        <Contents />
      </Suspense>
    </Canvas>
  );
}
