import { SAFE_AREA, STAGE_W, STAGE_H, TikTokCharacterRig } from "./tiktok_rig_engine.js";
import { SEGMENTS, TikTokTimeline } from "./tiktok_timeline.js";
import { sliceSheetInBrowser, recordCleanCanvas } from "./sheet_slicer_ui.js";

const canvas = document.getElementById("stage"), ctx = canvas.getContext("2d");
const rig = new TikTokCharacterRig(), tl = new TikTokTimeline(rig);
const sprites = {}, bgs = {};
let showSafe = true, showDebug = true, layerMode = "all", cleanRecording = false, sheetImg = null, moduleLayout = null;

const PART_IDS = ["H01","H02","N01","H04","B01","C01","A01","A02","A03","A04","A05","A06","L01","L02","L03","L04","F01","F02"];
for (const id of PART_IDS) {
  const im = new Image();
  im.onerror = () => console.error(`Modul karakter gagal dimuat: ${id}`);
  im.src = `./assets/parts/asli/${id}.svg`;
  sprites[id] = im;
}
fetch("./assets/rig/asli-modules.json")
  .then(response => {
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  })
  .then(manifest => {
    if (!Array.isArray(manifest.parts) || manifest.parts.length !== PART_IDS.length) {
      throw new Error(`Manifest harus berisi ${PART_IDS.length} modul`);
    }
    const missing = PART_IDS.filter(id => !manifest.parts.some(part => part.id === id && Array.isArray(part.trim) && part.trim.length === 4));
    if (missing.length) throw new Error(`Metadata modul tidak lengkap: ${missing.join(", ")}`);
    moduleLayout = manifest.parts;
  })
  .catch(error => console.error("Manifest modul karakter gagal dimuat:", error));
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
  if (layerMode !== "bg") rig.draw(ctx, sprites, { showDebug: showDebug && !cleanRecording, moduleLayout });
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
