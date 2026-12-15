#!/usr/bin/env bash
set -euo pipefail
test -f index.html
for f in master-base/*.js; do node --check "$f"; done
node --input-type=module -e '
  import { detectInputType, createSampleDST, importToDST } from "./master-base/import_engine.js";
  import { cleanSolidBackground, segmentRawZones } from "./master-base/character_engine.js";
  import { Skeleton, autoRigDST, validateRig } from "./master-base/rig_engine.js";
  import { ANIMATION_DEFS, AnimationGenerator } from "./master-base/animation_engine.js";
  import { exportDSTZipBytes } from "./master-base/export_engine.js";

  const dst = createSampleDST("test_char");
  const val = autoRigDST(dst, "assisted");
  if (!val.valid) throw new Error("Rig tidak valid: " + val.issues.join(", "));
  const sk = new Skeleton(dst.skeleton.bones);
  const gen = new AnimationGenerator(sk);
  for (const name of Object.keys(ANIMATION_DEFS)) { gen.play(name); gen.step(0.05, 4); }
  const zipBytes = exportDSTZipBytes(dst);
  const reloaded = await importToDST("zip", { name: "test.zip", buffer: zipBytes });
  if (reloaded.schema !== "dst-v1" || !reloaded.meta.validated) throw new Error("Roundtrip ZIP gagal");
  console.log("[SMOKE_OK] schema=" + reloaded.schema + " bones=" + sk.bones.length + " anims=" + Object.keys(ANIMATION_DEFS).length + " zipBytes=" + zipBytes.length);
'
