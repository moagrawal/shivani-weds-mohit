'use strict';

/* Tap a photo on the arc to see it large. Arrow keys, the side buttons or a swipe move between photos;
 * Escape, the close button or a tap outside the photo closes the viewer and returns focus. */
(() => {
  const wheel = document.querySelector('.gallery-wheel');
  const photos = (window.INVITATION && window.INVITATION.photos) || [];
  if (!wheel || !photos.length) return;

  const icon = path => '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="' + path + '" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const viewer = document.createElement('div');
  viewer.className = 'photo-viewer';
  viewer.hidden = true;
  viewer.setAttribute('role', 'dialog');
  viewer.setAttribute('aria-modal', 'true');
  viewer.setAttribute('aria-label', 'Photo');
  viewer.innerHTML = '<img alt="">' +
    '<button class="viewer-close" type="button" aria-label="Close photo">' + icon('M6 6l12 12M18 6L6 18') + '</button>' +
    (photos.length > 1 ? '<button class="viewer-prev" type="button" aria-label="Previous photo">' + icon('M15 5l-7 7 7 7') + '</button>' +
      '<button class="viewer-next" type="button" aria-label="Next photo">' + icon('M9 5l7 7-7 7') + '</button>' : '') +
    '<p class="viewer-count" aria-live="polite"></p>';
  document.body.append(viewer);
  const image = viewer.querySelector('img');
  const count = viewer.querySelector('.viewer-count');
  let current = 0, opener = null, startX = null;

  function show(index) {
    current = (index + photos.length) % photos.length;
    image.src = photos[current].src;
    image.alt = photos[current].alt || 'Photo ' + (current + 1);
    count.textContent = photos.length > 1 ? (current + 1) + ' / ' + photos.length : '';
  }
  function open(index, from) {
    opener = from || null;
    show(index);
    viewer.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    requestAnimationFrame(() => viewer.classList.add('shown'));
    viewer.querySelector('.viewer-close').focus({preventScroll: true});
  }
  function close() {
    if (viewer.hidden) return;
    viewer.classList.remove('shown');
    document.documentElement.style.removeProperty('overflow');
    setTimeout(() => { viewer.hidden = true; }, 320);
    if (opener && opener.focus) opener.focus({preventScroll: true});
  }

  wheel.addEventListener('click', event => {
    const figure = event.target.closest('figure');
    if (figure) open(Number(figure.dataset.photo) || 0, figure);
  });
  wheel.addEventListener('keydown', event => {
    const figure = event.target.closest('figure');
    if (figure && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); open(Number(figure.dataset.photo) || 0, figure); }
  });
  viewer.addEventListener('click', event => {
    if (event.target.closest('.viewer-prev')) show(current - 1);
    else if (event.target.closest('.viewer-next')) show(current + 1);
    else if (event.target !== image) close();
  });
  viewer.addEventListener('keydown', event => {
    if (event.key === 'Escape') close();
    else if (event.key === 'ArrowLeft') show(current - 1);
    else if (event.key === 'ArrowRight') show(current + 1);
    else if (event.key === 'Tab') {
      // Keep focus inside the viewer while it is open.
      const stops = [...viewer.querySelectorAll('button')];
      const first = stops[0], last = stops[stops.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
  viewer.addEventListener('pointerdown', event => { startX = event.clientX; });
  viewer.addEventListener('pointerup', event => {
    if (startX === null || photos.length < 2) return;
    const moved = event.clientX - startX;
    startX = null;
    if (Math.abs(moved) > 44) show(current + (moved < 0 ? 1 : -1));
  });
  document.addEventListener('templegateclosed', close);
})();
