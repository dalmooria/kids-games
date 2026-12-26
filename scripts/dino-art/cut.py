"""agy 가 그린 그림의 단색 배경을 지우고, 칸을 나누고, 512x512 WebP 로 줄인다. (Pillow 필요, 배포에는 쓰이지 않음)

  cut.py kind  <원본 폴더>/<종류> <art 폴더>          한 종의 9장을 <종류>-0 에 만든다. 배경색은 brief.py 를 따른다
  cut.py hatch <원본> <출력.webp> [--key cyan|magenta]
  cut.py sheet <원본> <출력 폴더> --names a,b,c,d [--grid 2x2] [--key ...] [--center]
  cut.py place <원본> <출력.webp>                    배경 그림. 지우거나 자르지 않는다
  cut.py check <폴더> [--sheet 모아보기.png]          남은 배경색, 가장자리, 크기를 검사한다
"""
import argparse
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from PIL import Image, ImageChops, ImageFilter, ImageMath, ImageStat

SIZE, FLOOR, EGG_W = 512, 480, 250      # 발이 닿는 높이, 알의 폭(모든 hatch 와 props/egg 가 같다)
KEYS = {'cyan': (0, 255, 255), 'magenta': (255, 0, 255)}
EVEN = {'raptor': (130, 230)}           # 자세마다 몸 색이 조금씩 다르게 온 종: 몸 색의 색상각 범위


def nearness(rgb, key):
    """배경색에 가까울수록 255"""
    r, g, b = rgb.split()[:3]
    pair, other = ((g, b), r) if key == 'cyan' else ((r, b), g)
    return ImageChops.subtract(ImageChops.darker(*pair), other)


def cut(path, key):
    rgb = Image.open(path).convert('RGB')
    near = nearness(rgb, key)
    # 배경색이 뚜렷한 곳과 그 둘레 4점까지만 지운다. 그림 안쪽의 물수건, 분홍 볼, 파란 물건은 그대로 둔다
    zone = near.point(lambda v: 255 if v > 90 else 0).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MaxFilter(5))
    alpha = near.point(lambda v: 255 - round(max(0, min(1, (v / 255 - 0.04) / 0.86)) * 255))
    alpha = alpha.point(lambda v: 0 if v < 6 else v)
    alpha = Image.composite(alpha, Image.new('L', alpha.size, 255), zone)
    out = []
    for c, bg in zip(rgb.split(), KEYS[key]):       # 가장자리에 섞인 배경색을 뺀다
        out.append(ImageMath.lambda_eval(
            lambda a: a['convert'](a['min'](a['max']((a['float'](a['c']) - (255 - a['float'](a['a'])) * bg / 255) * 255 / a['max'](a['float'](a['a']), 1), 0), 255), 'L'),
            c=c, a=alpha))
    return Image.merge('RGBA', (*out, alpha))


def box(im, level=40):
    return im.getchannel('A').point(lambda v: 255 if v > level else 0).getbbox()


def splits(alpha, n, axis):
    """칸 사이의 가장 빈 줄을 찾는다"""
    w, h = alpha.size
    length = w if axis == 'x' else h
    line = alpha.resize((w, 1) if axis == 'x' else (1, h), Image.BOX)
    v = list(line.tobytes())
    at = [0]
    for i in range(1, n):
        mid, span = length * i // n, length // (n * 5)
        best = min(range(mid - span, mid + span), key=lambda p: (v[p], abs(p - mid)))
        if v[best] > 0:
            print(f'경고: {axis}축 {i}번째 칸 사이가 비어 있지 않음 ({v[best]})', file=sys.stderr)
        at.append(best)
    return at + [length]


def put(im, scale, floor=True, cx=None):
    b = box(im)
    part = im.crop(b)
    part = part.resize((max(1, round(part.width * scale)), max(1, round(part.height * scale))), Image.LANCZOS)
    out = Image.new('RGBA', (SIZE, SIZE))
    left = SIZE // 2 - (part.width // 2 if cx is None else round((cx - b[0]) * scale))
    out.paste(part, (left, FLOOR - part.height if floor else (SIZE - part.height) // 2))
    return out


def save(im, path, quality=85):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    im.save(path, quality=quality, method=4)


def hatch(a):
    im = cut(a.src, a.key)
    l, t, r, b = box(im)
    shell = box(im.crop((0, b - (b - t) // 4, im.width, b)))       # 아래쪽 껍데기의 폭과 가운데
    save(put(im, EGG_W / (shell[2] - shell[0]), cx=(shell[0] + shell[2]) / 2), a.out)


def sheet(a):
    im = cut(a.src, a.key)
    cols, rows = map(int, a.grid.split('x'))
    xs, ys = splits(im.getchannel('A'), cols, 'x'), splits(im.getchannel('A'), rows, 'y')
    cells = [im.crop((xs[i], ys[j], xs[i + 1], ys[j + 1])) for j in range(rows) for i in range(cols)]
    boxes = [box(c) for c in cells]
    fit = [min(488 / (b[2] - b[0]), 448 / (b[3] - b[1])) for b in boxes]
    for name, c, f in zip(a.names.split(','), cells, fit):
        save(put(c, f if a.center else min(fit), floor=not a.center), Path(a.out) / f'{name}.webp')


def even(folder, lo, hi):
    """모든 자세의 몸 색을 기쁜 새끼의 색상각과 진하기에 맞춘다"""
    lo, hi = lo * 255 // 360, hi * 255 // 360

    def body(im):
        h, s, v = im.convert('RGB').convert('HSV').split()
        m = ImageChops.multiply(h.point(lambda c: 255 if lo < c < hi else 0), s.point(lambda c: max(0, min(255, (c - 25) * 12))))
        solid = ImageChops.multiply(m, ImageChops.multiply(v.point(lambda c: 255 if c > 115 else 0), im.getchannel('A'))).point(lambda c: 255 if c > 200 else 0)
        return h, s, v, m, ImageStat.Stat(h, solid).median[0], ImageStat.Stat(s, solid).median[0]

    want = body(Image.open(folder / 'baby-happy.webp').convert('RGBA'))[4:]
    for f in sorted(folder.glob('*.webp')):
        im = Image.open(f).convert('RGBA')
        h, s, v, m, h0, s0 = body(im)
        if abs(want[0] - h0) > 4:
            to = Image.merge('HSV', (h.point(lambda c: (c + want[0] - h0) % 256), s.point(lambda c: min(255, round(c * want[1] / s0))), v)).convert('RGB')
            save(Image.merge('RGBA', (*Image.composite(to, im.convert('RGB'), m).split(), im.getchannel('A'))), f)


def kind(a):
    from brief import KINDS
    src, name = Path(a.src), Path(a.src).name
    out, key = Path(a.out) / f'{name}-0', next(k for k, c in KEYS.items() if '#%02X%02X%02X' % c == KINDS[name][1])
    hatch(argparse.Namespace(src=src / f'{name}_hatch.png', out=out / 'hatch.webp', key=key))
    for age in ('baby', 'adult'):
        if (src / f'{age}.png').exists():
            names = ','.join(f'{age}-{x}' for x in ('happy', 'sad', 'sick', 'sleep'))
            sheet(argparse.Namespace(src=src / f'{age}.png', out=out, key=key, names=names, grid='2x2', center=False))
    if name in EVEN and (src / 'baby.png').exists():        # 새끼 그림이 아직이면 맞출 색이 없다
        even(out, *EVEN[name])


def place(a):
    save(Image.open(a.src).convert('RGB'), a.out, 80)       # 자르기는 화면(CSS)에서 한다


def look(path):
    im = Image.open(path)
    if im.width > im.height:                # 배경 그림
        return path, []
    im = im.convert('RGBA')
    bad, alpha = [], im.getchannel('A')
    solid = alpha.point(lambda v: 255 if v > 40 else 0)
    # 파란 몸은 60 안팎이라 배경으로 세지 않는다
    for key in KEYS:
        left = ImageChops.multiply(nearness(im.convert('RGB'), key).point(lambda v: 255 if v > 100 else 0), solid)
        n = left.histogram()[255]
        if n > 12:
            bad.append(f'{key} {n}점')
    b = box(im)
    if im.size != (SIZE, SIZE):
        bad.append(f'크기 {im.size}')
    if not b or b[0] < 2 or b[1] < 2 or b[2] > SIZE - 2 or b[3] > SIZE - 2:
        bad.append(f'가장자리 {b}')
    if path.stat().st_size > 60 * 1024:
        bad.append(f'{path.stat().st_size // 1024}KB')
    return path, bad


def check(a):
    files = sorted(Path(a.src).rglob('*.webp'))
    with ProcessPoolExecutor() as pool:
        found = [(p, bad) for p, bad in pool.map(look, files, chunksize=8) if bad]
    for p, bad in found:
        print(p, ', '.join(bad))
    print(f'{len(files)}장, 어긋남 {len(found)}, 모두 {sum(p.stat().st_size for p in files) / 1e6:.1f}MB')
    if a.sheet:
        cols, s = 9, 200
        out = Image.new('RGB', (cols * s, -(-len(files) // cols) * s), '#F6D9A8')
        for i, p in enumerate(files):
            im = Image.open(p).convert('RGBA').resize((s, s), Image.LANCZOS)
            out.paste(im, (i % cols * s, i // cols * s), im)
        out.save(a.sheet)
    sys.exit(1 if found else 0)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('do', choices=['kind', 'hatch', 'sheet', 'place', 'check'])
    ap.add_argument('src')
    ap.add_argument('out', nargs='?')
    ap.add_argument('--key', choices=KEYS, default='cyan')
    ap.add_argument('--grid', default='2x2')
    ap.add_argument('--names', default='')
    ap.add_argument('--center', action='store_true')
    ap.add_argument('--sheet')
    args = ap.parse_args()
    {'kind': kind, 'hatch': hatch, 'sheet': sheet, 'place': place, 'check': check}[args.do](args)
