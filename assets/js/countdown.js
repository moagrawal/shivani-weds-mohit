'use strict';

/* Live timer for the countdown event chosen in invitation-config.js (countdown.eventId).
 * Counts down to the event's start from the real clock, re-syncs after the tab was hidden,
 * and after the start either keeps counting the elapsed time or shows the configured message. */
(() => {
  const data = window.INVITATION || {};
  const settings = data.countdown || {};
  const event = data.countdownEvent;
  const heading = document.querySelector('.timer-heading');
  const date = document.querySelector('.timer-date');
  const timer = document.querySelector('.countdown-timer');
  const message = document.querySelector('.timer-message');
  if (!heading || !timer) return;

  const target = event && Number.isFinite(event.start) ? event.start : NaN;
  const beforeHeading = String(settings.heading || 'Countdown');
  const afterHeading = String(settings.afterStartHeading || 'Time since');
  const afterMessage = String(settings.afterStartMessage || '');
  const mode = settings.afterStart === 'message' ? 'message' : 'elapsed';

  if (!Number.isFinite(target)) {
    heading.textContent = beforeHeading;
    if (date) { date.hidden = false; date.textContent = 'Date to be announced'; date.removeAttribute('datetime'); }
    timer.hidden = true;
    return;
  }

  if (date) {
    date.dateTime = new Date(target).toISOString();
    date.textContent = (data.formatLong ? data.formatLong(target) : new Date(target).toLocaleString());
    date.hidden = false;
  }

  const counters = [['days', 86400], ['hours', 3600], ['minutes', 60], ['seconds', 1]]
    .map(([unit, period]) => ({period, value: timer.querySelector('[data-unit="' + unit + '"] .timer-value')}))
    .filter(counter => counter.value);
  let nextTick = 0;

  function render() {
    clearTimeout(nextTick);
    const difference = target - Date.now();
    const started = difference <= 0;
    const title = started ? (mode === 'message' ? beforeHeading : afterHeading) : beforeHeading;
    if (heading.textContent !== title) heading.textContent = title;
    if (started && mode === 'message') {
      timer.hidden = true;
      if (message) { message.hidden = !afterMessage; message.textContent = afterMessage; }
      return;
    }
    timer.hidden = false;
    let remaining = started ? Math.floor(-difference / 1000) : Math.ceil(difference / 1000);
    for (const {period, value} of counters) {
      const digits = String(Math.floor(remaining / period)).padStart(2, '0');
      if (value.textContent !== digits) value.textContent = digits;
      remaining %= period;
    }
    if (!document.hidden) nextTick = setTimeout(render, 1000 - Date.now() % 1000);
  }

  document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
  window.addEventListener('pageshow', render);
  window.addEventListener('focus', render);
  window.addEventListener('pagehide', () => clearTimeout(nextTick));
  render();
})();
