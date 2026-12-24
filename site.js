const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const menu=$('.menu'),nav=$('nav'),header=$('header'),pages=all('section,footer');
function toggle(open){
 nav.classList.toggle('open',open);menu.setAttribute('aria-expanded',open);
 menu.textContent=open?'Close':'Menu'
}
menu.onclick=()=>toggle(!nav.classList.contains('open'));
document.addEventListener('click',e=>{if(e.target!==menu)toggle(false)});
const track=()=>{
 const current=pages.filter(el=>el.offsetTop<=scrollY+innerHeight*.45).at(-1)||pages[0];
 header.classList.toggle('solid',scrollY>innerHeight*.1);
 header.classList.toggle('dark',current.id==='contact');
 for(const a of all('nav a'))if(a.hash==='#'+(current.id==='frames'?'photography':current.id))a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')
};
addEventListener('scroll',track,{passive:true});addEventListener('resize',track);track();
if('IntersectionObserver' in window){
 const observer=new IntersectionObserver(entries=>entries.forEach(entry=>entry.target.classList.toggle('waiting',!entry.isIntersecting)),{rootMargin:'-10% 0px -10% 0px'});
 pages.forEach(page=>{if(page.offsetTop>innerHeight)page.classList.add('waiting');observer.observe(page)});
 document.body.classList.add('ready')
}
$('#year').textContent=new Date().getFullYear();


const rail=$('.rail'),modal=$('dialog'),counter=$('output'),viewer=$('dialog img');
const size=photos.length, play=$('.play'), reduced=matchMedia('(prefers-reduced-motion: reduce)');
let idx=0,paused=reduced.matches;
for(let i=size-1;i>0;i--){
 const j=Math.floor(Math.random()*(i+1));
 [photos[i],photos[j]]=[photos[j],photos[i]]
}
for(let pass=0;pass<3;pass++)photos.forEach(([file,title,w,h],i)=>{
 const button=document.createElement('button'), img=new Image();
 img.style.aspectRatio=w+" / "+h;img.width=w;img.height=h;img.alt=title;img.loading='lazy';img.src='assets/'+file;
 if(pass!==1){button.tabIndex=-1;button.setAttribute('aria-hidden','true')}
 button.append(img);rail.append(button);button.onclick=()=>{show(i);modal.showModal()}
});
function show(i){
 idx=(i+size)%size;
 const [file,title]=photos[idx];viewer.src='assets/'+file;viewer.alt=title;
 $('dialog span').textContent=(idx+1)+' / '+size;
}
// Measure one copy. The two surrounding copies hide the wrap in either direction.
let stops=[], period=0, x=0, last=0, jump=null, frame=0, visible=true, pointer=null, hold=0;
let current=-1;
function nearest(at){
 let best=0;
 for(let i=1;i<stops.length;i++)if(Math.abs(stops[i]-at)<Math.abs(stops[best]-at))best=i;
 return best
}
function paint(){
 if(!period)return;
 const offset=((x%period)+period)%period;
 rail.style.transform='translate3d('+(-period-offset)+'px,0,0)';
 const i=nearest(offset)%size;
 if(current!==i){
  current=i;
  counter.value=String(i+1).padStart(2,'0')+' / '+size
 }
}
function measure(){
 const fraction=period?x/period:0;
 const origin=rail.children[0].getBoundingClientRect().left;
 stops=Array.from({length:size+1},(_,i)=>rail.children[i].getBoundingClientRect().left-origin);
 period=stops[size];x=fraction*period;jump=null;paint()
}
function run(){
 if(frame||!visible||document.hidden||modal.open||pointer||paused&&!jump)return;
 frame=requestAnimationFrame(tick)
}
function tick(now){
 frame=0;
 const dt=last?Math.min(50,now-last):0;
 last=now;
 if(!visible||document.hidden||modal.open||pointer||paused&&!jump)return;
 if(jump){
  jump.elapsed+=dt;
  const t=Math.min(1,jump.elapsed/750);
  x=jump.start+(jump.end-jump.start)*t*t*(3-2*t);
  if(t===1)jump=null
 }else if(now>hold&&!rail.querySelector(':focus-visible')){
  x+=dt*Math.min(26,Math.max(14,innerWidth*.017))/1000
 }
 paint();run()
}
function advance(step){
 const at=jump?jump.end:x;
 const lap=Math.floor(at/period);
 const i=nearest(at-lap*period)+step;
 const target=(lap+Math.floor(i/size))*period+stops[(i+size)%size];
 if(reduced.matches){x=target;paint();return}
 jump={start:x,end:target,elapsed:0};run()
}
function playback(){
 play.classList.toggle('paused',paused);
 play.setAttribute('aria-label',paused?'Play gallery':'Pause gallery');run()
}
play.onclick=()=>{paused=!paused;playback()};
measure();
addEventListener('resize',measure);
if('ResizeObserver' in window)new ResizeObserver(measure).observe(rail);
if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{
 visible=e.isIntersecting;last=0;run()
}).observe(rail.parentElement);
document.addEventListener('visibilitychange',()=>{last=0;run()});
modal.addEventListener('close',()=>{last=0;run()});
playback();
all('#frames .controls button:not(.play)').forEach((b,i)=>b.onclick=()=>advance(i?1:-1));
rail.onfocusin=e=>{
 const i=Array.prototype.indexOf.call(rail.children,e.target);
 if(i>=0&&e.target.matches(':focus-visible')){
  jump=null;x=stops[i%size];paint()
 }
};
rail.onwheel=e=>{
 if(Math.abs(e.deltaX)<=Math.abs(e.deltaY))return;
 e.preventDefault();jump=null;x+=e.deltaX;hold=performance.now()+650;paint()
};
let dragged=false;
rail.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return;
 dragged=false;pointer={id:e.pointerId,from:e.clientX,x};jump=null
};
rail.ondragstart=e=>e.preventDefault();
rail.onpointermove=e=>{
 if(pointer?.id!==e.pointerId)return;
 const dx=e.clientX-pointer.from;
 if(!dragged&&Math.abs(dx)<6)return;
 if(!dragged)rail.setPointerCapture(e.pointerId);
 dragged=true;x=pointer.x-dx;paint()
};
for(const event of ['pointerup','pointercancel'])addEventListener(event,e=>{
 if(pointer?.id!==e.pointerId)return;
 pointer=null;last=0;run()
});
rail.addEventListener('click',e=>{if(dragged&&e.detail){e.stopPropagation();dragged=false}},true);


$('.close').onclick=()=>modal.close();modal.onclick=e=>{if(e.target===modal)modal.close()};
all('dialog .toolbar button').forEach((b,i)=>b.onclick=()=>show(idx+(i?1:-1)));
addEventListener('keydown',e=>{
 if(e.key==='Escape')toggle(false);
 if(modal.open && ['ArrowRight','ArrowLeft'].includes(e.key))show(idx+(e.key==='ArrowRight'?1:-1))
});
let start;viewer.ontouchstart=e=>start=e.touches[0].clientX;
viewer.ontouchend=e=>{let dx=e.changedTouches[0].clientX-start;if(Math.abs(dx)>45)show(idx+(dx<0?1:-1))};

/* The dot tracks the hit point. The ring follows with a short, frame-rate independent lag. */
(()=>{
 const enabled=matchMedia('(hover:hover) and (pointer:fine) and (forced-colors:none) and (prefers-reduced-motion:no-preference)');
 const root=document.documentElement;
 // A modal lives in the top layer, so it needs its own pointer.
 const cursors=all('.pointer');
 let x=0,y=0,rx=0,ry=0,lastTime=0,raf=0,seen=false,active=false,pressed=false;
 function ring(){
  const scale=pressed ? .82 : 1;
  for(const el of cursors)el.lastElementChild.style.transform='translate3d('+rx+'px,'+ry+'px,0) scale('+scale+')'
 }
 function follow(now){
  const dt=lastTime?Math.min(64,now-lastTime):16;
  lastTime=now;
  const decay=Math.exp(-dt/66);
  const distance=Math.hypot(rx-x,ry-y);
  const lag=Math.min(decay,42/Math.max(1,distance));
  rx=x+(rx-x)*lag;ry=y+(ry-y)*lag;
  if(distance<.18){rx=x;ry=y;raf=lastTime=0}
  else raf=requestAnimationFrame(follow);
  ring()
 }
 function hide(){
  root.classList.remove('tracking');
  if(raf)cancelAnimationFrame(raf);
  raf=lastTime=0;seen=pressed=false
 }
 function styleFor(target){
  active=!!target?.closest('button,a');
  const light=!!target?.closest('footer,dialog,header.dark,.rail img');
  for(const el of cursors){
   el.classList.toggle('active',active);el.classList.toggle('light',light)
  }
  ring()
 }
 function move(e){
  if(!enabled.matches||e.pointerType!=='mouse')return hide();
  x=e.clientX;y=e.clientY;
  if(!seen){rx=x;ry=y;seen=true}
  for(const el of cursors)el.firstElementChild.style.transform='translate3d('+x+'px,'+y+'px,0)';
  styleFor(e.target);root.classList.add('tracking');
  if(!raf)raf=requestAnimationFrame(follow)
 }
 document.addEventListener('pointermove',move,{passive:true});
 document.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')return hide();pressed=true;ring()});
 document.addEventListener('pointerup',()=>{pressed=false;ring()});
 document.addEventListener('pointerout',e=>{if(!e.relatedTarget)hide()});
 document.addEventListener('pointercancel',hide);
 document.addEventListener('visibilitychange',hide);
 addEventListener('blur',hide);
 addEventListener('scroll',()=>{if(seen)styleFor(document.elementFromPoint(x,y))},{passive:true});
 document.addEventListener('keydown',e=>{if(e.key==='Tab')hide()});
 enabled.addEventListener?.('change',hide)
})();

