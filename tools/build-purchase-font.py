"""Build a small, offline-ready Noto Sans SC variable font for the purchase sheet.

Source: https://github.com/google/fonts/tree/main/ofl/notosanssc (SIL OFL 1.1).
Pass --font when the source font is not installed at the default Windows path.
"""
import argparse
import string
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

BASE = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--font', type=Path, default=Path('C:/Windows/Fonts/NotoSansSC-VF.ttf'))
args = parser.parse_args()
font = TTFont(args.font)
text = (BASE / 'dist/game-purchase.js').read_text(encoding='utf-8-sig')
text += (BASE / 'dist/game-purchase.css').read_text(encoding='utf-8-sig')
text += (BASE / 'dist/title-ui.js').read_text(encoding='utf-8-sig')
text += string.printable + '¥￥·›↗✕♛（）。，：！、—'
options = subset.Options()
options.name_IDs = ['*']
options.name_languages = ['*']
options.name_legacy = True
subsetter = subset.Subsetter(options=options)
subsetter.populate(text=text)
subsetter.subset(font)
# Give the subset its own family while preserving source copyright/license records.
names = {1: 'PM UI Sans', 2: 'Regular', 3: 'PMUISans-Variable-1',
         4: 'PM UI Sans Variable', 6: 'PMUISans-Variable',
         16: 'PM UI Sans', 17: 'Regular'}
for record in font['name'].names:
    if record.nameID in names:
        record.string = names[record.nameID].encode(record.getEncoding())
font.flavor = 'woff'
output = BASE / 'dist/assets/fonts/pm-ui-sans.woff'
output.parent.mkdir(parents=True, exist_ok=True)
font.save(output)
missing = set(map(ord, text)) - set(font.getBestCmap())
# Decorative crown/close symbols can use the platform's symbol-font fallback.
missing = {value for value in missing if chr(value).isprintable()} - {0x265B, 0x2715}
if missing:
    raise ValueError('Missing purchase glyphs: ' + ', '.join(hex(v) for v in sorted(missing)))
print(f'Purchase variable font: {output.stat().st_size:,} bytes; {len(font.getBestCmap())} glyphs')
