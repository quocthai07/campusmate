"""Validate SVG structure, Figma-friendly primitives, and semantic contrast pairs."""
from pathlib import Path
import json
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
TOKEN_SOURCE = ROOT.parents[1] / 'mobile' / 'src' / 'theme' / 'tokens.json'
tokens = json.loads(TOKEN_SOURCE.read_text(encoding='utf-8'))
errors, rows = [], []

def luminance(color):
    rgb = [int(color[i:i+2], 16) / 255 for i in (1, 3, 5)]
    rgb = [v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in rgb]
    return sum(a*b for a, b in zip(rgb, [.2126, .7152, .0722]))

def contrast(a, b):
    a, b = sorted([luminance(a), luminance(b)])
    return (b + .05) / (a + .05)

for mode, colors in tokens['colors'].items():
    pairs = [(text, bg, 4.5) for text in ['text', 'textSecondary', 'textMuted'] for bg in ['background', 'surface', 'surfaceSecondary']]
    pairs += [('onPrimary', 'primary', 4.5), ('onPrimary', 'primaryPressed', 4.5), ('primary', 'primarySubtle', 4.5), ('onAccent', 'accent', 4.5), ('accentText', 'accentSurface', 4.5)]
    pairs += [(s, s + 'Surface', 4.5) for s in ['success', 'warning', 'error', 'info']]
    pairs += [('controlBorder', 'surface', 3), ('focusRing', 'surface', 3)]
    for fg, bg, minimum in pairs:
        ratio = contrast(colors[fg], colors[bg])
        rows.append({'mode': mode, 'foreground': fg, 'background': bg, 'ratio': round(ratio, 2), 'minimum': minimum})
        if ratio < minimum:
            errors.append(f'{mode}: {fg}/{bg} {ratio:.2f} < {minimum}')

files = sorted(ROOT.glob('*.svg')) + sorted((ROOT / 'screens').glob('*.svg'))
for path in files:
    tree = ET.parse(path)
    ids = set()
    for el in tree.iter():
        name = el.tag.split('}')[-1]
        if name in ['foreignObject', 'filter', 'use', 'script', 'image']:
            errors.append(f'{path.name}: unsupported/embedded element {name}')
        id_ = el.get('id')
        if id_:
            if id_ in ids:
                errors.append(f'{path.name}: duplicate id {id_}')
            ids.add(id_)
        if name == 'text' and float(el.get('font-size', '16')) < 12:
            errors.append(f'{path.name}: font size <12')
report = {'svgFiles': len(files), 'contrastPairs': rows, 'errors': errors, 'scope': 'Static SVG/XML and selected semantic pairs; not an interactive app or Figma import test.'}
(ROOT / 'validation-report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps({'svgFiles': len(files), 'contrastPairsChecked': len(rows), 'errors': errors}, ensure_ascii=False, indent=2))
raise SystemExit(1 if errors else 0)
