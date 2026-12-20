// Additional practice. Keep the original question bank and its grading keys intact.
window.YuikaRecall = (() => {
  'use strict';
  const key = 'yuika:daily-first:v1';
  const subjects = ['社会','理科','算数','国語'];
  const day = (offset=0) => new Date(Date.now()+32400000+offset*86400000).toISOString().slice(0,10);
  const read = () => JSON.parse(window.YuikaParent.storage.getItem(key)||'{}');
  function record(subject,id,correct) {
    try {
      const data=read(), today=day(), k=JSON.stringify([subject,id]);
      const rows=data[today] ||= {};
      if(Object.hasOwn(rows,k))return;
      rows[k]=!!correct;
      for(const d of Object.keys(data))if(d<day(-30))delete data[d];
      window.YuikaParent.storage.setItem(key,JSON.stringify(data));
    } catch {
      if(!document.getElementById('first-error')){
        const msg=document.createElement('p');
        msg.id='first-error';msg.role='alert';msg.textContent='翌日チェックの記録を保存できませんでした。';
        document.body.prepend(msg);
      }
    }
  }
  function summary(written=false){
    const data=read(), prev=data[day(-1)]||{}, today=data[day()]||{};
    return subjects.map(subject=>{
      const pool=Object.keys(prev).filter(k=>JSON.parse(k)[0]===subject && String(JSON.parse(k)[1]).startsWith("write/")===written);
      const seen=pool.filter(k=>Object.hasOwn(today,k));
      return {subject,total:pool.length,n:seen.length,correct:seen.filter(k=>today[k]).length};
    });
  }
  function mix(items){
    const a=[...items];
    for(let i=a.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  }
  function add(parent,tag,label,fn){
    const el=document.createElement(tag);
    el.textContent=label;
    if(fn){
      el.type='button';el.onclick=fn;
      el.style.cssText='display:block;width:100%;background:#155655;color:white;font:inherit;font-weight:bold;border:none;border-radius:12px;padding:12px;margin:10px 0;min-height:46px';
    }
    parent.append(el);return el;
  }
  function gate(root,alreadyTried=false){
    const nodes=[...root.querySelectorAll('[data-choice],[data-step]')];
    if(!nodes.length)return;
    const wrap=nodes[0].parentElement;
    mix(nodes).forEach((node,i)=>{
      const badge=node.querySelector('span');
      if(badge && /^[A-Z]$/.test(badge.textContent))badge.textContent=String.fromCharCode(65+i);
      wrap.append(node);
    });
    if(alreadyTried)return;
    const fills=[...root.querySelectorAll('[data-fill]')];
    for(const fill of fills)fill.disabled=true;
    const prompt=document.createElement('div');
    wrap.before(prompt);
    for(const node of nodes)node.style.display='none';
    add(prompt,'p','まずは選択肢を見ずに、頭の中で答えを作ろう。');
    add(prompt,'button','選択肢をみる',()=>{
      for(const node of nodes)node.style.removeProperty('display');
      for(const fill of fills)fill.disabled=false;
      prompt.remove();
      wrap.querySelector('[data-choice],[data-step]').focus();
    });
    root.querySelector('#unknown')?.addEventListener('click',()=>{
      for(const node of nodes)node.style.removeProperty('display');
      prompt.remove();
    },{once:true});
  }

  // Two prompts and a misconception per concept. Self-assessment is separate from automatic grading.
  const bank={
    社会:[
      ['版籍奉還とは？','1869年、大名は何を誰に返した？','大名が土地と人民を支配する権利を朝廷に返した。','版籍奉還で藩がなくなった。','藩を廃止して府県を置いたのは1871年の廃藩置県。'],
      ['地租改正で政府の税収が安定した理由は？','不作の年でも政府が一定の税収を見込めたのはなぜ？','収穫量ではなく地価を基準にし、土地所有者に現金で納めさせたから。','毎年の米の収穫量の3％を納めた。','当初は地価の3％。米の収穫量とは連動しない。'],
      ['徴兵令はどんな法律？','1873年、原則だれに兵役の義務を課した？','原則として満20歳の男子に兵役の義務を課した。','武士だけが兵士になった。','身分に関係なく兵を集める制度で、免除の規定もあった。'],
      ['富岡製糸場を「官営」とよぶ理由は？','明治政府が設立し経営する工場を何とよぶ？ 理由も言おう。','官営工場。政府が設立し、経営したから。','生糸を作る工場はすべて官営だ。','製糸は作るもの、官営は経営する人に注目した呼び名。'],
      ['鉄道が発達すると工場にはどんな利点がある？','原料の産地と工場、港が鉄道でつながると産業が発展するのはなぜ？','原料や製品を一度に多く、速く運べるから。','鉄道が役に立ったのは人の移動だけだ。','貨物も運べる。原料の仕入れや製品の出荷がしやすくなる。']
    ],
    理科:[
      ['同じ体積の空気を水蒸気量を変えずに冷やすと、結露する前の湿度は？','水蒸気を加えずに湿度が上がるのはなぜ？ 空気を冷やす場合で説明しよう。','気温が下がると飽和水蒸気量が小さくなり、湿度が上がる。','水蒸気量が同じなら湿度も同じだ。','湿度は実際の水蒸気量を飽和水蒸気量で割った割合。分母が変わる。'],
      ['同じ熱量を与えると、水100gと200gではどちらの温度が何倍上がる？ 沸騰や熱の逃げはない。','水の重さを半分にして同じ熱量を与えると温度の上がり方は？ 沸騰や熱の逃げはない。','水の量が半分なら温度の上昇は2倍。100gの方が2倍上がる。','水が多いほど同じ熱で温度が高く上がる。','同じ熱が多くの水に分かれると、1gあたりの熱は少なくなる。'],
      ['水と氷が混じった状態で加熱しても、氷が残っている間の温度は？','1気圧で純粋な氷がとけている間、加えた熱は何に使われる？','約0℃のまま。熱は氷を水に変えるために使われる。','氷がとけ始めるとすぐに全体が10℃になる。','氷と水が混ざってつり合っている間は、熱は状態変化に使われる。'],
      ['てこのおもりを支点から2倍遠くすると、同じはたらきに必要な重さは？','てこで半分の重さのおもりとつり合うには、軽い方の距離をどうする？','重さ×支点からの距離が同じになるように、重さは半分、距離は2倍にする。','支点に近いほど軽い力で持ち上げられる。','同じ力なら支点から遠いほど回すはたらきが大きい。'],
      ['動滑車1個を2本のロープ部分で支えると、必要な力は？ 摩擦と滑車の重さは無視。','動滑車で引く力を半分にできるとき、物を10cm上げるには何cm引く？','必要な力は半分になり、引く距離は2倍。10cm上げるなら20cm引く。','力も引く距離も半分になる。','支える2本をそれぞれ10cmずつ短くする必要がある。']
    ],
    算数:[
      ['長さ120mの列車が秒速20mで電柱を通過。何秒？','秒速20mで電柱を通過するのに6秒かかる列車の長さは？','先頭が電柱に着いてから最後尾が通るまでに列車の長さだけ進む。120÷20＝6秒、20×6＝120m。','電柱の幅はほぼゼロだから0秒だ。','最後尾が通り終わるまでを考える。'],
      ['100mの列車が200mの橋を渡り切るとき、何m進む？','橋を渡り切るまでに300m進んだ。列車が100mなら橋の長さは？','橋の長さと列車の長さを足す。100＋200＝300m。逆に300−100＝200m。','橋の長さだけ進めば最後尾も渡り終える。','先頭が橋の出口に着いた後、列車の長さだけ進む。'],
      ['800円の25％は何円？','200円が代金の25％なら代金は何円？','25％は4分の1。800÷4＝200円、200×4＝800円。','25％は25円のことだ。','割合なので、もとにする金額によって変わる。'],
      ['赤と白の比が2対3で全部で20個。赤は？','赤が8個で赤と白の比は2対3。全部で何個？','比の合計は5。1つ分が4個なので、赤8個、白12個、合計20個。','赤は全体の3分の2だ。','比べる相手が全体なら分母は2＋3＝5。'],
      ['時速72kmを秒速何mに直せる？','秒速20mで1時間走ると何km？','1時間は3600秒。72000÷3600＝秒速20m。20×3600＝72000m＝72km。','時速72kmは秒速72mだ。','時間と距離の両方の単位を変える。']
    ],
    国語:[
      ['「雨が降った。だから試合は中止だ」の前後の関係は？','「試合が中止になった」の理由は？ 「雨が降った。だから試合は中止だ」から答えよう。','前が理由、後が結果。雨が降ったために試合が中止になった。','「だから」は反対の内容をつなぐ。','理由から結果へつなぐ順接。反対の展開なら「しかし」などを使う。'],
      ['「弟は花を買った。それを母に渡した」の「それ」は何？','弟が母に渡したものを、指示語を使わずに答えよう。「弟は花を買った。それを母に渡した」','弟が買った花。前の文の内容を当てはめると自然につながる。','「それ」は母を指す。','渡した相手は母。渡したものは花。'],
      ['「青い鳥が空を飛ぶ」の主語と述語は？','「青い鳥が空を飛ぶ」で、何がどうする？','主語は「鳥が」、述語は「飛ぶ」。「青い」は鳥を詳しくする。','「空を」が主語だ。','飛ぶ動作をするのは鳥。空は通る場所。'],
      ['「手を貸す」の意味を説明しよう。','「荷物が重いので手を貸して」を別の言葉で言おう。','手伝うこと。「荷物を運ぶのを手伝って」と言い換えられる。','「手を貸す」は自分の手を見せることだ。','慣用句なので、まとまりで「助ける」という意味になる。'],
      ['「走った。しかし間に合わなかった」の接続語の働きは？','「走った。だから間に合った」と「走った。しかし間に合わなかった」の違いは？','「しかし」は予想と反対の結果を示す逆接。「だから」は順接。','「しかし」は同じ内容を言い換える語だ。','予想と逆の展開を示す。「つまり」なら言い換えに使える。']
    ]
  };

  function open(subject){
    const box=document.createElement('dialog');
    box.style.cssText='width:min(520px,92vw);max-height:90dvh;box-sizing:border-box;border:0;border-radius:20px;padding:22px;color:#193449;background:white;line-height:1.65;font:16px/1.65 sans-serif';
    document.body.append(box);
    box.onclose=()=>box.remove();
    const label=(tag,str,fn)=>add(box,tag,str,fn);
    function reset(title){
      box.replaceChildren();box.scrollTop=0;
      label('button','閉じる',()=>box.close()).style.cssText+=';width:auto;margin-left:auto;background:#edf3f5;color:#234';
      label('h2',title);
    }
    function stats(){
      reset('翌日チェック');
      label('p','昨日解いた問題のうち、今日も解いた問題の最初の結果。解き直しても変わりません。日本時間・この端末で導入後に解いた分が対象です。');
      for(const written of [false,true]){
        label('h3',written?'一文で説明・自己採点':'通常の問題・暗記カード');
        try {
          for(const r of summary(written)){
            const rate=r.n?Math.round(100*r.correct/r.n)+'％（'+r.correct+'／'+r.n+'問正解）':'集計前';
            label('p',r.subject+'　'+rate+'　未再挑戦 '+(r.total-r.n)+'問');
          }
        }catch{label('p','記録を読み取れませんでした。');}
      }
      label('p','通常の問題は選択肢・ヒントの利用を含みます。2段階式は最初の回答で判定。暗記カードは自己判定を含みます。');
      label('button','練習へ',menu);
    }
    function menu(){
      reset('一文で説明しよう');
      label('p','同じテーマを違う聞き方で練習。お手本と比べて、自分で採点しよう。');
      for(const name of subjects.includes(subject)?[subject]:subjects){
        label('button',name+'　言いかえ問題 5問',()=>start(name,false));
        label('button',name+'　どこが違う？ 5問',()=>start(name,true));
      }
      label('button','翌日チェックを見る',stats);
    }
    function start(name,why){
      const queue=mix(bank[name].map((row,i)=>({row,i})));
      let pos=0,score=0;
      function show(){
        reset(name+'　'+(pos+1)+' / '+queue.length);
        const {row,i}=queue[pos], id='write/'+name+'/'+i+(why?'/why':'/explain');
        let variant=0;
        const vk='yuika:phrasing:'+id;
        try{ variant=Number(window.YuikaParent.storage.getItem(vk))===1?1:0; }catch{}
        label('h3',why?'「'+row[3]+'」のどこが違う？ 正しく直して理由も書こう。':row[variant]);
        const input=label('textarea','');
        input.placeholder='自分の言葉で一文を書こう';input.setAttribute('aria-label','自分の説明');
        input.style.cssText='width:100%;box-sizing:border-box;min-height:110px;padding:12px;border:1px solid #799795;border-radius:12px;font:inherit';
        const note=label('p','書いた文章は保存・送信しません。');
        const check=label('button','お手本と比べる',()=>reveal(false));
        const unknown=label('button','わからない',()=>reveal(true));
        function reveal(skip){
          if(!skip&&!input.value.trim()){note.textContent='まず一文を書いてみよう。';input.focus();return;}
          input.readOnly=true;check.remove();unknown.remove();note.remove();
          label('h3','お手本');label('p',why?row[4]:row[2]);
          label('p',skip?'今回は「わからない」で記録しました。':'聞かれたことに答えて、理由や大事な言葉も入っていた？');
          let marked=false;
          function mark(ok){
            if(marked)return;marked=true;score+=Number(ok);
            record(name,id,ok);
            try{window.YuikaParent.storage.setItem(vk,String(1-variant));}catch{}
          }
          function next(ok){
            mark(ok);
            if(++pos<queue.length)return show();
            reset(name+'　自己採点 '+score+' / '+queue.length);
            label('button','もう一度練習する',menu);label('button','翌日チェック',stats);
          }
          if(skip){mark(false);label('button','次へ',()=>next(false));}
          else{
            label('button','説明できた',()=>next(true));
            label('button','もう少し練習',()=>next(false));
          }
        }
      }
      show();
    }
    if(subject==='stats')stats();else menu();
    box.showModal();
  }
  return {gate,record,open,summary,mix};
})();
