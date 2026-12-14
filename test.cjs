// Запуск в папке проекта: node test.cjs. Сторонние пакеты и сеть не нужны.
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const file=fs.readFileSync(__dirname+'/index.html','utf8');
const js=file.split('<script>')[1].split('</script>')[0];
// Облегчённая модель элементов для проверки обработчиков. Не запускает почту.
const elements={};
function scan(html,parent){
 for(const x of html.matchAll(/\bid="([^"]+)"/g)){
  const id=x[1];
  assert.ok(!elements[id],'Повторён идентификатор '+id);
  elements[id]={id,parent,attrs:{},value:'',children:new Set(),setAttribute(k,v){this.attrs[k]=String(v)},removeAttribute(k){delete this[k]},
   focus(){},select(){},scrollIntoView(){},click(){this.onclick()},
   set innerHTML(raw){
    function clear(el){for(const k of el.children){clear(elements[k]);delete elements[k]}el.children.clear()}
    clear(this);this.html=raw;scan(raw,this);
   },
   get innerHTML(){return this.html}};
  if(parent)parent.children.add(id);
 }
}
scan(file.split('<script>')[0]);
const memory={}; const storage={getItem:k=>memory[k],setItem:(k,v)=>memory[k]=v};
const c=vm.createContext({document:{getElementById:id=>elements[id],documentElement:{}},window:{scrollTo(){},confirm(){return true}},localStorage:storage});
vm.runInContext(js,c);
const $=id=>elements[id];
function click(id){
 const el=$(id);assert.ok(el&&el.onclick&&!el.disabled&&!el.hidden,'Недоступно '+id);el.click()
}
function input(id,text){$(id).value=text;$(id).oninput()}
function bits(n,len){return Array.from({length:len},(_,i)=>!!(n&(1<<i)))}
assert.doesNotMatch(file,/Другая почта|При открытии Gmail|Без регистрации|Басқа пошта|mailto:|Тіркелудің қажеті жоқ|Отправку подтверждаешь/i);
assert.equal(file.includes('class="badge"'),true);
for(const l of [0,1]){
 const length=l?6:4;
 for(let k=0;k<2**length;k++){
  const r=c.splitParts(bits(k,length),l);
  assert.equal(Math.round((r.a+r.b)*10),l?11998:11600);
  assert.equal(r.ok,(l?[25,38]:[6,9]).includes(k));
 }
 for(let i=0;i<3;i++){
  const e=c.plan(i,l);assert.equal(e.peak,(l?[9,8,10]:[9,12,8])[i]);assert.equal(e.ok,i===(l?1:2));
 }
 assert.equal(c.plan(-1,l).ok,false);
 assert.equal(c.sortParcels(null,null,l).ready,false);
 for(const left of l?[4,6,7]:['>','≥','≤'])for(const right of l?[8,10,11]:[6,8,10]){
  const result=c.sortParcels(left,right,l);
  assert.equal(result.ok,left===(l?6:'≥')&&right===(l?10:8));
  if(result.ok)assert.equal(result.marked.filter(Boolean).length,l?4:3);
 }
 const f=c.floor(l);assert.equal(f.tiles,l?16:12);assert.equal(f.need,l?4:12);
 for(let k=0;k<(l?32:8);k++)assert.equal(c.inspectBatch(bits(k,l?5:3),l).ok,k===(l?10:2));
}
const codes=['6B07113','6B07105','6B07106','6B07301','6B07501'], texts=new Set();
const answers=[['cut0','cut3'],['hour2'],['op1','limit1'],['ans1'],['ring1'],
 ['cut0','cut3','cut4'],['hour1'],['op1','limit1'],['ans1'],['ring1','ring3']];
const wrong=[['cut1'],['hour1'],['op0','limit1'],['ans0'],['ring0'],
 ['cut0','cut2'],['hour2'],['op0','limit2'],['ans2'],['ring2','ring4']];
const score=()=>JSON.parse(vm.runInContext('JSON.stringify(progress)',c));
function reset(){
 click('home');if($('clear'))click('clear');assert.ok(!score().some(Boolean));
}
for(const lang of ['ru','kk']){
 reset();click(lang);
 for(const [m,ids] of answers.entries()){
  const t=m%5;
  click('start'+m);assert.equal($('steps').hidden,true);
  click('check');assert.match($('fb').innerHTML,/msg err/);
  wrong[m].forEach(click);click('check');assert.match($('fb').innerHTML,/msg err/);
  assert.equal(score()[m],0);
  wrong[m].forEach(click);
  ids.forEach(click);
  click(lang==='ru'?'kk':'ru');click(lang);click('check');
  assert.match($('fb').innerHTML,/msg ok/);assert.ok($('fb').innerHTML.includes(lang==='ru'?'Правильно!':'Дұрыс!'));
  assert.equal(score()[m],2);assert.equal($('next').hidden,false);assert.equal($('check').hidden,true);
  click(ids[0]);assert.equal($('fb').innerHTML,'');assert.equal($('check').hidden,false);
  click(ids[0]);click('check');assert.match($('fb').innerHTML,/msg ok/);
  const current=$('board').innerHTML;
  click('reveal');assert.equal($('steps').hidden,false);assert.equal($('reveal').attrs['aria-expanded'],'true');
  assert.equal($('board').innerHTML,current);assert.equal((current.match(/<li>/g)||[]).length,3);
  click('reveal');assert.equal($('steps').hidden,true);
  click('harder');assert.equal(vm.runInContext('index()',c),(m+5)%10);
  click('goBack');click('start'+m);assert.match($('fb').innerHTML,/msg ok/);
  click('next');assert.ok($('stage').innerHTML.includes(codes[t]));click('jump');
  for(const j of [0,1,2]){
   click('q'+j);
   const url=new URL($('send').href),p=url.searchParams;
   assert.equal(url.origin,'https://mail.google.com');
   assert.equal(p.get('view'),'cm');assert.equal(p.get('fs'),'1');
   assert.equal(p.get('to'),'front-office@tttu.edu.kz');
   assert.ok(p.get('su').includes(codes[t]));
   assert.equal(p.get('body'),$('message').value);
   assert.equal($('other'),undefined);
   assert.doesNotMatch(p.get('body'),/задач|кВт|профилях|тапсырма|есепте|посылк|сәлемдеме|плитк|кольц/i);
   texts.add(p.get('body'));
  }
  const original=$('message').value,edited='Тест + & #? % = 100%.\nҚазақша ӘІҢҒҰҚӨҺ';
  input('message',edited);click('q1');click('q2');assert.equal($('message').value,edited);
  click(lang==='ru'?'kk':'ru');click(lang);assert.equal(new URL($('send').href).searchParams.get('body'),edited);
  assert.equal(Object.keys(memory).length,1);
  assert.deepEqual(JSON.parse(Object.values(memory)[0]),score());
  input('message',' ');assert.equal($('send').href,undefined);assert.equal($('copy').disabled,true);
  click('reset');assert.equal($('message').value,original);
  click('another');assert.equal(vm.runInContext('index()',c),(t+1)%5);click('home');
 }
 assert.ok(score().every(x=>x===2));assert.ok($('stage').innerHTML.includes('10 / 10'));
 reset();click('start3');click('reveal');click('explore');assert.equal(score()[3],0);
 input('message','Проба');click('goBack');click('start3');click('reveal');click('ans1');click('check');assert.equal(score()[3],1);
 reset();assert.equal(vm.runInContext('drafts.size+sessions.size',c),0);
}
assert.equal(texts.size,30);
console.log('OK. 10 задач × 2 языка. Проверены 80 раскладок, 6 запусков, 18 правил сортировки, два плана двора, 40 наборов деталей, 30 писем, показ разбора, переходы, сохранение прогресса и сброс.');
for(const l of ['ru','kk']){
 click(l);
 for(let i=0;i<5;i++)for(let j=0;j<5;j++){
  if(i===j)continue;
  for(const [k,n] of [[0,i],[1,j]])$('role'+k).onchange({target:{value:n}});
  assert.equal(vm.runInContext('pair.join()',c),[i,j].join());
  for(const [k,n] of [[0,i],[1,j]]){
   assert.ok($('examples').html.includes(vm.runInContext('programs['+n+'].role[lang]',c)));
   click('tryRole'+k);assert.equal(vm.runInContext('task',c),n);click('home');
  }
 }
}
console.log("OK 40 pairs / 80 launches")
for(const l of ['ru','kk']){
 reset();click(l);click('start5');
 for(const x of [1,2,4])click('cut'+x);click('check');
 assert.match($('fb').html,/9 мм/);assert.match($('fb').html,/msg err/);
 click('cut4');click('cut5');click('check');assert.match($('fb').html,/99,8 %/);
 click('home');click('start0');click('cut0');click('cut3');click('check');assert.match($('fb').html,/96,7 %/);click('home')
}
console.log('Kerf and yields OK')
