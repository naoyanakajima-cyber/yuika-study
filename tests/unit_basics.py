"""Recompute all 35 numeric answers independently of the stored explanations."""
import json
import re
import sys
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from scripts.history.embed import questions

index = (ROOT / 'index.html').read_text()
social = [json.loads(line.strip().rstrip(',')) for line in index.splitlines()
          if line.strip().startswith('{"id":54033')]
assert [q['id'] for q in social] == list(range(5403301, 5403336))
assert sum(q['category'].startswith('基本・') for q in social) == 28
for q in social:
    assert q['type'] == 'multi_choice' and q['hint'] and q['explanation']
    assert len(q['options']) == len({o['text'] for o in q['options']}) == 4
    assert sum(o['correct'] for o in q['options']) == 1

bank = questions((ROOT / 'yuika-review-v2.html').read_text())
assert len(bank) == len({q['id'] for q in bank})
numbers = {}
for code, size in [('530-31', 30), ('530-32', 25), ('530-33', 30)]:
    group = [q for q in bank if q.get('code') == code]
    assert len(group) == len({q['prompt'] for q in group}) == size
    assert sum(q['level'] == 2 for q in group) == size // 5
    for q in group:
        assert q['subject'] == '理科' and q['level'] in (1, 2)
        assert q['theme'] and q['hint'] and q['explanation']
        assert '?unit=' + q['unit'] + '"' in index
        if q['type'] == 'choice':
            assert len(q['options']) == len(set(q['options'])) == 4
            assert q['answer'] in q['options']
        else:
            assert q['type'] == 'number'
            numbers[q['id']] = q


def check(unit, n, value, suffix):
    key = f'rika-530-{unit}-{n:02}'
    q = numbers.pop(key)
    expected = Decimal(str(value))
    if suffix == '％':
        expected = expected.quantize(Decimal('.1'), rounding=ROUND_HALF_UP)
        assert expected <= 100 and '小数第1位' in q['prompt']
    assert expected == expected.quantize(Decimal('.1'))
    assert (Decimal(str(q['answer'])), q['answerUnit']) == (expected, suffix), key
    result = re.search(r'[＝≒]([0-9.]+)' + suffix + '。$', q['explanation'])
    assert result and Decimal(result[1]) == expected, key
    if unit == 31:
        assert '滑車の重さは' in q['prompt']
    elif q['theme'] != '飽和水蒸気量と湿度':
        assert '熱は外ににげないものとする' in q['prompt']


def linked(load, weights):
    for weight in weights:
        load = (load + weight) / 2
    return load


load, rise, wheel = 200, 20, 50
for n, (value, suffix) in enumerate([
    # Fixed, moving, then supporting the axle
    (load, 'g'), (2 * load, 'g'), (rise, 'cm'), (2 * load + wheel, 'g'),
    (load / 2, 'g'), (load / 2, 'g'), (linked(load, [wheel]), 'g'),
    (2 * rise, 'cm'), (2 * load + wheel, 'g'), (rise / 2, 'cm'),
    # One rope, then separate ropes
    (120 / 4, 'g'), (rise * 4, 'cm'), (120 / 3, 'g'), (120 / 5, 'g'),
    (linked(80, [0, 0]), 'g'), (10 * 2**2, 'cm'), (linked(120, [20]*3), 'g'),
    # Wheels on the same axle
    (50 * (15 / 5), 'g'), (30 * (15 / 5), 'cm'), ((30*100 + 10*200) / 20, 'g'),
], 11):
    check(31, n, value, suffix)

melt, vaporize, specific = 80, 540, 0.5
for n, heat in enumerate([
    100*10, 80*(50-20), 50*melt, 10*vaporize,
    specific*100*(0-(-40)), specific*100*(140-100), 20*(melt+20),
], 11):
    check(32, n, heat, 'カロリー')
for n, (cold, hot, a, b) in enumerate([(20, 70, 80, 20), (10, 80, 100, 100)], 18):
    check(32, n, cold + (hot-cold)*b/(a+b), '℃')
check(32, 20, ((200+300)*50-200*20)/300, '℃')
check(32, 21, 100*(30-10)/(80-30), 'g')

saturation = {15: Decimal('12.8'), 20: Decimal('17.3'), 25: Decimal('23.0'), 30: Decimal('30.3')}
for n, temp, dew in [(22, 25, 20), (23, 30, 25), (24, 20, 20)]:
    check(32, n, 100*saturation[dew]/saturation[temp], '％')
check(32, 25, saturation[20]-saturation[15], 'g')
assert not numbers, numbers.keys()
print('120 questions checked, including 35 recalculated answers and units')
