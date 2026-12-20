"""滑車と輪軸（図で解く）: data, independent answers, and the figure in the real quiz."""

import json
import os
import sys
from collections import Counter
from datetime import datetime, timezone
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlencode

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from scripts.history.embed import ARCHIVE, questions  # noqa: E402

PAGE = 'yuika-review-v2.html'
UNIT = '滑車と輪軸（図で解く）'
UNIT_ID = 'rika-pulley-zu'

bank = questions((ROOT / PAGE).read_text())
qs = [q for q in bank if q.get('unitId') == UNIT_ID]
by_id = {q['id']: q for q in qs}
assert list(by_id) == [f'pulley-zu-{i:02}' for i in range(1, 30)], list(by_id)
assert Counter(q['stage'] for q in qs) == {0: 6, 1: 7, 2: 7, 3: 5, 4: 4}
assert len({q['prompt'] for q in qs}) == len(qs)
# Existing units keep their questions and IDs.
assert sum(q.get('code') == '530-31' for q in bank) == 30
assert sum(q.get('unitId') == 'rika-lever' for q in bank) == 28
archive = json.loads(ARCHIVE.read_text())[PAGE]
for q in qs:
    assert q['unit'] == UNIT and q['subject'] == '理科' and q['level'] in (1, 2), q['id']
    assert all(q[k].strip() for k in ('prompt', 'hint', 'explanation', 'conceptId', 'stageName', 'theme')), q['id']
    assert 'step' not in q, 'step is reserved for the lever unit lock'
    assert 2 <= len(q['steps']) <= 3 and q['explanation'] == ' '.join(q['steps']), q['id']
    assert len(archive[q['id']]) == 1 and archive[q['id']][0]['question'] == q, q['id']
    if q['type'] == 'choice':
        assert len(q['options']) == len(set(q['options'])) == 4 and q['answer'] in q['options'], q['id']
    else:
        assert q['answerUnit'] in ('g', 'cm') and q['answerUnit'] in q['prompt'], q['id']
index = (ROOT / 'index.html').read_text()
assert f'externalPage:"yuika-review-v2.html?unit={UNIT}"' in index


# Independent physics, written without the generator's helpers.
def strand_forces(f):
    if f['kind'] == 'fixed':
        return {'hand': f['load'], 'ceiling': f['load'] * 2 + f['wheel']}
    if f['kind'] == 'movable':
        half = (f['load'] + f['wheel']) / 2
        return {'hand': half, 'anchor': half}
    if f['kind'] == 'block':
        return {'hand': f['load'] / f['n']}
    if f['kind'] == 'chain':
        t, ropes = f['load'], []
        for _ in range(f['k']):
            t = (t + f['wheel']) / 2
            ropes.append(t)
        return {'hand': ropes[-1], 'ropes': ropes}
    raise AssertionError(f['kind'])


def expected(q):
    f = q['figure']
    ask = f['ask']
    if f['kind'] == 'wheel':
        if ask == 'load':
            left = sum(w['load'] * w['r'] for w in f['wheels'] if w['side'] == 'left' and w['load'] is not None)
            right = sum(w['load'] * w['r'] for w in f['wheels'] if w['side'] == 'right' and w['load'] is not None)
            unknown = next(w for w in f['wheels'] if w['load'] is None)
            other = right if unknown['side'] == 'left' else left
            mine = left if unknown['side'] == 'left' else right
            return (other - mine) / unknown['r']
        if ask == 'move':
            known = next(w for w in f['wheels'] if w.get('move') not in (None, '?'))
            target = next(w for w in f['wheels'] if w.get('move') == '?')
            # Torques balance, so the wheel really is at rest before moving.
            torque = {s: sum(w['load'] * w['r'] for w in f['wheels'] if w['side'] == s) for s in ('left', 'right')}
            assert torque['left'] == torque['right'], q['id']
            return abs(known['move']) * target['r'] / known['r']
        return None
    forces = strand_forces(f)
    if ask in forces:
        return forces[ask]
    if ask == 'handMove':
        factor = {'movable': 2, 'block': f.get('n'), 'chain': 2 ** f.get('k', 0)}[f['kind']]
        return f['lift'] * factor
    return None


numbers = 0
for q in qs:
    value = expected(q)
    f = q['figure']
    if f['kind'] != 'wheel':
        forces = strand_forces(f)
        for key, v in forces.items():
            assert f['forces'][key] == v, (q['id'], key)
    if q['type'] == 'number':
        numbers += 1
        assert value is not None and float(q['answer']) == value, (q['id'], q['answer'], value)
        assert str(q['answer']) in ' '.join(q['steps']), q['id']
    elif f['ask'] == 'count':
        n = 2 if f['kind'] == 'movable' else f['n']
        assert q['answer'] == f'{n}本', q['id']
    elif f['ask'] == 'loadMove':
        assert q['answer'] == f"{f['pull']}cm", q['id']
assert numbers == 23


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


server = ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHandler, directory=str(ROOT)))
Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}/'
url = base + PAGE + '?' + urlencode({'unit': UNIT})
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'))
        ctx = browser.new_context(viewport={'width': 768, 'height': 1024}, has_touch=True, timezone_id='UTC')
        ctx.add_init_script(path=str(ROOT / 'tests/seed_random.js'))
        outside = []

        def route(r):
            if r.request.url.startswith(base) and r.request.method == 'GET':
                r.continue_()
            else:
                outside.append(r.request.url)
                r.abort()

        ctx.route('**/*', route)
        page = ctx.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.clock.install(time=datetime(2026, 12, 20, 3, tzinfo=timezone.utc))
        page.goto(url)
        assert page.evaluate('scienceUnit') == UNIT
        assert page.evaluate(f"candidates('unit', {json.dumps(UNIT)}).length") == len(qs)

        # Every figure draws on both sides without errors; "?" only before answering.
        for q in qs:
            out = page.evaluate('id => { const q = byId.get(id); return [pulleyFigure(q,false), pulleyFigure(q,true)]; }', q['id'])
            asked, shown = out
            assert '<svg' in asked and '<svg' in shown, q['id']
            if q['figure']['ask'] not in (None, 'count'):
                assert '?' in asked, q['id']
            if q['type'] == 'number' or q['figure']['ask'] == 'loadMove':
                assert f"{q['answer']}{q.get('answerUnit', '')}" in shown or q['answer'] in shown, q['id']

        # Use the real controls: one right and one wrong answer.
        page.evaluate(
            """ids => { session = {id:uid(), mode:'unit', questions:ids.map(id=>byId.get(id)), index:0, results:[],
                hint:false, selected:null, answered:false, done:false}; view='quiz'; render(); }""",
            ['pulley-zu-11', 'pulley-zu-20'],
        )
        q = by_id['pulley-zu-11']
        expect(page.locator('[data-pulley-figure="question"]')).to_have_count(1)
        expect(page.locator('[data-pulley-figure="question"] svg')).to_be_visible()
        expect(page.locator('.tag+.muted')).to_have_text('段階 2：定滑車・動滑車')
        box = page.locator('[data-pulley-figure="question"] svg').bounding_box()
        assert box and box['width'] >= 320, box
        page.locator('#numeric').fill('100')
        page.locator('#check').click()
        expect(page.locator('[data-pulley-figure="question"]')).to_have_count(0)
        expect(page.locator('[data-pulley-figure="answer"]')).to_contain_text('100g')
        expect(page.locator('#feedback')).to_contain_text(q['steps'][-1])
        first = page.evaluate('session.results.at(-1)')
        assert first['correct'] and first['questionId'] == 'pulley-zu-11' and first['answerUnit'] == 'g'
        page.locator('#next').click()
        expect(page.locator('[data-pulley-figure="question"]')).to_have_count(1)
        page.locator('#numeric').fill('30')
        page.locator('#check').click()
        second = page.evaluate('session.results.at(-1)')
        assert not second['correct'] and second['expected'] == 15
        expect(page.locator('[data-pulley-figure="answer"]')).to_contain_text('15g')
        # Records are stored through the existing path and survive a reload.
        stored = page.evaluate('state.events.map(e=>e.questionId)')
        assert stored == ['pulley-zu-11', 'pulley-zu-20'], stored
        page.reload()
        assert page.evaluate('state.events.length') == 2
        assert not errors, errors
        assert not [u for u in outside if 'workers.dev' in u or 'resend' in u], outside
        browser.close()
finally:
    server.shutdown()
print('pulley figure: OK', len(qs), 'questions')
