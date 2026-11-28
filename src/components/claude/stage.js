export const MOVE_SECONDS = 0.75;

// Thrown to stop a scripted run when a newer one starts or the component goes away.
export class Cancelled extends Error {}

// Where to put the cursor for an element inside the stage, plus which way its labels should open
// so they never run off the right edge or get clipped at the bottom.
export function pointIn(stage, el, align = "center") {
  if (!stage || !el) return null;
  const s = stage.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const x = r.left - s.left + (align === "start" ? Math.min(28, r.width / 2) : Math.min(r.width / 2, 60));
  const y = r.top - s.top + r.height / 2;
  return { x, y, flip: x > s.width - 250, flipY: y > s.height - 110 };
}
