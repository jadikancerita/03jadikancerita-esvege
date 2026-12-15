// Dual-Mode PNG -> SVG Vectorizer & Numeric Parity Evaluator (Zero-Dependency ES Module)

const hex2 = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
const rgbHex = (r, g, b) => `#${hex2(r)}${hex2(g)}${hex2(b)}`;
const packRgba = (r, g, b, a) => (((r & 255) << 24) | ((g & 255) << 16) | ((b & 255) << 8) | (a & 255)) >>> 0;
const unpackRgba = (k) => [(k >>> 24) & 255, (k >>> 16) & 255, (k >>> 8) & 255, k & 255];

export function vectorizePixelExact(raster, opts = {}) {
  const { width: w, height: h, data } = raster;
  const maxRects = opts.maxRects ?? 120000;
  const n = w * h;
  const keys = new Uint32Array(n);
  const counts = new Map();
  let opaque = true;
  for (let i = 0; i < n; i++) {
    const o = i * 4, a = data[o + 3];
    if (a === 0) { opaque = false; continue; }
    if (a < 255) opaque = false;
    const k = packRgba(data[o], data[o + 1], data[o + 2], a);
    keys[i] = k;
    counts.set(k, (counts.get(k) || 0) + 1);
  }
  let bgKey = 0;
  if (opts.background !== false && opaque && counts.size > 1) {
    let best = 0;
    for (const [k, cnt] of counts) if (cnt > best) { best = cnt; bgKey = k; }
  }
  const vis = new Uint8Array(n);
  if (bgKey !== 0) for (let i = 0; i < n; i++) if (keys[i] === bgKey) vis[i] = 1;
  const byColor = new Map();
  let shapes = bgKey !== 0 ? 1 : 0;
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const idx = row + x, k = keys[idx];
      if (k === 0 || vis[idx]) continue;
      let rw = 1;
      while (x + rw < w && !vis[row + x + rw] && keys[row + x + rw] === k) rw++;
      let rh = 1;
      outer: while (y + rh < h) {
        const rOff = (y + rh) * w;
        for (let dx = 0; dx < rw; dx++) if (vis[rOff + x + dx] || keys[rOff + x + dx] !== k) break outer;
        rh++;
      }
      for (let dy = 0; dy < rh; dy++) {
        const rOff = (y + dy) * w;
        for (let dx = 0; dx < rw; dx++) vis[rOff + x + dx] = 1;
      }
      if (++shapes > maxRects) throw new Error(`Melebihi batas maxRects (${maxRects}); gunakan mode curve-trace.`);
      let list = byColor.get(k);
      if (!list) byColor.set(k, list = []);
      list.push(`<rect x="${x}" y="${y}" width="${rw}" height="${rh}"/>`);
    }
  }
  const groups = [];
  if (bgKey !== 0) {
    const [r, g, b] = unpackRgba(bgKey);
    groups.push(`<rect width="${w}" height="${h}" fill="${rgbHex(r, g, b)}"/>`);
  }
  for (const [k, rects] of byColor) {
    const [r, g, b, a] = unpackRgba(k);
    const op = a < 255 ? ` fill-opacity="${(a / 255).toFixed(4)}"` : "";
    groups.push(`<g fill="${rgbHex(r, g, b)}"${op}>${rects.join("")}</g>`);
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" shape-rendering="crispEdges">${groups.join("")}</svg>`;
  return { mode: "pixel", svg, shapes, colors: counts.size, width: w, height: h };
}

function quantizePalette(raster, maxColors = 16, alphaFloor = 16) {
  const { width: w, height: h, data } = raster;
  const n = w * h;
  const samples = [];
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    if (data[o + 3] >= alphaFloor) samples.push([data[o], data[o + 1], data[o + 2]]);
  }
  if (!samples.length) return { palette: [], classes: new Int32Array(n).fill(-1) };
  const stride = Math.max(1, Math.floor(samples.length / 4096));
  const sub = [];
  for (let i = 0; i < samples.length; i += stride) sub.push(samples[i]);
  const centers = [sub[0].slice()];
  while (centers.length < Math.min(maxColors, sub.length)) {
    let bestIdx = 0, bestD = -1;
    for (let i = 0; i < sub.length; i++) {
      let minD = Infinity;
      for (const c of centers) {
        const d = (sub[i][0] - c[0]) ** 2 + (sub[i][1] - c[1]) ** 2 + (sub[i][2] - c[2]) ** 2;
        if (d < minD) minD = d;
      }
      if (minD > bestD) { bestD = minD; bestIdx = i; }
    }
    if (bestD <= 1) break;
    centers.push(sub[bestIdx].slice());
  }
  for (let it = 0; it < 6; it++) {
    const sum = centers.map(() => [0, 0, 0, 0]);
    for (const p of sub) {
      let bi = 0, bd = Infinity;
      for (let k = 0; k < centers.length; k++) {
        const c = centers[k];
        const d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2;
        if (d < bd) { bd = d; bi = k; }
      }
      sum[bi][0] += p[0]; sum[bi][1] += p[1]; sum[bi][2] += p[2]; sum[bi][3] += 1;
    }
    for (let k = 0; k < centers.length; k++) {
      if (sum[k][3] > 0) centers[k] = [Math.round(sum[k][0] / sum[k][3]), Math.round(sum[k][1] / sum[k][3]), Math.round(sum[k][2] / sum[k][3])];
    }
  }
  const classes = new Int32Array(n).fill(-1);
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    if (data[o + 3] < alphaFloor) continue;
    let bi = 0, bd = Infinity;
    for (let k = 0; k < centers.length; k++) {
      const c = centers[k];
      const d = (data[o] - c[0]) ** 2 + (data[o + 1] - c[1]) ** 2 + (data[o + 2] - c[2]) ** 2;
      if (d < bd) { bd = d; bi = k; }
    }
    classes[i] = bi;
  }
  return { palette: centers, classes };
}

function rdpSimplify(pts, eps) {
  if (pts.length <= 3) return pts;
  let maxD = 0, idx = 0;
  const [x1, y1] = pts[0], [x2, y2] = pts[pts.length - 1];
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + x2 * y1 - y2 * x1) / len;
    if (d > maxD) { maxD = d; idx = i; }
  }
  if (maxD > eps) {
    const left = rdpSimplify(pts.slice(0, idx + 1), eps);
    const right = rdpSimplify(pts.slice(idx), eps);
    return [...left.slice(0, -1), ...right];
  }
  return [pts[0], pts[pts.length - 1]];
}

function loopToPathD(rawLoop, eps = 0.45, cornerDeg = 75, prec = 2) {
  const f = (v) => Number(v.toFixed(prec));
  const col = [];
  const m = rawLoop.length;
  for (let i = 0; i < m; i++) {
    const p0 = rawLoop[(i - 1 + m) % m], p1 = rawLoop[i], p2 = rawLoop[(i + 1) % m];
    if ((p1[0] - p0[0]) * (p2[1] - p1[1]) !== (p1[1] - p0[1]) * (p2[0] - p1[0])) col.push(p1);
  }
  if (col.length < 3) return "";
  const half = Math.floor(col.length / 2);
  const a = rdpSimplify(col.slice(0, half + 1), eps);
  const b = rdpSimplify([...col.slice(half), col[0]], eps);
  const pts = [...a.slice(0, -1), ...b.slice(0, -1)];
  const n = pts.length;
  if (n < 3) return "";
  const cosLim = Math.cos((cornerDeg * Math.PI) / 180);
  const isCorner = pts.map((p, i) => {
    const prev = pts[(i - 1 + n) % n], next = pts[(i + 1) % n];
    const v1x = p[0] - prev[0], v1y = p[1] - prev[1], v2x = next[0] - p[0], v2y = next[1] - p[1];
    const d1 = Math.hypot(v1x, v1y) || 1, d2 = Math.hypot(v2x, v2y) || 1;
    return ((v1x * v2x + v1y * v2y) / (d1 * d2)) < cosLim;
  });
  const mids = pts.map((p, i) => {
    const nx = pts[(i + 1) % n];
    return [(p[0] + nx[0]) * 0.5, (p[1] + nx[1]) * 0.5];
  });
  let d = `M${f(mids[n - 1][0])} ${f(mids[n - 1][1])}`;
  for (let i = 0; i < n; i++) {
    const p = pts[i], mNext = mids[i];
    if (isCorner[i]) d += `L${f(p[0])} ${f(p[1])}L${f(mNext[0])} ${f(mNext[1])}`;
    else d += `Q${f(p[0])} ${f(p[1])} ${f(mNext[0])} ${f(mNext[1])}`;
  }
  return d + "Z";
}

export function vectorizeCurveTrace(raster, opts = {}) {
  const { width: w, height: h } = raster;
  const maxColors = opts.colors ?? 16;
  const tol = opts.tolerance ?? 0.45;
  const cornerAngle = opts.cornerAngle ?? 75;
  const strokeWidth = opts.strokeWidth ?? 0.35;
  const { palette, classes } = quantizePalette(raster, maxColors, opts.alphaFloor ?? 16);
  const keyOf = (x, y) => `${x},${y}`;
  const paths = [];
  let shapes = 0;
  for (let ci = 0; ci < palette.length; ci++) {
    const edges = new Map();
    const addEdge = (x0, y0, x1, y1) => {
      const k = keyOf(x0, y0);
      let list = edges.get(k);
      if (!list) edges.set(k, list = []);
      list.push([x1, y1]);
    };
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (classes[y * w + x] !== ci) continue;
        if (y === 0 || classes[(y - 1) * w + x] !== ci) addEdge(x, y, x + 1, y);
        if (x === w - 1 || classes[y * w + x + 1] !== ci) addEdge(x + 1, y, x + 1, y + 1);
        if (y === h - 1 || classes[(y + 1) * w + x] !== ci) addEdge(x + 1, y + 1, x, y + 1);
        if (x === 0 || classes[y * w + x - 1] !== ci) addEdge(x, y + 1, x, y);
      }
    }
    const ds = [];
    for (const [startK, list] of edges) {
      while (list.length) {
        const [sx, sy] = startK.split(",").map(Number);
        const loop = [[sx, sy]];
        let [cx, cy] = list.pop();
        let guard = 0;
        while ((cx !== sx || cy !== sy) && guard++ < (w + 1) * (h + 1) * 2) {
          loop.push([cx, cy]);
          const nxtList = edges.get(keyOf(cx, cy));
          if (!nxtList || !nxtList.length) break;
          [cx, cy] = nxtList.pop();
        }
        const pd = loopToPathD(loop, tol, cornerAngle, 2);
        if (pd) { ds.push(pd); shapes++; }
      }
    }
    if (ds.length) {
      const [r, g, b] = palette[ci];
      const hex = rgbHex(r, g, b);
      const sw = strokeWidth > 0 ? ` stroke="${hex}" stroke-width="${strokeWidth}" stroke-linejoin="round"` : "";
      paths.push(`<path d="${ds.join("")}" fill="${hex}" fill-rule="evenodd"${sw}/>`);
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${paths.join("")}</svg>`;
  return { mode: "trace", svg, shapes, colors: palette.length, width: w, height: h };
}

function rgbToLab(r, g, b) {
  const lin = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  const R = lin(r), G = lin(g), B = lin(b);
  const X = (R * 0.4124564 + G * 0.3575761 + B * 0.1804375) / 0.95047;
  const Y = (R * 0.2126729 + G * 0.7151522 + B * 0.0721750);
  const Z = (R * 0.0193339 + G * 0.1191920 + B * 0.9503041) / 1.08883;
  const f = (t) => t > 0.008856 ? Math.cbrt(t) : (7.787 * t) + 16 / 116;
  const fx = f(X), fy = f(Y), fz = f(Z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

export function evaluateVectorParity(src, dst, opts = {}) {
  if (src.width !== dst.width || src.height !== dst.height) {
    throw new Error(`Ukuran gambar tidak sama: ${src.width}x${src.height} vs ${dst.width}x${dst.height}`);
  }
  const w = src.width, h = src.height, pixels = w * h;
  const a = src.data, b = dst.data;
  let exactPixels = 0, maxChannelDiff = 0, sqSum = 0, deSum = 0, maxDeltaE = 0;
  const lumaA = new Float64Array(pixels), lumaB = new Float64Array(pixels);
  for (let i = 0; i < pixels; i++) {
    const o = i * 4;
    const ra = a[o], ga = a[o + 1], ba = a[o + 2], aa = a[o + 3];
    const rb = b[o], gb = b[o + 1], bb = b[o + 2], ab = b[o + 3];
    if (ra === rb && ga === gb && ba === bb && aa === ab) exactPixels++;
    const dR = Math.abs(ra - rb), dG = Math.abs(ga - gb), dB = Math.abs(ba - bb), dA = Math.abs(aa - ab);
    maxChannelDiff = Math.max(maxChannelDiff, dR, dG, dB, dA);
    sqSum += dR * dR + dG * dG + dB * dB + dA * dA;
    const alA = aa / 255, alB = ab / 255;
    const cRa = ra * alA + 255 * (1 - alA), cGa = ga * alA + 255 * (1 - alA), cBa = ba * alA + 255 * (1 - alA);
    const cRb = rb * alB + 255 * (1 - alB), cGb = gb * alB + 255 * (1 - alB), cBb = bb * alB + 255 * (1 - alB);
    lumaA[i] = 0.2126 * cRa + 0.7152 * cGa + 0.0722 * cBa;
    lumaB[i] = 0.2126 * cRb + 0.7152 * cGb + 0.0722 * cBb;
    if (dR || dG || dB || dA) {
      const [L1, a1, b1] = rgbToLab(cRa, cGa, cBa);
      const [L2, a2, b2] = rgbToLab(cRb, cGb, cBb);
      const de = Math.hypot(L1 - L2, a1 - a2, b1 - b2);
      deSum += de;
      if (de > maxDeltaE) maxDeltaE = de;
    }
  }
  const exactRatio = exactPixels / Math.max(1, pixels);
  const mse = sqSum / Math.max(1, pixels * 4);
  const rmse = Math.sqrt(mse);
  const psnr = mse === 0 ? Infinity : 10 * Math.log10((255 * 255) / mse);
  const win = Math.min(8, w, h);
  const C1 = (0.01 * 255) ** 2, C2 = (0.03 * 255) ** 2;
  let ssimSum = 0, winCount = 0;
  for (let y = 0; y <= h - win; y += Math.max(1, win >> 1)) {
    for (let x = 0; x <= w - win; x += Math.max(1, win >> 1)) {
      let mA = 0, mB = 0, nW = win * win;
      for (let dy = 0; dy < win; dy++) for (let dx = 0; dx < win; dx++) {
        const idx = (y + dy) * w + (x + dx); mA += lumaA[idx]; mB += lumaB[idx];
      }
      mA /= nW; mB /= nW;
      let vA = 0, vB = 0, cov = 0;
      for (let dy = 0; dy < win; dy++) for (let dx = 0; dx < win; dx++) {
        const idx = (y + dy) * w + (x + dx);
        const da = lumaA[idx] - mA, db = lumaB[idx] - mB;
        vA += da * da; vB += db * db; cov += da * db;
      }
      vA /= nW; vB /= nW; cov /= nW;
      ssimSum += ((2 * mA * mB + C1) * (2 * cov + C2)) / ((mA * mA + mB * mB + C1) * (vA + vB + C2));
      winCount++;
    }
  }
  const ssim = winCount > 0 ? ssimSum / winCount : (mse === 0 ? 1 : 0);
  const meanDeltaE = deSum / Math.max(1, pixels);
  const lossless = exactPixels === pixels && maxChannelDiff === 0;
  const mode = opts.mode || "pixel";
  const pass = mode === "pixel"
    ? (exactRatio === 1 && maxChannelDiff === 0)
    : (ssim >= (opts.minSsim ?? 0.99) && psnr >= (opts.minPsnr ?? 38) && meanDeltaE <= (opts.maxMeanDeltaE ?? 1.5));
  return { width: w, height: h, pixels, exactPixels, exactRatio, maxChannelDiff, mse, rmse, psnr, ssim, meanDeltaE, maxDeltaE, lossless, pass };
}

export async function vectorizeAndVerifyBrowser(imgOrCanvas, opts = {}) {
  const w = imgOrCanvas.naturalWidth || imgOrCanvas.width;
  const h = imgOrCanvas.naturalHeight || imgOrCanvas.height;
  const cSrc = document.createElement("canvas"); cSrc.width = w; cSrc.height = h;
  const ctxSrc = cSrc.getContext("2d"); ctxSrc.drawImage(imgOrCanvas, 0, 0, w, h);
  const srcRaster = ctxSrc.getImageData(0, 0, w, h);
  const mode = opts.mode || "pixel";
  const vec = mode === "pixel" ? vectorizePixelExact(srcRaster, opts) : vectorizeCurveTrace(srcRaster, opts);
  const blob = new Blob([vec.svg], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const svgImg = await new Promise((res, rej) => {
    const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = url;
  });
  const cOut = document.createElement("canvas"); cOut.width = w; cOut.height = h;
  const ctxOut = cOut.getContext("2d"); ctxOut.drawImage(svgImg, 0, 0, w, h);
  URL.revokeObjectURL(url);
  const outRaster = ctxOut.getImageData(0, 0, w, h);
  const metrics = evaluateVectorParity(srcRaster, outRaster, { ...opts, mode });
  return { ...vec, metrics, srcCanvas: cSrc, outCanvas: cOut, svgImg };
}
