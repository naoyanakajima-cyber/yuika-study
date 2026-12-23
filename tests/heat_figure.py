"""熱量と湿度の計算（図で解く）: data, independent answers, and the real quiz."""

import json
import os
import re
import sys
from collections import Counter
from datetime import datetime, timezone
from decimal import ROUND_HALF_UP, Decimal
from fractions import Fraction as F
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
UNIT = '熱量と湿度の計算（図で解く）'
bank = questions((ROOT / PAGE).read_text())
qs = [q for q in bank if q.get('unitId') == 'rika-heat-zu']
by_id = {q['id']: q for q in qs}
assert list(by_id) == [f'heat-zu-{i:02}' for i in range(1, 33)]
assert Counter(q['stage'] for q in qs) == {0: 6, 1: 7, 2: 6, 3: 8, 4: 5}
assert len({q['prompt'] for q in qs}) == 32
assert sum(q.get('code') == '530-32' for q in bank) == 25
archive = json.loads(ARCHIVE.read_text())[PAGE]
SAT = {5: '6.8', 10: '9.4', 15: '12.8', 20: '17.3', 25: '23.0', 30: '30.3', 35: '39.6'}


def f(x):
    return F(str(x))


def heat(mass, a, b):
    """Calories from one node to the next."""
    if a['state'] != b['state']:
        assert a['t'] == b['t'] == (0 if a['state'] == '氷' else 100)
        return f(mass) * (80 if a['state'] == '氷' else 540)
    return f(mass) * (1 if a['state'] == '水' else F(1, 2)) * (f(b['t']) - f(a['t']))


def expected(q):
    g = q['figure']
    ask = g['ask']
    if g['kind'] == 'path':
        total = sum(heat(g['mass'], a, b) for a, b in zip(g['nodes'], g['nodes'][1:]))
        if ask == 'total':
            return total
        assert total == g['total']
        return f(g['total']) / g['mass'] + g['nodes'][0]['t']
    if g['kind'] == 'curve':
        pts = g['pts']
        i = next(i for i in range(1, len(pts)) if pts[i][1] == pts[i - 1][1] == 0)
        minutes = pts[i][0] - pts[i - 1][0]
        mass = g['mass'] or F(g['rate'] * minutes, 80)
        rate = g['rate'] or F(mass * 80, minutes)
        assert mass * 80 == rate * minutes, q['id']
        # The drawn slopes must obey the same physics.
        for (x0, t0), (x1, t1) in zip(pts, pts[1:]):
            if t0 != t1:
                assert mass * (F(1, 2) if t0 < 0 else 1) * (t1 - t0) == rate * (x1 - x0), q['id']
        if ask == 'temp':
            return (rate * g['x'] - mass * 80) / f(mass)
        return {'melt': minutes, 'rate': rate, 'mass': mass}[ask]
    if g['kind'] == 'melt':
        return g['mass'] - F(g['total'], 80)
    if g['kind'] == 'mix':
        items, r = g['items'], g['result']
        balance = sum(i['mass'] * (i['t'] - r) - (80 * i['mass'] if i['state'] == '氷' else 0) for i in items)
        assert balance == 0, q['id']
        if ask == 'lost':
            return items[0]['mass'] * (items[0]['t'] - r)
        return {'result': r, 't1': items[1]['t'], 'm1': items[1]['mass']}[ask]
    first, last = g['boxes'][0], g['boxes'][-1]
    cap = lambda b: f(SAT[b['t']])  # noqa: E731
    v = f(first['vapor'])
    assert v <= cap(first) and all(f(b['vapor']) == v for b in g['boxes'])
    if ask == 'humidity':
        return v / cap(last) * 100
    if ask == 'vapor':
        return v
    if ask == 'dew':
        return next(t for t, s in SAT.items() if f(s) == v)
    if ask == 'room':
        return v * g['volume']
    return (v - cap(last)) * (g['volume'] if ask == 'room-drops' else 1)


for q in qs:
    i = q['id']
    assert q['type'] == 'number' and 'options' not in q and 'step' not in q, i
    assert q['unit'] == UNIT and q['level'] in (1, 2) and q['answerUnit'] in q['prompt'], i
    assert q['explanation'] == ' '.join(q['steps']) and 3 <= len(q['steps']) <= 5, i
    assert len(archive[i]) == 1 and archive[i][0]['question'] == q, i
    value = expected(q)
    if '四捨五入' in q['prompt']:
        value = F(str((Decimal(value.numerator) / Decimal(value.denominator)).quantize(Decimal('0.1'), ROUND_HALF_UP)))
    assert f(q['answer']) == value, (i, q['answer'], value)
    assert str(q['answer']) + q['answerUnit'] in q['steps'][-1], i
    assert q['mistakes'] and all(m['value'] != q['answer'] and m['why'] for m in q['mistakes']), i
    # Every written equation is arithmetically true.
    for text in q['steps']:
        for left, right, dots in re.findall(r'([\d.（）＋−×÷]*[＋−×÷][\d.（）＋−×÷]*)＝([\d.]+)(…?)', text):
            calc = eval(re.sub(r'(\d+(?:\.\d+)?)', r"F('\1')", left.translate(str.maketrans('（）＋−×÷', '()+-*/'))))
            assert abs(calc - F(right)) < (F(1, 100) if dots else F(1, 10**9)), (i, left, right)
    if q['figure']['kind'] == 'air':
        g = q['figure']
        if 'vapor' in g['given']:
            assert str(g['boxes'][0]['vapor']) + 'g' in q['prompt'], i
        if 'humidity' in g['given']:
            pct = f(g['boxes'][0]['vapor']) / f(SAT[g['boxes'][0]['t']]) * 100
            assert f'湿度{int(pct)}％' in q['prompt'] and pct == int(pct), i
assert f'externalPage:"yuika-review-v2.html?unit={UNIT}"' in (ROOT / 'index.html').read_text()


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(ROOT)))
Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}/'
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'))
        ctx = browser.new_context(viewport={'width': 768, 'height': 1024}, has_touch=True, timezone_id='UTC')
        ctx.add_init_script(path=str(ROOT / 'tests/seed_random.js'))
        outside, errors = [], []

        def route(r):
            if r.request.url.startswith(base) and r.request.method == 'GET':
                r.continue_()
            else:
                outside.append(r.request.url)
                r.abort()

        ctx.route('**/*', route)
        page = ctx.new_page()
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.clock.install(time=datetime(2026, 12, 24, 3, tzinfo=timezone.utc))
        page.goto(base + PAGE + '?' + urlencode({'unit': UNIT}))
        assert page.evaluate('scienceUnit') == UNIT
        assert page.evaluate(f"candidates('unit', {json.dumps(UNIT)}).length") == 32
        table = page.evaluate('HEAT_SAT')
        assert {t: f(v) for t, v in table} == {t: f(v) for t, v in SAT.items()}

        for q in qs:
            asked, shown = page.evaluate('id=>[heatFigure(byId.get(id)),heatFigure(byId.get(id),true)]', q['id'])
            assert '?' in asked and '?' not in shown, q['id']
            for bad in ('NaN', 'undefined', 'null'):
                assert bad not in asked + shown, q['id']
            assert str(q['answer']) in shown, q['id']
            label = f">{q['answer']}{q['answerUnit']}<"
            assert label not in asked, (q['id'], 'answer visible before checking')
        # Drawn labels stay inside the figure on both sides.
        out = page.evaluate("""ids=>{const bad=[];const d=document.createElement('div');d.style.width='360px';document.body.append(d);
          for(const id of ids)for(const r of [false,true]){d.innerHTML=heatFigure(byId.get(id),r);const s=d.querySelector('svg'),v=s.viewBox.baseVal;
           for(const t of s.querySelectorAll('text')){const b=t.getBBox();if(b.x<0||b.y<0||b.x+b.width>v.width||b.y+b.height>v.height)bad.push([id,r,t.textContent]);}}
          d.remove();return bad;}""", list(by_id))
        assert not out, out

        page.evaluate("""ids=>{session={id:uid(),mode:'unit',questions:ids.map(id=>byId.get(id)),index:0,results:[],
            hint:false,selected:null,answered:false,done:false};view='quiz';render();}""",
                      ['heat-zu-07', 'heat-zu-20', 'heat-zu-31', 'heat-zu-01'])
        expect(page.locator('[data-heat-figure="question"] svg')).to_be_visible()
        expect(page.locator('[data-choice]')).to_have_count(0)
        expect(page.locator('.tag+.muted')).to_have_text('段階 2：段階をまたぐ熱量')
        expect(page.locator('label[for="numeric"]')).to_contain_text('ノートに式を書いてから')
        # A typical wrong value gives its pointer; the record keeps the raw value.
        page.locator('#numeric').fill('4000')
        page.locator('#check').click()
        expect(page.locator('[data-heat-mistake]')).to_have_text(by_id['heat-zu-07']['mistakes'][0]['why'])
        expect(page.locator('[data-heat-figure="answer"]')).to_contain_text('5000カロリー')
        expect(page.locator('#feedback')).to_contain_text('4000＋1000＝5000カロリー')
        assert page.evaluate('session.results.at(-1).response') == 4000
        page.locator('#next').click()
        page.locator('#numeric').fill('６０')
        page.locator('#check').click()
        assert page.evaluate('session.results.at(-1).correct')
        expect(page.locator('[data-heat-mistake]')).to_have_count(0)
        page.locator('#next').click()
        page.locator('#numeric').fill('195.5')
        page.locator('#check').click()
        assert page.evaluate('session.results.at(-1).correct')
        page.locator('#next').click()
        page.locator('#unknown').click()
        assert not page.evaluate('session.results.at(-1).correct')
        expect(page.locator('[data-heat-figure="answer"]')).to_contain_text('8分')
        page.reload()
        assert page.evaluate('state.events.map(e=>e.questionId)') == ['heat-zu-07', 'heat-zu-20', 'heat-zu-31', 'heat-zu-01']
        assert not errors, errors
        assert not [u for u in outside if 'workers.dev' in u or 'resend' in u], outside
        browser.close()
finally:
    server.shutdown()
print('heat figure: OK', len(qs), 'questions')
