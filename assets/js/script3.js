// Single-page portfolio behaviours shared by the English and Korean pages.
// Theme toggle, footer year, scroll-spy that highlights the active section
// in the top navigation, and the scroll-linked fill of the left rail.
'use strict';

(function () {
  var d = document.documentElement;

  /* ---------------------------- Theme toggle ---------------------------- */
  var themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      var next = d.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      d.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) { /* ignore */ }
    });
  }

  /* ------------------------------ Footer year -------------------------- */
  var yearEl = document.getElementById('year');
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  /* ------------------------- Section navigation ------------------------ */
  var links = Array.prototype.slice.call(document.querySelectorAll('.section-nav__link'));
  var linkById = {};
  var sections = [];

  links.forEach(function (link) {
    var id = (link.getAttribute('href') || '').replace('#', '');
    var section = id ? document.getElementById(id) : null;
    if (section) {
      linkById[id] = link;
      sections.push(section);
    }
  });

  if ('IntersectionObserver' in window && sections.length) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (link) { link.classList.remove('active'); });
        var active = linkById[entry.target.id];
        if (active) active.classList.add('active');
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });

    sections.forEach(function (section) { observer.observe(section); });
  }

  /* ---------------------------- Rail progress -------------------------- */
  // Each .block fills its rail segment (CSS --p, 0..1) up to a reading line.
  // The line slides from mid-viewport to the bottom edge as the page scrolls,
  // so the last segment completes when the page ends.
  var blocks = Array.prototype.slice.call(document.querySelectorAll('.block'));
  var railQueued = false;

  function paintRail() {
    railQueued = false;
    var viewport = window.innerHeight;
    var maxScroll = d.scrollHeight - viewport;
    var scrolled = maxScroll > 0 ? Math.min(1, window.scrollY / maxScroll) : 1;
    var line = viewport * (0.5 + 0.5 * scrolled);

    blocks.forEach(function (block) {
      var rect = block.getBoundingClientRect();
      var p = rect.height ? (line - rect.top) / rect.height : 1;
      block.style.setProperty('--p', Math.max(0, Math.min(1, p)).toFixed(4));
    });
  }

  function queueRail() {
    if (railQueued) return;
    railQueued = true;
    window.requestAnimationFrame(paintRail);
  }

  if (blocks.length) {
    paintRail();
    window.addEventListener('scroll', queueRail, { passive: true });
    window.addEventListener('resize', queueRail);
    window.addEventListener('load', queueRail);
  }
})();
