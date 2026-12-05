"""Create web-ready sibling assets without changing the source artwork."""
import json
import re
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

ROOT = Path(__file__).resolve().parents[1] / 'dist'
entry = json.loads((ROOT / 'game-entry.json').read_text(encoding='utf-8'))
sources = set(ROOT.glob('assets/portraits*.png'))
sources.update(ROOT.glob('assets/setup-*-v1.png'))
sources.update(ROOT.glob('assets/player-looks-*-v1.png'))
sources.update(ROOT.glob('assets/career-*-v1.png'))
sources.update(ROOT.glob('assets/title-real-cast-v*.png'))
sources.update(ROOT.glob('assets/loading-poster-team-v*.png'))
sources.update([ROOT / 'assets/office.png', ROOT / 'assets/title_cover.jpg',
                ROOT / 'assets/loading-poster-v1.png', ROOT / 'assets/office/player-male-atlas-v1.png',
                ROOT / 'assets/title-ensemble-v1.png', ROOT / 'assets/title-logo-v1.png',
                ROOT / 'assets/reward-hero-v1.png'])
for src in entry['scripts']:
    file = ROOT / src.split('?')[0]
    if '/sprite-data.js' in src:
        image = re.search(r'"image"\s*:\s*"([^"]+)"', file.read_text(encoding='utf-8'))
        sources.add(file.parent / image[1])
for file in list(ROOT.glob('*.js')) + list(ROOT.glob('*.css')):
    for asset in re.findall(r'assets/[\w/.-]+\.(?:png|jpg)', file.read_text(encoding='utf-8')):
        if (ROOT / asset).is_file():
            sources.add(ROOT / asset)
def convert(file):
    output = file.with_suffix('.webp')
    if not output.exists() or output.stat().st_size == 0 or output.stat().st_mtime < file.stat().st_mtime:
        with Image.open(file) as image:
            image.convert('RGBA' if image.mode == 'RGBA' or 'transparency' in image.info else 'RGB').save(output, 'WEBP', quality=92, method=4, exact=True)
    return file.stat().st_size, output.stat().st_size
with ThreadPoolExecutor(max_workers=3) as pool:
    sizes = list(pool.map(convert, sorted(sources, reverse=True)))
before, after = map(sum, zip(*sizes))
print(json.dumps({'files': len(sources), 'sourceMB': round(before / 1048576, 2),
                  'webMB': round(after / 1048576, 2)}, ensure_ascii=False))
