"""Crop supplied company wordmarks into compact league badges. Originals are read-only."""
import argparse
from pathlib import Path
from PIL import Image, ImageChops, ImageOps, ImageDraw

REGIONS = {
    'tencent': (.743, 0, 1, 1), 'alibaba': (0, 0, .31, 1),
    'bytedance': (0, .15, .24, 1), 'meituan': (0, 0, .36, 1),
    'jd': (0, 0, .40, 1), 'kuaishou': (0, 0, .35, 1),
    'baidu': (.34, 0, .65, 1), 'netease': (0, 0, .34, 1),
    'bilibili': (0, 0, .31, 1), 'xiaohongshu': (0, 0, 1, .68),
    'didi': (0, 0, .42, 1), 'pdd': (0, 0, .35, 1), 'ctrip': (0, 0, .38, 1),
}

def trim(im, threshold=55):
    diff = ImageChops.difference(im, Image.new('RGB', im.size, 'white'))
    box = diff.convert('L').point(lambda v: 255 if v > threshold else 0).getbbox()
    return im.crop(box) if box else im

def build(source, target):
    target.mkdir(parents=True, exist_ok=True)
    for name, region in REGIONS.items():
        raw = Image.open(source / (name + '.webp')).convert('RGBA')
        flat = Image.new('RGBA', raw.size, 'white')
        flat.alpha_composite(raw)
        im = trim(flat.convert('RGB'))
        w, h = im.size
        im = im.crop(tuple(round(v * (w if i % 2 == 0 else h)) for i, v in enumerate(region)))
        if name == 'alibaba':
            # The wordmark's A overlaps the upper-right of the separate emblem.
            ImageDraw.Draw(im).polygon([(298, 0), (im.width, 0), (im.width, 101), (298, 101)], fill='white')
        if name == 'netease':
            # Adjacent black lettering overlaps the emblem's rectangular bounds.
            pixels = list(getattr(im, 'get_flattened_data', im.getdata)())
            im.putdata([(r, g, b) if r > g * 1.45 and r > b * 1.45 else (255, 255, 255) for r, g, b in pixels])
        mark = ImageOps.contain(trim(im, 45), (160, 160), Image.Resampling.LANCZOS)
        tile = Image.new('RGB', (192, 192), 'white')
        tile.paste(mark, ((192 - mark.width) // 2, (192 - mark.height) // 2))
        tile.save(target / (name + '.webp'), quality=92, method=6)
    print(f'Imported {len(REGIONS)} supplied logos into {target}')

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    args = parser.parse_args()
    build(args.source, Path(__file__).resolve().parents[1] / 'dist/assets/league-companies')
