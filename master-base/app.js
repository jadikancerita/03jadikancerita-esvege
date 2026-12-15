import * as THREE from "https://unpkg.com/three@0.170.0/build/three.module.js";
import { Skeleton, IkConstraint, PhysicsConstraint, AnimationPlayer } from "./rig_engine.js";
import { BONE_DEFS, SLOTS, ANIMATIONS, buildPartCanvas } from "./character_data.js";

const canvas = document.getElementById("stage");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

const scene = new THREE.Scene();
const viewH = 380;
const camera = new THREE.OrthographicCamera(-200, 200, viewH * 0.78, -viewH * 0.22, -10, 10);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(1400, 4),
  new THREE.MeshBasicMaterial({ color: 0x334155 })
);
ground.position.set(0, -2, -1);
scene.add(ground);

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
function getTexture(artKey, w, h) {
  const id = `${artKey}_${w}_${h}`;
  if (!texCache.has(id)) {
    const tex = new THREE.CanvasTexture(buildPartCanvas(artKey, w, h));
    tex.colorSpace = THREE.SRGBColorSpace;
    texCache.set(id, tex);
  }
  return texCache.get(id);
}

const slotMeshes = new Map();
for (const s of SLOTS) {
  const geo = new THREE.PlaneGeometry(s.w, s.h);
  geo.translate((0.5 - s.px) * s.w, (0.5 - s.py) * s.h, 0);
  const mat = new THREE.MeshBasicMaterial({
    map: getTexture(s.art, s.w, s.h),
    transparent: true, alphaTest: 0.02, side: THREE.DoubleSide
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.z = s.z;
  scene.add(mesh);
  slotMeshes.set(s.name, { slot: s, mesh });
}

const boneLines = new THREE.LineSegments(
  new THREE.BufferGeometry(),
  new THREE.LineBasicMaterial({ color: 0x38bdf8, depthTest: false })
);
boneLines.position.z = 2;
scene.add(boneLines);

const eventPill = document.getElementById("event-pill");
let evTimer = 0;
const player = new AnimationPlayer(skeleton, ANIMATIONS, (evName) => {
  eventPill.textContent = `EVENT: ${evName}`;
  eventPill.classList.add("flash");
  clearTimeout(evTimer);
  evTimer = setTimeout(() => eventPill.classList.remove("flash"), 180);
});
player.play("idle");

const animButtons = document.getElementById("anim-buttons");
for (const name of Object.keys(ANIMATIONS)) {
  const btn = document.createElement("button");
  btn.textContent = name.toUpperCase();
  if (name === "idle") btn.classList.add("active");
  btn.onclick = () => {
    player.play(name);
    for (const b of animButtons.querySelectorAll("button")) b.classList.remove("active");
    btn.classList.add("active");
  };
  animButtons.appendChild(btn);
}

let umbrellaState = "open";
document.getElementById("btn-umbrella").onclick = (e) => {
  const order = ["open", "closed", "hidden"];
  umbrellaState = order[(order.indexOf(umbrellaState) + 1) % order.length];
  const shaft = slotMeshes.get("umbrella_shaft").mesh;
  const canopy = slotMeshes.get("umbrella_canopy");
  shaft.visible = umbrellaState !== "hidden";
  canopy.mesh.visible = umbrellaState !== "hidden";
  if (umbrellaState === "open") {
    canopy.mesh.material.map = getTexture("umbrella_open", 148, 58);
    e.target.textContent = "Payung: Terbuka";
  } else if (umbrellaState === "closed") {
    canopy.mesh.material.map = getTexture("umbrella_closed", 148, 58);
    e.target.textContent = "Payung: Tertutup";
  } else {
    e.target.textContent = "Payung: Lepas";
  }
};

let exprMode = "normal";
document.getElementById("btn-expr").onclick = (e) => {
  exprMode = exprMode === "normal" ? "smile" : "normal";
  e.target.textContent = `Ekspresi: ${exprMode === "normal" ? "Normal" : "Senyum"}`;
};

document.getElementById("btn-flip").onclick = (e) => {
  skeleton.scaleX *= -1;
  e.target.textContent = `Hadap: ${skeleton.scaleX > 0 ? "Kanan" : "Kiri"}`;
};

let showBones = true;
document.getElementById("btn-bones").onclick = (e) => {
  showBones = !showBones;
  boneLines.visible = showBones;
  e.target.classList.toggle("active", showBones);
  e.target.textContent = `Tulang & IK: ${showBones ? "ON" : "OFF"}`;
};

let windX = 4;
const windSlider = document.getElementById("wind-slider");
const windVal = document.getElementById("wind-val");
windSlider.oninput = () => { windX = Number(windSlider.value); windVal.textContent = String(windX); };

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h);
  const halfW = (viewH * (w / Math.max(1, h))) / 2;
  camera.left = -halfW; camera.right = halfW;
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize);
resize();

let lastNow = performance.now(), blinkTimer = 0;
function tick(now) {
  const dt = Math.min(0.05, (now - lastNow) / 1000);
  lastNow = now;
  blinkTimer = (blinkTimer + dt) % 3.4;
  const headSlot = slotMeshes.get("head");
  const art = blinkTimer > 3.22 ? "head_blink" : (exprMode === "smile" ? "head_smile" : "head_normal");
  headSlot.mesh.material.map = getTexture(art, headSlot.slot.w, headSlot.slot.h);

  player.update(dt);
  skeleton.update(dt, windX);

  for (const { slot, mesh } of slotMeshes.values()) {
    const b = skeleton.bone(slot.bone);
    if (!b) continue;
    mesh.position.x = b.worldX;
    mesh.position.y = b.worldY;
    const flipSign = skeleton.scaleX < 0 ? -1 : 1;
    mesh.scale.x = flipSign;
    mesh.rotation.z = ((b.worldAngle - 90) * Math.PI / 180) + (flipSign < 0 ? Math.PI : 0);
  }

  if (showBones) {
    const pts = [];
    for (const b of skeleton.bones) {
      if (b.length <= 0) continue;
      const rad = b.worldAngle * Math.PI / 180;
      pts.push(b.worldX, b.worldY, 0, b.worldX + Math.cos(rad) * b.length, b.worldY + Math.sin(rad) * b.length, 0);
    }
    boneLines.geometry.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  }
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
