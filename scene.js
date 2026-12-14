import {mountEarth} from './planet.js';

// Render the near and distant layers on the same clock to keep parallax smooth.
export function createScene(pins, cards) {
  const find=id=>document.getElementById(id);
  const planet=find('planet'), canvas=find('earth'), stars=find('stars'), toggle=find('motion');
  const ctx=stars.getContext('2d'), reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const nav=[...document.querySelectorAll('nav a')];
  const earth=mountEarth(canvas);
  const particles=Array.from({length:650},()=>[Math.random(),Math.random(),Math.random(),Math.random()*6.283]);
  const hero=find('heroCopy'), intro=find('explore'), collections=find('collections'), library=find('library');
  let width,height,ratio,old=0,time=0,rot=0,velocity=0,drag=null,px=0,py=0,x=0,y=0;
  let play=!reduced.matches,dirty=true,visible=true,queue=0,scroll=0;
  const schedule=()=>{ if(!queue && !document.hidden)queue=requestAnimationFrame(tick) };
  const invalidate=()=>{dirty=true;schedule()};
  function motion(){
    const title=play?'Pause motion':'Play motion';
    toggle.title=title; toggle.setAttribute('aria-label',title);
    toggle.querySelector('use').setAttribute('href',play?'#pause':'#play');
    document.documentElement.classList.toggle('still',!play);
    velocity=0;
    if(!play){x=y=0;cards.forEach(c=>c.style.transform='')}
    invalidate();
  }
  toggle.onclick=()=>{play=!play;motion()};
  reduced.addEventListener('change',()=>{play=!reduced.matches;motion()});
  function resize(){
    width=innerWidth;height=innerHeight;ratio=Math.min(devicePixelRatio||1,2);
    stars.width=width*ratio;stars.height=height*ratio;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    earth.resize();onScroll();
  }
  function onScroll(){
    const top=scrollY;
    scroll=Math.min(1,Math.max(0,top/intro.offsetHeight));
    visible=scroll<1;
    document.documentElement.classList.toggle('scrolled',top>30);
    const bottom=top+height>=document.documentElement.scrollHeight-4;
    const active=library.getBoundingClientRect().top<height*.36||bottom?2:
      collections.getBoundingClientRect().top<height*.36?1:0;
    nav.forEach((link,i)=>i===active?link.setAttribute('aria-current','page'):link.removeAttribute('aria-current'));
    invalidate();
  }
  function sky(){
    ctx.clearRect(0,0,width,height);
    const count=Math.min(650,Math.round(width*height/2150));
    for(let i=0;i<count;i++){
      const [u,v,z,p]=particles[i],near=z*z;
      const a=u*(width+44)-22+x*18*near;
      const b=((v*(height+60)+height+60-(play?scrollY:0)*(.014+.106*near)+y*15*near)%(height+60)+(height+60))%(height+60)-30;
      ctx.globalAlpha=(.21+.54*near)*(.73+.26*Math.sin(time*(.55+z)+p));
      ctx.fillStyle=z>.84?'#d9f7ff':'#8abcfa';
      const s=.38+near*.83;
      ctx.beginPath();ctx.arc(a,b,s,0,Math.PI*2);ctx.fill();
      if(z>.976){
        ctx.globalAlpha*=.48;
        ctx.fillRect(a-.45,b-4,.9,8);ctx.fillRect(a-3,b-.45,6,.9);
      }
    }
    ctx.globalAlpha=1;
  }
  const anchors=[[.35,.34],[.63,.27],[.52,.51],[.73,.60],[.32,.66]];
  function tick(now){
    queue=0;
    const running=play&&visible&&!document.querySelector('dialog[open]');
    if(!dirty&&now-old<29){if(running)schedule();return}
    const dt=Math.min(.07,(now-old)/1000);old=now;
    if(running){
      time+=dt;
      x+=(px-x)*(1-Math.exp(-dt*5));y+=(py-y)*(1-Math.exp(-dt*5));
      if(!drag){rot+=velocity*dt; velocity*=Math.exp(-dt*3.4)}
    }
    const s=play?scroll:0;
    if(visible||dirty){
      planet.style.translate=(x*11)+'px '+(y*7+s*intro.offsetHeight*.15)+'px';
      hero.style.translate='0 '+(s*intro.offsetHeight*.06)+'px';
      earth.update(time,s,x,y,rot);
      pins.forEach((pin,i)=>{
        const [a,b]=anchors[i];
        // Offset the indicators on shallow, foreshortened arcs as the globe turns.
        const shift=rot+s*1.67+.013*time;
        const dx=.103*Math.sin(shift+i*.24)-.103*Math.sin(i*.24);
        pin.style.left=(100*(a+dx+.018*x))+'%';
        pin.style.top=(100*(b+.036*Math.sin(shift*1.4)+.012*y))+'%';
      });
    }
    if(dirty){
      const dy=play?Math.max(-5,Math.min(5,(collections.getBoundingClientRect().top/height-.45)*11)):0;
      for(const card of cards)card.firstElementChild.style.translate='0 '+dy+'%';
    }
    sky();dirty=false;
    if(running)schedule();
  }
  // Mouse and touch use horizontal rotation. Vertical gestures still scroll on phones.
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary)return;
    drag={id:e.pointerId,last:e.clientX,t:e.timeStamp};velocity=0;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return;
    const d=(e.clientX-drag.last)*3.2/canvas.clientWidth;
    rot+=d;velocity=Math.max(-3,Math.min(3,d*1000/Math.max(16,e.timeStamp-drag.t)));
    drag.last=e.clientX;drag.t=e.timeStamp;invalidate();
  });
  canvas.onlostpointercapture=e=>{
    if(!play||!drag||e.timeStamp-drag.t>100)velocity=0;
    drag=null;invalidate();
  };
  canvas.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();rot+=e.key==='ArrowRight'?.32:-.32;velocity=0;invalidate();
  };
  for(const card of cards){
    card.onpointermove=e=>{
      if(!play||e.pointerType!=='mouse')return;
      const r=card.getBoundingClientRect(),a=(e.clientX-r.left)/r.width-.5,b=(e.clientY-r.top)/r.height-.5;
      card.style.transform='translateY(-6px) rotateY('+a*13+'deg) rotateX('+(-b*12)+'deg)';
      card.firstElementChild.style.transform='scale(1.07) translate('+(-a*6)+'%,'+(-b*5)+'%)';
    };
    card.onpointerleave=()=>{card.style.transform='';card.firstElementChild.style.transform=''};
  }
  addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){px=2*e.clientX/width-1;py=2*e.clientY/height-1}});
  addEventListener('resize',resize);
  addEventListener('scroll',onScroll,{passive:true});
  document.addEventListener('visibilitychange',invalidate);
  document.querySelectorAll('dialog').forEach(dialog=>dialog.addEventListener('close',invalidate));
  new ResizeObserver(onScroll).observe(document.body);
  motion();resize();
}
