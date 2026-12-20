"""Original figure questions for pulleys and wheel-and-axle.

Each question carries a `figure` that the runtime draws as an SVG. The figure
holds the forces on each rope (`forces`) so the answer screen can write them on
the drawing. `tests/pulley_figure.py` recomputes every value independently.
"""

UNIT = '滑車と輪軸（図で解く）'
UNIT_ID = 'rika-pulley-zu'
STAGES = ['見分け', '定滑車・動滑車', '組み合わせ滑車', '輪軸', '挑戦']


def num(x):
    """Return an int for whole numbers so JSON shows 100, not 100.0."""
    return int(x) if float(x).is_integer() else x


def fixed_forces(load, wheel=0):
    return {'rope': num(load), 'hand': num(load), 'ceiling': num(2 * load + wheel)}


def movable_forces(load, wheel=0):
    t = (load + wheel) / 2
    return {'rope': num(t), 'hand': num(t), 'anchor': num(t)}


def block_forces(load, n):
    return {'rope': num(load / n), 'hand': num(load / n)}


def chain_forces(load, k, wheel=0):
    ropes, t = [], load
    for _ in range(k):
        t = (t + wheel) / 2
        ropes.append(num(t))
    return {'ropes': ropes, 'hand': ropes[-1]}


def build():
    rows = []

    def add(stage, theme, prompt, answer, figure, hint, steps, *, options=None, answer_unit=None, level=1):
        q = dict(
            id=f'pulley-zu-{len(rows)+1:02}', subject='理科', code='pulley-zu', unitId=UNIT_ID, unit=UNIT,
            theme=theme, level=level, conceptId='pulley-zu-' + theme, stage=stage, stageName=STAGES[stage],
            source='オリジナル問題・自作模式図', type='choice' if options else 'number',
            prompt=prompt, hint=hint, steps=steps, explanation=' '.join(steps), answer=answer,
        )
        if options:
            q['options'] = options
        else:
            q['answerUnit'] = answer_unit
        q['figure'] = figure
        rows.append(q)

    # Stage 0: recognise the tools and read the figure.
    add(0, '見分け', '図の滑車は、天井に取りつけられていて動かないよ。この滑車を何という？', '定滑車',
        dict(kind='fixed', load=200, wheel=0, ask=None, forces=fixed_forces(200)),
        '滑車がおもりといっしょに上がるかどうかを見よう。',
        ['滑車は天井に取りつけられていて、その場で回るだけ。', '動かない滑車を定滑車という。'],
        options=['定滑車', '動滑車', '輪軸', 'てこ'])
    add(0, '見分け', '図の滑車は、おもりといっしょに上がるよ。この滑車を何という？', '動滑車',
        dict(kind='movable', load=200, wheel=0, ask=None, forces=movable_forces(200)),
        '滑車の軸におもりがついているよ。',
        ['おもりは滑車の軸につるされている。', 'ひもを引くと、滑車ごとおもりが上がる。', 'いっしょに動く滑車を動滑車という。'],
        options=['動滑車', '定滑車', '輪軸', 'てこ'])
    add(0, '見分け', '図のように、半径のちがう輪が同じ軸についていて、いっしょに回る道具を何という？', '輪軸',
        dict(kind='wheel', ask=None, wheels=[dict(r=15, side='left', load=50), dict(r=5, side='right', load=150)]),
        '大きい輪と小さい輪が同じ軸で回るよ。',
        ['半径のちがう2つの輪が1つの軸についている。', '1つの輪を回すと全体がいっしょに回る。', 'これを輪軸という。'],
        options=['輪軸', '定滑車', '動滑車', '組み合わせ滑車'])
    add(0, '見分け', '図の動滑車で、おもりと滑車を支えているひもは何本？', '2本',
        dict(kind='movable', load=200, wheel=0, ask='count', forces=movable_forces(200)),
        '滑車の左と右から上にのびるひもを数えよう。',
        ['滑車の左側のひもは天井につながっている。', '右側のひもは手で引いている。', 'おもりと滑車は左右2本のひもで支えられている。だから引く力は半分になる。'],
        options=['2本', '1本', '3本', '4本'])
    add(0, '見分け', '図の組み合わせ滑車で、下の動滑車（太線のわく）を支えているひもは何本？', '4本',
        dict(kind='block', load=120, n=4, ask='count', forces=block_forces(120, 4)),
        '手で引くひもは数えないよ。下のわくから上にのびるひもを数えよう。',
        ['下のわくについている動滑車から、上にのびるひもを左から数える。', '手で引くひもは、わくを直接支えていないので数えない。', 'わくを支えているひもは4本。'],
        options=['4本', '3本', '5本', '2本'])
    add(0, '見分け', '図の定滑車で、手でひもを20cm引くと、おもりは何cm上がる？', '20cm',
        dict(kind='fixed', load=200, wheel=0, ask='loadMove', forces=fixed_forces(200), pull=20),
        '定滑車は力の向きを変えるだけだよ。',
        ['定滑車は回るだけで、滑車は動かない。', '手側のひもが20cm下がると、おもり側のひもが20cm上がる。', '定滑車では、引く長さとおもりの動く長さは同じ。'],
        options=['20cm', '10cm', '40cm', '動かない'])

    # Stage 1: one fixed or one movable pulley.
    add(1, '定滑車', '図の定滑車で、200gのおもりを持ち上げるよ。手で引く力は何g？（滑車の重さは考えない。）', 200,
        dict(kind='fixed', load=200, wheel=0, ask='hand', forces=fixed_forces(200)),
        '1本のひもは、どこでも同じ力で引っぱられているよ。',
        ['おもり側のひもは200gで引かれている。', '1本のひもなので、手側のひもも同じ200g。', '定滑車は向きを変えるだけ。引く力は200g。'], answer_unit='g')
    add(1, '定滑車', '図の定滑車で、200gのおもりを支えているよ。天井にかかる力は何g？（滑車の重さは考えない。）', 400,
        dict(kind='fixed', load=200, wheel=0, ask='ceiling', forces=fixed_forces(200)),
        '滑車を下に引っぱっているひもは、左と右の2本だよ。',
        ['おもり側のひもが200gで滑車を下に引く。', '手側のひもも200gで滑車を下に引く。', '天井は両方を支えるので、200＋200＝400g。'], answer_unit='g')
    add(1, '定滑車', '図の定滑車は1個50gだよ。200gのおもりを支えるとき、天井にかかる力は何g？', 450,
        dict(kind='fixed', load=200, wheel=50, ask='ceiling', forces=fixed_forces(200, 50)),
        'ひも2本の力に、滑車の重さもたそう。',
        ['おもり側200g、手側200gで、ひもが滑車を下に引く。', '天井は滑車の重さ50gも支えている。', '200＋200＋50＝450g。'], answer_unit='g')
    add(1, '動滑車', '図の動滑車に200gのおもりをつけたよ。手で引く力は何g？（滑車の重さは考えない。）', 100,
        dict(kind='movable', load=200, wheel=0, ask='hand', forces=movable_forces(200)),
        'おもりを支えているひもは何本かな。',
        ['おもりは左右2本のひもで支えられている。', '1本のひもなので、2本とも同じ力。', '200÷2＝100g。'], answer_unit='g')
    add(1, '動滑車', '図の動滑車に200gのおもりをつけたよ。天井（ひもを結んだところ）にかかる力は何g？（滑車の重さは考えない。）', 100,
        dict(kind='movable', load=200, wheel=0, ask='anchor', forces=movable_forces(200)),
        '天井につながっているひもは、左の1本だけだよ。',
        ['おもりは左右2本のひもで支えられていて、1本あたり200÷2＝100g。', '天井につながっているのは左の1本だけ。', 'だから天井にかかる力は100g。右の1本は手が支えている。'], answer_unit='g')
    add(1, '動滑車', '図の動滑車は50gだよ。200gのおもりを持ち上げるとき、手で引く力は何g？', 125,
        dict(kind='movable', load=200, wheel=50, ask='hand', forces=movable_forces(200, 50)),
        '動滑車は、おもりといっしょに持ち上げるよ。',
        ['持ち上げるのは、おもりと動滑車。200＋50＝250g。', 'それを左右2本のひもで支える。', '250÷2＝125g。'], answer_unit='g')
    add(1, '動滑車', '図の動滑車で、おもりを20cm上げるよ。手でひもを何cm引く？（滑車の重さは考えない。）', 40,
        dict(kind='movable', load=200, wheel=0, ask='handMove', forces=movable_forces(200), lift=20),
        '左右2本のひもが、それぞれ20cmずつ短くならないといけないよ。',
        ['おもりが20cm上がると、左右のひもがどちらも20cm短くなる。', '左は天井に結んであるので、その分も手側から引く。', '20×2＝40cm。力が半分になる代わりに、引く長さは2倍。'], answer_unit='cm')

    # Stage 2: combined pulleys.
    for n, ask, value, unit_ in [(2, 'hand', 60, 'g'), (3, 'hand', 40, 'g'), (4, 'hand', 30, 'g')]:
        fixed_count, moving_count = 1 + (n - 1) // 2, n // 2
        add(2, '1本のひも', f'図のように1本のひもで、定滑車{fixed_count}個と動滑車{moving_count}個を組み合わせたよ。120gのおもりを持ち上げるとき、手で引く力は何g？（滑車の重さは考えない。）', value,
            dict(kind='block', load=120, n=n, ask=ask, forces=block_forces(120, n)),
            '下のわく（動滑車）を支えているひもの本数を数えよう。',
            [f'下のわくを支えているひもは{n}本。', '1本のひもなので、どの部分も同じ力。', f'120÷{n}＝{value}g。'], answer_unit=unit_)
    add(2, '1本のひも', '図の組み合わせ滑車で、120gのおもりを20cm上げるよ。手でひもを何cm引く？（滑車の重さは考えない。）', 80,
        dict(kind='block', load=120, n=4, ask='handMove', forces=block_forces(120, 4), lift=20),
        '支えているひもの1本1本が、20cmずつ短くなるよ。',
        ['下のわくを支えているひもは4本。', 'おもりが20cm上がると、4本がそれぞれ20cm短くなる。', '20×4＝80cm。力は1/4、引く長さは4倍。'], answer_unit='cm')
    add(2, '別々のひも', '図のように、別々のひもで動滑車を2個つないだよ。80gのおもりを持ち上げるとき、手で引く力は何g？（滑車の重さは考えない。）', 20,
        dict(kind='chain', load=80, k=2, wheel=0, ask='hand', forces=chain_forces(80, 2)),
        '下の動滑車から順に、半分、半分と考えよう。',
        ['いちばん下の動滑車：80÷2＝40g。', '上の動滑車は40gで引かれるので、40÷2＝20g。', '手で引く力は20g。1本のひもの組み合わせと考え方がちがうので注意。'], answer_unit='g')
    add(2, '別々のひも', '図の組み合わせ滑車で、80gのおもりを10cm上げるよ。手でひもを何cm引く？（滑車の重さは考えない。）', 40,
        dict(kind='chain', load=80, k=2, wheel=0, ask='handMove', forces=chain_forces(80, 2), lift=10),
        '動滑車1個ごとに、引く長さは2倍になるよ。',
        ['下の動滑車を10cm上げるには、そのひもを10×2＝20cm引く。', '上の動滑車を20cm上げるには、20×2＝40cm引く。', '手で引く長さは40cm。'], answer_unit='cm')
    add(2, '別々のひも', '図のように、別々のひもで動滑車を3個つないだよ。120gのおもりを持ち上げるとき、手で引く力は何g？（滑車の重さは考えない。）', 15,
        dict(kind='chain', load=120, k=3, wheel=0, ask='hand', forces=chain_forces(120, 3)),
        '下から順に÷2を3回くり返そう。',
        ['いちばん下：120÷2＝60g。', 'まん中：60÷2＝30g。', 'いちばん上：30÷2＝15g。手で引く力は15g。'], answer_unit='g')

    # Stage 3: wheel and axle.
    add(3, '輪軸', '図の輪軸で、半径15cmの輪に50gのおもりをつけたよ。半径5cmの輪に何gのおもりをつけるとつり合う？', 150,
        dict(kind='wheel', ask='load', wheels=[dict(r=15, side='left', load=50), dict(r=5, side='right', load=None)]),
        '力×半径が左右で等しくなるよ。',
        ['左：50×15＝750。', '右：□×5＝750。', '□＝750÷5＝150g。小さい輪には大きい力が必要。'], answer_unit='g')
    add(3, '輪軸', '図の輪軸はつり合っているよ。小さい輪のおもりを30cm上げるには、大きい輪のひもを何cm引けばいい？', 90,
        dict(kind='wheel', ask='move', wheels=[dict(r=15, side='left', load=50, move='?'), dict(r=5, side='right', load=150, move=30)]),
        'ひもが動く長さは、輪の半径に比例するよ。',
        ['半径の比は、大きい輪：小さい輪＝15：5＝3：1。', 'ひもが動く長さも3：1になる。', '30×3＝90cm。力は1/3だけど、引く長さは3倍。'], answer_unit='cm')
    add(3, '輪軸', '図の輪軸で、半径10cmの輪に60gのおもりをつけたよ。半径30cmの輪に何gのおもりをつけるとつり合う？', 20,
        dict(kind='wheel', ask='load', wheels=[dict(r=10, side='left', load=60), dict(r=30, side='right', load=None)]),
        '大きい輪の方が、小さい力でつり合うよ。',
        ['左：60×10＝600。', '右：□×30＝600。', '□＝600÷30＝20g。'], answer_unit='g')
    add(3, '輪軸', '図の輪軸で、半径5cmの輪に100gのおもりをつけたよ。半径20cmの輪に何gのおもりをつけるとつり合う？', 25,
        dict(kind='wheel', ask='load', wheels=[dict(r=20, side='left', load=None), dict(r=5, side='right', load=100)]),
        '力×半径で、左右を比べよう。',
        ['右：100×5＝500。', '左：□×20＝500。', '□＝500÷20＝25g。'], answer_unit='g')
    add(3, '輪軸', '図の輪軸には3つの輪があるよ。左側に半径30cmの輪で100g、半径10cmの輪で200gをつけたよ。右側の半径20cmの輪に何gつけるとつり合う？', 250,
        dict(kind='wheel', ask='load', wheels=[dict(r=30, side='left', load=100), dict(r=10, side='left', load=200), dict(r=20, side='right', load=None)]),
        '同じ向きに回そうとする力×半径は、たし算するよ。',
        ['左に回そうとする力：100×30＋200×10＝3000＋2000＝5000。', '右に回そうとする力：□×20。', '□＝5000÷20＝250g。'], answer_unit='g')

    # Stage 4: challenge.
    add(4, '挑戦', '図の動滑車3個は、どれも1個20gだよ。120gのおもりを持ち上げるとき、手で引く力は何g？', 32.5,
        dict(kind='chain', load=120, k=3, wheel=20, ask='hand', forces=chain_forces(120, 3, 20)),
        '下から順に「（下からの力＋滑車の重さ）÷2」をくり返そう。',
        ['いちばん下：（120＋20）÷2＝70g。', 'まん中：（70＋20）÷2＝45g。', 'いちばん上：（45＋20）÷2＝32.5g。'], answer_unit='g', level=2)
    add(4, '挑戦', '図の動滑車2個は、どれも1個10gだよ。80gのおもりを持ち上げるとき、手で引く力は何g？', 27.5,
        dict(kind='chain', load=80, k=2, wheel=10, ask='hand', forces=chain_forces(80, 2, 10)),
        '滑車の重さは、その滑車を支えるひもにだけ加わるよ。',
        ['下の動滑車：（80＋10）÷2＝45g。', '上の動滑車：（45＋10）÷2＝27.5g。', '手で引く力は27.5g。'], answer_unit='g', level=2)
    add(4, '挑戦', '図の動滑車3個は、どれも1個20gだよ。おもりを10cm上げるには、手でひもを何cm引く？', 80,
        dict(kind='chain', load=120, k=3, wheel=20, ask='handMove', forces=chain_forces(120, 3, 20), lift=10),
        '滑車の重さがあっても、引く長さは変わらないよ。',
        ['動滑車1個ごとに、引く長さは2倍になる。', '10×2×2×2＝80cm。', '滑車の重さは力にだけ関係し、長さには関係しない。'], answer_unit='cm', level=2)
    add(4, '挑戦', '図の輪軸はつり合っているよ。小さい輪のおもりを20cm下げると、大きい輪のおもりは何cm上がる？', 60,
        dict(kind='wheel', ask='move', wheels=[dict(r=30, side='left', load=60, move='?'), dict(r=10, side='right', load=180, move=-20)]),
        '半径の比が、動く長さの比になるよ。',
        ['半径の比は30：10＝3：1。', '小さい輪のおもりが20cm下がると、輪軸が回って大きい輪のおもりが上がる。', '20×3＝60cm。'], answer_unit='cm', level=2)
    return rows
