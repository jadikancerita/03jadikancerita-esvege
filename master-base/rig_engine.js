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
