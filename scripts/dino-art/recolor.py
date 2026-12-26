"""기본 색 그림에서 색이 다른 공룡을 만든다. (Pillow 필요, 배포에는 쓰이지 않음)

  recolor.py <art 폴더> [종류...] [--sheet 모아보기.png]

그림의 점마다 몸 색, 볼의 분홍, 배의 크림색이 얼마나 섞였는지 푼다. 몸 색뿐인 점은 색상각을 돌리고(그늘과 무늬가
자연스럽다), 섞인 점은 몸 색이 섞인 만큼만 새 색으로 바꾼다(볼 둘레에 다른 색 테가 남지 않는다).
외곽선, 눈, 물수건, 알껍데기는 그대로 둔다.
"""
import argparse
import colorsys
import sys
from collections import Counter
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from PIL import Image, ImageChops, ImageFilter, ImageMath

sys.path.insert(0, str(Path(__file__).parent))
from cut import save  # noqa: E402

# 종류: (몸 색의 색상각, 폭), [(새 색상각, 진하기 배율, 밝기 배율), ...]   각도는 0~360
COLORS = {
    'trex': ((90, 45), [(16, 1.25, 1.15), (275, .8, 1.05)]),
    'trike': ((200, 45), [(340, 1.0, 1.08), (95, .9, 1.0)]),
    'brachio': ((42, 22), [(160, .8, .95), (330, .65, 1.02)]),
    'stego': ((26, 22), [(205, .8, 1.0), (110, .75, .95)]),
    'ankylo': ((30, 22), [(255, .8, 1.05), (150, .8, 1.0)]),
    'para': ((345, 35), [(202, .95, .98), (38, 1.45, 1.03)]),
    'raptor': ((178, 45), [(48, 1.75, 1.25), (268, .7, 1.05)]),
    'spino': ((12, 24), [(222, .75, 1.05), (135, .7, .95)]),
    'pachy': ((275, 45), [(170, 1.0, 1.0), (340, 1.2, 1.15)]),
    'dilo': ((225, 40), [(325, .8, 1.45), (145, .85, 1.28)]),
}
PINK = (238, 152, 132)


def colors_of(art, kind):
    """기쁜 새끼 그림에서 가장 흔한 몸 색과 배의 크림색"""
    (mid, width), _ = COLORS[kind]
    f = next(p for p in (art / f'{kind}-0' / 'baby-happy.webp', art / f'{kind}-0' / 'hatch.webp') if p.exists())
    im = Image.open(f).convert('RGBA')
    body, cream = Counter(), Counter()
    for n, (r, g, b, a) in im.getcolors(1 << 18):
        h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
        if a < 250:
            continue
        if .1 < s < .4 and v > .88 and 30 < h * 360 < 62:
            cream[r // 6, g // 6, b // 6] += n
        elif s > .25 and v > .55 and abs((h * 360 - mid + 180) % 360 - 180) < width:
            body[r // 6, g // 6, b // 6] += n
    return [tuple(c * 6 + 3 for c in x.most_common(1)[0][0]) for x in (body, cream)]


def shares(rgb, body, cream):
    """점의 색 p 를 p = x*몸 + y*분홍 + z*크림 으로 풀어 x, y, z 를 그림 세 장으로 낸다. 200 이 1 이고 음수는 0 이다"""
    ends, out = (body, PINK, cream), []
    for i in range(3):
        (d, e, f), (g, h, k) = ends[(i + 1) % 3], ends[(i + 2) % 3]
        row = (e * k - f * h, f * g - d * k, d * h - e * g)
        det = sum(c * v for c, v in zip(ends[i], row))
        out.append(rgb.convert('L', [v / det * 200 for v in row] + [0]))
    return out


def cheeks(h, s, v):
    """볼의 분홍이 모인 곳과 그 둘레 20점. 입안은 더 진해서 빠진다"""
    pink = ImageChops.multiply(h.point(lambda c: 255 if 14 < c * 360 / 255 < 30 else 0),
                               ImageChops.multiply(s.point(lambda c: 255 if 85 < c < 130 else 0), v.point(lambda c: 255 if c > 205 else 0)))
    return pink.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(45)).filter(ImageFilter.GaussianBlur(3))


def teal_cheeks(rgb, body, h, s, v):
    """청록 몸의 볼 둘레와, 그곳을 몸 색과 분홍 둘로만 풀었을 때의 몸 색의 양(200 이 1)"""
    def band(c, lo, hi):
        return c.point(lambda i: 255 if lo < i < hi else 0)
    pink = ImageChops.multiply(band(h, 3, 20), ImageChops.multiply(band(s, 35, 140), band(v, 185, 256)))
    near = pink.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(45)).filter(ImageFilter.GaussianBlur(3))
    r, g, _ = rgb.split()
    lo, hi = body[0] - body[1], PINK[0] - PINK[1]
    two = ImageMath.lambda_eval(lambda a: a['convert'](a['min'](a['max']((hi - (a['float'](a['r']) - a['float'](a['g']))) * 200 / (hi - lo), 0), 200), 'L'), r=r, g=g)
    warm = ImageChops.subtract(r, g).point(lambda i: 255 if i > 6 else 0)
    other = ImageChops.multiply(warm, ImageChops.lighter(band(s, 110, 256), ImageChops.multiply(band(h, 21, 45), band(s, 58, 256))))      # 눈, 입, 배
    return ImageChops.multiply(near, ImageChops.invert(other)), two


def lumps(on, w):
    """켜진 점이 서로 붙어 있는 덩어리마다 점의 번호를 낸다. on 은 지워진다"""
    for i in range(len(on)):
        if not on[i]:
            continue
        on[i], lump = 0, [i]
        for j in lump:
            for k in (j - 1, j + 1, j - w, j + w):
                if 0 <= k < len(on) and on[k]:
                    on[k] = 0
                    lump.append(k)
        yield lump


def red_body(rgb, h, s, v):
    """붉은 몸(돛과 반점까지)인 곳. 볼의 분홍과 색상각이 같아서 붉은 정도로 가르고, 혀와 입안은 뺀다"""
    r, g, _ = rgb.split()
    red = ImageMath.lambda_eval(lambda a: a['convert'](a['min'](a['max'](((a['float'](a['r']) - a['g']) / (a['r'] + 1) - .28) * 3000, 0), 255), 'L'), r=r, g=g)
    w = rgb.width
    on = bytearray(ImageChops.multiply(red.point(lambda c: 255 if c > 205 else 0), v.point(lambda c: 255 if c > 120 else 0)).tobytes())
    pale = ImageChops.multiply(s.point(lambda c: 255 if c < 135 else 0), v.point(lambda c: 255 if c > 178 else 0)).tobytes()
    cheek, drop, big = ImageChops.multiply(cheeks(h, s, v), v.point(lambda c: 255 if c > 180 else 0)).tobytes(), bytearray(len(on)), bytearray(len(on))
    for lump in lumps(on, w):       # 옅은 분홍이 반을 넘으면 혀나 볼이고, 볼 안에 있는 작은 것은 빗금이다
        size = len(lump)
        if size > 60 and sum(1 for j in lump if pale[j]) > size / 2 or size < 120 and all(cheek[j] > 128 for j in lump):
            for j in lump:
                drop[j] = 255
                big[j] = 255 if size > 300 else 0
    drop, big = (Image.frombytes('L', rgb.size, bytes(x)) for x in (drop, big))
    mouth = ImageChops.multiply(big.filter(ImageFilter.MaxFilter(51)), v.point(lambda c: 255 if c < 165 else 0))
    return ImageChops.subtract(red, ImageChops.lighter(drop.filter(ImageFilter.MaxFilter(5)), mouth))


def rosy_body(rgb):
    """분홍 몸(볏, 반점, 발바닥까지)인 곳. 볼과 배는 몸보다 파랑이 적어서 (B-G)/(R-G) 로 갈린다. 혀는 따로 떨어진 진한 덩어리다"""
    r, g, b = rgb.split()
    red, blue = r.tobytes(), b.tobytes()
    green = g.tobytes()
    tint = [(z - y) / (x - y) if x - y > 30 and x > 120 else None for x, y, z in zip(red, green, blue)]
    known = sorted(t for t in tint if t is not None)
    low = known[len(known) // 2] - .11
    out = bytearray(0 if t is None else max(0, min(255, round((t - low) * 5000))) * min(12, x - y - 30) // 12 for t, x, y in zip(tint, red, green))
    drop = bytearray(len(out))
    for lump in lumps(bytearray(t is not None for t in tint), rgb.width):
        if 60 < len(lump) < 4000 and sum(red[k] - green[k] for k in lump) > 80 * len(lump) and sum(tint[k] for k in lump) < -.05 * len(lump):
            for k in lump:
                drop[k] = 255
    for lump in lumps(bytearray(c > 0 for c in out), rgb.width):        # 볼의 빗금과 물수건 주름의 작은 조각
        if len(lump) < 80:
            for k in lump:
                out[k] = 0
    out, drop = (Image.frombytes('L', rgb.size, bytes(x)) for x in (out, drop))
    return ImageChops.subtract(out, drop.filter(ImageFilter.MaxFilter(5)))


def shell_mask(im, art):
    """hatch 그림에서 알껍데기인 곳. 모든 종류가 같은 알을 쓰므로, 다른 종류 대부분과 색이 같은 곳이다"""
    others = [o for o in (Image.open(f).convert('RGBA') for f in sorted(art.glob('*-0/hatch.webp'))) if ImageChops.difference(im, o).getbbox()]
    total = Image.new('L', im.size)
    for o in others:
        diff = ImageChops.difference(im.convert('RGB'), o.convert('RGB')).convert('L').filter(ImageFilter.BoxBlur(2))
        total = ImageChops.add(total, diff.point(lambda v: 240 // len(others) if v < 14 else 0))
    return ImageChops.multiply(total.point(lambda v: 255 if v > 150 else 0), im.getchannel('A'))


def recolor(job):
    src, out, kind, n, art, (body, cream) = job
    to, sat, val = COLORS[kind][1][n]
    h0, s0, v0 = colorsys.rgb_to_hsv(*(c / 255 for c in body))
    new = [c * 255 for c in colorsys.hsv_to_rgb(to / 360, min(1, s0 * sat), min(1, v0 * val))]
    im = Image.open(src).convert('RGBA')
    rgb = im.convert('RGB')
    x, y, z = shares(rgb, body, cream)
    h, s, v = rgb.convert('HSV').split()
    white = ImageChops.multiply(s.point(lambda c: max(0, min(255, (40 - c) * 12))), v.point(lambda c: max(0, min(255, (c - 205) * 10))))
    keep = ImageChops.multiply(v.point(lambda c: max(0, min(255, (c - 88) * 7))), ImageChops.invert(white))      # 외곽선과 눈, 물수건은 뺀다
    if v0 < .65:        # 어두운 몸: 그늘과 반점이 외곽선만큼 어둡다. 외곽선은 갈색이라 색상각으로 가른다
        near = h.point([round(255 * max(0, min(1, (32 - abs((i * 360 / 255 - h0 * 360 + 180) % 360 - 180)) / 8))) for i in range(256)])
        shade = ImageChops.multiply(near, ImageChops.multiply(s.point(lambda c: max(0, min(255, (c - 45) * 12))), v.point(lambda c: max(0, min(255, (c - 40) * 12)))))
        keep = ImageChops.lighter(keep, shade)
    if src.stem == 'hatch':
        keep = ImageChops.subtract(keep, shell_mask(im, art).filter(ImageFilter.MaxFilter(3)))

    portion = ImageMath.lambda_eval(lambda a: a['convert'](a['float'](a['x']) * 255 / (a['x'] + a['y'] + a['z'] + 1), 'L'), x=x, y=y, z=z)      # 몸 색의 몫
    mixed, x = x, ImageChops.multiply(x, portion.point(lambda k: max(0, min(255, (k - 50) * 4))))      # 배의 그늘은 그대로 둔다
    if 60 < h0 * 360 < 190:      # 초록, 청록 몸: 볼과 섞인 색이 배의 그늘과 비슷하다. 볼 가까이는 섞인 몸 색을 모두 바꾸고, 먼 황갈색은 배로 보고 그대로 둔다
        tan = h.point([round(255 * max(0, min(1, (58 - i * 360 / 255) / 8))) for i in range(256)])
        near = cheeks(h, s, v)
        if h0 * 360 > 150:
            near, mixed = teal_cheeks(rgb, body, h, s, v)
        x = Image.composite(mixed, ImageChops.multiply(x, ImageChops.invert(tan)), near)
    part = [ImageChops.subtract(ImageChops.add(c, x.point(lambda k: min(255, round(k / 200 * max(0, want - old))))),
                                x.point(lambda k: min(255, round(k / 200 * max(0, old - want))))) for c, old, want in zip(rgb.split(), body, new)]
    turn = to - h0 * 360
    whole = Image.merge('HSV', (h.point([round(((i * 360 / 255 + turn) % 360) * 255 / 360) for i in range(256)]),
                                s.point(lambda c: min(255, round(c * sat))), v.point(lambda c: min(255, round(c * val))))).convert('RGB')
    # 몸 색뿐인 점: 몸의 몫이 크거나, 색상각이 분홍과 크림보다 몸에 훨씬 가까운 점(그늘)
    gap = min(abs((colorsys.rgb_to_hsv(*(c / 255 for c in e))[0] - h0 + .5) % 1 - .5) * 360 for e in (PINK, cream))
    turned = h.point([round(255 * max(0, min(1, (gap * .55 - abs((i * 360 / 255 - h0 * 360 + 180) % 360 - 180)) / 6))) for i in range(256)])
    turned = ImageChops.multiply(turned, s.point(lambda c: max(0, min(255, (c - 60) * 10))))
    pure = ImageChops.lighter(portion.point(lambda k: max(0, min(255, (k - 183) * 6))), turned)
    done = Image.composite(whole, Image.merge('RGB', part), pure)
    if h0 * 360 < 20 and s0 > .5:
        done = Image.composite(whole, rgb, red_body(rgb, h, s, v))
    if (h0 * 360 < 10 or h0 * 360 > 340) and s0 < .5:
        done = Image.composite(whole, done, rosy_body(rgb))
    if 260 < h0 * 360 < 290:       # 보라 몸의 반들반들한 머리: 거의 흰 광택에도 분홍빛 보라가 돈다
        gloss = ImageChops.multiply(h.point(lambda c: max(0, min(255, (18 - abs(c - 219)) * 40))), ImageChops.multiply(s.point(lambda c: max(0, min(255, (c - 9) * 40))), white))
        done, keep = Image.composite(whole, done, gloss), ImageChops.lighter(keep, gloss)
    done = Image.composite(done, rgb, keep).split()
    save(Image.merge('RGBA', (*done, im.getchannel('A'))), out)
    return out


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('art')
    ap.add_argument('kinds', nargs='*')
    ap.add_argument('--sheet')
    a = ap.parse_args()
    art = Path(a.art)
    kinds = a.kinds or [k for k in COLORS if (art / f'{k}-0').exists()]
    bodies = {k: colors_of(art, k) for k in kinds}
    jobs = [(p, art / f'{k}-{n + 1}' / p.name, k, n, art, bodies[k]) for k in kinds for n in (0, 1) for p in sorted((art / f'{k}-0').glob('*.webp'))]
    with ProcessPoolExecutor() as pool:
        list(pool.map(recolor, jobs, chunksize=2))
    print(f'{len(jobs)}장')
    if a.sheet:
        s = 230
        poses = ['hatch', 'baby-happy', 'baby-sick', 'adult-happy']
        o = Image.new('RGB', (s * len(poses) * 3, s * len(kinds)), '#F6D9A8')
        for y, k in enumerate(kinds):
            for c in range(3):
                for x, p in enumerate(poses):
                    f = art / f'{k}-{c}' / f'{p}.webp'
                    if f.exists():
                        im = Image.open(f).convert('RGBA').resize((s, s), Image.LANCZOS)
                        o.paste(im, ((c * len(poses) + x) * s, y * s), im)
        o.save(a.sheet)
