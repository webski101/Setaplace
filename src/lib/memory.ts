/**
 * Turns a short written memory into 1–2 concrete "memory object" prompts
 * that Tripo's text-to-model can sculpt and place on the person's plate.
 * Pure keyword rules — no extra LLM cost.
 */

interface Rule {
  keywords: string[];
  label: string;
  prompt: string;
}

export const STYLE =
  "stylized miniature collectible, warm hand-painted clay toy look, soft rounded shapes, single object centered, plain background";

const RULES: Rule[] = [
  { keywords: ["lunch", "school bag", "packed"], label: "Lunch box", prompt: "a small metal school lunch box with a handle, slightly worn, cheerful colours" },
  { keywords: ["bicycle", "bike", "cycle"], label: "Bicycle", prompt: "a vintage children's bicycle with a little bell and basket" },
  { keywords: ["book", "read", "story", "stories", "homework", "study", "taught me to read"], label: "Storybook", prompt: "an open storybook with a ribbon bookmark, warm paper pages" },
  { keywords: ["fees", "university", "college", "graduation", "graduate"], label: "Graduation cap", prompt: "a graduation mortarboard cap with a tassel resting on a rolled diploma" },
  { keywords: ["cook", "cooking", "kitchen", "jollof", "food", "meal", "soup", "stew", "pot", "rice"], label: "Cooking pot", prompt: "a round aluminium cooking pot with a lid, steaming, West African kitchen style" },
  { keywords: ["radio"], label: "Radio", prompt: "a retro wooden tabletop radio with round dials and a speaker grille" },
  { keywords: ["music", "song", "sing", "guitar", "piano", "drum"], label: "Music note", prompt: "a small acoustic guitar leaning on a tiny wooden stool" },
  { keywords: ["farm", "garden", "plant", "yam", "harvest", "cassava"], label: "Harvest basket", prompt: "a woven basket filled with yams and fresh vegetables" },
  { keywords: ["car", "drive", "drove", "taxi", "bus", "road trip", "journey", "village"], label: "Car", prompt: "a cute vintage family car, rounded body, toy-like proportions" },
  { keywords: ["church", "pray", "prayer", "god", "faith", "mosque"], label: "Candle", prompt: "a lit candle in a brass holder with a soft flame" },
  { keywords: ["football", "soccer", "ball", "sport"], label: "Football", prompt: "a classic black and white football" },
  { keywords: ["sew", "sewing", "tailor", "dress", "cloth", "ankara", "fabric"], label: "Sewing machine", prompt: "a vintage hand-crank sewing machine with a spool of colourful thread" },
  { keywords: ["market", "trade", "shop", "business", "sell"], label: "Market basket", prompt: "a colourful woven market basket with fruit and folded fabric" },
  { keywords: ["umbrella", "rain"], label: "Umbrella", prompt: "a bright open umbrella with a curved wooden handle" },
  { keywords: ["phone", "call", "called", "video call"], label: "Telephone", prompt: "a retro rotary telephone with a coiled cord" },
  { keywords: ["letter", "letters", "wrote", "write"], label: "Letter", prompt: "a folded handwritten letter with a wax seal and an envelope" },
  { keywords: ["hospital", "sick", "nurse", "doctor", "medicine", "cared"], label: "Care", prompt: "a small first-aid kit tin with a red cross, friendly rounded design" },
  { keywords: ["corn"], label: "Roasted corn", prompt: "two roasted corn cobs with husks on a small wooden plate" },
  { keywords: ["mango", "orange", "fruit", "tree"], label: "Mango", prompt: "a ripe mango with a green leaf on a small wooden plate" },
  { keywords: ["money", "saved", "saving", "paid"], label: "Savings tin", prompt: "a small tin money box with a coin slot" },
  { keywords: ["game", "chess", "play", "played", "ludo"], label: "Game", prompt: "a small wooden ludo board game with colourful pieces" },
  { keywords: ["camera", "photo", "photos", "picture"], label: "Camera", prompt: "a vintage film camera with a leather strap" },
  { keywords: ["tea", "coffee", "cup"], label: "Teacup", prompt: "a delicate floral teacup on a saucer" },
  { keywords: ["hug", "love", "heart", "kind", "smile", "laugh"], label: "Heart", prompt: "a smooth carved wooden heart on a tiny stand" },
  { keywords: ["travel", "abroad", "airport", "plane", "flight"], label: "Suitcase", prompt: "a vintage leather suitcase with travel stickers" },
  { keywords: ["house", "built", "roof"], label: "Little house", prompt: "a tiny cosy house with a warm glowing window" },
];

const FALLBACK: Rule[] = [
  { keywords: [], label: "Gratitude heart", prompt: "a smooth carved wooden heart on a tiny stand" },
  { keywords: [], label: "Gift", prompt: "a small wrapped gift box with a ribbon bow" },
];

export function deriveMemoryObjects(memory: string, max = 2): { label: string; prompt: string }[] {
  const text = ` ${memory.toLowerCase()} `;
  const esc = (k: string) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const scored: { rule: Rule; at: number }[] = [];
  for (const rule of RULES) {
    let at = -1;
    for (const k of rule.keywords) {
      // Whole-word match (with simple plural), so substrings inside other words no longer match
      // and "car" no longer matches "carry".
      const re = new RegExp(`(^|[^a-z])${esc(k)}(s|es)?([^a-z]|$)`);
      const m = re.exec(text);
      if (m && (at === -1 || m.index < at)) at = m.index;
    }
    if (at !== -1) scored.push({ rule, at });
  }
  // Objects appear in the order they are mentioned in the memory.
  scored.sort((a, b) => a.at - b.at);
  const hits: Rule[] = scored.slice(0, max).map((s) => s.rule);
  for (const f of FALLBACK) {
    if (hits.length >= max) break;
    if (!hits.includes(f)) hits.push(f);
  }
  return hits.slice(0, max).map((r) => ({ label: r.label, prompt: `${r.prompt}, ${STYLE}` }));
}

export function figurinePrompt(name: string, relation: string, memory: string): string {
  return `A stylized, heartwarming collectible figurine of a friendly ${relation || "family member"}, full body, standing, warm smile, wearing colourful West African ankara-inspired clothing, smooth clay-toy style, soft rounded shapes, single character, plain background`;
}
