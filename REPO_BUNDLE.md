# REPO_BUNDLE — 03jadikancerita-esvege (`531d429`)

Total berkas terbundel: **13**

## Daftar Berkas

- `.github/workflows/bundle-repo.yml`
- `.github/workflows/golden-test.yml`
- `assets/reference/README.md`
- `index.html`
- `master-base/animation_engine.js`
- `master-base/app.js`
- `master-base/character_engine.js`
- `master-base/export_engine.js`
- `master-base/import_engine.js`
- `master-base/rig_engine.js`
- `master-base/style.css`
- `scripts/build_bundle.py`
- `scripts/preflight.sh`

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

## 03jadikancerita-esvege/index.html

~~~~html
<!doctype html>
<html lang="id"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no" />
<title>ANIMASI 2D · Mesin Auto-Rig & Sprite</title><link rel="stylesheet" href="./master-base/style.css" /></head>
<body><div id="app">
  <header class="v-head"><strong>ANIMASI 2D</strong><span id="dst-badge" class="badge">DST v1 · Siap</span><button id="btn-settings" class="icon-btn" title="Pengaturan Rig">⚙</button></header>
  <nav class="stepper"><button class="step active" data-step="1">1 Import</button><span>→</span><button class="step" data-step="2">2 Rig</button><span>→</span><button class="step" data-step="3">3 Gerak</button></nav>
  <main class="preview-box">
    <canvas id="stage"></canvas>
    <div class="input-bar"><label class="in-chip">PNG Mentah<input id="in-raw" type="file" accept="image/*" hidden /></label><label class="in-chip">PNG Modular<input id="in-mod" type="file" accept="image/*" multiple hidden /></label><label class="in-chip">ZIP Karakter<input id="in-zip" type="file" accept=".zip" hidden /></label></div>
    <div class="stage-bar"><button id="btn-flip" class="tool-btn">Putar</button><button id="btn-zoom" class="tool-btn">Fit 1x</button><button id="btn-grid" class="tool-btn active">Grid</button><button id="btn-rig-overlay" class="tool-btn active">Tulang</button></div>
  </main>
  <section class="panel"><div class="panel-title"><span>KARAKTER</span><span id="rig-status" class="sub">Mode: Assisted</span></div><div id="part-chips" class="chip-row"></div><div id="part-detail" class="detail-bar hidden"></div></section>
  <section class="panel"><div class="panel-title"><span>ANIMASI</span><span id="anim-info" class="sub">Idle · 01/06</span></div><div id="anim-grid" class="anim-grid"></div></section>
  <section class="panel"><div class="panel-title"><span>Timeline / Frame</span><button id="btn-play" class="mini-btn active">Pause</button></div><div id="timeline-frames" class="frame-row"></div></section>
  <footer class="v-foot"><button id="btn-open-export" class="cta-btn">EKSPOR SPRITE</button></footer>
</div>
<dialog id="dlg-settings" class="modal"><div class="m-head"><strong>Pengaturan Auto-Rig (DST)</strong><button id="close-settings" class="icon-btn">✕</button></div><label class="field">Tingkat Rig<select id="sel-rig-mode"><option value="auto">Auto (AI Otomatis)</option><option value="assisted" selected>Assisted (AI + Koreksi Manual)</option><option value="manual">Manual</option></select></label><button id="btn-load-sample" class="sec-btn">Muat Karakter Contoh</button></dialog>
<dialog id="dlg-export" class="modal"><div class="m-head"><strong>Export Manager</strong><button id="close-export" class="icon-btn">✕</button></div><label class="field">Pilih Animasi<select id="exp-anim"></select></label><label class="field">Ukuran Sel<select id="exp-size"><option value="160">160 × 180 px</option><option value="240" selected>240 × 260 px</option></select></label><canvas id="exp-preview" class="exp-pv"></canvas><div class="exp-btns"><button id="btn-dl-sheet" class="cta-btn">Unduh Sprite Sheet PNG</button><button id="btn-dl-zip" class="sec-btn">Unduh ZIP DST</button></div></dialog>
<script type="module" src="./master-base/app.js"></script></body></html>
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
