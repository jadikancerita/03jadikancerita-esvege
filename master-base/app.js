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
