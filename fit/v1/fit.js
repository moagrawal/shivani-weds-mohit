/* ─────────────────────────────────────────────────────────────────────────
   Fit — an invitation drawn for a phone, shown at the right size on a tablet,
   a laptop and a large monitor.

   Local copy: the original redirected to the site-root path /_fit/v1/frame.html,
   which does not exist when the page is opened from disk (file://). This version
   finds frame.html next to this script and passes the page's full address.
   ───────────────────────────────────────────────────────────────────────── */
(function () {
  var w = window, d = document, me = d.currentScript;
  if (!me) return;

  /* Inside the frame: the page is already being shown magnified. */
  var framed = false;
  try { framed = w.top !== w && !!w.top.__invFit; } catch (e) { framed = w.top !== w && location.protocol === 'file:'; }
  if (framed) {
    d.documentElement.classList.add('inv-fit');
    /* Links that leave the invitation (maps, calendar, WhatsApp, phone, other pages) open in the whole window. */
    d.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a || (a.target && a.target !== '_self')) return;
      var same = a.origin === location.origin && a.pathname === location.pathname && a.search === location.search;
      if (!same) a.target = '_top';
    }, true);
    var title = function () { try { if (d.title) w.top.document.title = d.title; } catch (e) {} };
    d.addEventListener('DOMContentLoaded', title);
    w.addEventListener('load', title);
    return;
  }
  if (w.top !== w) return;                         /* embedded by someone else (catalogue previews): leave as is */
  if (/[?&]nofit\b/.test(location.search)) return;

  var ds = me.dataset;
  var base = +ds.height || 520, min = +ds.width || 600, max = +ds.max || 2.4;
  var W = w.innerWidth, H = w.innerHeight;
  if (!W || !H || Math.min(W, H) < 600) return;    /* phones, upright or turned */
  var k = Math.min(H / base, W / min, max);
  if (k < 1.08) return;

  var cfg = { u: location.href, h: base, w: min, m: max, bg: ds.bg || '' };
  try { w.stop(); } catch (e) {}
  location.replace(new URL('frame.html', me.src).href + '#' + encodeURIComponent(JSON.stringify(cfg)));
})();
