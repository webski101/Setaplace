import * as THREE from "three";

let woodTex: THREE.CanvasTexture | null = null;
let ankaraTex: THREE.CanvasTexture | null = null;
let floorTex: THREE.CanvasTexture | null = null;

function makeCanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext("2d")! };
}

/** Warm walnut wood grain. */
export function woodTexture(): THREE.CanvasTexture {
  if (woodTex) return woodTex;
  const { c, ctx } = makeCanvas(1024, 1024);
  ctx.fillStyle = "#6e4326";
  ctx.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 260; i++) {
    const y = Math.random() * 1024;
    ctx.strokeStyle =
      Math.random() > 0.5
        ? `rgba(40,20,10,${0.08 + Math.random() * 0.18})`
        : `rgba(190,130,80,${0.05 + Math.random() * 0.12})`;
    ctx.lineWidth = 0.6 + Math.random() * 3;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 1024; x += 32) {
      ctx.lineTo(x, y + Math.sin(x * 0.01 + i) * 6 + (Math.random() - 0.5) * 3);
    }
    ctx.stroke();
  }
  woodTex = new THREE.CanvasTexture(c);
  woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping;
  woodTex.colorSpace = THREE.SRGBColorSpace;
  woodTex.anisotropy = 8;
  return woodTex;
}

/** Floor planks. */
export function floorTexture(): THREE.CanvasTexture {
  if (floorTex) return floorTex;
  const { c, ctx } = makeCanvas(1024, 1024);
  const plankH = 128;
  for (let row = 0; row < 1024 / plankH; row++) {
    const offset = (row % 2) * 256;
    for (let col = -1; col < 3; col++) {
      const x = col * 512 + offset;
      const l = 15 + Math.random() * 7;
      ctx.fillStyle = `hsl(24, 36%, ${l}%)`;
      ctx.fillRect(x, row * plankH, 512, plankH);
      ctx.strokeStyle = "rgba(0,0,0,0.55)";
      ctx.lineWidth = 3;
      ctx.strokeRect(x, row * plankH, 512, plankH);
      for (let g = 0; g < 18; g++) {
        ctx.strokeStyle = `rgba(0,0,0,${Math.random() * 0.12})`;
        ctx.lineWidth = 1;
        const y = row * plankH + Math.random() * plankH;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 512, y + (Math.random() - 0.5) * 6);
        ctx.stroke();
      }
    }
  }
  floorTex = new THREE.CanvasTexture(c);
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
  floorTex.repeat.set(6, 6);
  floorTex.colorSpace = THREE.SRGBColorSpace;
  return floorTex;
}

/** Ankara-inspired wax print: bold diamonds, circles and dots. */
export function ankaraTexture(): THREE.CanvasTexture {
  if (ankaraTex) return ankaraTex;
  const S = 512;
  const { c, ctx } = makeCanvas(S, S);
  ctx.fillStyle = "#1f2f5c";
  ctx.fillRect(0, 0, S, S);
  const cell = S / 4;
  const palette = ["#e0a526", "#c8553d", "#f3e6c8", "#3f7d5a"];
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      const cx = i * cell + cell / 2;
      const cy = j * cell + cell / 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = palette[(i + j) % palette.length];
      ctx.fillRect(-cell * 0.32, -cell * 0.32, cell * 0.64, cell * 0.64);
      ctx.strokeStyle = "#f3e6c8";
      ctx.lineWidth = 3;
      ctx.strokeRect(-cell * 0.24, -cell * 0.24, cell * 0.48, cell * 0.48);
      ctx.restore();
      ctx.beginPath();
      ctx.arc(cx, cy, cell * 0.12, 0, Math.PI * 2);
      ctx.fillStyle = (i + j) % 2 ? "#1f2f5c" : "#c8553d";
      ctx.fill();
      ctx.fillStyle = "#f3e6c8";
      for (const [dx, dy] of [
        [0, 0],
        [cell, 0],
        [0, cell],
        [cell, cell],
      ]) {
        ctx.beginPath();
        ctx.arc(i * cell + dx, j * cell + dy, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ankaraTex = new THREE.CanvasTexture(c);
  ankaraTex.wrapS = ankaraTex.wrapT = THREE.RepeatWrapping;
  ankaraTex.colorSpace = THREE.SRGBColorSpace;
  ankaraTex.anisotropy = 8;
  return ankaraTex;
}
