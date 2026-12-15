const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const normDeg = (a) => { while (a > 180) a -= 360; while (a < -180) a += 360; return a; };

export class Bone {
  constructor(def, parent = null) {
    this.name = def.name;
    this.parent = parent;
    this.children = [];
    if (parent) parent.children.push(this);
    this.setupX = def.x || 0;
    this.setupY = def.y || 0;
    this.setupRot = def.rotation || 0;
    this.length = def.length || 0;
    this.inherit = def.inherit || "normal";
    this.setToSetupPose();
    this.a = 1; this.b = 0; this.c = 0; this.d = 1;
    this.worldX = 0; this.worldY = 0; this.worldAngle = 0;
  }
  setToSetupPose() {
    this.x = this.setupX; this.y = this.setupY;
    this.rotation = this.setupRot;
    this.scaleX = 1; this.scaleY = 1;
  }
  resetApplied() {
    this.ax = this.x; this.ay = this.y;
    this.arotation = this.rotation;
    this.ascaleX = this.scaleX; this.ascaleY = this.scaleY;
  }
  updateWorld(skScaleX = 1, skScaleY = 1) {
    const rad = this.arotation * DEG2RAD;
    const ca = Math.cos(rad), sa = Math.sin(rad);
    const la = ca * this.ascaleX, lb = -sa * this.ascaleY;
    const lc = sa * this.ascaleX, ld = ca * this.ascaleY;
    if (!this.parent) {
      this.worldX = this.ax * skScaleX; this.worldY = this.ay * skScaleY;
      this.a = la * skScaleX; this.b = lb * skScaleX;
      this.c = lc * skScaleY; this.d = ld * skScaleY;
    } else {
      const p = this.parent;
      this.worldX = p.a * this.ax + p.b * this.ay + p.worldX;
      this.worldY = p.c * this.ax + p.d * this.ay + p.worldY;
      if (this.inherit === "noRotationOrReflection") {
        this.a = this.ascaleX * skScaleX; this.b = 0;
        this.c = 0; this.d = this.ascaleY * skScaleY;
      } else {
        this.a = p.a * la + p.b * lc; this.b = p.a * lb + p.b * ld;
        this.c = p.c * la + p.d * lc; this.d = p.c * lb + p.d * ld;
      }
    }
    this.worldAngle = Math.atan2(this.c, this.a) * RAD2DEG;
  }
  updateSubtree(skScaleX = 1, skScaleY = 1) {
    this.updateWorld(skScaleX, skScaleY);
    for (const ch of this.children) ch.updateSubtree(skScaleX, skScaleY);
  }
}

export class IkConstraint {
  constructor(name, b1, b2, target, bendDir = 1, mix = 1) {
    this.name = name; this.b1 = b1; this.b2 = b2;
    this.target = target; this.bendDir = bendDir; this.mix = mix;
  }
  solve(skScaleX = 1, skScaleY = 1) {
    if (this.mix <= 0) return;
    const px = this.b1.worldX, py = this.b1.worldY;
    const tx = this.target.worldX, ty = this.target.worldY;
    const l1 = this.b1.length * Math.abs(skScaleX);
    const l2 = this.b2.length * Math.abs(skScaleX);
    const dir = this.bendDir * (skScaleX < 0 ? -1 : 1);
    const dx = tx - px, dy = ty - py;
    const minD = Math.abs(l1 - l2) + 0.01, maxD = l1 + l2 - 0.01;
    const dist = clamp(Math.hypot(dx, dy), minD, maxD);
    const cosA2 = clamp((dist * dist - l1 * l1 - l2 * l2) / (2 * l1 * l2), -1, 1);
    const a2 = dir * Math.acos(cosA2);
    const a1 = Math.atan2(dy, dx) - Math.atan2(l2 * Math.sin(a2), l1 + l2 * Math.cos(a2));
    const pAngle = this.b1.parent ? this.b1.parent.worldAngle : 0;
    const targetRot1 = normDeg(a1 * RAD2DEG - pAngle);
    const targetRot2 = normDeg(a2 * RAD2DEG);
    this.b1.arotation += normDeg(targetRot1 - this.b1.arotation) * this.mix;
    this.b2.arotation += normDeg(targetRot2 - this.b2.arotation) * this.mix;
    this.b1.updateSubtree(skScaleX, skScaleY);
  }
}

export class PhysicsConstraint {
  constructor(name, bone, opts = {}) {
    this.name = name; this.bone = bone;
    this.inertia = opts.inertia ?? 0.65;
    this.stiffness = opts.stiffness ?? 110;
    this.damping = opts.damping ?? 0.86;
    this.wind = opts.wind ?? 1.0;
    this.gravity = opts.gravity ?? -8.0;
    this.angleOffset = 0; this.vel = 0;
    this.lastX = null; this.lastY = null;
  }
  reset() { this.angleOffset = 0; this.vel = 0; this.lastX = null; this.lastY = null; }
  solve(dt, windX = 0, skScaleX = 1, skScaleY = 1) {
    const step = clamp(dt, 0.001, 0.05);
    const bx = this.bone.worldX, by = this.bone.worldY;
    if (this.lastX === null) { this.lastX = bx; this.lastY = by; }
    const vx = (bx - this.lastX) / step;
    this.lastX = bx; this.lastY = by;
    const torque = (-vx * this.inertia * 0.08 * skScaleX) + (windX * this.wind * 1.4 * skScaleX) + this.gravity;
    const acc = torque - this.angleOffset * this.stiffness;
    this.vel = (this.vel + acc * step) * Math.pow(this.damping, step * 60);
    this.angleOffset = clamp(this.angleOffset + this.vel * step, -42, 42);
    this.bone.arotation += this.angleOffset;
    this.bone.updateSubtree(skScaleX, skScaleY);
  }
}

export class Skeleton {
  constructor(boneDefs) {
    this.bones = []; this.boneMap = new Map();
    for (const def of boneDefs) {
      const parent = def.parent ? this.boneMap.get(def.parent) : null;
      const b = new Bone(def, parent);
      this.bones.push(b); this.boneMap.set(b.name, b);
    }
    this.iks = []; this.physics = [];
    this.scaleX = 1; this.scaleY = 1;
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
    this.skeleton = skeleton; this.animations = animations;
    this.onEvent = onEvent; this.current = null; this.time = 0;
    this.prevPose = null; this.blendDur = 0.16; this.blendTime = 0;
  }
  play(name) {
    if (!this.animations[name] || this.current === name) return;
    if (this.current) {
      this.prevPose = new Map();
      for (const b of this.skeleton.bones) this.prevPose.set(b.name, { x: b.x, y: b.y, rotation: b.rotation });
      this.blendTime = 0;
    }
    this.current = name; this.time = 0;
  }
  update(dt) {
    const anim = this.animations[this.current];
    if (!anim) return;
    const prevT = this.time;
    this.time += dt;
    if (anim.events) {
      const tMod = this.time % anim.duration;
      const pMod = prevT % anim.duration;
      for (const ev of anim.events) {
        const crossed = pMod <= tMod ? (ev.t >= pMod && ev.t < tMod) : (ev.t >= pMod || ev.t < tMod);
        if (crossed) this.onEvent(ev.name);
      }
    }
    const t = anim.loop === false ? Math.min(this.time, anim.duration) : (this.time % anim.duration);
    this.skeleton.setToSetupPose();
    for (const [bName, keys] of Object.entries(anim.tracks)) {
      const b = this.skeleton.bone(bName);
      if (!b) continue;
      const pose = sampleTrack(keys, t);
      if (pose.x !== undefined) b.x += pose.x;
      if (pose.y !== undefined) b.y += pose.y;
      if (pose.rotation !== undefined) b.rotation += pose.rotation;
    }
    if (this.prevPose && this.blendTime < this.blendDur) {
      this.blendTime += dt;
      const w = clamp(this.blendTime / this.blendDur, 0, 1);
      for (const b of this.skeleton.bones) {
        const p = this.prevPose.get(b.name);
        if (!p) continue;
        b.x = p.x + (b.x - p.x) * w;
        b.y = p.y + (b.y - p.y) * w;
        b.rotation = p.rotation + normDeg(b.rotation - p.rotation) * w;
      }
    }
  }
}

function sampleTrack(keys, t) {
  if (keys.length === 1 || t <= keys[0].t) return keys[0];
  const last = keys[keys.length - 1];
  if (t >= last.t) return last;
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t >= a.t && t <= b.t) {
      const u = (t - a.t) / Math.max(0.0001, b.t - a.t);
      const s = u * u * (3 - 2 * u);
      const out = {};
      for (const k of ["x", "y", "rotation"]) {
        if (a[k] !== undefined || b[k] !== undefined) {
          const va = a[k] ?? 0, vb = b[k] ?? 0;
          out[k] = va + (vb - va) * s;
        }
      }
      return out;
    }
  }
  return last;
}
