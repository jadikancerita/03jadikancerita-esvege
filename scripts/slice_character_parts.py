import math, pathlib, struct, zlib
from collections import deque

def load_image_rgba(path):
    try:
        from PIL import Image
        im = Image.open(path).convert("RGBA")
        return im.width, im.height, bytearray(im.tobytes())
    except Exception:
        raw = pathlib.Path(path).read_bytes()
        assert raw[:8] == b"\x89PNG\r\n\x1a\n", "Format gambar harus PNG/Pillow"
        pos, idat, plte, trns, w, h, ct = 8, bytearray(), None, None, 0, 0, 0
        while pos < len(raw):
            ln = struct.unpack(">I", raw[pos:pos+4])[0]
            tp, chunk = raw[pos+4:pos+8], raw[pos+8:pos+8+ln]
            pos += 12 + ln
            if tp == b"IHDR": w, h, _, ct = struct.unpack(">IIBB", chunk[:10])
            elif tp == b"PLTE": plte = chunk
            elif tp == b"tRNS": trns = chunk
            elif tp == b"IDAT": idat.extend(chunk)
            elif tp == b"IEND": break
        decomp = zlib.decompress(bytes(idat))
        bpp = {2: 3, 3: 1, 4: 2, 6: 4}[ct]
        stride, recon, out = w * bpp, bytearray(h * w * bpp), bytearray(w * h * 4)
        for y in range(h):
            ft, row = decomp[y * (stride + 1)], decomp[y * (stride + 1) + 1 : (y + 1) * (stride + 1)]
            for x in range(stride):
                a = recon[y * stride + x - bpp] if x >= bpp else 0
                b = recon[(y - 1) * stride + x] if y > 0 else 0
                c = recon[(y - 1) * stride + x - bpp] if (y > 0 and x >= bpp) else 0
                if ft == 0: v = row[x]
                elif ft == 1: v = (row[x] + a) & 0xFF
                elif ft == 2: v = (row[x] + b) & 0xFF
                elif ft == 3: v = (row[x] + ((a + b) >> 1)) & 0xFF
                else:
                    p = a + b - c; pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
                    v = (row[x] + (a if (pa <= pb and pa <= pc) else (b if pb <= pc else c))) & 0xFF
                recon[y * stride + x] = v
        for i in range(w * h):
            if ct == 6: out[i*4:i*4+4] = recon[i*4:i*4+4]
            elif ct == 2: out[i*4:i*4+3] = recon[i*3:i*3+3]; out[i*4+3] = 255
            elif ct == 4: g = recon[i*2]; out[i*4:i*4+4] = bytes([g, g, g, recon[i*2+1]])
            elif ct == 3: idx = recon[i]; out[i*4:i*4+3] = plte[idx*3:idx*3+3]; out[i*4+3] = trns[idx] if (trns and idx < len(trns)) else 255
        return w, h, out

def write_png_rgba(path, w, h, rgba):
    chunk = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
    raw = bytearray()
    for y in range(h): raw.append(0); raw.extend(rgba[y*w*4:(y+1)*w*4])
    ihdr = struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)
    pathlib.Path(path).write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(bytes(raw), 6)) + chunk(b"IEND", b""))

def remove_bg_edges(w, h, rgba, tol=34):
    vis, q = bytearray(w * h), deque()
    for x in range(w):
        for y in (0, h - 1):
            i = y * w + x
            if rgba[i*4+3] > 200 and not vis[i]: vis[i] = 1; q.append((x, y, rgba[i*4], rgba[i*4+1], rgba[i*4+2]))
    for y in range(h):
        for x in (0, w - 1):
            i = y * w + x
            if rgba[i*4+3] > 200 and not vis[i]: vis[i] = 1; q.append((x, y, rgba[i*4], rgba[i*4+1], rgba[i*4+2]))
    while q:
        x, y, br, bg, bb = q.popleft()
        rgba[(y * w + x)*4 + 3] = 0
        for nx, ny in ((x-1,y),(x+1,y),(x,y-1),(x,y+1)):
            if 0 <= nx < w and 0 <= ny < h:
                ni = ny * w + nx
                if not vis[ni] and rgba[ni*4+3] > 200:
                    if (rgba[ni*4]-br)**2 + (rgba[ni*4+1]-bg)**2 + (rgba[ni*4+2]-bb)**2 <= tol*tol:
                        vis[ni] = 1; q.append((nx, ny, br, bg, bb))

def crop_rgba(w, h, rgba, x0, y0, x1, y1, pad=3):
    x0, y0, x1, y1 = max(0, int(x0)-pad), max(0, int(y0)-pad), min(w, int(x1)+pad), min(h, int(y1)+pad)
    cw, ch = max(2, x1 - x0), max(2, y1 - y0)
    out = bytearray(cw * ch * 4)
    for y in range(ch): out[y*cw*4:(y+1)*cw*4] = rgba[((y0+y)*w+x0)*4:((y0+y)*w+x0+cw)*4]
    return cw, ch, out

def find_components(w, h, rgba):
    vis, boxes, min_area = bytearray(w * h), [], max(32, (w * h) // 4500)
    for y in range(h):
        for x in range(w):
            i = y * w + x
            if rgba[i*4+3] > 128 and not vis[i]:
                q = deque([(x, y)]); vis[i] = 1; x0 = x1 = x; y0 = y1 = y; area = 0
                while q:
                    cx, cy = q.popleft(); area += 1
                    x0, x1, y0, y1 = min(x0, cx), max(x1, cx), min(y0, cy), max(y1, cy)
                    for nx, ny in ((cx-1,cy),(cx+1,cy),(cx,cy-1),(cx,cy+1)):
                        if 0 <= nx < w and 0 <= ny < h and not vis[ny*w+nx] and rgba[(ny*w+nx)*4+3] > 128:
                            vis[ny*w+nx] = 1; q.append((nx, ny))
                if area >= min_area: boxes.append((x0, y0, x1 + 1, y1 + 1, area))
    return boxes

def generate_16_parts(src_path, out_dir):
    out = pathlib.Path(out_dir); out.mkdir(parents=True, exist_ok=True)
    w, h, rgba = load_image_rgba(src_path)
    remove_bg_edges(w, h, rgba)
    boxes = find_components(w, h, rgba)
    if len(boxes) >= 4:
        tb = max(boxes, key=lambda b: b[4])
        rem = [b for b in boxes if b != tb]
        hb = min(rem, key=lambda b: (b[1] + b[3]) * 0.5 + abs((b[2]-b[0]) - (b[3]-b[1])) * 0.4)
        limbs = [b for b in rem if b != hb]
        limbs.sort(key=lambda b: (b[1] + b[3]) * 0.5)
        arms = sorted(limbs[:2], key=lambda b: b[0], reverse=True) if len(limbs) >= 2 else [tb, tb]
        legs = sorted(limbs[2:4], key=lambda b: b[0]) if len(limbs) >= 4 else [tb, tb]
    else:
        xs = [x for y in range(h) for x in range(w) if rgba[(y*w+x)*4+3] > 128]
        ys = [y for y in range(h) for x in range(w) if rgba[(y*w+x)*4+3] > 128]
        bx0, bx1, by0, by1 = min(xs), max(xs)+1, min(ys), max(ys)+1
        bw, bh = bx1 - bx0, by1 - by0
        hb = (bx0 + bw*0.2, by0, bx0 + bw*0.8, by0 + bh*0.28, 1)
        tb = (bx0 + bw*0.18, by0 + bh*0.26, bx0 + bw*0.82, by0 + bh*0.68, 1)
        arms = [(bx0, by0 + bh*0.28, bx0 + bw*0.35, by0 + bh*0.62, 1)] * 2
        legs = [(bx0 + bw*0.2, by0 + bh*0.64, bx0 + bw*0.52, by1, 1), (bx0 + bw*0.48, by0 + bh*0.64, bx0 + bw*0.8, by1, 1)]
    hy = hb[1] + (hb[3] - hb[1]) * 0.43
    write_png_rgba(out / "H01.png", *crop_rgba(w, h, rgba, hb[0], hb[1], hb[2], hy, 2))
    hw, hh, hrgba = crop_rgba(w, h, rgba, hb[0], hy - 2, hb[2], hb[3], 2)
    write_png_rgba(out / "H02.png", hw, hh, hrgba)
    write_png_rgba(out / "H03.png", 2, 2, bytearray(16))
    ci = (min(hh - 1, int(hh * 0.66)) * hw + min(hw - 1, int(hw * 0.68))) * 4
    sr, sg, sb = (hrgba[ci], hrgba[ci+1], hrgba[ci+2]) if hrgba[ci+3] > 200 else (218, 168, 128)
    ew, eh = max(12, hw // 3), max(4, hh // 8)
    ebuf = bytearray(ew * eh * 4)
    for y in range(eh):
        for x in range(ew):
            ebuf[(y*ew+x)*4:(y*ew+x)*4+4] = bytes([28, 24, 24, 255] if y == eh // 2 else [sr, sg, sb, 255])
    write_png_rgba(out / "H04.png", ew, eh, ebuf)
    wy = tb[1] + (tb[3] - tb[1]) * 0.54
    write_png_rgba(out / "B01.png", *crop_rgba(w, h, rgba, tb[0], tb[1], tb[2], wy + 3, 2))
    write_png_rgba(out / "C01.png", *crop_rgba(w, h, rgba, tb[0], wy - 3, tb[2], tb[3], 2))
    for i, ab in enumerate(arms):
        el = ab[1] + (ab[3] - ab[1]) * 0.48
        u, l = ("A01", "A02") if i == 0 else ("A03", "A04")
        write_png_rgba(out / f"{u}.png", *crop_rgba(w, h, rgba, ab[0], ab[1], ab[2], el + 3, 2))
        write_png_rgba(out / f"{l}.png", *crop_rgba(w, h, rgba, ab[0], el - 3, ab[2], ab[3], 2))
    for i, lb in enumerate(legs):
        kn, an = lb[1] + (lb[3] - lb[1]) * 0.46, lb[1] + (lb[3] - lb[1]) * 0.84
        u, l, f = ("L01", "L02", "F01") if i == 0 else ("L03", "L04", "F02")
        write_png_rgba(out / f"{u}.png", *crop_rgba(w, h, rgba, lb[0], lb[1], lb[2], kn + 3, 2))
        write_png_rgba(out / f"{l}.png", *crop_rgba(w, h, rgba, lb[0], kn - 3, lb[2], an + 2, 2))
        write_png_rgba(out / f"{f}.png", *crop_rgba(w, h, rgba, lb[0], an - 2, lb[2], lb[3], 2))
    return f"sliced_from_{pathlib.Path(src_path).name}_boxes_{len(boxes)}"
