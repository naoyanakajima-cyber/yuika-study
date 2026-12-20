/* Each stable template is counted once, even when its numbers change. */
(() => {
'use strict';
const topics = ['天気','メダカ','滑車と輪軸','熱量','湿度'];
const shuffle = xs => {
  const out = xs.slice();
  for(let i=out.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [out[i],out[j]]=[out[j],out[i]];
  }
  return out;
};
function bank(n) {
  const rows=[];
  function add(topic,level,id,question,expected,wrong,explanation){
    const choices=shuffle([expected,...wrong].map(String));
    rows.push({topic:topics[topic],level,id,question,expected:String(expected),choices,explanation});
  }
  const b=(...args)=>add(args[0],'基本',...args.slice(1));
  const a=(...args)=>add(args[0],'応用',...args.slice(1));
  const m=(...args)=>add(args[0],'模試',...args.slice(1));
  b(0,'air','春と秋に日本へ来る暖かく乾いた気団は？','長江',['小笠原','シベリア'],'大陸でできるので乾いている。小笠原は暖かく湿る。');
  b(0,'rain','梅雨前線の北側の冷たく湿った気団は？','オホーツク海',['長江','小笠原'],'南の小笠原気団と向かい合う。');
  b(0,'high','日本付近の高気圧の地表近くの風は？','時計回りに吹き出す',['時計回りに吹き込む','反時計回りに吹き込む'],'北半球の高気圧では中心から外へ向かう。');
  b(0,'force','風力は0から12まで。全部で何段階？',13,[12,11],'0も数えるので12＋1。');
  b(0,'cloud','温暖前線が近づくと広い範囲で降りやすい雨は？','弱く長い雨',['短く激しい雨','必ず雪'],'暖気がゆるやかに上がり、層状の雲が広がる。');
  b(1,'pair','左右に一対ずつあるひれは？','胸びれと腹びれ',['背びれと尻びれ','尾びれと胸びれ'],'胸と腹に左右一枚ずつある。');
  b(1,'male','背びれに切れ込みがあり、尻びれが平行四辺形に近いのは？','オス',['メス','卵'],'成長したオスは尻びれも大きい。');
  b(1,'yolk','ふ化直後の養分をたくわえる部分は？','卵黄のう',['心臓','えら'],'卵黄のうの養分を使って成長する。');
  b(1,'water','水道水をくみ置きする主な目的は？','塩素を減らす',['塩分を増やす','酸素をなくす'],'消毒用の塩素は魚に害がある。');
  b(1,'gill','メダカが水中の酸素を取り入れる器官は？','えら',['肺','尾びれ'],'えらで水に溶けた酸素を取り込む。');
  b(2,'fixed','中心が天井に固定され回転する滑車は？','定滑車',['動滑車','輪軸'],'中心が動くかを見よう。');
  b(2,'moving','おもりと一緒に中心が上下する滑車は？','動滑車',['定滑車','輪軸'],'おもりと一緒に動く。');
  b(2,'wheel','半径の違う二つの輪が同じ軸で一緒に回る道具は？','輪軸',['動滑車','定滑車'],'二つの輪は同じ角度だけ回る。');
  b(2,'fixedForce',`定滑車だけで${n*10}gを支える力は何g？ 摩擦はない。`,n*10,[n*5,n*20],'向きだけが変わり、力の大きさは同じ。');
  b(2,'two',`重さを無視できる動滑車を同じひも2本分で支える。${n*10}gを支える力は何g？`,n*5,[n*10,n*20],'同じ張力が2本分。重さを2で割る。');
  b(3,'liquid',`水${n}gを10℃温める熱量は何cal？`,n*10,[n*5,n*80],'水は1g・1℃あたり1cal。重さ×10。');
  b(3,'ice',`−10℃の氷${n}gを0℃の氷にする熱量は何cal？`,n*5,[n*10,n*80],'氷は1g・1℃あたり0.5cal。重さ×10×0.5。');
  b(3,'melt',`0℃の氷${n}gを0℃の水にする熱量は何cal？`,n*80,[n*10,n*540],'温度が変わらなくても溶かすには1gあたり80cal。');
  b(3,'boil',`100℃の水${n}gを全て100℃の水蒸気にするには何cal？`,n*540,[n*80,n*100],'蒸発には1gあたり540cal。');
  b(3,'steam',`100℃の水蒸気${n}gを120℃にする熱量は何cal？`,n*10,[n*20,n*540],'水蒸気は1g・1℃あたり0.5cal。重さ×20×0.5。');
  b(4,'dry','乾湿球湿度計で気温を読むのは？','乾球',['湿球','両方の平均'],'湿球は水の蒸発で温度が下がることがある。');
  b(4,'dew','空気を冷やし水滴ができ始める温度は？','露点',['湿度','沸点'],'露点で水蒸気が飽和する。');
  b(4,'full','実際の水蒸気量と飽和水蒸気量が等しい。湿度は何％？',100,[1,0],'1は割合。百分率では1×100＝100％。');
  b(4,'wet','正しく測定して乾球と湿球が同じ温度。湿度は何％？',100,[0,50],'飽和していて湿球の水が蒸発して冷える効果がない。');
  b(4,'half',`空気1m³に水蒸気${n/2}g。最大${n}gまで入る。湿度は何％？`,50,[0.5,100],'半分なので0.5×100＝50％。');
  a(0,'front','観測記録　12時 南風 24℃ → 13時 強い雨 → 14時 北風 16℃。通過した可能性が高いのは？','寒冷前線',['温暖前線','停滞前線'],'冷気が暖気を押し上げて激しい雨が降り、通過後は冷える。');
  a(0,'typhoon','夏の終わり、台風が北上後に東へ曲がった。沿った気団のへりと、曲げた風は？','小笠原・偏西風',['長江・偏西風','小笠原・季節風'],'太平洋高気圧のへりを進み、上空の西風に流される。');
  a(0,'map','春、雨雲の東端は町の西360km。形を変えず毎時30kmで東進。午前6時の何時間後に届く？',12,[6,18],'360÷30＝12時間。午後6時ごろ。');
  a(1,'control','光の有無と卵のふ化を調べる。明るい25℃の水そうと比べる条件は？ 他は同じ。','暗い25℃',['暗い20℃','明るい20℃'],'調べたい光の条件だけを変える。');
  a(1,'days','同条件で水温だけを変えた記録。20℃で13日、25℃で10日、28℃で9日。言えるのは？','この範囲では高温ほど早い',['40℃なら必ず早い','水温は関係ない'],'観測した範囲をこえては断定できない。');
  a(1,'tank','親が卵を食べるのを防ぎ、水温の急変も避けたい。どうする？','卵を水草ごと同じ水温の別容器へ',['親と一緒に残す','卵を冷たい水道水へ'],'親から離し、水温と水質の急変を避ける。');
  a(2,'mass',`動滑車の重さ20g、おもり${n*10}g。ひも2本分で支える力は何g？`,n*5+10,[n*5,n*5+20],'動滑車も持ち上げるので（おもり＋20）÷2。');
  a(2,'distance',`動滑車を同じひも2本分で支える。滑車を${n}cm上げるには何cm引く？`,2*n,[n,n/2],'両側のひもが同じ長さずつ短くなる。');
  a(2,'balance',`半径15cmの輪に${n}g。半径5cmの輪に何gでつり合う？`,3*n,[n,n*5],'15×重さ＝5×答え。小さい輪は3倍の力。');
  a(3,'steps',`0℃の氷${n}gを20℃の水にする熱量は何cal？`,100*n,[20*n,80*n],'溶かす80×重さと温める20×重さを足す。');
  a(3,'plateau',`0℃の氷${n}gを毎分80calで加熱。全て溶けるまで何分？`,n,[n*2,n*80],'80×重さを毎分80で割る。溶けている間は0℃。');
  a(3,'mix',`20℃の水${n*3}gと80℃の水${n}gを混ぜる。何℃？`,35,[50,65],'冷たい水が3倍。（20×3＋80）÷4＝35。');
  a(4,'pct',`1m³に最大${n}g、実際は${n*0.75}g。湿度は何％？`,75,[0.75,25],'実際÷最大×100。0.75は75％。');
  a(4,'drops',`空気1m³に水蒸気${n}g。冷やすと最大量が${n-6}gに。水滴は何g？`,6,[n,n-6],'入りきらない分だけ水滴になる。');
  a(4,'reverse',`最大量が1m³あたり${n}gで湿度40％。1m³中の水蒸気は何g？`,n*4/10,[n*6/10,n*40],'最大量×0.4。');
  m(0,'winter','西高東低。大陸から来た風が日本海を渡り山に当たる。雪が多いのは？','日本海側',['太平洋側','両側で必ず同じ'],'海で水蒸気を受け取り、山を上ると冷えて雪になる。');
  m(0,'lines','1000hPaの線から低気圧の中心へ4hPaごとに進む。次を1本目とした3本目は何hPa？',988,[992,1012],'1000−4×3＝988。');
  m(1,'egg','卵の中で赤い血液が流れている。ふ化する前から働いているのは？','心臓',['胸びれ','卵黄のう'],'心臓が血液を送り出す。');
  m(1,'test','水温とふ化率を比べた。Aは20℃で10個中8個、Bは25℃で20個中14個。ふ化率が高いのは？','A',['B','同じ'],'Aは80％、Bは70％。個数でなく割合を比べる。');
  m(2,'travel',`半径4cmの輪がひもを${n}cm巻いた。半径12cmの輪で同じ回転数なら何cm巻く？`,3*n,[n,n/2],'一周の長さは半径に比例。12÷4＝3倍。');
  m(2,'load',`ひも2本分で支える動滑車を${n}gの力でつり合わせた。動滑車が10gならおもりは何g？`,2*n-10,[2*n,2*n+10],'2本分の力から動滑車の重さを引く。');
  m(3,'warming',`−10℃の氷${n}gを0℃の水にするには何cal？`,85*n,[80*n,90*n],'氷を温める0.5×10と溶かす80の合計が1gあたり85cal。');
  m(3,'curve',`0℃の氷${n}gに毎分${n*10}calを加える。6分後の状態は？`,'氷と水が共存',['水だけ','氷だけ'],'全て溶けるまで8分。6分ではまだ氷が残る。');
  m(4,'cool','1m³に水蒸気12g。飽和量は25℃で23.0g、20℃で17.3g、10℃で9.4g。25℃から10℃まで冷やすと水滴は何g？',2.6,[13.6,7.9],'実際の12gから9.4gを引く。');
  m(4,'room','同じ気温で乾球と湿球の差がA室は1℃、B室は5℃。湿度が低いのは？','B室',['A室','同じ'],'乾燥するほど蒸発が盛んで湿球が下がり、差が広がる。');
  return rows;
}

const key='yuika-monthly-science-v1';
const read=()=>JSON.parse(window.YuikaParent.storage.getItem(key)||'{"seen":{},"history":[],"round":0}');
const save=data=>window.YuikaParent.storage.setItem(key,JSON.stringify(data));
const score=xs=>xs.filter(x=>x.correct).length+'/'+xs.length;
function open(){
  const box=document.createElement('dialog');
  box.style.cssText='width:min(94vw,610px);max-height:86dvh;border:none;border-radius:20px;padding:22px;color:var(--ink);font:500 16px/1.65 var(--font);background:var(--bg)';
  box.setAttribute('aria-label','理科 マンスリー対策');
  document.body.append(box);
  box.showModal();
  let timer,active=false,questions,answers,index,end,mode,first;
  function line(value,tag='p'){
    const el=document.createElement(tag);
    el.textContent=value;
    el.style.whiteSpace='pre-line';
    box.append(el);
    return el;
  }
  function button(label,fn,primary=false){
    const el=line(label,'button');
    el.type='button';
    el.style.cssText='display:block;width:100%;min-height:48px;margin:9px 0;border:1px solid #b9d9d6;border-radius:14px;padding:12px;font:700 16px var(--font);background:'+(primary?'var(--science-text);color:white':'white;color:var(--science-text)');
    el.onclick=fn;
    return el;
  }
  function clear(title){
    box.replaceChildren();
    if(window.YuikaParent.active)line('保護者確認中・記録と通知は練習用です');
    const heading=line(title,'h2');
    heading.tabIndex=-1;
    heading.focus();
    box.scrollTop=0;
  }
  box.oncancel=e=>{if(active)e.preventDefault();};
  box.onclose=()=>{clearInterval(timer);box.remove();};
  function menu(){
    clear('理科 マンスリー対策');
    line('天気・メダカ・滑車と輪軸・熱量・湿度\n熱の出入りは問題にあるものだけ。ひもの重さと摩擦は考えません。');
    button('基本 25問 ＋ 応用 15問',()=>start('総合'),true);
    button('応用だけ 15問',()=>start('応用'));
    topics.forEach(t=>button(t+'　基本5問＋応用3問',()=>start(t)));
    line('模試は練習とは別の10問。15分で自動採点します。未回答は不正解です。途中でページを閉じると答案は残りません。');
    button('15分模試を始める',()=>start('模試'),true);
    button('ホームへ',()=>box.close());
    line('この端末の最近の記録','h3');
    line('初見はこの対策で初めて表示した問題。数字だけ変えた問題は復習です。');
    try{
      for(const h of read().history){
        button(new Date(h.at).toLocaleString('ja-JP')+'　'+h.mode+'　'+score(h.rows),()=>result(h));
      }
    }catch{line('記録を読み込めません。保存設定を確認してください。');}
  }
  function start(label,retry){
    mode=label;
    let data;
    try{
      data=read();
      const pool=bank(20*(1+data.round%4));
      questions=retry?shuffle(pool.filter(q=>retry.includes(q.id))):
        label==='総合'?['基本','応用'].flatMap(l=>shuffle(pool.filter(q=>q.level===l))):
        shuffle(pool.filter(q=>topics.includes(label)?q.topic===label&&q.level!=='模試':q.level===label));
      data.round++;
      save(data);
    }catch{line('保存ができません。端末の空き容量と保存設定を確認してください。');return;}
    first={};answers=[];index=0;active=true;
    end=mode==='模試'?Date.now()+900000:0;
    if(end)timer=setInterval(tick,250);
    show();
  }
  let clock;
  function tick(){
    if(!active||!end)return;
    const s=Math.ceil((end-Date.now())/1000);
    if(s<=0)return finish();
    clock.textContent='残り '+Math.floor(s/60)+'分 '+String(s%60).padStart(2,'0')+'秒';
  }
  function show(){
    const q=questions[index];
    if(!(q.id in first)){
      try{
        const data=read();
        first[q.id]=!data.seen[q.id];
        data.seen[q.id]=true;
        save(data);
      }catch{first[q.id]=false;}
    }
    clear(q.topic+'　'+(index+1)+' / '+questions.length);
    clock=line(q.level+'　'+(first[q.id]?'初見':'復習'));
    if(end)tick();
    if(!active)return;
    line(q.question,'h3');
    const choices=[];
    const reveal=button('まず考えてから選択肢をみる',()=>{
      reveal.remove();
      choices.forEach(el=>el.style.display='block');
      choices[0].focus();
    });
    for(const choice of [...shuffle(q.choices),'わからない']){
      const option=button(choice,()=>{
        if(end&&Date.now()>=end)return finish();
        answers[index]=choice;
        if(end){
          if(index<questions.length-1)index++;
          show();
        }else{
          clear(choice===q.expected?'正解！':'もう一度確認');
          line(q.question);
          line('答え　'+q.expected+'\n'+q.explanation);
          button(index+1===questions.length?'結果を見る':'次へ',()=>{
            if(++index===questions.length)finish();else show();
          },true);
          if(index+1<questions.length)button('ここまでを採点',finish);
        }
      },answers[index]===choice);
      if(choice!=='わからない' && !answers[index]){
        choices.push(option);option.style.display='none';
      }
    }
    if(answers[index])reveal.remove();
    if(end){
      if(index)button('前へ',()=>{index--;show();});
      if(index+1<questions.length)button('次へ',()=>{index++;show();});
      button('提出する（回答済み '+answers.filter(Boolean).length+'問）',()=>{
        if(confirm('未回答も含めて採点しますか？'))finish();
      });
    }else if(index)button('ここまでを採点',finish);
    button('中断して戻る',()=>{
      if(confirm('今回の答案を保存せずに戻りますか？')){
        active=false;clearInterval(timer);menu();
      }
    });
  }
  function finish(){
    if(!active)return;
    active=false;
    clearInterval(timer);
    const rows=questions.slice(0,end?questions.length:answers.length).map((q,i)=>({
      ...q,response:answers[i]??'未回答',correct:answers[i]===q.expected,
      kind:first[q.id]===undefined?'未表示':first[q.id]?'初見':'復習'
    }));
    for(const r of rows)if(r.response!=='未回答')window.YuikaRecall.record('理科','monthly/'+r.id,r.correct);
    const h={at:new Date().toISOString(),mode,rows};
    result(h);
    try{
      const data=read();
      data.history=[h,...data.history].slice(0,20);
      save(data);
    }catch{line('今回の結果を保存できませんでした。');}
    try{
      if(!window.YuikaParent.suppress())window.YuikaReports.enqueue({
        version:1,id:'monthly:'+window.YuikaReports.id(),app:'science',subject:'理科',
        unit:'マンスリー対策',mode,completedAt:h.at,total:rows.length,
        correct:rows.filter(r=>r.correct).length,detail:'full',
        answers:rows.map(({topic,level,kind,question,response,expected,correct,explanation})=>({
          question:topic+'：'+question,response,expected,correct,explanation,hint:false,mode:level+'・'+kind
        }))
      });
    }catch{line('通知の登録ができませんでした。');}
  }
  function result(h){
    clear(h.mode+'　'+score(h.rows)+'問正解');
    for(const name of ['初見','復習','未表示',...topics]){
      const group=h.rows.filter(r=>r.kind===name||r.topic===name);
      if(group.length)line(name+'　'+score(group)+'（'+Math.round(100*group.filter(r=>r.correct).length/group.length)+'％）');
    }
    const misses=h.rows.filter(r=>!r.correct).map(r=>r.id);
    if(misses.length)button('間違えた '+misses.length+' 問を解き直す',()=>start('解き直し',misses),true);
    button('対策メニューへ',menu);
    h.rows.forEach((r,i)=>{
      line((i+1)+'　'+(r.correct?'正解':'確認')+'・'+r.kind,'h3');
      line(r.question+'\n回答　'+r.response+'　正解　'+r.expected+'\n'+r.explanation);
    });
    button('ホームへ',()=>box.close());
  }
  menu();
}
window.YuikaMonthly={open};
})();
