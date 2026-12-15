export function sliceSheetInBrowser(img, cuts) {
  const c = document.createElement("canvas");
  c.width = img.naturalWidth || img.width; c.height = img.naturalHeight || img.height;
  const ctx = c.getContext("2d"); ctx.drawImage(img, 0, 0);
  const id = ctx.getImageData(0, 0, c.width, c.height), d = id.data;
  const br = d[0], bg = d[1], bb = d[2];
  for (let i = 0; i < d.length; i += 4) {
    if (Math.hypot(d[i] - br, d[i+1] - bg, d[i+2] - bb) < 28) d[i+3] = 0;
  }
  ctx.putImageData(id, 0, 0);
  const crop = (x0, y0, x1, y1) => {
    const out = document.createElement("canvas");
    out.width = Math.max(2, Math.round(x1 - x0)); out.height = Math.max(2, Math.round(y1 - y0));
    out.getContext("2d").drawImage(c, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
    return out;
  };
  const w = c.width, h = c.height;
  const h02 = crop(0, h * cuts.peciY, w * 0.45, h * cuts.neckY);
  const h04 = document.createElement("canvas"); h04.width = 18; h04.height = 6;
  const ectx = h04.getContext("2d"); ectx.fillStyle = "#ba8662"; ectx.fillRect(0, 0, 18, 6);
  ectx.fillStyle = "#1c1818"; ectx.fillRect(2, 2, 14, 2);
  return {
    H01: crop(0, 0, w * 0.45, h * cuts.peciY), H02: h02, H03: h02, H04: h04,
    B01: crop(0, h * cuts.neckY, w * 0.5, h * cuts.waistY), C01: crop(0, h * cuts.waistY, w * 0.5, h * 0.72),
    A01: crop(w * 0.5, 0, w * 0.75, h * cuts.elbowY), A02: crop(w * 0.5, h * cuts.elbowY, w * 0.75, h * 0.5),
    A03: crop(w * 0.75, 0, w, h * cuts.elbowY), A04: crop(w * 0.75, h * cuts.elbowY, w, h * 0.5),
    L01: crop(0, h * 0.72, w * 0.25, h * cuts.kneeY), L02: crop(0, h * cuts.kneeY, w * 0.25, h * cuts.ankleY), F01: crop(0, h * cuts.ankleY, w * 0.25, h),
    L03: crop(w * 0.25, h * 0.72, w * 0.5, h * cuts.kneeY), L04: crop(w * 0.25, h * cuts.kneeY, w * 0.5, h * cuts.ankleY), F02: crop(w * 0.25, h * cuts.ankleY, w * 0.5, h)
  };
}

export function recordCleanCanvas(canvas, durationMs, onDone) {
  const stream = canvas.captureStream(30);
  const rec = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported("video/webm;codecs=vp9") ? "video/webm;codecs=vp9" : "video/webm" });
  const chunks = [];
  rec.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };
  rec.onstop = () => onDone(new Blob(chunks, { type: "video/webm" }));
  rec.start();
  setTimeout(() => { if (rec.state !== "inactive") rec.stop(); }, durationMs);
  return rec;
}
