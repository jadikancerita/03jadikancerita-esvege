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
