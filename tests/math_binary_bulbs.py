"""電球と2進法: answers by direct simulation, every wrong-answer path, table hand-over, records."""

import json
import os
import re
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread

from playwright.sync_api import expect, sync_playwright

from study_reports import CONFIG, CONFIG_KEY, JOBS, MOCK, ROOT, verify_mail

PAGE = 'math-binary-bulbs-review.html'
UNIT = 'N進法の利用（2）　電球の点灯と2進法'
KEY = 'yuika-prototype-v1:math-binary-bulbs-v1'
MARKS = '①②③④⑤⑥⑦⑧⑨⑩'
FIRST = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512]


def simulate(last):
    """Switch each bulb every FIRST[i] seconds, second by second, as the prompt says."""
    on, states = [False] * 10, {}
    for second in range(1, last + 1):
        for i, interval in enumerate(FIRST):
            if second % interval == 0:
                on[i] = not on[i]
        states[second] = [i + 1 for i in range(10) if on[i]]
    return states


def check_data(markup):
    qs = json.loads(re.search(r'<script id="questions" type="application/json">(.*?)</script>', markup, re.S)[1])
    states = simulate(1023)
    assert [q['id'] for q in qs] == [f'binary-bulbs-0{i}' for i in range(1, 6)]
    assert qs[0]['answer'] == [next(s for s in states if n in states[s]) for n in range(5, 11)] == [16, 32, 64, 128, 256, 512]
    assert qs[1]['answer'] == {str(s): states[s] for s in range(9, 21)}
    # The requested table, copied from the specification.
    spec = '①④ ②④ ①②④ ③④ ①③④ ②③④ ①②③④ ⑤ ①⑤ ②⑤ ①②⑤ ③⑤'.split()
    assert [''.join(MARKS[n - 1] for n in qs[1]['answer'][str(s)]) for s in range(9, 21)] == spec
    assert qs[2]['answer'] == next(s for s in states if set(range(1, 8)) <= set(states[s])) == 127
    assert [states[275], states[765]] == [qs[3]['answer'], qs[4]['answer']] == [[1, 2, 5, 9], [1, 3, 4, 5, 6, 7, 8, 10]]
    for q in qs:
        assert len(q['hints']) == 3 and q['why'], q['id']
        answer = str(q['answer']) if q['type'] == 'number' else ''.join(MARKS[n - 1] for n in q['answer']) if q['type'] == 'bulbs' else None
        assert answer is None or not any(answer in h for h in q['hints']), q['id']
        if q['type'] == 'bulbs':
            minute, second = map(int, re.match(r'(\d+)分(\d+)秒', q['time']).groups())
            assert q['seconds'] == minute * 60 + second and q['time'] in q['prompt']
        steps = q.get('steps') or [s for m in q['methods'] for s in m['steps']]
        # Every written equation in explanations and hints is true.
        for text in steps + q['hints'] + [q['why']]:
            for left, right in re.findall(r'(\d+(?:[＋－×]\d+)+)＝(\d+)', text):
                assert eval(left.translate(str.maketrans('＋－×', '+-*'))) == int(right), (q['id'], left, right)
    return qs


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check_browser(browser, base, qs):
    reports, errors = [], []
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, timezone_id='Asia/Tokyo')

    def route(r):
        if r.request.url.startswith(base):
            r.continue_()
        elif r.request.url == MOCK + '/reports' and r.request.method == 'POST':
            reports.append(r.request.post_data_json)
            r.fulfill(json={'accepted': True}, headers={'Access-Control-Allow-Origin': '*'})
        else:
            r.abort()

    ctx.route('**/*', route)
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(base + PAGE)
    # Synthetic records of other units must come through byte for byte.
    others = {CONFIG_KEY: json.dumps(CONFIG), 'yuika_sessions': '[{"synthetic":1}]',
              'yuika-prototype-v1:yuika-science-review-v2': '{"synthetic":"science"}', 'unrelated': 'keep'}
    page.evaluate('o=>Object.entries(o).forEach(([k,v])=>localStorage.setItem(k,v))', others)
    page.reload()

    store = lambda: page.evaluate('k=>JSON.parse(localStorage.getItem(k))', KEY)  # noqa: E731
    point, check = page.locator('#point'), page.locator('#check')

    def fits():
        assert page.evaluate('document.documentElement.scrollWidth<=document.documentElement.clientWidth')
        small = page.evaluate("[...document.querySelectorAll('#main button,#main input')].filter(e=>e.offsetParent&&(e.offsetHeight<44||e.offsetWidth<40)).map(e=>e.outerHTML.slice(0,90))")
        assert not small, small

    def fill(values):
        for i, v in enumerate(values):
            page.locator(f'[data-fill="{i}"]').fill(str(v))

    def rows(wanted):
        for n, bulbs in wanted.items():
            for b in range(1, 6):
                cell = page.locator(f'[data-cell="{n}-{b}"]')
                if (cell.get_attribute('aria-pressed') == 'true') != (b in bulbs):
                    cell.click()

    def bulbs(wanted):
        on = [int(e.get_attribute('data-bulb')) for e in page.locator('[data-bulb][aria-pressed="true"]').all()]
        for n in [*[n for n in on if n not in wanted], *[n for n in wanted if n not in on]]:
            page.locator(f'[data-bulb="{n}"]').click()

    def wrong(text, secret):
        check.click()
        expect(point).to_contain_text(text)
        assert secret not in point.inner_text()
        expect(page.locator('#next')).to_have_count(0)

    # (1) incomplete input is not a miss; each pointer names the place to look at.
    fits()
    page.locator('#start').click()
    fits()
    check.click()
    expect(page.locator('#error')).to_contain_text('全部数字を入れてね')
    assert store()['run']['cur']['misses'] == []
    fill([5, 6, 7, 8, 9, 10])
    wrong('5は電球の番号だよ', '16')
    fill([12, 32, 64, 128, 256, 512])
    wrong('たし算ではなくて何倍', '16')
    check.click()
    assert len(store()['run']['cur']['misses']) == 2, 'the same answer must not count twice'
    fill([16, 32, 64, 128, 256, 500])
    wrong('⑩を見直そう', '512')
    expect(page.locator('input.review')).to_have_count(1)
    expect(page.locator('#reveal')).to_be_visible()
    fill(['１６', 32, 64, 128, 256, 512])
    check.click()
    expect(page.locator('#feedback')).to_contain_text('自分で直せたね')
    page.locator('#next').click()

    # (2) the table: pre-filled rows are fixed, drafts survive a reload, 11秒＝③④ has its own hint.
    expect(page.locator('[data-cell]')).to_have_count(60)
    expect(page.locator('#show-table')).to_have_count(0)
    fits()
    answer = {int(n): v for n, v in qs[1]['answer'].items()}
    check.click()
    expect(page.locator('#error')).to_contain_text('9秒の行がまだ空いている')
    rows({9: answer[9]})
    page.locator('#memo').fill('13－8＝5')
    page.reload()
    page.locator('#resume').click()
    expect(page.locator('[data-cell="9-4"]')).to_have_attribute('aria-pressed', 'true')
    expect(page.locator('#memo')).to_have_value('13－8＝5')
    rows(answer | {9: [4], 11: [3, 4], 18: [2, 4, 5]})
    wrong('④がついてから3秒たったね。最初の3秒後には、どの電球がついていたかな？', '①②④')
    expect(page.locator('tr.review')).to_have_count(3)
    rows({9: [1, 4], 11: [1, 2, 4], 18: [2]})
    wrong('⑤は16秒後について', '②⑤')
    rows({18: [2, 5], 16: [4, 5]})
    wrong('ちょうど8秒', '⑤だけ')
    # Every possible wrong row gets a pointer that never shows that row's answer.
    leaks = page.evaluate("""()=>{const q=byId.get('binary-bulbs-02'),bad=[];for(const n of Object.keys(q.answer))for(let m=0;m<32;m++){
      const row=[1,2,3,4,5].filter(b=>m>>(b-1)&1);if(!row.length||same(row,q.answer[n]))continue;
      const text=KINDS.table.point(q,{...q.answer,[n]:row});if(text.length!==2||!text[1].startsWith(n+'秒')||q.answer[n].length>1&&text.join('').includes(marks(q.answer[n])))bad.push([n,row,text]);}return bad;}""")
    assert not leaks, leaks
    for i in range(3):
        page.locator('#hint').click()
        expect(page.locator('#hints .note')).to_have_count(i + 1)
    expect(page.locator('#hint')).to_be_disabled()
    rows({16: [5]})
    check.click()
    expect(page.locator('#feedback')).to_contain_text('（3）からの問題でも使える')
    assert store()['table'] == qs[1]['answer']
    page.locator('#next').click()

    # (3) both methods are shown; the finished table is handed over.
    def table_panel():
        expect(page.locator('#table-panel')).to_be_hidden()
        page.locator('#show-table').click()
        states = simulate(20)
        for n in range(1, 21):
            cells = page.locator(f'#table-panel [data-row="{n}"] td')
            assert [i + 1 for i in range(5) if 'on' in (cells.nth(i).get_attribute('class') or '').split()] == states[n]
        fits()
        page.locator('#show-table').click()

    table_panel()
    for value, text in ((128, '⑧が初めてつくとき'), (64, '⑦が初めてつくとき'), (63, '⑦まである'), (7, '電球の個数'), (200, '8秒後の1秒前')):
        page.locator('#numeric').fill(str(value))
        wrong(text, '127')
    page.locator('#numeric').fill('１２７')
    page.locator('#numeric').press('Enter')
    for text in ('解き方A', '1＋2＋4＋8＋16＋32＋64＝127', '解き方B', '128－1＝127'):
        expect(page.locator('#feedback')).to_contain_text(text)

    # Stopping reports what was answered once; the rest resumes at (4).
    page.locator('#end').click()
    expect(page.locator('#main')).to_contain_text('途中終了')
    expect(page.locator('#yuika-mail-status')).to_contain_text('受け付けました')
    assert len(reports) == 1 and reports[0]['total'] == 3 and reports[0]['correct'] == 0
    assert '13－8' not in json.dumps(reports, ensure_ascii=False), 'the memo must not be sent'
    page.reload()
    expect(page.locator('#resume')).to_contain_text('4')
    page.locator('#resume').click()

    # (4) order does not matter: tap in reverse.
    table_panel()
    bulbs([1, 2, 5])
    wrong('最初にひいた電球', '⑨')
    bulbs([1, 2, 5, 6, 8, 9])
    wrong('1分は60秒', '⑨')
    bulbs([2, 5, 9])
    wrong('小さい', '①②⑤⑨')
    bulbs([1, 2, 5, 9])
    bulbs([])
    bulbs([9, 5, 2, 1])
    check.click()
    expect(page.locator('#feedback')).to_contain_text('1＋2＋16＋256＝275')
    expect(page.locator('#feedback tr.pick')).to_have_attribute('data-row', '19')
    expect(page.locator('#feedback tbody tr')).to_have_count(3)
    page.locator('#next').click()

    # (5) first-try answer, then the requested reflection.
    table_panel()
    bulbs(qs[4]['answer'][::-1])
    check.click()
    expect(page.locator('#feedback')).to_contain_text('できたね！')
    expect(page.locator('#feedback')).to_contain_text('512＋128＋64＋32＋16＋8＋4＋1＝765')
    expect(page.locator('#yuika-mail-status')).to_contain_text('受け付けました')
    page.locator('#next').click()
    expect(page.locator('#reflection')).to_contain_text('20秒までの表しかなくても')
    expect(page.locator('#reflection')).to_contain_text('分けることができたよ。')
    assert len(reports) == 2 and [reports[1]['total'], reports[1]['correct']] == [2, 1]
    page.locator('#return').click()

    # Records: hints, misses and first-try result; review lists only what needs another go.
    events = store()['events']
    assert [(e['first'], e['solved'], e['hints'], len(e['misses'])) for e in events] == [
        (False, True, 0, 3), (False, True, 3, 3), (False, True, 0, 5), (False, True, 0, 3), (True, True, 0, 0)]
    assert '11秒③④' in events[1]['misses'][0]
    expect(page.locator('[data-state="binary-bulbs-05"] b')).to_have_text('できた')
    expect(page.locator('#review')).to_contain_text('4問')
    page.locator('#history summary').click()
    expect(page.locator('#history')).to_contain_text('11秒③④')
    daily = page.evaluate("JSON.parse(localStorage.getItem('yuika:daily-first:v1'))")
    assert list(daily.values())[0] == {json.dumps(['算数', f'binary-bulbs/{q["id"]}'], ensure_ascii=False, separators=(',', ':')): q['no'] == 5 for q in qs}
    page.locator('#review').click()
    fill(qs[0]['answer'])
    check.click()
    page.locator('#next').click()
    page.locator('#back').click()
    expect(page.locator('#main')).to_contain_text('1回で正解 1 / 1問')
    page.locator('#return').click()
    expect(page.locator('#review')).to_contain_text('3問')
    assert reports[-1]['mode'] == '復習（途中終了）'

    # Giving up opens only after three hints, and is recorded as such.
    page.locator('#start').click()
    expect(page.locator('#reveal')).to_be_hidden()
    for _ in range(3):
        page.locator('#hint').click()
    page.locator('#reveal').click()
    expect(page.locator('#feedback')).to_contain_text('⑤16秒')
    assert store()['events'][-1]['solved'] is False and store()['events'][-1]['first'] is False
    page.locator('#end').click()
    # Delivery is asynchronous: wait for the queue to settle, then compare exactly.
    for _ in range(50):
        if all(j['status'] == 'accepted' for j in page.evaluate(JOBS)):
            break
        page.wait_for_timeout(100)
    assert len(page.evaluate(JOBS)) == len(reports) == 4, ([r['mode'] for r in reports], [j['status'] for j in page.evaluate(JOBS)])
    for k, v in others.items():
        assert page.evaluate('k=>localStorage.getItem(k)', k) == v, k

    # Parent check: no child record and no report.
    before = page.evaluate('k=>localStorage.getItem(k)', KEY)
    page.goto(base + PAGE + '?parent-check=1')
    page.locator('#start').click()
    fill(qs[0]['answer'])
    check.click()
    page.locator('#end').click()
    assert page.evaluate('k=>localStorage.getItem(k)', KEY) == before and len(reports) == 4
    page.locator('#parent-exit').click()
    page.locator('#history').wait_for()

    # Unreadable data stays as it is and the page remains usable.
    page.evaluate('k=>localStorage.setItem(k,"{broken")', KEY)
    page.reload()
    expect(page.locator('#storage-error')).to_contain_text('上書きせず')
    page.locator('#start').click()
    fill(qs[0]['answer'])
    check.click()
    expect(page.locator('#feedback')).to_contain_text('できたね')
    assert page.evaluate('k=>localStorage.getItem(k)', KEY) == '{broken'
    assert not errors, errors
    assert all(r['subject'] == '算数' and r['unit'] == UNIT for r in reports)
    verify_mail(reports)
    ctx.close()


if __name__ == '__main__':
    assert f'externalPage:"{PAGE}"' in (ROOT / 'index.html').read_text()
    questions = check_data((ROOT / PAGE).read_text())
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(ROOT))) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'))
            check_browser(browser, f'http://127.0.0.1:{server.server_port}/', questions)
            browser.close()
    print('Binary bulbs: answers simulated; wrong answers, hints, table hand-over, records, reports and parent mode passed')
