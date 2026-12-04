// Builds placeholder GLBs (clay-toy style figurines + memory objects) so the app
// works before Tripo-generated assets exist. Replaced by scripts/generate-demo-assets.ts.
import * as THREE from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import fs from "node:fs";
import path from "node:path";

// Minimal FileReader polyfill for GLTFExporter in Node.
globalThis.FileReader = class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((b) => {
      this.result = b;
      this.onloadend?.();
    });
  }
  readAsDataURL(blob) {
    blob.arrayBuffer().then((b) => {
      this.result = "data:" + blob.type + ";base64," + Buffer.from(b).toString("base64");
      this.onloadend?.();
    });
  }
};

const mat = (color, rough = 0.6, metal = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });

function mesh(geo, material, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(...pos);
  m.rotation.set(...rot);
  m.scale.set(...scale);
  m.castShadow = true;
  return m;
}

function capsule(r, len) {
  return new THREE.CapsuleGeometry(r, len, 8, 20);
}

// ---------- Figurines ----------
function figurine({ skin, cloth, accent, headwear, elder = false, child = false }) {
  const g = new THREE.Group();
  const s = child ? 0.85 : 1;
  const skinM = mat(skin, 0.55);
  const clothM = mat(cloth, 0.7);
  const accentM = mat(accent, 0.65);

  // base plinth
  g.add(mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.04, 40), mat("#8a5a34", 0.5), [0, 0.02, 0]));
  // legs
  g.add(mesh(capsule(0.055, 0.22), clothM, [-0.06, 0.2, 0]));
  g.add(mesh(capsule(0.055, 0.22), clothM, [0.06, 0.2, 0]));
  // shoes
  g.add(mesh(new THREE.SphereGeometry(0.06, 16, 12), mat("#3b2418"), [-0.06, 0.07, 0.02], [0, 0, 0], [1, 0.6, 1.4]));
  g.add(mesh(new THREE.SphereGeometry(0.06, 16, 12), mat("#3b2418"), [0.06, 0.07, 0.02], [0, 0, 0], [1, 0.6, 1.4]));
  // torso
  g.add(mesh(capsule(0.14, 0.2), clothM, [0, 0.52, 0], [0, 0, 0], [1.05, 1, 0.8]));
  // wrapper skirt / ankara band
  g.add(mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.26, 32), accentM, [0, 0.4, 0]));
  // belt pattern dots
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    g.add(mesh(new THREE.SphereGeometry(0.018, 8, 8), mat("#f4e3c1"), [Math.sin(a) * 0.185, 0.4, Math.cos(a) * 0.185]));
  }
  // arms
  g.add(mesh(capsule(0.042, 0.22), clothM, [-0.19, 0.53, 0.02], [0.2, 0, 0.25]));
  g.add(mesh(capsule(0.042, 0.22), clothM, [0.19, 0.53, 0.02], [0.2, 0, -0.25]));
  // hands
  g.add(mesh(new THREE.SphereGeometry(0.045, 14, 12), skinM, [-0.225, 0.38, 0.06]));
  g.add(mesh(new THREE.SphereGeometry(0.045, 14, 12), skinM, [0.225, 0.38, 0.06]));
  // neck
  g.add(mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.06, 16), skinM, [0, 0.72, 0]));
  // head
  g.add(mesh(new THREE.SphereGeometry(0.14, 32, 24), skinM, [0, 0.86, 0], [0, 0, 0], [1, 1.08, 0.98]));
  // ears
  g.add(mesh(new THREE.SphereGeometry(0.035, 12, 10), skinM, [-0.14, 0.86, 0]));
  g.add(mesh(new THREE.SphereGeometry(0.035, 12, 10), skinM, [0.14, 0.86, 0]));
  // eyes
  const eyeM = mat("#1d1410", 0.3);
  g.add(mesh(new THREE.SphereGeometry(0.017, 10, 10), eyeM, [-0.05, 0.88, 0.128]));
  g.add(mesh(new THREE.SphereGeometry(0.017, 10, 10), eyeM, [0.05, 0.88, 0.128]));
  // smile
  const smile = mesh(new THREE.TorusGeometry(0.04, 0.007, 8, 20, Math.PI), mat("#6b2e24"), [0, 0.815, 0.125], [0, 0, Math.PI]);
  g.add(smile);
  // cheeks
  const cheek = mat("#d9785f", 0.8);
  g.add(mesh(new THREE.SphereGeometry(0.022, 10, 8), cheek, [-0.085, 0.84, 0.105], [0, 0, 0], [1, 0.6, 0.4]));
  g.add(mesh(new THREE.SphereGeometry(0.022, 10, 8), cheek, [0.085, 0.84, 0.105], [0, 0, 0], [1, 0.6, 0.4]));

  if (headwear === "gele") {
    // wrapped head-tie
    g.add(mesh(new THREE.SphereGeometry(0.155, 32, 20), accentM, [0, 0.95, -0.01], [0, 0, 0], [1.1, 0.75, 1.05]));
    g.add(mesh(new THREE.TorusGeometry(0.14, 0.045, 12, 32), accentM, [0, 0.97, 0], [Math.PI / 2, 0, 0]));
    g.add(mesh(new THREE.SphereGeometry(0.07, 16, 12), clothM, [0.12, 1.06, -0.02], [0, 0, 0.5], [1.4, 0.6, 0.8]));
  } else if (headwear === "fila") {
    g.add(mesh(new THREE.CylinderGeometry(0.12, 0.145, 0.14, 32), accentM, [0, 1.02, 0]));
    g.add(mesh(new THREE.SphereGeometry(0.12, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), accentM, [0, 1.09, 0]));
  } else if (headwear === "braids") {
    g.add(mesh(new THREE.SphereGeometry(0.148, 32, 20, 0, Math.PI * 2, 0, Math.PI / 1.8), mat("#1a120e"), [0, 0.875, -0.005]));
    for (let i = 0; i < 5; i++) {
      g.add(mesh(capsule(0.018, 0.16), mat("#1a120e"), [-0.1 + i * 0.05, 0.78, -0.12]));
    }
  } else if (headwear === "scarf") {
    g.add(mesh(new THREE.SphereGeometry(0.152, 32, 20), clothM, [0, 0.93, -0.01], [0, 0, 0], [1.05, 0.8, 1.02]));
    g.add(mesh(new THREE.SphereGeometry(0.05, 12, 10), clothM, [0, 1.05, 0.08]));
  }
  if (elder) {
    // glasses
    const gm = mat("#2b2b2b", 0.3, 0.4);
    g.add(mesh(new THREE.TorusGeometry(0.035, 0.006, 8, 24), gm, [-0.052, 0.885, 0.135]));
    g.add(mesh(new THREE.TorusGeometry(0.035, 0.006, 8, 24), gm, [0.052, 0.885, 0.135]));
  }
  g.scale.setScalar(s);
  return g;
}

// ---------- Memory objects ----------
function lunchbox() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(0.26, 0.14, 0.16), mat("#d94f3d", 0.4, 0.2), [0, 0.07, 0]));
  g.add(mesh(new THREE.BoxGeometry(0.265, 0.03, 0.165), mat("#f2e3c6", 0.4, 0.2), [0, 0.1, 0]));
  g.add(mesh(new THREE.TorusGeometry(0.06, 0.012, 8, 24, Math.PI), mat("#333"), [0, 0.15, 0]));
  g.add(mesh(new THREE.BoxGeometry(0.04, 0.03, 0.01), mat("#e8c15a", 0.3, 0.6), [0, 0.07, 0.082]));
  return g;
}
function radio() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(0.3, 0.18, 0.12), mat("#7a4a28", 0.5), [0, 0.09, 0]));
  g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.01, 32), mat("#d8c39a"), [-0.06, 0.09, 0.061], [Math.PI / 2, 0, 0]));
  for (let i = 0; i < 4; i++) g.add(mesh(new THREE.BoxGeometry(0.08, 0.008, 0.005), mat("#3a2416"), [0.08, 0.05 + i * 0.025, 0.061]));
  g.add(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 16), mat("#e8c15a", 0.3, 0.6), [0.08, 0.15, 0.062], [Math.PI / 2, 0, 0]));
  g.add(mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.22, 8), mat("#999", 0.3, 0.8), [0.12, 0.28, -0.03], [0, 0, -0.3]));
  return g;
}
function storybook() {
  const g = new THREE.Group();
  const page = mat("#f6ecd6", 0.9);
  g.add(mesh(new THREE.BoxGeometry(0.17, 0.015, 0.22), page, [-0.085, 0.02, 0], [0, 0, 0.12]));
  g.add(mesh(new THREE.BoxGeometry(0.17, 0.015, 0.22), page, [0.085, 0.02, 0], [0, 0, -0.12]));
  g.add(mesh(new THREE.BoxGeometry(0.18, 0.008, 0.23), mat("#2f5d8a"), [-0.088, 0.008, 0], [0, 0, 0.12]));
  g.add(mesh(new THREE.BoxGeometry(0.18, 0.008, 0.23), mat("#2f5d8a"), [0.088, 0.008, 0], [0, 0, -0.12]));
  g.add(mesh(new THREE.BoxGeometry(0.015, 0.004, 0.14), mat("#c8553d"), [0.02, 0.035, 0.1], [0.2, 0, 0]));
  return g;
}
function mango() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.SphereGeometry(0.09, 24, 18), mat("#f0a830", 0.45), [0, 0.08, 0], [0, 0, 0.3], [1.25, 0.9, 0.95]));
  g.add(mesh(new THREE.SphereGeometry(0.05, 16, 12), mat("#d9603b", 0.5), [0.05, 0.1, 0.03], [0, 0, 0.3], [1, 0.8, 0.9]));
  g.add(mesh(new THREE.SphereGeometry(0.05, 12, 8), mat("#4f8a3c"), [0.02, 0.16, -0.02], [0.4, 0, 0.6], [1.6, 0.15, 0.7]));
  return g;
}
function umbrella() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.SphereGeometry(0.17, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat("#e3b23c", 0.5), [0, 0.22, 0], [0, 0, 0], [1, 0.7, 1]));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.add(mesh(new THREE.SphereGeometry(0.045, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(i % 2 ? "#c8553d" : "#2f5d8a"), [Math.sin(a) * 0.15, 0.2, Math.cos(a) * 0.15], [0, 0, 0], [1, 0.5, 1]));
  }
  g.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 8), mat("#5a3a22"), [0, 0.12, 0]));
  const hook = mesh(new THREE.TorusGeometry(0.035, 0.009, 8, 20, Math.PI * 1.2), mat("#5a3a22"), [0.03, 0.03, 0], [0, 0, Math.PI * 0.9]);
  g.add(hook);
  return g;
}
function heart() {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.03);
  shape.bezierCurveTo(0, 0.06, -0.05, 0.1, -0.09, 0.1);
  shape.bezierCurveTo(-0.16, 0.1, -0.16, 0.02, -0.16, 0.02);
  shape.bezierCurveTo(-0.16, -0.03, -0.1, -0.07, 0, -0.13);
  shape.bezierCurveTo(0.1, -0.07, 0.16, -0.03, 0.16, 0.02);
  shape.bezierCurveTo(0.16, 0.02, 0.16, 0.1, 0.09, 0.1);
  shape.bezierCurveTo(0.05, 0.1, 0, 0.06, 0, 0.03);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 4 });
  geo.center();
  g.add(mesh(geo, mat("#c0392b", 0.35), [0, 0.15, 0]));
  g.add(mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.03, 32), mat("#8a5a34"), [0, 0.015, 0]));
  return g;
}
function gift() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(0.2, 0.16, 0.2), mat("#3f7d5a"), [0, 0.08, 0]));
  g.add(mesh(new THREE.BoxGeometry(0.21, 0.04, 0.21), mat("#2f5f44"), [0, 0.17, 0]));
  g.add(mesh(new THREE.BoxGeometry(0.035, 0.2, 0.212), mat("#e8c15a", 0.4, 0.3), [0, 0.1, 0]));
  g.add(mesh(new THREE.BoxGeometry(0.212, 0.2, 0.035), mat("#e8c15a", 0.4, 0.3), [0, 0.1, 0]));
  g.add(mesh(new THREE.TorusGeometry(0.035, 0.012, 8, 20), mat("#e8c15a", 0.4, 0.3), [-0.035, 0.21, 0], [0.3, 0, 0]));
  g.add(mesh(new THREE.TorusGeometry(0.035, 0.012, 8, 20), mat("#e8c15a", 0.4, 0.3), [0.035, 0.21, 0], [-0.3, 0, 0]));
  return g;
}

const exporter = new GLTFExporter();
async function save(obj, file) {
  const scene = new THREE.Scene();
  scene.add(obj);
  const buf = await exporter.parseAsync(scene, { binary: true });
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(buf));
  console.log("wrote", file, (buf.byteLength / 1024).toFixed(0) + " KB");
}

const out = "public/models/placeholder";
await save(figurine({ skin: "#6b3f2a", cloth: "#d9a441", accent: "#c8553d", headwear: "gele" }), `${out}/figurine-a.glb`);
await save(figurine({ skin: "#5a3422", cloth: "#2f5d8a", accent: "#e8c15a", headwear: "fila" }), `${out}/figurine-b.glb`);
await save(figurine({ skin: "#7a4a30", cloth: "#3f7d5a", accent: "#d9a441", headwear: "scarf", elder: true }), `${out}/figurine-c.glb`);
await save(figurine({ skin: "#6b3f2a", cloth: "#8a4f7d", accent: "#e3b23c", headwear: "braids", child: true }), `${out}/figurine-d.glb`);
await save(lunchbox(), `${out}/lunchbox.glb`);
await save(radio(), `${out}/radio.glb`);
await save(storybook(), `${out}/storybook.glb`);
await save(mango(), `${out}/mango.glb`);
await save(umbrella(), `${out}/umbrella.glb`);
await save(heart(), `${out}/heart.glb`);
await save(gift(), `${out}/gift.glb`);
