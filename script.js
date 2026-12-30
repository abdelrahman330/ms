const $=id=>document.getElementById(id);
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const CATS={
  daily:{n:'يومية',ph:'ضيف مهمة يومية',i:'<circle cx="16" cy="16" r="6"/><path d="M16 3v3M16 26v3M3 16h3M26 16h3M7 7l2 2M23 23l2 2M25 7l-2 2M9 23l-2 2"/>',s:['قراءة ١٠ صفحات','شرب ٨ كوبايات مية','ترتيب الأوضة']},
  faith:{n:'دينية',ph:'ضيف عبادة أو ورد',i:'<path d="M19 4C10 5 5 12 6 19s10 12 19 7c-8 0-13-5-13-11S14 7 19 4Z"/><path d="M23 8v7M20 11.5h7"/>',s:['الصلوات الخمس في وقتها','أذكار الصباح والمساء','ورد القرآن']},
  sport:{n:'رياضية',ph:'ضيف تمرين',i:'<path d="M9 16h14M9 9v14M5 12v8M23 9v14M27 12v8"/>',s:['مشي ٣٠ دقيقة','٢٠ عدّة ضغط','تمارين إطالة']}
};
const KEYS=Object.keys(CATS);
const DAYS=['سبت','حد','اتنين','تلات','أربع','خميس','جمعة'];
const num=n=>Math.round(n).toLocaleString('ar-EG');
const pc=p=>p===null?'—':num(p*100)+'٪';
const key=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const plus=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const weekStart=d=>plus(d,-((d.getDay()+1)%7));
const noon=k=>new Date(k+'T12:00');
const active=(t,day)=>t.d<=day&&(!t.u||day<t.u)&&(!t.once||t.d===day);
const score=(day,list=tasks)=>{const a=list.filter(t=>active(t,day)),n=a.filter(t=>t.done[day]).length;return{a:a.length,n,p:a.length?n/a.length:null}};

let tasks=[],col=null,ready=false,week=0,today=key(new Date()),sel=today,goals=[],all=[],year=new Date().getFullYear();
const split=a=>{all=a.sort((x,y)=>x.at-y.at);tasks=all.filter(x=>x.c!=='goal');goals=all.filter(x=>x.c==='goal')};
const pending=new Map(),queue={},LS='daftar.v1';

/* ===== الحفظ ===== */
function write(id,obj){
  split([...all.filter(t=>t.id!==id),...(obj?[obj]:[])]);
  if(col){
    pending.set(id,obj);
    queue[id]=(queue[id]||Promise.resolve()).then(()=>obj?col.doc(id).set(obj):col.doc(id).delete())
      .catch(()=>toast('الحفظ ما تمّش، جرّب تاني')).finally(()=>{if(pending.get(id)===obj)pending.delete(id)});
  }else try{localStorage.setItem(LS,JSON.stringify(all))}catch(e){toast('الحفظ ما تمّش')}
  render();
}
function local(){
  try{split(JSON.parse(localStorage.getItem(LS))||[])}catch(e){}
  ready=true;$('where').textContent='بياناتك محفوظة على المتصفح ده';render();
}
async function start(){
  if(!window.claude?.use)return local();
  const slow=setTimeout(()=>$('mood').textContent='التحميل بطيء شوية…',10000);
  try{
    const [db,user]=await Promise.all([claude.use('db'),claude.use('user')]);
    const uid=db&&user&&await user.id();
    if(!uid)return local();
    col=db.collection('data/users/'+uid);
    col.onSnapshot(s=>{
      const m=new Map(s.docs.map(d=>{const x=d.data();return[x.id,x]}));
      pending.forEach((v,id)=>v?m.set(id,v):m.delete(id));
      split([...m.values()]);ready=true;render();
    },()=>toast('مش قادر أقرأ المهام المحفوظة'));
  }catch(e){local()}finally{clearTimeout(slow)}
}

/* ===== المؤثرات ===== */
function confetti(x,y,n,rain,color){
  if(calm)return;
  for(let i=0;i<n;i++){
    const p=document.createElement('i'),a=Math.random()*6.3,r=30+Math.random()*75;
    p.className='bit';
    p.style.cssText=`left:${rain?Math.random()*innerWidth:x}px;top:${rain?-20:y}px;background:${color?(i%3?color:'var(--gold)'):`var(--${KEYS[i%3]})`}`;
    document.body.append(p);
    const to=rain?`translate(${Math.random()*140-70}px,${innerHeight+40}px)`:`translate(${Math.cos(a)*r}px,${Math.sin(a)*r+30}px)`;
    p.animate([{transform:'none',opacity:1},{transform:to+` rotate(${Math.random()*720-360}deg)`,opacity:0}],
      {duration:rain?1800+Math.random()*1600:600+Math.random()*500,delay:rain?Math.random()*600:0,easing:'cubic-bezier(.2,.6,.5,1)',fill:'backwards'}).onfinish=()=>p.remove();
  }
}
function toast(msg,undo){
  document.querySelector('.toast')?.remove();
  const el=document.createElement('div');el.className='toast';el.setAttribute('role','status');el.textContent=msg;
  if(undo){const b=document.createElement('button');b.textContent='رجّعها';b.onclick=()=>{undo();el.remove()};el.append(b)}
  document.body.append(el);setTimeout(()=>el.remove(),4500);
}
function count(el,to,fmt){
  const from=el.v||0;el.v=to;
  if(calm||from===to)return el.textContent=fmt(to);
  const t0=performance.now();
  (function step(t){
    const k=Math.min(1,Math.max(0,(t-t0)/900));el.textContent=fmt(from+(to-from)*(1-(1-k)**3));
    if(k<1&&el.v===to)requestAnimationFrame(step);
  })(t0);
}

/* نقطة نور بتطير من المهمة للشمس، وبترجّع مدة الرحلة */
let lag=0;
function spark(x,y){
  const o=$('dayg').querySelector('.orb').getBoundingClientRect(),tx=o.x+o.width/2,ty=o.y+o.height/2;
  if(calm||ty<0||ty>innerHeight)return 0;
  const s=document.createElement('i');s.className='spark';document.body.append(s);
  const mx=(x+tx)/2+(x<tx?-70:70),my=Math.min(y,ty)-50;
  const at=k=>{const u=1-k;return{transform:`translate(${u*u*x+2*u*k*mx+k*k*tx}px,${u*u*y+2*u*k*my+k*k*ty}px) scale(${1+Math.sin(k*Math.PI)*.5})`}};
  s.animate(Array.from({length:17},(_,i)=>at(i/16)),{duration:700,easing:'cubic-bezier(.45,0,.35,1)'}).onfinish=()=>s.remove();
  return 650;
}
/* القوس: الشمس بتمشي من اليمين للشمال على قد إنجازك */
function gauge(box,to,delay=0){
  if(box.to===to)return;
  box.to=to;cancelAnimationFrame(box.raf);clearTimeout(box.timer);
  const fill=box.querySelector('.fill'),orb=box.querySelector('.orb'),txt=box.querySelector('.say>b'),from=box.p??0;
  const draw=v=>{
    box.p=v;const a=v*Math.PI;
    orb.style.left=(150+130*Math.cos(a))/3+'%';
    orb.style.top=(140-130*Math.sin(a))/1.5+'%';
    fill.style.strokeDashoffset=100-v*100;fill.style.opacity=v>.005?1:0;
    txt.textContent=pc(v);
  };
  if(calm)return draw(to);
  draw(from);
  box.timer=setTimeout(()=>{
    const t0=performance.now();
    box.raf=requestAnimationFrame(function step(t){
      const k=Math.min(1,Math.max(0,(t-t0)/1100));
      draw(from+(to-from)*(1-(1-k)**3));
      if(k<1)box.raf=requestAnimationFrame(step);
    });
  },delay);
}
const phase=h=>h<4.5||h>=19?'night':h<6.5?'dawn':h<11?'morning':h<15?'noon':h<17?'asr':'maghrib';

/* ===== بناء الصفحة ===== */
$('cols').innerHTML=KEYS.map(k=>{const c=CATS[k];return`
<article class="col" data-c="${k}" style="--c:var(--${k})">
  <header><span class="ico"><svg viewBox="0 0 32 32">${c.i}</svg></span><div><h3>مهام ${c.n}</h3><small></small></div></header>
  <div class="meter"><i></i></div>
  <ul></ul>
  <div class="empty" hidden>لسه مفيش مهام، ابدأ بواحدة:<br>${c.s.map(s=>`<button type="button" data-s="${s}">+ ${s}</button>`).join('')}</div>
  <form><input id="in-${k}" placeholder="${c.ph}" aria-label="${c.ph}" maxlength="90" autocomplete="off"><button class="add" aria-label="إضافة">+</button>
  <button type="button" class="once" aria-pressed="false">مرة واحدة بس</button></form>
</article>`}).join('');
$('seg').innerHTML=KEYS.map((k,i)=>`<button type="button" data-c="${k}" aria-pressed="${!i}">${CATS[k].n}<small></small></button>`).join('');
$('week').innerHTML=DAYS.map(n=>`<button type="button"><small>${n}</small><span class="dial"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="16"/><circle class="v" cx="18" cy="18" r="16" pathLength="100"/></svg><b></b></span></button>`).join('');
$('stats').innerHTML=['إنجاز النهارده','متوسط الأسبوع','أيام كاملة ورا بعض','مهام خلصتها في الأسبوع']
  .map(l=>`<div class="stat"><b></b><span>${l}</span></div>`).join('');
$('bars').innerHTML=DAYS.map((n,i)=>`<div style="--i:${i}"><span></span><div class="track"><i></i></div><small>${n}</small></div>`).join('');
$('rings').innerHTML=`<svg viewBox="0 0 140 140" aria-hidden="true">${KEYS.map((k,i)=>['','class="v" pathLength="100"'].map(v=>`<circle ${v} cx="70" cy="70" r="${62-i*15}" style="--c:var(--${k})"/>`).join('')).join('')}</svg><ul>${KEYS.map(k=>`<li style="--c:var(--${k})">${CATS[k].n}<b></b></li>`).join('')}</ul>`;

function row(t){
  const li=document.createElement('li');li.dataset.id=t.id;
  li.innerHTML=`<button class="check" aria-label="خلصتها"><svg viewBox="0 0 24 24"><path pathLength="1" d="M6 12.5l4 4 8-9"/></svg></button><div class="t"><span></span></div><button class="del" aria-label="حذف"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
  li.querySelector('span').textContent=t.t;
  if(t.once)li.querySelector('.t').insertAdjacentHTML('beforeend','<small>مرة واحدة</small>');
  return li;
}

/* القايمة: المخلّص بينزل تحت بحركة ناعمة */
function list(ul,items){
  const rows=[...ul.children].filter(li=>!li.dataset.out);
  const was=new Map(rows.map(li=>[li.dataset.id,li.getBoundingClientRect().top]));
  const have=new Map(rows.map(li=>[li.dataset.id,li]));
  items.sort((a,b)=>!!a.done[sel]-!!b.done[sel]||a.at-b.at);
  const els=items.map((t,i)=>{
    const li=have.get(t.id)||row(t);have.delete(t.id);
    if(ul.children[i]!==li)ul.insertBefore(li,ul.children[i]||null);
    return li;
  });
  have.forEach(li=>{
    li.dataset.out=1;
    if(calm)return li.remove();
    li.animate([{height:li.offsetHeight+'px',opacity:1},{height:0,opacity:0,paddingBlock:0,marginBottom:0,transform:'translateX(-60px)'}],{duration:380,easing:'ease-in',fill:'forwards'}).onfinish=()=>li.remove();
  });
  ul.offsetHeight;
  els.forEach((li,i)=>{
    const on=!!items[i].done[sel];li.classList.toggle('done',on);li.querySelector('.check').setAttribute('aria-pressed',on);
    if(calm)return;
    const old=was.get(items[i].id);
    if(old===undefined)li.animate([{opacity:0,transform:'translateY(18px) scale(.94)'},{opacity:1,transform:'none'}],{duration:450,delay:i*60,easing:'cubic-bezier(.34,1.5,.64,1)',fill:'backwards'});
    else{const d=old-li.getBoundingClientRect().top;if(d)li.animate([{transform:`translateY(${d}px)`},{transform:'none'}],{duration:500,delay:350,easing:'cubic-bezier(.4,0,.2,1)',fill:'backwards'})}
  });
}

function render(){
  if(!ready)return;
  document.body.classList.add('ready');
  const now=new Date(),first=weekStart(noon(sel));
  let picked=-1;
  [...$('week').children].forEach((b,i)=>{
    const d=plus(first,i),k=key(d),p=score(k).p;
    if(k===sel)picked=i;
    b.dataset.k=k;b.classList.toggle('future',k>today);b.setAttribute('aria-pressed',k===sel);
    b.classList.toggle('today',k===today);b.classList.toggle('full',p===1);
    b.querySelector('b').textContent=num(d.getDate());
    const v=b.querySelector('.v');v.style.strokeDashoffset=100-(p||0)*100;v.style.opacity=p?1:0;
  });
  $('week').style.setProperty('--sel',picked);$('week').classList.toggle('nosel',picked<0);
  $('tasks').classList.toggle('past',sel<today);
  const gap=Math.round((noon(sel)-noon(today))/864e5);
  $('dname').textContent={'-1':'امبارح',0:'النهارده',1:'بكرة'}[gap]||noon(sel).toLocaleDateString('ar-EG',{weekday:'long'});
  $('dfull').textContent=noon(sel).toLocaleDateString('ar-EG',{day:'numeric',month:'long',year:'numeric'});
  $('dtoday').hidden=!gap;
  paint();

  document.querySelectorAll('.col').forEach((el,i)=>{
    const c=el.dataset.c,items=tasks.filter(t=>t.c===c&&active(t,sel)),s=score(sel,items);
    list(el.querySelector('ul'),items);
    el.querySelector('.empty').hidden=items.length>0;
    el.querySelector('header small').textContent=s.a?`${num(s.n)} من ${num(s.a)} خلصوا`:'مفيش مهام';
    el.querySelector('.meter i').style.width=(s.p||0)*100+'%';
    el.classList.toggle('full',s.p===1);
    $('seg').children[i].querySelector('small').textContent=`${num(s.n)}/${num(s.a)}`;
  });

  const s=score(sel),p=s.p,here=sel===today;
  gauge($('dayg'),p||0,lag);lag=0;
  $('sky').classList.toggle('full',p===1);
  $('mood').textContent=!here?(sel>today?'بتخطط ليوم ':'بتراجع يوم ')+noon(sel).toLocaleDateString('ar-EG',{weekday:'long'}):p===null?'ضيف أول مهمة ليومك':p===0?'يلا بسم الله، نبدأ':p<.5?'بداية حلوة، كمّل':p<1?'قربت أوي!':'ما شاء الله، يومك كمل';
  $('sum').textContent=s.a?`خلصت ${num(s.n)} من ${num(s.a)} مهام`:'المهام اللي هتضيفها هتظهر هنا';

  let streak=0,d=score(today).p===1?now:plus(now,-1);
  while(score(key(d)).p===1&&streak<3650){streak++;d=plus(d,-1)}
  count($('streak'),streak,num);
  document.querySelector('.streak').classList.toggle('on',streak>0);
  if(!$('progress').hidden)progress(streak);
  if(!$('goals').hidden)renderGoals();
}

function progress(streak){
  const first=weekStart(plus(new Date(),week*7));
  const days=DAYS.map((n,i)=>{const k=key(plus(first,i));return{k,...(k>today?{a:0,n:0,p:null}:score(k))}});
  const got=days.filter(d=>d.p!==null),f=d=>d.toLocaleDateString('ar-EG',{day:'numeric',month:'short'});
  $('wk').textContent=week?`${f(first)} – ${f(plus(first,6))}`:'الأسبوع ده';
  $('next').disabled=week>=0;

  const [a,b,c,d]=$('stats').querySelectorAll('b');
  count(a,score(today).p||0,pc);
  const avg=got.length?got.reduce((x,y)=>x+y.p,0)/got.length:0;
  count(b,avg,pc);
  $('bars').style.setProperty('--avg',avg);$('bars').classList.toggle('none',!got.length);
  count(c,streak,num);
  count(d,days.reduce((x,y)=>x+y.n,0),num);

  [...$('bars').children].forEach((el,i)=>{
    const x=days[i];el.classList.toggle('now',x.k===today);
    el.title=x.a?`${num(x.n)} من ${num(x.a)}`:'';
    el.querySelector('span').textContent=pc(x.p);
    el.querySelector('i').style.height=(x.p||0)*100+'%';
  });
  KEYS.forEach((k,i)=>{
    const mine=tasks.filter(t=>t.c===k);let n=0,all=0;
    days.forEach(x=>{if(x.k<=today){const s=score(x.k,mine);n+=s.n;all+=s.a}});
    $('rings').querySelectorAll('b')[i].textContent=pc(all?n/all:null);
    const v=$('rings').querySelectorAll('.v')[i];v.style.strokeDashoffset=100-(all?n/all:0)*100;v.style.opacity=n?1:0;
  });

  const box=$('habits'),shown=tasks.filter(t=>days.some(x=>active(t,x.k)));
  box.innerHTML=`<div class="row"><span></span>${DAYS.map((n,i)=>`<small class="${days[i].k===today?'now':''}">${n}</small>`).join('')}</div>`;
  shown.forEach((t,j)=>{
    const r=document.createElement('div');r.className='row';r.style.setProperty('--c',`var(--${t.c})`);
    r.innerHTML='<span></span>'+days.map((x,i)=>{const st=!active(t,x.k)||x.k>today?'off':t.done[x.k]?'yes':'';return`<i class="cell ${st}${x.k===today?' now':''}" style="--d:${(j+i)*.035}s" role="img" aria-label="${DAYS[i]}: ${st==='yes'?'تمت':st==='off'?'مفيش':'لسه'}"></i>`}).join('');
    r.firstChild.textContent=t.t;box.append(r);
  });
  if(!shown.length)box.insertAdjacentHTML('beforeend','<p class="empty">لسه مفيش مهام في الأسبوع ده.</p>');
}

/* ===== التفاعل ===== */
function add(c,title,once){
  const id='t'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  write(id,{id,c,t:title,once,d:sel,u:null,at:Date.now(),done:{}});
}
$('cols').addEventListener('submit',e=>{
  e.preventDefault();
  const c=e.target.closest('.col').dataset.c,input=$('in-'+c),v=input.value.trim();
  if(!ready)return toast('ثانية واحدة، لسه بنحمّل');
  if(!v)return input.animate([{translate:'-8px'},{translate:'8px'},{translate:'0'}],{duration:220,iterations:2});
  add(c,v,e.target.querySelector('.once').getAttribute('aria-pressed')==='true');
  input.value='';input.focus();
});
$('cols').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.classList.contains('add'))return;
  if(b.classList.contains('once'))return b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true');
  if(!ready)return;
  if(b.dataset.s)return add(b.closest('.col').dataset.c,b.dataset.s,false);
  const t=tasks.find(x=>x.id===b.closest('li')?.dataset.id);if(!t)return;
  if(b.classList.contains('check')){
    const done={...t.done},on=!done[sel],r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
    if(on){done[sel]=1;lag=spark(x,y)}else delete done[sel];
    const wait=lag;
    write(t.id,{...t,done});
    if(on){confetti(x,y,14,false,`var(--${t.c})`);if(score(sel).p===1)setTimeout(()=>confetti(0,0,90,true),wait+400)}
  }else{
    write(t.id,t.d>=sel?null:{...t,u:sel});
    toast(sel>today?'اتحذفت من اليوم ده ورايح':'المهمة اتحذفت',()=>write(t.id,t));
  }
});
/* التنقل بين الأيام: الجديد بيدخل من ناحيته */
function go(k){
  if(!ready||k===sel)return;
  const fwd=k>sel,newWeek=key(weekStart(noon(k)))!==key(weekStart(noon(sel)));
  sel=k;render();
  if(calm)return;
  const els=[$('cols'),$('daybar').querySelector('div'),$('mood').parentNode,...(newWeek?$('week').children:[])];
  els.forEach(el=>el.animate([{opacity:0,translate:(fwd?-36:36)+'px'},{opacity:1,translate:'0'}],{duration:420,easing:'cubic-bezier(.3,1,.4,1)'}));
}
const step=n=>go(key(plus(noon(sel),n)));
$('week').onclick=e=>{const b=e.target.closest('button');if(b)go(b.dataset.k)};
$('dprev').onclick=()=>step(-1);
$('dnext').onclick=()=>step(1);
$('dtoday').onclick=()=>go(today);
addEventListener('keydown',e=>{
  if(document.body.dataset.p!=='tasks'||e.target.closest('input')||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='ArrowLeft')step(1);else if(e.key==='ArrowRight')step(-1);
});
/* سحب على السما أو شريط الأسبوع */
['sky','week'].forEach(id=>{
  let x=0,y=0;
  $(id).addEventListener('touchstart',e=>{x=e.touches[0].clientX;y=e.touches[0].clientY},{passive:true});
  $(id).addEventListener('touchend',e=>{
    const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;
    if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5)step(dx>0?1:-1);
  });
});
$('seg').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const i=KEYS.indexOf(b.dataset.c);
  /* القسم الجديد بيدخل من ناحية الزرار اللي اخترته */
  $('cols').style.setProperty('--from',i>KEYS.indexOf($('cols').dataset.show)?'-28px':'28px');
  $('cols').dataset.show=b.dataset.c;
  $('seg').style.setProperty('--i',i);$('seg').style.setProperty('--c',`var(--${b.dataset.c})`);
  [...$('seg').children].forEach(x=>x.setAttribute('aria-pressed',x===b));
};
$('prev').onclick=()=>{week--;render()};
$('next').onclick=()=>{week++;render()};

/* ===== أهداف السنة ===== */
const toInt=s=>parseInt(String(s).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)),10);
function renderGoals(){
  const box=$('glist'),mine=goals.filter(g=>g.y===year),have=new Map([...box.children].map(li=>[li.dataset.id,li]));
  mine.forEach((g,i)=>{
    let li=have.get(g.id);have.delete(g.id);
    if(!li){
      li=document.createElement('li');li.dataset.id=g.id;
      li.innerHTML='<div class="t"><span></span></div><button class="del" aria-label="حذف">✕</button><div class="step"><button data-a="-1" aria-label="نقّص">−</button><input inputmode="numeric" aria-label="وصلت لكام"><button data-a="1" aria-label="زوّد">+</button><small></small><b class="stamp">اتحقق</b></div><div class="meter"><i></i></div>';
      li.querySelector('span').textContent=g.t;
    }
    if(box.children[i]!==li)box.insertBefore(li,box.children[i]||null);
    li.classList.toggle('done',g.v>=g.n);
    li.querySelector('input').value=num(g.v);
    li.querySelector('small').textContent=`من ${num(g.n)}`;
    li.querySelector('.meter i').style.width=g.v/g.n*100+'%';
  });
  have.forEach(li=>li.remove());
  const now=new Date().getFullYear(),done=mine.filter(g=>g.v>=g.n).length;
  const p=mine.length?mine.reduce((a,g)=>a+g.v/g.n,0)/mine.length:0;
  const left=Math.round((new Date(year,11,31)-new Date(today+'T00:00'))/864e5);
  $('yname').textContent='أهداف '+year.toLocaleString('ar-EG',{useGrouping:false});
  $('ynext').disabled=year>now;
  $('yprev').disabled=year<=now&&!goals.some(g=>g.y<year);
  gauge($('goalg'),p);
  $('goalg').parentElement.classList.toggle('full',mine.length>0&&done===mine.length);
  $('gmood').textContent=!mine.length?'اكتب أول هدف للسنة':done===mine.length?'ما شاء الله، حققت كل أهدافك':p?'ماشي كويس، كمّل':'ابدأ بخطوة صغيرة';
  $('gsum').textContent=`خلصت ${num(done)} من ${num(mine.length)} أهداف`+(year===now?`، والأيام الباقية: ${num(left)}`:year>now?'، والسنة لسه ما بدأتش':'');
}
function setGoal(g,v){
  v=Math.max(0,Math.min(g.n,v));
  if(v===g.v)return render();
  write(g.id,{...g,v});
  if(v===g.n)confetti(0,0,90,true);
}
const goalOf=el=>goals.find(x=>x.id===el.closest('li').dataset.id);
$('glist').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const g=goalOf(b);if(!g)return;
  if(b.dataset.a)return setGoal(g,g.v+Number(b.dataset.a));
  write(g.id,null);toast('الهدف اتحذف',()=>write(g.id,g));
});
$('glist').addEventListener('change',e=>{
  const g=goalOf(e.target),v=toInt(e.target.value);
  e.target.blur();
  if(g)setGoal(g,Number.isNaN(v)?g.v:v);
});
$('gform').addEventListener('submit',e=>{
  e.preventDefault();
  const t=$('gtitle').value.trim();
  if(!ready)return toast('ثانية واحدة، لسه بنحمّل');
  if(!t)return $('gtitle').focus();
  const id='g'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  write(id,{id,c:'goal',y:year,t,n:Math.max(1,toInt($('gnum').value)||1),v:0,at:Date.now()});
  e.target.reset();
});
$('yprev').onclick=()=>{year--;render()};
$('ynext').onclick=()=>{year++;render()};

function route(){
  const h=location.hash.slice(1),page=['progress','goals'].includes(h)?h:'tasks';
  document.body.dataset.p=page;
  ['tasks','progress','goals'].forEach(id=>$(id).hidden=id!==page);
  scrollTo(0,0);
  header();
  if(page==='goals'){const g=$('goalg');g.p=0;delete g.to} /* النجمة تطلع من الأول */
  if(page==='progress'){ /* نصفّر الأرقام علشان الحركة تتعاد */
    $('stats').querySelectorAll('b').forEach(b=>b.v=0);
    $('bars').querySelectorAll('i').forEach(i=>i.style.height=0);
    $('rings').querySelectorAll('.v').forEach(v=>v.style.strokeDashoffset=100);
    $('progress').offsetHeight;
  }
  render();
}
addEventListener('hashchange',route);

/* لون السما: الأيام الجاية فجر، واللي فاتت مغرب */
function paint(){
  const d=new Date();
  $('sky').dataset.phase=sel>today?'dawn':sel<today?'maghrib':phase(d.getHours()+d.getMinutes()/60);
}
function header(){
  const d=new Date(),long={weekday:'long',day:'numeric',month:'long'};
  $('hello').textContent={progress:'تقدّمي',goals:'أهدافي'}[document.body.dataset.p]||(d.getHours()<12?'صباح الخير':'مساء الخير');
  paint();
  $('date').textContent=`${d.toLocaleDateString('ar-EG',long)} · ${d.toLocaleDateString('ar-EG-u-ca-islamic-umalqura',{day:'numeric',month:'long',year:'numeric'})}`;
}
setInterval(()=>{
  header();
  const k=key(new Date());if(k===today)return;
  if(sel===today)sel=k;today=k;render();
},30000);

const hot=window.claude?.hot,ids=[...KEYS.map(k=>'in-'+k),'gtitle','gnum'];
hot?.snapshot(()=>({v:ids.map(i=>$(i).value)}));
const restore=d=>d?.v?.forEach((v,i)=>$(ids[i]).value=v);
hot?.ready?hot.ready(restore):restore(hot?.data);

header();route();start();
