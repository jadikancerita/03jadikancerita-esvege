export const BONE_DEFS = [
  { name: "root", parent: null, x: 0, y: 0, rotation: 0, length: 0 },
  { name: "hip", parent: "root", x: 0, y: 112, rotation: 90, length: 34 },
  { name: "torso", parent: "hip", x: 34, y: 0, rotation: 0, length: 68 },
  { name: "baju_hem", parent: "hip", x: 6, y: 0, rotation: -180, length: 32 },
  { name: "head", parent: "torso", x: 68, y: 0, rotation: -12, length: 54 },
  { name: "peci", parent: "head", x: 40, y: 2, rotation: 8, length: 24 },
  { name: "peci_tip", parent: "peci", x: 22, y: -6, rotation: 165, length: 22 },
  { name: "arm_far_1", parent: "torso", x: 56, y: -6, rotation: -175, length: 44 },
  { name: "arm_far_2", parent: "arm_far_1", x: 44, y: 0, rotation: 14, length: 40 },
  { name: "hand_far", parent: "arm_far_2", x: 40, y: 0, rotation: 4, length: 18 },
  { name: "arm_near_1", parent: "torso", x: 56, y: 6, rotation: -155, length: 44 },
  { name: "arm_near_2", parent: "arm_near_1", x: 44, y: 0, rotation: 48, length: 40 },
  { name: "hand_near", parent: "arm_near_2", x: 40, y: 0, rotation: -18, length: 18 },
  { name: "umbrella_root", parent: "hand_near", x: 10, y: 0, rotation: 65, length: 92 },
  { name: "umbrella_canopy", parent: "umbrella_root", x: 88, y: 0, rotation: 0, length: 36 },
  { name: "leg_far_1", parent: "hip", x: 2, y: -6, rotation: -172, length: 54 },
  { name: "leg_far_2", parent: "leg_far_1", x: 54, y: 0, rotation: -12, length: 52 },
  { name: "foot_far", parent: "leg_far_2", x: 52, y: 0, rotation: 0, length: 32, inherit: "noRotationOrReflection" },
  { name: "leg_near_1", parent: "hip", x: 2, y: 6, rotation: -168, length: 54 },
  { name: "leg_near_2", parent: "leg_near_1", x: 54, y: 0, rotation: -16, length: 52 },
  { name: "foot_near", parent: "leg_near_2", x: 52, y: 0, rotation: 0, length: 32, inherit: "noRotationOrReflection" },
  { name: "ik_far", parent: "root", x: -10, y: 8, rotation: 0, length: 0 },
  { name: "ik_near", parent: "root", x: 12, y: 8, rotation: 0, length: 0 }
];

export const SLOTS = [
  { name: "leg_far_1", bone: "leg_far_1", z: -0.35, w: 34, h: 72, px: 0.5, py: 0.85, art: "limb_dark" },
  { name: "leg_far_2", bone: "leg_far_2", z: -0.30, w: 30, h: 68, px: 0.5, py: 0.85, art: "limb_dark" },
  { name: "foot_far", bone: "foot_far", z: -0.25, w: 46, h: 24, px: 0.28, py: 0.45, art: "shoe_dark" },
  { name: "arm_far_1", bone: "arm_far_1", z: -0.20, w: 28, h: 58, px: 0.5, py: 0.84, art: "sleeve_dark" },
  { name: "arm_far_2", bone: "arm_far_2", z: -0.15, w: 24, h: 52, px: 0.5, py: 0.84, art: "skin_dark" },
  { name: "hand_far", bone: "hand_far", z: -0.10, w: 24, h: 26, px: 0.5, py: 0.80, art: "hand_dark" },
  { name: "baju_hem", bone: "baju_hem", z: -0.02, w: 58, h: 42, px: 0.5, py: 0.85, art: "hem" },
  { name: "torso", bone: "torso", z: 0.00, w: 56, h: 86, px: 0.5, py: 0.14, art: "torso" },
  { name: "head", bone: "head", z: 0.08, w: 68, h: 72, px: 0.46, py: 0.22, art: "head_normal" },
  { name: "peci_tip", bone: "peci_tip", z: 0.11, w: 22, h: 32, px: 0.5, py: 0.85, art: "peci_tip" },
  { name: "peci", bone: "peci", z: 0.14, w: 66, h: 34, px: 0.48, py: 0.25, art: "peci" },
  { name: "leg_near_1", bone: "leg_near_1", z: 0.18, w: 36, h: 72, px: 0.5, py: 0.85, art: "limb" },
  { name: "leg_near_2", bone: "leg_near_2", z: 0.22, w: 32, h: 68, px: 0.5, py: 0.85, art: "limb" },
  { name: "foot_near", bone: "foot_near", z: 0.26, w: 48, h: 24, px: 0.28, py: 0.45, art: "shoe" },
  { name: "arm_near_1", bone: "arm_near_1", z: 0.30, w: 30, h: 58, px: 0.5, py: 0.84, art: "sleeve" },
  { name: "arm_near_2", bone: "arm_near_2", z: 0.34, w: 26, h: 52, px: 0.5, py: 0.84, art: "skin" },
  { name: "umbrella_shaft", bone: "umbrella_root", z: 0.37, w: 18, h: 118, px: 0.5, py: 0.18, art: "umbrella_shaft" },
  { name: "umbrella_canopy", bone: "umbrella_canopy", z: 0.38, w: 148, h: 58, px: 0.5, py: 0.32, art: "umbrella_open" },
  { name: "hand_near", bone: "hand_near", z: 0.42, w: 24, h: 26, px: 0.5, py: 0.80, art: "hand" }
];

export function buildPartCanvas(artKey, w, h) {
  const scale = 2;
  const c = document.createElement("canvas");
  c.width = w * scale; c.height = h * scale;
  const ctx = c.getContext("2d");
  ctx.scale(scale, scale);
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  const stroke = "#1e293b"; ctx.lineWidth = 2.5;

  const drawCapsule = (x, y, rw, rh, fill) => {
    ctx.fillStyle = fill; ctx.strokeStyle = stroke;
    ctx.beginPath();
    ctx.roundRect(x - rw / 2, y, rw, rh, rw / 2);
    ctx.fill(); ctx.stroke();
  };

  if (artKey === "limb" || artKey === "limb_dark") {
    drawCapsule(w / 2, 4, w - 6, h - 8, artKey === "limb" ? "#334155" : "#1e293b");
  } else if (artKey === "sleeve" || artKey === "sleeve_dark") {
    drawCapsule(w / 2, 4, w - 6, h - 8, artKey === "sleeve" ? "#f8fafc" : "#cbd5e1");
  } else if (artKey === "skin" || artKey === "skin_dark") {
    drawCapsule(w / 2, 4, w - 6, h - 8, artKey === "skin" ? "#f4b886" : "#d99b6c");
  } else if (artKey === "hand" || artKey === "hand_dark") {
    drawCapsule(w / 2, 3, w - 6, h - 6, artKey === "hand" ? "#f4b886" : "#d99b6c");
  } else if (artKey === "shoe" || artKey === "shoe_dark") {
    ctx.fillStyle = artKey === "shoe" ? "#78350f" : "#451a03"; ctx.strokeStyle = stroke;
    ctx.beginPath();
    ctx.roundRect(4, 5, w - 8, h - 8, [8, 12, 5, 5]);
    ctx.fill(); ctx.stroke();
  } else if (artKey === "torso") {
    ctx.fillStyle = "#f8fafc"; ctx.strokeStyle = stroke;
    ctx.beginPath();
    ctx.roundRect(6, 4, w - 12, h - 8, [18, 18, 10, 10]);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#0ea5e9";
    ctx.fillRect(w / 2 + 4, 14, 5, h - 24);
  } else if (artKey === "hem") {
    ctx.fillStyle = "#e2e8f0"; ctx.strokeStyle = stroke;
    ctx.beginPath();
    ctx.roundRect(5, 3, w - 10, h - 6, [6, 6, 12, 12]);
    ctx.fill(); ctx.stroke();
  } else if (artKey.startsWith("head_")) {
    ctx.fillStyle = "#f4b886"; ctx.strokeStyle = stroke;
    ctx.beginPath(); ctx.ellipse(w * 0.48, h * 0.48, 25, 28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(w * 0.82, h * 0.52, 4.5, -1.2, 1.2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#0f172a";
    if (artKey === "head_blink") {
      ctx.beginPath(); ctx.moveTo(w * 0.62, h * 0.44); ctx.lineTo(w * 0.72, h * 0.44); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(w * 0.67, h * 0.43, 3.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.beginPath();
    if (artKey === "head_smile") {
      ctx.arc(w * 0.68, h * 0.62, 6, 0.2, Math.PI * 0.85);
    } else {
      ctx.moveTo(w * 0.63, h * 0.66); ctx.lineTo(w * 0.74, h * 0.65);
    }
    ctx.stroke();
  } else if (artKey === "peci") {
    ctx.fillStyle = "#0f172a"; ctx.strokeStyle = "#334155";
    ctx.beginPath();
    ctx.roundRect(4, 4, w - 8, h - 6, [10, 10, 3, 3]);
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#eab308"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(8, h - 6); ctx.lineTo(w - 8, h - 6); ctx.stroke();
  } else if (artKey === "peci_tip") {
    ctx.fillStyle = "#eab308"; ctx.strokeStyle = stroke;
    ctx.beginPath(); ctx.ellipse(w / 2, h / 2, 5, h / 2 - 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (artKey === "umbrella_shaft") {
    ctx.strokeStyle = "#92400e"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(w / 2, 12); ctx.lineTo(w / 2, h - 6); ctx.stroke();
    ctx.beginPath(); ctx.arc(w / 2 - 5, h - 10, 5, 0, Math.PI); ctx.stroke();
  } else if (artKey === "umbrella_open") {
    ctx.fillStyle = "#eab308"; ctx.strokeStyle = stroke;
    ctx.beginPath();
    ctx.moveTo(6, h - 10);
    ctx.quadraticCurveTo(w / 2, -6, w - 6, h - 10);
    ctx.quadraticCurveTo(w * 0.75, h - 22, w / 2, h - 10);
    ctx.quadraticCurveTo(w * 0.25, h - 22, 6, h - 10);
    ctx.fill(); ctx.stroke();
  } else if (artKey === "umbrella_closed") {
    ctx.fillStyle = "#eab308"; ctx.strokeStyle = stroke;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 12, 8); ctx.lineTo(w / 2 + 12, 8);
    ctx.lineTo(w / 2 + 4, h - 6); ctx.lineTo(w / 2 - 4, h - 6);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  return c;
}

export const ANIMATIONS = {
  idle: {
    duration: 1.6, loop: true,
    tracks: {
      hip: [{ t: 0, y: 0 }, { t: 0.8, y: -4 }, { t: 1.6, y: 0 }],
      torso: [{ t: 0, rotation: 0 }, { t: 0.8, rotation: -3 }, { t: 1.6, rotation: 0 }],
      head: [{ t: 0, rotation: 0 }, { t: 0.8, rotation: 4 }, { t: 1.6, rotation: 0 }],
      arm_near_1: [{ t: 0, rotation: 0 }, { t: 0.8, rotation: -4 }, { t: 1.6, rotation: 0 }],
      arm_far_1: [{ t: 0, rotation: 0 }, { t: 0.8, rotation: 5 }, { t: 1.6, rotation: 0 }]
    }
  },
  walk: {
    duration: 0.9, loop: true,
    events: [{ t: 0.22, name: "step" }, { t: 0.67, name: "step" }],
    tracks: {
      hip: [{ t: 0, y: -3 }, { t: 0.22, y: 3 }, { t: 0.45, y: -3 }, { t: 0.67, y: 3 }, { t: 0.9, y: -3 }],
      torso: [{ t: 0, rotation: -6 }, { t: 0.45, rotation: -4 }, { t: 0.9, rotation: -6 }],
      arm_far_1: [{ t: 0, rotation: -24 }, { t: 0.45, rotation: 24 }, { t: 0.9, rotation: -24 }],
      arm_near_1: [{ t: 0, rotation: 10 }, { t: 0.45, rotation: -12 }, { t: 0.9, rotation: 10 }],
      ik_near: [{ t: 0, x: 26, y: 0 }, { t: 0.22, x: 0, y: 0 }, { t: 0.45, x: -28, y: 2 }, { t: 0.67, x: 2, y: 24 }, { t: 0.9, x: 26, y: 0 }],
      ik_far: [{ t: 0, x: -28, y: 2 }, { t: 0.22, x: 2, y: 24 }, { t: 0.45, x: 26, y: 0 }, { t: 0.67, x: 0, y: 0 }, { t: 0.9, x: -28, y: 2 }]
    }
  },
  run: {
    duration: 0.56, loop: true,
    events: [{ t: 0.14, name: "step" }, { t: 0.42, name: "step" }],
    tracks: {
      hip: [{ t: 0, y: -6 }, { t: 0.14, y: 8 }, { t: 0.28, y: -6 }, { t: 0.42, y: 8 }, { t: 0.56, y: -6 }],
      torso: [{ t: 0, rotation: -16 }, { t: 0.28, rotation: -12 }, { t: 0.56, rotation: -16 }],
      head: [{ t: 0, rotation: 10 }, { t: 0.28, rotation: 6 }, { t: 0.56, rotation: 10 }],
      arm_far_1: [{ t: 0, rotation: -45 }, { t: 0.28, rotation: 42 }, { t: 0.56, rotation: -45 }],
      arm_near_1: [{ t: 0, rotation: 24 }, { t: 0.28, rotation: -22 }, { t: 0.56, rotation: 24 }],
      ik_near: [{ t: 0, x: 38, y: 4 }, { t: 0.14, x: -6, y: 0 }, { t: 0.28, x: -42, y: 12 }, { t: 0.42, x: 4, y: 42 }, { t: 0.56, x: 38, y: 4 }],
      ik_far: [{ t: 0, x: -42, y: 12 }, { t: 0.14, x: 4, y: 42 }, { t: 0.28, x: 38, y: 4 }, { t: 0.42, x: -6, y: 0 }, { t: 0.56, x: -42, y: 12 }]
    }
  },
  jump: {
    duration: 1.0, loop: true,
    events: [{ t: 0.18, name: "jump" }, { t: 0.82, name: "land" }],
    tracks: {
      hip: [{ t: 0, y: 0 }, { t: 0.16, y: -18 }, { t: 0.5, y: 68 }, { t: 0.82, y: -14 }, { t: 1.0, y: 0 }],
      torso: [{ t: 0, rotation: 0 }, { t: 0.16, rotation: -14 }, { t: 0.5, rotation: 8 }, { t: 0.82, rotation: -10 }, { t: 1.0, rotation: 0 }],
      arm_far_1: [{ t: 0, rotation: 0 }, { t: 0.5, rotation: 55 }, { t: 1.0, rotation: 0 }],
      ik_near: [{ t: 0, x: 0, y: 0 }, { t: 0.16, x: 4, y: 0 }, { t: 0.5, x: 18, y: 46 }, { t: 0.82, x: 4, y: 0 }, { t: 1.0, x: 0, y: 0 }],
      ik_far: [{ t: 0, x: 0, y: 0 }, { t: 0.16, x: -4, y: 0 }, { t: 0.5, x: -16, y: 38 }, { t: 0.82, x: -4, y: 0 }, { t: 1.0, x: 0, y: 0 }]
    }
  },
  sit: {
    duration: 1.8, loop: true,
    tracks: {
      hip: [{ t: 0, x: -10, y: -42 }, { t: 0.9, x: -10, y: -45 }, { t: 1.8, x: -10, y: -42 }],
      torso: [{ t: 0, rotation: 8 }, { t: 0.9, rotation: 5 }, { t: 1.8, rotation: 8 }],
      ik_near: [{ t: 0, x: 36, y: 0 }, { t: 1.8, x: 36, y: 0 }],
      ik_far: [{ t: 0, x: 24, y: 0 }, { t: 1.8, x: 24, y: 0 }]
    }
  },
  wave: {
    duration: 1.1, loop: true,
    events: [{ t: 0.3, name: "wave" }, { t: 0.8, name: "wave" }],
    tracks: {
      hip: [{ t: 0, y: 0 }, { t: 0.55, y: -3 }, { t: 1.1, y: 0 }],
      head: [{ t: 0, rotation: 4 }, { t: 0.55, rotation: 10 }, { t: 1.1, rotation: 4 }],
      arm_far_1: [{ t: 0, rotation: 132 }, { t: 0.3, rotation: 158 }, { t: 0.6, rotation: 126 }, { t: 0.9, rotation: 156 }, { t: 1.1, rotation: 132 }],
      arm_far_2: [{ t: 0, rotation: 34 }, { t: 0.3, rotation: 54 }, { t: 0.6, rotation: 24 }, { t: 0.9, rotation: 52 }, { t: 1.1, rotation: 34 }]
    }
  }
};
