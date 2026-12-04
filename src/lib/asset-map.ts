/** Maps a generated object label / figurine to a placeholder GLB used in mock mode. */
const P = "/models/placeholder";

const OBJECT_MAP: Record<string, string> = {
  "Lunch box": `${P}/lunchbox.glb`,
  Radio: `${P}/radio.glb`,
  Storybook: `${P}/storybook.glb`,
  Mango: `${P}/mango.glb`,
  "Roasted corn": `${P}/mango.glb`,
  Umbrella: `${P}/umbrella.glb`,
  "Gratitude heart": `${P}/heart.glb`,
  Heart: `${P}/heart.glb`,
  Gift: `${P}/gift.glb`,
};

const FIGURINES = [`${P}/figurine-a.glb`, `${P}/figurine-b.glb`, `${P}/figurine-c.glb`, `${P}/figurine-d.glb`];

export function placeholderObject(label: string): string {
  return OBJECT_MAP[label] ?? `${P}/gift.glb`;
}

export function placeholderFigurine(seed: string): string {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return FIGURINES[h % FIGURINES.length];
}
