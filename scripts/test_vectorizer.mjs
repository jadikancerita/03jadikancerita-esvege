import assert from "node:assert/strict";
import { vectorizePixelExact, vectorizeCurveTrace, evaluateVectorParity } from "../master-base/vectorizer.js";

function rasterizePixelSvg(svg, w, h) {
  const out = new Uint8ClampedArray(w * h * 4);
  const parseFill = (attrs) => {
    const fm = attrs.match(/fill="#([0-9a-f]{6})"/i);
    const om = attrs.match(/fill-opacity="([0-9.]+)"/i);
    if (!fm) return [0, 0, 0, 0];
    const hex = fm[1];
    return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16), om ? Math.round(parseFloat(om[1]) * 255) : 255];
  };
  const bg = svg.match(/<svg[^>]*><rect width="\d+" height="\d+"([^/]*)\/>/);
  if (bg) {
    const [r, g, b, a] = parseFill(bg[1]);
    for (let i = 0; i < w * h; i++) { out[i * 4] = r; out[i * 4 + 1] = g; out[i * 4 + 2] = b; out[i * 4 + 3] = a; }
  }
  for (const gm of svg.matchAll(/<g ([^>]*)>([\s\S]*?)<\/g>/g)) {
    const [r, g, b, a] = parseFill(gm[1]);
    for (const rm of gm[2].matchAll(/<rect x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)"\/>/g)) {
      const rx = +rm[1], ry = +rm[2], rw = +rm[3], rh = +rm[4];
      for (let dy = 0; dy < rh; dy++) for (let dx = 0; dx < rw; dx++) {
        const o = ((ry + dy) * w + (rx + dx)) * 4;
        out[o] = r; out[o + 1] = g; out[o + 2] = b; out[o + 3] = a;
      }
    }
  }
  return { width: w, height: h, data: out };
}

function pointInPath(px, py, d) {
  const segs = [];
  for (const sub of d.split("Z")) {
    const s = sub.trim(); if (!s) continue;
    const toks = s.match(/[MLQ]|-?\d+(?:\.\d+)?/g) || [];
    let i = 0, cx = 0, cy = 0, sx = 0, sy = 0;
    while (i < toks.length) {
      const cmd = toks[i++];
      if (cmd === "M") { cx = sx = +toks[i++]; cy = sy = +toks[i++]; }
      else if (cmd === "L") { const nx = +toks[i++], ny = +toks[i++]; segs.push([cx, cy, nx, ny]); cx = nx; cy = ny; }
      else if (cmd === "Q") {
        const qx = +toks[i++], qy = +toks[i++], nx = +toks[i++], ny = +toks[i++];
        for (let t = 1; t <= 4; t++) {
          const u = t / 4, m = 1 - u;
          const bx = m * m * cx + 2 * m * u * qx + u * u * nx;
          const by = m * m * cy + 2 * m * u * qy + u * u * ny;
          segs.push([cx, cy, bx, by]); cx = bx; cy = by;
        }
      }
    }
    if (cx !== sx || cy !== sy) segs.push([cx, cy, sx, sy]);
  }
  let inside = false;
  for (const [x1, y1, x2, y2] of segs) {
    if (((y1 > py) !== (y2 > py)) && (px < ((x2 - x1) * (py - y1)) / (y2 - y1 + 1e-12) + x1)) inside = !inside;
  }
  return inside;
}

function rasterizeCurveSvg(svg, w, h) {
  const out = new Uint8ClampedArray(w * h * 4);
  const paths = [...svg.matchAll(/<path d="([^"]+)" fill="#([0-9a-f]{6})"/gi)].map(m => ({
    d: m[1], rgb: [parseInt(m[2].slice(0, 2), 16), parseInt(m[2].slice(2, 4), 16), parseInt(m[2].slice(4, 6), 16)]
  }));
  const sub = [0.25, 0.75];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let r = 0, g = 0, b = 0, a = 0;
    for (const sy of sub) for (const sx of sub) {
      for (let p = paths.length - 1; p >= 0; p--) {
        if (pointInPath(x + sx, y + sy, paths[p].d)) {
          r += paths[p].rgb[0]; g += paths[p].rgb[1]; b += paths[p].rgb[2]; a += 255; break;
        }
      }
    }
    const o = (y * w + x) * 4;
    out[o] = Math.round(r / 4); out[o + 1] = Math.round(g / 4); out[o + 2] = Math.round(b / 4); out[o + 3] = Math.round(a / 4);
  }
  return { width: w, height: h, data: out };
}

// 1. Uji Pixel-Exact (16x16 sprite pixel-art dengan transparansi & semi-transparansi)
const pw = 16, ph = 16, pData = new Uint8ClampedArray(pw * ph * 4);
for (let y = 2; y < 14; y++) for (let x = 3; x < 13; x++) {
  const o = (y * pw + x) * 4;
  if (y < 5) { pData[o] = 248; pData[o + 1] = 250; pData[o + 2] = 252; pData[o + 3] = 255; }
  else if (y < 9) { pData[o] = 245; pData[o + 1] = 194; pData[o + 2] = 155; pData[o + 3] = 255; }
  else { pData[o] = 56; pData[o + 1] = 189; pData[o + 2] = 248; pData[o + 3] = 200; }
}
const pxSrc = { width: pw, height: ph, data: pData };
const pxVec = vectorizePixelExact(pxSrc);
const pxDst = rasterizePixelSvg(pxVec.svg, pw, ph);
const pxMet = evaluateVectorParity(pxSrc, pxDst, { mode: "pixel" });
assert.equal(pxMet.exactRatio, 1.0, "Pixel-exact harus 100% identik");
assert.equal(pxMet.maxChannelDiff, 0, "Pixel-exact maxChannelDiff harus 0");
assert.equal(pxMet.pass, true, "Pixel-exact wajib lulus gate");

// 2. Uji Curve-Trace (48x48 bentuk melengkung kartun)
const cw = 48, ch = 48, cData = new Uint8ClampedArray(cw * ch * 4);
for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
  const d = Math.hypot(x + 0.5 - 24, y + 0.5 - 24);
  const o = (y * cw + x) * 4;
  if (d <= 16) { cData[o] = 245; cData[o + 1] = 194; cData[o + 2] = 155; cData[o + 3] = 255; }
}
const cvSrc = { width: cw, height: ch, data: cData };
const cvVec = vectorizeCurveTrace(cvSrc, { colors: 4, tolerance: 0.45 });
const cvDst = rasterizeCurveSvg(cvVec.svg, cw, ch);
const cvMet = evaluateVectorParity(cvSrc, cvDst, { mode: "trace", minSsim: 0.99, minPsnr: 38 });
assert.ok(cvMet.ssim >= 0.99, `Curve-trace SSIM (${cvMet.ssim}) < 0.99`);
assert.equal(cvMet.pass, true, "Curve-trace wajib lulus gate");

console.log(`[VECTOR_TEST_PASS] pixel(exact=${pxMet.exactRatio}, diff=${pxMet.maxChannelDiff}, rects=${pxVec.shapes}) | curve(ssim=${cvMet.ssim.toFixed(4)}, psnr=${cvMet.psnr.toFixed(2)}dB, dE=${cvMet.meanDeltaE.toFixed(3)})`);
