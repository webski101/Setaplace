"use client";
import { useCallback, useMemo, useRef } from "react";
import * as THREE from "three";
import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import type { Place } from "@/lib/types";
import { placeholderFigurine, placeholderObject } from "@/lib/asset-map";
import { GlbModel } from "./GlbModel";
import { TABLE_TOP_Y } from "./Furniture";
import { tripoYaw } from "@/lib/orientation";
import { registerLabel } from "./labelDeclutter";

interface Props {
  place: Place;
  angle: number;
  selected: boolean;
  hovered: boolean;
  onSelect: () => void;
  onHover: (h: boolean) => void;
  showLabel: boolean;
  labelLift?: number;
  /** Seat index around the table (tie-breaker for label stacking). */
  order?: number;
}

const FIGURINE_Z = 0.66;

function Cutlery({ x, flip = false }: { x: number; flip?: boolean }) {
  const metal = <meshStandardMaterial color="#d9d9d9" metalness={0.9} roughness={0.2} />;
  return (
    <group position={[x, 0.004, 0]}>
      <mesh position-z={0.04}>
        <boxGeometry args={[0.018, 0.006, 0.2]} />
        {metal}
      </mesh>
      <mesh position-z={-0.1}>
        <boxGeometry args={[0.03, 0.008, 0.09]} />
        {metal}
      </mesh>
      {!flip &&
        [-0.01, 0, 0.01].map((dx, i) => (
          <mesh key={i} position={[dx, 0, -0.17]}>
            <boxGeometry args={[0.004, 0.006, 0.06]} />
            {metal}
          </mesh>
        ))}
    </group>
  );
}

/**
 * One place at the table. Local +z points outward (toward the chair):
 *  - name card near the centre
 *  - plate in the middle with memory objects
 *  - the person's figurine standing behind the plate near the table edge
 */
export function PlaceSetting({ place, angle, selected, hovered, onSelect, onHover, showLabel, labelLift = 0, order = 0 }: Props) {
  const glow = useRef<THREE.Mesh>(null);
  const glowMat = useRef<THREE.MeshBasicMaterial>(null);

  useFrame((state) => {
    if (glowMat.current) {
      const pulse = 0.5 + Math.sin(state.clock.elapsedTime * 2.2) * 0.2;
      const target = selected ? 0.55 : hovered ? 0.35 : 0;
      glowMat.current.opacity = THREE.MathUtils.lerp(glowMat.current.opacity, target * pulse * 1.6, 0.1);
    }
  });

  // drei <Html> renders its children into a separate React root a tick later, so a
  // passive effect can run before the label exists. A callback ref registers it
  // exactly when it mounts.
  const unregisterLabel = useRef<(() => void) | null>(null);
  const labelRef = useCallback(
    (el: HTMLDivElement | null) => {
      unregisterLabel.current?.();
      unregisterLabel.current = el ? registerLabel(place.id, el, order) : null;
    },
    [place.id, order],
  );

  const figUrl = place.figurine.url;
  const objects = place.objects.filter((o) => o.asset?.url);

  const cardTex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 160;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#fbf3e2";
    ctx.fillRect(0, 0, 256, 160);
    ctx.strokeStyle = place.color;
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 240, 144);
    ctx.fillStyle = "#3a2416";
    ctx.textAlign = "center";
    ctx.font = "italic 34px Georgia, serif";
    ctx.fillText("For", 128, 60);
    ctx.font = "bold 44px Georgia, serif";
    ctx.fillText(place.name.slice(0, 14), 128, 115);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [place.name, place.color]);

  return (
    <group rotation-y={angle}>
      <group
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover(true);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          onHover(false);
          document.body.style.cursor = "auto";
        }}
      >
        {/* highlight ring */}
        <mesh ref={glow} position={[0, TABLE_TOP_Y + 0.004, 1.2]} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[0.62, 0.74, 64]} />
          <meshBasicMaterial ref={glowMat} color="#ffd27a" transparent opacity={0} depthWrite={false} toneMapped={false} />
        </mesh>

        {/* charger + plate */}
        <mesh position={[0, TABLE_TOP_Y + 0.008, 1.08]} receiveShadow>
          <cylinderGeometry args={[0.4, 0.4, 0.014, 64]} />
          <meshStandardMaterial color="#c9a15a" metalness={0.7} roughness={0.35} />
        </mesh>
        <mesh position={[0, TABLE_TOP_Y + 0.022, 1.08]} receiveShadow castShadow>
          <cylinderGeometry args={[0.3, 0.27, 0.02, 64]} />
          <meshStandardMaterial color="#fbf7ee" roughness={0.25} />
        </mesh>
        <mesh position={[0, TABLE_TOP_Y + 0.033, 1.08]} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[0.22, 0.25, 64]} />
          <meshStandardMaterial color={place.color} roughness={0.5} side={THREE.DoubleSide} />
        </mesh>

        <Cutlery x={-0.47} />
        <Cutlery x={0.47} flip />

        {/* glass */}
        <mesh position={[-0.36, TABLE_TOP_Y + 0.09, 0.66]}>
          <cylinderGeometry args={[0.045, 0.035, 0.16, 24, 1, true]} />
          <meshPhysicalMaterial color="#ffffff" transmission={0.9} transparent opacity={0.35} roughness={0.05} thickness={0.01} side={THREE.DoubleSide} />
        </mesh>

        {/* folded place card */}
        <group position={[0, TABLE_TOP_Y, 0.3]}>
          <mesh position={[0, 0.07, 0.012]} rotation-x={-0.18} castShadow>
            <planeGeometry args={[0.3, 0.18]} />
            <meshStandardMaterial map={cardTex} side={THREE.DoubleSide} roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.07, -0.012]} rotation-x={0.18} rotation-y={Math.PI}>
            <planeGeometry args={[0.3, 0.18]} />
            <meshStandardMaterial color="#f3e6cc" side={THREE.DoubleSide} roughness={0.8} />
          </mesh>
        </group>

        {/* memory objects on the plate */}
        {objects.map((o, i) => {
          const n = objects.length;
          const x = n === 1 ? 0 : i === 0 ? -0.1 : 0.1;
          return (
            <group key={o.id} position={[x, TABLE_TOP_Y + 0.033, 1.08]}>
              <GlbModel url={o.asset!.url} size={n === 1 ? 0.32 : 0.25} fit="max" fallback={<GlbModel url={placeholderObject(o.label)} size={0.22} fit="max" />} />
            </group>
          );
        })}

        {/* the person's figurine stands on the table across from their plate, facing outward toward the viewer */}
        <group position={[0, TABLE_TOP_Y, FIGURINE_Z]} rotation-y={0}>
          <GlbModel url={figUrl} size={0.78} fit="height" yaw={tripoYaw(place.figurine.feature)} fallback={<GlbModel url={placeholderFigurine(place.name)} size={0.78} />} />
        </group>

        {showLabel && (
          <Html position={[0, TABLE_TOP_Y + 1.3 + labelLift, FIGURINE_Z]} center distanceFactor={6} zIndexRange={[12, 0]} style={{ pointerEvents: "none" }}>
            <div ref={labelRef} className={`place-label ${selected ? "is-selected" : ""}`} style={{ borderColor: place.color }}>
              <span className="place-label-name">{place.name}</span>
              <span className="place-label-rel">{place.relation}</span>
            </div>
          </Html>
        )}
      </group>
    </group>
  );
}
