'use strict';
const within = (number, minimum=0, maximum=1) => Math.min(maximum, Math.max(minimum, number));
const shell = document.querySelector('.invitation');
const scaler = document.querySelector('.design-scaler');
const page = document.querySelector('.design-page');
const root = document.documentElement;
const all = selector => [...document.querySelectorAll(selector)];
const openingAnimations = new Set();
let openingArtReady = false;
let openingPlayed = false;

// The cover's entrance. The scene settles while the doors swing; the arch, bells and names arrive
// once the camera is through the doorway (arrive = milliseconds from now).
let arrivalTimer = 0, settleTimer = 0;
function startOpening(arrive = 0) {
  root.classList.add('opening-running');
  if (reducedMotion.matches) return;
  clearTimeout(arrivalTimer);
  for (const animation of openingAnimations) animation.cancel();
  openingAnimations.clear();
  root.classList.remove('opening-replay');
  root.style.setProperty('--arrive', Math.round(arrive) + 'ms');
  // Commit the class removal before restarting the CSS letter animations.
  void getComputedStyle(document.querySelector('.name-letter')).animationName;
  root.classList.add('opening-replay');
  openingPlayed = true;
  const now=document.timeline.currentTime;
  for (const [selector,settings] of Object.entries(entranceSettings)) {
    const layer=document.querySelector('.'+selector);
    if (!layer || !layer.animate || window.scrollY>100) continue;
    const displacement=springSamples[settings.bounce || 0];
    const from=settings.from, center=layer.matches('.flag,.sun')?'translateX(-50%) ':'';
    const frames=displacement.map(progress=>({
      transform:center+'translate('+((from.x||0)*(1-progress)).toFixed(2)+'px,'+((from.y||0)*(1-progress)).toFixed(2)+'px) scale('+(1+((from.scale??1)-1)*(1-progress)).toFixed(4)+')',
      opacity:within(1+((from.opacity??1)-1)*(1-Math.min(1,progress*1.6)))
    }));
    const delay=1000*settings.delay+(settings.group==='arrival'?arrive:0);
    const animation=layer.animate(frames,{duration:1000*settings.duration,delay,fill:'backwards'});
    if(now!==null) animation.startTime=now;
    openingAnimations.add(animation);
    animation.finished.catch(()=>{}).finally(()=>openingAnimations.delete(animation));
  }
  // The bells arrive swinging (effects.js gives them the push).
  arrivalTimer = setTimeout(() => document.dispatchEvent(new Event('coverarrive')), arrive + 380);
  root.classList.remove('opening-settled');
  clearTimeout(settleTimer);
  settleTimer = setTimeout(() => root.classList.add('opening-settled'), Math.max(arrive, 0) + 4600);
}
function clearOpening() {
  clearTimeout(arrivalTimer);
  for (const animation of openingAnimations) animation.cancel();
  openingAnimations.clear();
  root.classList.remove('opening-replay','opening-running');
}
function startOpeningWhenVisible() {
  if (!openingArtReady || document.hidden) return;
  document.removeEventListener('visibilitychange', startOpeningWhenVisible);
  if (!openingPlayed) startOpening();
}
// The doors start to swing: the cover behind them comes alive, so it is complete once fully revealed.
document.addEventListener('templegateopening', event => {
  openingPlayed = false;
  const detail = event.detail || {};
  if (detail.instant) { root.classList.add('opening-running'); openingPlayed = true; return; }
  if (document.hidden) { document.addEventListener('visibilitychange', startOpeningWhenVisible); return; }
  startOpening(detail.arrive || 0);
});
document.addEventListener('templegateopen', startOpeningWhenVisible);
document.addEventListener('templegateclosed', clearOpening);
const controls = document.querySelector('.motion-controls');
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) {
    root.classList.remove('opening-replay');
    for (const animation of openingAnimations) animation.cancel();
  }
});
const openingArt = all('.temple img,.bell-frame img,.ring-bell img');
Promise.race([
  Promise.allSettled([document.fonts.ready,...openingArt.map(image=>image.decode())]),
  new Promise(resolve=>setTimeout(resolve,950))
]).then(()=>{ openingArtReady = true; });

// Layout-space positions, independent of the moving elements' painted bounds.
// Elements inside the scaled design page are measured in design pixels and multiplied by the scale;
// elements in the flowing sections below it are measured in real pixels.
function layoutTopWithin(el, boundary) {
  let top=0;
  while (el && el!==boundary) { top+=el.offsetTop; el=el.offsetParent; }
  return top;
}
const tracks=[];
const revealGroups = new Map();
const neutral={translate:'0px 0px',rotate:'0deg',scale:'1',opacity:1};
function pose(x,y,angle,scale,opacity) {
  return {translate:x+'px '+y+'px',rotate:angle+'deg',scale:String(scale),opacity};
}
function addTrack(el,frames,{anchor=el,mode='background'}={}) {
  if (!el || !el.animate) return;
  const animation=el.animate(frames,{duration:1000,fill:'both',easing:'linear'});
  animation.pause();
  animation.currentTime=0;
  tracks.push({anchor,mode,animation,last:-1,top:0,height:1});
}
// One-time reveals: a piece waits unseen (class rv, see refine.css) and rises into place when its
// anchor scrolls into view. With motion paused the classes do nothing and everything is simply there.
const revealObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    revealObserver.unobserve(entry.target);
    for (const element of revealGroups.get(entry.target) || []) {
      element.classList.add('rv-in');
      element.addEventListener('transitionend', e => { if (e.target === element && e.propertyName === 'translate') element.classList.add('rv-done'); });
    }
    revealGroups.delete(entry.target);
  }
}, {rootMargin: '0px 0px -9% 0px', threshold: 0.04});
function reveal(element, {anchor = element, delay = 0, x = 0, y = 26, rotate = 0, scale = 1, opacity = 0, duration = 1050} = {}) {
  if (!element || element.classList.contains('rv')) return;
  element.classList.add('rv');
  const set = (name, value) => element.style.setProperty(name, value);
  set('--rv-delay', delay + 'ms'); set('--rv-d', duration + 'ms');
  set('--rv-x', x + 'px'); set('--rv-y', y + 'px'); set('--rv-r', rotate + 'deg');
  set('--rv-s', String(scale)); set('--rv-o', String(opacity));
  if (!revealGroups.has(anchor)) { revealGroups.set(anchor, []); revealObserver.observe(anchor); }
  revealGroups.get(anchor).push(element);
}
// The original design's reveals (sections 1–2): the family card's lines rise in turn with the two names coming
// in from either side, headings lift and straighten, and the ceremony cards swing in from alternate sides
// with their lines following. Each piece waits unseen until it is reached, so nothing jumps on screen.
function makeReveals() {
  all('.god-details > *, .family-details > *').forEach((el, i) => {
    const name = el.matches('.groom-name,.bride-name');
    reveal(el, {x: name ? (i % 2 ? 28 : -28) : 0, y: name ? 36 : 28, scale: name ? .94 : 1, opacity: .25, delay: Math.min(i * 55, 330), duration: 780});
  });
  all('.timeline-heading,.meet-couple-heading,.elephant-photo .heading').forEach(el =>
    reveal(el, {y: 50, rotate: -2, scale: .91, opacity: .2, duration: 820}));
  all('.timeline-subtext,.photo-gallery-text p,.story-copy').forEach(el =>
    reveal(el, {y: 30, scale: .98, opacity: .25, duration: 780}));
  all('.all-events > *').forEach((card, i) => {
    const side = i % 2 ? 1 : -1;
    reveal(card, {x: 52 * side, y: 64, rotate: 7 * side, scale: .88, opacity: .25, duration: 950});
    [...card.querySelectorAll('[role="heading"],[class$="-details"] > div')].forEach((part, n) =>
      reveal(part, {anchor: card, y: 20, opacity: .2, delay: 160 + n * 80, duration: 780}));
  });
  all('.lotus-icon-event,.top-design-image,.bottom-design-image,.countdown-divider').forEach(el =>
    reveal(el, {y: 28, rotate: -6, scale: .78, opacity: .3, duration: 780}));
  // Venue and RSVP (kept as they are).
  all('.map-heading').forEach(el => reveal(el, {y: 30}));
  all('.couple-photo-venue-background').forEach(el => reveal(el, {y: 34, scale: 0.985}));
  all('.map-panel,.address-panel,.rsvp-form form,.share-row').forEach(el => reveal(el, {y: 30}));
  // Countdown: the date, then the four tiles rising one after another.
  all('.elephant-photo .timer-date,.timer-message').forEach(el => reveal(el, {y: 22, delay: 120}));
  const timer = document.querySelector('.countdown-timer');
  all('.countdown-timer > [data-unit]').forEach((el, i) => reveal(el, {anchor: timer, y: 30, scale: .86, delay: 120 + i * 95, duration: 900}));
  // The sign-off: "With love" is written in, the names rise, then the note.
  const closing = document.querySelector('.closing');
  if (closing) [...closing.children].forEach((el, i) => reveal(el, {anchor: closing, y: el.matches('.closing-names') ? 30 : 18, scale: el.matches('.closing-names') ? .94 : 1, delay: 120 + i * 160, duration: 1000}));
  all('.credit').forEach(el => reveal(el, {anchor: closing && closing.lastElementChild || el, y: 10, delay: 900, duration: 1200}));
}
const story=document.querySelector('.story-copy');
const words=[...story.children];
const wheel=document.querySelector('.gallery-wheel');
const stage=document.querySelector('.gallery-stage');
const cue=document.querySelector('.scroll-cue');
const flow=document.querySelector('.flow-section');
// Scroll-linked motion: the cover falls away in layers as the guest scrolls on, and pictures inside
// their frames drift a little. Everything here reverses when scrolling back.
function makeTracks() {
  tracks.forEach(track=>track.animation.cancel());
  tracks.length=0;
  if(reducedMotion.matches) return;
  for (const [selector,x,y,sz,opacity,angle] of [
    // The names part as the guest scrolls on (the original design): Akash up-left, Drashti up-right.
    ['.groom',-38,-38,.94,.95,-3],['.joining-text',0,-29,.96,.96,0],['.bride',38,-38,.94,.95,3],
    // Only the sky layers drift. The temple artwork runs on down behind the family card to the peacock
    // bridge, so it (and the flag on it) scrolls exactly with the page and always meets the bridge.
    ['.mountain',0,92,1.08,1],['.sun',-18,112,1.14,1],
    ['.cloud',34,66,1.09,.92],['.birds',-18,76,1.04,1],
    ['.bell-frame',0,-20,1.08,1]
  ]) { const el=document.querySelector(selector); if(el) addTrack(el,[neutral,pose(x,y,angle||0,sz,opacity)],{mode:'hero'}); }
  all('.main-couple-photo img,.elephant-art img').forEach(el=>{
    const anchor=el.closest('.main-couple-photo,.elephant-photo');
    if(anchor) addTrack(el,[pose(0,10,0,1.045,1),pose(0,-6,0,1.045,1)],{mode:'background',anchor});
  });
}
let scale=1,viewHeight=0,scrollLimit=0,storyTop=0,galleryTop=0,galleryHeight=0,flowTop=Infinity;
let queued=false,dirty=true,wordCount=-1;
function topOf(el) {
  if (page.contains(el)) return scaler.offsetTop+layoutTopWithin(shell,document.body)+layoutTopWithin(el,page)*scale;
  return layoutTopWithin(el,document.body);
}
function heightOf(el) { return el.offsetHeight*(page.contains(el)?scale:1); }
function measure() {
  const width=shell.clientWidth, designWidth=page.offsetWidth;
  const height=document.documentElement.clientHeight;
  // A collapsed viewport (hidden tab, pane being resized) must not poison the layout.
  if(!width || !designWidth || !height) { dirty=true; return; }
  scale=width/designWidth;
  page.style.transform='scale('+scale+')';
  scaler.style.height=Math.ceil(page.offsetHeight*scale)+'px';
  viewHeight=height;
  scrollLimit=Math.max(0,document.documentElement.scrollHeight-viewHeight);
  storyTop=topOf(story);
  galleryTop=topOf(stage);
  galleryHeight=heightOf(stage);
  flowTop=flow?layoutTopWithin(flow,document.body):Infinity;
  for(const track of tracks){
    track.top=topOf(track.anchor);
    track.height=Math.max(1,heightOf(track.anchor));
  }
  dirty=false;
}
function progressAt(track,y) {
  if(track.mode==='hero') return within(y/Math.max(230,Math.min(viewHeight*.63,490*scale)));
  return within((y+viewHeight-track.top)/(viewHeight+track.height));
}
function render() {
  queued=false;
  if(dirty) measure();
  if(dirty) return;
  const y=within(window.scrollY,0,scrollLimit);
  for(const track of tracks){
    const time=Math.round(progressAt(track,y)*1000);
    if(Number.isFinite(time) && time!==track.last){ track.animation.currentTime=time; track.last=time; }
  }
  cue.style.opacity=String(1-within(y/95));
  cue.style.visibility=y>=95?'hidden':'visible';
  const galleryProgress=within((y+viewHeight*.94-galleryTop)/(viewHeight*.74+galleryHeight));
  wheel.style.transform='rotate('+((reducedMotion.matches?0:(galleryProgress-.5)*96))+'deg)';
  const storyProgress=within((y+viewHeight*.93-storyTop)/(viewHeight*.38+story.offsetHeight*scale));
  const next=Math.floor(storyProgress*words.length);
  if(next!==wordCount) {
    const lo=wordCount<0?0:Math.min(wordCount,next),hi=wordCount<0?words.length:Math.max(wordCount,next);
    for(let i=lo;i<hi;i++) words[i].style.color=i<next?'#5f250f':'#8b5035';
    wordCount=next;
  }
}
function schedule(){if(!queued){queued=true;requestAnimationFrame(render);}}
function resize(){dirty=true;schedule();}
makeReveals();
makeTracks();
render();
const sizes=new ResizeObserver(resize);
sizes.observe(page); sizes.observe(shell);
document.fonts.ready.then(resize);
window.addEventListener('resize',resize,{passive:true});
window.addEventListener('orientationchange',resize);
window.addEventListener('scroll',schedule,{passive:true});
window.addEventListener('pageshow',resize);
document.addEventListener('visibilitychange',()=>{ if(!document.hidden) resize(); });
document.addEventListener('templegateopen',resize);
reducedMotion.addEventListener('change',()=>{makeTracks();resize();});
