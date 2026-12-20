import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const memory=new Map();
const storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)};
class Element {
  constructor(tag){this.tag=tag;this.children=[];this.style={removeProperty(k){delete this[k]}};this.value='';}
  append(child){child.remove();this.children.push(child);child.parent=child.parentElement=this;}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);}
  replaceChildren(){this.children=[];}
  setAttribute(){}
  showModal(){}
  focus(){}
  querySelector(){return this.children[0];}
  before(el){this.prompt=el;}
  click(label){const b=this.children.find(x=>x.textContent===label);assert.ok(b,label);b.onclick();}
}
const document={body:new Element('body'),createElement:t=>new Element(t)};
const window={YuikaParent:{storage}};
let now=Date.parse('2026-12-20T14:59:59Z');
class Clock extends Date{static now(){return now;}}
vm.runInNewContext(readFileSync(new URL('../assets/recall.js',import.meta.url),'utf8'),{window,document,Date:Clock});
const r=window.YuikaRecall;
for(const name of ['社会','理科','算数','国語']){
  r.record(name,'q',true);
  r.record(name,'unseen',false);
  for(const label of ['言いかえ問題','どこが違う？']){
    r.open(name);
    const box=document.body.children.at(-1);
    box.click(name+'　'+label+' 5問');
    for(let i=0;i<5;i++){
      if(i===0){box.click('わからない');box.click('次へ');continue;}
      box.children.find(e=>e.tag==='textarea').value='秘密の文章';
      box.click('お手本と比べる');
      box.click('説明できた');
    }
    assert.ok(box.children.some(x=>x.textContent.includes('4 / 5')));
  }
}
assert.ok(!JSON.stringify([...memory]).includes('秘密の文章'));
now+=1000;
for(const name of ['社会','理科','算数','国語']){
  r.record(name,'q',false);r.record(name,'q',true);
  r.record(name,'new',true);
}
for(const row of r.summary()){assert.equal(row.n,1);assert.equal(row.correct,0);assert.equal(row.total,2);}
for(const row of r.summary(true))assert.equal(row.total,10);
const seen=new Set();
for(let i=0;i<50;i++){
  const wrap=new Element('div');
  const nodes=[0,1,2,3].map(n=>{const el=new Element('button');el.id=n;wrap.append(el);return el;});
  r.gate({querySelectorAll:q=>q==='[data-fill]'?[]:nodes,querySelector:()=>null});
  assert.ok(nodes.every(n=>n.style.display==='none'));
  wrap.prompt.click('選択肢をみる');
  assert.ok(nodes.every(n=>!n.style.display));
  seen.add(wrap.children.indexOf(nodes[1]));
  assert.deepEqual(wrap.children.map(x=>x.id).sort(),[0,1,2,3]);
}
assert.ok(seen.size>1);
console.log('OK: four subjects, 40 responses, written privacy, JST midnight, first attempt, shuffle');
