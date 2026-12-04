"use client";
import { useMemo } from "react";
import * as THREE from "three";
import { ankaraTexture, floorTexture, woodTexture } from "./textures";

export const TABLE_RADIUS = 2.0;
export const TABLE_TOP_Y = 0.78;

export function Room() {
  const floor = useMemo(() => floorTexture(), []);
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow position-y={0}>
        <circleGeometry args={[18, 64]} />
        <meshStandardMaterial map={floor} roughness={0.55} />
      </mesh>
      {/* warm back wall */}
      <mesh position={[0, 5, -9]} receiveShadow>
        <planeGeometry args={[40, 12]} />
        <meshStandardMaterial color="#3a2418" roughness={0.95} />
      </mesh>
      <mesh position={[-9, 5, 0]} rotation-y={Math.PI / 2}>
        <planeGeometry args={[40, 12]} />
        <meshStandardMaterial color="#33200f" roughness={0.95} />
      </mesh>
      <mesh position={[9, 5, 0]} rotation-y={-Math.PI / 2}>
        <planeGeometry args={[40, 12]} />
        <meshStandardMaterial color="#33200f" roughness={0.95} />
      </mesh>
      {/* round rug */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.005} receiveShadow>
        <circleGeometry args={[4.3, 64]} />
        <meshStandardMaterial color="#5a2a22" roughness={0.95} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.007}>
        <ringGeometry args={[3.9, 4.05, 64]} />
        <meshStandardMaterial color="#c9a15a" roughness={0.8} />
      </mesh>
    </group>
  );
}

export function DiningTable() {
  const wood = useMemo(() => woodTexture(), []);
  const ankara = useMemo(() => {
    const t = ankaraTexture().clone();
    t.repeat.set(6, 1);
    t.needsUpdate = true;
    return t;
  }, []);
  return (
    <group>
      {/* table top */}
      <mesh position-y={TABLE_TOP_Y - 0.04} castShadow receiveShadow>
        <cylinderGeometry args={[TABLE_RADIUS, TABLE_RADIUS, 0.08, 96]} />
        <meshStandardMaterial map={wood} roughness={0.42} />
      </mesh>
      {/* edge trim */}
      <mesh position-y={TABLE_TOP_Y - 0.085}>
        <cylinderGeometry args={[TABLE_RADIUS + 0.01, TABLE_RADIUS - 0.04, 0.03, 96]} />
        <meshStandardMaterial color="#4a2a16" roughness={0.4} />
      </mesh>
      {/* pedestal */}
      <mesh position-y={0.36} castShadow>
        <cylinderGeometry args={[0.16, 0.26, 0.68, 32]} />
        <meshStandardMaterial map={wood} color="#8a6244" roughness={0.45} />
      </mesh>
      <mesh position-y={0.04} receiveShadow castShadow>
        <cylinderGeometry args={[0.8, 0.9, 0.08, 48]} />
        <meshStandardMaterial color="#4a2a16" roughness={0.45} />
      </mesh>
      {/* Ankara runner across the table */}
      <mesh position-y={TABLE_TOP_Y + 0.003} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[TABLE_RADIUS * 2 - 0.1, 0.62]} />
        <meshStandardMaterial map={ankara} roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function Candle({ position, height = 0.22 }: { position: [number, number, number]; height?: number }) {
  return (
    <group position={position}>
      <mesh position-y={0.015}>
        <cylinderGeometry args={[0.06, 0.07, 0.03, 24]} />
        <meshStandardMaterial color="#b08d57" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position-y={height / 2 + 0.03} castShadow>
        <cylinderGeometry args={[0.035, 0.038, height, 24]} />
        <meshStandardMaterial color="#f6ecd9" roughness={0.6} />
      </mesh>
      <mesh position-y={height + 0.055}>
        <sphereGeometry args={[0.022, 12, 12]} />
        <meshBasicMaterial color="#ffd27a" toneMapped={false} />
      </mesh>
      <pointLight position-y={height + 0.08} intensity={0.35} distance={2.2} color="#ffb45c" decay={2} />
    </group>
  );
}

export function Centerpiece() {
  const pumpkins: { p: [number, number, number]; s: number; c: string }[] = [
    { p: [0, 0.12, 0], s: 0.2, c: "#d9742b" },
    { p: [0.34, 0.09, 0.12], s: 0.14, c: "#e8e0cf" },
    { p: [-0.32, 0.08, 0.16], s: 0.13, c: "#7a8a3a" },
    { p: [0.1, 0.08, -0.32], s: 0.12, c: "#b5502a" },
  ];
  return (
    <group position-y={TABLE_TOP_Y}>
      {/* wreath of leaves */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.006}>
        <ringGeometry args={[0.42, 0.62, 48]} />
        <meshStandardMaterial color="#8a4a22" roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      {pumpkins.map((k, i) => (
        <group key={i} position={k.p}>
          <mesh castShadow scale={[1.15, 0.8, 1.15]}>
            <sphereGeometry args={[k.s, 24, 16]} />
            <meshStandardMaterial color={k.c} roughness={0.7} />
          </mesh>
          <mesh position-y={k.s * 0.8}>
            <cylinderGeometry args={[0.015, 0.025, 0.06, 8]} />
            <meshStandardMaterial color="#4d5a2a" />
          </mesh>
        </group>
      ))}
      <Candle position={[0.42, 0, -0.28]} height={0.3} />
      <Candle position={[-0.42, 0, -0.26]} height={0.22} />
      <Candle position={[-0.05, 0, 0.45]} height={0.26} />
    </group>
  );
}

export function Chair({ angle, color }: { angle: number; color: string }) {
  const r = TABLE_RADIUS + 0.55;
  const x = Math.sin(angle) * r;
  const z = Math.cos(angle) * r;
  const wood = "#4a2a16";
  return (
    <group position={[x, 0, z]} rotation-y={angle + Math.PI}>
      <mesh position-y={0.46} castShadow receiveShadow>
        <boxGeometry args={[0.52, 0.06, 0.5]} />
        <meshStandardMaterial color={wood} roughness={0.5} />
      </mesh>
      {/* cushion in Ankara-ish colour */}
      <mesh position-y={0.505} castShadow>
        <boxGeometry args={[0.48, 0.04, 0.46]} />
        <meshStandardMaterial color={color} roughness={0.85} />
      </mesh>
      {[
        [-0.22, -0.21],
        [0.22, -0.21],
        [-0.22, 0.21],
        [0.22, 0.21],
      ].map(([lx, lz], i) => (
        <mesh key={i} position={[lx, 0.22, lz]} castShadow>
          <cylinderGeometry args={[0.025, 0.02, 0.44, 10]} />
          <meshStandardMaterial color={wood} roughness={0.5} />
        </mesh>
      ))}
      {/* back */}
      {[-0.22, 0.22].map((lx, i) => (
        <mesh key={i} position={[lx, 0.78, -0.22]} castShadow>
          <cylinderGeometry args={[0.022, 0.022, 0.62, 10]} />
          <meshStandardMaterial color={wood} roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[0, 1.02, -0.22]} castShadow>
        <boxGeometry args={[0.52, 0.16, 0.04]} />
        <meshStandardMaterial color={wood} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.8, -0.22]} castShadow>
        <boxGeometry args={[0.46, 0.1, 0.03]} />
        <meshStandardMaterial color={color} roughness={0.85} />
      </mesh>
    </group>
  );
}
