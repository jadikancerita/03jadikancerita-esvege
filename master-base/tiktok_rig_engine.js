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
    const refH = sprites["B01"]?.naturalHeight || sprites["B01"]?.height || 72;
    const w = this.solve(), s = this.scale * (72 / Math.max(24, refH)), f = this.facing;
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
