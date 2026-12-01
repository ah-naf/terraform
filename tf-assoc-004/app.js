(function(){
'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const DATA=JSON.parse($('#data').textContent);
const KEY='tf004.v1';
let mem={};
function load(){try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return mem}}
function save(){S.at=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){mem=S}window.__tfPush&&window.__tfPush(S)}
const S=Object.assign({studied:{},conf:{},known:{},qres:{},mode:'focus',theme:''},load());
const subs=DATA.subs; // [{id,obj,title,new}]
const esc=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));

/* ---------- theme ---------- */
function applyTheme(){
  if(S.theme) document.documentElement.setAttribute('data-theme',S.theme); else document.documentElement.removeAttribute('data-theme');
  const dark=S.theme?S.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches;
  const b=$('#theme'); b.textContent=dark?'☀':'☾'; b.setAttribute('aria-label',dark?'Switch to light theme':'Switch to dark theme');
}
$('#theme').onclick=()=>{const dark=S.theme?S.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches;S.theme=dark?'light':'dark';save();applyTheme()};
applyTheme();

/* ---------- tables: scroll wrapper ---------- */
$$('.body table').forEach(t=>{
  if(!t.parentNode.classList.contains('tablewrap')){const w=document.createElement('div');w.className='tablewrap';t.parentNode.insertBefore(w,t);w.appendChild(t)}
  const cols=t.rows[0]?t.rows[0].cells.length:2;t.style.setProperty('--tw',Math.max(480,cols*200)+'px');
});
/* ---------- option-table filter ---------- */
$$('.optfilter').forEach(inp=>{
  const rows=$$('tbody tr',inp.parentNode);
  inp.addEventListener('input',()=>{const q=inp.value.trim().toLowerCase();rows.forEach(r=>r.classList.toggle('nofit',q&&!r.textContent.toLowerCase().includes(q)))});
});
/* ---------- syntax highlight ---------- */
const HCL_KW=new Set('resource data variable output locals module provider terraform moved removed import check lifecycle backend cloud dynamic content for in if else endif endfor required_providers required_version provisioner connection precondition postcondition'.split(' '));
const HCL_LIT=new Set(['true','false','null']);
function hlHCL(t){
  const re=/(\/\*[\s\S]*?\*\/|#[^\n]*|\/\/[^\n]*)|(<<-?\s*([A-Z_]+)[\s\S]*?\n\s*\3)|("(?:\\.|[^"\\\n])*")|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][\w-]*)(\s*\()?|(=>|==|!=|<=|>=|&&|\|\||[=?:])/g;
  let out='',last=0,m;
  while((m=re.exec(t))){
    out+=esc(t.slice(last,m.index));last=re.lastIndex;
    if(m[1])out+=`<span class="tk-c">${esc(m[1])}</span>`;
    else if(m[2])out+=`<span class="tk-s">${esc(m[2])}</span>`;
    else if(m[4])out+=`<span class="tk-s">${esc(m[4])}</span>`;
    else if(m[5])out+=`<span class="tk-n">${m[5]}</span>`;
    else if(m[6]){
      const w=m[6];
      if(m[7])out+=`<span class="tk-f">${w}</span>${esc(m[7])}`;
      else if(HCL_LIT.has(w))out+=`<span class="tk-n">${w}</span>`;
      else if(HCL_KW.has(w))out+=`<span class="tk-k">${w}</span>`;
      else if(/^\s*=[^=]/.test(t.slice(re.lastIndex,re.lastIndex+3))&&!/\./.test(t.slice(Math.max(0,m.index-1),m.index)))out+=`<span class="tk-a">${w}</span>`;
      else if(/^(var|local|each|count|self|path|terraform|module|data)$/.test(w)&&t[re.lastIndex]==='.')out+=`<span class="tk-v">${w}</span>`;
      else out+=esc(w);
    } else out+=`<span class="tk-o">${esc(m[8])}</span>`;
  }
  return out+esc(t.slice(last));
}
function hlSh(t){
  return t.split('\n').map(line=>{
    const m=line.match(/^(\s*(?:\$\s*)?)(.*?)(\s+#.*)?$/);
    if(/^\s*#/.test(line))return `<span class="tk-c">${esc(line)}</span>`;
    let body=esc(m[2]);
    body=body.replace(/(&quot;|")([^"]*)(")|'[^']*'/g,x=>`<span class="tk-s">${x}</span>`)
      .replace(/(^|\s)(--?[A-Za-z][\w-]*)/g,'$1<span class="tk-a">$2</span>')
      .replace(/\b(TF_[A-Z_]+|\$\{?[A-Za-z_]+\}?)/g,'<span class="tk-v">$1</span>')
      .replace(/^(terraform|export|git|aws|vault|curl|cat|echo|ls)\b/,'<span class="tk-k">$1</span>')
      .replace(/^(<span class="tk-k">terraform<\/span>)\s+([a-z][\w-]*)/,'$1 <span class="tk-b">$2</span>');
    return esc(m[1])+body+(m[3]?`<span class="tk-c">${esc(m[3])}</span>`:'');
  }).join('\n');
}
function hlOut(t){
  return t.split('\n').map(l=>{
    const e=esc(l);
    if(/^\s*[+](?!\+)/.test(l)||/^\s*#.*will be created/.test(l)||/^Apply complete|^Success/.test(l))return `<span class="o-add">${e}</span>`;
    if(/^\s*~/.test(l)||/^\s*#.*(updated in-place|replaced)/.test(l)||/^Warning/.test(l))return `<span class="o-chg">${e}</span>`;
    if(/^\s*-(?!-)/.test(l)||/^\s*#.*destroyed/.test(l)||/^Error/.test(l))return `<span class="o-del">${e}</span>`;
    if(/^Plan:|^Destroy complete/.test(l))return `<b>${e}</b>`;
    return e;
  }).join('\n');
}
$$('pre code').forEach(c=>{
  const raw=c.textContent;
  const cls=c.className;
  if(/lang-hcl|lang-tf|lang-json/.test(cls)&&!/lang-json/.test(cls))c.innerHTML=hlHCL(raw);
  else if(/lang-sh|lang-bash|lang-shell/.test(cls))c.innerHTML=hlSh(raw);
  else if(/lang-out/.test(cls))c.innerHTML=hlOut(raw);
  const pre=c.parentNode,w=document.createElement('div');w.className='codewrap';
  pre.parentNode.insertBefore(w,pre);w.appendChild(pre);
  const b=document.createElement('button');b.className='copy';b.type='button';b.textContent='Copy';b.setAttribute('aria-label','Copy code to clipboard');
  b.onclick=async()=>{
    const txt=c.textContent;
    try{await navigator.clipboard.writeText(txt)}catch(e){const ta=document.createElement('textarea');ta.value=txt;document.body.appendChild(ta);ta.select();try{document.execCommand('copy')}catch(_){}ta.remove()}
    b.textContent='Copied';setTimeout(()=>b.textContent='Copy',1200);
  };
  w.appendChild(b);
});

/* ---------- views ---------- */
const views={notes:'#v-notes',quiz:'#v-quiz',cards:'#v-cards'};
function showView(v){
  Object.entries(views).forEach(([k,s])=>$(s).classList.toggle('on',k===v));
  $$('.tabs button,.bottomtabs button').forEach(b=>b.setAttribute('aria-current',String(b.dataset.view===v)));
  navOpen(false);
  if(v!=='notes')window.scrollTo(0,0);
}
$$('.tabs button,.bottomtabs button').forEach(b=>b.onclick=()=>{
  const v=b.dataset.view;
  history.replaceState(null,'',v==='notes'?location.pathname:'#'+v);showView(v);
});
const order=()=>$$('.sub');
function setMode(m){
  S.mode=m;save();
  document.body.classList.toggle('mode-focus',m==='focus');document.body.classList.toggle('mode-all',m==='all');
  $('#m-focus').setAttribute('aria-pressed',String(m==='focus'));$('#m-all').setAttribute('aria-pressed',String(m==='all'));
  route();
}
function showSub(el){
  $$('.sub.cur').forEach(x=>x.classList.remove('cur'));
  document.body.classList.remove('view-map','view-sub');
  if(el){el.classList.add('cur');el.classList.remove('closed');document.body.classList.add('view-sub')}
  else document.body.classList.add('view-map');
  $('#tomap').hidden=!el||S.mode!=='focus';
}
function route(){
  const h=location.hash.slice(1);
  if(h==='quiz'||h==='cards'){showView(h);return}
  showView('notes');
  const el=h?document.getElementById(h):null;
  const sub=el&&el.classList.contains('sub')?el:null;
  if(S.mode==='focus'){
    showSub(sub);
    if(sub)window.scrollTo(0,0);
    else if(el&&el.id.startsWith('op-'))setTimeout(()=>el.scrollIntoView(),20);
    else window.scrollTo(0,0);
  }else{
    showSub(null);document.body.classList.remove('view-map');
    if(sub){sub.classList.remove('closed');setTimeout(()=>sub.scrollIntoView(),30)}
    else if(el)setTimeout(()=>el.scrollIntoView(),30);
  }
}
$('#m-focus').onclick=()=>setMode('focus');$('#m-all').onclick=()=>setMode('all');
$('#tomap').onclick=()=>{history.pushState(null,'',location.pathname);route()};
function go(sub,dir){
  const all=order(),i=all.indexOf(sub);
  if(dir==='map'){history.pushState(null,'',location.pathname);route();return}
  const t=all[i+(dir==='next'?1:-1)];if(t){location.hash=t.id}
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-go]');if(b)go(b.closest('.sub'),b.dataset.go);
  const f=e.target.closest('.fold');
  if(f&&S.mode==='all'){const s=f.closest('.sub');s.classList.toggle('closed');f.setAttribute('aria-expanded',String(!s.classList.contains('closed')))}
});
addEventListener('keydown',e=>{
  if(S.mode!=='focus'||!document.body.classList.contains('view-sub')||!$('#v-notes').classList.contains('on'))return;
  if(/input|select|textarea/i.test(e.target.tagName)||e.target.getAttribute('role')==='tab'||e.altKey||e.ctrlKey||e.metaKey)return;
  const cur=$('.sub.cur');if(!cur)return;
  if(e.key==='ArrowRight')go(cur,'next');else if(e.key==='ArrowLeft')go(cur,'prev');
});
addEventListener('hashchange',route);
function navOpen(o){document.body.classList.toggle('nav-open',o);$('.burger').setAttribute('aria-expanded',String(o));$('#scrim').hidden=!o}
$('.burger').onclick=()=>navOpen(!document.body.classList.contains('nav-open'));
$('#scrim').onclick=()=>navOpen(false);
addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('nav-open'))navOpen(false)});
addEventListener('resize',()=>{if(innerWidth>980)navOpen(false)});
$$('.side a').forEach(a=>a.addEventListener('click',()=>navOpen(false)));

/* ---------- collapse ---------- */
$('#expand').onclick=()=>$$('.sub').forEach(d=>{d.classList.remove('closed');$('.fold',d).setAttribute('aria-expanded','true')});
$('#collapse').onclick=()=>$$('.sub').forEach(d=>{d.classList.add('closed');$('.fold',d).setAttribute('aria-expanded','false')});

/* ---------- progress ---------- */
const CONFS=['r','a','g'];
function renderProgress(){
  const total=subs.length;let studied=0,c={r:0,a:0,g:0};
  const per={};
  subs.forEach(s=>{
    const st=!!S.studied[s.id],cf=S.conf[s.id];
    if(st)studied++;if(cf)c[cf]++;
    const p=per[s.obj]||(per[s.obj]={n:0,d:0});p.n++;if(st)p.d++;
    const dot=$(`.side a[data-sub="${s.id}"] .dot`);if(dot)dot.className='dot '+(cf||'');
    const sd=$(`#s-${s.id} .sdot`);if(sd)sd.className='sdot dot '+(cf||'');
    const tl=$(`.tile[data-sub="${s.id}"]`);if(tl){tl.classList.remove('r','a','g','done');if(cf)tl.classList.add(cf);if(st)tl.classList.add('done');const qs=DATA.questions.filter(q=>q.sub===s.id),ok=qs.filter(q=>S.qres[q.id]===1).length;$('small',tl).textContent=qs.some(q=>q.id in S.qres)?'quiz '+ok+'/'+qs.length:''}
    const tick=$(`#s-${s.id} .stick`);if(tick)tick.textContent=st?'✓':'';
    const cb=$(`#s-${s.id} .studied`);if(cb)cb.checked=st;
    CONFS.forEach(k=>{const r=$(`#s-${s.id} input[value="${k}"]`);if(r)r.checked=cf===k});
  });
  $('#pl-studied').textContent=studied;$('#pl-todo').textContent=total-studied;
  $('#pl-g').textContent=c.g;$('#pl-a').textContent=c.a;$('#pl-r').textContent=c.r;$('#pl-u').textContent=total-c.g-c.a-c.r;
  $('#all-bar i').style.width=(studied/total*100)+'%';
  $('#all-bar').setAttribute('aria-valuenow',Math.round(studied/total*100));
  Object.keys(per).forEach(o=>{
    const p=per[o];
    const bar=$(`#op-${o} i`);if(bar)bar.style.width=(p.d/p.n*100)+'%';
    const t=$(`#op-${o} h3 small`);if(t)t.textContent=p.d+'/'+p.n;
    const sc=$(`.side details[data-obj="${o}"] .cnt`);if(sc)sc.textContent=p.d+'/'+p.n;
  });
}
$$('.track').forEach(t=>{
  const id=t.dataset.sub;
  $('.studied',t).onchange=e=>{S.studied[id]=e.target.checked;if(!e.target.checked)delete S.studied[id];save();renderProgress()};
  $$('input[type=radio]',t).forEach(r=>r.onchange=()=>{S.conf[id]=r.value;save();renderProgress()});
  $('.clr',t).onclick=()=>{delete S.conf[id];save();renderProgress()};
});
$('#reset').onclick=()=>{if(confirm('Clear all progress, confidence ratings and flashcard marks?')){S.studied={};S.conf={};S.known={};save();renderProgress();}};

/* ---------- scroll spy ---------- */
const secs=$$('.sub');
const links=new Map($$('.side a[href^="#"]').map(a=>[a.getAttribute('href').slice(1),a]));
const io='IntersectionObserver' in window?new IntersectionObserver(es=>{
  es.forEach(e=>{
    if(!e.isIntersecting)return;
    $$('.side a.active').forEach(a=>a.classList.remove('active'));
    const a=links.get(e.target.id);if(!a)return;
    a.classList.add('active');
    const g=a.closest('details');if(g&&!g.open)g.open=true;
    if(S.mode!=='all')return;
    const sb=$('.side');const r=a.getBoundingClientRect(),sr=sb.getBoundingClientRect();
    if(r.top<sr.top+40||r.bottom>sr.bottom-40)sb.scrollTop+=r.top-sr.top-sr.height/2;
  });
},{rootMargin:'-15% 0px -75% 0px'}):null;
if(io)secs.forEach(s=>io.observe(s));

/* ---------- search ---------- */
const searchEl=$('#q');let texts=null;
function unmark(root){$$('mark.hit',root).forEach(m=>{const p=m.parentNode;p.replaceChild(document.createTextNode(m.textContent),m);p.normalize()})}
function markIn(root,q){
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentNode.closest('script,style,svg,button')?NodeFilter.FILTER_REJECT:(n.nodeValue.toLowerCase().includes(q)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT)});
  const nodes=[];while(w.nextNode())nodes.push(w.currentNode);
  nodes.slice(0,400).forEach(n=>{
    const v=n.nodeValue,lo=v.toLowerCase();let i=0,j,frag=document.createDocumentFragment();
    while((j=lo.indexOf(q,i))>-1){frag.appendChild(document.createTextNode(v.slice(i,j)));const m=document.createElement('mark');m.className='hit';m.textContent=v.slice(j,j+q.length);frag.appendChild(m);i=j+q.length}
    frag.appendChild(document.createTextNode(v.slice(i)));n.parentNode.replaceChild(frag,n);
  });
}
let st;
searchEl.addEventListener('input',()=>{clearTimeout(st);st=setTimeout(doSearch,90)});
function doSearch(){
  if(!texts)texts=new Map(secs.map(s=>[s,s.textContent.toLowerCase()]));
  const q=searchEl.value.trim().toLowerCase();
  if(!$('#v-notes').classList.contains('on')){showView('notes');history.replaceState(null,'',location.pathname)}
  secs.forEach(s=>unmark(s));
  let n=0;
  secs.forEach(s=>{
    const hit=q.length<2||texts.get(s).includes(q);
    s.hidden=!hit;
    const a=links.get(s.id);if(a)a.classList.toggle('nomatch',!hit);
    if(hit&&q.length>=2){n++;s.classList.remove('closed');markIn(s,q)}
  });
  $$('h2.objhead').forEach(h=>{let el=h.nextElementSibling,any=false;while(el&&!el.matches('h2.objhead')){if(el.matches('.sub')&&!el.hidden)any=true;el=el.nextElementSibling}h.hidden=!any});
  $('#hero').hidden=q.length>=2;document.body.classList.toggle('searching',q.length>=2);
  $('.nores').style.display=(q.length>=2&&n===0)?'block':'none';
  $('#status').textContent=q.length>=2?`${n} of ${secs.length} sections match`:'';
}
addEventListener('keydown',e=>{
  const tag=(e.target.tagName||'').toLowerCase();
  if(e.key==='/'&&tag!=='input'&&tag!=='select'&&tag!=='textarea'){e.preventDefault();searchEl.focus();searchEl.select()}
  else if(e.key==='Escape'&&e.target===searchEl){searchEl.value='';doSearch();searchEl.blur()}
});

/* ---------- pools ---------- */
function fillScope(prefix){
  const t=$('#'+prefix+'-scope'),o=$('#'+prefix+'-obj'),s=$('#'+prefix+'-sub');
  DATA.objs.forEach(x=>o.add(new Option(x.n+'. '+x.title,x.n)));
  subs.forEach(x=>s.add(new Option(x.id+' — '+x.title,x.id)));
  const sync=()=>{o.parentNode.hidden=t.value!=='obj';s.parentNode.hidden=t.value!=='sub'};
  t.onchange=sync;sync();
}
fillScope('qz');fillScope('fc');
function inScope(prefix,x){
  const v=$('#'+prefix+'-scope').value;
  if(v==='obj')return String(x.obj)===$('#'+prefix+'-obj').value;
  if(v==='sub')return x.sub===$('#'+prefix+'-sub').value;
  if(v==='weak'){const c=S.conf[x.sub];return c==='r'||c==='a'||(!c&&!S.studied[x.sub])}
  return true;
}
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const L='ABCDEFGH';

/* ---------- quiz ---------- */
const qz={q:[],i:0,ans:[],checked:[],mode:'practice',t:0,timer:null,flag:[]};
const qbox=$('#qz-run');
$('#qz-mock').onclick=()=>{$('#qz-scope').value='all';$('#qz-scope').onchange();$('#qz-n').value=57;$('#qz-mode').value='exam';$('#qz-min').value=60;startQuiz()};
$('#qz-start').onclick=startQuiz;
function startQuiz(){
  let pool=DATA.questions.filter(x=>inScope('qz',x));
  if(!pool.length){$('#qz-msg').textContent='No questions in this scope. Rate some confidence levels red/amber or pick another scope.';return}
  $('#qz-msg').textContent='';
  const n=Math.max(1,Math.min(+$('#qz-n').value||20,pool.length));
  qz.q=shuffle(pool.slice()).slice(0,n);qz.i=0;qz.ans=qz.q.map(()=>[]);qz.checked=qz.q.map(()=>false);qz.flag=qz.q.map(()=>false);
  qz.mode=$('#qz-mode').value;clearInterval(qz.timer);
  if(qz.mode==='exam'){qz.t=Math.max(1,+$('#qz-min').value||60)*60;qz.timer=setInterval(tick,1000)}
  $('#qz-setup').hidden=true;$('#qz-result').hidden=true;qbox.hidden=false;drawQ();
}
function fmt(s){return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function tick(){qz.t--;const e=$('#qz-time');if(e)e.textContent=fmt(Math.max(qz.t,0));if(qz.t<=0)finish()}
function correct(q,a){const r=q.answer.slice().sort().join(),g=a.slice().sort().join();return r===g}
function drawQ(){
  const q=qz.q[qz.i],a=qz.ans[qz.i],locked=qz.mode==='practice'&&qz.checked[qz.i];
  const multi=q.type==='multi';
  qbox.innerHTML=`<div class="qhead"><span>Question ${qz.i+1} / ${qz.q.length} · ${multi?'multiple choice':q.type==='tf'?'true / false':'single choice'}</span><span>${qz.mode==='exam'?'⏱ <b id="qz-time">'+fmt(Math.max(qz.t,0))+'</b>':'practice'}</span></div>
  <div class="qtext">${q.q}</div>
  <div class="opts" role="${multi?'group':'radiogroup'}">${q.options.map((o,i)=>{
    let cls='opt';if(a.includes(i))cls+=' sel';
    if(locked){if(q.answer.includes(i))cls+=' right';else if(a.includes(i))cls+=' wrong'}
    return `<label class="${cls}"><input type="${multi?'checkbox':'radio'}" name="o" value="${i}" ${a.includes(i)?'checked':''} ${locked?'disabled':''}><span><b>${L[i]}.</b> ${o}</span></label>`}).join('')}</div>
  ${locked?`<div class="fb"><b>${correct(q,a)?'Correct.':'Incorrect.'}</b> Answer: ${q.answer.map(i=>L[i]).join(', ')}. ${q.explain}</div>`:''}
  <div class="qnav"><button class="btn" id="qp" ${qz.i?'':'disabled'}>Previous</button>
  ${qz.mode==='practice'&&!locked?'<button class="btn primary" id="qc">Check answer</button>':''}
  <button class="btn" id="qn" ${qz.i<qz.q.length-1?'':'disabled'}>Next</button>
  ${qz.mode==='exam'?`<button class="btn" id="qf" aria-pressed="${qz.flag[qz.i]}">${qz.flag[qz.i]?'Unflag':'Flag for review'}</button>`:''}
  <button class="btn" id="qe" style="margin-left:auto">Finish</button></div>
  ${qz.mode==='exam'?`<p style="font:14px var(--sans);color:var(--muted)">Answered ${qz.ans.filter(x=>x.length).length} of ${qz.q.length}${qz.flag.some(Boolean)?' · flagged: '+qz.flag.map((f,i)=>f?i+1:0).filter(Boolean).join(', '):''}</p>`:''}`;
  $$('input',qbox).forEach(inp=>inp.onchange=()=>{
    const v=+inp.value;
    if(multi){const s=new Set(qz.ans[qz.i]);inp.checked?s.add(v):s.delete(v);qz.ans[qz.i]=[...s]}else qz.ans[qz.i]=[v];
    $$('.opt',qbox).forEach((l,i)=>l.classList.toggle('sel',qz.ans[qz.i].includes(i)));
  });
  $('#qp').onclick=()=>{qz.i--;drawQ()};$('#qn').onclick=()=>{qz.i++;drawQ()};
  const c=$('#qc');if(c)c.onclick=()=>{if(!qz.ans[qz.i].length)return;qz.checked[qz.i]=true;drawQ()};
  const f=$('#qf');if(f)f.onclick=()=>{qz.flag[qz.i]=!qz.flag[qz.i];drawQ()};
  $('#qe').onclick=()=>{const un=qz.ans.filter(x=>!x.length).length;if(!un||confirm(un+' question(s) unanswered. Finish anyway?'))finish()};
}
function finish(){
  clearInterval(qz.timer);qbox.hidden=true;
  const res=qz.q.map((q,i)=>correct(q,qz.ans[i]));const ok=res.filter(Boolean).length,pct=Math.round(ok/qz.q.length*100);
  const el=$('#qz-result');el.hidden=false;
  const bySub={};qz.q.forEach((q,i)=>{const b=bySub[q.sub]||(bySub[q.sub]={n:0,ok:0});b.n++;if(res[i])b.ok++});
  const weak=Object.entries(bySub).filter(([k,b])=>b.ok<b.n).map(([k,b])=>`<a href="#s-${k}">${k}</a> (${b.ok}/${b.n})`).join(', ');
  el.innerHTML=`<h2>Result</h2><div class="score ${pct>=70?'pass':'fail'}">${pct}%</div>
  <p>${ok} of ${qz.q.length} correct. The real exam does not publish a fixed pass mark; 70%+ here is a comfortable target.</p>
  ${weak?`<p><b>Sub-objectives to revisit:</b> ${weak}</p>`:''}
  <div class="qnav"><button class="btn primary" id="qr-again">New quiz</button><button class="btn" id="qr-wrong" ${ok===qz.q.length?'disabled':''}>Retry wrong answers</button></div>
  <h3 style="margin-top:22px">Review of wrong answers</h3>
  ${qz.q.map((q,i)=>res[i]?'':`<div class="rev"><div class="qtext">${i+1}. ${q.q}</div>
    <p>Your answer: ${qz.ans[i].length?qz.ans[i].map(x=>L[x]+'. '+q.options[x]).join('; '):'<i>none</i>'}</p>
    <p>Correct: <b>${q.answer.map(x=>L[x]+'. '+q.options[x]).join('; ')}</b></p>
    <p>${q.explain} <a href="#s-${q.sub}">Open ${q.sub} notes</a></p></div>`).join('')||'<p>No wrong answers. Nice.</p>'}`;
  $('#qr-again').onclick=()=>{el.hidden=true;$('#qz-setup').hidden=false};
  $('#qr-wrong').onclick=()=>{const wrong=qz.q.filter((q,i)=>!res[i]);qz.q=shuffle(wrong);qz.i=0;qz.ans=wrong.map(()=>[]);qz.checked=wrong.map(()=>false);qz.flag=wrong.map(()=>false);qz.mode='practice';el.hidden=true;qbox.hidden=false;drawQ()};
  el.scrollIntoView();
}

/* ---------- flashcards ---------- */
const fc={deck:[],i:0,flip:false};
function allCards(){return DATA.cards}
$('#fc-start').onclick=()=>{
  let d=allCards().filter(x=>x.sub==='ref'?($('#fc-scope').value==='all'):inScope('fc',x));
  if($('#fc-hide').checked)d=d.filter(x=>!S.known[x.id]);
  if(!d.length){$('#fc-msg').textContent='No cards in this scope (or all marked known).';return}
  $('#fc-msg').textContent='';fc.deck=shuffle(d.slice());fc.i=0;fc.flip=false;$('#fc-run').hidden=false;drawCard();
};
function drawCard(){
  const run=$('#fc-run');
  if(!fc.deck.length)return;
  if(fc.i>=fc.deck.length){const k=fc.deck.filter(c=>S.known[c.id]).length;run.innerHTML=`<div class="panel"><h2>Deck finished</h2><p>${k} of ${fc.deck.length} marked known.</p><button class="btn primary" id="fc-again">Restart deck</button></div>`;$('#fc-again').onclick=()=>{fc.i=0;fc.flip=false;drawCard()};return}
  const c=fc.deck[fc.i];
  run.innerHTML=`<div class="qhead"><span>Card ${fc.i+1} / ${fc.deck.length}</span><span>${c.sub==='ref'?'reference':c.sub}${S.known[c.id]?' · known':''}</span></div>
  <div class="card"><button id="fc-card" aria-label="Flip card. Showing ${fc.flip?'answer':'prompt'}"><div class="face ${fc.flip?'back':''}">${fc.flip?c.back:c.front}</div><small>${fc.flip?'Click to see prompt':'Click or press Space to flip'}</small></button></div>
  <div class="qnav" style="justify-content:center"><button class="btn" id="fc-prev" ${fc.i?'':'disabled'}>Back</button><button class="btn" id="fc-no">Still learning (U)</button><button class="btn primary" id="fc-yes">Known (K)</button><button class="btn" id="fc-shuf">Shuffle</button></div>`;
  $('#fc-card').onclick=()=>{fc.flip=!fc.flip;drawCard();$('#fc-card').focus()};
  $('#fc-prev').onclick=()=>{fc.i--;fc.flip=false;drawCard()};
  $('#fc-yes').onclick=()=>mark(true);$('#fc-no').onclick=()=>mark(false);
  $('#fc-shuf').onclick=()=>{shuffle(fc.deck);fc.i=0;fc.flip=false;drawCard()};
}
function mark(k){const c=fc.deck[fc.i];if(k)S.known[c.id]=1;else delete S.known[c.id];save();fc.i++;fc.flip=false;drawCard()}
addEventListener('keydown',e=>{
  if(!$('#v-cards').classList.contains('on')||$('#fc-run').hidden||/input|select|textarea/i.test(e.target.tagName))return;
  if(e.key==='k')$('#fc-yes')&&$('#fc-yes').click();else if(e.key==='u')$('#fc-no')&&$('#fc-no').click();
  else if(e.key==='ArrowLeft')$('#fc-prev')&&!$('#fc-prev').disabled&&$('#fc-prev').click();
  else if(e.key==='ArrowRight'&&fc.i<fc.deck.length){fc.i++;fc.flip=false;drawCard()}
});


/* ---------- tabs ---------- */
$$('.tablist').forEach(tl=>{
  const btns=$$('[role=tab]',tl),art=tl.closest('.sub');
  const pick=b=>{
    btns.forEach(x=>{const on=x===b;x.setAttribute('aria-selected',String(on));x.tabIndex=on?0:-1;
      $('#'+x.getAttribute('aria-controls')).classList.toggle('on',on)});
    if(b.dataset.tab==='quiz')initQuiz(art);if(b.dataset.tab==='cards')initCards(art);
  };
  btns.forEach(b=>{b.onclick=()=>pick(b);b.onkeydown=e=>{
    const i=btns.indexOf(b),n=e.key==='ArrowRight'?i+1:e.key==='ArrowLeft'?i-1:-1;
    if(n>=0&&btns[(n+btns.length)%btns.length]){e.preventDefault();const t=btns[(n+btns.length)%btns.length];pick(t);t.focus()}}});
});
const AMBIG=/\b(above|both|none of|all of the|a and b|b and c)\b/i,LETTERREF=/\b(?:option|choice|answer)s?\s+\(?[A-E]\b|^\s*[A-E][.)]\s/i;

/* ---------- inline MCQ: one question at a time, instant feedback, shuffled options ---------- */
function initQuiz(art){
  const box=$('.qpane',art);if(!box||box.dataset.ready)return;box.dataset.ready='1';
  const qs=DATA.questions.filter(q=>q.sub===box.dataset.sub);
  playQuiz(box,qs);
}
function playQuiz(box,qs){
  let i=0,res=[],picks=new Set(),done=false,perm=[];
  const mkPerm=q=>{
    const idx=q.options.map((_,k)=>k);
    const safe=q.type!=='tf'&&!q.options.some(o=>AMBIG.test(o))&&!LETTERREF.test(q.explain);
    return safe?shuffle(idx):idx;
  };
  function draw(){
    if(i>=qs.length)return summary();
    const q=qs[i],multi=q.type==='multi';
    if(!perm.length)perm=mkPerm(q);
    const dots=qs.map((_,k)=>`<i class="${k<res.length?(res[k]?'ok':'no'):k===i?'cur':''}"></i>`).join('');
    const opts=perm.map((o,pos)=>`<label class="opt" data-o="${o}"><input type="${multi?'checkbox':'radio'}" name="q${i}" value="${o}"><span><b>${L[pos]}.</b> ${q.options[o]}</span></label>`).join('');
    box.innerHTML=`<div class="qp"><div class="qhead"><span>Question ${i+1} of ${qs.length} · ${multi?'select all that apply':q.type==='tf'?'true / false':'pick one'}</span><span class="dots" aria-hidden="true">${dots}</span></div>
      <div class="qtext">${q.q}</div><div class="opts" role="${multi?'group':'radiogroup'}">${opts}</div>
      <div class="fb" hidden role="status"></div>
      <div class="qnav"><button class="btn primary" data-a="check" disabled>Check answer</button><button class="btn primary" data-a="next" hidden>${i<qs.length-1?'Next question':'See score'}</button></div></div>`;
    picks=new Set();done=false;
    const check=$('[data-a=check]',box);
    $$('input',box).forEach(inp=>inp.onchange=()=>{
      if(done)return;const v=+inp.value;
      if(multi){inp.checked?picks.add(v):picks.delete(v)}else picks=new Set([v]);
      $$('.opt',box).forEach(l=>l.classList.toggle('sel',picks.has(+l.dataset.o)));
      check.disabled=!picks.size;
    });
    check.onclick=()=>{
      done=true;const ok=q.answer.slice().sort().join()===[...picks].sort().join();
      res.push(ok);S.qres[q.id]=ok?1:0;save();renderProgress();
      $$('.opt',box).forEach(l=>{const o=+l.dataset.o;$('input',l).disabled=true;l.classList.remove('sel');
        if(q.answer.includes(o))l.classList.add('right');else if(picks.has(o))l.classList.add('wrong')});
      const fb=$('.fb',box);fb.hidden=false;fb.className='fb '+(ok?'ok':'no');
      fb.innerHTML=`<b>${ok?'Correct.':'Not quite.'}</b> ${q.explain}`;
      check.hidden=true;const nx=$('[data-a=next]',box);nx.hidden=false;nx.focus();
      $('.dots',box).innerHTML=qs.map((_,k)=>`<i class="${k<res.length?(res[k]?'ok':'no'):k===i?'cur':''}"></i>`).join('');
    };
    $('[data-a=next]',box).onclick=()=>{i++;perm=[];draw()};
  }
  function summary(){
    const ok=res.filter(Boolean).length,wrong=qs.filter((_,k)=>!res[k]);
    box.innerHTML=`<div class="qp qsum"><div class="score ${ok===qs.length?'pass':ok>=qs.length/2?'':'fail'}">${ok}/${qs.length}</div>
      <p>${ok===qs.length?'All correct. Rate this sub-objective Solid if it feels easy.':wrong.length+' to review. Retry only the misses, or reread the Traps tab.'}</p>
      <div class="qnav" style="justify-content:center">${wrong.length?'<button class="btn primary" data-a="rw">Retry wrong ('+wrong.length+')</button>':''}<button class="btn" data-a="ra">Retry all</button></div></div>`;
    const rw=$('[data-a=rw]',box);if(rw)rw.onclick=()=>playQuiz(box,wrong);
    $('[data-a=ra]',box).onclick=()=>playQuiz(box,qs);
  }
  draw();
}

/* ---------- inline flashcards ---------- */
function initCards(art){
  const box=$('.cpane',art);if(!box||box.dataset.ready)return;box.dataset.ready='1';
  const cs=DATA.cards.filter(c=>c.sub===box.dataset.sub);let i=0,flip=false;
  const draw=()=>{
    const c=cs[i];
    box.innerHTML=`<div class="cp"><div class="qhead"><span>Card ${i+1} of ${cs.length}${S.known[c.id]?' · known':''}</span><span>${cs.filter(x=>S.known[x.id]).length} known</span></div>
    <div class="card"><button type="button" aria-label="Flip card"><div class="face ${flip?'back':''}">${flip?c.back:c.front}</div><small>${flip?'Showing answer. Click for prompt':'Click to reveal the answer'}</small></button></div>
    <div class="qnav"><button class="btn" data-a="p" ${i?'':'disabled'}>Back</button><button class="btn" data-a="u">Still learning</button><button class="btn primary" data-a="k">Known</button><button class="btn" data-a="n" ${i<cs.length-1?'':'disabled'}>Skip</button></div></div>`;
    $('.card button',box).onclick=()=>{flip=!flip;draw();$('.card button',box).focus()};
    const mv=d=>{i=Math.min(cs.length-1,Math.max(0,i+d));flip=false;draw()};
    $('[data-a=p]',box).onclick=()=>mv(-1);$('[data-a=n]',box).onclick=()=>mv(1);
    $('[data-a=k]',box).onclick=()=>{S.known[c.id]=1;save();mv(1)};
    $('[data-a=u]',box).onclick=()=>{delete S.known[c.id];save();mv(1)};
  };
  draw();
}
$('#m-focus').onclick;

setMode(S.mode==='all'?'all':'focus');renderProgress();
/* cloud sync hooks (used by firebase module script) */
window.__tf={S,save,apply(c){Object.assign(S,c);try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}applyTheme();setMode(S.mode==='all'?'all':'focus');renderProgress()}};
document.dispatchEvent(new Event('tf-ready'));
})();
