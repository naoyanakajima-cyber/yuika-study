import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {validateReport} from './notifications/worker.mjs';
let box,now=1e12,callback,parent=false;
const records={},reports=[];
class Element {
  style={}; children=[];
  append(el){this.children.push(el);}
  replaceChildren(){this.children=[];}
  setAttribute(){}
  focus(){}
  showModal(){box=this;}
  close(){this.onclose();}
  remove(){}
}
const context={
  window:{YuikaParent:{get active(){return parent},suppress:()=>parent,storage:{
    getItem:k=>records[parent+k],setItem:(k,v)=>records[parent+k]=v
  }},YuikaReports:{id:()=>String(now++),enqueue:r=>{validateReport(r);reports.push(r);}}},
  document:{createElement:()=>new Element(),body:new Element()},
  Date:class extends Date{static now(){return now;}},
  confirm:()=>true,setInterval:fn=>{callback=fn;return 1;},clearInterval:()=>{callback=null;}
};
const src=readFileSync(new URL('./monthly.js',import.meta.url),'utf8');
vm.runInNewContext(src.replace('window.YuikaMonthly={open}', 'window.YuikaMonthly={open,bank}'),context);
const {open,bank}=context.window.YuikaMonthly;
for(const n of [20,40,60,80]){
  const pool=bank(n);
  assert.equal(new Set(pool.map(q=>q.id)).size,50);
  for(const q of pool){
    assert.equal(new Set(q.choices).size,3,q.id);
    assert.ok(q.choices.includes(q.expected));
  }
  assert.equal(pool.find(q=>q.id==='steps').expected,String(100*n));
  assert.equal(pool.find(q=>q.id==='warming').expected,String(85*n));
}
function click(label){
  const el=box.children.find(x=>x.onclick&&x.textContent===label)||box.children.find(x=>x.onclick&&x.textContent.startsWith(label));
  assert.ok(el,label);el.onclick();
}
function complete(n){
  for(let i=0;i<n;i++){
    click('わからない');click(i===n-1?'結果を見る':'次へ');
  }
}
open();click('基本 25');complete(40);
assert.equal(reports[0].total,40);
assert.ok(reports[0].answers.every(a=>a.mode.endsWith('初見')));
click('間違えた');complete(40);
assert.ok(reports[1].answers.every(a=>a.mode.endsWith('復習')));
click('対策メニュー');click('15分');
click('わからない');assert.equal(reports.length,2);
now+=901000;callback();
assert.equal(reports[2].answers.filter(a=>a.response==='未回答').length,9);
assert.equal(reports[2].correct,0);
click('対策メニュー');click('15分');
for(let i=0;i<10;i++){
  const q=bank(80).find(r=>box.children.some(x=>x.textContent===r.question));
  click(q.expected);
}
click('提出');assert.equal(reports[3].correct,10);
parent=true;open();click('熱量');complete(8);
assert.equal(reports.length,4);
console.log('OK: variants, practice, retries, timeout, mock, report validation, parent suppression');
