
'use strict';

(() => {
  const sky = document.querySelector('.bird-flock');
  const cloth = document.querySelector('.flag-cloth');
  const arch = document.querySelector('.bell-frame');
  const birdsContext = sky.getContext('2d');
  const clothContext = cloth.getContext('2d');
  const flag = new Image();
  flag.src = 'assets/images/7f76c47fb9512440.webp';
  const random = (low,high) => low+Math.random()*(high-low);
  const bells = [...document.querySelectorAll('.ring-bell')].map((button,index)=>({
    button,index,angle:0,velocity:0,hover:0,tap:0,tapUntil:0,near:false,
    sound:null,lastSound:-Infinity
  }));
  const flock = Array.from({length:20},()=>({
    x:random(-175,175),y:random(-175,175),z:random(-175,175),
    vx:random(-1,1),vy:random(-1,1),vz:random(-1,1),phase:random(0,Math.PI*2)
  }));
  let aimX=0,aimY=0,frame=0,previous=0,elapsed=0,gust=0,gustTarget=0;
  const visible = new Set();

  function sizeCanvas(canvas,ctx) {
    if (!ctx) return;
    const ratio = Math.min(devicePixelRatio || 1,2);
    const w = Math.max(1,Math.round(canvas.clientWidth*ratio));
    const h = Math.max(1,Math.round(canvas.clientHeight*ratio));
    if (canvas.width!==w || canvas.height!==h) {
      canvas.width=w; canvas.height=h;
      ctx.setTransform(ratio,0,0,ratio,0,0);
    }
  }

  // The flag stays pinned to the staff. Each vertical strip changes both its
  // apparent width and its light as the fold rolls towards the free tip.
  function drawFlag(time) {
    if (!flag.naturalWidth || !clothContext) return;
    const w=cloth.clientWidth,h=cloth.clientHeight;
    const strips=Math.min(64,Math.max(22,Math.ceil(w/2)));
    const width=w*.88,height=width*.59;
    const originX=(w-width)/2,originY=(h-height)/2;
    clothContext.clearRect(0,0,w,h);
    const phase=time*3;
    const amplitude=.062+gust*.047;
    function edge(u) {
      const a=10*u+2.3*phase, b=16*u-3.1*phase, c=22*u+1.7*phase;
      const shape=.55*Math.sin(a)+.30*Math.sin(b)+.15*Math.sin(c);
      const normal=.55*Math.cos(a)+.30*Math.cos(b)+.15*Math.cos(c);
      return {
        x:originX+width*(u+u*.024*normal),
        y:originY+height*amplitude*u*(shape+Math.sin(6*u-phase)*.5),
        height:height*(1+u*.032*normal),
        light:normal*u
      };
    }
    let left=edge(0);
    for (let i=0;i<strips;i++) {
      const right=edge((i+1)/strips);
      const sw=flag.naturalWidth/strips, widthPx=right.x-left.x+.35;
      clothContext.save();
      clothContext.transform(1,(right.y-left.y)/widthPx,0,1,left.x,left.y);
      clothContext.drawImage(flag,sw*i,0,sw,flag.naturalHeight,0,0,widthPx,left.height);
      clothContext.globalCompositeOperation='source-atop';
      clothContext.fillStyle=left.light>0
        ? 'rgba(255,216,149,'+(left.light*.26)+')'
        : 'rgba(62,16,0,'+(-left.light*.36)+')';
      clothContext.fillRect(0,0,widthPx,left.height);
      clothContext.restore();
      left=right;
    }
  }

  // The reference flock steers in three dimensions. Neighbours align, separate,
  // and turn toward the pointer. Perspective makes distant birds smaller.
  function advanceFlock(dt) {
    for (const bird of flock) {
      let cx=0,cy=0,cz=0,ax=0,ay=0,az=0,sx=0,sy=0,sz=0,count=0;
      for (const other of flock) {
        const dx=bird.x-other.x,dy=bird.y-other.y,dz=bird.z-other.z;
        const distance=dx*dx+dy*dy+dz*dz;
        if (!distance || distance>=6400) continue;
        cx+=other.x;cy+=other.y;cz+=other.z;
        ax+=other.vx;ay+=other.vy;az+=other.vz;count++;
        if (distance<625) {sx+=dx/distance;sy+=dy/distance;sz+=dz/distance;}
      }
      let fx=0,fy=0,fz=0;
      if (count) {
        cx=cx/count-bird.x;cy=cy/count-bird.y;cz=cz/count-bird.z;
        const cohesion=1.2/(Math.hypot(cx,cy,cz)||1);
        const align=.5/(Math.hypot(ax,ay,az)||1);
        const separate=1.5/(Math.hypot(sx,sy,sz)||1);
        fx=cx*cohesion+ax*align+sx*separate;
        fy=cy*cohesion+ay*align+sy*separate;
        fz=cz*cohesion+az*align+sz*separate;
      }
      const dx=aimX-bird.x,dy=aimY-bird.y,dz=-bird.z;
      const attraction=.96/(Math.hypot(dx,dy,dz)||1);
      bird.vx+=(fx+dx*attraction-(Math.abs(bird.x)>220?Math.sign(bird.x)*2:0))*dt*5;
      bird.vy+=(fy+dy*attraction-(Math.abs(bird.y)>220?Math.sign(bird.y)*2:0))*dt*5;
      bird.vz+=(fz+dz*attraction-(Math.abs(bird.z)>220?Math.sign(bird.z)*2:0))*dt*5;
      const limit=3/Math.max(3,Math.hypot(bird.vx,bird.vy,bird.vz));
      bird.vx*=limit;bird.vy*=limit;bird.vz*=limit;
      bird.x+=bird.vx*dt*40;bird.y+=bird.vy*dt*40;bird.z+=bird.vz*dt*40;
    }
  }

  function drawFlock(time) {
    if (!birdsContext) return;
    const w=sky.clientWidth,h=sky.clientHeight;
    birdsContext.clearRect(0,0,w,h);
    const focal=h/(2*Math.tan(Math.PI/6));
    for (const bird of flock) {
      const perspective=focal/Math.max(65,350-bird.z);
      const x=w*.5+bird.x*perspective,y=h*.5-bird.y*perspective;
      const heading=Math.hypot(bird.vx,bird.vz)||1;
      const turn=bird.vz/heading;
      const span=(1.75+1.25*Math.abs(turn))*perspective;
      const speed=Math.hypot(bird.vx,bird.vy,bird.vz);
      const flap=Math.sin(time*speed*4+bird.phase)*1.5*perspective;
      const beak=bird.vx/heading*1.55*perspective;
      birdsContext.fillStyle=bird.z>30?'#351e19':'#675047';
      birdsContext.beginPath();
      birdsContext.moveTo(x+beak,y-.25*perspective);
      birdsContext.lineTo(x-span,y-flap);
      birdsContext.lineTo(x-beak*.7,y+perspective*.85);
      birdsContext.lineTo(x+span,y-flap);
      birdsContext.closePath();
      birdsContext.fill();
    }
  }

  function scatterPetals(bell,count) {
    if (reducedMotion.matches) return;
    const stem=bell.button.parentElement;
    for(let i=0;i<count;i++) {
      if(stem.querySelectorAll('.loose-petal').length>=9) break;
      const petal=new Image();
      petal.src='assets/images/c5ffc8f8071bf9d5.png';
      petal.alt='';
      petal.className='loose-petal';
      petal.setAttribute('aria-hidden','true');
      stem.append(petal);
      const drift=random(-31,31),fall=random(62,118),spin=random(80,230);
      const animation=petal.animate([
        {transform:'translate3d(0,0,0) rotate(0deg)',opacity:0},
        {transform:'translate3d('+drift*.4+'px,7px,0) rotate(25deg)',opacity:.9,offset:.14},
        {transform:'translate3d('+(-drift*.25)+'px,'+fall*.52+'px,0) rotate('+spin*.55+'deg) scaleX(.5)',opacity:.8,offset:.62},
        {transform:'translate3d('+drift+'px,'+fall+'px,0) rotate('+spin+'deg)',opacity:0}
      ],{duration:random(1650,2450),delay:i*85,easing:'ease-out',fill:'both'});
      animation.finished.then(()=>petal.remove(),()=>petal.remove());
    }
  }
  // The bell sound is created on the first tap (never on hover) and fails silently when audio is blocked.
  function ring(bell) {
    const now=performance.now();
    if(now-bell.lastSound<500) return;
    bell.lastSound=now;
    try {
      if(!bell.sound) { bell.sound=new Audio('assets/audio/fb2bc882557a51fb.mp3'); bell.sound.preload='auto'; }
      bell.sound.volume=bell.index===3?.75:.6;
      bell.sound.currentTime=0;
      const played=bell.sound.play();
      if(played && played.catch) played.catch(()=>{});
    } catch {}
  }
  function tapBell(bell,direction) {
    bell.tap=direction*18;bell.tapUntil=performance.now()+180;
    ring(bell);scatterPetals(bell,2);
  }
  for(const bell of bells) {
    bell.button.addEventListener('pointerdown',e=>{
      const r=bell.button.parentElement.getBoundingClientRect();
      tapBell(bell,e.clientX<r.left+r.width/2?-1:1);
    });
    bell.button.addEventListener('click',e=>{if(e.detail===0) tapBell(bell,1);});
  }
  addEventListener('pointermove',e=>{
    if(!visible.size || reducedMotion.matches || e.pointerType!=='mouse') return;
    const r=sky.getBoundingClientRect();
    if(r.width && r.height) {
      aimX=within((e.clientX-r.left)/r.width*2-1,-1,1)*200;
      aimY=within(1-(e.clientY-r.top)/r.height*2,-1,1)*200;
    }
    for(const bell of bells) {
      const rect=bell.button.parentElement.getBoundingClientRect();
      const dx=e.clientX-rect.left-rect.width*.5,dy=e.clientY-rect.top-rect.height*.55;
      const proximity=Math.max(0,1-Math.hypot(dx,dy)/57);
      bell.hover=Math.sign(dx)*18*proximity;
      bell.near=proximity>0;
    }
  },{passive:true});
  document.addEventListener('pointerout',e=>{
    if(e.relatedTarget) return;
    aimX=0;aimY=0;bells.forEach(bell=>{bell.hover=0;bell.near=false;});
  });
  // The bells come down swinging when the cover arrives.
  document.addEventListener('coverarrive',()=>{
    if(reducedMotion.matches) return;
    bells.forEach((bell,i)=>{bell.velocity+=(i%2?-1:1)*random(70,105);});
    wake();
  });
  cloth.addEventListener('pointermove',()=>{gustTarget=1;},{passive:true});
  cloth.addEventListener('pointerleave',()=>{gustTarget=0;});
  cloth.addEventListener('pointerup',()=>{gustTarget=0;});

  function tick(now) {
    frame=0;
    if(!visible.size || document.hidden)return;
    const dt=previous?within((now-previous)/1000,0,.05):1/60;
    previous=now;
    const animated = !reducedMotion.matches;
    if(animated) elapsed+=dt;
    for (const bell of bells) {
      const rest=4.5*Math.sin(elapsed*Math.PI*2/(3.9+bell.index*.31)+bell.index*1.7);
      const target=rest+(now<bell.tapUntil?bell.tap:bell.hover);
      bell.velocity+=((target-bell.angle)*40-bell.velocity*6)*dt/(bell.index===3?2:1.5);
      bell.angle=within(bell.angle+bell.velocity*dt,-18,18);
      bell.button.style.transform='rotate('+(animated?bell.angle:0)+'deg)';
    }
    if(visible.has(sky)) {
      if(animated)advanceFlock(dt);
      drawFlock(elapsed);
    }
    if(visible.has(cloth)) {
      gust+=(gustTarget-gust)*(1-Math.exp(-4*dt));
      drawFlag(elapsed);
    }
    if(animated)frame=requestAnimationFrame(tick);
  }
  function wake() {
    if(!frame && visible.size && !document.hidden) {previous=0;frame=requestAnimationFrame(tick);}
  }
  const resize=new ResizeObserver(()=>{
    sizeCanvas(sky,birdsContext);sizeCanvas(cloth,clothContext);wake();
  });
  resize.observe(sky);resize.observe(cloth);
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries) {
      if(entry.target===arch) arch.classList.toggle('arch-asleep',!entry.isIntersecting);
      if(entry.isIntersecting)visible.add(entry.target);
      else visible.delete(entry.target);
    }
    wake();
  },{rootMargin:'100px'});
  [sky,cloth,arch,bells[0].button].forEach(el=>observer.observe(el));
  document.addEventListener('visibilitychange',wake);
  reducedMotion.addEventListener('change',()=>{
    document.querySelectorAll('.loose-petal').forEach(petal=>petal.remove());
    wake();
  });
  flag.onload=wake;
})();

