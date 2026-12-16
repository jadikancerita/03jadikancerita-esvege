import { PART_SPECS, segmentRawZones } from "./character_engine.js";
import { BONE_TEMPLATE, autoRigDST } from "./rig_engine.js";

export function detectInputType(files) {
  if (!files || files.length === 0) return "sample";
  if (files.some(f => f.name.toLowerCase().endsWith(".zip"))) return "zip";
  return files.length > 1 ? "modular" : "raw";
}

export function createSampleDST(name = "karakter_peci_01") {
  const parts = {};
  for (const s of PART_SPECS) {
    parts[s.id] = {
      id: s.id, label: s.label, bone: s.bone, w: s.w, h: s.h, pivot: [...s.pivot], z: s.z,
      asset: s.assetId ? `./assets/parts/asli/${s.assetId}.svg` : null, synthetic: !s.assetId
    };
  }
  const dst = {
    schema: "dst-v1",
    meta: { name, inputType: "sample", rigMode: "assisted", validated: true, issues: [] },
    parts,
    skeleton: { bones: BONE_TEMPLATE.map(b => ({ ...b })), ik: ["LEG_L", "LEG_R"], physics: ["PECI_TIP", "BAJU_HEM", "UMBRELLA_CANOPY"] }
  };
  autoRigDST(dst, "assisted");
  return dst;
}

export function parseZipEntries(buffer) {
  const u8 = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let eocd = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65558); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error("Berkas ZIP tidak valid (EOCD tidak ditemukan).");
  const total = dv.getUint16(eocd + 10, true);
  let ptr = dv.getUint32(eocd + 16, true);
  const entries = new Map();
  const dec = new TextDecoder();
  for (let i = 0; i < total; i++) {
    if (dv.getUint32(ptr, true) !== 0x02014b50) throw new Error("Header direktori ZIP rusak.");
    const method = dv.getUint16(ptr + 10, true);
    const compSize = dv.getUint32(ptr + 20, true);
    const nameLen = dv.getUint16(ptr + 28, true);
    const extraLen = dv.getUint16(ptr + 30, true);
    const commentLen = dv.getUint16(ptr + 32, true);
    const localOff = dv.getUint32(ptr + 42, true);
    const name = dec.decode(u8.subarray(ptr + 46, ptr + 46 + nameLen));
    const lNameLen = dv.getUint16(localOff + 26, true);
    const lExtraLen = dv.getUint16(localOff + 28, true);
    const dataStart = localOff + 30 + lNameLen + lExtraLen;
    entries.set(name, { name, method, data: u8.subarray(dataStart, dataStart + compSize) });
    ptr += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

export function validateDSTSchema(obj) {
  if (!obj || typeof obj !== "object") throw new Error("Struktur JSON DST kosong.");
  if (obj.schema !== "dst-v1") throw new Error(`Versi schema tidak didukung: ${obj.schema || "tanpa schema"}`);
  if (!obj.parts || typeof obj.parts !== "object" || Object.keys(obj.parts).length === 0) throw new Error("Daftar bagian tubuh (parts) kosong.");
  if (!obj.skeleton || !Array.isArray(obj.skeleton.bones) || obj.skeleton.bones.length === 0) throw new Error("Data tulang (skeleton.bones) tidak valid.");
  return true;
}

export async function importToDST(inputType, payload, rigMode = "assisted") {
  const dst = createSampleDST(payload?.name || "karakter_impor");
  dst.meta.inputType = inputType;
  if (inputType === "zip") {
    const entries = parseZipEntries(payload.buffer);
    const jsonEntry = entries.get("dst.json") || entries.get("project.json");
    if (!jsonEntry || jsonEntry.method !== 0) throw new Error("ZIP wajib memuat dst.json (uncompressed/store).");
    const parsed = JSON.parse(new TextDecoder().decode(jsonEntry.data));
    validateDSTSchema(parsed);
    for (const [k, part] of Object.entries(parsed.parts)) {
      if (part.file && !entries.has(part.file)) throw new Error(`Aset hilang di dalam ZIP: ${part.file}`);
      if (part.file && entries.has(part.file)) {
        const b64 = btoa(String.fromCharCode(...entries.get(part.file).data));
        part.asset = `data:image/png;base64,${b64}`;
        part.synthetic = false;
      }
      dst.parts[k] = { ...dst.parts[k], ...part };
    }
    dst.skeleton = parsed.skeleton;
  } else if (inputType === "modular" && Array.isArray(payload.items)) {
    for (const item of payload.items) {
      const key = PART_SPECS.find(s => item.name.toLowerCase().includes(s.id))?.id;
      if (key && dst.parts[key]) { dst.parts[key].asset = item.dataUrl; dst.parts[key].synthetic = false; }
    }
  } else if (inputType === "raw" && payload?.dataUrl) {
    const zones = segmentRawZones(payload.w || 240, payload.h || 320);
    for (const [k, z] of Object.entries(zones)) {
      if (dst.parts[k]) { dst.parts[k].asset = payload.dataUrl; dst.parts[k].crop = z; dst.parts[k].synthetic = false; }
    }
  }
  autoRigDST(dst, rigMode);
  return dst;
}
