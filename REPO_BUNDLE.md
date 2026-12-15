# REPO_BUNDLE — 03jadikancerita-esvege (`8418f3e`)

Total berkas terbundel: **13**

## Daftar Berkas

- `.github/workflows/bundle-repo.yml`
- `.github/workflows/golden-test.yml`
- `assets/reference/README.md`
- `index.html`
- `master-base/app.js`
- `master-base/character_data.js`
- `master-base/rig_engine.js`
- `master-base/studio_tools.js`
- `master-base/style.css`
- `master-base/vectorizer.js`
- `scripts/build_bundle.py`
- `scripts/preflight.sh`
- `scripts/test_vectorizer.mjs`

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
<title>ESVEGE · 2D Rig Studio</title><link rel="stylesheet" href="./master-base/style.css" /></head>
<body><div id="app">
  <header id="topbar">
    <div class="brand"><span class="dot"></span><strong>ESVEGE</strong><span id="part-count" class="pill">0/8</span><span id="frame-info" class="pill">01/06</span><span id="event-pill" class="pill gold">ready</span></div>
    <div class="actions">
      <button id="btn-parts" class="btn">Bagian</button>
      <button id="btn-vectorize" class="btn">PNG→SVG</button>
      <button id="btn-export" class="btn accent">Ekspor</button>
    </div>
  </header>
  <main id="viewport"><canvas id="stage"></canvas>
    <div class="float-left"><label class="glass-btn">+ Ref<input id="file-ref" type="file" accept="image/*" hidden /></label><button id="btn-ref-mode" class="glass-btn">Ref: Off</button></div>
    <div class="zoom-bar"><button id="btn-zin" class="glass-btn">+</button><button id="btn-zreset" class="glass-btn">1:1</button><button id="btn-zout" class="glass-btn">-</button></div>
    <div id="empty-stage" class="empty-card"><h3>Kanvas Rig Siap</h3><p>Unggah potongan bagian tubuh PNG atau konversi PNG ke SVG untuk menampilkan karakter.</p><div class="empty-actions"><button id="empty-btn-parts" class="btn accent">+ Unggah 8 Bagian</button><button id="empty-btn-vec" class="btn">Konversi PNG→SVG</button></div></div>
  </main>
  <footer id="dock"><div id="anim-buttons" class="anim-grid"></div><div class="tool-row"><button id="btn-play" class="chip active">Pause</button><button id="btn-prev" class="chip">&lsaquo;</button><button id="btn-next" class="chip">&rsaquo;</button><button id="btn-umbrella" class="chip">Payung</button><button id="btn-flip" class="chip">Kanan</button><button id="btn-bones" class="chip">Tulang</button><label class="wind-box">Angin<input id="wind-slider" type="range" min="-20" max="20" value="4" /></label></div></footer>
</div>
<dialog id="modal-parts" class="modal"><div class="modal-head"><strong>8 Bagian Karakter (PNG / SVG)</strong><button id="close-parts" class="glass-btn">Tutup</button></div><p class="hint">Unggah potongan bagian tubuh transparan (latar putih polos otomatis dibersihkan).</p><div id="parts-list" class="parts-grid"></div></dialog>
<dialog id="modal-export" class="modal"><div class="modal-head"><strong>Ekspor Sprite Sheet</strong><button id="close-export" class="glass-btn">Tutup</button></div><div class="exp-controls"><select id="exp-anim"></select><button id="btn-render-sheet" class="btn accent">Unduh PNG</button></div><div class="preview-wrap"><canvas id="sheet-preview"></canvas></div><p id="exp-status" class="hint">Pilih siklus animasi lalu klik Unduh PNG.</p></dialog>
<dialog id="modal-vectorize" class="modal"><div class="modal-head"><strong>Konverter PNG → SVG</strong><button id="close-vectorize" class="glass-btn">Tutup</button></div><div class="exp-controls"><label class="btn">Pilih PNG<input id="vec-file" type="file" accept="image/png,image/webp,image/jpeg" hidden /></label><select id="vec-mode"><option value="pixel">Pixel-Exact</option><option value="trace">Curve-Trace</option></select><select id="vec-colors"><option value="8">8 Warna</option><option value="16" selected>16 Warna</option><option value="32">32 Warna</option></select></div><div class="preview-wrap dual"><canvas id="vec-src-pv"></canvas><canvas id="vec-out-pv"></canvas></div><p id="vec-metrics" class="hint">Unggah PNG untuk menghitung exactRatio, PSNR, SSIM, dan ΔE.</p><div class="exp-controls"><select id="vec-target-slot"></select><button id="btn-vec-apply" class="btn accent" disabled>Pasang</button><button id="btn-vec-dl" class="btn" disabled>Unduh SVG</button></div></dialog>
<script type="module" src="./master-base/app.js"></script></body></html>
~~~~

## 03jadikancerita-esvege/master-base/app.js

~~~~js
import * as THREE from "https://unpkg.com/three@0.170.0/build/three.module.js";
import { Skeleton, IkConstraint, PhysicsConstraint, AnimationPlayer } from "./rig_engine.js";
import { BONE_DEFS, PART_GROUPS, SLOTS, ANIMATIONS } from "./character_data.js";
import { detectRepoReference, cleanSolidBackground, renderSpriteSheet } from "./studio_tools.js";
import { vectorizeAndVerifyBrowser } from "./vectorizer.js";

const viewport = document.getElementById("viewport"), canvas = document.getElementById("stage");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

const scene = new THREE.Scene();
const viewH = 380;
const camera = new THREE.OrthographicCamera(-200, 200, viewH * 0.80, -viewH * 0.20, -10, 10);

const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 2), new THREE.MeshBasicMaterial({ color: 0x1e293b }));
ground.position.set(0, -1, -2); scene.add(ground);

const refMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.9, depthWrite: false });
const refPlane = new THREE.Mesh(new THREE.PlaneGeometry(180, 250), refMat);
refPlane.position.set(-140, 134, -1.5); refPlane.visible = false; scene.add(refPlane);

let refMode = "off";
function applyReferenceTexture(imgOrUrl) {
  const applyImg = (img) => {
    const tex = new THREE.Texture(img); tex.colorSpace = THREE.SRGBColorSpace; tex.needsUpdate = true;
    const ratio = (img.naturalWidth || img.width || 180) / Math.max(1, img.naturalHeight || img.height || 250);
    refPlane.geometry.dispose(); refPlane.geometry = new THREE.PlaneGeometry(250 * ratio, 250);
    refMat.map = tex; refMat.needsUpdate = true;
    refMode = "side"; refPlane.visible = true; refPlane.position.x = -140;
    document.getElementById("btn-ref-mode").textContent = "Ref: Samping";
  };
  if (typeof imgOrUrl === "string") {
    if (imgOrUrl.endsWith("default_ref.svg")) return;
    const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => applyImg(im); im.src = imgOrUrl;
  } else applyImg(imgOrUrl);
}
detectRepoReference().then(applyReferenceTexture);

const skeleton = new Skeleton(BONE_DEFS);
skeleton.iks.push(
  new IkConstraint("ik_near", skeleton.bone("leg_near_1"), skeleton.bone("leg_near_2"), skeleton.bone("ik_near"), 1, 1),
  new IkConstraint("ik_far", skeleton.bone("leg_far_1"), skeleton.bone("leg_far_2"), skeleton.bone("ik_far"), 1, 1)
);
skeleton.physics.push(
  new PhysicsConstraint("peci_tip", skeleton.bone("peci_tip"), { inertia: 0.7, stiffness: 120, damping: 0.85, wind: 1.2, gravity: -9 }),
  new PhysicsConstraint("baju_hem", skeleton.bone("baju_hem"), { inertia: 0.65, stiffness: 95, damping: 0.86, wind: 1.4, gravity: -12 }),
  new PhysicsConstraint("umbrella_canopy", skeleton.bone("umbrella_canopy"), { inertia: 0.45, stiffness: 140, damping: 0.88, wind: 0.8, gravity: -4 })
);

const customGroupTex = new Map();
const slotMeshes = new Map();
for (const s of SLOTS) {
  const geo = new THREE.PlaneGeometry(s.w, s.h); geo.translate((0.5 - s.px) * s.w, (0.5 - s.py) * s.h, 0);
  const mat = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.02, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat); mesh.position.z = s.z; mesh.visible = false; scene.add(mesh);
  slotMeshes.set(s.name, { slot: s, mesh });
}

const boneLines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x38bdf8, depthTest: false }));
boneLines.position.z = 2; boneLines.visible = false; scene.add(boneLines);

const eventPill = document.getElementById("event-pill"), frameInfo = document.getElementById("frame-info");
const partCountEl = document.getElementById("part-count"), emptyStage = document.getElementById("empty-stage");
const player = new AnimationPlayer(skeleton, ANIMATIONS, (ev) => { eventPill.textContent = ev; });
player.play("idle");

function applyGroupTexture(groupId, tex) {
  customGroupTex.set(groupId, tex);
  const grp = PART_GROUPS.find(g => g.id === groupId);
  if (grp) for (const sn of grp.slots) { const m = slotMeshes.get(sn)?.mesh; if (m) { m.material.map = tex; m.material.needsUpdate = true; } }
  partCountEl.textContent = `${customGroupTex.size}/8`;
  emptyStage.classList.toggle("hidden", customGroupTex.size > 0);
}

const animButtons = document.getElementById("anim-buttons"), expSelect = document.getElementById("exp-anim");
expSelect.innerHTML = `<option value="ALL">Semua Siklus (Master Sheet)</option>` + Object.entries(ANIMATIONS).map(([k, v]) => `<option value="${k}">${k.toUpperCase()} (${v.frames}f)</option>`).join("");
for (const [name] of Object.entries(ANIMATIONS)) {
  const btn = document.createElement("button"); btn.className = "chip" + (name === "idle" ? " active" : "");
  btn.textContent = name.charAt(0).toUpperCase() + name.slice(1);
  btn.onclick = () => { player.play(name); animButtons.querySelectorAll("button").forEach(b => b.classList.remove("active")); btn.classList.add("active"); };
  animButtons.appendChild(btn);
}

const btnPlay = document.getElementById("btn-play");
btnPlay.onclick = () => { player.paused = !player.paused; btnPlay.textContent = player.paused ? "Play" : "Pause"; btnPlay.classList.toggle("active", !player.paused); };
const stepAnim = (dir) => { player.paused = true; btnPlay.textContent = "Play"; btnPlay.classList.remove("active"); const a = ANIMATIONS[player.current]; const cur = Math.round(((player.time % a.duration) / a.duration) * a.frames); player.setNormalizedTime(((cur + dir + a.frames) % a.frames) / a.frames); };
document.getElementById("btn-prev").onclick = () => stepAnim(-1);
document.getElementById("btn-next").onclick = () => stepAnim(1);

document.getElementById("btn-ref-mode").onclick = (e) => {
  if (!refMat.map) { document.getElementById("file-ref").click(); return; }
  refMode = refMode === "side" ? "overlay" : refMode === "overlay" ? "off" : "side";
  refPlane.visible = refMode !== "off"; refPlane.position.x = refMode === "side" ? -140 : 0; refMat.opacity = refMode === "side" ? 0.9 : 0.35;
  e.target.textContent = `Ref: ${refMode === "side" ? "Samping" : refMode === "overlay" ? "Tumpuk" : "Off"}`;
};
document.getElementById("file-ref").onchange = (e) => { const file = e.target.files?.[0]; if (!file) return; const im = new Image(); im.onload = () => applyReferenceTexture(im); im.src = URL.createObjectURL(file); };

let umb = "open";
document.getElementById("btn-umbrella").onclick = (e) => {
  umb = umb === "open" ? "off" : "open";
  e.target.textContent = umb === "open" ? "Payung" : "No Payung";
};
document.getElementById("btn-flip").onclick = (e) => { skeleton.scaleX *= -1; e.target.textContent = skeleton.scaleX > 0 ? "Kanan" : "Kiri"; };
let showBones = false;
document.getElementById("btn-bones").onclick = (e) => { showBones = !showBones; boneLines.visible = showBones; e.target.classList.toggle("active", showBones); };
let windX = 4; document.getElementById("wind-slider").oninput = (e) => { windX = Number(e.target.value); };

const modalParts = document.getElementById("modal-parts"), partsList = document.getElementById("parts-list");
for (const g of PART_GROUPS) {
  const card = document.createElement("div"); card.className = "part-card";
  card.innerHTML = `<span>${g.label}</span><label class="btn">Unggah<input type="file" accept="image/*" hidden /></label>`;
  card.querySelector("input").onchange = (e) => { const file = e.target.files?.[0]; if (!file) return; const im = new Image(); im.onload = () => { const tex = new THREE.CanvasTexture(cleanSolidBackground(im)); tex.colorSpace = THREE.SRGBColorSpace; applyGroupTexture(g.id, tex); }; im.src = URL.createObjectURL(file); };
  partsList.appendChild(card);
}
document.getElementById("btn-parts").onclick = () => modalParts.showModal();
document.getElementById("empty-btn-parts").onclick = () => modalParts.showModal();
document.getElementById("close-parts").onclick = () => modalParts.close();

const modalVec = document.getElementById("modal-vectorize"), vecSlotSel = document.getElementById("vec-target-slot");
vecSlotSel.innerHTML = PART_GROUPS.map(g => `<option value="${g.id}">${g.label}</option>`).join("");
let lastVecRes = null, lastVecImg = null;
async function runVectorVerify() {
  if (!lastVecImg) return;
  const res = await vectorizeAndVerifyBrowser(lastVecImg, { mode: document.getElementById("vec-mode").value, colors: Number(document.getElementById("vec-colors").value) });
  lastVecRes = res;
  for (const [id, srcC] of [["vec-src-pv", res.srcCanvas], ["vec-out-pv", res.outCanvas]]) { const pv = document.getElementById(id); pv.width = srcC.width; pv.height = srcC.height; pv.getContext("2d").drawImage(srcC, 0, 0); }
  const m = res.metrics, psnrTxt = Number.isFinite(m.psnr) ? `${m.psnr.toFixed(1)}dB` : "∞";
  document.getElementById("vec-metrics").textContent = `[${m.pass ? "LOLOS" : "CEK"}] exact=${(m.exactRatio * 100).toFixed(1)}% | PSNR=${psnrTxt} | SSIM=${m.ssim.toFixed(4)} | ΔE=${m.meanDeltaE.toFixed(2)}`;
  document.getElementById("btn-vec-apply").disabled = false; document.getElementById("btn-vec-dl").disabled = false;
}
document.getElementById("btn-vectorize").onclick = () => modalVec.showModal();
document.getElementById("empty-btn-vec").onclick = () => modalVec.showModal();
document.getElementById("close-vectorize").onclick = () => modalVec.close();
document.getElementById("vec-mode").onchange = runVectorVerify;
document.getElementById("vec-colors").onchange = runVectorVerify;
document.getElementById("vec-file").onchange = (e) => { const f = e.target.files?.[0]; if (!f) return; const im = new Image(); im.onload = () => { lastVecImg = im; runVectorVerify(); }; im.src = URL.createObjectURL(f); };
document.getElementById("btn-vec-apply").onclick = () => { if (!lastVecRes) return; const tex = new THREE.CanvasTexture(lastVecRes.outCanvas); tex.colorSpace = THREE.SRGBColorSpace; applyGroupTexture(vecSlotSel.value, tex); modalVec.close(); };
document.getElementById("btn-vec-dl").onclick = () => { if (!lastVecRes) return; const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([lastVecRes.svg], { type: "image/svg+xml" })); a.download = `esvege_${vecSlotSel.value}_${lastVecRes.mode}.svg`; a.click(); };

const modalExport = document.getElementById("modal-export");
document.getElementById("btn-export").onclick = () => modalExport.showModal();
document.getElementById("close-export").onclick = () => modalExport.close();
document.getElementById("btn-render-sheet").onclick = () => {
  const prevB = boneLines.visible, prevR = refPlane.visible; boneLines.visible = false; refPlane.visible = false;
  const pv = document.getElementById("sheet-preview");
  const meta = renderSpriteSheet({ animName: expSelect.value, animations: ANIMATIONS, player, skeleton, renderer, scene, camera, syncMeshes, previewCanvas: pv });
  boneLines.visible = prevB; refPlane.visible = prevR;
  const a = document.createElement("a"); a.href = pv.toDataURL("image/png"); a.download = `esvege_${expSelect.value.toLowerCase()}_sheet.png`; a.click();
  document.getElementById("exp-status").textContent = `Selesai: ${pv.width}x${pv.height}px (${Object.keys(meta.animations).join(", ")})`;
};

document.getElementById("btn-zin").onclick = () => { camera.zoom = Math.min(2.4, camera.zoom + 0.2); camera.updateProjectionMatrix(); };
document.getElementById("btn-zout").onclick = () => { camera.zoom = Math.max(0.6, camera.zoom - 0.2); camera.updateProjectionMatrix(); };
document.getElementById("btn-zreset").onclick = () => { camera.zoom = 1; camera.position.set(0, 0, 0); camera.updateProjectionMatrix(); };

function resize() { const w = viewport.clientWidth || window.innerWidth, h = viewport.clientHeight || window.innerHeight; renderer.setSize(w, h); const halfW = (viewH * (w / Math.max(1, h))) / 2; camera.left = -halfW; camera.right = halfW; camera.updateProjectionMatrix(); }
window.addEventListener("resize", resize); resize();

function syncMeshes() {
  for (const { slot, mesh } of slotMeshes.values()) {
    const show = customGroupTex.has(slot.group) && (slot.group !== "umbrella" || umb !== "off");
    mesh.visible = show; if (!show) continue;
    const b = skeleton.bone(slot.bone); if (!b) continue;
    mesh.position.set(b.worldX, b.worldY, slot.z);
    const fs = skeleton.scaleX < 0 ? -1 : 1; mesh.scale.x = fs;
    mesh.rotation.z = ((b.worldAngle - 90) * Math.PI / 180) + (fs < 0 ? Math.PI : 0);
  }
  if (showBones) {
    const pts = [];
    for (const b of skeleton.bones) if (b.length > 0) { const r = b.worldAngle * Math.PI / 180; pts.push(b.worldX, b.worldY, 0, b.worldX + Math.cos(r) * b.length, b.worldY + Math.sin(r) * b.length, 0); }
    boneLines.geometry.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  }
}

let lastNow = performance.now();
function tick(now) {
  const dt = Math.min(0.05, (now - lastNow) / 1000); lastNow = now;
  player.update(dt); skeleton.update(dt, windX); syncMeshes();
  const a = ANIMATIONS[player.current];
  if (a) { const f = (Math.floor(((player.time % a.duration) / a.duration) * a.frames) % a.frames) + 1; frameInfo.textContent = `${String(f).padStart(2, "0")}/${String(a.frames).padStart(2, "0")}`; }
  renderer.render(scene, camera); requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
~~~~

## 03jadikancerita-esvege/master-base/character_data.js

~~~~js
export const BONE_DEFS = [
  { name: "root", parent: null, x: 0, y: 0, rotation: 0, length: 0 },
  { name: "hip", parent: "root", x: 0, y: 112, rotation: 90, length: 34 },
  { name: "torso", parent: "hip", x: 34, y: 0, rotation: 0, length: 68 },
  { name: "baju_hem", parent: "hip", x: 6, y: 0, rotation: -180, length: 32 },
  { name: "head", parent: "torso", x: 68, y: 0, rotation: -12, length: 54 },
  { name: "peci", parent: "head", x: 38, y: 2, rotation: 8, length: 24 },
  { name: "peci_tip", parent: "peci", x: 22, y: -6, rotation: 165, length: 22 },
  { name: "arm_far_1", parent: "torso", x: 56, y: -6, rotation: -175, length: 44 },
  { name: "arm_far_2", parent: "arm_far_1", x: 44, y: 0, rotation: 14, length: 40 },
  { name: "hand_far", parent: "arm_far_2", x: 40, y: 0, rotation: 4, length: 18 },
  { name: "arm_near_1", parent: "torso", x: 56, y: 6, rotation: -155, length: 44 },
  { name: "arm_near_2", parent: "arm_near_1", x: 44, y: 0, rotation: 48, length: 40 },
  { name: "hand_near", parent: "arm_near_2", x: 40, y: 0, rotation: -18, length: 18 },
  { name: "umbrella_root", parent: "hand_near", x: 10, y: 0, rotation: 65, length: 92 },
  { name: "umbrella_canopy", parent: "umbrella_root", x: 88, y: 0, rotation: 0, length: 36 },
  { name: "leg_far_1", parent: "hip", x: 2, y: -6, rotation: -172, length: 54 },
  { name: "leg_far_2", parent: "leg_far_1", x: 54, y: 0, rotation: -12, length: 52 },
  { name: "foot_far", parent: "leg_far_2", x: 52, y: 0, rotation: 0, length: 32, inherit: "noRotationOrReflection" },
  { name: "leg_near_1", parent: "hip", x: 2, y: 6, rotation: -168, length: 54 },
  { name: "leg_near_2", parent: "leg_near_1", x: 54, y: 0, rotation: -16, length: 52 },
  { name: "foot_near", parent: "leg_near_2", x: 52, y: 0, rotation: 0, length: 32, inherit: "noRotationOrReflection" },
  { name: "ik_far", parent: "root", x: -10, y: 8, rotation: 0, length: 0 },
  { name: "ik_near", parent: "root", x: 12, y: 8, rotation: 0, length: 0 }
];

export const PART_GROUPS = [
  { id: "head", label: "1. Kepala", slots: ["head"] },
  { id: "peci", label: "2. Rambut & Peci", slots: ["peci"] },
  { id: "torso", label: "3. Badan", slots: ["torso", "baju_hem"] },
  { id: "arm", label: "4. Lengan Atas/Bawah", slots: ["arm_near_1", "arm_near_2", "arm_far_1", "arm_far_2"] },
  { id: "hand", label: "5. Telapak Tangan", slots: ["hand_near", "hand_far"] },
  { id: "leg", label: "6. Paha & Betis", slots: ["leg_near_1", "leg_near_2", "leg_far_1", "leg_far_2"] },
  { id: "foot", label: "7. Telapak Kaki", slots: ["foot_near", "foot_far"] },
  { id: "umbrella", label: "8. Properti Payung", slots: ["umbrella_canopy"] }
];

export const SLOTS = [
  { name: "leg_far_1", group: "leg", bone: "leg_far_1", z: -0.35, w: 34, h: 72, px: 0.5, py: 0.85, art: "limb_dark" },
  { name: "leg_far_2", group: "leg", bone: "leg_far_2", z: -0.30, w: 30, h: 68, px: 0.5, py: 0.85, art: "limb_dark" },
  { name: "foot_far", group: "foot", bone: "foot_far", z: -0.25, w: 46, h: 24, px: 0.28, py: 0.45, art: "shoe_dark" },
  { name: "arm_far_1", group: "arm", bone: "arm_far_1", z: -0.20, w: 28, h: 58, px: 0.5, py: 0.84, art: "sleeve_dark" },
  { name: "arm_far_2", group: "arm", bone: "arm_far_2", z: -0.15, w: 24, h: 52, px: 0.5, py: 0.84, art: "skin_dark" },
  { name: "hand_far", group: "hand", bone: "hand_far", z: -0.10, w: 24, h: 26, px: 0.5, py: 0.80, art: "hand_dark" },
  { name: "baju_hem", group: "torso", bone: "baju_hem", z: -0.02, w: 58, h: 42, px: 0.5, py: 0.85, art: "hem" },
  { name: "torso", group: "torso", bone: "torso", z: 0.00, w: 56, h: 86, px: 0.5, py: 0.14, art: "torso" },
  { name: "head", group: "head", bone: "head", z: 0.08, w: 68, h: 72, px: 0.46, py: 0.22, art: "head_normal" },
  { name: "peci_tip", group: "peci", bone: "peci_tip", z: 0.11, w: 22, h: 32, px: 0.5, py: 0.85, art: "peci_tip" },
  { name: "peci", group: "peci", bone: "peci", z: 0.14, w: 68, h: 38, px: 0.48, py: 0.25, art: "peci" },
  { name: "leg_near_1", group: "leg", bone: "leg_near_1", z: 0.18, w: 36, h: 72, px: 0.5, py: 0.85, art: "limb" },
  { name: "leg_near_2", group: "leg", bone: "leg_near_2", z: 0.22, w: 32, h: 68, px: 0.5, py: 0.85, art: "limb" },
  { name: "foot_near", group: "foot", bone: "foot_near", z: 0.26, w: 48, h: 24, px: 0.28, py: 0.45, art: "shoe" },
  { name: "arm_near_1", group: "arm", bone: "arm_near_1", z: 0.30, w: 30, h: 58, px: 0.5, py: 0.84, art: "sleeve" },
  { name: "arm_near_2", group: "arm", bone: "arm_near_2", z: 0.34, w: 26, h: 52, px: 0.5, py: 0.84, art: "skin" },
  { name: "umbrella_shaft", group: "umbrella", bone: "umbrella_root", z: 0.37, w: 18, h: 118, px: 0.5, py: 0.18, art: "umbrella_shaft" },
  { name: "umbrella_canopy", group: "umbrella", bone: "umbrella_canopy", z: 0.38, w: 148, h: 58, px: 0.5, py: 0.32, art: "umbrella_open" },
  { name: "hand_near", group: "hand", bone: "hand_near", z: 0.42, w: 24, h: 26, px: 0.5, py: 0.80, art: "hand" }
];

export function buildPartCanvas(artKey, w, h) {
  const c = document.createElement("canvas"); c.width = w * 2; c.height = h * 2;
  const ctx = c.getContext("2d"); ctx.scale(2, 2); ctx.lineJoin = "round"; ctx.lineCap = "round";
  const stroke = "#1e293b"; ctx.lineWidth = 2.4;
  const cap = (x, y, rw, rh, fill) => { ctx.fillStyle = fill; ctx.strokeStyle = stroke; ctx.beginPath(); ctx.roundRect(x - rw / 2, y, rw, rh, rw / 2); ctx.fill(); ctx.stroke(); };
  if (artKey === "limb" || artKey === "limb_dark") cap(w / 2, 4, w - 6, h - 8, artKey === "limb" ? "#334155" : "#1e293b");
  else if (artKey === "sleeve" || artKey === "sleeve_dark") cap(w / 2, 4, w - 6, h - 8, artKey === "sleeve" ? "#f8fafc" : "#cbd5e1");
  else if (artKey === "skin" || artKey === "skin_dark") cap(w / 2, 4, w - 6, h - 8, artKey === "skin" ? "#f4b886" : "#d99b6c");
  else if (artKey === "hand" || artKey === "hand_dark") cap(w / 2, 3, w - 6, h - 6, artKey === "hand" ? "#f4b886" : "#d99b6c");
  else if (artKey === "shoe" || artKey === "shoe_dark") { ctx.fillStyle = artKey === "shoe" ? "#78350f" : "#451a03"; ctx.strokeStyle = stroke; ctx.beginPath(); ctx.roundRect(4, 5, w - 8, h - 8, [8, 12, 5, 5]); ctx.fill(); ctx.stroke(); }
  else if (artKey === "torso") { ctx.fillStyle = "#f8fafc"; ctx.strokeStyle = stroke; ctx.beginPath(); ctx.roundRect(6, 4, w - 12, h - 8, [18, 18, 10, 10]); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#0ea5e9"; ctx.fillRect(w / 2 + 4, 14, 5, h - 24); }
  else if (artKey === "hem") { ctx.fillStyle = "#e2e8f0"; ctx.strokeStyle = stroke; ctx.beginPath(); ctx.roundRect(5, 3, w - 10, h - 6, [6, 6, 12, 12]); ctx.fill(); ctx.stroke(); }
  else if (artKey.startsWith("head_")) {
    ctx.fillStyle = "#f4b886"; ctx.strokeStyle = stroke; ctx.beginPath(); ctx.ellipse(w * 0.48, h * 0.48, 25, 28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(w * 0.82, h * 0.52, 4.5, -1.2, 1.2); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#0f172a";
    if (artKey === "head_blink") { ctx.beginPath(); ctx.moveTo(w * 0.62, h * 0.44); ctx.lineTo(w * 0.72, h * 0.44); ctx.stroke(); }
    else { ctx.beginPath(); ctx.arc(w * 0.67, h * 0.43, 3.2, 0, Math.PI * 2); ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(w * 0.63, h * 0.66); ctx.lineTo(w * 0.74, h * 0.65); ctx.stroke();
  } else if (artKey === "peci") {
    ctx.fillStyle = "#1e1b18"; ctx.beginPath(); ctx.roundRect(3, h - 14, w - 12, 12, 6); ctx.fill();
    ctx.fillStyle = "#0f172a"; ctx.strokeStyle = "#334155"; ctx.beginPath(); ctx.roundRect(5, 3, w - 10, h - 9, [10, 10, 3, 3]); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#eab308"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(9, h - 10); ctx.lineTo(w - 9, h - 10); ctx.stroke();
  } else if (artKey === "peci_tip") { ctx.fillStyle = "#eab308"; ctx.strokeStyle = stroke; ctx.beginPath(); ctx.ellipse(w / 2, h / 2, 5, h / 2 - 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  else if (artKey === "umbrella_shaft") { ctx.strokeStyle = "#92400e"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(w / 2, 12); ctx.lineTo(w / 2, h - 6); ctx.stroke(); ctx.beginPath(); ctx.arc(w / 2 - 5, h - 10, 5, 0, Math.PI); ctx.stroke(); }
  else if (artKey === "umbrella_open") { ctx.fillStyle = "#eab308"; ctx.strokeStyle = stroke; ctx.beginPath(); ctx.moveTo(6, h - 10); ctx.quadraticCurveTo(w / 2, -6, w - 6, h - 10); ctx.quadraticCurveTo(w * 0.75, h - 22, w / 2, h - 10); ctx.quadraticCurveTo(w * 0.25, h - 22, 6, h - 10); ctx.fill(); ctx.stroke(); }
  else if (artKey === "umbrella_closed") { ctx.fillStyle = "#eab308"; ctx.strokeStyle = stroke; ctx.beginPath(); ctx.moveTo(w / 2 - 12, 8); ctx.lineTo(w / 2 + 12, 8); ctx.lineTo(w / 2 + 4, h - 6); ctx.lineTo(w / 2 - 4, h - 6); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  return c;
}

export const ANIMATIONS = {
  idle: { frames: 6, duration: 1.5, loop: true, tracks: { hip: [{ t: 0, y: 0 }, { t: 0.75, y: -4 }, { t: 1.5, y: 0 }], torso: [{ t: 0, rotation: 0 }, { t: 0.75, rotation: -3 }, { t: 1.5, rotation: 0 }], head: [{ t: 0, rotation: 0 }, { t: 0.75, rotation: 4 }, { t: 1.5, rotation: 0 }] } },
  walk: { frames: 8, duration: 0.9, loop: true, events: [{ t: 0.22, name: "step" }, { t: 0.67, name: "step" }], tracks: { hip: [{ t: 0, y: -3 }, { t: 0.22, y: 3 }, { t: 0.45, y: -3 }, { t: 0.67, y: 3 }, { t: 0.9, y: -3 }], torso: [{ t: 0, rotation: -6 }, { t: 0.45, rotation: -4 }, { t: 0.9, rotation: -6 }], arm_far_1: [{ t: 0, rotation: -24 }, { t: 0.45, rotation: 24 }, { t: 0.9, rotation: -24 }], arm_near_1: [{ t: 0, rotation: 10 }, { t: 0.45, rotation: -12 }, { t: 0.9, rotation: 10 }], ik_near: [{ t: 0, x: 26, y: 0 }, { t: 0.22, x: 0, y: 0 }, { t: 0.45, x: -28, y: 2 }, { t: 0.67, x: 2, y: 24 }, { t: 0.9, x: 26, y: 0 }], ik_far: [{ t: 0, x: -28, y: 2 }, { t: 0.22, x: 2, y: 24 }, { t: 0.45, x: 26, y: 0 }, { t: 0.67, x: 0, y: 0 }, { t: 0.9, x: -28, y: 2 }] } },
  run: { frames: 10, duration: 0.56, loop: true, events: [{ t: 0.14, name: "step" }, { t: 0.42, name: "step" }], tracks: { hip: [{ t: 0, y: -6 }, { t: 0.14, y: 8 }, { t: 0.28, y: -6 }, { t: 0.42, y: 8 }, { t: 0.56, y: -6 }], torso: [{ t: 0, rotation: -16 }, { t: 0.28, rotation: -12 }, { t: 0.56, rotation: -16 }], arm_far_1: [{ t: 0, rotation: -45 }, { t: 0.28, rotation: 42 }, { t: 0.56, rotation: -45 }], ik_near: [{ t: 0, x: 38, y: 4 }, { t: 0.14, x: -6, y: 0 }, { t: 0.28, x: -42, y: 12 }, { t: 0.42, x: 4, y: 42 }, { t: 0.56, x: 38, y: 4 }], ik_far: [{ t: 0, x: -42, y: 12 }, { t: 0.14, x: 4, y: 42 }, { t: 0.28, x: 38, y: 4 }, { t: 0.42, x: -6, y: 0 }, { t: 0.56, x: -42, y: 12 }] } },
  jump: { frames: 6, duration: 1.0, loop: true, events: [{ t: 0.18, name: "jump" }, { t: 0.82, name: "land" }], tracks: { hip: [{ t: 0, y: 0 }, { t: 0.16, y: -18 }, { t: 0.5, y: 68 }, { t: 0.82, y: -14 }, { t: 1.0, y: 0 }], torso: [{ t: 0, rotation: 0 }, { t: 0.16, rotation: -14 }, { t: 0.5, rotation: 8 }, { t: 0.82, rotation: -10 }, { t: 1.0, rotation: 0 }], arm_far_1: [{ t: 0, rotation: 0 }, { t: 0.5, rotation: 55 }, { t: 1.0, rotation: 0 }], ik_near: [{ t: 0, x: 0, y: 0 }, { t: 0.5, x: 18, y: 46 }, { t: 1.0, x: 0, y: 0 }], ik_far: [{ t: 0, x: 0, y: 0 }, { t: 0.5, x: -16, y: 38 }, { t: 1.0, x: 0, y: 0 }] } },
  sit: { frames: 6, duration: 1.8, loop: true, tracks: { hip: [{ t: 0, x: -10, y: -42 }, { t: 0.9, x: -10, y: -45 }, { t: 1.8, x: -10, y: -42 }], torso: [{ t: 0, rotation: 8 }, { t: 0.9, rotation: 5 }, { t: 1.8, rotation: 8 }], ik_near: [{ t: 0, x: 36, y: 0 }, { t: 1.8, x: 36, y: 0 }], ik_far: [{ t: 0, x: 24, y: 0 }, { t: 1.8, x: 24, y: 0 }] } },
  wave: { frames: 8, duration: 1.1, loop: true, events: [{ t: 0.3, name: "wave" }, { t: 0.8, name: "wave" }], tracks: { hip: [{ t: 0, y: 0 }, { t: 0.55, y: -3 }, { t: 1.1, y: 0 }], head: [{ t: 0, rotation: 4 }, { t: 0.55, rotation: 10 }, { t: 1.1, rotation: 4 }], arm_far_1: [{ t: 0, rotation: 132 }, { t: 0.3, rotation: 158 }, { t: 0.6, rotation: 126 }, { t: 0.9, rotation: 156 }, { t: 1.1, rotation: 132 }], arm_far_2: [{ t: 0, rotation: 34 }, { t: 0.3, rotation: 54 }, { t: 0.6, rotation: 24 }, { t: 0.9, rotation: 52 }, { t: 1.1, rotation: 34 }] } }
};
~~~~

## 03jadikancerita-esvege/master-base/rig_engine.js

~~~~js
const DEG2RAD = Math.PI / 180, RAD2DEG = 180 / Math.PI;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const normDeg = (a) => { while (a > 180) a -= 360; while (a < -180) a += 360; return a; };

export class Bone {
  constructor(def, parent = null) {
    this.name = def.name; this.parent = parent; this.children = [];
    if (parent) parent.children.push(this);
    this.setupX = def.x || 0; this.setupY = def.y || 0;
    this.setupRot = def.rotation || 0; this.length = def.length || 0;
    this.inherit = def.inherit || "normal";
    this.setToSetupPose();
    this.a = 1; this.b = 0; this.c = 0; this.d = 1; this.worldX = 0; this.worldY = 0; this.worldAngle = 0;
  }
  setToSetupPose() { this.x = this.setupX; this.y = this.setupY; this.rotation = this.setupRot; this.scaleX = 1; this.scaleY = 1; }
  resetApplied() { this.ax = this.x; this.ay = this.y; this.arotation = this.rotation; this.ascaleX = this.scaleX; this.ascaleY = this.scaleY; }
  updateWorld(sx = 1, sy = 1) {
    const r = this.arotation * DEG2RAD, ca = Math.cos(r), sa = Math.sin(r);
    const la = ca * this.ascaleX, lb = -sa * this.ascaleY, lc = sa * this.ascaleX, ld = ca * this.ascaleY;
    if (!this.parent) {
      this.worldX = this.ax * sx; this.worldY = this.ay * sy;
      this.a = la * sx; this.b = lb * sx; this.c = lc * sy; this.d = ld * sy;
    } else {
      const p = this.parent;
      this.worldX = p.a * this.ax + p.b * this.ay + p.worldX;
      this.worldY = p.c * this.ax + p.d * this.ay + p.worldY;
      if (this.inherit === "noRotationOrReflection") { this.a = this.ascaleX * sx; this.b = 0; this.c = 0; this.d = this.ascaleY * sy; }
      else { this.a = p.a * la + p.b * lc; this.b = p.a * lb + p.b * ld; this.c = p.c * la + p.d * lc; this.d = p.c * lb + p.d * ld; }
    }
    this.worldAngle = Math.atan2(this.c, this.a) * RAD2DEG;
  }
  updateSubtree(sx = 1, sy = 1) { this.updateWorld(sx, sy); for (const ch of this.children) ch.updateSubtree(sx, sy); }
}

export class IkConstraint {
  constructor(name, b1, b2, target, bendDir = 1, mix = 1) { Object.assign(this, { name, b1, b2, target, bendDir, mix }); }
  solve(sx = 1, sy = 1) {
    if (this.mix <= 0) return;
    const px = this.b1.worldX, py = this.b1.worldY, tx = this.target.worldX, ty = this.target.worldY;
    const l1 = this.b1.length * Math.abs(sx), l2 = this.b2.length * Math.abs(sx), dir = this.bendDir * (sx < 0 ? -1 : 1);
    const dx = tx - px, dy = ty - py, dist = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.01);
    const a2 = dir * Math.acos(clamp((dist * dist - l1 * l1 - l2 * l2) / (2 * l1 * l2), -1, 1));
    const a1 = Math.atan2(dy, dx) - Math.atan2(l2 * Math.sin(a2), l1 + l2 * Math.cos(a2));
    const pAngle = this.b1.parent ? this.b1.parent.worldAngle : 0;
    this.b1.arotation += normDeg(normDeg(a1 * RAD2DEG - pAngle) - this.b1.arotation) * this.mix;
    this.b2.arotation += normDeg(normDeg(a2 * RAD2DEG) - this.b2.arotation) * this.mix;
    this.b1.updateSubtree(sx, sy);
  }
}

export class PhysicsConstraint {
  constructor(name, bone, opts = {}) {
    this.name = name; this.bone = bone; this.inertia = opts.inertia ?? 0.65; this.stiffness = opts.stiffness ?? 110;
    this.damping = opts.damping ?? 0.86; this.wind = opts.wind ?? 1; this.gravity = opts.gravity ?? -8;
    this.angleOffset = 0; this.vel = 0; this.lastX = null;
  }
  reset() { this.angleOffset = 0; this.vel = 0; this.lastX = null; }
  solve(dt, windX = 0, sx = 1, sy = 1) {
    const step = clamp(dt, 0.001, 0.05), bx = this.bone.worldX;
    if (this.lastX === null) this.lastX = bx;
    const vx = (bx - this.lastX) / step; this.lastX = bx;
    const acc = (-vx * this.inertia * 0.08 * sx) + (windX * this.wind * 1.4 * sx) + this.gravity - this.angleOffset * this.stiffness;
    this.vel = (this.vel + acc * step) * Math.pow(this.damping, step * 60);
    this.angleOffset = clamp(this.angleOffset + this.vel * step, -42, 42);
    this.bone.arotation += this.angleOffset; this.bone.updateSubtree(sx, sy);
  }
}

export class Skeleton {
  constructor(boneDefs) {
    this.bones = []; this.boneMap = new Map();
    for (const d of boneDefs) { const b = new Bone(d, d.parent ? this.boneMap.get(d.parent) : null); this.bones.push(b); this.boneMap.set(b.name, b); }
    this.iks = []; this.physics = []; this.scaleX = 1; this.scaleY = 1;
  }
  bone(name) { return this.boneMap.get(name); }
  setToSetupPose() { for (const b of this.bones) b.setToSetupPose(); }
  update(dt, windX = 0) {
    for (const b of this.bones) b.resetApplied();
    for (const b of this.bones) b.updateWorld(this.scaleX, this.scaleY);
    for (const ik of this.iks) ik.solve(this.scaleX, this.scaleY);
    for (const ph of this.physics) ph.solve(dt, windX, this.scaleX, this.scaleY);
  }
}

export class AnimationPlayer {
  constructor(skeleton, animations, onEvent = () => {}) {
    this.skeleton = skeleton; this.animations = animations; this.onEvent = onEvent;
    this.current = null; this.time = 0; this.paused = false; this.prevPose = null; this.blendDur = 0.14; this.blendTime = 0;
  }
  play(name) {
    if (!this.animations[name] || this.current === name) return;
    if (this.current) { this.prevPose = new Map(this.skeleton.bones.map(b => [b.name, { x: b.x, y: b.y, rotation: b.rotation }])); this.blendTime = 0; }
    this.current = name; this.time = 0;
  }
  setNormalizedTime(u) { const a = this.animations[this.current]; if (a) { this.time = clamp(u, 0, 0.9999) * a.duration; this.prevPose = null; this.applyAt(this.time); } }
  applyAt(t) {
    const anim = this.animations[this.current]; if (!anim) return;
    this.skeleton.setToSetupPose();
    for (const [bName, keys] of Object.entries(anim.tracks)) {
      const b = this.skeleton.bone(bName); if (!b) continue;
      const p = sampleTrack(keys, t);
      if (p.x !== undefined) b.x += p.x; if (p.y !== undefined) b.y += p.y; if (p.rotation !== undefined) b.rotation += p.rotation;
    }
  }
  update(dt) {
    const anim = this.animations[this.current]; if (!anim) return;
    if (!this.paused) {
      const prevT = this.time; this.time += dt;
      if (anim.events) {
        const tm = this.time % anim.duration, pm = prevT % anim.duration;
        for (const ev of anim.events) if (pm <= tm ? (ev.t >= pm && ev.t < tm) : (ev.t >= pm || ev.t < tm)) this.onEvent(ev.name);
      }
    }
    const t = anim.loop === false ? Math.min(this.time, anim.duration) : (this.time % anim.duration);
    this.applyAt(t);
    if (this.prevPose && this.blendTime < this.blendDur) {
      this.blendTime += dt; const w = clamp(this.blendTime / this.blendDur, 0, 1);
      for (const b of this.skeleton.bones) { const p = this.prevPose.get(b.name); if (!p) continue; b.x = p.x + (b.x - p.x) * w; b.y = p.y + (b.y - p.y) * w; b.rotation = p.rotation + normDeg(b.rotation - p.rotation) * w; }
    }
  }
}

function sampleTrack(keys, t) {
  if (keys.length === 1 || t <= keys[0].t) return keys[0];
  const last = keys[keys.length - 1]; if (t >= last.t) return last;
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t >= a.t && t <= b.t) {
      const u = (t - a.t) / Math.max(0.0001, b.t - a.t), s = u * u * (3 - 2 * u), out = {};
      for (const k of ["x", "y", "rotation"]) if (a[k] !== undefined || b[k] !== undefined) out[k] = (a[k] ?? 0) + ((b[k] ?? 0) - (a[k] ?? 0)) * s;
      return out;
    }
  }
  return last;
}
~~~~

## 03jadikancerita-esvege/master-base/studio_tools.js

~~~~js
export async function detectRepoReference() {
  const candidates = ["./assets/reference/ref.png", "./assets/reference/ref.jpg", "./assets/reference/ref.webp", "./assets/reference/default_ref.svg"];
  for (const url of candidates) {
    try {
      const res = await fetch(url, { method: "HEAD" });
      if (res.ok) return url;
    } catch {}
  }
  return "./assets/reference/default_ref.svg";
}

export function cleanSolidBackground(img) {
  const c = document.createElement("canvas");
  c.width = img.naturalWidth || img.width;
  c.height = img.naturalHeight || img.height;
  const ctx = c.getContext("2d");
  ctx.drawImage(img, 0, 0);
  const id = ctx.getImageData(0, 0, c.width, c.height);
  const d = id.data;
  const br = d[0], bg = d[1], bb = d[2], ba = d[3];
  if (ba > 240) {
    for (let i = 0; i < d.length; i += 4) {
      const dist = Math.hypot(d[i] - br, d[i + 1] - bg, d[i + 2] - bb);
      if (dist < 26) d[i + 3] = 0;
    }
    ctx.putImageData(id, 0, 0);
  }
  return c;
}

export function renderSpriteSheet(opts) {
  const { animName, animations, player, skeleton, renderer, scene, camera, syncMeshes, previewCanvas } = opts;
  const list = animName === "ALL" ? Object.keys(animations) : [animName];
  const cellW = 240, cellH = 300;
  let totalCols = 0;
  for (const name of list) totalCols += animations[name].frames;
  previewCanvas.width = totalCols * cellW;
  previewCanvas.height = cellH;
  const ctx = previewCanvas.getContext("2d");
  ctx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);

  const prevAnim = player.current, prevTime = player.time, prevPaused = player.paused;
  const prevZoom = camera.zoom;
  const origSize = { w: renderer.domElement.width, h: renderer.domElement.height };
  camera.zoom = 1.05; camera.updateProjectionMatrix();
  const meta = { cellW, cellH, animations: {} };
  let col = 0;

  for (const name of list) {
    const count = animations[name].frames;
    meta.animations[name] = { startCol: col, frames: count, fps: Math.round(count / animations[name].duration) };
    player.play(name); player.paused = true;
    for (let i = 0; i < count; i++) {
      player.setNormalizedTime(i / count);
      skeleton.update(1 / 30, 0);
      syncMeshes();
      renderer.render(scene, camera);
      const sx = Math.max(0, (origSize.w - cellW) / 2);
      const sy = Math.max(0, (origSize.h - cellH) / 2);
      ctx.drawImage(renderer.domElement, sx, sy, Math.min(cellW, origSize.w), Math.min(cellH, origSize.h), col * cellW, 0, cellW, cellH);
      col++;
    }
  }
  camera.zoom = prevZoom; camera.updateProjectionMatrix();
  player.play(prevAnim); player.time = prevTime; player.paused = prevPaused;
  return meta;
}
~~~~

## 03jadikancerita-esvege/master-base/style.css

~~~~css
* { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
html, body { width: 100%; height: 100dvh; overflow: hidden; background: #090d16; color: #f1f5f9; font-family: system-ui, -apple-system, sans-serif; }
#app { display: flex; flex-direction: column; width: 100%; height: 100dvh; overflow: hidden; }
#topbar { flex: 0 0 46px; display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 0 10px; background: rgba(15, 23, 42, 0.86); backdrop-filter: blur(12px); border-bottom: 1px solid rgba(148, 163, 184, 0.14); }
.brand, .actions { display: flex; align-items: center; gap: 5px; min-width: 0; }
.dot { width: 7px; height: 7px; border-radius: 50%; background: #22c55e; flex: none; }
.brand strong { font-size: 12px; letter-spacing: 0.6px; color: #f8fafc; white-space: nowrap; }
.pill { font-size: 10px; font-weight: 600; padding: 2px 6px; border-radius: 999px; background: rgba(30, 41, 59, 0.9); border: 1px solid rgba(148, 163, 184, 0.18); color: #94a3b8; white-space: nowrap; }
.pill.gold { color: #fbbf24; }
#viewport { position: relative; flex: 1 1 auto; min-height: 0; overflow: hidden; background: radial-gradient(circle at 50% 42%, #131c31 0%, #090d16 78%); }
#stage { display: block; width: 100%; height: 100%; touch-action: none; }
.float-left { position: absolute; left: 10px; top: 10px; display: flex; gap: 5px; z-index: 4; }
.zoom-bar { position: absolute; right: 10px; top: 10px; display: flex; flex-direction: column; gap: 4px; z-index: 4; }
.glass-btn, .btn, .chip, select { background: rgba(15, 23, 42, 0.82); color: #e2e8f0; border: 1px solid rgba(148, 163, 184, 0.22); border-radius: 8px; font-size: 11px; font-weight: 600; cursor: pointer; white-space: nowrap; transition: 0.15s ease; }
.glass-btn { padding: 5px 8px; backdrop-filter: blur(8px); }
.btn { padding: 6px 9px; display: inline-flex; align-items: center; justify-content: center; }
.btn.accent, .chip.active { background: #f59e0b; color: #090d16; border-color: #fbbf24; }
.empty-card { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(88vw, 320px); background: rgba(15, 23, 42, 0.86); backdrop-filter: blur(14px); border: 1px solid rgba(148, 163, 184, 0.2); border-radius: 16px; padding: 18px 16px; text-align: center; z-index: 3; }
.empty-card.hidden { display: none; }
.empty-card h3 { font-size: 14px; font-weight: 700; color: #f8fafc; margin-bottom: 6px; }
.empty-card p { font-size: 11px; line-height: 1.45; color: #94a3b8; margin-bottom: 14px; }
.empty-actions { display: flex; gap: 8px; justify-content: center; }
#dock { flex: 0 0 auto; background: rgba(15, 23, 42, 0.92); backdrop-filter: blur(12px); border-top: 1px solid rgba(148, 163, 184, 0.14); padding: 8px 10px; display: flex; flex-direction: column; gap: 6px; }
.anim-grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 4px; }
.anim-grid .chip { padding: 6px 2px; text-align: center; font-size: 10px; }
.tool-row { display: flex; align-items: center; gap: 4px; width: 100%; }
.tool-row .chip { padding: 5px 7px; flex: none; }
.wind-box { display: flex; align-items: center; gap: 4px; flex: 1 1 auto; min-width: 0; font-size: 10px; color: #94a3b8; justify-content: flex-end; }
.wind-box input { width: 100%; max-width: 68px; min-width: 38px; accent-color: #f59e0b; }
.modal { margin: auto; width: min(94vw, 440px); max-height: 84dvh; background: #0f172a; color: #f8fafc; border: 1px solid rgba(148, 163, 184, 0.24); border-radius: 16px; padding: 14px; overflow: hidden; }
.modal::backdrop { background: rgba(2, 6, 23, 0.78); backdrop-filter: blur(4px); }
.modal-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; font-size: 13px; }
.hint { font-size: 11px; color: #94a3b8; margin-bottom: 10px; line-height: 1.4; }
.parts-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px; max-height: 58dvh; overflow-y: auto; }
.part-card { background: #1e293b; border: 1px solid rgba(148, 163, 184, 0.16); border-radius: 10px; padding: 7px 9px; display: flex; justify-content: space-between; align-items: center; gap: 6px; font-size: 11px; }
.exp-controls { display: flex; gap: 6px; margin-bottom: 8px; }
.exp-controls select { flex: 1; padding: 6px 8px; min-width: 0; }
.preview-wrap { background: #090d16; border: 1px solid rgba(148, 163, 184, 0.18); border-radius: 10px; padding: 8px; max-height: 44dvh; overflow: auto; text-align: center; margin-bottom: 8px; }
.preview-wrap.dual { display: flex; gap: 8px; justify-content: center; }
.preview-wrap.dual canvas { max-width: 47%; border: 1px solid #1e293b; border-radius: 6px; }
#sheet-preview { max-width: 100%; height: auto; image-rendering: pixelated; }
~~~~

## 03jadikancerita-esvege/master-base/vectorizer.js

~~~~js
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
python3 - << 'PY_CHECK'
import pathlib
app = pathlib.Path("master-base/app.js").read_text(encoding="utf-8")
html = pathlib.Path("index.html").read_text(encoding="utf-8")
assert "buildPartCanvas" not in app, "Karakter primitif masih dipanggil di app.js"
assert "empty-stage" in html and "empty-stage" in app, "Empty-stage card belum terhubung"
print("[UI_PREFLIGHT_OK] zero-primitive=true minimal-ui=true")
PY_CHECK
~~~~

## 03jadikancerita-esvege/scripts/test_vectorizer.mjs

~~~~mjs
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
~~~~
