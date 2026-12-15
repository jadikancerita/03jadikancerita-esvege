#!/usr/bin/env bash
set -euo pipefail
test -f index.html
test -d assets/reference
test -d assets/parts
for f in master-base/*.js; do node --check "$f"; done
node --input-type=module -e '
  import { Skeleton, IkConstraint, PhysicsConstraint, AnimationPlayer } from "./master-base/rig_engine.js";
  import { BONE_DEFS, PART_GROUPS, ANIMATIONS } from "./master-base/character_data.js";
  const sk = new Skeleton(BONE_DEFS);
  sk.iks.push(new IkConstraint("ik_near", sk.bone("leg_near_1"), sk.bone("leg_near_2"), sk.bone("ik_near"), 1, 1));
  sk.physics.push(new PhysicsConstraint("peci_tip", sk.bone("peci_tip")));
  const pl = new AnimationPlayer(sk, ANIMATIONS);
  for (const name of Object.keys(ANIMATIONS)) { pl.play(name); pl.update(0.1); sk.update(0.1, 5); }
  console.log("[SMOKE_OK] groups=" + PART_GROUPS.length + " bones=" + sk.bones.length + " anims=" + Object.keys(ANIMATIONS).length);
'
