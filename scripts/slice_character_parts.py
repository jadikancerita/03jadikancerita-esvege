import json, math, os, pathlib, struct, zlib
from collections import deque

def read_png_rgba(path):
    raw = pathlib.Path(path).read_bytes()
    assert raw[:8] == b"\x89PNG\r\n\x1a\n", "Bukan file PNG valid"
    pos, idat, plte, trns = 8, bytearray(), None, None
    w = h = bd = ct = 0
    while pos < len(raw):
        ln = struct.unpack(">I", raw[pos:pos+4])[0]
        tp = raw[pos+4:pos+8]
        chunk = raw[pos+8:pos+8+ln]
        pos += 12 + ln
        if tp == b"IHDR":
            w, h, bd, ct = struct.unpack(">IIBB", chunk[:10])
        elif tp == b"PLTE":
            plte = chunk
        elif tp == b"tRNS":
            trns = chunk
        elif tp == b"IDAT":
            idat.extend(chunk)
        elif tp == b"IEND":
            break
    decomp = zlib.decompress(bytes(idat))
    bpp = {2: 3, 3: 1, 4: 2, 6: 4}[ct]
    stride = w * bpp
    recon = bytearray(h * stride)
    for y in range(h):
        ftype = decomp[y * (stride + 1)]
        row = decomp[y * (stride + 1) + 1 : (y + 1) * (stride + 1)]
        for x in range(stride):
            a = recon[y * stride + x - bpp] if x >= bpp else 0
            b = recon[(y - 1) * stride + x] if y > 0 else 0
            c = recon[(y - 1) * stride + x - bpp] if (y > 0 and x >= bpp) else 0
            if ftype == 0: val = row[x]
            elif ftype == 1: val = (row[x] + a) & 0xFF
            elif ftype == 2: val = (row[x] + b) & 0xFF
            elif ftype == 3: val = (row[x] + ((a + b) >> 1)) & 0xFF
            else:
                p = a + b - c
                pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
                pr = a if (pa <= pb and pa <= pc) else (b if pb <= pc else c)
                val = (row[x] + pr) & 0xFF
            recon[y * stride + x] = val
    out = bytearray(w * h * 4)
    for i in range(w * h):
        if ct == 6:
            out[i*4:i*4+4] = recon[i*4:i*4+4]
        elif ct == 2:
            out[i*4:i*4+3] = recon[i*3:i*3+3]; out[i*4+3] = 255
        elif ct == 4:
            g = recon[i*2]; out[i*4:i*4+4] = bytes([g, g, g, recon[i*2+1]])
        elif ct == 3:
            idx = recon[i]; out[i*4:i*4+3] = plte[idx*3:idx*3+3]
            out[i*4+3] = trns[idx] if (trns and idx < len(trns)) else 255
    return w, h, out

def write_png_rgba(path, w, h, rgba):
    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
    raw = bytearray()
    for y in range(h):
        raw.append(0)
        raw.extend(rgba[y*w*4:(y+1)*w*4])
    ihdr = struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(bytes(raw), 6)) + chunk(b"IEND", b"")
    pathlib.Path(path).write_bytes(png)

def remove_bg_flood(w, h, rgba, tol=30):
    corners = [(0,0), (w-1,0), (0,h-1), (w-1,h-1)]
    vis = bytearray(w * h)
    q = deque()
    for cx, cy in corners:
        idx = cy * w + cx
        if rgba[idx*4+3] > 200:
            vis[idx] = 1; q.append((cx, cy, rgba[idx*4], rgba[idx*4+1], rgba[idx*4+2]))
    while q:
        x, y, br, bg, bb = q.popleft()
        i = y * w + x
        rgba[i*4+3] = 0
        for nx, ny in ((x-1,y),(x+1,y),(x,y-1),(x,y+1)):
            if 0 <= nx < w and 0 <= ny < h:
                ni = ny * w + nx
                if not vis[ni] and rgba[ni*4+3] > 200:
                    dr = rgba[ni*4] - br; dg = rgba[ni*4+1] - bg; db = rgba[ni*4+2] - bb
                    if dr*dr + dg*dg + db*db <= tol*tol:
                        vis[ni] = 1; q.append((nx, ny, br, bg, bb))

def crop_rgba(w, h, rgba, x0, y0, x1, y1, pad=4):
    x0, y0 = max(0, x0 - pad), max(0, y0 - pad)
    x1, y1 = min(w, x1 + pad), min(h, y1 + pad)
    cw, ch = max(2, x1 - x0), max(2, y1 - y0)
    out = bytearray(cw * ch * 4)
    for y in range(ch):
        src_off = ((y0 + y) * w + x0) * 4
        out[y*cw*4:(y+1)*cw*4] = rgba[src_off:src_off + cw*4]
    return cw, ch, out

def find_components(w, h, rgba):
    vis = bytearray(w * h); boxes = []
    for y in range(h):
        for x in range(w):
            i = y * w + x
            if rgba[i*4+3] > 128 and not vis[i]:
                q = deque([(x, y)]); vis[i] = 1
                minx = maxx = x; miny = maxy = y; area = 0
                while q:
                    cx, cy = q.popleft(); area += 1
                    minx, maxx = min(minx, cx), max(maxx, cx)
                    miny, maxy = min(miny, cy), max(maxy, cy)
                    for nx, ny in ((cx-1,cy),(cx+1,cy),(cx,cy-1),(cx,cy+1)):
                        if 0 <= nx < w and 0 <= ny < h:
                            ni = ny * w + nx
                            if not vis[ni] and rgba[ni*4+3] > 128:
                                vis[ni] = 1; q.append((nx, ny))
                if area >= 24:
                    boxes.append((minx, miny, maxx + 1, maxy + 1, area))
    return boxes

def make_rect_part(w, h, fill, border=(24, 24, 32, 255), stripe=None):
    buf = bytearray(w * h * 4)
    for y in range(h):
        for x in range(w):
            i = (y * w + x) * 4
            if x < 2 or x >= w - 2 or y < 2 or y >= h - 2:
                buf[i:i+4] = bytes(border)
            elif stripe and ((x // 8 + y // 8) % 2 == 0):
                buf[i:i+4] = bytes(stripe)
            else:
                buf[i:i+4] = bytes(fill)
    return w, h, buf

def generate_16_parts(src_path, out_dir):
    out = pathlib.Path(out_dir); out.mkdir(parents=True, exist_ok=True)
    mode = "fallback_16_parts"
    if src_path and pathlib.Path(src_path).is_file() and pathlib.Path(src_path).suffix.lower() == ".png":
        w, h, rgba = read_png_rgba(src_path)
        remove_bg_flood(w, h, rgba)
        boxes = sorted(find_components(w, h, rgba), key=lambda b: (b[1] // max(1, h // 3), b[0]))
        if len(boxes) >= 5:
            mode = f"sliced_from_{pathlib.Path(src_path).name}"
            hb = boxes[0]
            hy = hb[1] + int((hb[3] - hb[1]) * 0.44)
            write_png_rgba(out / "H01.png", *crop_rgba(w, h, rgba, hb[0], hb[1], hb[2], hy, 3))
            hw, hh, hrgba = crop_rgba(w, h, rgba, hb[0], hy - 2, hb[2], hb[3], 3)
            write_png_rgba(out / "H02.png", hw, hh, hrgba)
            write_png_rgba(out / "H03.png", *make_rect_part(18, 8, (255, 255, 255, 255), (20, 20, 28, 255)))
            h04 = bytearray(hrgba)
            ey = max(2, hh // 2)
            for ex in range(max(4, hw // 3), min(hw - 4, (hw * 3) // 4)):
                off = (ey * hw + ex) * 4; h04[off:off+4] = b"\x1c\x18\x18\xff"
            write_png_rgba(out / "H04.png", hw, hh, h04)
            tb = max(boxes[1:], key=lambda b: (b[2]-b[0])*(b[3]-b[1]))
            wy = tb[1] + int((tb[3] - tb[1]) * 0.54)
            write_png_rgba(out / "B01.png", *crop_rgba(w, h, rgba, tb[0], tb[1], tb[2], wy + 4, 3))
            write_png_rgba(out / "C01.png", *crop_rgba(w, h, rgba, tb[0], wy - 4, tb[2], tb[3], 3))
            limbs = [b for b in boxes[1:] if b != tb]
            limbs.sort(key=lambda b: (b[1], b[0]))
            arms = limbs[:2] if len(limbs) >= 2 else [tb, tb]
            legs = limbs[2:4] if len(limbs) >= 4 else [tb, tb]
            for idx, ab in enumerate(arms):
                el = ab[1] + int((ab[3] - ab[1]) * 0.48)
                u_id, l_id = ("A01", "A02") if idx == 0 else ("A03", "A04")
                write_png_rgba(out / f"{u_id}.png", *crop_rgba(w, h, rgba, ab[0], ab[1], ab[2], el + 3, 3))
                write_png_rgba(out / f"{l_id}.png", *crop_rgba(w, h, rgba, ab[0], el - 3, ab[2], ab[3], 3))
            for idx, lb in enumerate(legs):
                kn = lb[1] + int((lb[3] - lb[1]) * 0.46)
                an = lb[1] + int((lb[3] - lb[1]) * 0.84)
                u_id, l_id, f_id = ("L01", "L02", "F01") if idx == 0 else ("L03", "L04", "F02")
                write_png_rgba(out / f"{u_id}.png", *crop_rgba(w, h, rgba, lb[0], lb[1], lb[2], kn + 3, 3))
                write_png_rgba(out / f"{l_id}.png", *crop_rgba(w, h, rgba, lb[0], kn - 3, lb[2], an + 2, 3))
                write_png_rgba(out / f"{f_id}.png", *crop_rgba(w, h, rgba, lb[0], an - 2, lb[2], lb[3], 3))
    if mode == "fallback_16_parts":
        specs = {
            "H01": (54, 24, (32, 34, 42, 255), None), "H02": (48, 46, (226, 174, 134, 255), None),
            "H03": (18, 8, (250, 250, 252, 255), None), "H04": (18, 6, (186, 134, 98, 255), None),
            "B01": (58, 72, (238, 232, 214, 255), None), "C01": (62, 78, (46, 125, 78, 255), (34, 96, 58, 255)),
            "A01": (22, 42, (238, 232, 214, 255), None), "A02": (20, 44, (226, 174, 134, 255), None),
            "A03": (22, 42, (222, 216, 198, 255), None), "A04": (20, 44, (210, 158, 120, 255), None),
            "L01": (26, 48, (42, 112, 70, 255), None), "L02": (22, 46, (226, 174, 134, 255), None),
            "L03": (26, 48, (35, 96, 60, 255), None), "L04": (22, 46, (210, 158, 120, 255), None),
            "F01": (36, 16, (118, 74, 44, 255), None), "F02": (36, 16, (98, 60, 34, 255), None)
        }
        for pid, (pw, ph, col, st) in specs.items():
            write_png_rgba(out / f"{pid}.png", *make_rect_part(pw, ph, col, stripe=st))
    return mode
