// Figures for 熱量と湿度の計算（図で解く）. Drawing and wording only: grading,
// selection and storage stay with the shared quiz.
const HEAT_UNIT='熱量と湿度の計算（図で解く）';
const HEAT_SAT=[[5,6.8],[10,9.4],[15,12.8],[20,17.3],[25,23],[30,30.3],[35,39.6]];
const isHeatFigure=q=>q?.unitId==='rika-heat-zu'&&!!q.figure;
function heatFigure(q,reveal=false){
 const f=q.figure,ink='currentColor',green='#146660',orange='#A24E17',blue='#2F6FA8',gray='#5B6274';
 const answer=String(q.answer)+q.answerUnit,parts=[];let H=300;const W=360;
 const line=(x1,y1,x2,y2,extra='')=>parts.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${ink}" stroke-width="2" stroke-linecap="round" ${extra}/>`);
 const text=(x,y,t,{anchor='middle',size=14,color=ink,weight=700}={})=>parts.push(`<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" fill="${color}">${esc(t)}</text>`);
 const wide=s=>[...s].reduce((n,c)=>n+(/[ -~]/.test(c)?8.2:14.5),0);
 const tag=(x,y,t,anchor='middle')=>{const c=reveal?green:orange,w=wide(t)+16,left=anchor==='start'?x:anchor==='end'?x-w:x-w/2;parts.push(`<rect x="${left}" y="${y-17}" width="${w}" height="24" rx="12" fill="${reveal?'#E4F5F2':'#FFF0E5'}" stroke="${c}" stroke-width="1.5"/>`);text(left+w/2,y,t,{color:c});};
 // The asked value: "?" first, the answer after checking.
 const asked='?'+q.answerUnit,shown=reveal?answer:asked;
 const down=(x,y1,y2,c=ink)=>parts.push(`<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2-7}" stroke="${c}" stroke-width="2.5"/><path d="M${x-6} ${y2-9}L${x} ${y2}L${x+6} ${y2-9}z" fill="${c}"/>`);
 const deg=t=>String(t).replace('-','−')+'℃',tidy=n=>String(Number(n.toFixed(2)));
 const memo=y=>{parts.push(`<rect x="10" y="${y}" width="340" height="62" rx="8" fill="#F5F6FA" stroke="#C9CED8"/>`);text(22,y+18,'1gあたりに必要な熱（カロリー）',{anchor:'start',size:12,color:gray});text(22,y+36,'1℃上げる：水 1 ／ 氷・水蒸気 0.5',{anchor:'start',size:13,color:'#273043'});text(22,y+54,'氷をとかす 80 ／ 水を水蒸気にする 540',{anchor:'start',size:13,color:'#273043'});return y+70;};
 const fills={氷:'#E3F0FA',水:'#BFDDF3',水蒸気:'#F3F4F7'};
 if(f.kind==='path'){
  const hidden=f.hide&&!reveal,nodes=hidden?[f.nodes[0],f.nodes.at(-1)]:f.nodes;
  text(22,20,`全体の重さ ${f.mass}g`,{anchor:'start'});let y=32;
  nodes.forEach((n,i)=>{
   const unknown=f.ask==='end'&&i===nodes.length-1;
   parts.push(`<rect x="22" y="${y}" width="128" height="34" rx="8" fill="${fills[n.state]}" stroke="${ink}" stroke-width="2"/>`);
   text(86,y+22,unknown&&!reveal?`?℃の${n.state}`:`${deg(n.t)}の${n.state}`,{size:15,color:unknown?(reveal?green:orange):'#273043'});
   if(i<nodes.length-1){
    const m=nodes[i+1],gap=hidden?78:46;down(86,y+36,y+34+gap-2);
    if(hidden){text(104,y+68,'とちゅうの段階を',{anchor:'start',size:13,color:orange});text(104,y+86,'ノートに書いてみよう',{anchor:'start',size:13,color:orange});}
    else{
     const change=n.state!==m.state,rate=change?(n.state==='氷'?80:540):(n.state==='水'?1:.5),dt=m.t-n.t;
     const label=change?(n.state==='氷'?'とかす':'水蒸気にする'):unknown||f.ask==='end'?'温度を上げる':`${dt}℃上げる`;
     text(104,y+54,label,{anchor:'start',size:13});
     if(reveal)text(104,y+71,change?`${f.mass}×${rate}＝${f.mass*rate}`:`${f.mass}×${rate}×${dt}＝${f.mass*rate*dt}`,{anchor:'start',size:14,color:green});
    }
    y+=34+gap;
   }else y+=34;
  });
  y+=30;
  if(f.ask==='total'){text(40,y,'必要な熱量の合計',{anchor:'start'});tag(172,y,shown,'start');}
  else{text(40,y,`加えた熱量 ${f.total}カロリー`,{anchor:'start'});}
  H=memo(y+20);
 }else if(f.kind==='curve'){
  const [L,R,T,B]=[52,336,54,232],xs=f.pts.map(p=>p[0]),ys=f.pts.map(p=>p[1]),x1=xs.at(-1),lo=Math.min(0,...ys),hi=Math.max(...ys);
  const X=v=>L+(R-L)*v/x1,Y=v=>B-(B-T)*(v-lo)/(hi-lo);
  const mass=f.ask==='mass'?shown:f.mass+'g',rate=f.ask==='rate'?shown:f.rate&&f.rate+'カロリー';
  if(f.ask==='mass'){text(120,24,'はじめの氷',{anchor:'end'});tag(128,24,mass,'start');text(348,24,'毎分'+rate,{anchor:'end',size:13});}
  else if(f.ask==='rate'){text(16,24,'氷 '+mass,{anchor:'start'});text(150,24,'毎分',{anchor:'end'});tag(156,24,rate,'start');}
  else text(16,24,'氷 '+mass+(rate?'　毎分'+rate:''),{anchor:'start'});
  line(L,T-10,L,B);line(L,B,R+8,B);text(L-6,T-14,'温度(℃)',{size:12,color:gray});text(R+8,B+36,'時間(分)',{anchor:'end',size:12,color:gray});
  const melt=f.pts.find((p,i)=>i&&p[1]===0&&f.pts[i-1][1]===0),mi=f.pts.indexOf(melt);
  // For the challenge the flat part's end time is what the child must work out first.
  const hideX=f.ask==='temp'&&!reveal?[melt[0]]:[];
  [...new Set([lo,0,hi])].forEach(v=>{if(f.ask==='temp'&&v===hi&&!reveal)return;text(L-6,Y(v)+5,String(v).replace('-','−'),{anchor:'end',size:13});parts.push(`<line x1="${L}" y1="${Y(v)}" x2="${R}" y2="${Y(v)}" stroke="#C9CED8" stroke-dasharray="4 4"/>`);});
  f.pts.forEach(([v,t],i)=>{if(hideX.includes(v)||f.ask==='temp'&&i===f.pts.length-1)return;text(X(v),B+18,String(v),{size:13});if(t!==lo||t===0)parts.push(`<line x1="${X(v)}" y1="${Y(t)}" x2="${X(v)}" y2="${B}" stroke="#C9CED8" stroke-dasharray="4 4"/>`);});
  parts.push(`<polyline points="${f.pts.map(p=>X(p[0])+','+Y(p[1])).join(' ')}" fill="none" stroke="${blue}" stroke-width="3.5" stroke-linejoin="round"/>`);
  const mx=(X(f.pts[mi-1][0])+X(melt[0]))/2;
  if(reveal){parts.push(`<line x1="${X(f.pts[mi-1][0])}" y1="${Y(0)}" x2="${X(melt[0])}" y2="${Y(0)}" stroke="${green}" stroke-width="6" stroke-linecap="round"/>`);if(f.ask!=='melt')text(mx,Y(0)-14,`とけている ${melt[0]-f.pts[mi-1][0]}分間`,{size:13,color:green});}
  if(f.ask==='melt')tag(mx,Y(0)-16,reveal?answer:'とけている ?分間');
  if(f.ask==='temp'){const t=q.answer;parts.push(`<line x1="${X(f.x)}" y1="${Y(t)}" x2="${X(f.x)}" y2="${B}" stroke="${orange}" stroke-width="2" stroke-dasharray="4 3"/><circle cx="${X(f.x)}" cy="${Y(t)}" r="5" fill="${orange}"/>`);text(X(f.x),B+18,String(f.x),{size:13});tag(X(f.x)-12,Y(t)-10,shown,'end');if(!reveal)text(180,B+52,'グラフはおよその形だよ。計算で求めよう。',{size:12,color:gray});}
  H=memo(B+(f.ask==='temp'?62:48));
 }else if(f.kind==='melt'){
  const melted=f.total/80,w=300*melted/f.mass;
  text(180,24,`0℃の氷 ${f.mass}g`);
  parts.push(`<rect x="30" y="40" width="300" height="54" rx="8" fill="${fills['氷']}" stroke="${ink}" stroke-width="2"/>`);
  if(reveal){parts.push(`<rect x="31" y="41" width="${w}" height="52" rx="7" fill="${fills['水']}"/>`);line(30+w,40,30+w,94);text(30+w/2,72,`とけた ${melted}g`,{color:'#273043'});tag(30+w+(300-w)/2,118,'残り '+answer);}
  else{line(190,40,190,94,'stroke-dasharray="5 4"');text(110,72,'とけた氷',{color:'#273043'});text(260,72,'残った氷',{color:'#273043'});tag(260,118,asked);}
  text(30,150,`加えた熱量 ${f.total}カロリー`,{anchor:'start'});
  if(reveal)text(30,170,`${f.total}÷80＝${melted}g`,{anchor:'start',color:green});
  H=memo(184);
 }else if(f.kind==='mix'){
  const n=f.items.length,step=n===3?116:150,x0=180-step*(n-1)/2;
  const beaker=(cx,y,w,h,level,state)=>{parts.push(`<rect x="${cx-w/2+1}" y="${y+h*(1-level)}" width="${w-2}" height="${h*level-1}" fill="${fills['水']}"/>`);if(state==='氷')[[-20,0],[4,6],[-8,-20]].forEach(([a,b])=>parts.push(`<rect x="${cx+a}" y="${y+h-24+b}" width="18" height="18" rx="3" fill="#fff" stroke="${blue}" stroke-width="1.5"/>`));parts.push(`<path d="M${cx-w/2} ${y}V${y+h}H${cx+w/2}V${y}" fill="none" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round"/>`);};
  const big=Math.max(...f.items.map(i=>i.mass));
  f.items.forEach((it,i)=>{
   const cx=x0+i*step;beaker(cx,16,78,64,it.state==='氷'?0:.25+.6*it.mass/big,it.state);
   const mt=f.ask==='m'+i,tt=f.ask==='t'+i;
   if(tt)tag(cx,102,shown);else text(cx,102,deg(it.t)+'の'+it.state,{size:15});
   if(mt)tag(cx,mt&&!tt?124:122,shown);else text(cx,tt?126:122,it.mass+'g',{size:15});
   if(i<n-1)text(cx+step/2,56,'＋',{size:20});
  });
  down(180,134,158);beaker(180,164,110,60,.8,'水');
  if(f.ask==='result')tag(180,206,shown);else text(180,206,deg(f.result),{size:16,color:'#273043'});
  let y=246;
  if(f.ask==='lost'){text(180,y,`${deg(f.items[0].t)}の水が失った熱量`,{size:13});tag(180,y+24,shown);y+=48;}
  if(reveal){
   if(n===2&&f.items.every(i=>i.state==='水')){f.items.forEach((it,i)=>{const d=Math.abs(it.t-f.result);text(180,y+i*20,`${deg(it.t)}の水が${it.t>f.result?'失った':'もらった'}熱：${it.mass}×${d}＝${it.mass*d}`,{size:13,color:green});});y+=44;}
   else{const total=f.items.reduce((s,i)=>s+i.mass,0);const heat=f.items.reduce((s,i)=>s+i.mass*i.t-(i.state==='氷'?80*i.mass:0),0);text(180,y,`${heat}÷${total}＝${f.result}`,{size:14,color:green});y+=24;}
  }
  H=f.items.some(i=>i.state==='氷')?memo(y-6):y+2;
 }else if(f.kind==='air'){
  const cap=t=>HEAT_SAT.find(r=>r[0]===t)[1],n=f.boxes.length,scale=112/Math.max(...f.boxes.map(b=>Math.max(cap(b.t),b.vapor))),base=136;
  const xs=n===1?[180]:[92,268];
  f.boxes.forEach((b,i)=>{
   const c=cap(b.t),h=c*scale,cx=xs[i],inside=Math.min(b.vapor,c),v=inside*scale,over=b.vapor-c;
   // Fill height is only shown when the amount is given or the answer is out.
   const known=reveal||i===0&&f.given.includes('vapor');
   if(known)parts.push(`<rect x="${cx-46}" y="${base-v}" width="92" height="${v}" fill="${fills['水']}"/>`);
   if(over>0.001&&known)parts.push(`<rect x="${cx-46}" y="${base-h-over*scale}" width="92" height="${over*scale}" fill="#FFF0E5" stroke="${orange}" stroke-dasharray="4 3" stroke-width="1.5"/>`);
   parts.push(`<path d="M${cx-47} ${base-h}V${base}H${cx+47}V${base-h}" fill="none" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round"/>`);
   text(cx,160,deg(b.t)+'の空気1㎥',{size:14});
   text(cx,179,reveal?`最大 ${c.toFixed(1)}g`:'最大 □g（表を見よう）',{size:12,color:reveal?green:gray});
   if(known)text(cx,base-8,tidy(inside)+'g',{size:14,color:'#273043'});
   if(reveal&&over>0.001)text(cx,over*scale>=16?base-h-over*scale/2+5:base-h-over*scale-6,'水滴 '+tidy(over)+'g',{size:13,color:orange});
  });
  if(n===2)parts.push(`<line x1="156" y1="92" x2="198" y2="92" stroke="${ink}" stroke-width="2.5"/><path d="M196 86L206 92L196 98z" fill="${ink}"/>`),text(180,80,f.boxes[1].t<f.boxes[0].t?'冷やす':'温める',{size:12});
  let y=206;
  const first=f.boxes[0];
  if(f.given.includes('humidity'))text(xs[0],y-6,`湿度 ${Math.round(first.vapor/cap(first.t)*100)}％`,{size:14});
  const names={humidity:'湿度',vapor:'ふくまれる水蒸気',dew:'水滴ができ始める温度',drops:'水滴',room:`部屋全体（${f.volume}㎥）の水蒸気`,'room-drops':`部屋全体（${f.volume}㎥）の水滴`};
  y+=f.given.includes('humidity')||n===2?20:4;
  const label=names[f.ask],total=wide(label)*.95+10+wide(shown)+16,left=180-total/2;
  text(left,y,label,{anchor:'start',size:14});tag(left+total,y,shown,'end');
  y+=22;
  text(180,y+4,'空気1㎥に入る水蒸気の最大量（飽和水蒸気量）',{size:12,color:gray});y+=12;
  const c0=62,cw=41,rows=[['気温(℃)',...HEAT_SAT.map(r=>r[0])],['最大量(g)',...HEAT_SAT.map(r=>r[1].toFixed(1))]];
  const used=reveal?[...f.boxes.map(b=>b.t),...(f.ask==='dew'?[q.answer]:[]),...HEAT_SAT.filter(r=>!f.given.length&&n===1&&r[1]===first.vapor).map(r=>r[0])]:[];
  HEAT_SAT.forEach((r,i)=>{if(used.includes(r[0]))parts.push(`<rect x="${6+c0+i*cw}" y="${y}" width="${cw}" height="52" fill="#E4F5F2"/>`);});
  rows.forEach((row,j)=>row.forEach((v,i)=>{const x=i?6+c0+(i-1)*cw:6,w=i?cw:c0;parts.push(`<rect x="${x}" y="${y+j*26}" width="${w}" height="26" fill="none" stroke="#9AA3B2"/>`);text(x+w/2,y+j*26+18,String(v),{size:i?13:12,weight:i?700:500});}));
  H=y+60;
 }
 return `<figure class="heat-figure" data-heat-figure="${reveal?'answer':'question'}" style="margin:12px 0"><svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:460px;display:block;margin:0 auto" role="img" aria-label="${esc(q.unit+'の図'+(reveal?'（答えつき）':''))}" font-family="inherit">${parts.join('')}</svg></figure>`;
}
const heatQuiz=quiz;
quiz=function(){
 heatQuiz();
 const q=session?.questions?.[session.index];
 if(!isHeatFigure(q))return;
 main.querySelector('.question')?.insertAdjacentHTML('afterend',heatFigure(q,false));
 const step=main.querySelector('.tag+.muted');if(step)step.textContent=q.stage===4?'挑戦':'段階 '+(q.stage+1)+'：'+q.stageName;
 const label=main.querySelector('label[for="numeric"]');if(label)label.textContent='ノートに式を書いてから、答えの数字を入れよう';
 const input=document.getElementById('numeric');if(input)input.placeholder='数字だけ';
};
const heatSubmit=submit;
submit=function(unknown=false){
 const s=session,q=s?.questions?.[s.index],before=s?.answered;
 heatSubmit(unknown);
 if(!isHeatFigure(q)||before||!s.answered)return;
 const figure=main.querySelector('[data-heat-figure="question"]');
 if(figure)figure.outerHTML=heatFigure(q,true);
 const e=s.results.at(-1),list=main.querySelector('#feedback ol');
 // A pointer for a typical wrong value. Display only: the record keeps the raw answer.
 const miss=!e.correct&&q.mistakes.find(m=>m.value===e.response);
 if(miss)list?.insertAdjacentHTML('beforebegin',`<p class="note" data-heat-mistake>${esc(miss.why)}</p>`);
 list?.insertAdjacentHTML('beforebegin','<p><b>式の書き方</b>（ノートの式と比べてみよう）</p>');
};
