#!/usr/bin/env bash
set -euo pipefail
test -f index.html
for f in master-base/*.js; do node --check "$f"; done
python3 - << 'PY_CHECK'
import pathlib
app = pathlib.Path("master-base/app.js").read_text(encoding="utf-8")
html = pathlib.Path("index.html").read_text(encoding="utf-8")
assert "buildPartCanvas" not in app, "Karakter primitif masih dipanggil di app.js"
assert "empty-stage" in html and "empty-stage" in app, "Empty-stage card belum terhubung"
print("[UI_PREFLIGHT_OK] zero-primitive=true minimal-ui=true")
PY_CHECK
