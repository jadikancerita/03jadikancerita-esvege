export const ANIMATION_DEFS = {
  idle: { label: "Idle", frames: 6, duration: 1.5, bob: 3, legSwing: 3, armSwing: 5, crouch: 0, wave: 0 },
  walk: { label: "Walk", frames: 8, duration: 1.0, bob: 5, legSwing: 28, armSwing: 24, crouch: 2, wave: 0 },
  run:  { label: "Run",  frames: 8, duration: 0.68, bob: 8, legSwing: 46, armSwing: 42, crouch: 6, wave: 0 },
  jump: { label: "Jump", frames: 6, duration: 0.85, bob: 26, legSwing: 20, armSwing: 35, crouch: 10, wave: 0 },
  sit:  { label: "Sit",  frames: 6, duration: 1.4, bob: -24, legSwing: 68, armSwing: 10, crouch: 28, wave: 0 },
  wave: { label: "Wave", frames: 6, duration: 1.1, bob: 3, legSwing: 2, armSwing: 6, crouch: 0, wave: 1 }
};

export class AnimationGenerator {
  constructor(skeleton) {
    this.skeleton = skeleton;
    this.current = "idle";
    this.frame = 0;
    this.paused = false;
    this.acc = 0;
  }
  play(name) { if (ANIMATION_DEFS[name]) { this.current = name; this.frame = 0; this.acc = 0; } }
  setFrame(idx) { const def = ANIMATION_DEFS[this.current]; this.frame = ((idx % def.frames) + def.frames) % def.frames; }
  step(dt, wind = 4) {
    const def = ANIMATION_DEFS[this.current];
    const stepDur = def.duration / def.frames;
    if (!this.paused) {
      this.acc += dt;
      while (this.acc >= stepDur) { this.acc -= stepDur; this.frame = (this.frame + 1) % def.frames; }
    }
    this.applyPose(this.frame / def.frames, dt, wind);
    return { anim: this.current, frame: this.frame, total: def.frames };
  }
  applyPose(t, dt, wind) {
    const def = ANIMATION_DEFS[this.current];
    const sk = this.skeleton;
    sk.resetPose();
    const ph = t * Math.PI * 2;
    const s = Math.sin(ph), c = Math.cos(ph);
    const body = sk.bone("BODY"), head = sk.bone("HEAD");
    if (body) {
      body.y += this.current === "jump" ? Math.max(0, s) * def.bob : this.current === "sit" ? def.bob + s * 1.5 : Math.abs(s) * def.bob - def.crouch;
      body.rot += this.current === "run" ? -8 + c * 3 : s * 2;
    }
    if (head) head.rot += -s * 3;
    const lL = sk.bone("LEG_L"), sL = sk.bone("SHIN_L"), lR = sk.bone("LEG_R"), sR = sk.bone("SHIN_R");
    if (this.current === "sit") {
      if (lL) lL.rot += 76; if (sL) sL.rot -= 82;
      if (lR) lR.rot += 72; if (sR) sR.rot -= 78;
    } else {
      if (lL) lL.rot += s * def.legSwing;
      if (sL) sL.rot -= Math.max(0, -s) * (def.legSwing * 0.9);
      if (lR) lR.rot -= s * def.legSwing;
      if (sR) sR.rot -= Math.max(0, s) * (def.legSwing * 0.9);
    }
    const aL = sk.bone("ARM_L"), fL = sk.bone("FOREARM_L"), aR = sk.bone("ARM_R"), fR = sk.bone("FOREARM_R");
    if (aL) aL.rot -= s * def.armSwing;
    if (fL) fL.rot += Math.max(0, s) * 18;
    if (def.wave) {
      if (aR) aR.rot = 35 + s * 14;
      if (fR) fR.rot = 48 + c * 28;
    } else {
      if (aR) aR.rot += s * (def.armSwing * 0.5);
    }
    sk.update(dt, wind);
  }
}
