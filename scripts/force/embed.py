"""Embed the figure questions for 滑車と輪軸の計算 / てこの計算 and their drawing runtime.

Run order (same as other science content):
python scripts/force/embed.py → python scripts/history/embed.py →
python scripts/practice/embed.py → python scripts/practice/embed_science.py →
python scripts/prototype/embed.py → python scripts/design/build_summary.py →
python scripts/design/embed.py → python scripts/parent/embed.py
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).parent))
from questions import build  # noqa: E402

PAGE = ROOT / 'yuika-review-v2.html'
START, END = '// FORCE_START\n', '// FORCE_END\n'

s = PAGE.read_text()
m = re.search(r'const QUESTIONS=(\[.*?\n\]);', s, re.S)
qs = [q for q in json.loads(m[1]) if not q['id'].startswith(('pulley-calc-', 'lever-calc-'))] + build()
s = s[:m.start(1)] + json.dumps(qs, ensure_ascii=False, indent=2) + s[m.end(1):]
body = Path(__file__).with_name('runtime.js').read_text()
if START in s:
    before, rest = s.split(START)
    _, after = rest.split(END)
    s = before + START + body + END + after
else:
    s = s.replace('// HEAT_END\n', '// HEAT_END\n' + START + body + END, 1)
PAGE.write_text(s)

archive_path = ROOT / 'scripts/history/revisions.json'
archive = json.loads(archive_path.read_text())
for q in build():
    versions = archive['yuika-review-v2.html'].setdefault(q['id'], [])
    if not versions:
        versions.append(dict(revision=1, kind='initial', reason='滑車と輪軸の計算・てこの計算: 図つき・数字入力の新単元', question=q))
archive_path.write_text(json.dumps(archive, ensure_ascii=False, indent=2) + '\n')
