"""Build a content-versioned preload manifest for the formal game entry."""
import hashlib
import json
import re
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1] / 'dist'
# Reuse the MVP's actual styles rather than maintaining a separate approximation.
combat_styles = []
for style_name in ['combat-mvp.css', 'combat-mvp-theme.css', 'combat-mvp-reference.css', 'work-activities.css', 'guidance-feedback.css', 'combat-components.css', 'combat-prep.css', 'combat-prep-theme.css', 'combat-results.css', 'onboarding-meeting.css', 'combat-tutorial.css']:
    style = (ROOT / style_name).read_text(encoding='utf-8')
    style = style.replace(':root{', ':host{').replace('body{', ':host{')
    combat_styles.append(style)
(ROOT / 'combat-view-style.js').write_text(
    '/* Generated: original MVP styles, isolated for the formal full-screen view. */\n'
    '(function(root){root.CombatViewStyles=' + json.dumps('\n'.join(combat_styles), ensure_ascii=False) + ';})(window);\n', encoding='utf-8')
shell = (ROOT / 'game-loader.html').read_text(encoding='utf-8')
# A new entry must not reuse an older cached bootstrap stylesheet or script.
for name in ['game-loader.css', 'game-loader.js', 'audio.js']:
    digest = hashlib.sha256((ROOT / name).read_bytes()).hexdigest()[:20]
    shell = re.sub(r'(["\'])' + re.escape(name) + r'\?v=[^"\s<>]+',
                   lambda match: match.group(1) + name + '?v=' + digest, shell)
(ROOT / 'index.html').write_text(shell, encoding='utf-8')
entry = json.loads((ROOT / 'game-entry.json').read_text(encoding='utf-8'))
urls = set(entry['styles'] + entry['scripts'])
urls.update(file.relative_to(ROOT).as_posix() for file in ROOT.glob('assets/office/pixel/*.webp'))
# The isolated combat preview is linked from the competition workspace.
urls.update(['combat-mvp.html', 'combat-mvp.css', 'combat-mvp-theme.css', 'combat-mvp-reference.css', 'combat-mvp-engine.js', 'combat-mvp-ui.js'])
# Standalone matchday validation uses the same production modules and an isolated tab save.
urls.update(['league-kickoff-lab.html', 'league-kickoff-lab.css', 'league-kickoff-lab.js', 'combat-lab-roster.js'])
# Every real recruit and fixed colleague can enter formal combat. Keep their
# 2.5D metadata and sprite sheets available offline, including lazy-loaded actors.
for metadata in ROOT.glob('assets/office/*/atlas.json'):
    atlas = json.loads(metadata.read_text(encoding='utf-8'))
    urls.add(str(metadata.relative_to(ROOT)).replace('\\', '/'))
    bitmap = metadata.parent / Path(atlas['image']).with_suffix('.webp')
    urls.add(str(bitmap.relative_to(ROOT)).replace('\\', '/'))
for character in ['zhao-qihang', 'lin-yue', 'zhou-yan', 'qin-feng', 'xu-zhixing', 'he-chuan']:
    urls.add('assets/office/' + character + '/atlas.json')
    urls.add('assets/office/' + character + '/atlas-v2.webp')
urls.update(str(file.relative_to(ROOT)).replace('\\', '/') + '?v=0.8.6'
            for file in ROOT.glob('assets/portraits*.webp'))
urls.add('assets/loading-poster-v1.webp')
urls.add('assets/daxuan-logo.webp')
urls.update(str(file.relative_to(ROOT)).replace('\\', '/') for file in ROOT.glob('assets/equipment/*.png'))
for src in entry['scripts']:
    file = ROOT / src.split('?')[0]
    if '/sprite-data.js' in src:
        image = re.search(r'"image"\s*:\s*"([^"]+)"', file.read_text(encoding='utf-8'))
        urls.add(str((file.parent / image[1]).with_suffix('.webp').relative_to(ROOT)).replace('\\', '/'))
seen = set()
while urls - seen:
    url = sorted(urls - seen)[0]
    seen.add(url)
    file = ROOT / urlsplit(url).path
    if not file.is_file():
        raise FileNotFoundError(url)
    if file.suffix not in ['.js', '.css']:
        continue
    text = file.read_text(encoding='utf-8')
    urls.update(re.findall(r'assets/[\w/.-]+\.(?:webp|png|jpg|mp3|ogg|m4a|mp4|webm|woff2?|ttf)', text))
    for font_url in re.findall(r'assets/fonts/[\w.-]+\.(?:woff2?|ttf)', text):
        urls.add(str(Path(font_url).parent / 'OFL.txt').replace('\\', '/'))
    # Shadow DOM views also attach stylesheet links from JavaScript templates.
    for ref in re.findall(r'href=[\'\"]([^\'\"]+\.css(?:\?[^\'\"]*)?)[\'\"]', text):
        urls.add(str(file.parent.relative_to(ROOT) / ref).replace('\\', '/').replace('/./', '/'))
    for ref in re.findall(r'(?:from\s*|import\s*\(?\s*)[\'\"]([^\'\"]+\.js(?:\?[^\'\"]*)?)[\'\"]', text):
        urls.add(str(file.parent.relative_to(ROOT) / ref).replace('\\', '/').replace('/./', '/'))
resources = []
for url in sorted(urls):
    file = ROOT / urlsplit(url).path
    data = file.read_bytes()
    kind = 'image' if file.suffix in ['.webp', '.png', '.jpg'] else 'audio' if file.suffix in ['.mp3', '.ogg', '.m4a'] else 'video' if file.suffix in ['.mp4', '.webm'] else 'style' if file.suffix == '.css' else 'font' if file.suffix in ['.woff', '.woff2', '.ttf'] else 'code'
    resources.append({'url': url, 'bytes': len(data), 'hash': hashlib.sha256(data).hexdigest()[:20], 'kind': kind})
bootstrap = [hashlib.sha256((ROOT / name).read_bytes()).hexdigest() for name in
             ['game-loader.html', 'game-loader.js', 'game-loader.css', 'game-sw.js', 'audio.js']]
version = hashlib.sha256(json.dumps([entry, resources, bootstrap], sort_keys=True).encode()).hexdigest()[:20]
manifest = {**entry, 'version': version, 'resources': resources, 'totalBytes': sum(r['bytes'] for r in resources)}
(ROOT / 'game-assets.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps({'version': version, 'resources': len(resources), 'totalMB': round(manifest['totalBytes'] / 1048576, 2)}))
