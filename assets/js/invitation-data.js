'use strict';

/* Reads window.INVITATION_CONFIG (invitation-config.js) and writes every visible detail into the page.
 * The HTML ships with the same sample content, so the page still reads without JavaScript; with it, the
 * configuration is the single source of truth. Other scripts read window.INVITATION (the checked config). */
(() => {
  const raw = window.INVITATION_CONFIG;
  const config = raw && typeof raw === 'object' ? raw : {};
  const fallbackZone = 'Asia/Kolkata';
  const warn = (...args) => console.warn('[invitation-config]', ...args);

  function zoneWorks(zone) {
    try { new Intl.DateTimeFormat('en', {timeZone: zone}); return true; } catch { return false; }
  }
  const timeZone = typeof config.timeZone === 'string' && zoneWorks(config.timeZone) ? config.timeZone : fallbackZone;
  if (timeZone !== config.timeZone) warn('timeZone "' + config.timeZone + '" is not recognised; using ' + fallbackZone);

  const text = value => (value == null ? '' : String(value)).trim();
  const lines = value => (Array.isArray(value) ? value : [value]).map(text).filter(Boolean);

  // Date helpers shared with the countdown and the RSVP message.
  function parseWhen(value) {
    const time = Date.parse(text(value));
    return Number.isFinite(time) ? time : NaN;
  }
  function parts(time, options) {
    const out = {};
    for (const part of new Intl.DateTimeFormat('en-GB', {timeZone, ...options}).formatToParts(time)) out[part.type] = part.value;
    return out;
  }
  function formatDate(time) {
    const p = parts(time, {weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'});
    return p.weekday + ', ' + p.day + ' ' + p.month + ' ' + p.year;
  }
  function formatTime(time) {
    const p = parts(time, {hour: 'numeric', minute: '2-digit', hour12: true});
    return p.hour + ':' + p.minute + ' ' + (p.dayPeriod || '').toUpperCase();
  }
  function zoneLabel(time) {
    // Prefer a named abbreviation (IST, PST) over a GMT offset where the locale data has one.
    for (const locale of ['en-IN', 'en-US', 'en-GB']) {
      const name = new Intl.DateTimeFormat(locale, {timeZone, timeZoneName: 'short'}).formatToParts(time).find(part => part.type === 'timeZoneName');
      if (name && !/^(GMT|UTC)[+-]/.test(name.value)) return name.value;
    }
    return parts(time, {timeZoneName: 'short'}).timeZoneName || '';
  }
  function formatLong(time) {
    const p = parts(time, {day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true});
    return p.day + ' ' + p.month + ' ' + p.year + ' at ' + p.hour + ':' + p.minute + ' ' + (p.dayPeriod || '').toUpperCase() + ' ' + zoneLabel(time);
  }

  // Events: keep only usable entries, give every one a stable id.
  const seen = new Set();
  const events = (Array.isArray(config.events) ? config.events : []).map((event, index) => {
    if (!event || typeof event !== 'object') return null;
    const title = text(event.title);
    if (!title) { warn('event #' + (index + 1) + ' has no title and was skipped'); return null; }
    let id = text(event.id) || title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'event-' + (index + 1);
    while (seen.has(id)) id += '-' + (index + 1);
    seen.add(id);
    const start = parseWhen(event.start);
    const end = event.end ? parseWhen(event.end) : NaN;
    if (!Number.isFinite(start)) warn('event "' + title + '" has an unreadable start date: ' + event.start);
    if (event.end && !Number.isFinite(end)) warn('event "' + title + '" has an unreadable end date: ' + event.end);
    return {
      id, title, start, end,
      venue: text(event.venue),
      rsvp: event.rsvp !== false,
      dateText: Number.isFinite(start) ? formatDate(start) : 'Date to be announced',
      timeText: Number.isFinite(start) ? formatTime(start) + (Number.isFinite(end) ? ' – ' + formatTime(end) : '') + (text(event.timeSuffix) ? ' ' + text(event.timeSuffix) : '') : ''
    };
  }).filter(Boolean);

  const countdown = Object.assign({eventId: 'wedding', heading: 'Countdown', afterStart: 'elapsed', afterStartHeading: 'Time since', afterStartMessage: ''}, config.countdown || {});
  const countdownEvent = events.find(event => event.id === text(countdown.eventId)) || events.find(event => /wedding/i.test(event.title)) || null;
  if (!countdownEvent) warn('no event matches countdown.eventId "' + countdown.eventId + '"');

  const couple = Object.assign({first: 'Akash', second: 'Drashti', joiningWord: 'weds'}, config.couple || {});
  const family = Object.assign({groom: {}, bride: {}}, config.family || {});
  const rsvpConfig = Object.assign({heading: 'Please confirm your presence', maxGuests: 50, eventIds: null, messageIntro: ''}, config.rsvp || {});
  const whatsapp = Object.assign({number: '', enabled: false}, rsvpConfig.whatsapp || {});
  whatsapp.number = text(whatsapp.number).replace(/\D/g, '');
  const venue = Object.assign({showMap: true}, config.venue || {});
  const share = Object.assign({url: '', title: '', text: ''}, config.share || {});
  const maxGuests = Math.min(200, Math.max(1, Math.floor(Number(rsvpConfig.maxGuests) || 50)));
  const rsvpEvents = events.filter(event => event.rsvp && (!Array.isArray(rsvpConfig.eventIds) || rsvpConfig.eventIds.includes(event.id)));

  window.INVITATION = {
    timeZone, events, countdown, countdownEvent, couple, family, venue, share, formatDate, formatTime, formatLong,
    rsvp: {heading: text(rsvpConfig.heading), maxGuests, whatsapp, events: rsvpEvents, messageIntro: text(rsvpConfig.messageIntro)}
  };

  // ---- DOM writers --------------------------------------------------------------------------
  const $ = selector => document.querySelector(selector);
  const field = name => document.querySelector('[data-field="' + name + '"]');

  function setText(name, value) {
    const el = field(name);
    if (el && value) el.textContent = value;
    else if (el && value === '') el.textContent = '';
  }
  function setLines(name, values, className, style) {
    const el = field(name);
    if (!el) return;
    const items = lines(values);
    if (!items.length) { el.hidden = true; return; }
    el.hidden = false;
    el.replaceChildren(...items.map(line => {
      const p = document.createElement('p');
      p.className = className; p.dir = 'auto'; if (style) p.style.cssText = style;
      p.textContent = line; return p;
    }));
  }
  function setBreakLines(name, values) {
    const el = field(name);
    if (!el) return;
    const items = lines(values);
    if (!items.length) { el.hidden = true; return; }
    el.replaceChildren();
    items.forEach((line, index) => {
      if (index) el.append(document.createElement('br'));
      const span = document.createElement('span'); span.textContent = line; el.append(span);
    });
  }
  function letters(container, name) {
    container.replaceChildren();
    [...name].forEach((char, order) => {
      const span = document.createElement('span');
      span.className = 'name-letter'; span.style.setProperty('--order', String(order));
      span.textContent = char === ' ' ? ' ' : char;
      container.append(span);
    });
  }

  // Page metadata
  const page = config.page || {};
  if (text(page.title)) document.title = text(page.title);
  const description = $('meta[name="description"]');
  if (description && text(page.description)) description.content = text(page.description);
  const theme = $('meta[name="theme-color"]');
  if (theme && text(page.themeColor)) theme.content = text(page.themeColor);

  // Cover names
  const first = text(couple.first), second = text(couple.second), joining = text(couple.joiningWord) || 'weds';
  const heading = $('.couple-name');
  if (heading) heading.setAttribute('aria-label', [first, joining, second].filter(Boolean).join(' '));
  const firstLine = $('[data-name="first"]'), secondLine = $('[data-name="second"]'), joiningEl = $('[data-name="joining"]');
  if (firstLine && first) letters(firstLine, first);
  if (secondLine && second) letters(secondLine, second);
  if (joiningEl) joiningEl.textContent = joining;
  // Writing order on the cover (the original timing): first name from 0.45 s, 85 ms a letter, the joining word,
  // then the second name; a longer first name pushes the rest along.
  const firstDone = 0.45 + 0.085 * (Math.min([...first].length, 14) - 1);
  document.documentElement.style.setProperty('--join-delay', (firstDone + 0.03).toFixed(2) + 's');
  if (secondLine) secondLine.closest('.bride')?.style.setProperty('--word-delay', (firstDone + 0.36).toFixed(2) + 's');

  // Invocation
  const invocation = config.invocation || {};
  const deity = field('invocation-image');
  if (deity && text(invocation.image)) { deity.src = text(invocation.image); deity.alt = text(invocation.imageAlt) || deity.alt; }
  const shlok = field('invocation-lines');
  if (shlok) {
    if (text(invocation.lang)) shlok.lang = text(invocation.lang);
    setLines('invocation-lines', invocation.lines, 'type--detail', 'text-align:center;color:rgb(169, 89, 31)');
  }

  // Family card
  setText('blessings-heading', text(family.blessingsHeading));
  setLines('blessings', family.blessings, 'type-late-shri-rajmani-pathak-smt-ambika-', 'color:rgb(170, 88, 29)');
  setBreakLines('invitation-text', family.invitationText);
  const [familyFirst, familySecond] = family.order === 'bride-first' ? [family.bride, family.groom] : [family.groom, family.bride];
  setText('family-first-name', text(familyFirst?.name) || first);
  setLines('family-first-lines', familyFirst?.lines, 'type-g-s-o-shri-rajmani-pathak-smt-ambika', 'text-align:center;color:rgb(143, 65, 20)');
  setText('family-joining', text(family.joiningWord) || 'with');
  setText('family-second-name', text(familySecond?.name) || second);
  setLines('family-second-lines', familySecond?.lines, 'type-g-s-o-shri-rajmani-pathak-smt-ambika', 'text-align:center;color:rgb(143, 65, 20)');

  // Schedule
  const schedule = config.schedule || {};
  setText('schedule-heading', text(schedule.heading));
  setText('schedule-subheading', text(schedule.subheading));
  const list = document.getElementById('all-events');
  if (list && events.length) {
    const template = list.querySelector('.event-card');
    list.replaceChildren(...events.map(event => {
      const card = template.cloneNode(true);
      card.dataset.eventId = event.id;
      card.querySelector('.event-title p').textContent = event.title;
      const time = card.querySelector('.event-date time');
      time.textContent = event.dateText;
      if (Number.isFinite(event.start)) time.dateTime = new Date(event.start).toISOString(); else time.removeAttribute('datetime');
      const venueEl = card.querySelector('.event-venue');
      venueEl.hidden = !event.venue; venueEl.querySelector('p').textContent = event.venue;
      const timeEl = card.querySelector('.event-time');
      timeEl.hidden = !event.timeText; timeEl.querySelector('p').textContent = event.timeText;
      return card;
    }));
  }

  // Story and gallery
  const story = config.story || {};
  const storyHeading = field('story-heading');
  if (storyHeading && lines(story.heading).length) {
    storyHeading.replaceChildren();
    lines(story.heading).forEach((line, index) => { if (index) storyHeading.append(document.createElement('br')); storyHeading.append(line); });
  }
  const storyText = field('story-text');
  if (storyText && text(story.text)) {
    storyText.replaceChildren();
    text(story.text).split(/\s+/).forEach((word, index) => {
      if (index) storyText.append(' ');
      const span = document.createElement('span'); span.textContent = word; storyText.append(span);
    });
  }
  const gallery = config.gallery || {};
  const wheel = field('gallery-wheel');
  const photos = (Array.isArray(gallery.photos) ? gallery.photos : []).filter(photo => photo && text(photo.src));
  if (wheel && photos.length) {
    // Enough places to go all the way round, each photo repeated in the same order.
    const slots = photos.length * Math.ceil(10 / photos.length);
    const stage = wheel.closest('.gallery-stage');
    if (stage) stage.style.setProperty('--photo-w', Math.min(104, Math.floor(2 * Math.PI * 236 / slots - 16)) + 'px');
    const figures = [];
    for (let i = 0; i < slots; i++) {
      const photo = photos[i % photos.length];
      const figure = document.createElement('figure');
      figure.style.setProperty('--angle', (360 * i / slots).toFixed(2) + 'deg');
      const img = document.createElement('img');
      img.src = text(photo.src); img.loading = 'lazy'; img.alt = i < photos.length ? text(photo.alt) : ''; img.draggable = false;
      figure.dataset.photo = String(i % photos.length);
      if (i < photos.length) { figure.tabIndex = 0; figure.setAttribute('role', 'button'); figure.setAttribute('aria-label', 'Enlarge photo ' + (i + 1) + (text(photo.alt) ? ': ' + text(photo.alt) : '')); }
      else figure.setAttribute('aria-hidden', 'true');
      figure.append(img); figures.push(figure);
    }
    wheel.replaceChildren(...figures);
  }
  const galleryHeading = field('gallery-heading');
  if (galleryHeading && lines(gallery.heading).length) {
    galleryHeading.replaceChildren(...lines(gallery.heading).map(line => {
      const p = document.createElement('p'); p.className = 'type-a-little-glimpse-of'; p.dir = 'auto';
      p.style.cssText = 'text-align:center;color:rgb(95, 37, 15)'; p.textContent = line; return p;
    }));
  }
  window.INVITATION.photos = photos.map(photo => ({src: text(photo.src), alt: text(photo.alt)}));
  const portrait = field('portrait');
  if (portrait && gallery.portrait && text(gallery.portrait.src)) { portrait.src = text(gallery.portrait.src); portrait.alt = text(gallery.portrait.alt); }

  // Venue
  setText('venue-heading', text(venue.heading));
  setText('venue-name', text(venue.name));
  setText('venue-address', text(venue.address));
  const query = text(venue.mapQuery) || text(venue.address) || text(venue.name);
  const embedUrl = text(venue.mapEmbedUrl) || (query ? 'https://maps.google.com/maps?q=' + encodeURIComponent(query) + '&z=17&output=embed' : '');
  const directionsUrl = text(venue.directionsUrl) || (query ? 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(query) : '');
  const frame = $('.venue-map');
  if (frame) {
    frame.title = 'Map of ' + (text(venue.name) || 'the venue');
    if (embedUrl && venue.showMap !== false && embedUrl !== frame.getAttribute('src')) frame.src = embedUrl;
    if (!embedUrl || venue.showMap === false) $('.map-panel')?.remove();
  }
  const directions = $('.map-google');
  if (directions) { if (directionsUrl) directions.href = directionsUrl; else directions.remove(); }
  window.INVITATION.venue = {...venue, embedUrl, directionsUrl};

  // RSVP
  setText('rsvp-heading', window.INVITATION.rsvp.heading);
  const options = document.getElementById('event-options');
  if (options) {
    options.replaceChildren(...rsvpEvents.map(event => {
      const label = document.createElement('label');
      const box = document.createElement('input'); box.type = 'checkbox'; box.name = 'event'; box.value = event.id;
      label.append(box, event.title); return label;
    }));
  }
  const people = document.getElementById('rsvp-people');
  if (people) {
    const placeholder = people.querySelector('option[value=""]');
    people.replaceChildren(placeholder);
    for (let i = 1; i <= maxGuests; i++) { const option = document.createElement('option'); option.value = String(i); option.textContent = String(i); people.append(option); }
    placeholder.selected = true;
  }
  if (countdownEvent && Number.isFinite(countdownEvent.start)) {
    const timer = $('.countdown-timer');
    if (timer) timer.setAttribute('aria-label', countdownEvent.title + ' timer');
  }

  // Closing sign-off
  const closing = Object.assign({line: 'With love', names: '', note: ''}, config.closing || {});
  setText('closing-line', text(closing.line));
  setText('closing-names', text(closing.names) || [first, second].filter(Boolean).join(' & '));
  setText('closing-note', text(closing.note));
  for (const name of ['closing-line', 'closing-note']) { const el = field(name); if (el) el.hidden = !el.textContent.trim(); }

  // The cover names keep the design size (86px, "weds" 40px) and shrink only when a long name would not fit
  // the 382px line between the arch's side margins. Measurements are design pixels (the 430px page).
  function fitCover() {
    const block = $('.couple-name');
    const pair = [...document.querySelectorAll('.couple-name .name-line')];
    if (!block || pair.length < 2) return;
    const DESIGN = 86, SMALLEST = 34, LINE = 382;
    block.style.removeProperty('--name-size');
    block.style.removeProperty('--join-size');
    const ratio = block.getBoundingClientRect().width / block.offsetWidth || 1;
    const widest = Math.max(...pair.map(line => line.getBoundingClientRect().width / ratio));
    if (!widest || widest <= LINE) return;
    const size = Math.max(SMALLEST, Math.floor(DESIGN * LINE / widest));
    block.style.setProperty('--name-size', size + 'px');
    block.style.setProperty('--join-size', Math.max(26, size * 0.465).toFixed(1) + 'px');
  }
  // Names on the family card shrink until they fit their line.
  function fitFamilyNames() {
    for (const el of document.querySelectorAll('.fit-name')) {
      const box = el.closest('.typeset') || el.parentElement;
      el.style.fontSize = '';
      el.style.whiteSpace = 'nowrap';
      const base = parseFloat(getComputedStyle(el).fontSize);
      const available = box.clientWidth, needed = el.scrollWidth;
      if (base && available && needed > available) el.style.fontSize = (base * Math.max(0.38, available / needed * 0.985)).toFixed(2) + 'px';
    }
  }
  // The story is set as large as its frame allows.
  function fitStory() {
    const copy = $('.story-copy'), box = $('.meet-story-text');
    if (!copy || !box) return;
    for (let size = 16; size >= 11; size -= 0.5) {
      copy.style.setProperty('--story-size', size + 'px');
      if (copy.offsetHeight <= box.clientHeight) break;
    }
  }
  function fitNames() { fitCover(); fitFamilyNames(); fitStory(); }
  document.fonts.ready.then(fitNames);
  fitNames();
  window.INVITATION.fitNames = fitNames;
})();
