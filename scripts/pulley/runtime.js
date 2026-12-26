// Figures for 滑車と輪軸（図で解く）. Drawing only: grading, selection and
// storage stay with the shared quiz. The answer screen redraws the figure with
// the force on each rope (from the question data) and the answer in place of "?".
const PULLEY_UNIT='滑車と輪軸（図で解く）';
const isPulleyFigure=q=>q?.unitId==='rika-pulley-zu'&&!!q.figure;
function pulleyFigure(q,reveal=false){
 const f=q.figure,ink='currentColor',green='#146660',orange='#A24E17';
 const unitOf=q.answerUnit??'';
 const answerText=String(q.answer)+(q.type==='number'?unitOf:'');
 const parts=[];let W=360,H=300;
 const line=(x1,y1,x2,y2,extra='')=>parts.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${ink}" stroke-width="2.5" stroke-linecap="round" ${extra}/>`);
 const text=(x,y,t,{anchor='middle',size=14,color=ink,weight=700}={})=>parts.push(`<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" fill="${color}">${esc(t)}</text>`);
 const ceiling=(x1,x2,y=24)=>{parts.push(`<rect x="${x1}" y="${y-10}" width="${x2-x1}" height="10" fill="url(#pz-hatch)" stroke="none"/>`);line(x1,y,x2,y);};
 const pulley=(cx,cy,r,moving)=>parts.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${moving?'#E4F5F2':'#fff'}" stroke="${ink}" stroke-width="2.5"/><circle cx="${cx}" cy="${cy}" r="3.5" fill="${ink}"/>`);
 const box=(cx,top,label,unknown)=>{parts.push(`<rect x="${cx-34}" y="${top}" width="68" height="38" rx="6" fill="${unknown?'#FFF0E5':'#E4F5F2'}" stroke="${unknown?orange:green}" stroke-width="2"/>`);text(cx,top+25,label,{size:16,color:unknown?orange:ink});};
 const arrow=(x,y1,y2,color=ink)=>parts.push(`<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="${color}" stroke-width="2.5" marker-end="url(#pz-arrow-${color===ink?'ink':'hi'})"/>`);
 // A tag is a known value (plain), an unknown (orange "?"), or a revealed answer (green).
 const tag=(x,y,label,state='plain',anchor='middle')=>{
  const color=state==='ask'?orange:state==='answer'?green:ink;
  const w=label.length*9+18,left=anchor==='start'?x:anchor==='end'?x-w:x-w/2;
  if(state==='force')parts.push(`<rect x="${left}" y="${y-17}" width="${w}" height="24" rx="6" fill="#fff" stroke="#C9CED8" stroke-width="1"/>`);
  else if(state!=='plain')parts.push(`<rect x="${left}" y="${y-17}" width="${w}" height="24" rx="12" fill="${state==='ask'?'#FFF0E5':'#E4F5F2'}" stroke="${color}" stroke-width="1.5"/>`);
  text(left+w/2,y,label,{color,size:14});
 };
 // f.ask==='load' hides the load; f.showHand prints the given hand force (scripts/force/questions.py).
 const loadBox=(cx,top)=>{if(f.ask!=='load')return box(cx,top,f.load+'g',false);if(!reveal)return box(cx,top,'?g',true);parts.push(`<rect x="${cx-34}" y="${top}" width="68" height="38" rx="6" fill="#E4F5F2" stroke="${green}" stroke-width="2.5"/>`);text(cx,top+25,answerText,{size:16,color:green});};
 const askOr=(name,known)=>f.ask===name?(reveal?[answerText,'answer']:['?'+unitOf,'ask']):[known,'plain'];
 const force=v=>v+'g';
 // Distance questions show only distances on the answer figure.
 const showForces=reveal&&!['handMove','loadMove','move','count'].includes(f.ask);
 const ropeLabel=(x,y,v,side='end')=>{if(showForces)tag(side==='end'?x-6:x+6,y,force(v),'force',side);};
 if(f.kind==='fixed'){
  const cx=180,cy=78,r=30,L=cx-r,R=cx+r;
  ceiling(120,240);line(cx,24,cx,cy);pulley(cx,cy,r,false);
  line(L,cy,L,190);box(L,190,f.load+'g',false);
  line(R,cy,R,190);arrow(R,190,236);
  const [hand,hs]=askOr('hand',showForces?force(f.forces.hand):'');
  text(R+14,214,'手で引く',{anchor:'start',size:13});if(hand)tag(R+14,240,hand,hs,'start');
  if(f.ask==='ceiling'||showForces){const [c,cs]=askOr('ceiling',force(f.forces.ceiling));text(cx+68,50,'天井にかかる力',{anchor:'start',size:12});tag(cx+68,74,c,cs,'start');}
  if(f.wheel)text(cx,cy+r+20,'滑車 '+f.wheel+'g',{size:13,color:green});
  if(f.ask==='loadMove'){text(R+14,268,f.pull+'cm引く',{anchor:'start',size:13});const [m,ms]=reveal?[answerText+'上がる','answer']:['?cm','ask'];arrow(L-48,236,196,orange);tag(L-48,262,m,ms);}
  ropeLabel(L,140,f.forces.rope);ropeLabel(R,140,f.forces.rope,'start');
 }else if(f.kind==='movable'){
  const cx=180,cy=150,r=30,L=cx-r,R=cx+r;
  ceiling(110,180);line(L,24,L,cy);pulley(cx,cy,r,true);
  line(R,cy,R,74);arrow(R,74,40);text(R+12,58,'手で引く',{anchor:'start',size:13});
  line(cx,cy,cx,200);box(cx,200,f.load+'g',false);
  if(f.wheel)text(cx+r+8,cy+24,'滑車 '+f.wheel+'g',{anchor:'start',size:13,color:green});
  if(f.ask==='hand'||showForces){const [h,hs]=askOr('hand',force(f.forces.hand));tag(R+12,84,h,hs,'start');}
  if(f.ask==='anchor'){const [a,as]=askOr('anchor','');text(L-10,50,'天井にかかる力',{anchor:'end',size:12});tag(L-10,76,a,as,'end');}
  if(f.ask==='handMove'){text(cx+44,262,f.lift+'cm上げる',{anchor:'start',size:13});arrow(cx+56,236,208,green);const [m,ms]=reveal?[answerText,'answer']:['?cm','ask'];tag(R+12,84,m,ms,'start');}
  if(f.ask==='count'&&reveal){tag(L-8,104,'1本目','answer','end');tag(R+8,118,'2本目','answer','start');}
  if(f.ask!=='anchor')ropeLabel(L,104,f.forces.rope);
 }else if(f.kind==='block'){
  const n=f.n,s=44,r=s/2,topY=82,botY=180,barY=botY+r+8;
  const x0=180-(n*s)/2-8,xs=[x0,...Array.from({length:n},(_,i)=>x0+s*(i+1))];
  // Strand j (0..n-1) is xs[j+1]. The hand strand meets strand 0 over a fixed
  // pulley; neighbours j,j+1 meet under a moving pulley when j is even, else over a fixed one.
  const tops=[(xs[0]+xs[1])/2],bots=[];
  for(let j=0;j<n-1;j++)(j%2===0?bots:tops).push((xs[j+1]+xs[j+2])/2);
  const topUsed=j=>j===0||(j>=1&&(j-1)%2===1)||(j%2===1&&j+1<=n-1);
  const botUsed=j=>(j>=1&&(j-1)%2===0)||(j%2===0&&j+1<=n-1);
  ceiling(x0-20,xs[n]+24);
  const barL=Math.min(...bots),barR=Math.max(...bots,botUsed(n-1)?-1:xs[n]);
  parts.push(`<line x1="${barL-8}" y1="${barY}" x2="${barR+8}" y2="${barY}" stroke="${ink}" stroke-width="6" stroke-linecap="round"/>`);
  for(let j=0;j<n;j++)line(xs[j+1],topUsed(j)?topY:24,xs[j+1],botUsed(j)?botY:barY);
  tops.forEach(c=>{line(c,24,c,topY);pulley(c,topY,r,false);});
  bots.forEach(c=>{line(c,botY,c,barY);pulley(c,botY,r,true);});
  line(xs[0],topY,xs[0],226);arrow(xs[0],226,262);text(xs[0]-10,244,'手で引く',{anchor:'end',size:13});
  const mid=(barL+barR)/2;line(mid,barY,mid,barY+22);loadBox(mid,barY+22);if(f.frame)text(mid+42,barY+47,'わくと滑車 '+f.frame+'g',{anchor:'start',size:12,color:green});
  if(f.ask==='hand'){const [h,hs]=askOr('hand','');tag(xs[0]-10,272,h,hs,'end');}
  if(f.ask==='handMove'){const [m,ms]=reveal?[answerText+'引く','answer']:['?cm引く','ask'];tag(xs[0]-10,272,m,ms,'end');text(mid+46,barY+70,f.lift+'cm上げる',{anchor:'start',size:13});arrow(mid+42,barY+60,barY+26,green);}
  if(f.ask==='loadMove'){text(xs[0]-10,268,f.pull+'cm引く',{anchor:'end',size:13});const [m,ms]=reveal?[answerText+'上がる','answer']:['?cm上がる','ask'];arrow(mid+48,barY+62,barY+30,orange);tag(mid+58,barY+76,m,ms,'start');}
  if(f.showHand)text(xs[0]-10,268,force(f.forces.hand),{anchor:'end',size:15});
  if(f.ask==='count'&&reveal)xs.slice(1).forEach((x,i)=>tag(x,i%2?150:124,String(i+1),'answer'));
  if(showForces)xs.slice(1).forEach((x,i)=>tag(x,i%2?150:124,force(f.forces.rope),'force'));
 }else if(f.kind==='chain'){
  const k=f.k,r=24,dy=80,topCy=100,F=22;
  const P=Array.from({length:k},(_,i)=>({cx:0,cy:topCy+(k-1-i)*dy}));
  for(let i=1;i<k;i++)P[i].cx=P[i-1].cx+r;
  const fy=54,shift=180-((P[0].cx-r)+(P[k-1].cx+r+2*F))/2;P.forEach(p=>p.cx+=shift);
  const FX=P[k-1].cx+r+F,HX=FX+F;
  ceiling(P[0].cx-r-16,HX+16);
  // Each moving pulley: left rope to the ceiling, right rope up to the next pulley's axle (the last one over the fixed pulley).
  P.forEach((p,i)=>{line(p.cx-r,24,p.cx-r,p.cy);line(p.cx+r,i<k-1?P[i+1].cy:fy,p.cx+r,p.cy);});
  line(FX,24,FX,fy);pulley(FX,fy,F,false);
  P.forEach(p=>pulley(p.cx,p.cy,r,true));
  const bottom=P[0].cy;
  line(HX,fy,HX,bottom+24);arrow(HX,bottom+24,bottom+60);text(HX+10,bottom+44,'手で引く',{anchor:'start',size:13});
  line(P[0].cx,P[0].cy,P[0].cx,bottom+40);loadBox(P[0].cx,bottom+40);
  const handY=bottom+74;
  if(f.ask==='hand'){const [h,hs]=askOr('hand','');tag(HX+10,handY,h,hs,'start');}
  if(f.ask==='handMove'){const [m,ms]=reveal?[answerText+'引く','answer']:['?cm引く','ask'];tag(HX+10,handY,m,ms,'start');arrow(P[0].cx-48,bottom+80,bottom+44,green);text(P[0].cx-56,bottom+70,f.lift+'cm上げる',{anchor:'end',size:13});}
  if(f.ask==='loadMove'){text(HX+10,handY,f.pull+'cm引く',{anchor:'start',size:13});const [m,ms]=reveal?[answerText+'上がる','answer']:['?cm上がる','ask'];arrow(P[0].cx-48,bottom+80,bottom+44,orange);tag(P[0].cx-56,bottom+70,m,ms,'end');}
  if(f.showHand)text(HX+10,handY,force(f.forces.hand),{anchor:'start',size:15});
  if(f.wheels)P.forEach((p,i)=>text(p.cx+r+5,p.cy+20,f.ask==='wheel'?(reveal?answerText:'?g'):f.wheels[i]+'g',{anchor:'start',size:13,color:f.ask==='wheel'&&!reveal?orange:green}));
  if(f.fixedWheel)text(HX+6,fy-8,'定滑車 '+f.fixedWheel+'g',{anchor:'start',size:12,color:green});
  if(f.ask==='ceiling'){text(P[0].cx-r-22,50,'天井全体に',{anchor:'end',size:12});text(P[0].cx-r-22,66,'かかる力',{anchor:'end',size:12});tag(P[0].cx-r-22,92,reveal?answerText:'?g',reveal?'answer':'ask','end');}
  if(showForces)P.forEach((p,i)=>{const y=i<k-1?(P[i+1].cy+p.cy)/2+8:(fy+p.cy)/2+19;tag(p.cx+r+5,y,force(f.forces.ropes[i]),'force','start');});
  H=bottom+100;
  if(f.wheels){H+=24;text(180,H-12,'緑の数字は、動滑車1個の重さ',{size:12,color:green});}
  if(f.wheel){H+=24;text(180,H-12,'動滑車は1個'+f.wheel+'g',{size:13,color:green});}
 }else if(f.kind==='wheel'){
  const stack=Math.max(...['left','right'].map(side=>f.wheels.filter(w=>w.side===side).length));
  H=330+(stack-1)*58;
  const cx=180,cy=100,maxR=Math.max(...f.wheels.map(w=>w.r)),scale=72/maxR;
  ceiling(cx-40,cx+40);line(cx,24,cx,cy);
  [...f.wheels].sort((a,b)=>b.r-a.r).forEach((w,i)=>parts.push(`<circle cx="${cx}" cy="${cy}" r="${w.r*scale}" fill="${i===0?'#fff':'#F5F6FA'}" stroke="${ink}" stroke-width="2.5"/>`));
  parts.push(`<circle cx="${cx}" cy="${cy}" r="3.5" fill="${ink}"/>`);
  const used={left:0,right:0},angles={left:[-150,-112],right:[-30,-80]};
  const halo='paint-order="stroke" stroke="#fff" stroke-width="4" stroke-linejoin="round"';
  f.wheels.forEach(w=>{
   const sx=w.side==='left'?-1:1,R=w.r*scale,x=cx+sx*R,n=used[w.side]++,top=196+n*58;
   // With two loads on one side, the outer box moves out so the inner rope passes clear of it.
   const bx=x+(n===0&&f.wheels.filter(v=>v.side===w.side).length>1?sx*22:0);
   // Radius shown on its own slanted line so labels do not overlap.
   const t=angles[w.side][n]*Math.PI/180,ex=cx+R*Math.cos(t),ey=cy+R*Math.sin(t);
   line(cx,cy,ex,ey,'stroke-dasharray="4 3" stroke-width="1.5"');
   parts.push(`<text x="${ex+sx*4}" y="${ey-4}" text-anchor="${sx<0?'end':'start'}" font-size="13" font-weight="700" fill="#5B6274" ${halo}>${esc(f.ask==='radius'&&w===f.wheels.at(-1)?(reveal?answerText:'?cm'):w.r+'cm')}</text>`);
   line(x,cy,x,top);
   const unknown=w.load===null&&f.ask==='load';
   const label=(w.hand?'手 ':'')+(w.load===null?(reveal?answerText:'?g'):w.load+'g');
   if(unknown&&reveal){parts.push(`<rect x="${bx-34}" y="${top}" width="68" height="38" rx="6" fill="#E4F5F2" stroke="${green}" stroke-width="2.5"/>`);text(bx,top+25,label,{size:16,color:green});}
   else box(bx,top,label,unknown);
   if(w.move!==undefined){
    const known=w.move!=='?',other=f.wheels.find(v=>v!==w&&v.move!==undefined),up=known?w.move>0:(other.move>0)===(other.side===w.side);
    const ax=bx+sx*50;
    if(up)arrow(ax,top+38,top-2,known?green:orange);else arrow(ax,top-2,top+38,known?green:orange);
    const tx=known?Math.abs(w.move)+'cm'+(up?'上げる':w.hand?'引く':'下げる'):(reveal?answerText+(up?'上がる':w.hand||w===f.wheels[0]?'引く':'下がる'):'?cm');
    tag(ax+(bx>x?8:0),top+64,tx,known?'plain':reveal?'answer':'ask');
   }
  });
  text(cx,H-46,'点線は輪の半径',{size:12,color:'#5B6274',weight:500});
  if(reveal&&f.ask==='load'){
   const sum=side=>f.wheels.filter(w=>w.side===side).map(w=>(w.load??q.answer)+'×'+w.r).join('＋');
   text(cx,H-16,sum('left')+' ＝ '+sum('right'),{size:14,color:green});
  }
 }
 const label=`${q.unit}の図${reveal?'（答えつき）':''}`;
 return `<figure class="pulley-figure" data-pulley-figure="${reveal?'answer':'question'}" style="margin:12px 0"><svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:460px;display:block;margin:0 auto" role="img" aria-label="${esc(label)}" font-family="inherit"><defs><pattern id="pz-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8" stroke="${ink}" stroke-width="1.5"/></pattern><marker id="pz-arrow-ink" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${ink}"/></marker><marker id="pz-arrow-hi" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker></defs>${parts.join('')}</svg>${showForces&&f.kind!=='wheel'?'<figcaption class="muted" style="text-align:center">図の数字は、それぞれのひもにかかる力だよ。</figcaption>':''}</figure>`;
}
const pulleyQuiz=quiz;
quiz=function(){
 pulleyQuiz();
 const q=session?.questions?.[session.index];
 if(!isPulleyFigure(q))return;
 const title=main.querySelector('.question');
 title?.insertAdjacentHTML('afterend',pulleyFigure(q,false));
 const step=main.querySelector('.tag+.muted');if(step)step.textContent=q.stage===4?'挑戦':'段階 '+(q.stage+1)+'：'+q.stageName;
};
const pulleySubmit=submit;
submit=function(unknown=false){
 const s=session,q=s?.questions?.[s.index],before=s?.answered;
 pulleySubmit(unknown);
 if(!isPulleyFigure(q)||before||!s.answered)return;
 const figure=main.querySelector('[data-pulley-figure="question"]');
 if(figure)figure.outerHTML=pulleyFigure(q,true);
};
