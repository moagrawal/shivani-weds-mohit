/* ─────────────────────────────────────────────────────────────────────────
   Auto-scroll — once an invitation has been opened it glides down by itself,
   at a pace people can read, with a small round button in the design's own
   colours that shows it and pauses it.

     <script src="/_auto/v1/auto.js" defer
             data-ready="html.is-open"     a selector that only matches once the invitation is open
             data-delay="3000"             wait this long after that (ms), for the opening to settle
             data-rate="15"                seconds per screen height
             data-bg="#4a0e18"             the button's disc
             data-ring="#e2c58a"           its ring, arrows and lettering
             data-pos="bl"                 corner: bl, br, tl, tr
             data-x="14" data-y="14"       distance from that corner (px)
             data-block=".sheet:not([hidden])"   while this matches anything, it waits
             data-scroller="#pages"        when the page scrolls inside an element instead of the window
             data-z="60"></script>

   How it moves: every step is a whole screen pixel taken on a steady beat of frames, so the glide is even rather
   than a pixel here and two there. While a finger rests on the page, the mouse wheel turns or a key is pressed it
   stays put; a few seconds after the guest lets go it moves off again softly and gathers pace. The button pauses it
   for good until tapped again; its ring fills with the guest's progress through the invitation. It waits while a
   sheet or picture viewer is open, while something is being typed and while the tab is hidden, and it ends at the
   foot of the page. ?noauto in the address turns it off. One file for every invitation.
   ───────────────────────────────────────────────────────────────────────── */
(function () {
  var me = document.currentScript;
  if (!me || window.__invAuto) return;
  window.__invAuto = true;
  if (/[?&]noauto\b/.test(location.search)) return;
  var d = me.dataset;
  var RATE = +d.rate || 15, DELAY = d.delay != null ? +d.delay : 3000, IDLE = +d.idle || 3600;
  var READY = d.ready || '', BLOCK = d.block || '', POS = d.pos || 'bl';
  var X = d.x != null ? +d.x : 14, Y = d.y != null ? +d.y : 14, Z = d.z || 60;
  var BG = d.bg || '#2a2420', RING = d.ring || '#e7cf9a';
  var R = 20, C = 2 * Math.PI * R;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var el = null;
  function scroller() {
    if (d.scroller) { el = el && el.isConnected ? el : document.querySelector(d.scroller); if (el) return el; }
    return null;
  }
  function getY() { var s = scroller(); return s ? s.scrollTop : (window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0); }
  function view() { var s = scroller(); return s ? s.clientHeight : window.innerHeight; }
  function max() {
    var s = scroller();
    if (s) return s.scrollHeight - s.clientHeight;
    var de = document.documentElement, b = document.body;
    return Math.max(de.scrollHeight, b ? b.scrollHeight : 0) - window.innerHeight;
  }
  function setY(y) {
    var s = scroller();
    if (s) { try { s.scrollTo({ top: y, behavior: 'instant' }); } catch (e) { s.scrollTop = y; } return; }
    try { window.scrollTo({ top: y, left: 0, behavior: 'instant' }); } catch (e) { window.scrollTo(0, y); }
  }

  var css =
    '.inv-auto{position:fixed;z-index:' + Z + ';width:44px;height:44px;padding:0;margin:0;border:0;border-radius:50%;' +
    'background:' + BG + ';color:' + RING + ';cursor:pointer;display:grid;place-items:center;' +
    '-webkit-tap-highlight-color:transparent;touch-action:manipulation;box-shadow:0 4px 14px rgba(0,0,0,.28),inset 0 0 0 1px rgba(255,255,255,.06);' +
    'opacity:0;visibility:hidden;transform:translateY(10px) scale(.9);transition:opacity .6s ease,transform .6s cubic-bezier(.2,.8,.2,1),visibility 0s .6s;' +
    (POS.charAt(0) === 't' ? 'top:calc(' + Y + 'px + env(safe-area-inset-top,0px));' : 'bottom:calc(' + Y + 'px + env(safe-area-inset-bottom,0px));') +
    (POS.charAt(1) === 'r' ? 'right:calc(' + X + 'px + env(safe-area-inset-right,0px));' : 'left:calc(' + X + 'px + env(safe-area-inset-left,0px));') + '}' +
    '.inv-auto.is-shown{opacity:.94;visibility:visible;transform:none;transition:opacity .6s ease,transform .6s cubic-bezier(.2,.8,.2,1),visibility 0s}' +
    '.inv-auto.is-end{opacity:0;visibility:hidden;pointer-events:none;transition:opacity .6s ease,visibility 0s .6s}' +
    '.inv-auto:focus-visible{outline:2px solid ' + RING + ';outline-offset:3px}' +
    '.inv-auto svg{position:absolute;inset:0;width:100%;height:100%;display:block;fill:none;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}' +
    '.inv-auto .ia-ring{transform:rotate(-90deg)}' +
    '.inv-auto .ia-track{stroke-width:1.2;opacity:.26}' +
    '.inv-auto .ia-fill{stroke-width:2;transition:stroke-dashoffset .3s linear}' +
    '.inv-auto .ia-go,.inv-auto .ia-wait,.inv-auto .ia-play{inset:11px;width:22px;height:22px;stroke-width:1.7;transition:opacity .35s ease}' +
    '.inv-auto .ia-wait,.inv-auto .ia-play{opacity:0}' +
    '.inv-auto .ia-go{opacity:0}' +
    '.inv-auto.is-gliding .ia-go{opacity:1}' +
    '.inv-auto.is-gliding .ia-go path{animation:ia-drift 1.8s ease-in-out infinite}' +
    '.inv-auto.is-gliding .ia-go path+path{animation-delay:.22s}' +
    '.inv-auto.is-held .ia-wait{opacity:1}' +
    '.inv-auto.is-off .ia-play{opacity:1}' +
    '.inv-auto .ia-tip{position:absolute;top:50%;white-space:nowrap;padding:6px 11px 5px;border-radius:999px;background:' + BG + ';color:' + RING + ';' +
    'font:600 9.5px/1 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;letter-spacing:.18em;text-transform:uppercase;' +
    'box-shadow:0 3px 10px rgba(0,0,0,.22);opacity:0;pointer-events:none;transition:opacity .5s ease,transform .5s ease;' +
    (POS.charAt(1) === 'r' ? 'right:calc(100% + 9px);transform:translate(6px,-50%)' : 'left:calc(100% + 9px);transform:translate(-6px,-50%)') + '}' +
    '.inv-auto.is-tip .ia-tip{opacity:1;transform:translate(0,-50%)}' +
    '@keyframes ia-drift{0%{transform:translateY(-2.5px);opacity:0}35%{opacity:1}70%{opacity:1}100%{transform:translateY(2.5px);opacity:0}}' +
    '@media (prefers-reduced-motion:reduce){.inv-auto.is-gliding .ia-go path{animation:none}}' +
    '@media print{.inv-auto{display:none}}';

  var btn, fill, tip;
  function build() {
    var st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);
    btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'inv-auto';
    btn.innerHTML =
      '<svg class="ia-ring" viewBox="0 0 48 48" aria-hidden="true"><circle class="ia-track" cx="24" cy="24" r="' + R + '"/>' +
      '<circle class="ia-fill" cx="24" cy="24" r="' + R + '" stroke-dasharray="' + C.toFixed(2) + '" stroke-dashoffset="' + C.toFixed(2) + '"/></svg>' +
      '<svg class="ia-go" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 6.5l5 5 5-5"/><path d="M7 12.5l5 5 5-5"/></svg>' +
      '<svg class="ia-wait" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.2 7v10M14.8 7v10"/></svg>' +
      '<svg class="ia-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6.8l8 5.2-8 5.2z"/></svg>' +
      '<span class="ia-tip" aria-hidden="true">Auto-scroll</span>';
    document.body.appendChild(btn);
    fill = btn.querySelector('.ia-fill');
    tip = btn.querySelector('.ia-tip');
    btn.addEventListener('click', function () {
      if (off) { off = false; holdUntil = 0; ramp = 0; pos = getY(); }
      else off = true;
      say(off ? 'Paused' : 'Auto-scroll');
      paint();
    });
  }
  var tipTimer = 0;
  function say(t, ms) {
    tip.textContent = t;
    btn.classList.add('is-tip');
    clearTimeout(tipTimer);
    tipTimer = setTimeout(function () { btn.classList.remove('is-tip'); }, ms || 1800);
  }

  var running = false, off = reduce, touching = false, holdUntil = 0, pos = 0, ramp = 0;
  var last = 0, frames = [], beat = 0, lastPaint = '';

  function blocked() {
    if (document.hidden) return true;
    var a = document.activeElement;
    if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return true;
    if (BLOCK) { try { if (document.querySelector(BLOCK)) return true; } catch (e) {} }
    if (READY) { try { if (!document.querySelector(READY)) return true; } catch (e) {} }
    return false;
  }
  function paint() {
    if (!btn) return;
    var m = max(), y = getY(), now = performance.now();
    var atEnd = m > 0 && y >= m - 2;
    var held = !off && (touching || now < holdUntil || blocked());
    var state = (off ? 'o' : held ? 'h' : 'g') + (atEnd ? 'e' : '');
    var p = m > 0 ? Math.max(0, Math.min(1, y / m)) : 0;
    fill.setAttribute('stroke-dashoffset', (C * (1 - p)).toFixed(2));
    if (state === lastPaint) return;
    lastPaint = state;
    btn.classList.toggle('is-off', off);
    btn.classList.toggle('is-held', held);
    btn.classList.toggle('is-gliding', !off && !held);
    btn.classList.toggle('is-end', atEnd);
    btn.setAttribute('aria-label', off ? 'Start auto-scroll' : 'Pause auto-scroll');
    btn.setAttribute('aria-pressed', off ? 'false' : 'true');
  }

  function tick(now) {
    requestAnimationFrame(tick);
    var dt = last ? now - last : 16.7;
    last = now;
    if (dt > 0 && dt < 1500) { frames.push(dt); if (frames.length > 24) frames.shift(); }
    paint();
    if (!running || off || touching || now < holdUntil || blocked()) { ramp = 0; beat = 0; return; }
    var m = max();
    if (m <= 0) return;
    var y = getY();
    if (Math.abs(y - pos) > 2.5) pos = y;                 /* the guest (or a menu jump) moved the page: carry on from there */
    if (pos >= m - 1) return;
    /* the steady beat: whole screen pixels, on a fixed count of frames */
    var sorted = frames.slice().sort(function (a, b) { return a - b; });
    var frame = sorted.length ? sorted[sorted.length >> 1] : 16.7;
    var unit = 1 / (window.devicePixelRatio || 1);        /* one screen pixel, in page units */
    ramp = Math.min(1, ramp + dt / 1400);
    var ease = 0.25 + 0.75 * ramp * ramp * (3 - 2 * ramp);
    var perFrame = (view() / RATE) * (frame / 1000) / unit * ease;   /* screen pixels per frame */
    var step = 0;
    if (perFrame >= 1) step = Math.round(perFrame);
    else { beat++; var every = Math.max(1, Math.round(1 / perFrame)); if (beat >= every) { beat = 0; step = 1; } }
    if (!step) return;
    pos = Math.min(m, pos + step * unit);
    setY(pos);
  }

  function hold(ms) { holdUntil = Math.max(holdUntil, performance.now() + (ms || IDLE)); }
  function onTouchStart(e) { if (btn && btn.contains(e.target)) return; touching = true; }
  function onTouchEnd() { touching = false; hold(); }
  function onNudge(e) { if (btn && e.target && btn.contains(e.target)) return; hold(); }

  function start() {
    build();
    window.addEventListener('touchstart', onTouchStart, { passive: true, capture: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true, capture: true });
    window.addEventListener('touchcancel', onTouchEnd, { passive: true, capture: true });
    ['wheel', 'mousedown', 'keydown'].forEach(function (t) { window.addEventListener(t, onNudge, { passive: true, capture: true }); });
    requestAnimationFrame(function () {
      btn.classList.add('is-shown');
      say(off ? 'Tap for auto-scroll' : 'Auto-scroll', 3600);
    });
    setTimeout(function () { pos = getY(); running = true; }, 600);
    requestAnimationFrame(tick);
  }

  /* wait for the invitation to be opened, and for its opening to settle */
  function isReady() {
    if (!document.body) return false;
    if (READY) { try { if (!document.querySelector(READY)) return false; } catch (e) { return false; } }
    return max() > view() * 0.4;
  }
  var seen = 0;
  var poll = setInterval(function () {
    if (!isReady()) { seen = 0; return; }
    if (++seen < 2) return;
    clearInterval(poll);
    setTimeout(start, DELAY);
  }, 250);
})();
