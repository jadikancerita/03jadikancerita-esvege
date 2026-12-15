import json, os, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from slice_character_parts import generate_16_parts

cand = os.environ.get("GAMBAR_PART", "")
if not cand or not pathlib.Path(cand).is_file():
    refs = sorted(pathlib.Path("assets/reference").glob("*.png"))
    cand = str(refs[0]) if refs else ""

mode = generate_16_parts(cand, "assets/parts")
rig = {
    "version": "1.0.0", "fps": 30, "totalFrames": 900, "canvas": {"width": 1080, "height": 1920},
    "safeArea": {"left": 100, "right": 850, "top": 180, "bottom": 1500},
    "groundY": 1520, "sliceMode": mode,
    "parts": ["H01","H02","H03","H04","B01","C01","A01","A02","A03","A04","L01","L02","L03","L04","F01","F02"]
}
timeline = {
    "fps": 30, "durationSec": 30.0, "totalFrames": 900,
    "segments": [
        {"id": "idle", "label": "0s Idle", "startFrame": 0, "endFrame": 120, "speed": 0},
        {"id": "walk", "label": "4s Walk", "startFrame": 120, "endFrame": 270, "speed": 220},
        {"id": "observe", "label": "9s Observe", "startFrame": 270, "endFrame": 420, "speed": 40},
        {"id": "jump", "label": "14s Jump", "startFrame": 420, "endFrame": 600, "speed": 260},
        {"id": "landing", "label": "20s Land", "startFrame": 600, "endFrame": 750, "speed": 90},
        {"id": "stop", "label": "25s Stop", "startFrame": 750, "endFrame": 900, "speed": 0}
    ]
}
pathlib.Path("assets/rig/character-rig.json").write_text(json.dumps(rig, indent=2) + chr(10), encoding="utf-8")
pathlib.Path("assets/rig/scene-timeline.json").write_text(json.dumps(timeline, indent=2) + chr(10), encoding="utf-8")

pathlib.Path("assets/bg/bg-sky.svg").write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1920"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1e293b"/><stop offset="65%" stop-color="#334155"/><stop offset="100%" stop-color="#475569"/></linearGradient></defs><rect width="1080" height="1920" fill="url(#g)"/><circle cx="820" cy="340" r="78" fill="#fde68a" opacity="0.85"/></svg>' + chr(10), encoding="utf-8")
pathlib.Path("assets/bg/bg-mid.svg").write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2160 1920"><rect x="80" y="980" width="240" height="540" fill="#1e3a5f"/><rect x="420" y="880" width="310" height="640" fill="#172554"/><rect x="860" y="1020" width="260" height="500" fill="#1e3a5f"/><rect x="1240" y="910" width="290" height="610" fill="#172554"/><rect x="1660" y="990" width="320" height="530" fill="#1e3a5f"/></svg>' + chr(10), encoding="utf-8")
pathlib.Path("assets/bg/bg-bottom.svg").write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2160 1920"><rect x="0" y="1520" width="2160" height="400" fill="#0f172a"/><rect x="0" y="1520" width="2160" height="14" fill="#64748b"/><g fill="#94a3b8"><rect x="60" y="1620" width="180" height="14"/><rect x="420" y="1620" width="180" height="14"/><rect x="780" y="1620" width="180" height="14"/><rect x="1140" y="1620" width="180" height="14"/><rect x="1500" y="1620" width="180" height="14"/><rect x="1860" y="1620" width="180" height="14"/></g></svg>' + chr(10), encoding="utf-8")
print(f"[ASSETS_OK] mode={mode}")
