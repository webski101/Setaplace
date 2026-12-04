/**
 * Screen-space decluttering for the floating name labels.
 *
 * On the far side of the table perspective squeezes the seats together, so the
 * labels pile up on each other. Each label registers its DOM element; every frame
 * we measure the projected label rectangles and push overlapping ones apart
 * vertically (screen space), preferring to move far-side labels upward into the
 * empty background. Offsets are eased so labels glide rather than jump.
 */

export interface LabelEntry {
  el: HTMLElement;
  /** Smoothed offsets in screen px (dy negative = up). */
  dx: number;
  dy: number;
  /** Tie-breaker order around the table. */
  order: number;
}

const entries = new Map<string, LabelEntry>();

export function registerLabel(id: string, el: HTMLElement, order: number) {
  entries.set(id, { el, dx: 0, dy: 0, order });
  return () => {
    entries.delete(id);
    el.style.removeProperty("--label-shift");
    el.style.removeProperty("--label-dx");
  };
}

interface Rect {
  id: string;
  e: LabelEntry;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

interface Box {
  x: number; // solved horizontal offset (px)
  y: number; // solved vertical offset (px, negative = up)
}

const GAP = 6;
/** Moving sideways costs more than moving up: far-side labels go up into empty background first. */
const X_COST = 2.5;

function overlapAmount(a: Rect, ax: number, ay: number, b: Rect, bx: number, by: number) {
  const ox = Math.min(a.right + ax, b.right + bx) - Math.max(a.left + ax, b.left + bx) + GAP;
  const oy = Math.min(a.bottom + ay, b.bottom + by) - Math.max(a.top + ay, b.top + by) + GAP;
  return { ox, oy };
}

export function declutterLabels(dt: number) {
  if (entries.size === 0) return;
  const rects: Rect[] = [];
  for (const [id, e] of entries) {
    if (!e.el.isConnected) continue;
    const r = e.el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    // Undo the currently applied shift to recover the natural anchor rectangle.
    rects.push({
      id,
      e,
      left: r.left - e.dx,
      right: r.right - e.dx,
      top: r.top - e.dy,
      bottom: r.bottom - e.dy,
    });
  }
  // Lower labels (closer to the camera, lower on screen) keep their place; process bottom-to-top.
  rects.sort((a, b) => b.bottom - a.bottom || a.e.order - b.e.order);
  const solved = new Map<string, Box>();

  for (let i = 0; i < rects.length; i++) {
    const r = rects[i];
    let best: Box | null = null;
    let bestCost = Infinity;
    // Candidate moves: none, up, left, right (plus extra steps if still blocked).
    for (let step = 0; step < 8 && !best; step++) {
      const candidates: Box[] = step === 0 ? [{ x: 0, y: 0 }] : [];
      for (let j = 0; j < i; j++) {
        const o = rects[j];
        const ob = solved.get(o.id)!;
        const { ox, oy } = overlapAmount(r, 0, 0, o, ob.x, ob.y);
        if (ox <= 0 || oy <= 0) continue;
        // up: put r above o
        candidates.push({ x: 0, y: o.top + ob.y - GAP - r.bottom - step * 4 });
        // left / right of o
        candidates.push({ x: o.left + ob.x - GAP - r.right - step * 4, y: 0 });
        candidates.push({ x: o.right + ob.x + GAP - r.left + step * 4, y: 0 });
      }
      if (step > 0 && candidates.length === 0) break;
      for (const c of candidates) {
        let ok = true;
        for (let j = 0; j < i; j++) {
          const o = rects[j];
          const ob = solved.get(o.id)!;
          const { ox, oy } = overlapAmount(r, c.x, c.y, o, ob.x, ob.y);
          if (ox > 0 && oy > 0) {
            ok = false;
            break;
          }
        }
        if (!ok) continue;
        const cost = Math.abs(c.y) + X_COST * Math.abs(c.x);
        if (cost < bestCost) {
          bestCost = cost;
          best = c;
        }
      }
    }
    if (!best) {
      // Guaranteed fallback: keep stepping straight up past whatever still overlaps.
      let y = 0;
      for (let guard = 0; guard < rects.length + 2; guard++) {
        let hit: { o: Rect; ob: Box } | null = null;
        for (let j = 0; j < i; j++) {
          const o = rects[j];
          const ob = solved.get(o.id)!;
          const { ox, oy } = overlapAmount(r, 0, y, o, ob.x, ob.y);
          if (ox > 0 && oy > 0) {
            hit = { o, ob };
            break;
          }
        }
        if (!hit) break;
        y = hit.o.top + hit.ob.y - GAP - r.bottom;
      }
      best = { x: 0, y };
    }
    solved.set(r.id, best);
  }

  const k = 1 - Math.pow(0.001, dt); // smooth, ~frame-rate independent
  for (const r of rects) {
    const t = solved.get(r.id)!;
    r.e.dx += (t.x - r.e.dx) * k;
    r.e.dy += (t.y - r.e.dy) * k;
    if (Math.abs(t.x - r.e.dx) < 0.3) r.e.dx = t.x;
    if (Math.abs(t.y - r.e.dy) < 0.3) r.e.dy = t.y;
    r.e.el.style.setProperty("--label-dx", `${r.e.dx.toFixed(1)}px`);
    r.e.el.style.setProperty("--label-shift", `${r.e.dy.toFixed(1)}px`);
  }
}
