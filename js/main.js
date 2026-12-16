// Mobile menu toggle. No tracking, no network calls.
(function () {
  var btn = document.querySelector('.menu-toggle');
  var nav = document.getElementById('site-nav');
  var header = document.querySelector('.site-header');
  if (!btn || !nav || !header) return;

  var mq = window.matchMedia('(min-width: 761px)');

  function pinOverlay() {
    // Measure before overflow is locked. Pin the overlay to the bottom of the
    // visible header: below the preview bar at the top of the page, or just
    // below the sticky header once the page has been scrolled.
    var rect = header.getBoundingClientRect();
    document.documentElement.style.setProperty('--header-top', Math.max(0, rect.top) + 'px');
    document.documentElement.style.setProperty('--nav-top', rect.bottom + 'px');
  }

  function clearPin() {
    document.documentElement.style.removeProperty('--header-top');
    document.documentElement.style.removeProperty('--nav-top');
  }

  function setOpen(open) {
    if (mq.matches) open = false;
    if (open) pinOverlay();
    btn.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('nav-open', open);
    document.documentElement.classList.toggle('nav-open', open);
    var l = btn.querySelector('.menu-toggle__label');
    if (l) l.textContent = open ? 'Close' : 'Menu';
    if (!open) clearPin();
  }

  btn.addEventListener('click', function () {
    setOpen(btn.getAttribute('aria-expanded') !== 'true');
  });
  nav.addEventListener('click', function (e) {
    if (e.target.closest('a')) setOpen(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') setOpen(false);
  });
  mq.addEventListener('change', function (m) {
    if (m.matches) setOpen(false);
  });
  window.addEventListener('resize', function () {
    if (document.body.classList.contains('nav-open')) pinOverlay();
  });
})();
