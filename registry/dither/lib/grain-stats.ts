/* ------------------------------------------------------------------ *
 * What a photo says before its colours are replaced: its average colour
 * and the axis along which its colours differ most (white petals against
 * green, yellow leaves against black…). The rarer side of that axis is
 * the shape, the common one is the ground. Works for any photo.
 * ------------------------------------------------------------------ */

type Vec = [number, number, number];

export interface PhotoStats {
  mean: Vec;
  axis: Vec;
  axis2: Vec;
  /** Along the axis: the start of the ground, the edge of the shape, its heart. */
  range: Vec;
  /** Standard deviation along the second axis. */
  spread: number;
}

const SIDE = 24;
/** Share of the image that is ground. */
const GROUND = 0.58;

const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: Vec): Vec => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** Direction in which the points spread most (power iteration on their covariance). */
function mainAxis(points: Vec[], start: Vec): Vec {
  let v = unit(start);
  for (let n = 0; n < 24; n++) {
    const next: Vec = [0, 0, 0];
    for (const p of points) {
      const k = dot(p, v);
      for (let i = 0; i < 3; i++) next[i] += k * p[i];
    }
    if (Math.hypot(...next) < 1e-9) break;
    v = unit(next);
  }
  return v;
}

const cache = new WeakMap<HTMLImageElement, Map<string, PhotoStats>>();

/** Read on the part of the photo that a zoom keeps in view. */
export function readStats(img: HTMLImageElement, focus: readonly [number, number], zoom: number): PhotoStats {
  const key = `${focus[0]},${focus[1]},${zoom}`;
  const known = cache.get(img) ?? new Map<string, PhotoStats>();
  cache.set(img, known);
  const hit = known.get(key);
  if (hit) return hit;
  // Halved step by step: each sample is a true average, close to the melted photo.
  const iw = img.naturalWidth, ih = img.naturalHeight, sw = iw / zoom, sh = ih / zoom;
  let canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIDE * 8;
  canvas.getContext("2d")!.drawImage(img, focus[0] * (iw - sw), focus[1] * (ih - sh), sw, sh, 0, 0, canvas.width, canvas.height);
  while (canvas.width > SIDE) {
    const half = document.createElement("canvas");
    half.width = half.height = canvas.width / 2;
    half.getContext("2d")!.drawImage(canvas, 0, 0, half.width, half.height);
    canvas = half;
  }
  const { data } = canvas.getContext("2d")!.getImageData(0, 0, SIDE, SIDE);
  const points: Vec[] = [];
  const mean: Vec = [0, 0, 0];
  for (let i = 0; i < data.length; i += 4) {
    const p: Vec = [data[i] / 255, data[i + 1] / 255, data[i + 2] / 255];
    points.push(p);
    for (let k = 0; k < 3; k++) mean[k] += p[k] / (SIDE * SIDE);
  }
  for (const p of points) for (let k = 0; k < 3; k++) p[k] -= mean[k];

  let axis = mainAxis(points, [1, 0.9, 0.8]);
  const rest = points.map((p): Vec => {
    const k = dot(p, axis);
    return [p[0] - k * axis[0], p[1] - k * axis[1], p[2] - k * axis[2]];
  });
  const axis2 = mainAxis(rest, [0.2, -1, 0.7]);
  // The long tail is the shape.
  const skew = points.reduce((sum, p) => sum + dot(p, axis) ** 3, 0);
  if (skew < 0) axis = [-axis[0], -axis[1], -axis[2]];

  const along = points.map((p) => dot(p, axis)).sort((a, b) => a - b);
  const at = (q: number) => along[Math.round(q * (along.length - 1))];
  const lo = at(0.04);
  const edge = Math.max(at(GROUND), lo + 0.01);
  const stats: PhotoStats = {
    mean,
    axis,
    axis2,
    range: [lo, edge, Math.max(at(0.98), edge + 0.02)],
    spread: Math.max(0.02, Math.sqrt(rest.reduce((sum, p) => sum + dot(p, axis2) ** 2, 0) / rest.length)),
  };
  known.set(key, stats);
  return stats;
}
