import * as THREE from "https://unpkg.com/three@0.170.0/build/three.module.js";
import { Skeleton, IkConstraint, PhysicsConstraint, AnimationPlayer } from "./rig_engine.js";
import { BONE_DEFS, PART_GROUPS, SLOTS, ANIMATIONS, buildPartCanvas } from "./character_data.js";
import { detectRepoReference, cleanSolidBackground, renderSpriteSheet } from "./studio_tools.js";
import { vectorizeAndVerifyBrowser } from "./vectorizer.js";

const viewport = document.getElementById("viewport");
const canvas = document.getElementById("stage");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

const scene = new THREE.Scene();
const viewH = 380;
const camera = new THREE.OrthographicCamera(-200, 200, viewH * 0.80, -viewH * 0.20, -10, 10);

const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 3), new THREE.MeshBasicMaterial({ color: 0x334155 }));
ground.position.set(0, -1.5, -2); scene.add(ground);

const refMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false });
const refPlane = new THREE.Mesh(new THREE.PlaneGeometry(190, 270), refMat);
refPlane.position.set(-145, 138, -1.5); scene.add(refPlane);

function applyReferenceTexture(imgOrUrl) {
  const applyImg = (img) => {
    const tex = new THREE.Texture(img); tex.colorSpace = THREE.SRGBColorSpace; tex.needsUpdate = true;
    const ratio = (img.naturalWidth || img.width || 190) / Math.max(1, img.naturalHeight || img.height || 270);
    refPlane.geometry.dispose(); refPlane.geometry = new THREE.PlaneGeometry(265 * ratio, 265);
    refMat.map = tex; refMat.needsUpdate = true;
  };
  if (typeof imgOrUrl === "string") { const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => applyImg(im); im.src = imgOrUrl; }
  else applyImg(imgOrUrl);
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

const texCache = new Map();
const customGroupTex = new Map();
function getTexture(artKey, w, h, group) {
  if (group && customGroupTex.has(group)) return customGroupTex.get(group);
  const id = `${artKey}_${w}_${h}`;
  if (!texCache.has(id)) { const tex = new THREE.CanvasTexture(buildPartCanvas(artKey, w, h)); tex.colorSpace = THREE.SRGBColorSpace; texCache.set(id, tex); }
  return texCache.get(id);
}

const slotMeshes = new Map();
for (const s of SLOTS) {
  const geo = new THREE.PlaneGeometry(s.w, s.h); geo.translate((0.5 - s.px) * s.w, (0.5 - s.py) * s.h, 0);
  const mat = new THREE.MeshBasicMaterial({ map: getTexture(s.art, s.w, s.h, s.group), transparent: true, alphaTest: 0.02, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat); mesh.position.z = s.z; scene.add(mesh);
  slotMeshes.set(s.name, { slot: s, mesh });
}

const boneLines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x38bdf8, depthTest: false }));
boneLines.position.z = 2; scene.add(boneLines);

const eventPill = document.getElementById("event-pill"), frameInfo = document.getElementById("frame-info");
const player = new AnimationPlayer(skeleton, ANIMATIONS, (ev) => { eventPill.textContent = ev; });
player.play("idle");

const animButtons = document.getElementById("anim-buttons"), expSelect = document.getElementById("exp-anim");
expSelect.innerHTML = `<option value="ALL">Semua Siklus (Master Sheet)</option>` + Object.entries(ANIMATIONS).map(([k, v]) => `<option value="${k}">${k.toUpperCase()} (${v.frames} frame)</option>`).join("");
for (const [name, cfg] of Object.entries(ANIMATIONS)) {
  const btn = document.createElement("button"); btn.className = "chip" + (name === "idle" ? " active" : "");
  btn.textContent = `${name.toUpperCase()} (${cfg.frames})`;
  btn.onclick = () => { player.play(name); animButtons.querySelectorAll("button").forEach(b => b.classList.remove("active")); btn.classList.add("active"); };
  animButtons.appendChild(btn);
}

const btnPlay = document.getElementById("btn-play");
btnPlay.onclick = () => { player.paused = !player.paused; btnPlay.textContent = player.paused ? "Play" : "Pause"; btnPlay.classList.toggle("active", !player.paused); };
const stepAnim = (dir) => { player.paused = true; btnPlay.textContent = "Play"; btnPlay.classList.remove("active"); const a = ANIMATIONS[player.current]; const cur = Math.round(((player.time % a.duration) / a.duration) * a.frames); player.setNormalizedTime(((cur + dir + a.frames) % a.frames) / a.frames); };
document.getElementById("btn-prev").onclick = () => stepAnim(-1);
document.getElementById("btn-next").onclick = () => stepAnim(1);

let refMode = "side";
document.getElementById("btn-ref-mode").onclick = (e) => {
  refMode = refMode === "side" ? "overlay" : refMode === "overlay" ? "off" : "side";
  refPlane.visible = refMode !== "off"; refPlane.position.x = refMode === "side" ? -145 : 0; refMat.opacity = refMode === "side" ? 0.9 : 0.35;
  e.target.textContent = `Ref: ${refMode === "side" ? "Samping" : refMode === "overlay" ? "Tumpuk" : "Off"}`;
};
document.getElementById("file-ref").onchange = (e) => { const file = e.target.files?.[0]; if (!file) return; const im = new Image(); im.onload = () => applyReferenceTexture(im); im.src = URL.createObjectURL(file); };

let umb = "open";
document.getElementById("btn-umbrella").onclick = (e) => {
  umb = umb === "open" ? "closed" : umb === "closed" ? "off" : "open";
  const show = umb !== "off"; slotMeshes.get("umbrella_shaft").mesh.visible = show; slotMeshes.get("umbrella_canopy").mesh.visible = show;
  if (show) slotMeshes.get("umbrella_canopy").mesh.material.map = getTexture(umb === "open" ? "umbrella_open" : "umbrella_closed", 148, 58, "umbrella");
  e.target.textContent = `Payung: ${umb === "open" ? "Buka" : umb === "closed" ? "Tutup" : "Lepas"}`;
};
document.getElementById("btn-flip").onclick = (e) => { skeleton.scaleX *= -1; e.target.textContent = skeleton.scaleX > 0 ? "Kanan" : "Kiri"; };
let showBones = true;
document.getElementById("btn-bones").onclick = (e) => { showBones = !showBones; boneLines.visible = showBones; e.target.classList.toggle("active", showBones); };
let windX = 4; document.getElementById("wind-slider").oninput = (e) => { windX = Number(e.target.value); };

const modalParts = document.getElementById("modal-parts"), partsList = document.getElementById("parts-list");
for (const g of PART_GROUPS) {
  const card = document.createElement("div"); card.className = "part-card";
  card.innerHTML = `<span>${g.label}</span><label class="btn">Pilih<input type="file" accept="image/*" hidden /></label>`;
  card.querySelector("input").onchange = (e) => { const file = e.target.files?.[0]; if (!file) return; const im = new Image(); im.onload = () => { const clean = cleanSolidBackground(im); const tex = new THREE.CanvasTexture(clean); tex.colorSpace = THREE.SRGBColorSpace; customGroupTex.set(g.id, tex); for (const sn of g.slots) slotMeshes.get(sn).mesh.material.map = tex; }; im.src = URL.createObjectURL(file); };
  partsList.appendChild(card);
}
document.getElementById("btn-parts").onclick = () => modalParts.showModal();
document.getElementById("close-parts").onclick = () => modalParts.close();
const modalVec = document.getElementById("modal-vectorize"), vecSlotSel = document.getElementById("vec-target-slot");
vecSlotSel.innerHTML = PART_GROUPS.map(g => `<option value="${g.id}">${g.label}</option>`).join("");
let lastVecRes = null, lastVecImg = null;
async function runVectorVerify() {
  if (!lastVecImg) return;
  const mode = document.getElementById("vec-mode").value, colors = Number(document.getElementById("vec-colors").value);
  const res = await vectorizeAndVerifyBrowser(lastVecImg, { mode, colors });
  lastVecRes = res;
  for (const [id, srcC] of [["vec-src-pv", res.srcCanvas], ["vec-out-pv", res.outCanvas]]) {
    const pv = document.getElementById(id); pv.width = srcC.width; pv.height = srcC.height; pv.getContext("2d").drawImage(srcC, 0, 0);
  }
  const m = res.metrics, psnrTxt = Number.isFinite(m.psnr) ? `${m.psnr.toFixed(2)}dB` : "∞";
  document.getElementById("vec-metrics").textContent = `[${m.pass ? "LOLOS" : "PERIKSA"}] exact=${(m.exactRatio * 100).toFixed(2)}% | maxDiff=${m.maxChannelDiff} | PSNR=${psnrTxt} | SSIM=${m.ssim.toFixed(4)} | ΔE=${m.meanDeltaE.toFixed(3)} | shapes=${res.shapes} (${res.svg.length}B)`;
  document.getElementById("btn-vec-apply").disabled = false;
  document.getElementById("btn-vec-dl").disabled = false;
}
document.getElementById("btn-vectorize").onclick = () => modalVec.showModal();
document.getElementById("close-vectorize").onclick = () => modalVec.close();
document.getElementById("vec-mode").onchange = runVectorVerify;
document.getElementById("vec-colors").onchange = runVectorVerify;
document.getElementById("vec-file").onchange = (e) => {
  const f = e.target.files?.[0]; if (!f) return;
  const im = new Image(); im.onload = () => { lastVecImg = im; runVectorVerify(); }; im.src = URL.createObjectURL(f);
};
document.getElementById("btn-vec-apply").onclick = () => {
  if (!lastVecRes) return;
  const gid = vecSlotSel.value, grp = PART_GROUPS.find(g => g.id === gid);
  const tex = new THREE.CanvasTexture(lastVecRes.outCanvas); tex.colorSpace = THREE.SRGBColorSpace;
  customGroupTex.set(gid, tex);
  if (grp) for (const sn of grp.slots) slotMeshes.get(sn).mesh.material.map = tex;
  modalVec.close();
};
document.getElementById("btn-vec-dl").onclick = () => {
  if (!lastVecRes) return;
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([lastVecRes.svg], { type: "image/svg+xml" })); a.download = `esvege_${vecSlotSel.value}_${lastVecRes.mode}.svg`; a.click();
};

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

function resize() {
  const w = viewport.clientWidth || window.innerWidth, h = viewport.clientHeight || window.innerHeight;
  renderer.setSize(w, h); const halfW = (viewH * (w / Math.max(1, h))) / 2;
  camera.left = -halfW; camera.right = halfW; camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize); resize();

function syncMeshes() {
  for (const { slot, mesh } of slotMeshes.values()) {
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
  if (a) { const f = (Math.floor(((player.time % a.duration) / a.duration) * a.frames) % a.frames) + 1; frameInfo.textContent = `F: ${String(f).padStart(2, "0")}/${String(a.frames).padStart(2, "0")}`; }
  renderer.render(scene, camera); requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
