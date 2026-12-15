export const PART_SPECS = [
  { id: "head", label: "Kepala", bone: "HEAD", z: 8, w: 68, h: 72, pivot: [0.48, 0.22], ratio: [0.0, 0.0, 1.0, 0.30] },
  { id: "peci", label: "Peci", bone: "PECI_TIP", z: 9, w: 58, h: 30, pivot: [0.50, 0.15], ratio: [0.15, 0.0, 0.85, 0.13] },
  { id: "body", label: "Badan", bone: "BODY", z: 5, w: 72, h: 92, pivot: [0.50, 0.18], ratio: [0.20, 0.26, 0.80, 0.62] },
  { id: "baju_hem", label: "Ujung Baju", bone: "BAJU_HEM", z: 6, w: 76, h: 28, pivot: [0.50, 0.85], ratio: [0.18, 0.56, 0.82, 0.68] },
  { id: "arm_l", label: "Lengan Atas Ki", bone: "ARM_L", z: 2, w: 28, h: 46, pivot: [0.50, 0.82], ratio: [0.05, 0.28, 0.35, 0.50] },
  { id: "forearm_l", label: "Lengan Bawah Ki", bone: "FOREARM_L", z: 2, w: 26, h: 44, pivot: [0.50, 0.84], ratio: [0.02, 0.46, 0.32, 0.66] },
  { id: "arm_r", label: "Lengan Atas Ka", bone: "ARM_R", z: 10, w: 28, h: 46, pivot: [0.50, 0.82], ratio: [0.65, 0.28, 0.95, 0.50] },
  { id: "forearm_r", label: "Lengan Bawah Ka", bone: "FOREARM_R", z: 11, w: 26, h: 44, pivot: [0.50, 0.84], ratio: [0.68, 0.46, 0.98, 0.66] },
  { id: "leg_l", label: "Paha & Betis Ki", bone: "LEG_L", z: 3, w: 34, h: 78, pivot: [0.50, 0.88], ratio: [0.24, 0.58, 0.52, 0.92] },
  { id: "foot_l", label: "Kaki Ki", bone: "FOOT_L", z: 3, w: 42, h: 22, pivot: [0.32, 0.72], ratio: [0.22, 0.88, 0.55, 1.0] },
  { id: "leg_r", label: "Paha & Betis Ka", bone: "LEG_R", z: 4, w: 34, h: 78, pivot: [0.50, 0.88], ratio: [0.48, 0.58, 0.76, 0.92] },
  { id: "foot_r", label: "Kaki Ka", bone: "FOOT_R", z: 4, w: 42, h: 22, pivot: [0.32, 0.72], ratio: [0.45, 0.88, 0.80, 1.0] },
  { id: "umbrella", label: "Payung", bone: "UMBRELLA_CANOPY", z: 12, w: 120, h: 124, pivot: [0.50, 0.14], ratio: [0.45, 0.0, 1.0, 0.65] }
];

export function cleanSolidBackground(rgba, w, h, tol = 28) {
  const out = new Uint8ClampedArray(rgba);
  const vis = new Uint8Array(w * h);
  const r0 = out[0], g0 = out[1], b0 = out[2], a0 = out[3];
  if (a0 < 15) return out;
  const q = new Int32Array(w * h);
  let head = 0, tail = 0;
  const push = (x, y) => {
    const idx = y * w + x;
    if (vis[idx]) return;
    const p = idx * 4;
    if (Math.abs(out[p] - r0) <= tol && Math.abs(out[p + 1] - g0) <= tol && Math.abs(out[p + 2] - b0) <= tol) {
      vis[idx] = 1; out[p + 3] = 0; q[tail++] = idx;
    }
  };
  for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
  for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
  while (head < tail) {
    const cur = q[head++], cx = cur % w, cy = (cur - cx) / w;
    if (cx > 0) push(cx - 1, cy);
    if (cx + 1 < w) push(cx + 1, cy);
    if (cy > 0) push(cx, cy - 1);
    if (cy + 1 < h) push(cx, cy + 1);
  }
  return out;
}

export function segmentRawZones(w, h) {
  const zones = {};
  for (const spec of PART_SPECS) {
    const [x1, y1, x2, y2] = spec.ratio;
    zones[spec.id] = {
      x: Math.round(x1 * w), y: Math.round(y1 * h),
      w: Math.max(8, Math.round((x2 - x1) * w)), h: Math.max(8, Math.round((y2 - y1) * h)),
      jointCap: true
    };
  }
  return zones;
}
