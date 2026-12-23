'use strict';

/* Venue actions (copy address, map fallback), the RSVP form and the Share action.
 * All details come from window.INVITATION (built from invitation-config.js). */
(() => {
  const data = window.INVITATION || {};

  function announce(node, text, ms = 2200) {
    if (!node) return;
    node.textContent = text;
    clearTimeout(node._reset);
    if (ms) node._reset = setTimeout(() => { if (node.textContent === text) node.textContent = ''; }, ms);
  }

  async function copyText(value) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      try {
        const area = document.createElement('textarea');
        area.value = value; area.setAttribute('readonly', ''); area.style.cssText = 'position:fixed;top:-200px;left:0;opacity:0';
        document.body.append(area); area.select(); area.setSelectionRange(0, value.length);
        const done = document.execCommand && document.execCommand('copy');
        area.remove();
        return Boolean(done);
      } catch { return false; }
    }
  }

  function setupVenue() {
    const address = document.querySelector('.venue-address');
    const copy = document.querySelector('.copy-address');
    const live = document.querySelector('.address-panel [role="status"]');
    const panel = document.querySelector('.map-panel');
    const frame = document.querySelector('.venue-map');
    const fallback = document.querySelector('.map-fallback');
    if (copy && address) {
      const label = copy.querySelector('.copy-label') || copy;
      let reset;
      copy.addEventListener('click', async () => {
        const value = [document.querySelector('.venue-title')?.textContent.trim(), address.textContent.trim()].filter(Boolean).join('\n');
        const ok = await copyText(value);
        label.textContent = ok ? 'Copied' : 'Copy failed';
        announce(live, ok ? 'Address copied' : 'Could not copy. Select the address and copy it by hand.', 0);
        clearTimeout(reset);
        reset = setTimeout(() => { label.textContent = 'Copy address'; live.textContent = ''; }, 1800);
        if (!ok) {
          const range = document.createRange(); range.selectNodeContents(address);
          const selection = getSelection(); selection.removeAllRanges(); selection.addRange(range);
        }
      });
    }
    if (panel && frame && fallback) {
      let loaded = false;
      const showFallback = show => { panel.classList.toggle('map-unavailable', show); fallback.hidden = !show; };
      frame.addEventListener('load', () => { loaded = true; if (navigator.onLine !== false) showFallback(false); });
      const check = () => showFallback(navigator.onLine === false || !loaded && frame.complete === false);
      window.addEventListener('offline', () => showFallback(true));
      window.addEventListener('online', () => showFallback(!loaded));
      if (navigator.onLine === false) showFallback(true);
      // A map that has not loaded after a while (blocked embeds, slow networks) gets the text fallback beneath it.
      setTimeout(() => { if (!loaded) showFallback(true); }, 9000);
      void check;
    }
  }

  function setupRsvp() {
    const form = document.getElementById('rsvp-form');
    if (!form) return;
    const toggle = document.getElementById('event-toggle');
    const label = toggle.querySelector('span');
    const menu = document.getElementById('event-options');
    const send = document.getElementById('rsvp-send');
    const copy = document.getElementById('rsvp-copy');
    const status = form.querySelector('.rsvp-status');
    const people = form.elements.people;
    const name = form.elements.guest;
    const rsvp = data.rsvp || {whatsapp: {}, events: []};
    const whatsappReady = Boolean(rsvp.whatsapp && rsvp.whatsapp.enabled && /^\d{8,15}$/.test(rsvp.whatsapp.number || ''));
    const titles = new Map((rsvp.events || []).map(event => [event.id, event.title]));
    const couple = data.couple || {};
    let touched = false;

    send.hidden = !whatsappReady;
    copy.hidden = whatsappReady;

    function showOptions(open) {
      menu.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      toggle.classList.toggle('open', open);
    }
    function read() {
      const fields = new FormData(form);
      const guest = String(fields.get('guest') || '').trim().replace(/\s+/g, ' ');
      const events = fields.getAll('event').map(id => titles.get(id) || id);
      const count = Number(fields.get('people'));
      const problems = [];
      if (guest.length < 2) problems.push('Please enter your full name.');
      if (!events.length) problems.push('Select at least one event.');
      if (!(count >= 1 && count <= (rsvp.maxGuests || 50))) problems.push('Choose the number of people attending.');
      return {guest, events, count, problems};
    }
    function message({guest, events, count}) {
      const intro = rsvp.messageIntro || ('Hi! I’d like to RSVP' + (couple.first && couple.second ? ' for ' + couple.first + ' & ' + couple.second + '’s wedding.' : '.'));
      return intro + '\nName: ' + guest + '\nEvent(s): ' + events.join(', ') + '\nNumber of people: ' + count;
    }
    function update() {
      const state = read();
      const valid = !state.problems.length;
      const selected = new FormData(form).getAll('event').length;
      label.textContent = selected ? selected + ' selected' : 'Select Event';
      toggle.classList.toggle('filled', selected > 0);
      people.classList.toggle('filled', Boolean(people.value));
      name.setAttribute('aria-invalid', String(touched && state.guest.length < 2));
      send.setAttribute('aria-disabled', String(!valid));
      copy.setAttribute('aria-disabled', String(!valid));
      if (valid) send.href = 'https://wa.me/' + rsvp.whatsapp.number + '?text=' + encodeURIComponent(message(state));
      else send.removeAttribute('href');
      if (touched) announce(status, valid ? '' : state.problems[0], 0);
      return state;
    }
    toggle.addEventListener('click', () => showOptions(menu.hidden));
    document.addEventListener('pointerdown', e => { if (!toggle.parentElement.contains(e.target)) showOptions(false); });
    form.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { showOptions(false); toggle.focus(); } });
    form.addEventListener('focusout', e => { if (e.relatedTarget && !toggle.parentElement.contains(e.relatedTarget)) showOptions(false); });
    form.addEventListener('input', update);
    form.addEventListener('change', update);
    send.addEventListener('click', e => {
      touched = true;
      const state = update();
      if (state.problems.length) { e.preventDefault(); form.querySelector('[aria-invalid="true"], input, select')?.focus(); return; }
      announce(status, 'WhatsApp opened with your message. Send it there to complete your RSVP.', 6000);
    });
    copy.addEventListener('click', async () => {
      touched = true;
      const state = update();
      if (state.problems.length) { form.querySelector('[aria-invalid="true"]')?.focus(); return; }
      const ok = await copyText(message(state));
      announce(status, ok ? 'RSVP message copied. Paste it to the hosts on WhatsApp or SMS.' : 'Could not copy automatically. Please note down your reply and send it to the hosts.', 6000);
    });
    form.addEventListener('submit', e => {
      e.preventDefault();
      touched = true;
      if (whatsappReady) send.click(); else copy.click();
    });
    // Fixed controls move out of the way while a guest fills in the form.
    const controls = document.querySelector('.motion-controls');
    if (controls) {
      form.addEventListener('focusin', () => controls.classList.add('busy'));
      form.addEventListener('focusout', e => { if (!form.contains(e.relatedTarget)) controls.classList.remove('busy'); });
    }
    update();
  }

  function setupShare() {
    const row = document.querySelector('.share-row');
    const button = row && row.querySelector('.share-invitation');
    const live = row && row.querySelector('[role="status"]');
    const share = data.share || {};
    const url = String(share.url || '').trim();
    if (!row || !button || !/^https?:\/\//i.test(url)) return;
    row.hidden = false;
    const payload = {title: share.title || document.title, text: share.text || '', url};
    button.addEventListener('click', async () => {
      if (navigator.share) {
        try { await navigator.share(payload); announce(live, 'Share sheet opened'); return; } catch (error) { if (error && error.name === 'AbortError') return; }
      }
      const ok = await copyText(url);
      announce(live, ok ? 'Invitation link copied' : 'Could not copy the link: ' + url, 4000);
      const label = button.querySelector('.share-label') || button;
      label.textContent = ok ? 'Link copied' : 'Share invitation';
      setTimeout(() => { label.textContent = 'Share invitation'; }, 1800);
    });
  }

  setupVenue();
  setupRsvp();
  setupShare();
})();
