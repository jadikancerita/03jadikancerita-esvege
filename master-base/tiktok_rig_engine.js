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
    this.scale = 1.0;
    this.facing = 1;
    this.blink = false;
    this.pose = {
      pelvisY: -205, torsoRot: 0, headRot: 0, peciRot: 0,
      armLRot: 0.14, elbowLRot: -0.22, armRRot: -0.14, elbowRRot: -0.22,
      armIKMixL: 0, armIKMixR: 0, armTargetL: [520, 1205], armTargetR: [540, 1205],
      footTargetL: [436, GROUND_Y], footTargetR: [486, GROUND_Y],
      footLockL: true, footLockR: true
    };
    this.world = {};
    this.audit = { groundPenetration: 0, ikFlips: 0, safeAreaOut: 0 };
  }

  solve() {
    const p = this.pose, s = this.scale, f = this.facing;
    const pelvis = { x: this.x, y: this.y + p.pelvisY };
    const torsoH = 128 * s, neckH = 8 * s, footH = 22 * s;
    const tx = pelvis.x + Math.sin(p.torsoRot) * torsoH * f;
    const ty = pelvis.y - Math.cos(p.torsoRot) * torsoH;
    const head = { x: tx + Math.sin(p.headRot) * neckH * f, y: ty - Math.cos(p.headRot) * neckH, rot: p.headRot };
    const peci = { x: head.x - Math.sin(p.headRot) * 86 * s * f, y: head.y - Math.cos(p.headRot) * 86 * s, rot: p.headRot + p.peciRot };

    const thighL = 96 * s, shinL = 96 * s;
    const flY = Math.min(GROUND_Y, p.footTargetL[1]) - footH;
    const frY = Math.min(GROUND_Y, p.footTargetR[1]) - footH;
    if (p.footTargetL[1] > GROUND_Y + 0.5 || p.footTargetR[1] > GROUND_Y + 0.5) this.audit.groundPenetration++;
    const ikL = solveTwoBoneIK(pelvis.x - 6 * f, pelvis.y + 8 * s, thighL, shinL, p.footTargetL[0], flY, f);
    const ikR = solveTwoBoneIK(pelvis.x + 6 * f, pelvis.y + 8 * s, thighL, shinL, p.footTargetR[0], frY, f);
    if (ikL.flipped || ikR.flipped) this.audit.ikFlips++;

    const shX = tx - 4 * s * f, shY = ty + 20 * s, uArm = 64 * s, fArm = 64 * s;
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
    this.world = { pelvis, torso: { x: tx, y: ty, rot: p.torsoRot }, head, peci, ikL, ikR, armL, armR, shX, shY, footH };
    const topY = peci.y - 38 * s, minX = pelvis.x - 95 * s, maxX = pelvis.x + 95 * s;
    if (minX < SAFE_AREA.left || maxX > SAFE_AREA.right || topY < SAFE_AREA.top || Math.max(flY + footH, frY + footH) > GROUND_Y + 1) {
      this.audit.safeAreaOut++;
    }
    return this.world;
  }

  draw(ctx, sprites, opts = {}) {
    const w = this.solve(), s = this.scale, f = this.facing, layout = opts.moduleLayout;
    if (!Array.isArray(layout)) return;
    ctx.imageSmoothingEnabled = false;
    const sourceScale = 0.38 * s;
    const sourceBaseY = GROUND_Y + (this.pose.pelvisY + 205);
    const rotations = new Map([
      ["H01", { pivot: [1020, 790], angle: this.pose.headRot + this.pose.peciRot }],
      ["H02", { pivot: [1020, 790], angle: this.pose.headRot }],
      ["N01", { pivot: [1020, 790], angle: this.pose.headRot }],
      ["H04", { pivot: [1020, 1400], angle: this.pose.torsoRot }],
      ["B01", { pivot: [1020, 1400], angle: this.pose.torsoRot }],
      ["C01", { pivot: [1020, 1400], angle: this.pose.torsoRot }],
      ["A01", { pivot: [920, 1130], angle: this.pose.armLRot }],
      ["A02", { pivot: [920, 1300], angle: this.pose.armLRot + this.pose.elbowLRot }],
      ["A03", { pivot: [960, 1410], angle: this.pose.armLRot + this.pose.elbowLRot }],
      ["A04", { pivot: [1128, 1130], angle: -this.pose.armRRot }],
      ["A05", { pivot: [1128, 1300], angle: -(this.pose.armRRot + this.pose.elbowRRot) }],
      ["A06", { pivot: [1088, 1410], angle: -(this.pose.armRRot + this.pose.elbowRRot) }]
    ]);

    ctx.save();
    ctx.translate(this.x, 0);
    ctx.scale(f, 1);
    ctx.translate(-this.x, 0);
    for (const part of [...layout].sort((a, b) => a.z - b.z)) {
      const im = sprites[part.id];
      if (!im?.complete || !im.naturalWidth || !Array.isArray(part.trim)) continue;
      const [left, top, right, bottom] = part.trim;
      const mirroredLeft = part.mirror ? 2048 - right : left;
      const mirroredRight = part.mirror ? 2048 - left : right;
      const position = rotations.get(part.id) || { pivot: [1024, 1984], angle: 0 };
      const [pivotX, pivotY] = position.pivot;
      ctx.save();
      ctx.translate(this.x + (pivotX - 1024) * sourceScale, sourceBaseY + (pivotY - 1984) * sourceScale);
      ctx.rotate(position.angle * f);
      ctx.drawImage(im, (mirroredLeft - pivotX) * sourceScale, (top - pivotY) * sourceScale,
        (mirroredRight - mirroredLeft) * sourceScale, (bottom - top) * sourceScale);
      ctx.restore();
    }
    ctx.restore();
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
