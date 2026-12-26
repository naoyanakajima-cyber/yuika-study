// Bar figures for てこの計算（棒の重さ・重心） and the shared quiz hooks for it and
// 滑車と輪軸の計算. Drawing and wording only: grading, selection and storage stay
// with the shared quiz. Pulley figures reuse pulleyFigure().
const FORCE_UNITS=['rika-pulley-calc','rika-lever-calc'];
const isForceFigure=q=>FORCE_UNITS.includes(q?.unitId)&&!!q.figure;
function barFigure(q,reveal=false){
 const f=q.figure,ink='currentColor',green='#146660',orange='#A24E17',gray='#5B6274',W=360,L=44,R=316,Y=112;
 const parts=[],answer=String(q.answer)+(q.answerUnit??''),asked='?'+(q.answerUnit??''),shown=reveal?answer:asked;
 const X=v=>L+(R-L)*v/f.length;
 const line=(x1,y1,x2,y2,extra='',c=ink)=>parts.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="2.5" stroke-linecap="round" ${extra}/>`);
 const text=(x,y,t,{anchor='middle',size=14,color=ink,weight=700}={})=>parts.push(`<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" fill="${color}">${esc(t)}</text>`);
 const wide=s=>[...s].reduce((n,c)=>n+(/[ -~]/.test(c)?8.6:14.5),0);
 const tag=(x,y,t)=>{const c=reveal?green:orange,w=wide(t)+14,left=Math.min(Math.max(x-w/2,2),W-w-2);parts.push(`<rect x="${left}" y="${y-17}" width="${w}" height="24" rx="12" fill="${reveal?'#E4F5F2':'#FFF0E5'}" stroke="${c}" stroke-width="1.5"/>`);text(left+w/2,y,t,{color:c});};
 const head=(x,y,up,c)=>parts.push(`<path d="M${x-6} ${y+(up?9:-9)}L${x} ${y}L${x+6} ${y+(up?9:-9)}z" fill="${c}"/>`);
 const triangle=(x,label)=>{parts.push(`<path d="M${x} ${Y+5}l-12 20h24z" fill="#F6C97A" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/>`);if(label)text(x,Y+41,label,{size:12});};
 const uneven=f.hideCg||f.rod&&f.cg!==f.length/2;
 const weight=f.rod===null?'棒の重さ '+shown:f.hideRod&&!reveal?'太さが同じではない棒':f.rod?`${uneven?'太さが同じではない棒':'棒の重さ'} ${f.rod}g`:'棒の重さは考えない';
 text(12,18,weight,{anchor:'start',size:13,color:f.rod===null?(reveal?green:orange):gray});
 // Upward forces: a spring scale, or a rope when it has a name.
 f.ups.forEach(u=>{
  const x=X(u.x),unknown=u.w===null,hidden=f.hide?.includes(u.name)&&!reveal;
  line(x,Y-6,x,62);head(x,60,true,ink);
  if(!u.name)parts.push(`<rect x="${x-7}" y="70" width="14" height="24" rx="3" fill="#fff" stroke="${ink}" stroke-width="2"/><path d="M${x-4} 76h8M${x-4} 82h8M${x-4} 88h8" stroke="${ink}" stroke-width="1.2"/>`);
  if(unknown)tag(x,52,(u.name?u.name+' ':'')+shown);
  else text(Math.min(Math.max(x,34),W-46),52,hidden?u.name:(u.name?u.name+' ':'')+u.w+'g'+(f.limit&&f.limit===u.name?'まで':''),{size:15});
 });
 parts.push(`<rect x="${L}" y="${Y-5}" width="${R-L}" height="10" rx="${uneven?0:5}" fill="#F0DDB8" stroke="${ink}" stroke-width="2"/>`);
 if(f.pivot!==null&&!(f.eqPivot&&!reveal))triangle(X(f.ask==='shift'&&reveal?f.shift:f.pivot),'支点');
 if(f.ask==='pivot')tag(X(f.pivot)-28,Y+66,shown);
 if(f.ask==='shift'&&!reveal){const a=X(f.pivot)-14,b=X(f.shift);line(a,Y+16,b+4,Y+16,'',orange);parts.push(`<path d="M${b+9} ${Y+10}L${b} ${Y+16}L${b+9} ${Y+22}z" fill="${orange}"/>`);text(b-6,Y+21,'10cm',{anchor:'end',size:13,color:orange});}
 (f.stands??[]).forEach(s=>triangle(X(s),''));
 f.downs.forEach(d=>{
  const x=X(d.x),unknown=d.w===null,bx=Math.min(Math.max(x,36),W-36);
  line(x,Y+5,x,166);
  parts.push(`<rect x="${bx-32}" y="166" width="64" height="32" rx="6" fill="${unknown&&!reveal?'#FFF0E5':'#E4F5F2'}" stroke="${unknown&&!reveal?orange:green}" stroke-width="2"/>`);
  text(bx,187,unknown?shown:d.w+'g',{size:15,color:unknown?(reveal?green:orange):'#273043'});
 });
 // The rod's weight as one force at the centre of gravity: shown only after checking.
 if(reveal&&f.rod!==0&&f.cg!==null){const x=X(f.cg);line(x,Y,x,Y+44,'',green);head(x,Y+48,false,green);parts.push(`<circle cx="${x}" cy="${Y}" r="4.5" fill="${green}"/>`);text(x,Y-14,'重心 '+(f.rod??q.answer)+'g',{size:13,color:green});}
 // Dimensions, stacked so that rows never overlap.
 const rows=[];
 (f.ask==='shift'&&reveal?f.dims.map(d=>d.map(v=>v===f.pivot?f.shift:v)):[...f.dims]).sort((a,b)=>(a[1]-a[0])-(b[1]-b[0])).forEach(d=>{let i=rows.findIndex(r=>r.every(e=>d[1]<=e[0]||d[0]>=e[1]));if(i<0){rows.push([]);i=rows.length-1;}rows[i].push(d);});
 let y=222;
 rows.forEach(row=>{row.forEach(([a,b,ask])=>{
  const x1=X(a),x2=X(b),m=(x1+x2)/2;
  parts.push(`<path d="M${x1} ${y-6}v12M${x1} ${y}H${x2}M${x2} ${y-6}v12" fill="none" stroke="${ask?(reveal?green:orange):gray}" stroke-width="1.5"/>`);
  if(ask)tag(m,y+5,shown);
  else{const t=Math.round((b-a)*100)/100+f.unit,w=t.length*8+6;if(x2-x1>w+14)parts.push(`<rect x="${m-w/2}" y="${y-9}" width="${w}" height="18" fill="#fff"/>`),text(m,y+5,t,{size:13,color:'#273043'});else text(m,y+17,t,{size:13});}
 });y+=34;});
 if(reveal&&f.eq!==null){
  // Turning effects about the reference point: weight × distance on each side.
  const at=f.ask==='shift'?f.shift:f.eq,all=[...f.downs.map(d=>[d.x,d.w??q.answer,1]),...(f.rod===0?[]:[[f.cg,f.rod??q.answer,1]]),...f.ups.map(u=>[u.x,u.w??q.answer,-1])];
  if(f.eqPivot)all.push([f.pivot,f.rod+f.downs.reduce((s,d)=>s+d.w,0),-1]);
  const side=s=>all.filter(([x,,k])=>(x-at)*k*s>0).map(([x,w])=>w+'×'+Math.round(Math.abs(x-at)*100)/100);
  const sum=s=>all.filter(([x,,k])=>(x-at)*k*s>0).reduce((n,[x,w])=>n+w*Math.abs(x-at),0);
  const l=side(-1),r=side(1),ls=Math.round(sum(-1)),rs=Math.round(sum(1));
  const from=f.pivot===at||f.ask==='shift'?'支点':f.stands?'右の台':at===0?'左はし':at===f.length?'右はし':'F';
  text(180,y+4,`${from}を中心にした「重さ×長さ」`,{size:12,color:gray});
  text(180,y+25,`左に回す：${l.join('＋')||'0'}${l.length>1?'＝'+ls:''}`,{size:14,color:green});
  text(180,y+46,`右に回す：${r.join('＋')||'0'}${r.length>1?'＝'+rs:''}`,{size:14,color:green});
  y+=62;
 }
 return `<figure class="bar-figure" style="margin:12px 0"><svg viewBox="0 0 ${W} ${y}" style="width:100%;max-width:460px;display:block;margin:0 auto" role="img" aria-label="${esc(q.unit+'の図'+(reveal?'（答えつき）':''))}" font-family="inherit">${parts.join('')}</svg></figure>`;
}
const forceFigure=(q,reveal=false)=>`<div data-force-figure="${reveal?'answer':'question'}">${q.figure.kind==='bar'?barFigure(q,reveal):pulleyFigure(q,reveal)}</div>`;
const forceQuiz=quiz;
quiz=function(){
 forceQuiz();
 const q=session?.questions?.[session.index];
 if(!isForceFigure(q))return;
 main.querySelector('.question')?.insertAdjacentHTML('afterend',forceFigure(q,false));
 const step=main.querySelector('.tag+.muted');if(step)step.textContent=q.stage===4?'挑戦':'段階 '+(q.stage+1)+'：'+q.stageName;
 const label=main.querySelector('label[for="numeric"]');if(label)label.textContent='ノートに図と式を書いてから、答えの数字を入れよう';
 const input=document.getElementById('numeric');if(input)input.placeholder='数字だけ';
};
const forceSubmit=submit;
submit=function(unknown=false){
 const s=session,q=s?.questions?.[s.index],before=s?.answered;
 forceSubmit(unknown);
 if(!isForceFigure(q)||before||!s.answered)return;
 const figure=main.querySelector('[data-force-figure="question"]');
 if(figure)figure.outerHTML=forceFigure(q,true);
 const e=s.results.at(-1),list=main.querySelector('#feedback ol');
 // A pointer for a typical wrong answer. Display only: the record keeps the raw answer.
 const miss=!e.correct&&q.mistakes.find(m=>m.value===e.response);
 if(miss)list?.insertAdjacentHTML('beforebegin',`<p class="note" data-force-mistake>${esc(miss.why)}</p>`);
 list?.insertAdjacentHTML('beforebegin','<p><b>式の書き方</b>（ノートの式と比べてみよう）</p>');
};
// Unit practice for these two units goes from basics to challenge (仮案): up to two
// questions missed last time, then new ones in order, then the longest-unseen.
function forceOrder(unit,n){
 const last=new Map(sorted(state.events).map(e=>[e.questionId,e])),all=candidates('unit',unit);
 const when=q=>last.get(q.id).answeredAt;
 const missed=all.filter(q=>last.has(q.id)&&!last.get(q.id).correct),fresh=all.filter(q=>!last.has(q.id));
 const done=all.filter(q=>last.get(q.id)?.correct).sort((a,b)=>when(a).localeCompare(when(b)));
 return [...new Set([...missed.slice(0,2),...fresh,...missed,...done])].slice(0,n);
}
const forceStart=start;
start=function(mode,unit,...rest){
 const before=session;
 forceStart(mode,unit,...rest);
 if(mode!=='unit'||session===before||!FORCE_UNITS.includes(session?.questions?.[0]?.unitId))return;
 session.questions=forceOrder(unit,session.questions.length);
 render();
};
