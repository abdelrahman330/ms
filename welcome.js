/* صفحة الترحيب: بتظهر كل ما تفتح الموقع، ولو دوست على اللوجو تظهر تاني */
(()=>{
  const box=document.getElementById('welcome');
  if(!box)return;
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rnd=(a,b)=>a+Math.random()*(b-a);
  const template=box.innerHTML;
  let open=false,leaving=false;

  function scatter(){
    const stars=box.querySelector('.w-stars'),hills=box.querySelector('.w-hills');
    for(let i=0;i<55;i++){
      const s=document.createElement('i'),r=rnd(1,i%12?2.2:3.4);
      s.style.cssText=`left:${rnd(0,100)}%;top:${rnd(0,78)}%;width:${r}px;height:${r}px;--t:${rnd(2,5)}s;--d:${-rnd(0,5)}s`;
      stars.append(s);
    }
    for(let i=0;i<14;i++){
      const f=document.createElement('i');f.className='w-fly';
      f.style.cssText=`left:${rnd(4,96)}%;bottom:${rnd(8,55)}%;--t:${rnd(4,8)}s;--d:${rnd(0,6)}s`;
      hills.append(f);
    }
  }

  function show(){
    box.innerHTML=template;
    box.classList.remove('leaving');
    scatter();
    box.hidden=false;box.scrollTop=0;
    document.body.classList.add('welcoming');
    open=true;leaving=false;
    const btn=box.querySelector('.w-start');
    btn.addEventListener('click',enter);
    btn.focus({preventScroll:true,focusVisible:false});
  }

  function burst(el){
    const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
    const colors=['#ffd27a','#f0b04a','#4cc7a8','#ff8a70','#fff'];
    for(let i=0;i<36;i++){
      const p=document.createElement('i'),a=rnd(0,6.3),far=rnd(60,190);
      p.className='w-bit';
      p.style.cssText=`left:${x}px;top:${y}px;background:${colors[i%colors.length]}`;
      document.body.append(p);
      p.animate([{transform:'none',opacity:1},{transform:`translate(${Math.cos(a)*far}px,${Math.sin(a)*far}px) scale(.2)`,opacity:0}],
        {duration:rnd(600,1100),easing:'cubic-bezier(.15,.7,.3,1)',fill:'forwards'}).onfinish=()=>p.remove();
    }
  }

  function done(){
    box.hidden=true;box.innerHTML='';
    document.body.classList.remove('welcoming');
    open=false;
  }

  /* نعيد حركة الصفحة الأساسية علشان تتشاف وهي بتظهر */
  function replayApp(){
    const g=document.getElementById('dayg');
    if(g&&typeof render==='function'){g.p=0;delete g.to;render()}
    document.querySelectorAll('.sky,#daybar,#week,#seg,.col').forEach((el,i)=>
      el.animate([{opacity:0,translate:'0 30px'},{opacity:1,translate:'0 0'}],{duration:600,delay:i*70,easing:'cubic-bezier(.3,1.2,.4,1)',fill:'backwards'}));
  }

  function enter(e){
    if(leaving)return;
    leaving=true;
    if(calm)return done();
    burst(e.currentTarget);
    box.classList.add('leaving');
    setTimeout(()=>{
      document.body.classList.remove('welcoming');
      replayApp();
      box.animate([{clipPath:'inset(0 0 0% 0 round 0 0 0% 0%)',opacity:1},{clipPath:'inset(0 0 100% 0 round 0 0 50% 50%)',opacity:.6}],
        {duration:800,easing:'cubic-bezier(.7,0,.2,1)',fill:'forwards'}).onfinish=function(){done();this.cancel()};
    },1050);
  }

  /* حركة خفيفة مع الماوس أو الصباع */
  box.addEventListener('pointermove',e=>{
    if(calm)return;
    box.style.setProperty('--px',(e.clientX/innerWidth*2-1).toFixed(2));
    box.style.setProperty('--py',(e.clientY/innerHeight*2-1).toFixed(2));
  });
  /* الأسهم ما تقلّبش الأيام وانت لسه في الترحيب */
  addEventListener('keydown',e=>{if(open&&e.key.startsWith('Arrow'))e.stopImmediatePropagation()},true);

  addEventListener('DOMContentLoaded',()=>{
    const brand=document.querySelector('.brand');
    if(!brand)return;
    brand.tabIndex=0;brand.setAttribute('role','button');brand.title='صفحة الترحيب';
    brand.addEventListener('click',show);
    brand.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();show()}});
  });

  show();
})();
