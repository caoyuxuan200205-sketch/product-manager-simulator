"""Produce a static deploy folder containing runtime resources, not raw artwork."""
import json
import shutil
from pathlib import Path
from urllib.parse import urlsplit

BASE = Path(__file__).resolve().parents[1]
ROOT = BASE / 'dist'
OUT = BASE / 'outputs/game-release'
manifest = json.loads((ROOT / 'game-assets.json').read_text(encoding='utf-8'))
files = {urlsplit(r['url']).path for r in manifest['resources']}
files.update(['index.html', 'game-assets.json', 'game-loader.css', 'game-loader.js', 'game-sw.js', 'h5-runtime.js'])
previous = OUT / 'game-assets.json'
if previous.is_file():
    old = json.loads(previous.read_text(encoding='utf-8'))
    obsolete = {urlsplit(r['url']).path for r in old['resources']} - files
    for name in obsolete:
        target = (OUT / name).resolve()
        if OUT.resolve() not in target.parents:
            raise ValueError('Invalid old release path: ' + name)
        if target.is_file():
            target.unlink()
for name in files:
    source, target = ROOT / name, OUT / name
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(source, target)
print(json.dumps({'path': str(OUT), 'files': len(files), 'MB': round(sum((ROOT / f).stat().st_size for f in files) / 1048576, 2)}))
