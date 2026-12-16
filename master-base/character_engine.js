export const PART_SPECS = [
  { id: "head", label: "Kepala", bone: "HEAD", z: 8, w: 54, h: 58, pivot: [0.48, 0.86], ratio: [0.15, 0.04, 0.85, 0.28], assetId: "H02" },
  { id: "peci", label: "Kopiah", bone: "PECI_TIP", z: 9, w: 52, h: 22, pivot: [0.50, 0.82], ratio: [0.18, 0.0, 0.82, 0.12], assetId: "H01" },
  { id: "neck", label: "Leher", bone: "HEAD", z: 7, w: 22, h: 24, pivot: [0.50, 0.12], ratio: [0.40, 0.25, 0.60, 0.4], assetId: "N01" },
  { id: "collar", label: "Kerah", bone: "BODY", z: 9, w: 48, h: 22, pivot: [0.50, 0.2], ratio: [0.35, 0.24, 0.65, 0.32], assetId: "H04" },
  { id: "body", label: "Badan", bone: "BODY", z: 5, w: 54, h: 78, pivot: [0.50, 0.92], ratio: [0.22, 0.26, 0.78, 0.58], assetId: "B01" },
  { id: "baju_hem", label: "Ujung Baju", bone: "BAJU_HEM", z: 6, w: 58, h: 24, pivot: [0.50, 0.88], ratio: [0.20, 0.54, 0.80, 0.66], assetId: "C01" },
  { id: "arm_l", label: "Lengan Atas Ki", bone: "ARM_L", z: 2, w: 20, h: 38, pivot: [0.50, 0.86], ratio: [0.20, 0.28, 0.45, 0.46], assetId: "A01" },
  { id: "forearm_l", label: "Lengan Bawah Ki", bone: "FOREARM_L", z: 2, w: 18, h: 36, pivot: [0.50, 0.86], ratio: [0.25, 0.44, 0.55, 0.60], assetId: "A02" },
  { id: "hand_l", label: "Tangan Ki", bone: "HAND_L", z: 2, w: 18, h: 22, pivot: [0.50, 0.2], ratio: [0.25, 0.55, 0.50, 0.70], assetId: "A03" },
  { id: "arm_r", label: "Lengan Atas Ka", bone: "ARM_R", z: 10, w: 20, h: 38, pivot: [0.50, 0.86], ratio: [0.20, 0.28, 0.45, 0.46], assetId: "A04" },
  { id: "forearm_r", label: "Lengan Bawah Ka", bone: "FOREARM_R", z: 11, w: 18, h: 36, pivot: [0.50, 0.86], ratio: [0.25, 0.44, 0.58, 0.60], assetId: "A05" },
  { id: "hand_r", label: "Tangan Ka", bone: "HAND_R", z: 12, w: 18, h: 22, pivot: [0.50, 0.2], ratio: [0.50, 0.55, 0.75, 0.70], assetId: "A06" },
  { id: "leg_l", label: "Paha Ki", bone: "LEG_L", z: 3, w: 24, h: 50, pivot: [0.50, 0.88], ratio: [0.28, 0.58, 0.68, 0.78], assetId: "L01" },
  { id: "shin_l", label: "Betis Ki", bone: "SHIN_L", z: 3, w: 22, h: 48, pivot: [0.50, 0.88], ratio: [0.28, 0.76, 0.68, 0.93], assetId: "L02" },
  { id: "foot_l", label: "Kaki Ki", bone: "FOOT_L", z: 3, w: 32, h: 15, pivot: [0.50, 0.76], ratio: [0.28, 0.91, 0.74, 1.0], assetId: "F01" },
  { id: "leg_r", label: "Paha Ka", bone: "LEG_R", z: 4, w: 24, h: 50, pivot: [0.50, 0.88], ratio: [0.28, 0.58, 0.68, 0.78], assetId: "L03" },
  { id: "shin_r", label: "Betis Ka", bone: "SHIN_R", z: 4, w: 22, h: 48, pivot: [0.50, 0.88], ratio: [0.28, 0.76, 0.68, 0.93], assetId: "L04" },
  { id: "foot_r", label: "Kaki Ka", bone: "FOOT_R", z: 4, w: 32, h: 15, pivot: [0.50, 0.76], ratio: [0.28, 0.91, 0.74, 1.0], assetId: "F02" }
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
