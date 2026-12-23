'use strict';

/* The temple entrance, one continuous shot:
 *   closed  → unlocking (the lotus lock turns once and settles, gold dust lifts, light gathers at the seam)
 *           → opening   (both leaves swing inward on their outer hinges, daylight pours out and clears,
 *                        and the camera walks through the doorway into the live cover behind it)
 *           → open.
 * Replay entrance puts everything back to closed.
 * Events on document:
 *   templegateopening  detail.arrive = ms until the camera is through the doorway (the cover's names begin then)
 *   templegateopen     the invitation is fully revealed (detail.replay, detail.instant)
 *   templegateclosed   reset to the closed doors */
(() => {
  const gate = document.querySelector('.temple-gate');
  const content = document.getElementById('invitation-content');
  if (!gate || !content) return;
  const root = document.documentElement;
  const trigger = gate.querySelector('.gate-trigger');
  const invitation = content.querySelector('.invitation');
  const camera = gate.querySelector('.gate-camera');
  const stage = gate.querySelector('.gate-stage');
  const leaves = [...gate.querySelectorAll('.gate-leaf')];
  const lotus = gate.querySelector('.lotus-flower');
  const halo = gate.querySelector('.lotus-halo');
  const light = gate.querySelector('.gate-light');
  const seam = gate.querySelector('.gate-seam');
  const bloom = gate.querySelector('.gate-bloom');
  const floorLight = gate.querySelector('.gate-floor-light');
  const motes = gate.querySelector('.gate-motes');
  const status = gate.querySelector('.gate-status');
  const theme = document.querySelector('meta[name="theme-color"]');
  const pageTheme = theme ? theme.content : '';
  const prefersReduced = matchMedia('(prefers-reduced-motion: reduce)');

  // The doorway opening inside the frame artwork, as fractions of the stage.
  const DOOR = {left: 0.175345, width: 0.64931, top: 0.169258, height: 0.678828};
  const TURN = 1500;          // the lotus lock turns
  const SWING_AT = 1640;      // the leaves start to move
  const SWING = 2350;         // one leaf's swing
  const THROUGH = 4550;       // the camera has passed the doorway; the gate is gone
  const OPEN_ANGLE = 84;
  const Z_CREEP = 1.03, Z_END = 3.1;

  const running = new Set();  // live animations, cancelled on reset
  const timers = new Set();   // pending timeouts, cleared on reset
  let state = 'closed';
  let openedOnce = false;

  const decode = image => (image.decode ? image.decode() : Promise.resolve()).catch(() => {});
  const settle = (promise, ms) => Promise.race([promise, new Promise(resolve => { const t = setTimeout(resolve, ms); timers.add(t); })]);
  const artworkReady = Promise.all([...gate.querySelectorAll('img')].map(decode));
  const coverReady = Promise.all([
    document.fonts.ready.catch(() => {}),
    ...[...invitation.querySelectorAll('.sky-clound-sun-bird-bell img, .temple-background img')].map(decode)
  ]);

  function track(animation) {
    running.add(animation);
    animation.finished.catch(() => {}).finally(() => running.delete(animation));
    return animation;
  }
  function later(ms, task) {
    const t = setTimeout(() => { timers.delete(t); task(); }, ms);
    timers.add(t);
  }
  function setTheme(color) { if (theme && color) theme.content = color; }

  function lock() {
    history.scrollRestoration = 'manual';
    root.classList.add('temple-gate-locked');
    window.scrollTo({top: 0, behavior: 'instant'});
    content.inert = true;
    gate.hidden = false;
    setTheme('#160a04');
  }
  function reveal(instant) {
    state = 'open';
    const replay = openedOnce;
    openedOnce = true;
    gate.hidden = true;
    delete gate.dataset.phase;
    content.style.removeProperty('transform');
    content.style.removeProperty('transform-origin');
    root.classList.remove('temple-gate-locked');
    content.inert = false;
    window.scrollTo({top: 0, behavior: 'instant'});
    invitation.focus({preventScroll: true});
    setTheme(pageTheme);
    if (status) status.textContent = 'Invitation opened';
    document.dispatchEvent(new CustomEvent('templegateopen', {detail: {replay, instant: Boolean(instant)}}));
  }

  // Where the doorway is on screen, and how small the cover must start to sit wholly behind it.
  function geometry() {
    const box = stage.getBoundingClientRect();
    const column = invitation.getBoundingClientRect();
    const view = {width: root.clientWidth, height: root.clientHeight};
    if (!box.width || !column.width || !view.height) return null;
    const door = {
      left: box.left + box.width * DOOR.left, width: box.width * DOOR.width,
      top: box.top + box.height * DOOR.top, height: box.height * DOOR.height
    };
    const pivot = {x: door.left + door.width / 2, y: door.top + door.height * 0.5};
    const fit = Math.max(
      (door.width / 2) / Math.max(1, pivot.x - column.left),
      (door.width / 2) / Math.max(1, column.right - pivot.x),
      (pivot.y - door.top) / Math.max(1, pivot.y),
      (door.top + door.height - pivot.y) / Math.max(1, view.height - pivot.y)
    );
    return {pivot, start: Math.min(1, fit * 1.035)};
  }

  // The push-in. A slow creep while the lock turns, then the camera accelerates through the doorway.
  const easeInOut = x => 0.5 - Math.cos(Math.PI * x) / 2;
  function zoomAt(t) {
    if (t <= SWING_AT) return 1 + (Z_CREEP - 1) * easeInOut(t / SWING_AT);
    const u = Math.min(1, (t - SWING_AT) / (THROUGH - SWING_AT));
    return Z_CREEP + (Z_END - Z_CREEP) * Math.pow(u, 2.6);
  }
  // The cover travels with the doorway until it fills the screen, then eases to rest (a soft minimum with 1).
  const coverScale = (start, zoom) => -Math.log(Math.exp(-46 * start * zoom) + Math.exp(-46)) / 46;

  function dust(count) {
    motes.replaceChildren();
    for (let i = 0; i < count; i++) {
      const mote = document.createElement('i');
      const angle = Math.random() * Math.PI * 2, reach = 5 + Math.random() * 13;
      const size = 2.5 + Math.random() * 4.5;
      mote.style.setProperty('--d', size.toFixed(1) + 'px');
      mote.style.left = (50 + Math.cos(angle) * reach * 0.5).toFixed(2) + '%';
      mote.style.top = (46.2 + Math.sin(angle) * reach * 0.3).toFixed(2) + '%';
      motes.append(mote);
      const dx = Math.cos(angle) * (24 + Math.random() * 70), rise = 40 + Math.random() * 150;
      track(mote.animate([
        {transform: 'translate3d(0,0,0) scale(.3)', opacity: 0},
        {transform: 'translate3d(' + (dx * 0.35).toFixed(1) + 'px,' + (-rise * 0.25).toFixed(1) + 'px,0) scale(1)', opacity: 0.95, offset: 0.18},
        {transform: 'translate3d(' + (dx * 0.8).toFixed(1) + 'px,' + (-rise * 0.7).toFixed(1) + 'px,0) scale(.85)', opacity: 0.7, offset: 0.62},
        {transform: 'translate3d(' + dx.toFixed(1) + 'px,' + (-rise).toFixed(1) + 'px,0) scale(.4)', opacity: 0}
      ], {duration: 1700 + Math.random() * 1500, delay: TURN * 0.55 + Math.random() * 1250, easing: 'cubic-bezier(.2,.6,.3,1)', fill: 'both'}));
    }
  }

  async function open() {
    if (state !== 'closed') return;
    state = 'unlocking';
    trigger.setAttribute('aria-disabled', 'true');
    if (status) status.textContent = 'Opening the temple doors';
    window.scrollTo({top: 0, behavior: 'instant'});
    const instant = prefersReduced.matches || !gate.animate || !stage.animate;
    try {
      if (instant) { document.dispatchEvent(new CustomEvent('templegateopening', {detail: {arrive: 0, instant: true}})); return; }
      await settle(Promise.all([artworkReady, coverReady]), 4000);
      if (state !== 'unlocking') return;
      const shot = geometry();
      if (!shot) return;

      // Camera and cover keyframes, sampled from the same curve so they never drift apart.
      const origin = shot.pivot.x.toFixed(2) + 'px ' + shot.pivot.y.toFixed(2) + 'px';
      camera.style.transformOrigin = origin;
      content.style.transformOrigin = origin;
      content.style.transform = 'scale(' + shot.start.toFixed(5) + ')';
      const steps = 72, cameraFrames = [], coverFrames = [];
      let arrive = THROUGH - SWING_AT;
      for (let i = 0; i <= steps; i++) {
        const t = THROUGH * i / steps, zoom = zoomAt(t), scale = coverScale(shot.start, zoom);
        cameraFrames.push({transform: 'scale(' + zoom.toFixed(5) + ')'});
        coverFrames.push({transform: 'scale(' + Math.min(1, scale).toFixed(5) + ')'});
        if (shot.start * zoom >= 0.94 && arrive === THROUGH - SWING_AT) arrive = Math.max(0, t - SWING_AT);
      }
      coverFrames[steps] = {transform: 'scale(1)'};

      // 1. The lotus lock turns once around its own centre and settles; gold dust lifts from it.
      gate.dataset.phase = 'unlocking';
      const begin = document.timeline.currentTime;
      const at = animation => { if (begin !== null) animation.startTime = begin; return track(animation); };
      const dolly = at(camera.animate(cameraFrames, {duration: THROUGH, fill: 'forwards'}));
      at(content.animate(coverFrames, {duration: THROUGH, fill: 'forwards'}));
      at(lotus.animate([
        {transform: 'rotate(0deg)', filter: 'brightness(1)', easing: 'cubic-bezier(.62,0,.24,1)'},
        {transform: 'rotate(366deg)', filter: 'brightness(1.3)', offset: 0.86, easing: 'cubic-bezier(.3,0,.3,1)'},
        {transform: 'rotate(360deg)', filter: 'brightness(1.12)'}
      ], {duration: TURN, fill: 'forwards'}));
      at(halo.animate([
        {opacity: 0.55, transform: 'scale(1)'},
        {opacity: 1, transform: 'scale(1.5)', offset: 0.8},
        {opacity: 0.9, transform: 'scale(1.9)'}
      ], {duration: TURN, easing: 'ease-in', fill: 'forwards'}));
      at(seam.animate([
        {opacity: 0, transform: 'scaleX(0)'},
        {opacity: 0.9, transform: 'scaleX(.4)', offset: 0.42},
        {opacity: 1, transform: 'scaleX(1.6)', offset: 0.72},
        {opacity: 0, transform: 'scaleX(5)'}
      ], {duration: 1500, delay: TURN - 420, easing: 'ease-in-out', fill: 'both'}));
      at(bloom.animate([
        {opacity: 0}, {opacity: 0.85, offset: 0.3}, {opacity: 0.6, offset: 0.55}, {opacity: 0}
      ], {duration: 2900, delay: TURN - 300, easing: 'ease-in-out', fill: 'both'}));
      at(floorLight.animate([
        {opacity: 0, transform: 'scaleX(.12)'}, {opacity: 0.9, transform: 'scaleX(.7)', offset: 0.4}, {opacity: 0.75, transform: 'scaleX(1)'}
      ], {duration: SWING, delay: SWING_AT - 200, easing: 'cubic-bezier(.3,.1,.2,1)', fill: 'both'}));
      dust(22);

      // 2. The leaves swing inward: a heavy start, a long glide, a small settle against the wall.
      leaves.forEach((leaf, index) => {
        const side = index === 0 ? 1 : -1, delay = SWING_AT + index * 90;
        at(leaf.animate([
          {transform: 'rotateY(0deg)', easing: 'cubic-bezier(.5,0,.6,.4)'},
          {transform: 'rotateY(' + 7 * side + 'deg)', offset: 0.13, easing: 'cubic-bezier(.28,.08,.18,1)'},
          {transform: 'rotateY(' + (OPEN_ANGLE + 1.5) * side + 'deg)', offset: 0.9, easing: 'ease-in-out'},
          {transform: 'rotateY(' + OPEN_ANGLE * side + 'deg)'}
        ], {duration: SWING, delay, fill: 'both'}));
        at(leaf.querySelector('.leaf-shade').animate(
          [{opacity: 0}, {opacity: 0.1, offset: 0.15}, {opacity: 0.5, offset: 0.7}, {opacity: 0.58}],
          {duration: SWING, delay, fill: 'both'}));
        at(leaf.querySelector('.leaf-rim').animate(
          [{opacity: 0}, {opacity: 0.95, offset: 0.3}, {opacity: 0.55}],
          {duration: SWING, delay, fill: 'both'}));
      });
      at(light.animate([{opacity: 1}, {opacity: 0.86, offset: 0.2}, {opacity: 0}],
        {duration: SWING * 0.74, delay: SWING_AT, easing: 'cubic-bezier(.4,0,.5,1)', fill: 'both'}));
      // The last of the frame slips past the edges of the screen.
      at(gate.animate([{opacity: 1}, {opacity: 0}], {duration: 520, delay: THROUGH - 520, easing: 'ease-in', fill: 'both'}));

      later(SWING_AT, () => {
        if (state !== 'unlocking') return;
        state = 'opening';
        gate.dataset.phase = 'opening';
        document.dispatchEvent(new CustomEvent('templegateopening', {detail: {arrive}}));
      });
      await dolly.finished;
    } catch (error) {
      if (state !== 'closed') console.warn('Temple gate: animation skipped', error);
    } finally {
      if (state !== 'closed') {
        const instantReveal = instant || state === 'unlocking';
        if (state === 'unlocking' && !instant) document.dispatchEvent(new CustomEvent('templegateopening', {detail: {arrive: 0, instant: true}}));
        reveal(instantReveal);
        for (const animation of running) animation.cancel();
        running.clear();
        motes.replaceChildren();
      }
    }
  }

  function reset({focus = true} = {}) {
    state = 'closed';
    for (const animation of running) animation.cancel();
    running.clear();
    for (const t of timers) clearTimeout(t);
    timers.clear();
    motes.replaceChildren();
    delete gate.dataset.phase;
    content.style.removeProperty('transform');
    content.style.removeProperty('transform-origin');
    trigger.removeAttribute('aria-disabled');
    lock();
    if (status) status.textContent = 'Temple doors closed. Open invitation to replay the entrance.';
    document.dispatchEvent(new Event('templegateclosed'));
    if (focus) trigger.focus({preventScroll: true});
  }

  trigger.addEventListener('click', () => {
    if (state !== 'closed') return;
    // Sound must start inside the tap itself (music.js listens).
    document.dispatchEvent(new Event('templegatetap'));
    open();
  });
  // A guest who comes back to the invitation (the link tapped again, the tab restored from memory, or the
  // page left in the background for a while) starts again at the closed temple doors.
  let hiddenSince = 0;
  const backToDoors = () => { if (state === 'open') reset({focus: false}); else window.scrollTo({top: 0, behavior: 'instant'}); };
  window.addEventListener('pageshow', event => { if (event.persisted) backToDoors(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenSince = Date.now(); return; }
    if (hiddenSince && Date.now() - hiddenSince > 10 * 60 * 1000) backToDoors();
    hiddenSince = 0;
  });
  window.addEventListener('pagehide', () => { for (const t of timers) clearTimeout(t); });
  document.addEventListener('templegatereplay', () => reset());
  prefersReduced.addEventListener?.('change', () => {
    if (prefersReduced.matches && state !== 'closed' && state !== 'open') for (const animation of running) animation.finish();
  });

  window.templeGate = {open, reset, get state() { return state; }};
  lock();
})();
