import { GROUND_Y } from "./tiktok_rig_engine.js";

export const SEGMENTS = [
  { id: "idle", label: "0s Idle", start: 0, end: 120 },
  { id: "walk", label: "4s Walk", start: 120, end: 270 },
  { id: "observe", label: "9s Observe", start: 270, end: 420 },
  { id: "jump", label: "14s Jump", start: 420, end: 600 },
  { id: "landing", label: "20s Land", start: 600, end: 750 },
  { id: "stop", label: "25s Stop", start: 750, end: 900 }
];

export class TikTokTimeline {
  constructor(rig) {
    this.rig = rig;
    this.frame = 0;
    this.totalFrames = 900;
    this.fps = 30;
    this.playing = true;
    this.scrollMid = 0;
    this.scrollBot = 0;
  }

  getSegment(f = this.frame) {
    return SEGMENTS.find(s => f >= s.start && f < s.end) || SEGMENTS[SEGMENTS.length - 1];
  }

  evaluate(frameIdx) {
    const f = Math.max(0, Math.min(this.totalFrames - 1, Math.floor(frameIdx)));
    this.frame = f;
    const t = f / this.fps;
    const seg = this.getSegment(f);
    const localT = (f - seg.start) / Math.max(1, seg.end - seg.start);
    const r = this.rig, p = r.pose;
    r.blink = (f % 95) >= 91;
    p.armIKMixL = 0; p.armIKMixR = 0;
    p.peciRot = Math.sin(t * 5) * 0.04;

    if (seg.id === "idle") {
      const b = Math.sin(t * Math.PI * 2);
      p.pelvisY = -205 + b * 4; p.torsoRot = b * 0.02; p.headRot = -b * 0.03;
      p.armLRot = 0.1 + b * 0.04; p.elbowLRot = -0.18; p.armRRot = -0.1 - b * 0.04; p.elbowRRot = -0.18;
      p.footTargetL = [r.x - 24, GROUND_Y]; p.footTargetR = [r.x + 26, GROUND_Y];
      p.footLockL = true; p.footLockR = true;
    } else if (seg.id === "walk") {
      const cyc = t * Math.PI * 4, s = Math.sin(cyc), c = Math.cos(cyc);
      p.pelvisY = -203 + Math.abs(c) * 6; p.torsoRot = 0.05 + s * 0.03; p.headRot = -0.03;
      p.armLRot = -s * 0.42; p.elbowLRot = -0.25 - Math.max(0, s) * 0.2;
      p.armRRot = s * 0.42; p.elbowRRot = -0.25 - Math.max(0, -s) * 0.2;
      const liftL = Math.max(0, -c) * 38, liftR = Math.max(0, c) * 38;
      p.footTargetL = [r.x + s * 68, GROUND_Y - liftL];
      p.footTargetR = [r.x - s * 68, GROUND_Y - liftR];
      p.footLockL = liftL < 2; p.footLockR = liftR < 2;
      this.scrollMid = (f - 120) * 1.8; this.scrollBot = (f - 120) * 6.5;
    } else if (seg.id === "observe") {
      const look = Math.sin(localT * Math.PI * 2);
      p.pelvisY = -205 + look * 3; p.torsoRot = 0.04; p.headRot = look * 0.16;
      p.armIKMixR = 0.85; p.armTargetR = [r.x + 65, r.y - 310 + look * 10];
      p.armLRot = 0.12; p.elbowLRot = -0.2;
      p.footTargetL = [r.x - 24, GROUND_Y]; p.footTargetR = [r.x + 26, GROUND_Y];
      p.footLockL = true; p.footLockR = true;
    } else if (seg.id === "jump") {
      const arc = Math.sin(localT * Math.PI);
      const jumpH = arc * 205;
      p.pelvisY = -205 - jumpH + (localT < 0.15 ? 24 : 0);
      p.torsoRot = -0.08 + arc * 0.16; p.headRot = -0.06;
      p.armLRot = -0.5 * arc; p.armRRot = -0.65 * arc;
      p.footTargetL = [r.x - 28 + arc * 25, GROUND_Y - jumpH * 0.85];
      p.footTargetR = [r.x + 30 - arc * 20, GROUND_Y - jumpH * 0.72];
      p.footLockL = jumpH < 2; p.footLockR = jumpH < 2;
      this.scrollMid = 270 + localT * 180; this.scrollBot = 975 + localT * 620;
    } else if (seg.id === "landing") {
      const damp = Math.exp(-localT * 5) * Math.cos(localT * Math.PI * 3);
      p.pelvisY = -205 + damp * 20; p.torsoRot = damp * 0.09; p.headRot = -damp * 0.06;
      p.armLRot = 0.2 * damp; p.armRRot = -0.2 * damp;
      p.footTargetL = [r.x - 26, GROUND_Y]; p.footTargetR = [r.x + 28, GROUND_Y];
      p.footLockL = true; p.footLockR = true;
    } else {
      const b = Math.sin(t * Math.PI * 1.5);
      p.pelvisY = -205 + b * 3; p.torsoRot = 0; p.headRot = b * 0.04;
      p.armIKMixR = Math.min(1, localT * 3); p.armTargetR = [r.x + 75, r.y - 340 + b * 12];
      p.footTargetL = [r.x - 24, GROUND_Y]; p.footTargetR = [r.x + 26, GROUND_Y];
      p.footLockL = true; p.footLockR = true;
    }
    return seg;
  }
}
