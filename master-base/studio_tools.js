export async function detectRepoReference() {
  const candidates = ["./assets/reference/ref.png", "./assets/reference/ref.jpg", "./assets/reference/ref.webp", "./assets/reference/default_ref.svg"];
  for (const url of candidates) {
    try {
      const res = await fetch(url, { method: "HEAD" });
      if (res.ok) return url;
    } catch {}
  }
  return "./assets/reference/default_ref.svg";
}

export function cleanSolidBackground(img) {
  const c = document.createElement("canvas");
  c.width = img.naturalWidth || img.width;
  c.height = img.naturalHeight || img.height;
  const ctx = c.getContext("2d");
  ctx.drawImage(img, 0, 0);
  const id = ctx.getImageData(0, 0, c.width, c.height);
  const d = id.data;
  const br = d[0], bg = d[1], bb = d[2], ba = d[3];
  if (ba > 240) {
    for (let i = 0; i < d.length; i += 4) {
      const dist = Math.hypot(d[i] - br, d[i + 1] - bg, d[i + 2] - bb);
      if (dist < 26) d[i + 3] = 0;
    }
    ctx.putImageData(id, 0, 0);
  }
  return c;
}

export function renderSpriteSheet(opts) {
  const { animName, animations, player, skeleton, renderer, scene, camera, syncMeshes, previewCanvas } = opts;
  const list = animName === "ALL" ? Object.keys(animations) : [animName];
  const cellW = 240, cellH = 300;
  let totalCols = 0;
  for (const name of list) totalCols += animations[name].frames;
  previewCanvas.width = totalCols * cellW;
  previewCanvas.height = cellH;
  const ctx = previewCanvas.getContext("2d");
  ctx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);

  const prevAnim = player.current, prevTime = player.time, prevPaused = player.paused;
  const prevZoom = camera.zoom;
  const origSize = { w: renderer.domElement.width, h: renderer.domElement.height };
  camera.zoom = 1.05; camera.updateProjectionMatrix();
  const meta = { cellW, cellH, animations: {} };
  let col = 0;

  for (const name of list) {
    const count = animations[name].frames;
    meta.animations[name] = { startCol: col, frames: count, fps: Math.round(count / animations[name].duration) };
    player.play(name); player.paused = true;
    for (let i = 0; i < count; i++) {
      player.setNormalizedTime(i / count);
      skeleton.update(1 / 30, 0);
      syncMeshes();
      renderer.render(scene, camera);
      const sx = Math.max(0, (origSize.w - cellW) / 2);
      const sy = Math.max(0, (origSize.h - cellH) / 2);
      ctx.drawImage(renderer.domElement, sx, sy, Math.min(cellW, origSize.w), Math.min(cellH, origSize.h), col * cellW, 0, cellW, cellH);
      col++;
    }
  }
  camera.zoom = prevZoom; camera.updateProjectionMatrix();
  player.play(prevAnim); player.time = prevTime; player.paused = prevPaused;
  return meta;
}
