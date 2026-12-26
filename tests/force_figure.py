"""滑車と輪軸の計算 / てこの計算: data, independent answers, and the real quiz."""

import json
import os
import re
import sys
from collections import Counter
from datetime import datetime, timezone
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
PULLEY, LEVER = '滑車と輪軸の計算（長さ・滑車の重さ）', 'てこの計算（棒の重さ・重心）'
bank = questions((ROOT / PAGE).read_text())
qs = [q for q in bank if q.get('unitId') in ('rika-pulley-calc', 'rika-lever-calc')]
by_id = {q['id']: q for q in qs}
assert list(by_id) == [f'pulley-calc-{i:02}' for i in range(1, 30)] + [f'lever-calc-{i:02}' for i in range(1, 33)]
assert Counter(q['stage'] for q in qs if q['unit'] == PULLEY) == {0: 5, 1: 6, 2: 6, 3: 7, 4: 5}
assert Counter(q['stage'] for q in qs if q['unit'] == LEVER) == {0: 6, 1: 8, 2: 6, 3: 7, 4: 5}
assert len({q['prompt'] for q in qs}) == len(qs)
# Earlier units keep their questions.
assert sum(q.get('unitId') == 'rika-pulley-zu' for q in bank) == 29 and sum(q.get('unitId') == 'rika-lever' for q in bank) == 28
archive = json.loads(ARCHIVE.read_text())[PAGE]


def f(x):
    return F(str(x))


def pulley(q):
    """Hand force by equilibrium; distances by conserved work with weightless pulleys."""
    g, ask, i = q['figure'], q['figure']['ask'], q['id']
    if g['kind'] == 'wheel':
        w = g['wheels']
        turn = lambda v: f(v['r']) * (1 if v['side'] == 'left' else -1)  # noqa: E731
        load = [q['answer'] if v['load'] is None else v['load'] for v in w]
        assert sum(turn(v) * f(m) for v, m in zip(w, load)) == 0, (i, 'not balanced')
        if ask == 'load':
            k = next(v for v in w if v['load'] is None)
            return -sum(turn(v) * v['load'] for v in w if v['load'] is not None) / turn(k)
        if ask == 'radius':
            return F(w[0]['r'] * w[0]['load'], w[-1]['load'])
        known = next(v for v in w if v.get('move') not in (None, '?'))
        asked = next(v for v in w if v.get('move') == '?')
        moved = f(known['move']) / turn(known) * turn(asked)
        verb = '引' if asked.get('hand') else '上が' if moved > 0 else '下が'
        assert verb in q['prompt'], (i, verb)
        return abs(moved)
    if g['kind'] == 'chain':
        ws = g['wheels'] or [0] * g['k']
        t, ropes = f(g['load']), []
        for w in ws:
            t = (t + w) / 2
            ropes.append(t)
        assert [f(x) for x in g['forces']['ropes']] == ropes and f(g['forces']['hand']) == t, i
        ratio = 2 ** g['k']
        if ask == 'ceiling':  # ropes tied to the ceiling plus the fixed pulley
            total = sum(ropes) + 2 * t
            assert total == g['load'] + sum(ws) + t
            return total
        if ask == 'wheel':
            assert len(set(ws)) == 1
            return ws[0]
    else:
        ratio, t = g['n'], F(g['load'] + g['frame'], g['n'])
        assert f(g['forces']['hand']) == t, i
        if ask == 'count':
            return g['n']
    return {'hand': t, 'load': f(g['load']), 'handMove': f(g.get('lift', 0)) * ratio,
            'loadMove': f(g.get('pull', 0)) / ratio}[ask]


def lever(q):
    g, ask, i = q['figure'], q['figure']['ask'], q['id']
    a = q['answer']
    fill = lambda v: f(a) if v is None else f(v)  # noqa: E731
    downs = [(f(d['x']), fill(d['w'])) for d in g['downs']]
    if g['rod'] != 0 and g['cg'] is not None:
        downs.append((f(g['cg']), fill(g['rod'])))
        if '太さが同じ長さ' in q['prompt']:
            assert f(g['cg']) == F(g['length'], 2), i
    ups = [(f(u['x']), fill(u['w'])) for u in g['ups']]
    turn = lambda at: sum(w * (x - at) for x, w in downs) - sum(w * (x - at) for x, w in ups)  # noqa: E731
    if ask in ('side', 'shift', 'choice'):
        at = f(g['shift'] if ask == 'shift' else g['pivot'])
        if ask == 'shift':
            assert turn(f(g['pivot'])) == 0, i
        if ask == 'choice':
            fixes = []
            for o in q['options']:
                side, x, w = re.fullmatch(r'支点から(左|右)へ(\d+)cm(?:に|をばねばかりで真上に)(\d+)g(?:のおもりをつける|で引く)', o).groups()
                sign = (1 if side == '右' else -1) * (-1 if 'ばねばかり' in o else 1)
                fixes += [o] if turn(at) + sign * int(x) * int(w) == 0 else []
            assert len(fixes) == 1, i
            return fixes[0]
        t = turn(at)
        return '右が下がる' if t > 0 else '左が下がる' if t < 0 else 'つり合ったまま'
    if g['pivot'] is not None and (g['downs'] or g['ups']):
        assert turn(f(g['pivot'])) == 0, (i, 'pivot not balanced')
    elif 'stands' in g:
        assert turn(f(g['stands'][1])) == 0, i
    elif ups:
        assert turn(F(0)) == 0 and sum(w for _, w in downs) == sum(w for _, w in ups), (i, 'not balanced')
    if ask == 'dim':
        x1, x2 = next(d[:2] for d in g['dims'] if len(d) == 3)
        return f(x2) - f(x1)
    if ask == 'pivot':
        return sum(w for _, w in downs) - sum(w for _, w in ups)
    # The asked force, solved from the others about a point where the free support vanishes.
    at = f(g['pivot'] if g['pivot'] is not None else g['stands'][1] if 'stands' in g else
           next(u['x'] for u in g['ups'] if (u['w'] is not None)))
    if ask == 'down' and g['pivot'] is None and 'stands' not in g:
        at = f(g['ups'][0]['x'])
    known = sum(f(d['w']) * (f(d['x']) - at) for d in g['downs'] if d['w'] is not None)
    known -= sum(f(u['w']) * (f(u['x']) - at) for u in g['ups'] if u['w'] is not None)
    if g['rod'] and g['cg'] is not None:
        known += f(g['rod']) * (f(g['cg']) - at)
    if ask == 'rod':
        return -known / (f(g['cg']) - at)
    x, sign = next((f(e['x']), s) for s, es in ((1, g['downs']), (-1, g['ups'])) for e in es if e['w'] is None)
    return -known / (x - at) / sign


for q in qs:
    i, value = q['id'], (pulley if q['unit'] == PULLEY else lever)(q)
    assert q['explanation'] == ' '.join(q['steps']) and 2 <= len(q["steps"]) <= 6 and q['hint'], i
    assert len(archive[i]) == 1 and archive[i][0]['question'] == q, i
    assert q['mistakes'] and all(m['value'] != q['answer'] and m['why'] for m in q['mistakes']), i
    if q['type'] == 'choice':
        assert q['answer'] == value and value in q['options'] and len(set(q['options'])) == len(q['options']), i
        assert all(m['value'] in q['options'] for m in q['mistakes']), i
    else:
        assert f(q['answer']) == value, (i, q['answer'], value)
        assert '何' + q['answerUnit'] in q['prompt'], i
        assert any(str(q['answer']) + q['answerUnit'] in s for s in q['steps']), i
    # Numbers stated in the prompt match the drawing, and every written equation is true.
    for w in [d['w'] for d in q['figure'].get('downs', [])] + ([q['figure']['rod']] if q['figure'].get('rod') and not q['figure'].get('hideRod') else []):
        if w and q['stage'] > 0 and i not in ('lever-calc-15', 'lever-calc-17', 'lever-calc-19', 'lever-calc-20', 'lever-calc-16'):
            assert f'{w}g' in q['prompt'], (i, w)
    for text in q['steps']:
        for left, right in re.findall(r'([\d.（）＋−×÷]*[＋−×÷][\d.（）＋−×÷]*)＝([\d.]+)(?![\d.]*[＋−×÷□])', text):
            if re.search(r'^[＋−×÷]|[＋−×÷]$', left) or left.count('（') != left.count('）'):
                continue
            calc = eval(re.sub(r'(\d+(?:\.\d+)?)', r"F('\1')", left.translate(str.maketrans('（）＋−×÷', '()+-*/'))))
            assert calc == F(right), (i, left, right)
index = (ROOT / 'index.html').read_text()
assert all(f'externalPage:"yuika-review-v2.html?unit={u}"' in index for u in (PULLEY, LEVER))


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
        page.clock.install(time=datetime(2026, 12, 26, 3, tzinfo=timezone.utc))
        for unit, count in ((PULLEY, 29), (LEVER, 32)):
            page.goto(base + PAGE + '?' + urlencode({'unit': unit}))
            assert page.evaluate('scienceUnit') == unit
            assert page.evaluate(f"candidates('unit', {json.dumps(unit)}).length") == count
            # The first session starts from the basics, in order.
            ids = [q['id'] for q in qs if q['unit'] == unit]
            page.locator('#start').click()
            assert page.evaluate('session.questions.map(q=>q.id)') == ids[:page.evaluate('session.questions.length')]

        for q in qs:
            asked, shown = page.evaluate('id=>[forceFigure(byId.get(id)),forceFigure(byId.get(id),true)]', q['id'])
            for bad in ('NaN', 'undefined', 'null', 'Infinity'):
                assert bad not in asked + shown, q['id']
            if q['type'] == 'number':
                assert '?' not in shown, q['id']
                if q['figure']['ask'] != 'count':
                    assert '?' in asked and f"{q['answer']}{q['answerUnit']}" in shown, q['id']
            # The question must not print a value that the child has to work out.
            for u in q['figure'].get('ups', []):
                if u.get('name') in q['figure'].get('hide', []):
                    assert f">{u['name']}<" in asked and f"{u['name']} {u['w']}g" not in asked, q['id']
            assert '重心' not in asked.split('</svg>')[0].split('font-family')[1], q['id']
        out = page.evaluate("""ids=>{const bad=[];const d=document.createElement('div');d.style.width='360px';document.body.append(d);
          for(const id of ids)for(const r of [false,true]){d.innerHTML=forceFigure(byId.get(id),r);const s=d.querySelector('svg'),v=s.viewBox.baseVal,T=[...s.querySelectorAll('text')].map(t=>[t.textContent,t.getBBox()]);
           T.forEach(([t,b],i)=>{if(b.x<0||b.y<0||b.x+b.width>v.width||b.y+b.height>v.height)bad.push([id,r,t,'outside']);
            T.slice(i+1).forEach(([u,c])=>{const w=Math.min(b.x+b.width,c.x+c.width)-Math.max(b.x,c.x),h=Math.min(b.y+b.height,c.y+c.height)-Math.max(b.y,c.y);if(w>2&&h>5)bad.push([id,r,t,u]);});});}
          d.remove();return bad;}""", list(by_id))
        assert not out, out

        page.evaluate("""ids=>{session={id:uid(),mode:'unit',questions:ids.map(id=>byId.get(id)),index:0,results:[],
            hint:false,selected:null,answered:false,done:false};view='quiz';render();}""",
                      ['lever-calc-11', 'pulley-calc-14', 'lever-calc-15', 'lever-calc-26'])
        expect(page.locator('[data-force-figure="question"] svg')).to_be_visible()
        expect(page.locator('.tag+.muted')).to_have_text('段階 2：棒の重さ')
        page.locator('#numeric').fill('30')
        page.locator('#check').click()
        expect(page.locator('[data-force-mistake]')).to_have_text(by_id['lever-calc-11']['mistakes'][0]['why'])
        expect(page.locator('[data-force-figure="answer"]')).to_contain_text('20×60＋80×10＝2000')
        assert page.evaluate('session.results.at(-1).response') == 30
        page.locator('#next').click()
        page.locator('#numeric').fill('50')
        page.locator('#check').click()
        assert page.evaluate('session.results.at(-1).correct')
        expect(page.locator('[data-force-mistake]')).to_have_count(0)
        page.locator('#next').click()
        page.get_by_role('button', name='選択肢をみる').click()
        page.locator('[data-choice]', has_text='右が下がる').click()
        page.locator('#check').click()
        assert not page.evaluate('session.results.at(-1).correct')
        expect(page.locator('[data-force-mistake]')).to_contain_text('棒の重さ100g')
        page.locator('#next').click()
        page.locator('#numeric').fill('4.8')
        page.locator('#check').click()
        assert page.evaluate('session.results.at(-1).correct')
        # 「わからない」 is recorded as not correct for new and earlier pulley questions.
        page.evaluate("session={id:uid(),mode:'unit',questions:['lever-calc-01','pulley-zu-07'].map(id=>byId.get(id)),index:0,results:[],hint:false,selected:null,answered:false,done:false};view='quiz';render();")
        for _ in range(2):
            page.locator('#unknown').click()
            assert page.evaluate('session.results.at(-1).response') == 'わからない' and not page.evaluate('session.results.at(-1).correct')
            page.locator('#next').click()
        page.reload()
        assert page.evaluate('state.events.map(e=>e.questionId)') == ['lever-calc-11', 'pulley-calc-14', 'lever-calc-15', 'lever-calc-26', 'lever-calc-01', 'pulley-zu-07']
        # Next session: at most two missed questions first, then new ones in order.
        page.goto(base + PAGE + '?' + urlencode({'unit': LEVER}))
        page.locator('#start').click()
        assert page.evaluate('session.questions.slice(0,4).map(q=>q.id)') == ['lever-calc-01', 'lever-calc-11', 'lever-calc-02', 'lever-calc-03']
        assert not errors, errors
        assert not [u for u in outside if 'workers.dev' in u or 'resend' in u], outside
        browser.close()
finally:
    server.shutdown()
print('force figure: OK', len(qs), 'questions')
