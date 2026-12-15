# REPO_BUNDLE — 03jadikancerita-esvege (`5f63aee`)

Total berkas terbundel: **22**

## Daftar Berkas

- `.github/workflows/bundle-repo.yml`
- `.github/workflows/golden-test.yml`
- `assets/reference/README.md`
- `assets/rig/character-rig.json`
- `assets/rig/scene-timeline.json`
- `index.html`
- `master-base/animation_engine.js`
- `master-base/app.js`
- `master-base/character_engine.js`
- `master-base/export_engine.js`
- `master-base/import_engine.js`
- `master-base/rig_engine.js`
- `master-base/sheet_slicer_ui.js`
- `master-base/style.css`
- `master-base/tiktok_app.js`
- `master-base/tiktok_rig_engine.js`
- `master-base/tiktok_studio.css`
- `master-base/tiktok_timeline.js`
- `scripts/build_bundle.py`
- `scripts/build_rig_assets.py`
- `scripts/preflight.sh`
- `scripts/slice_character_parts.py`

## 03jadikancerita-esvege/.github/workflows/bundle-repo.yml

~~~~yml
name: Update REPO_BUNDLE on state
on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: write

jobs:
  bundle:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with: { fetch-depth: 0 }
      - uses: actions/setup-python@v5
        with: { python-version: "3.11" }
      - name: Generate REPO_BUNDLE.md
        run: python scripts/build_bundle.py --output /tmp/REPO_BUNDLE.md
      - name: Push REPO_BUNDLE.md to branch state
        run: |
          rm -rf /tmp/state-tree
          if git ls-remote --exit-code --heads origin state >/dev/null 2>&1; then
            git fetch origin state
            git worktree add /tmp/state-tree origin/state
          else
            git worktree add --detach /tmp/state-tree
            git -C /tmp/state-tree checkout --orphan state
            git -C /tmp/state-tree rm -rf --cached . >/dev/null 2>&1 || true
            find /tmp/state-tree -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
          fi
          cp /tmp/REPO_BUNDLE.md /tmp/state-tree/REPO_BUNDLE.md
          cd /tmp/state-tree
          git config user.name "esvege-bot"
          git config user.email "bot@users.noreply.github.com"
          git add REPO_BUNDLE.md
          git diff --cached --quiet || (git commit -m "chore(state): update REPO_BUNDLE.md" && git push --no-verify origin HEAD:refs/heads/state)
~~~~

## 03jadikancerita-esvege/.github/workflows/golden-test.yml

~~~~yml
name: Syntax & Contract Guard
on:
  push:
    branches: [main]
  pull_request:

jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with: { python-version: "3.11" }
      - uses: actions/setup-node@v4
        with: { node-version: "20" }
      - run: |
          python scripts/build_bundle.py --output /tmp/REPO_BUNDLE.md
          if [ -f scripts/preflight.sh ]; then bash scripts/preflight.sh; fi
~~~~

## 03jadikancerita-esvege/assets/reference/README.md

~~~~md
Simpan gambar referensi karakter tampak samping di folder ini dengan nama `ref.png` (atau `ref.jpg`), lalu jalankan `bash runner.sh` untuk unggah ke repo.
~~~~

## 03jadikancerita-esvege/assets/rig/character-rig.json

~~~~json
{
  "version": "1.0.0",
  "fps": 30,
  "totalFrames": 900,
  "canvas": {
    "width": 1080,
    "height": 1920
  },
  "safeArea": {
    "left": 100,
    "right": 850,
    "top": 180,
    "bottom": 1500
  },
  "groundY": 1520,
  "sliceMode": "fallback_16_parts",
  "parts": [
    "H01",
    "H02",
    "H03",
    "H04",
    "B01",
    "C01",
    "A01",
    "A02",
    "A03",
    "A04",
    "L01",
    "L02",
    "L03",
    "L04",
    "F01",
    "F02"
  ]
}
~~~~

## 03jadikancerita-esvege/assets/rig/scene-timeline.json

~~~~json
{
  "fps": 30,
  "durationSec": 30.0,
  "totalFrames": 900,
  "segments": [
    {
      "id": "idle",
      "label": "0s Idle",
      "startFrame": 0,
      "endFrame": 120,
      "speed": 0
    },
    {
      "id": "walk",
      "label": "4s Walk",
      "startFrame": 120,
      "endFrame": 270,
      "speed": 220
    },
    {
      "id": "observe",
      "label": "9s Observe",
      "startFrame": 270,
      "endFrame": 420,
      "speed": 40
    },
    {
      "id": "jump",
      "label": "14s Jump",
      "startFrame": 420,
      "endFrame": 600,
      "speed": 260
    },
    {
      "id": "landing",
      "label": "20s Land",
      "startFrame": 600,
      "endFrame": 750,
      "speed": 90
    },
    {
      "id": "stop",
      "label": "25s Stop",
      "startFrame": 750,
      "endFrame": 900,
      "speed": 0
    }
  ]
}
~~~~

## 03jadikancerita-esvege/index.html

~~~~html
<!doctype html>
<html lang="id"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no" />
<title>9:16 TikTok Rig Studio · 30s (900f)</title><link rel="stylesheet" href="./master-base/tiktok_studio.css" /></head>
<body><div id="app">
  <canvas id="stage" width="1080" height="1920"></canvas>
  <div id="hud" class="hud">
    <div class="top-bar">
      <span id="b-time" class="badge">00.0s (0/900f)</span>
      <span id="b-ground" class="badge ok">Tembus Tanah: 0</span>
      <span id="b-ik" class="badge ok">IK Flip: 0</span>
      <span id="b-safe" class="badge ok">Safe Area: OK</span>
      <button id="btn-hud">HUD</button>
    </div>
    <div class="panel-box">
      <div class="row">
        <button id="btn-play" class="active">Pause</button><button id="btn-reset">Reset</button>
        <button id="btn-prev">-1f</button><button id="btn-next">+1f</button>
        <input id="scrubber" type="range" min="0" max="899" value="0" />
      </div>
      <div id="seg-row" class="row"></div>
      <div class="row">
        <button id="btn-safe" class="active">Safe Area</button>
        <button id="btn-debug" class="active">Skeleton/IK</button>
        <select id="sel-layer"><option value="all">Semua Layer</option><option value="char">Karakter Saja</option><option value="bg">Parallax Saja</option></select>
        <button id="btn-slicer">Sheet Slicer</button>
        <button id="btn-export-json">JSON</button>
        <button id="btn-rec" class="accent">Rekam 30s</button>
      </div>
    </div>
  </div>
</div>
<dialog id="dlg-slicer">
  <strong>Sheet Slicer (16 PNG Transparan)</strong>
  <div class="row"><label class="file-btn">Pilih Lembar Bagian<input id="in-sheet" type="file" accept="image/*" hidden /></label><button id="close-slicer">Tutup</button></div>
  <div class="row"><label>Batas Peci <input id="cut-peci" type="range" min="0.05" max="0.25" step="0.01" value="0.12" /></label></div>
  <div class="row"><label>Batas Leher <input id="cut-neck" type="range" min="0.2" max="0.4" step="0.01" value="0.28" /></label></div>
  <div class="row"><label>Batas Sarung <input id="cut-waist" type="range" min="0.42" max="0.62" step="0.01" value="0.52" /></label></div>
  <div class="row"><label>Batas Siku <input id="cut-elbow" type="range" min="0.15" max="0.38" step="0.01" value="0.25" /></label></div>
  <div class="row"><label>Batas Lutut <input id="cut-knee" type="range" min="0.76" max="0.9" step="0.01" value="0.83" /></label></div>
  <div class="row"><label>Batas Sandal <input id="cut-ankle" type="range" min="0.88" max="0.98" step="0.01" value="0.94" /></label></div>
  <div class="row"><button id="btn-apply-slice" class="accent">Potong &amp; Pasang ke Rig</button></div>
</dialog>
<script type="module" src="./master-base/tiktok_app.js"></script></body></html>
~~~~

## 03jadikancerita-esvege/master-base/animation_engine.js

~~~~js
export const ANIMATION_DEFS = {
  idle: { label: "Idle", frames: 6, duration: 1.5, bob: 3, legSwing: 3, armSwing: 5, crouch: 0, wave: 0 },
  walk: { label: "Walk", frames: 8, duration: 1.0, bob: 5, legSwing: 28, armSwing: 24, crouch: 2, wave: 0 },
  run:  { label: "Run",  frames: 8, duration: 0.68, bob: 8, legSwing: 46, armSwing: 42, crouch: 6, wave: 0 },
  jump: { label: "Jump", frames: 6, duration: 0.85, bob: 26, legSwing: 20, armSwing: 35, crouch: 10, wave: 0 },
  sit:  { label: "Sit",  frames: 6, duration: 1.4, bob: -24, legSwing: 68, armSwing: 10, crouch: 28, wave: 0 },
  wave: { label: "Wave", frames: 6, duration: 1.1, bob: 3, legSwing: 2, armSwing: 6, crouch: 0, wave: 1 }
};

export class AnimationGenerator {
  constructor(skeleton) {
    this.skeleton = skeleton;
    this.current = "idle";
    this.frame = 0;
    this.paused = false;
    this.acc = 0;
  }
  play(name) { if (ANIMATION_DEFS[name]) { this.current = name; this.frame = 0; this.acc = 0; } }
  setFrame(idx) { const def = ANIMATION_DEFS[this.current]; this.frame = ((idx % def.frames) + def.frames) % def.frames; }
  step(dt, wind = 4) {
    const def = ANIMATION_DEFS[this.current];
    const stepDur = def.duration / def.frames;
    if (!this.paused) {
      this.acc += dt;
      while (this.acc >= stepDur) { this.acc -= stepDur; this.frame = (this.frame + 1) % def.frames; }
    }
    this.applyPose(this.frame / def.frames, dt, wind);
    return { anim: this.current, frame: this.frame, total: def.frames };
  }
  applyPose(t, dt, wind) {
    const def = ANIMATION_DEFS[this.current];
    const sk = this.skeleton;
    sk.resetPose();
    const ph = t * Math.PI * 2;
    const s = Math.sin(ph), c = Math.cos(ph);
    const body = sk.bone("BODY"), head = sk.bone("HEAD");
    if (body) {
      body.y += this.current === "jump" ? Math.max(0, s) * def.bob : this.current === "sit" ? def.bob + s * 1.5 : Math.abs(s) * def.bob - def.crouch;
      body.rot += this.current === "run" ? -8 + c * 3 : s * 2;
    }
    if (head) head.rot += -s * 3;
    const lL = sk.bone("LEG_L"), sL = sk.bone("SHIN_L"), lR = sk.bone("LEG_R"), sR = sk.bone("SHIN_R");
    if (this.current === "sit") {
      if (lL) lL.rot += 76; if (sL) sL.rot -= 82;
      if (lR) lR.rot += 72; if (sR) sR.rot -= 78;
    } else {
      if (lL) lL.rot += s * def.legSwing;
      if (sL) sL.rot -= Math.max(0, -s) * (def.legSwing * 0.9);
      if (lR) lR.rot -= s * def.legSwing;
      if (sR) sR.rot -= Math.max(0, s) * (def.legSwing * 0.9);
    }
    const aL = sk.bone("ARM_L"), fL = sk.bone("FOREARM_L"), aR = sk.bone("ARM_R"), fR = sk.bone("FOREARM_R");
    if (aL) aL.rot -= s * def.armSwing;
    if (fL) fL.rot += Math.max(0, s) * 18;
    if (def.wave) {
      if (aR) aR.rot = 35 + s * 14;
      if (fR) fR.rot = 48 + c * 28;
    } else {
      if (aR) aR.rot += s * (def.armSwing * 0.5);
    }
    sk.update(dt, wind);
  }
}
~~~~

## 03jadikancerita-esvege/master-base/app.js

~~~~js
import { detectInputType, createSampleDST, importToDST } from "./import_engine.js";
import { Skeleton, autoRigDST, validateRig } from "./rig_engine.js";
import { ANIMATION_DEFS, AnimationGenerator } from "./animation_engine.js";
import { exportDSTZipBytes } from "./export_engine.js";

let dst = createSampleDST();
let skeleton = new Skeleton(dst.skeleton.bones);
let gen = new AnimationGenerator(skeleton);
let showGrid = true, showBones = true, zoomLevel = 1, activePartId = null;
const imgCache = new Map();

const canvas = document.getElementById("stage"), ctx = canvas.getContext("2d");
const dstBadge = document.getElementById("dst-badge"), rigStatus = document.getElementById("rig-status");
const animInfo = document.getElementById("anim-info"), partDetail = document.getElementById("part-detail");

function syncStatus() {
  const res = validateRig(dst);
  dstBadge.textContent = `DST v1 · ${dst.meta.inputType.toUpperCase()}`;
  rigStatus.textContent = res.valid ? `Mode: ${dst.meta.rigMode} · Valid` : `Perlu Cek (${res.issues.length})`;
}

function setActiveStep(n) {
  document.querySelectorAll(".step").forEach(el => el.classList.toggle("active", el.dataset.step === String(n)));
}
document.querySelectorAll(".step").forEach(btn => btn.onclick = () => setActiveStep(btn.dataset.step));

const GROUPS = [
  { id: "head", label: "Kepala", parts: ["head", "peci"] },
  { id: "body", label: "Badan", parts: ["body", "baju_hem"] },
  { id: "arm_r", label: "Lengan", parts: ["arm_r", "forearm_r", "arm_l", "forearm_l"] },
  { id: "leg_r", label: "Kaki", parts: ["leg_r", "foot_r", "leg_l", "foot_l"] },
  { id: "umbrella", label: "Payung", parts: ["umbrella"] }
];

const partChips = document.getElementById("part-chips");
for (const g of GROUPS) {
  const b = document.createElement("button"); b.className = "chip"; b.textContent = g.label;
  b.onclick = () => {
    activePartId = activePartId === g.id ? null : g.id;
    partChips.querySelectorAll(".chip").forEach(c => c.classList.remove("active"));
    if (activePartId) b.classList.add("active");
    renderPartDetail();
  };
  partChips.appendChild(b);
}

function renderPartDetail() {
  if (!activePartId) { partDetail.classList.add("hidden"); return; }
  const p = dst.parts[activePartId];
  partDetail.classList.remove("hidden");
  partDetail.innerHTML = `<span>Pivot ${p.label}:</span>
    <button class="mini-btn" id="pv-l">◀</button><button class="mini-btn" id="pv-r">▶</button>
    <button class="mini-btn" id="pv-u">▲</button><button class="mini-btn" id="pv-d">▼</button>`;
  const nudge = (dx, dy) => { p.pivot[0] = +(p.pivot[0] + dx).toFixed(2); p.pivot[1] = +(p.pivot[1] + dy).toFixed(2); syncStatus(); };
  document.getElementById("pv-l").onclick = () => nudge(-0.04, 0);
  document.getElementById("pv-r").onclick = () => nudge(0.04, 0);
  document.getElementById("pv-u").onclick = () => nudge(0, 0.04);
  document.getElementById("pv-d").onclick = () => nudge(0, -0.04);
}

const animGrid = document.getElementById("anim-grid"), expAnim = document.getElementById("exp-anim");
expAnim.innerHTML = Object.entries(ANIMATION_DEFS).map(([k, v]) => `<option value="${k}">${v.label} (${v.frames} frame)</option>`).join("");
for (const [k, v] of Object.entries(ANIMATION_DEFS)) {
  const b = document.createElement("button"); b.className = "chip" + (k === "idle" ? " active" : ""); b.textContent = v.label;
  b.onclick = () => {
    gen.play(k); setActiveStep(3);
    animGrid.querySelectorAll(".chip").forEach(c => c.classList.remove("active"));
    b.classList.add("active"); renderTimeline();
  };
  animGrid.appendChild(b);
}

const timelineEl = document.getElementById("timeline-frames");
function renderTimeline() {
  const def = ANIMATION_DEFS[gen.current];
  timelineEl.innerHTML = "";
  for (let i = 0; i < def.frames; i++) {
    const fb = document.createElement("button"); fb.className = "frame-box" + (i === gen.frame ? " active" : "");
    fb.textContent = i + 1;
    fb.onclick = () => { gen.paused = true; document.getElementById("btn-play").textContent = "Play"; gen.setFrame(i); renderTimeline(); };
    timelineEl.appendChild(fb);
  }
}
renderTimeline();

document.getElementById("btn-play").onclick = (e) => {
  gen.paused = !gen.paused; e.target.textContent = gen.paused ? "Play" : "Pause"; e.target.classList.toggle("active", !gen.paused);
};
document.getElementById("btn-flip").onclick = () => { skeleton.scaleX *= -1; };
document.getElementById("btn-zoom").onclick = (e) => { zoomLevel = zoomLevel === 1 ? 1.35 : zoomLevel === 1.35 ? 0.75 : 1; e.target.textContent = zoomLevel === 1 ? "Fit 1x" : `Zoom ${zoomLevel}x`; };
document.getElementById("btn-grid").onclick = (e) => { showGrid = !showGrid; e.target.classList.toggle("active", showGrid); };
document.getElementById("btn-rig-overlay").onclick = (e) => { showBones = !showBones; e.target.classList.toggle("active", showBones); };

async function handleFiles(fileList) {
  const files = Array.from(fileList || []);
  const type = detectInputType(files);
  setActiveStep(1);
  if (type === "zip") {
    dst = await importToDST("zip", { name: files[0].name, buffer: await files[0].arrayBuffer() }, document.getElementById("sel-rig-mode").value);
  } else {
    const items = await Promise.all(files.map(f => new Promise(res => {
      const r = new FileReader(); r.onload = () => res({ name: f.name, dataUrl: r.result }); r.readAsDataURL(f);
    })));
    dst = await importToDST(type, type === "raw" ? items[0] : { items }, document.getElementById("sel-rig-mode").value);
  }
  skeleton = new Skeleton(dst.skeleton.bones); gen = new AnimationGenerator(skeleton);
  setActiveStep(2); syncStatus(); renderTimeline();
}
document.getElementById("in-raw").onchange = e => handleFiles(e.target.files);
document.getElementById("in-mod").onchange = e => handleFiles(e.target.files);
document.getElementById("in-zip").onchange = e => handleFiles(e.target.files);

const dlgSet = document.getElementById("dlg-settings"), dlgExp = document.getElementById("dlg-export");
document.getElementById("btn-settings").onclick = () => dlgSet.showModal();
document.getElementById("close-settings").onclick = () => dlgSet.close();
document.getElementById("sel-rig-mode").onchange = (e) => { autoRigDST(dst, e.target.value); syncStatus(); };
document.getElementById("btn-load-sample").onclick = () => { dst = createSampleDST(); skeleton = new Skeleton(dst.skeleton.bones); gen = new AnimationGenerator(skeleton); syncStatus(); dlgSet.close(); };
document.getElementById("btn-open-export").onclick = () => { renderExportPreview(); dlgExp.showModal(); };
document.getElementById("close-export").onclick = () => dlgExp.close();

function drawPartShape(c, id, w, h) {
  c.lineWidth = 2; c.strokeStyle = "#0f172a";
  if (id === "head") { c.fillStyle = "#fed7aa"; c.beginPath(); c.arc(0, 0, w * 0.42, 0, Math.PI * 2); c.fill(); c.stroke(); }
  else if (id === "peci") { c.fillStyle = "#1e293b"; c.fillRect(-w * 0.45, -h * 0.4, w * 0.9, h * 0.8); c.strokeStyle = "#facc15"; c.strokeRect(-w * 0.45, h * 0.2, w * 0.9, 3); }
  else if (id === "body" || id === "baju_hem") { c.fillStyle = "#f8fafc"; c.beginPath(); c.roundRect(-w * 0.42, -h * 0.45, w * 0.84, h * 0.9, 8); c.fill(); c.stroke(); }
  else if (id === "umbrella") { c.fillStyle = "#facc15"; c.beginPath(); c.arc(0, -h * 0.2, w * 0.45, Math.PI, 0); c.fill(); c.stroke(); c.beginPath(); c.moveTo(0, -h * 0.2); c.lineTo(0, h * 0.45); c.stroke(); }
  else { c.fillStyle = id.includes("foot") ? "#78350f" : id.includes("leg") ? "#334155" : "#fed7aa"; c.beginPath(); c.roundRect(-w * 0.35, -h * 0.45, w * 0.7, h * 0.9, 8); c.fill(); c.stroke(); }
}

function drawCharacter(c, cx, baseY, sc) {
  c.save(); c.translate(cx, baseY); c.scale(sc * skeleton.scaleX, -sc);
  const parts = Object.values(dst.parts).sort((a, b) => (a.z || 0) - (b.z || 0));
  for (const p of parts) {
    const b = skeleton.bone(p.bone); if (!b) continue;
    c.save(); c.translate(b.worldX, b.worldY); c.rotate((b.worldAngle - 90) * Math.PI / 180); c.scale(1, -1);
    const ox = (0.5 - p.pivot[0]) * p.w, oy = (0.5 - p.pivot[1]) * p.h;
    c.translate(ox, oy);
    if (p.asset) {
      let im = imgCache.get(p.asset);
      if (!im) { im = new Image(); im.src = p.asset; imgCache.set(p.asset, im); }
      if (im.complete && im.naturalWidth > 0) c.drawImage(im, -p.w / 2, -p.h / 2, p.w, p.h);
      else drawPartShape(c, p.id, p.w, p.h);
    } else drawPartShape(c, p.id, p.w, p.h);
    c.restore();
  }
  if (showBones) {
    c.strokeStyle = "#38bdf8"; c.fillStyle = "#f59e0b"; c.lineWidth = 2;
    for (const b of skeleton.bones) {
      if (!b.parent) continue;
      const p = skeleton.bone(b.parent);
      c.beginPath(); c.moveTo(p.worldX, p.worldY); c.lineTo(b.worldX, b.worldY); c.stroke();
      c.beginPath(); c.arc(b.worldX, b.worldY, 3, 0, Math.PI * 2); c.fill();
    }
  }
  c.restore();
}

function renderExportPreview() {
  const animName = expAnim.value || "idle", def = ANIMATION_DEFS[animName];
  const cw = Number(document.getElementById("exp-size").value), ch = Math.round(cw * 1.08);
  const pv = document.getElementById("exp-preview");
  pv.width = cw * def.frames; pv.height = ch;
  const pctx = pv.getContext("2d"); pctx.clearRect(0, 0, pv.width, pv.height);
  const tempSk = new Skeleton(dst.skeleton.bones), tempGen = new AnimationGenerator(tempSk);
  tempGen.play(animName);
  for (let i = 0; i < def.frames; i++) {
    tempGen.applyPose(i / def.frames, 0.016, 4);
    const saved = skeleton; skeleton = tempSk;
    drawCharacter(pctx, i * cw + cw * 0.5, ch * 0.88, cw / 240);
    skeleton = saved;
  }
}
expAnim.onchange = renderExportPreview;
document.getElementById("exp-size").onchange = renderExportPreview;
document.getElementById("btn-dl-sheet").onclick = () => {
  renderExportPreview();
  const a = document.createElement("a"); a.href = document.getElementById("exp-preview").toDataURL("image/png");
  a.download = `${dst.meta.name}_${expAnim.value}.png`; a.click();
};
document.getElementById("btn-dl-zip").onclick = () => {
  const bytes = exportDSTZipBytes(dst);
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([bytes], { type: "application/zip" }));
  a.download = `${dst.meta.name}_dst.zip`; a.click();
};

let last = performance.now(), prevFrame = -1;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const rect = canvas.getBoundingClientRect();
  if (canvas.width !== Math.round(rect.width) || canvas.height !== Math.round(rect.height)) {
    canvas.width = Math.max(1, Math.round(rect.width)); canvas.height = Math.max(1, Math.round(rect.height));
  }
  const st = gen.step(dt, 4);
  if (st.frame !== prevFrame) {
    prevFrame = st.frame;
    animInfo.textContent = `${ANIMATION_DEFS[st.anim].label} · ${String(st.frame + 1).padStart(2, "0")}/${String(st.total).padStart(2, "0")}`;
    document.querySelectorAll(".frame-box").forEach((el, idx) => el.classList.toggle("active", idx === st.frame));
  }
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (showGrid) {
    ctx.strokeStyle = "#172033"; ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 24) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke(); }
    for (let y = 0; y < canvas.height; y += 24) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke(); }
  }
  const safeW = Math.max(90, canvas.width - 32);
  const safeH = Math.max(90, canvas.height - 84);
  const fitSc = Math.min(safeW / 145, safeH / 268) * zoomLevel;
  const cx = canvas.width * 0.5 - (10 * fitSc * skeleton.scaleX);
  const baseY = canvas.height * 0.5 + (130 * fitSc);
  if (showGrid) {
    ctx.strokeStyle = "#334155"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(16, baseY); ctx.lineTo(canvas.width - 16, baseY); ctx.stroke();
  }
  drawCharacter(ctx, cx, baseY, fitSc);
  requestAnimationFrame(loop);
}
syncStatus();
requestAnimationFrame(loop);
~~~~

## 03jadikancerita-esvege/master-base/character_engine.js

~~~~js
export const PART_SPECS = [
  { id: "head", label: "Kepala", bone: "HEAD", z: 8, w: 54, h: 58, pivot: [0.48, 0.86], ratio: [0.15, 0.04, 0.85, 0.28] },
  { id: "peci", label: "Peci", bone: "PECI_TIP", z: 9, w: 52, h: 22, pivot: [0.50, 0.82], ratio: [0.18, 0.0, 0.82, 0.12] },
  { id: "body", label: "Badan", bone: "BODY", z: 5, w: 54, h: 78, pivot: [0.50, 0.92], ratio: [0.22, 0.26, 0.78, 0.58] },
  { id: "baju_hem", label: "Ujung Baju", bone: "BAJU_HEM", z: 6, w: 58, h: 24, pivot: [0.50, 0.88], ratio: [0.20, 0.54, 0.80, 0.66] },
  { id: "arm_l", label: "Lengan Atas Ki", bone: "ARM_L", z: 2, w: 20, h: 38, pivot: [0.50, 0.86], ratio: [0.20, 0.28, 0.45, 0.46] },
  { id: "forearm_l", label: "Lengan Bawah Ki", bone: "FOREARM_L", z: 2, w: 18, h: 36, pivot: [0.50, 0.86], ratio: [0.25, 0.44, 0.55, 0.60] },
  { id: "arm_r", label: "Lengan Atas Ka", bone: "ARM_R", z: 10, w: 20, h: 38, pivot: [0.50, 0.86], ratio: [0.20, 0.28, 0.45, 0.46] },
  { id: "forearm_r", label: "Lengan Bawah Ka", bone: "FOREARM_R", z: 11, w: 18, h: 36, pivot: [0.50, 0.86], ratio: [0.25, 0.44, 0.58, 0.60] },
  { id: "leg_l", label: "Paha Ki", bone: "LEG_L", z: 3, w: 24, h: 50, pivot: [0.50, 0.88], ratio: [0.28, 0.58, 0.68, 0.78] },
  { id: "shin_l", label: "Betis Ki", bone: "SHIN_L", z: 3, w: 22, h: 48, pivot: [0.50, 0.88], ratio: [0.28, 0.76, 0.68, 0.93] },
  { id: "foot_l", label: "Kaki Ki", bone: "FOOT_L", z: 3, w: 32, h: 15, pivot: [0.50, 0.76], ratio: [0.28, 0.91, 0.74, 1.0] },
  { id: "leg_r", label: "Paha Ka", bone: "LEG_R", z: 4, w: 24, h: 50, pivot: [0.50, 0.88], ratio: [0.28, 0.58, 0.68, 0.78] },
  { id: "shin_r", label: "Betis Ka", bone: "SHIN_R", z: 4, w: 22, h: 48, pivot: [0.50, 0.88], ratio: [0.28, 0.76, 0.68, 0.93] },
  { id: "foot_r", label: "Kaki Ka", bone: "FOOT_R", z: 4, w: 32, h: 15, pivot: [0.50, 0.76], ratio: [0.28, 0.91, 0.74, 1.0] },
  { id: "umbrella", label: "Payung", bone: "UMBRELLA_SHAFT", z: 12, w: 116, h: 132, pivot: [0.50, 0.92], ratio: [0.40, 0.0, 1.0, 0.62] }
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
~~~~

## 03jadikancerita-esvege/master-base/export_engine.js

~~~~js
function crc32(u8) {
  let c = 0xffffffff;
  for (let i = 0; i < u8.length; i++) {
    c ^= u8[i];
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  return (c ^ 0xffffffff) >>> 0;
}

export function buildZipStore(filesMap) {
  const enc = new TextEncoder();
  const locals = [], centrals = [];
  let offset = 0;
  for (const [name, content] of Object.entries(filesMap)) {
    const nameBytes = enc.encode(name);
    const data = content instanceof Uint8Array ? content : enc.encode(content);
    const crc = crc32(data);
    const lh = new Uint8Array(30 + nameBytes.length);
    const ldv = new DataView(lh.buffer);
    ldv.setUint32(0, 0x04034b50, true); ldv.setUint16(4, 20, true);
    ldv.setUint32(14, crc, true); ldv.setUint32(18, data.length, true); ldv.setUint32(22, data.length, true);
    ldv.setUint16(26, nameBytes.length, true);
    lh.set(nameBytes, 30);
    locals.push(lh, data);

    const ch = new Uint8Array(46 + nameBytes.length);
    const cdv = new DataView(ch.buffer);
    cdv.setUint32(0, 0x02014b50, true); cdv.setUint16(4, 20, true); cdv.setUint16(6, 20, true);
    cdv.setUint32(16, crc, true); cdv.setUint32(20, data.length, true); cdv.setUint32(24, data.length, true);
    cdv.setUint16(28, nameBytes.length, true); cdv.setUint32(42, offset, true);
    ch.set(nameBytes, 46);
    centrals.push(ch);
    offset += lh.length + data.length;
  }
  const cdSize = centrals.reduce((a, b) => a + b.length, 0);
  const eocd = new Uint8Array(22);
  const edv = new DataView(eocd.buffer);
  edv.setUint32(0, 0x06054b50, true);
  edv.setUint16(8, centrals.length, true); edv.setUint16(10, centrals.length, true);
  edv.setUint32(12, cdSize, true); edv.setUint32(16, offset, true);
  const out = new Uint8Array(offset + cdSize + 22);
  let p = 0;
  for (const part of [...locals, ...centrals, eocd]) { out.set(part, p); p += part.length; }
  return out;
}

export function exportDSTZipBytes(dst) {
  const clean = JSON.parse(JSON.stringify(dst));
  return buildZipStore({ "dst.json": JSON.stringify(clean, null, 2) });
}
~~~~

## 03jadikancerita-esvege/master-base/import_engine.js

~~~~js
import { PART_SPECS, segmentRawZones } from "./character_engine.js";
import { BONE_TEMPLATE, autoRigDST } from "./rig_engine.js";

export function detectInputType(files) {
  if (!files || files.length === 0) return "sample";
  if (files.some(f => f.name.toLowerCase().endsWith(".zip"))) return "zip";
  return files.length > 1 ? "modular" : "raw";
}

export function createSampleDST(name = "karakter_peci_01") {
  const parts = {};
  for (const s of PART_SPECS) {
    parts[s.id] = { id: s.id, label: s.label, bone: s.bone, w: s.w, h: s.h, pivot: [...s.pivot], z: s.z, asset: null, synthetic: true };
  }
  const dst = {
    schema: "dst-v1",
    meta: { name, inputType: "sample", rigMode: "assisted", validated: true, issues: [] },
    parts,
    skeleton: { bones: BONE_TEMPLATE.map(b => ({ ...b })), ik: ["LEG_L", "LEG_R"], physics: ["PECI_TIP", "BAJU_HEM", "UMBRELLA_CANOPY"] }
  };
  autoRigDST(dst, "assisted");
  return dst;
}

export function parseZipEntries(buffer) {
  const u8 = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let eocd = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65558); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error("Berkas ZIP tidak valid (EOCD tidak ditemukan).");
  const total = dv.getUint16(eocd + 10, true);
  let ptr = dv.getUint32(eocd + 16, true);
  const entries = new Map();
  const dec = new TextDecoder();
  for (let i = 0; i < total; i++) {
    if (dv.getUint32(ptr, true) !== 0x02014b50) throw new Error("Header direktori ZIP rusak.");
    const method = dv.getUint16(ptr + 10, true);
    const compSize = dv.getUint32(ptr + 20, true);
    const nameLen = dv.getUint16(ptr + 28, true);
    const extraLen = dv.getUint16(ptr + 30, true);
    const commentLen = dv.getUint16(ptr + 32, true);
    const localOff = dv.getUint32(ptr + 42, true);
    const name = dec.decode(u8.subarray(ptr + 46, ptr + 46 + nameLen));
    const lNameLen = dv.getUint16(localOff + 26, true);
    const lExtraLen = dv.getUint16(localOff + 28, true);
    const dataStart = localOff + 30 + lNameLen + lExtraLen;
    entries.set(name, { name, method, data: u8.subarray(dataStart, dataStart + compSize) });
    ptr += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

export function validateDSTSchema(obj) {
  if (!obj || typeof obj !== "object") throw new Error("Struktur JSON DST kosong.");
  if (obj.schema !== "dst-v1") throw new Error(`Versi schema tidak didukung: ${obj.schema || "tanpa schema"}`);
  if (!obj.parts || typeof obj.parts !== "object" || Object.keys(obj.parts).length === 0) throw new Error("Daftar bagian tubuh (parts) kosong.");
  if (!obj.skeleton || !Array.isArray(obj.skeleton.bones) || obj.skeleton.bones.length === 0) throw new Error("Data tulang (skeleton.bones) tidak valid.");
  return true;
}

export async function importToDST(inputType, payload, rigMode = "assisted") {
  const dst = createSampleDST(payload?.name || "karakter_impor");
  dst.meta.inputType = inputType;
  if (inputType === "zip") {
    const entries = parseZipEntries(payload.buffer);
    const jsonEntry = entries.get("dst.json") || entries.get("project.json");
    if (!jsonEntry || jsonEntry.method !== 0) throw new Error("ZIP wajib memuat dst.json (uncompressed/store).");
    const parsed = JSON.parse(new TextDecoder().decode(jsonEntry.data));
    validateDSTSchema(parsed);
    for (const [k, part] of Object.entries(parsed.parts)) {
      if (part.file && !entries.has(part.file)) throw new Error(`Aset hilang di dalam ZIP: ${part.file}`);
      if (part.file && entries.has(part.file)) {
        const b64 = btoa(String.fromCharCode(...entries.get(part.file).data));
        part.asset = `data:image/png;base64,${b64}`;
        part.synthetic = false;
      }
      dst.parts[k] = { ...dst.parts[k], ...part };
    }
    dst.skeleton = parsed.skeleton;
  } else if (inputType === "modular" && Array.isArray(payload.items)) {
    for (const item of payload.items) {
      const key = PART_SPECS.find(s => item.name.toLowerCase().includes(s.id))?.id;
      if (key && dst.parts[key]) { dst.parts[key].asset = item.dataUrl; dst.parts[key].synthetic = false; }
    }
  } else if (inputType === "raw" && payload?.dataUrl) {
    const zones = segmentRawZones(payload.w || 240, payload.h || 320);
    for (const [k, z] of Object.entries(zones)) {
      if (dst.parts[k]) { dst.parts[k].asset = payload.dataUrl; dst.parts[k].crop = z; dst.parts[k].synthetic = false; }
    }
  }
  autoRigDST(dst, rigMode);
  return dst;
}
~~~~

## 03jadikancerita-esvege/master-base/rig_engine.js

~~~~js
export const BONE_TEMPLATE = [
  { name: "ROOT", parent: null, x: 0, y: 0, rot: 0, len: 0 },
  { name: "BODY", parent: "ROOT", x: 0, y: 102, rot: 90, len: 70 },
  { name: "HEAD", parent: "BODY", x: 70, y: 0, rot: 0, len: 48 },
  { name: "PECI_TIP", parent: "HEAD", x: 44, y: 12, rot: 90, len: 18 },
  { name: "BAJU_HEM", parent: "BODY", x: 6, y: 0, rot: 180, len: 20 },
  { name: "ARM_L", parent: "BODY", x: 60, y: -4, rot: -172, len: 34 },
  { name: "FOREARM_L", parent: "ARM_L", x: 34, y: 0, rot: 16, len: 32 },
  { name: "HAND_L", parent: "FOREARM_L", x: 32, y: 0, rot: 8, len: 12 },
  { name: "ARM_R", parent: "BODY", x: 60, y: 4, rot: 170, len: 34 },
  { name: "FOREARM_R", parent: "ARM_R", x: 34, y: 0, rot: 55, len: 32 },
  { name: "HAND_R", parent: "FOREARM_R", x: 32, y: 0, rot: 35, len: 12 },
  { name: "UMBRELLA_SHAFT", parent: "HAND_R", x: 8, y: 0, rot: 100, len: 122 },
  { name: "UMBRELLA_CANOPY", parent: "UMBRELLA_SHAFT", x: 118, y: 0, rot: 0, len: 24 },
  { name: "LEG_L", parent: "BODY", x: 2, y: -3, rot: -176, len: 45 },
  { name: "SHIN_L", parent: "LEG_L", x: 45, y: 0, rot: -4, len: 45 },
  { name: "FOOT_L", parent: "SHIN_L", x: 45, y: 0, rot: 90, len: 22 },
  { name: "LEG_R", parent: "BODY", x: 2, y: 3, rot: 176, len: 45 },
  { name: "SHIN_R", parent: "LEG_R", x: 45, y: 0, rot: 4, len: 45 },
  { name: "FOOT_R", parent: "SHIN_R", x: 45, y: 0, rot: 90, len: 22 }
];

const DEG = Math.PI / 180;
export class Skeleton {
  constructor(defs = BONE_TEMPLATE) {
    this.scaleX = 1;
    this.bones = defs.map(d => ({ ...d, baseX: d.x, baseY: d.y, baseRot: d.rot, worldX: 0, worldY: 0, worldAngle: 0 }));
    this.map = new Map(this.bones.map(b => [b.name, b]));
    this.spring = { peci: 0, hem: 0, canopy: 0, velP: 0, velH: 0, velC: 0 };
  }
  bone(name) { return this.map.get(name); }
  resetPose() { for (const b of this.bones) { b.x = b.baseX; b.y = b.baseY; b.rot = b.baseRot; } }
  update(dt = 0.016, wind = 4) {
    const s = this.spring;
    s.velP = (s.velP + (wind * 0.45 - s.peci * 18) * dt) * 0.86; s.peci += s.velP * dt;
    s.velH = (s.velH + (wind * 0.55 - s.hem * 15) * dt) * 0.85; s.hem += s.velH * dt;
    s.velC = (s.velC + (wind * 0.35 - s.canopy * 22) * dt) * 0.88; s.canopy += s.velC * dt;
    const pTip = this.bone("PECI_TIP"), hem = this.bone("BAJU_HEM"), can = this.bone("UMBRELLA_CANOPY");
    if (pTip) pTip.rot += s.peci;
    if (hem) hem.rot += s.hem;
    if (can) can.rot += s.canopy;
    for (const b of this.bones) {
      if (!b.parent) { b.worldX = b.x; b.worldY = b.y; b.worldAngle = b.rot; continue; }
      const p = this.map.get(b.parent), rad = p.worldAngle * DEG;
      b.worldX = p.worldX + Math.cos(rad) * b.x - Math.sin(rad) * b.y;
      b.worldY = p.worldY + Math.sin(rad) * b.x + Math.cos(rad) * b.y;
      b.worldAngle = p.worldAngle + b.rot;
    }
  }
}

export function autoRigDST(dst, mode = "assisted") {
  dst.meta.rigMode = mode;
  if (!dst.skeleton || !Array.isArray(dst.skeleton.bones) || dst.skeleton.bones.length === 0) {
    dst.skeleton = { bones: BONE_TEMPLATE.map(b => ({ ...b })), ik: ["LEG_L", "LEG_R"], physics: ["PECI_TIP", "BAJU_HEM", "UMBRELLA_CANOPY"] };
  }
  return validateRig(dst);
}

export function validateRig(dst) {
  const issues = [];
  const sk = new Skeleton(dst.skeleton.bones);
  for (const rotTest of [-25, 0, 25]) {
    sk.resetPose();
    if (sk.bone("ARM_R")) sk.bone("ARM_R").rot += rotTest;
    if (sk.bone("LEG_R")) sk.bone("LEG_R").rot += rotTest;
    sk.update(0.016, 4);
    for (const b of sk.bones) {
      if (!Number.isFinite(b.worldX) || !Number.isFinite(b.worldY)) issues.push(`Sendi ${b.name} tidak valid`);
    }
  }
  for (const [partId, part] of Object.entries(dst.parts || {})) {
    if (!sk.bone(part.bone)) issues.push(`Bagian ${partId} menunjuk tulang tidak dikenal: ${part.bone}`);
    const [px, py] = part.pivot || [0.5, 0.5];
    if (px < -0.2 || px > 1.2 || py < -0.2 || py > 1.2) issues.push(`Pivot ${partId} di luar batas wajar`);
  }
  dst.meta.validated = issues.length === 0;
  dst.meta.issues = issues;
  return { valid: issues.length === 0, issues };
}
~~~~

## 03jadikancerita-esvege/master-base/sheet_slicer_ui.js

~~~~js
export function sliceSheetInBrowser(img, cuts) {
  const c = document.createElement("canvas");
  c.width = img.naturalWidth || img.width; c.height = img.naturalHeight || img.height;
  const ctx = c.getContext("2d"); ctx.drawImage(img, 0, 0);
  const id = ctx.getImageData(0, 0, c.width, c.height), d = id.data;
  const br = d[0], bg = d[1], bb = d[2];
  for (let i = 0; i < d.length; i += 4) {
    if (Math.hypot(d[i] - br, d[i+1] - bg, d[i+2] - bb) < 28) d[i+3] = 0;
  }
  ctx.putImageData(id, 0, 0);
  const crop = (x0, y0, x1, y1) => {
    const out = document.createElement("canvas");
    out.width = Math.max(2, Math.round(x1 - x0)); out.height = Math.max(2, Math.round(y1 - y0));
    out.getContext("2d").drawImage(c, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
    return out;
  };
  const w = c.width, h = c.height;
  const h02 = crop(0, h * cuts.peciY, w * 0.45, h * cuts.neckY);
  const h04 = document.createElement("canvas"); h04.width = 18; h04.height = 6;
  const ectx = h04.getContext("2d"); ectx.fillStyle = "#ba8662"; ectx.fillRect(0, 0, 18, 6);
  ectx.fillStyle = "#1c1818"; ectx.fillRect(2, 2, 14, 2);
  return {
    H01: crop(0, 0, w * 0.45, h * cuts.peciY), H02: h02, H03: h02, H04: h04,
    B01: crop(0, h * cuts.neckY, w * 0.5, h * cuts.waistY), C01: crop(0, h * cuts.waistY, w * 0.5, h * 0.72),
    A01: crop(w * 0.5, 0, w * 0.75, h * cuts.elbowY), A02: crop(w * 0.5, h * cuts.elbowY, w * 0.75, h * 0.5),
    A03: crop(w * 0.75, 0, w, h * cuts.elbowY), A04: crop(w * 0.75, h * cuts.elbowY, w, h * 0.5),
    L01: crop(0, h * 0.72, w * 0.25, h * cuts.kneeY), L02: crop(0, h * cuts.kneeY, w * 0.25, h * cuts.ankleY), F01: crop(0, h * cuts.ankleY, w * 0.25, h),
    L03: crop(w * 0.25, h * 0.72, w * 0.5, h * cuts.kneeY), L04: crop(w * 0.25, h * cuts.kneeY, w * 0.5, h * cuts.ankleY), F02: crop(w * 0.25, h * cuts.ankleY, w * 0.5, h)
  };
}

export function recordCleanCanvas(canvas, durationMs, onDone) {
  const stream = canvas.captureStream(30);
  const rec = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported("video/webm;codecs=vp9") ? "video/webm;codecs=vp9" : "video/webm" });
  const chunks = [];
  rec.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };
  rec.onstop = () => onDone(new Blob(chunks, { type: "video/webm" }));
  rec.start();
  setTimeout(() => { if (rec.state !== "inactive") rec.stop(); }, durationMs);
  return rec;
}
~~~~

## 03jadikancerita-esvege/master-base/style.css

~~~~css
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}
html,body{height:100dvh;overflow:hidden;background:#0b1120;color:#f1f5f9;font-family:system-ui,-apple-system,sans-serif}
#app{max-width:480px;height:100dvh;margin:0 auto;display:flex;flex-direction:column;gap:6px;padding:8px;background:#0f172a;border-inline:1px solid #1e293b}
.v-head{display:flex;align-items:center;justify-content:space-between;padding:4px 6px}
.badge{font-size:11px;padding:2px 8px;border-radius:99px;background:#1e293b;color:#38bdf8;border:1px solid #334155}
.icon-btn{background:#1e293b;color:#e2e8f0;border:1px solid #334155;border-radius:8px;padding:4px 9px;font-size:14px}
.stepper{display:flex;align-items:center;justify-content:space-around;background:#1e293b;border-radius:10px;padding:4px}
.step{background:none;border:none;color:#94a3b8;font-size:12px;font-weight:600;padding:4px 8px;border-radius:7px}
.step.active{background:#0284c7;color:#fff}
.preview-box{position:relative;flex:1;min-height:170px;background:#070d19;border:1px solid #1e293b;border-radius:12px;overflow:hidden}
#stage{width:100%;height:100%;display:block}
.input-bar{position:absolute;top:6px;left:6px;right:6px;display:flex;gap:4px;justify-content:center}
.in-chip{font-size:11px;background:rgba(15,23,42,.88);border:1px solid #334155;color:#e2e8f0;padding:4px 7px;border-radius:7px;cursor:pointer}
.stage-bar{position:absolute;bottom:6px;left:6px;right:6px;display:flex;gap:6px;justify-content:center}
.tool-btn{font-size:11px;background:rgba(30,41,59,.9);color:#cbd5e1;border:1px solid #334155;border-radius:7px;padding:4px 10px}
.tool-btn.active{border-color:#38bdf8;color:#38bdf8}
.panel{background:#131c31;border:1px solid #1e293b;border-radius:10px;padding:6px 8px}
.panel-title{display:flex;justify-content:space-between;align-items:center;font-size:11px;font-weight:700;color:#94a3b8;margin-bottom:5px}
.sub{font-weight:500;color:#38bdf8}
.chip-row{display:flex;gap:5px;overflow-x:auto;padding-bottom:2px}
.chip,.mini-btn{background:#1e293b;color:#e2e8f0;border:1px solid #334155;border-radius:7px;padding:4px 9px;font-size:12px;white-space:nowrap}
.chip.active,.mini-btn.active{background:#0284c7;border-color:#38bdf8;color:#fff}
.detail-bar{margin-top:6px;padding-top:6px;border-top:1px dashed #334155;display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:11px}
.hidden{display:none!important}
.anim-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}
.frame-row{display:flex;gap:4px}
.frame-box{flex:1;height:24px;border-radius:5px;border:1px solid #334155;background:#1e293b;color:#94a3b8;font-size:11px}
.frame-box.active{background:#f59e0b;color:#0f172a;font-weight:700;border-color:#fbbf24}
.cta-btn{width:100%;padding:10px;border:none;border-radius:10px;background:linear-gradient(135deg,#0284c7,#2563eb);color:#fff;font-weight:700;font-size:13px}
.sec-btn{width:100%;padding:8px;border:1px solid #334155;border-radius:9px;background:#1e293b;color:#e2e8f0;font-size:12px;margin-top:6px}
.modal{margin:auto;width:min(92vw,420px);background:#0f172a;color:#f1f5f9;border:1px solid #334155;border-radius:14px;padding:12px}
.modal::backdrop{background:rgba(2,6,23,.75)}
.m-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}
.field{display:flex;justify-content:space-between;align-items:center;font-size:12px;margin-bottom:8px;gap:8px}
.field select{background:#1e293b;color:#f1f5f9;border:1px solid #334155;border-radius:7px;padding:5px}
.exp-pv{width:100%;max-height:150px;background:#070d19;border:1px solid #1e293b;border-radius:8px;margin-bottom:8px}
.exp-btns{display:flex;flex-direction:column;gap:4px}
~~~~

## 03jadikancerita-esvege/master-base/tiktok_app.js

~~~~js
import { SAFE_AREA, STAGE_W, STAGE_H, TikTokCharacterRig } from "./tiktok_rig_engine.js";
import { SEGMENTS, TikTokTimeline } from "./tiktok_timeline.js";
import { sliceSheetInBrowser, recordCleanCanvas } from "./sheet_slicer_ui.js";

const canvas = document.getElementById("stage"), ctx = canvas.getContext("2d");
const rig = new TikTokCharacterRig(), tl = new TikTokTimeline(rig);
const sprites = {}, bgs = {};
let showSafe = true, showDebug = true, layerMode = "all", cleanRecording = false, sheetImg = null;

const PART_IDS = ["H01","H02","H03","H04","B01","C01","A01","A02","A03","A04","L01","L02","L03","L04","F01","F02"];
for (const id of PART_IDS) { const im = new Image(); im.src = `./assets/parts/${id}.png`; sprites[id] = im; }
for (const k of ["sky", "mid", "bottom"]) { const im = new Image(); im.src = `./assets/bg/bg-${k}.svg`; bgs[k] = im; }

const segRow = document.getElementById("seg-row"), scrubber = document.getElementById("scrubber");
for (const s of SEGMENTS) {
  const b = document.createElement("button"); b.textContent = s.label;
  b.onclick = () => { tl.evaluate(s.start); scrubber.value = s.start; };
  segRow.appendChild(b);
}
document.getElementById("btn-hud").onclick = () => document.getElementById("hud").classList.toggle("hidden-hud");
document.getElementById("btn-play").onclick = e => { tl.playing = !tl.playing; e.target.textContent = tl.playing ? "Pause" : "Play"; };
document.getElementById("btn-reset").onclick = () => { rig.audit = { groundPenetration: 0, ikFlips: 0, safeAreaOut: 0 }; tl.evaluate(0); };
document.getElementById("btn-prev").onclick = () => { tl.playing = false; tl.evaluate(tl.frame - 1); };
document.getElementById("btn-next").onclick = () => { tl.playing = false; tl.evaluate(tl.frame + 1); };
scrubber.oninput = e => { tl.playing = false; tl.evaluate(Number(e.target.value)); };
document.getElementById("btn-safe").onclick = e => { showSafe = !showSafe; e.target.classList.toggle("active", showSafe); };
document.getElementById("btn-debug").onclick = e => { showDebug = !showDebug; e.target.classList.toggle("active", showDebug); };
document.getElementById("sel-layer").onchange = e => { layerMode = e.target.value; };
document.getElementById("btn-slicer").onclick = () => document.getElementById("dlg-slicer").showModal();
document.getElementById("close-slicer").onclick = () => document.getElementById("dlg-slicer").close();
document.getElementById("in-sheet").onchange = e => { const f = e.target.files?.[0]; if (!f) return; const im = new Image(); im.onload = () => { sheetImg = im; }; im.src = URL.createObjectURL(f); };
document.getElementById("btn-apply-slice").onclick = () => {
  if (!sheetImg) return;
  const cuts = { peciY: +document.getElementById("cut-peci").value, neckY: +document.getElementById("cut-neck").value, waistY: +document.getElementById("cut-waist").value, elbowY: +document.getElementById("cut-elbow").value, kneeY: +document.getElementById("cut-knee").value, ankleY: +document.getElementById("cut-ankle").value };
  Object.assign(sprites, sliceSheetInBrowser(sheetImg, cuts));
  document.getElementById("dlg-slicer").close();
};
document.getElementById("btn-export-json").onclick = () => {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify({ pose: rig.pose, audit: rig.audit, frame: tl.frame }, null, 2)], { type: "application/json" })); a.download = "character-rig-export.json"; a.click();
};
document.getElementById("btn-rec").onclick = () => {
  cleanRecording = true; tl.evaluate(0); tl.playing = true;
  recordCleanCanvas(canvas, 30000, blob => { cleanRecording = false; const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "tiktok-9x16-30s.webm"; a.click(); });
};

let last = performance.now();
function loop(now) {
  if (tl.playing && now - last >= 1000 / 30) { last = now; tl.evaluate((tl.frame + 1) % tl.totalFrames); scrubber.value = tl.frame; }
  ctx.clearRect(0, 0, STAGE_W, STAGE_H);
  if (layerMode !== "char") {
    if (bgs.sky.complete) ctx.drawImage(bgs.sky, 0, 0, STAGE_W, STAGE_H);
    const drawLoopBg = (im, off) => { if (!im.complete) return; const x = -(off % STAGE_W); ctx.drawImage(im, x, 0, STAGE_W * 2, STAGE_H); ctx.drawImage(im, x + STAGE_W * 2, 0, STAGE_W * 2, STAGE_H); };
    drawLoopBg(bgs.mid, tl.scrollMid); drawLoopBg(bgs.bottom, tl.scrollBot);
  }
  if (layerMode !== "bg") rig.draw(ctx, sprites, { showDebug: showDebug && !cleanRecording });
  if (showSafe && !cleanRecording) {
    ctx.save(); ctx.strokeStyle = "rgba(56,189,248,.65)"; ctx.setLineDash([12, 8]); ctx.lineWidth = 3;
    ctx.strokeRect(SAFE_AREA.left, SAFE_AREA.top, SAFE_AREA.right - SAFE_AREA.left, SAFE_AREA.bottom - SAFE_AREA.top); ctx.restore();
  }
  document.getElementById("b-time").textContent = `${(tl.frame / 30).toFixed(1)}s (${tl.frame}/900f)`;
  document.getElementById("b-ground").textContent = `Tembus Tanah: ${rig.audit.groundPenetration}`;
  document.getElementById("b-ik").textContent = `IK Flip: ${rig.audit.ikFlips}`;
  document.getElementById("b-safe").textContent = rig.audit.safeAreaOut === 0 ? "Safe Area: OK" : `Out: ${rig.audit.safeAreaOut}`;
  requestAnimationFrame(loop);
}
tl.evaluate(0); requestAnimationFrame(loop);
~~~~

## 03jadikancerita-esvege/master-base/tiktok_rig_engine.js

~~~~js
export const SAFE_AREA = { left: 100, right: 850, top: 180, bottom: 1500 };
export const GROUND_Y = 1520;
export const STAGE_W = 1080;
export const STAGE_H = 1920;

export function solveTwoBoneIK(ax, ay, l1, l2, tx, ty, bendDir = 1) {
  const dx = tx - ax, dy = ty - ay;
  const maxR = Math.max(1, l1 + l2 - 0.5);
  const minR = Math.abs(l1 - l2) + 0.5;
  const dist = Math.min(maxR, Math.max(minR, Math.hypot(dx, dy)));
  const baseAng = Math.atan2(dy, dx);
  const cosA = Math.min(1, Math.max(-1, (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist)));
  const a1 = baseAng + bendDir * Math.acos(cosA);
  const bx = ax + Math.cos(a1) * l1, by = ay + Math.sin(a1) * l1;
  const a2 = Math.atan2(ty - by, tx - bx);
  return { a1, a2, bx, by, tx: bx + Math.cos(a2) * l2, ty: by + Math.sin(a2) * l2, flipped: false };
}

export class TikTokCharacterRig {
  constructor() {
    this.x = 460;
    this.y = GROUND_Y;
    this.scale = 3.2;
    this.facing = 1;
    this.blink = false;
    this.pose = {
      pelvisY: -220, torsoRot: 0, headRot: 0, peciRot: 0,
      armLRot: 0.15, elbowLRot: -0.2, armRRot: -0.15, elbowRRot: -0.2,
      armIKMixL: 0, armIKMixR: 0, armTargetL: [520, 1180], armTargetR: [540, 1180],
      footTargetL: [440, GROUND_Y], footTargetR: [480, GROUND_Y],
      footLockL: true, footLockR: true
    };
    this.world = {};
    this.audit = { groundPenetration: 0, ikFlips: 0, safeAreaOut: 0 };
  }

  solve() {
    const p = this.pose, s = this.scale, f = this.facing;
    const pelvis = { x: this.x, y: this.y + p.pelvisY };
    const torsoH = 68 * s, neckH = 14 * s;
    const tx = pelvis.x + Math.sin(p.torsoRot) * torsoH * f;
    const ty = pelvis.y - Math.cos(p.torsoRot) * torsoH;
    const head = { x: tx + Math.sin(p.headRot) * neckH * f, y: ty - Math.cos(p.headRot) * neckH, rot: p.headRot };
    const peci = { x: head.x, y: head.y - 38 * s, rot: p.headRot + p.peciRot };

    const thighL = 44 * s, shinL = 44 * s;
    const flY = Math.min(GROUND_Y, p.footTargetL[1]);
    const frY = Math.min(GROUND_Y, p.footTargetR[1]);
    if (p.footTargetL[1] > GROUND_Y + 0.5 || p.footTargetR[1] > GROUND_Y + 0.5) this.audit.groundPenetration++;
    const ikL = solveTwoBoneIK(pelvis.x - 6 * f, pelvis.y + 8 * s, thighL, shinL, p.footTargetL[0], flY, f);
    const ikR = solveTwoBoneIK(pelvis.x + 6 * f, pelvis.y + 8 * s, thighL, shinL, p.footTargetR[0], frY, f);
    if (ikL.flipped || ikR.flipped) this.audit.ikFlips++;

    const shX = tx, shY = ty + 10 * s, uArm = 38 * s, fArm = 40 * s;
    const calcArm = (fkA, fkE, mix, tgt) => {
      const fkEx = shX + Math.sin(fkA) * uArm * f, fkEy = shY + Math.cos(fkA) * uArm;
      const fkHx = fkEx + Math.sin(fkA + fkE) * fArm * f, fkHy = fkEy + Math.cos(fkA + fkE) * fArm;
      const ik = solveTwoBoneIK(shX, shY, uArm, fArm, tgt[0], tgt[1], -f);
      return {
        ex: fkEx * (1 - mix) + ik.bx * mix, ey: fkEy * (1 - mix) + ik.by * mix,
        hx: fkHx * (1 - mix) + ik.tx * mix, hy: fkHy * (1 - mix) + ik.ty * mix,
        a1: fkA * (1 - mix) + (ik.a1 - Math.PI / 2) * mix, a2: (fkA + fkE) * (1 - mix) + (ik.a2 - Math.PI / 2) * mix
      };
    };
    const armL = calcArm(p.armLRot, p.elbowLRot, p.armIKMixL, p.armTargetL);
    const armR = calcArm(p.armRRot, p.elbowRRot, p.armIKMixR, p.armTargetR);
    this.world = { pelvis, torso: { x: tx, y: ty, rot: p.torsoRot }, head, peci, ikL, ikR, armL, armR, shX, shY };
    const topY = peci.y - 24 * s, minX = pelvis.x - 36 * s, maxX = pelvis.x + 36 * s;
    if (minX < SAFE_AREA.left || maxX > SAFE_AREA.right || topY < SAFE_AREA.top || Math.max(flY, frY) > GROUND_Y + 1) {
      this.audit.safeAreaOut++;
    }
    return this.world;
  }

  draw(ctx, sprites, opts = {}) {
    const w = this.solve(), s = this.scale, f = this.facing;
    ctx.imageSmoothingEnabled = false;
    const drawPart = (id, x, y, rot, ox = 0.5, oy = 0.15) => {
      const im = sprites[id]; if (!im) return;
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot * f); ctx.scale(f, 1);
      ctx.drawImage(im, -im.width * s * ox, -im.height * s * oy, im.width * s, im.height * s);
      ctx.restore();
    };
    drawPart("A03", w.shX, w.shY, w.armL.a1);
    drawPart("A04", w.armL.ex, w.armL.ey, w.armL.a2);
    drawPart("L03", w.pelvis.x - 4 * f, w.pelvis.y + 6 * s, w.ikL.a1 - Math.PI / 2);
    drawPart("L04", w.ikL.bx, w.ikL.by, w.ikL.a2 - Math.PI / 2);
    drawPart("F02", w.ikL.tx, w.ikL.ty, 0, 0.35, 0.5);
    drawPart("L01", w.pelvis.x + 4 * f, w.pelvis.y + 6 * s, w.ikR.a1 - Math.PI / 2);
    drawPart("L02", w.ikR.bx, w.ikR.by, w.ikR.a2 - Math.PI / 2);
    drawPart("F01", w.ikR.tx, w.ikR.ty, 0, 0.35, 0.5);
    const sarung = sprites["C01"];
    if (sarung) {
      const spread = Math.abs(w.ikL.tx - w.ikR.tx) * 0.45;
      const strips = 6, sw = sarung.width * s + spread, sh = (sarung.height * s) / strips;
      for (let i = 0; i < strips; i++) {
        const t = i / strips, curW = sarung.width * s * (1 - t) + sw * t;
        ctx.drawImage(sarung, 0, (sarung.height / strips) * i, sarung.width, sarung.height / strips,
          w.pelvis.x - curW * 0.5, w.pelvis.y + i * sh, curW, sh + 1);
      }
    }
    drawPart("B01", w.torso.x, w.torso.y, w.torso.rot, 0.5, 0.05);
    drawPart("H02", w.head.x, w.head.y, w.head.rot, 0.5, 0.85);
    drawPart(this.blink ? "H04" : "H03", w.head.x + 12 * s * f, w.head.y - 18 * s, w.head.rot, 0.5, 0.5);
    drawPart("H01", w.peci.x, w.peci.y, w.peci.rot, 0.5, 0.5);
    drawPart("A01", w.shX, w.shY, w.armR.a1);
    drawPart("A02", w.armR.ex, w.armR.ey, w.armR.a2);
    if (opts.showDebug) this.drawDebug(ctx, w);
  }

  drawDebug(ctx, w) {
    ctx.save(); ctx.lineWidth = 4; ctx.strokeStyle = "#38bdf8";
    ctx.beginPath(); ctx.moveTo(w.pelvis.x, w.pelvis.y); ctx.lineTo(w.torso.x, w.torso.y); ctx.lineTo(w.head.x, w.head.y); ctx.stroke();
    for (const [leg, locked] of [[w.ikL, this.pose.footLockL], [w.ikR, this.pose.footLockR]]) {
      ctx.strokeStyle = "#f472b6"; ctx.beginPath(); ctx.moveTo(w.pelvis.x, w.pelvis.y); ctx.lineTo(leg.bx, leg.by); ctx.lineTo(leg.tx, leg.ty); ctx.stroke();
      ctx.fillStyle = locked ? "#22c55e" : "#facc15"; ctx.beginPath(); ctx.arc(leg.tx, leg.ty, 10, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}
~~~~

## 03jadikancerita-esvege/master-base/tiktok_studio.css

~~~~css
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:100%;height:100dvh;overflow:hidden;background:#090d16;color:#f8fafc;font-family:system-ui,-apple-system,sans-serif}
#app{position:relative;width:100%;height:100dvh;display:flex;align-items:center;justify-content:center}
#stage{height:100dvh;max-width:100vw;aspect-ratio:9/16;background:#1e293b;display:block;image-rendering:pixelated}
.hud{position:fixed;inset:0;pointer-events:none;display:flex;flex-direction:column;justify-content:space-between;padding:8px}
.hud.hidden-hud .panel-box{display:none}
.top-bar,.panel-box{pointer-events:auto;background:rgba(15,23,42,.82);backdrop-filter:blur(6px);border:1px solid rgba(148,163,184,.25);border-radius:10px;padding:6px 8px}
.top-bar{display:flex;flex-wrap:wrap;gap:4px;align-items:center;justify-content:space-between;font-size:11px}
.badge{padding:2px 6px;border-radius:6px;background:#0f172a;border:1px solid #334155;font-variant-numeric:tabular-nums}
.badge.ok{border-color:#22c55e;color:#86efac}
.row{display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin-top:4px}
button,select,.file-btn{background:#1e293b;color:#f8fafc;border:1px solid #475569;border-radius:7px;padding:5px 8px;font-size:11px;cursor:pointer}
button.active{background:#0284c7;border-color:#38bdf8}
button.accent{background:#16a34a;border-color:#4ade80;font-weight:600}
input[type=range]{flex:1;min-width:110px}
dialog{margin:auto;background:#0f172a;color:#f8fafc;border:1px solid #475569;border-radius:12px;padding:12px;width:min(94vw,420px)}
dialog::backdrop{background:rgba(0,0,0,.65)}
~~~~

## 03jadikancerita-esvege/master-base/tiktok_timeline.js

~~~~js
import { GROUND_Y } from "./tiktok_rig_engine.js";

export const SEGMENTS = [
  { id: "idle", label: "0s Idle", start: 0, end: 120 },
  { id: "walk", label: "4s Walk", start: 120, end: 270 },
  { id: "observe", label: "9s Observe", start: 270, end: 420 },
  { id: "jump", label: "14s Jump", start: 420, end: 600 },
  { id: "landing", label: "20s Land", start: 600, end: 750 },
  { id: "stop", label: "25s Stop", start: 750, end: 900 }
];

export class TikTokTimeline {
  constructor(rig) {
    this.rig = rig;
    this.frame = 0;
    this.totalFrames = 900;
    this.fps = 30;
    this.playing = true;
    this.scrollMid = 0;
    this.scrollBot = 0;
  }

  getSegment(f = this.frame) {
    return SEGMENTS.find(s => f >= s.start && f < s.end) || SEGMENTS[SEGMENTS.length - 1];
  }

  evaluate(frameIdx) {
    const f = Math.max(0, Math.min(this.totalFrames - 1, Math.floor(frameIdx)));
    this.frame = f;
    const t = f / this.fps;
    const seg = this.getSegment(f);
    const localT = (f - seg.start) / Math.max(1, seg.end - seg.start);
    const r = this.rig, p = r.pose;
    r.blink = (f % 95) >= 91;
    p.armIKMixL = 0; p.armIKMixR = 0;
    p.peciRot = Math.sin(t * 5) * 0.04;

    if (seg.id === "idle") {
      const b = Math.sin(t * Math.PI * 2);
      p.pelvisY = -275 + b * 4; p.torsoRot = b * 0.02; p.headRot = -b * 0.03;
      p.armLRot = 0.1 + b * 0.04; p.elbowLRot = -0.18; p.armRRot = -0.1 - b * 0.04; p.elbowRRot = -0.18;
      p.footTargetL = [r.x - 24, GROUND_Y]; p.footTargetR = [r.x + 26, GROUND_Y];
      p.footLockL = true; p.footLockR = true;
    } else if (seg.id === "walk") {
      const cyc = t * Math.PI * 4, s = Math.sin(cyc), c = Math.cos(cyc);
      p.pelvisY = -273 + Math.abs(c) * 6; p.torsoRot = 0.05 + s * 0.03; p.headRot = -0.03;
      p.armLRot = -s * 0.42; p.elbowLRot = -0.25 - Math.max(0, s) * 0.2;
      p.armRRot = s * 0.42; p.elbowRRot = -0.25 - Math.max(0, -s) * 0.2;
      const liftL = Math.max(0, -c) * 38, liftR = Math.max(0, c) * 38;
      p.footTargetL = [r.x + s * 68, GROUND_Y - liftL];
      p.footTargetR = [r.x - s * 68, GROUND_Y - liftR];
      p.footLockL = liftL < 2; p.footLockR = liftR < 2;
      this.scrollMid = (f - 120) * 1.8; this.scrollBot = (f - 120) * 6.5;
    } else if (seg.id === "observe") {
      const look = Math.sin(localT * Math.PI * 2);
      p.pelvisY = -275 + look * 3; p.torsoRot = 0.04; p.headRot = look * 0.16;
      p.armIKMixR = 0.85; p.armTargetR = [r.x + 65, r.y - 310 + look * 10];
      p.armLRot = 0.12; p.elbowLRot = -0.2;
      p.footTargetL = [r.x - 24, GROUND_Y]; p.footTargetR = [r.x + 26, GROUND_Y];
      p.footLockL = true; p.footLockR = true;
    } else if (seg.id === "jump") {
      const arc = Math.sin(localT * Math.PI);
      const jumpH = arc * 220;
      p.pelvisY = -275 - jumpH + (localT < 0.15 ? 24 : 0);
      p.torsoRot = -0.08 + arc * 0.16; p.headRot = -0.06;
      p.armLRot = -0.5 * arc; p.armRRot = -0.65 * arc;
      p.footTargetL = [r.x - 28 + arc * 25, GROUND_Y - jumpH * 0.85];
      p.footTargetR = [r.x + 30 - arc * 20, GROUND_Y - jumpH * 0.72];
      p.footLockL = jumpH < 2; p.footLockR = jumpH < 2;
      this.scrollMid = 270 + localT * 180; this.scrollBot = 975 + localT * 620;
    } else if (seg.id === "landing") {
      const damp = Math.exp(-localT * 5) * Math.cos(localT * Math.PI * 3);
      p.pelvisY = -275 + damp * 26; p.torsoRot = damp * 0.09; p.headRot = -damp * 0.06;
      p.armLRot = 0.2 * damp; p.armRRot = -0.2 * damp;
      p.footTargetL = [r.x - 26, GROUND_Y]; p.footTargetR = [r.x + 28, GROUND_Y];
      p.footLockL = true; p.footLockR = true;
    } else {
      const b = Math.sin(t * Math.PI * 1.5);
      p.pelvisY = -275 + b * 3; p.torsoRot = 0; p.headRot = b * 0.04;
      p.armIKMixR = Math.min(1, localT * 3); p.armTargetR = [r.x + 75, r.y - 340 + b * 12];
      p.footTargetL = [r.x - 24, GROUND_Y]; p.footTargetR = [r.x + 26, GROUND_Y];
      p.footLockL = true; p.footLockR = true;
    }
    return seg;
  }
}
~~~~

## 03jadikancerita-esvege/scripts/build_bundle.py

~~~~py
import argparse
import pathlib
import subprocess

EXTS = {".html", ".css", ".js", ".mjs", ".cjs", ".ts", ".json", ".py", ".sh", ".yml", ".yaml", ".toml", ".md"}
SKIP = {"REPO_BUNDLE.md", "runner.sh", "package-lock.json"}

def git_out(args):
    r = subprocess.run(["git", *args], capture_output=True, text=True)
    return r.stdout.strip() if r.returncode == 0 else ""

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--output", default="REPO_BUNDLE.md")
    out_path = pathlib.Path(ap.parse_args().output)
    raw_files = git_out(["ls-files", "--cached", "--others", "--exclude-standard"]).splitlines()
    files = sorted({f for f in raw_files if f and f not in SKIP and pathlib.Path(f).suffix.lower() in EXTS and pathlib.Path(f).is_file()})
    sha = git_out(["rev-parse", "--short", "HEAD"]) or "uncommitted"
    lines = [f"# REPO_BUNDLE — 03jadikancerita-esvege (`{sha}`)", "", f"Total berkas terbundel: **{len(files)}**", "", "## Daftar Berkas", ""]
    lines.extend(f"- `{f}`" for f in files)
    lines.append("")
    for f in files:
        p = pathlib.Path(f)
        if p.stat().st_size > 120_000:
            continue
        lang = p.suffix.lstrip(".")
        body = p.read_text(encoding="utf-8", errors="replace").rstrip()
        lines.extend([f"## 03jadikancerita-esvege/{f}", "", f"~~~~{lang}", body, "~~~~", ""])
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text("\n".join(lines), encoding="utf-8")
    print(f"[OK] Bundel ditulis ke {out_path} ({len(files)} berkas)")

if __name__ == "__main__":
    main()
~~~~

## 03jadikancerita-esvege/scripts/build_rig_assets.py

~~~~py
import json, os, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from slice_character_parts import generate_16_parts

cand = os.environ.get("GAMBAR_PART", "")
if not cand or not pathlib.Path(cand).is_file():
    refs = sorted(pathlib.Path("assets/reference").glob("*.png"))
    cand = str(refs[0]) if refs else ""

mode = generate_16_parts(cand, "assets/parts")
rig = {
    "version": "1.0.0", "fps": 30, "totalFrames": 900, "canvas": {"width": 1080, "height": 1920},
    "safeArea": {"left": 100, "right": 850, "top": 180, "bottom": 1500},
    "groundY": 1520, "sliceMode": mode,
    "parts": ["H01","H02","H03","H04","B01","C01","A01","A02","A03","A04","L01","L02","L03","L04","F01","F02"]
}
timeline = {
    "fps": 30, "durationSec": 30.0, "totalFrames": 900,
    "segments": [
        {"id": "idle", "label": "0s Idle", "startFrame": 0, "endFrame": 120, "speed": 0},
        {"id": "walk", "label": "4s Walk", "startFrame": 120, "endFrame": 270, "speed": 220},
        {"id": "observe", "label": "9s Observe", "startFrame": 270, "endFrame": 420, "speed": 40},
        {"id": "jump", "label": "14s Jump", "startFrame": 420, "endFrame": 600, "speed": 260},
        {"id": "landing", "label": "20s Land", "startFrame": 600, "endFrame": 750, "speed": 90},
        {"id": "stop", "label": "25s Stop", "startFrame": 750, "endFrame": 900, "speed": 0}
    ]
}
pathlib.Path("assets/rig/character-rig.json").write_text(json.dumps(rig, indent=2) + chr(10), encoding="utf-8")
pathlib.Path("assets/rig/scene-timeline.json").write_text(json.dumps(timeline, indent=2) + chr(10), encoding="utf-8")

pathlib.Path("assets/bg/bg-sky.svg").write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1920"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1e293b"/><stop offset="65%" stop-color="#334155"/><stop offset="100%" stop-color="#475569"/></linearGradient></defs><rect width="1080" height="1920" fill="url(#g)"/><circle cx="820" cy="340" r="78" fill="#fde68a" opacity="0.85"/></svg>' + chr(10), encoding="utf-8")
pathlib.Path("assets/bg/bg-mid.svg").write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2160 1920"><rect x="80" y="980" width="240" height="540" fill="#1e3a5f"/><rect x="420" y="880" width="310" height="640" fill="#172554"/><rect x="860" y="1020" width="260" height="500" fill="#1e3a5f"/><rect x="1240" y="910" width="290" height="610" fill="#172554"/><rect x="1660" y="990" width="320" height="530" fill="#1e3a5f"/></svg>' + chr(10), encoding="utf-8")
pathlib.Path("assets/bg/bg-bottom.svg").write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2160 1920"><rect x="0" y="1520" width="2160" height="400" fill="#0f172a"/><rect x="0" y="1520" width="2160" height="14" fill="#64748b"/><g fill="#94a3b8"><rect x="60" y="1620" width="180" height="14"/><rect x="420" y="1620" width="180" height="14"/><rect x="780" y="1620" width="180" height="14"/><rect x="1140" y="1620" width="180" height="14"/><rect x="1500" y="1620" width="180" height="14"/><rect x="1860" y="1620" width="180" height="14"/></g></svg>' + chr(10), encoding="utf-8")
print(f"[ASSETS_OK] mode={mode}")
~~~~

## 03jadikancerita-esvege/scripts/preflight.sh

~~~~sh
#!/usr/bin/env bash
set -euo pipefail
test -f index.html
for f in master-base/*.js; do node --check "$f"; done
node --input-type=module -e '
  import { detectInputType, createSampleDST, importToDST } from "./master-base/import_engine.js";
  import { cleanSolidBackground, segmentRawZones } from "./master-base/character_engine.js";
  import { Skeleton, autoRigDST, validateRig } from "./master-base/rig_engine.js";
  import { ANIMATION_DEFS, AnimationGenerator } from "./master-base/animation_engine.js";
  import { exportDSTZipBytes } from "./master-base/export_engine.js";

  const dst = createSampleDST("test_char");
  const val = autoRigDST(dst, "assisted");
  if (!val.valid) throw new Error("Rig tidak valid: " + val.issues.join(", "));
  const sk = new Skeleton(dst.skeleton.bones);
  const gen = new AnimationGenerator(sk);
  for (const name of Object.keys(ANIMATION_DEFS)) { gen.play(name); gen.step(0.05, 4); }
  const zipBytes = exportDSTZipBytes(dst);
  const reloaded = await importToDST("zip", { name: "test.zip", buffer: zipBytes });
  if (reloaded.schema !== "dst-v1" || !reloaded.meta.validated) throw new Error("Roundtrip ZIP gagal");
  console.log("[SMOKE_OK] schema=" + reloaded.schema + " bones=" + sk.bones.length + " anims=" + Object.keys(ANIMATION_DEFS).length + " zipBytes=" + zipBytes.length);
'
~~~~

## 03jadikancerita-esvege/scripts/slice_character_parts.py

~~~~py
import json, math, os, pathlib, struct, zlib
from collections import deque

def read_png_rgba(path):
    raw = pathlib.Path(path).read_bytes()
    assert raw[:8] == b"\x89PNG\r\n\x1a\n", "Bukan file PNG valid"
    pos, idat, plte, trns = 8, bytearray(), None, None
    w = h = bd = ct = 0
    while pos < len(raw):
        ln = struct.unpack(">I", raw[pos:pos+4])[0]
        tp = raw[pos+4:pos+8]
        chunk = raw[pos+8:pos+8+ln]
        pos += 12 + ln
        if tp == b"IHDR":
            w, h, bd, ct = struct.unpack(">IIBB", chunk[:10])
        elif tp == b"PLTE":
            plte = chunk
        elif tp == b"tRNS":
            trns = chunk
        elif tp == b"IDAT":
            idat.extend(chunk)
        elif tp == b"IEND":
            break
    decomp = zlib.decompress(bytes(idat))
    bpp = {2: 3, 3: 1, 4: 2, 6: 4}[ct]
    stride = w * bpp
    recon = bytearray(h * stride)
    for y in range(h):
        ftype = decomp[y * (stride + 1)]
        row = decomp[y * (stride + 1) + 1 : (y + 1) * (stride + 1)]
        for x in range(stride):
            a = recon[y * stride + x - bpp] if x >= bpp else 0
            b = recon[(y - 1) * stride + x] if y > 0 else 0
            c = recon[(y - 1) * stride + x - bpp] if (y > 0 and x >= bpp) else 0
            if ftype == 0: val = row[x]
            elif ftype == 1: val = (row[x] + a) & 0xFF
            elif ftype == 2: val = (row[x] + b) & 0xFF
            elif ftype == 3: val = (row[x] + ((a + b) >> 1)) & 0xFF
            else:
                p = a + b - c
                pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
                pr = a if (pa <= pb and pa <= pc) else (b if pb <= pc else c)
                val = (row[x] + pr) & 0xFF
            recon[y * stride + x] = val
    out = bytearray(w * h * 4)
    for i in range(w * h):
        if ct == 6:
            out[i*4:i*4+4] = recon[i*4:i*4+4]
        elif ct == 2:
            out[i*4:i*4+3] = recon[i*3:i*3+3]; out[i*4+3] = 255
        elif ct == 4:
            g = recon[i*2]; out[i*4:i*4+4] = bytes([g, g, g, recon[i*2+1]])
        elif ct == 3:
            idx = recon[i]; out[i*4:i*4+3] = plte[idx*3:idx*3+3]
            out[i*4+3] = trns[idx] if (trns and idx < len(trns)) else 255
    return w, h, out

def write_png_rgba(path, w, h, rgba):
    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
    raw = bytearray()
    for y in range(h):
        raw.append(0)
        raw.extend(rgba[y*w*4:(y+1)*w*4])
    ihdr = struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(bytes(raw), 6)) + chunk(b"IEND", b"")
    pathlib.Path(path).write_bytes(png)

def remove_bg_flood(w, h, rgba, tol=30):
    corners = [(0,0), (w-1,0), (0,h-1), (w-1,h-1)]
    vis = bytearray(w * h)
    q = deque()
    for cx, cy in corners:
        idx = cy * w + cx
        if rgba[idx*4+3] > 200:
            vis[idx] = 1; q.append((cx, cy, rgba[idx*4], rgba[idx*4+1], rgba[idx*4+2]))
    while q:
        x, y, br, bg, bb = q.popleft()
        i = y * w + x
        rgba[i*4+3] = 0
        for nx, ny in ((x-1,y),(x+1,y),(x,y-1),(x,y+1)):
            if 0 <= nx < w and 0 <= ny < h:
                ni = ny * w + nx
                if not vis[ni] and rgba[ni*4+3] > 200:
                    dr = rgba[ni*4] - br; dg = rgba[ni*4+1] - bg; db = rgba[ni*4+2] - bb
                    if dr*dr + dg*dg + db*db <= tol*tol:
                        vis[ni] = 1; q.append((nx, ny, br, bg, bb))

def crop_rgba(w, h, rgba, x0, y0, x1, y1, pad=4):
    x0, y0 = max(0, x0 - pad), max(0, y0 - pad)
    x1, y1 = min(w, x1 + pad), min(h, y1 + pad)
    cw, ch = max(2, x1 - x0), max(2, y1 - y0)
    out = bytearray(cw * ch * 4)
    for y in range(ch):
        src_off = ((y0 + y) * w + x0) * 4
        out[y*cw*4:(y+1)*cw*4] = rgba[src_off:src_off + cw*4]
    return cw, ch, out

def find_components(w, h, rgba):
    vis = bytearray(w * h); boxes = []
    for y in range(h):
        for x in range(w):
            i = y * w + x
            if rgba[i*4+3] > 128 and not vis[i]:
                q = deque([(x, y)]); vis[i] = 1
                minx = maxx = x; miny = maxy = y; area = 0
                while q:
                    cx, cy = q.popleft(); area += 1
                    minx, maxx = min(minx, cx), max(maxx, cx)
                    miny, maxy = min(miny, cy), max(maxy, cy)
                    for nx, ny in ((cx-1,cy),(cx+1,cy),(cx,cy-1),(cx,cy+1)):
                        if 0 <= nx < w and 0 <= ny < h:
                            ni = ny * w + nx
                            if not vis[ni] and rgba[ni*4+3] > 128:
                                vis[ni] = 1; q.append((nx, ny))
                if area >= 24:
                    boxes.append((minx, miny, maxx + 1, maxy + 1, area))
    return boxes

def make_rect_part(w, h, fill, border=(24, 24, 32, 255), stripe=None):
    buf = bytearray(w * h * 4)
    for y in range(h):
        for x in range(w):
            i = (y * w + x) * 4
            if x < 2 or x >= w - 2 or y < 2 or y >= h - 2:
                buf[i:i+4] = bytes(border)
            elif stripe and ((x // 8 + y // 8) % 2 == 0):
                buf[i:i+4] = bytes(stripe)
            else:
                buf[i:i+4] = bytes(fill)
    return w, h, buf

def generate_16_parts(src_path, out_dir):
    out = pathlib.Path(out_dir); out.mkdir(parents=True, exist_ok=True)
    mode = "fallback_16_parts"
    if src_path and pathlib.Path(src_path).is_file() and pathlib.Path(src_path).suffix.lower() == ".png":
        w, h, rgba = read_png_rgba(src_path)
        remove_bg_flood(w, h, rgba)
        boxes = sorted(find_components(w, h, rgba), key=lambda b: (b[1] // max(1, h // 3), b[0]))
        if len(boxes) >= 5:
            mode = f"sliced_from_{pathlib.Path(src_path).name}"
            hb = boxes[0]
            hy = hb[1] + int((hb[3] - hb[1]) * 0.44)
            write_png_rgba(out / "H01.png", *crop_rgba(w, h, rgba, hb[0], hb[1], hb[2], hy, 3))
            hw, hh, hrgba = crop_rgba(w, h, rgba, hb[0], hy - 2, hb[2], hb[3], 3)
            write_png_rgba(out / "H02.png", hw, hh, hrgba)
            write_png_rgba(out / "H03.png", *make_rect_part(18, 8, (255, 255, 255, 255), (20, 20, 28, 255)))
            h04 = bytearray(hrgba)
            ey = max(2, hh // 2)
            for ex in range(max(4, hw // 3), min(hw - 4, (hw * 3) // 4)):
                off = (ey * hw + ex) * 4; h04[off:off+4] = b"\x1c\x18\x18\xff"
            write_png_rgba(out / "H04.png", hw, hh, h04)
            tb = max(boxes[1:], key=lambda b: (b[2]-b[0])*(b[3]-b[1]))
            wy = tb[1] + int((tb[3] - tb[1]) * 0.54)
            write_png_rgba(out / "B01.png", *crop_rgba(w, h, rgba, tb[0], tb[1], tb[2], wy + 4, 3))
            write_png_rgba(out / "C01.png", *crop_rgba(w, h, rgba, tb[0], wy - 4, tb[2], tb[3], 3))
            limbs = [b for b in boxes[1:] if b != tb]
            limbs.sort(key=lambda b: (b[1], b[0]))
            arms = limbs[:2] if len(limbs) >= 2 else [tb, tb]
            legs = limbs[2:4] if len(limbs) >= 4 else [tb, tb]
            for idx, ab in enumerate(arms):
                el = ab[1] + int((ab[3] - ab[1]) * 0.48)
                u_id, l_id = ("A01", "A02") if idx == 0 else ("A03", "A04")
                write_png_rgba(out / f"{u_id}.png", *crop_rgba(w, h, rgba, ab[0], ab[1], ab[2], el + 3, 3))
                write_png_rgba(out / f"{l_id}.png", *crop_rgba(w, h, rgba, ab[0], el - 3, ab[2], ab[3], 3))
            for idx, lb in enumerate(legs):
                kn = lb[1] + int((lb[3] - lb[1]) * 0.46)
                an = lb[1] + int((lb[3] - lb[1]) * 0.84)
                u_id, l_id, f_id = ("L01", "L02", "F01") if idx == 0 else ("L03", "L04", "F02")
                write_png_rgba(out / f"{u_id}.png", *crop_rgba(w, h, rgba, lb[0], lb[1], lb[2], kn + 3, 3))
                write_png_rgba(out / f"{l_id}.png", *crop_rgba(w, h, rgba, lb[0], kn - 3, lb[2], an + 2, 3))
                write_png_rgba(out / f"{f_id}.png", *crop_rgba(w, h, rgba, lb[0], an - 2, lb[2], lb[3], 3))
    if mode == "fallback_16_parts":
        specs = {
            "H01": (54, 24, (32, 34, 42, 255), None), "H02": (48, 46, (226, 174, 134, 255), None),
            "H03": (18, 8, (250, 250, 252, 255), None), "H04": (18, 6, (186, 134, 98, 255), None),
            "B01": (58, 72, (238, 232, 214, 255), None), "C01": (62, 78, (46, 125, 78, 255), (34, 96, 58, 255)),
            "A01": (22, 42, (238, 232, 214, 255), None), "A02": (20, 44, (226, 174, 134, 255), None),
            "A03": (22, 42, (222, 216, 198, 255), None), "A04": (20, 44, (210, 158, 120, 255), None),
            "L01": (26, 48, (42, 112, 70, 255), None), "L02": (22, 46, (226, 174, 134, 255), None),
            "L03": (26, 48, (35, 96, 60, 255), None), "L04": (22, 46, (210, 158, 120, 255), None),
            "F01": (36, 16, (118, 74, 44, 255), None), "F02": (36, 16, (98, 60, 34, 255), None)
        }
        for pid, (pw, ph, col, st) in specs.items():
            write_png_rgba(out / f"{pid}.png", *make_rect_part(pw, ph, col, stripe=st))
    return mode
~~~~
