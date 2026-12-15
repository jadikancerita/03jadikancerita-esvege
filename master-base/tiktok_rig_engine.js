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
    const w = this.solve(), s = this.scale, f = this.facing;
    ctx.imageSmoothingEnabled = false;
    const drawFitted = (id, x, y, rot, targetH, ox = 0.5, oy = 0.14) => {
      const im = sprites[id]; if (!im || !im.height) return;
      const k = (targetH * s) / im.height, dw = im.width * k, dh = targetH * s;
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot * f); ctx.scale(f, 1);
      ctx.drawImage(im, -dw * ox, -dh * oy, dw, dh);
      ctx.restore();
    };
    drawFitted("A03", w.shX - 6 * f, w.shY, w.armL.a1, 74, 0.5, 0.14);
    drawFitted("A04", w.armL.ex - 6 * f, w.armL.ey, w.armL.a2, 74, 0.5, 0.14);
    drawFitted("L03", w.pelvis.x - 5 * f, w.pelvis.y + 6 * s, w.ikL.a1 - Math.PI / 2, 108, 0.5, 0.12);
    drawFitted("L04", w.ikL.bx, w.ikL.by, w.ikL.a2 - Math.PI / 2, 104, 0.5, 0.12);
    drawFitted("F02", w.ikL.tx, w.ikL.ty + w.footH * 0.45, 0, 30, 0.36, 0.5);
    drawFitted("L01", w.pelvis.x + 5 * f, w.pelvis.y + 6 * s, w.ikR.a1 - Math.PI / 2, 108, 0.5, 0.12);
    drawFitted("L02", w.ikR.bx, w.ikR.by, w.ikR.a2 - Math.PI / 2, 104, 0.5, 0.12);
    drawFitted("F01", w.ikR.tx, w.ikR.ty + w.footH * 0.45, 0, 30, 0.36, 0.5);
    const sarung = sprites["C01"];
    if (sarung && sarung.height) {
      const baseH = 98 * s, baseW = sarung.width * (baseH / sarung.height);
      const spread = Math.abs(w.ikL.tx - w.ikR.tx) * 0.38;
      const strips = 6, sw = baseW + spread, sh = baseH / strips;
      for (let i = 0; i < strips; i++) {
        const t = i / strips, curW = baseW * (1 - t) + sw * t;
        ctx.drawImage(sarung, 0, (sarung.height / strips) * i, sarung.width, sarung.height / strips,
          w.pelvis.x - curW * 0.5, w.pelvis.y - 6 * s + i * sh, curW, sh + 1);
      }
    }
    drawFitted("B01", w.torso.x, w.torso.y - 4 * s, w.torso.rot, 146, 0.5, 0.04);
    drawFitted("H02", w.head.x, w.head.y + 6 * s, w.head.rot, 114, 0.43, 0.88);
    drawFitted(this.blink ? "H04" : "H03", w.head.x + 18 * s * f, w.head.y - 46 * s, w.head.rot, 12, 0.5, 0.5);
    drawFitted("H01", w.peci.x, w.peci.y, w.peci.rot, 54, 0.46, 0.68);
    drawFitted("A01", w.shX + 4 * f, w.shY, w.armR.a1, 74, 0.5, 0.14);
    drawFitted("A02", w.armR.ex + 4 * f, w.armR.ey, w.armR.a2, 74, 0.5, 0.14);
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
