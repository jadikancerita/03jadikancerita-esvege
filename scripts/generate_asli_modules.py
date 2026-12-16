import base64
import io
import json
import pathlib
from collections import deque

from PIL import Image, ImageChops, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parents[1]
SOURCE = ROOT / "assets/reference/asli.jpg"
TRANSPARENT_SOURCE = ROOT / "assets/reference/asli-transparent.png"
MODULE_DIR = ROOT / "assets/parts/asli"
MANIFEST = ROOT / "assets/rig/asli-modules.json"

PARTS = [
    {"id": "H01", "name": "Cap", "bone": "PECI_TIP", "crop": [620, 60, 1312, 800], "pivot": [0.5, 0.85], "z": 10,
     "mask": [(943, 63), (1104, 63), (1104, 80), (1136, 80), (1136, 96), (1168, 96), (1168, 112), (1200, 112), (1200, 128), (1232, 160), (1264, 192), (1280, 224), (1280, 256), (1216, 246), (1168, 240), (1120, 256), (1072, 272), (1024, 304), (992, 336), (960, 368), (928, 416), (896, 464), (864, 528), (832, 592), (800, 640), (768, 688), (736, 720), (704, 752), (672, 768), (640, 752), (624, 720), (624, 400), (656, 304), (704, 208), (768, 144), (832, 112), (896, 80)]},
    {"id": "H02", "name": "Kepala", "bone": "HEAD", "crop": [620, 250, 1312, 890], "pivot": [0.48, 0.86], "z": 8,
     "mask": [(640, 430), (680, 350), (736, 280), (800, 220), (880, 170), (930, 300), (980, 310), (1040, 276), (1120, 256), (1216, 248), (1264, 270), (1296, 320), (1312, 500), (1312, 640), (1296, 704), (1264, 752), (1200, 784), (1120, 800), (1040, 800), (960, 784), (896, 752), (832, 720), (768, 672), (704, 608), (656, 528)]},
    {"id": "N01", "name": "Leher", "bone": "HEAD", "crop": [900, 700, 1100, 885], "pivot": [0.5, 0.12], "z": 6,
     "mask": [(944, 700), (1060, 700), (1090, 850), (1072, 880), (960, 864), (928, 816)]},
    {"id": "H04", "name": "Kerah", "bone": "BODY", "crop": [830, 800, 1180, 970], "pivot": [0.5, 0.2], "z": 7,
     "mask": [(864, 816), (912, 800), (1120, 800), (1168, 832), (1180, 896), (1120, 944), (928, 944), (864, 912)]},
    {"id": "B01", "name": "Badan atas", "bone": "BODY", "crop": [800, 800, 1220, 1450], "pivot": [0.5, 0.92], "z": 5,
     "cutouts": [[(848, 1128), (928, 1128), (992, 1160), (1008, 1240), (1024, 1344), (1040, 1416), (1008, 1450), (928, 1450), (896, 1400), (864, 1328)]],
     "mask": [(896, 800), (1120, 800), (1184, 832), (1216, 896), (1216, 1360), (1184, 1424), (960, 1450), (864, 1408), (832, 1280), (816, 1120), (832, 960)]},
    {"id": "C01", "name": "Badan bawah", "bone": "BAJU_HEM", "crop": [800, 1350, 1216, 1810], "pivot": [0.5, 0.88], "z": 6,
     "cutouts": [[(896, 1384), (976, 1384), (1008, 1408), (1024, 1440), (1024, 1496), (1008, 1528), (976, 1544), (928, 1528), (896, 1504), (880, 1472), (880, 1424)]],
     "mask": [(848, 1360), (1184, 1360), (1216, 1424), (1200, 1760), (1168, 1800), (864, 1784), (816, 1728), (800, 1450)]},
    {"id": "A01", "name": "Lengan kiri atas", "bone": "ARM_L", "crop": [800, 1090, 1030, 1320], "pivot": [0.5, 0.14], "z": 6,
     "mask": [(832, 1104), (960, 1104), (992, 1120), (1016, 1160), (1000, 1224), (976, 1280), (944, 1312), (896, 1296), (864, 1264), (832, 1200)]},
    {"id": "A02", "name": "Lengan kiri bawah", "bone": "FOREARM_L", "crop": [840, 1270, 1050, 1460], "pivot": [0.5, 0.12], "z": 7,
     "mask": [(864, 1272), (960, 1272), (992, 1304), (1008, 1360), (1024, 1424), (1040, 1450), (1008, 1460), (944, 1440), (896, 1392), (864, 1328)]},
    {"id": "A03", "name": "Tangan kiri", "bone": "HAND_L", "crop": [880, 1400, 1055, 1550], "pivot": [0.5, 0.2], "z": 8,
     "mask": [(912, 1400), (1008, 1408), (1040, 1440), (1055, 1496), (1032, 1536), (984, 1550), (928, 1520), (896, 1472)]},
    {"id": "A04", "name": "Lengan kanan atas", "bone": "ARM_R", "crop": [800, 1090, 1030, 1320], "pivot": [0.5, 0.14], "z": 2, "mirror": True,
     "mask": [(832, 1104), (960, 1104), (992, 1120), (1016, 1160), (1000, 1224), (976, 1280), (944, 1312), (896, 1296), (864, 1264), (832, 1200)]},
    {"id": "A05", "name": "Lengan kanan bawah", "bone": "FOREARM_R", "crop": [840, 1270, 1050, 1460], "pivot": [0.5, 0.12], "z": 2, "mirror": True,
     "mask": [(864, 1272), (960, 1272), (992, 1304), (1008, 1360), (1024, 1424), (1040, 1450), (1008, 1460), (944, 1440), (896, 1392), (864, 1328)]},
    {"id": "A06", "name": "Tangan kanan", "bone": "HAND_R", "crop": [880, 1400, 1055, 1550], "pivot": [0.5, 0.2], "z": 2, "mirror": True,
     "mask": [(912, 1400), (1008, 1408), (1040, 1440), (1055, 1496), (1032, 1536), (984, 1550), (928, 1520), (896, 1472)]},
    {"id": "L01", "name": "Paha kiri", "bone": "LEG_L", "crop": [840, 1770, 1000, 1835], "pivot": [0.5, 0.12], "z": 3,
     "mask": [(856, 1770), (976, 1770), (984, 1816), (968, 1835), (864, 1835), (848, 1816)]},
    {"id": "L02", "name": "Betis kiri", "bone": "SHIN_L", "crop": [840, 1810, 1000, 1870], "pivot": [0.5, 0.12], "z": 3,
     "mask": [(848, 1810), (976, 1810), (984, 1840), (968, 1870), (864, 1870), (848, 1840)]},
    {"id": "F01", "name": "Telapak kiri", "bone": "FOOT_L", "crop": [800, 1840, 1160, 1990], "pivot": [0.36, 0.5], "z": 3,
     "mask": [(816, 1872), (848, 1848), (928, 1848), (960, 1872), (1008, 1872), (1088, 1904), (1144, 1936), (1140, 1968), (1120, 1984), (832, 1984), (800, 1944), (800, 1912)]},
    {"id": "L03", "name": "Paha kanan", "bone": "LEG_R", "crop": [984, 1770, 1130, 1835], "pivot": [0.5, 0.12], "z": 4,
     "mask": [(1000, 1770), (1104, 1770), (1120, 1800), (1104, 1835), (1000, 1835), (984, 1800)]},
    {"id": "L04", "name": "Betis kanan", "bone": "SHIN_R", "crop": [984, 1810, 1130, 1870], "pivot": [0.5, 0.12], "z": 4,
     "mask": [(992, 1810), (1104, 1810), (1120, 1840), (1104, 1870), (992, 1870), (984, 1840)]},
    {"id": "F02", "name": "Telapak kanan", "bone": "FOOT_R", "crop": [984, 1810, 1280, 1960], "pivot": [0.36, 0.5], "z": 4,
     "mask": [(1008, 1824), (1104, 1824), (1152, 1840), (1200, 1856), (1248, 1880), (1272, 1912), (1264, 1936), (1232, 1952), (1120, 1944), (1072, 1920), (1024, 1896), (992, 1872)]},
]


def remove_green_background(image):
    rgba = image.convert("RGBA")
    pixels = rgba.load()
    width, height = rgba.size
    seen = bytearray(width * height)
    queue = deque()

    def enqueue(x, y):
        index = y * width + x
        if not seen[index]:
            seen[index] = 1
            queue.append(index)

    for x in range(width):
        enqueue(x, 0)
        enqueue(x, height - 1)
    for y in range(height):
        enqueue(0, y)
        enqueue(width - 1, y)

    while queue:
        index = queue.popleft()
        x, y = index % width, index // width
        r, g, b, _ = pixels[x, y]
        if g < 150 or g - r < 30 or g - b < 30:
            continue
        pixels[x, y] = (r, g, b, 0)
        if x > 0:
            enqueue(x - 1, y)
        if x + 1 < width:
            enqueue(x + 1, y)
        if y > 0:
            enqueue(x, y - 1)
        if y + 1 < height:
            enqueue(x, y + 1)
    for y in range(height):
        for x in range(width):
            r, g, b, a = pixels[x, y]
            if a and g > r + 20 and g > b + 20 and g > 120:
                pixels[x, y] = (r, g, b, 0)
    return rgba


def write_module(part, source, width, height):
    x0, y0, x1, y1 = part["crop"]
    crop_width, crop_height = x1 - x0, y1 - y0
    module = source.crop((x0, y0, x1, y1))
    pixels = module.load()
    mask = Image.new("L", (width, height), 0)
    ImageDraw.Draw(mask).polygon(part["mask"], fill=255)
    module_alpha = ImageChops.multiply(module.getchannel("A"), mask.crop((x0, y0, x1, y1)))
    if part.get("cutouts"):
        cutout_mask = Image.new("L", (width, height), 255)
        cutout_draw = ImageDraw.Draw(cutout_mask)
        for polygon in part["cutouts"]:
            cutout_draw.polygon(polygon, fill=0)
        module_alpha = ImageChops.multiply(module_alpha, cutout_mask.crop((x0, y0, x1, y1)))
        if part["id"] in {"B01", "C01"}:
            body_mask = mask.load()
            source_pixels = source.load()
            for y in range(y0, y1):
                cutout_xs = [
                    x for x in range(x0, x1)
                    if not cutout_mask.getpixel((x, y)) and body_mask[x, y]
                ]
                if not cutout_xs:
                    continue
                color = None
                for fill_x in range(max(cutout_xs) + 8, x1):
                    if not body_mask[fill_x, y] or not cutout_mask.getpixel((fill_x, y)):
                        continue
                    candidate = source_pixels[fill_x, y]
                    if candidate[3] and min(candidate[:3]) > 150 and max(candidate[:3]) - min(candidate[:3]) < 50:
                        color = candidate
                        break
                if color:
                    for x in cutout_xs:
                        pixels[x - x0, y - y0] = color
                        module_alpha.putpixel((x - x0, y - y0), 255)
    pixels, alpha = module.load(), module_alpha.load()
    if part["id"] in {"H01", "H02"}:
        for y in range(crop_height):
            for x in range(crop_width):
                r, g, b, _ = pixels[x, y]
                cap_color = b >= r - 8 and g >= r - 90
                in_cap_region = x + x0 < 960 or y + y0 < 330
                if (part["id"] == "H01" and not cap_color) or (part["id"] == "H02" and cap_color and in_cap_region):
                    alpha[x, y] = 0
    module.putalpha(module_alpha)
    if part.get("mirror"):
        module = module.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    bounds = module.getbbox()
    if bounds is None:
        raise ValueError(f'Part {part["id"]} tidak menghasilkan piksel')
    part["trim"] = [x0 + bounds[0], y0 + bounds[1], x0 + bounds[2], y0 + bounds[3]]
    module = module.crop(bounds)
    part["imageSize"] = list(module.size)
    content = io.BytesIO()
    module.save(content, format="PNG", optimize=True)
    data = base64.b64encode(content.getvalue()).decode("ascii")
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="{module.width}" height="{module.height}" viewBox="0 0 {module.width} {module.height}">
  <image href="data:image/png;base64,{data}" width="{module.width}" height="{module.height}" image-rendering="pixelated"/>
</svg>
'''
    (MODULE_DIR / f'{part["id"]}.svg').write_text(svg, encoding="utf-8")


def main():
    MODULE_DIR.mkdir(parents=True, exist_ok=True)
    MANIFEST.parent.mkdir(parents=True, exist_ok=True)
    source = Image.open(SOURCE)
    width, height = source.size
    keyed = remove_green_background(source)
    keyed.save(TRANSPARENT_SOURCE, optimize=True)
    for part in PARTS:
        write_module(part, keyed, width, height)
    manifest = {
        "version": "1.0.0",
        "source": "assets/reference/asli.jpg",
        "canvas": {"width": width, "height": height},
        "parts": [
            {**part, "src": f"assets/parts/asli/{part['id']}.svg"}
            for part in PARTS
        ],
    }
    MANIFEST.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(f"[ASLI_MODULES_OK] generated {len(PARTS)} SVG parts")


if __name__ == "__main__":
    main()
