// Single-page portfolio behaviours shared by index4.html and index4_kr.html.
// Theme toggle, footer year, scroll-spy with bottom-of-page fallback,
// scroll-linked fill of the left rail, and keyboard-accessible category filter.
'use strict';

(function () {
  var d = document.documentElement;
  var reducedMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

  function prefersReducedMotion() {
    return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
  }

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
    yearEl.textContent = String(new Date().getFullYear());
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

  function setActiveNav(id) {
    if (!id || !linkById[id]) return;
    links.forEach(function (link) {
      link.classList.toggle('active', link === linkById[id]);
    });
  }

  function isAtBottom() {
    var maxScroll = d.scrollHeight - window.innerHeight;
    return maxScroll > 0 && window.scrollY >= maxScroll - 4;
  }

  function syncEdgeNav() {
    if (!sections.length) return;
    if (isAtBottom()) {
      setActiveNav(sections[sections.length - 1].id);
      return;
    }
    if (window.scrollY <= 8) {
      setActiveNav(sections[0].id);
      return;
    }
    // Fallback check against mid-viewport reading line so scrolling up from the
    // bottom edge immediately restores the section straddling the viewport.
    var readingY = window.innerHeight * 0.45;
    for (var i = sections.length - 1; i >= 0; i--) {
      var rect = sections[i].getBoundingClientRect();
      if (rect.top <= readingY && rect.bottom > readingY) {
        setActiveNav(sections[i].id);
        return;
      }
    }
  }

  if ('IntersectionObserver' in window && sections.length) {
    var observer = new IntersectionObserver(function (entries) {
      if (isAtBottom()) {
        setActiveNav(sections[sections.length - 1].id);
        return;
      }
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        setActiveNav(entry.target.id);
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });

    sections.forEach(function (section) { observer.observe(section); });
  }

  /* ---------------------------- Rail progress -------------------------- */
  // Each .block fills its rail segment (CSS --p, 0..1) up to a reading line.
  // The line slides from mid-viewport to the bottom edge as the page scrolls,
  // so the last segment completes when the page ends.
  var blocks = Array.prototype.slice.call(document.querySelectorAll('.block'));
  var scrollQueued = false;

  function paintRail() {
    var viewport = window.innerHeight;
    var maxScroll = d.scrollHeight - viewport;
    var scrolled = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 1;
    var line = viewport * (0.5 + 0.5 * scrolled);

    blocks.forEach(function (block) {
      var rect = block.getBoundingClientRect();
      var p = rect.height ? (line - rect.top) / rect.height : 1;
      block.style.setProperty('--p', Math.max(0, Math.min(1, p)).toFixed(4));
    });
  }

  function onScrollFrame() {
    scrollQueued = false;
    paintRail();
    syncEdgeNav();
  }

  function queueScrollUpdate() {
    if (scrollQueued) return;
    scrollQueued = true;
    window.requestAnimationFrame(onScrollFrame);
  }

  if (blocks.length || sections.length) {
    paintRail();
    syncEdgeNav();
    window.addEventListener('scroll', queueScrollUpdate, { passive: true });
    window.addEventListener('resize', queueScrollUpdate);
    window.addEventListener('load', queueScrollUpdate);
  }

  /* ------------------------ Projects filter bar ------------------------ */
  var projectsSection = document.getElementById('projects');
  if (projectsSection) {
    var filterBar = projectsSection.querySelector('.filter-bar');
    var pills = Array.prototype.slice.call(
      projectsSection.querySelectorAll('.filter-pill[data-filter]')
    );
    var grid = projectsSection.querySelector('.card-grid--tiles');
    var cards = grid
      ? Array.prototype.slice.call(grid.querySelectorAll('.card[data-cat]'))
      : [];

    if (pills.length && grid && cards.length) {
      var currentFilter = 'all';

      function triggerEnter(card) {
        card.classList.remove('is-entering');
        // Force reflow so consecutive filter switches restart the entrance cleanly.
        void card.offsetWidth;
        card.classList.add('is-entering');
        card.addEventListener('animationend', function onEnd() {
          card.classList.remove('is-entering');
        }, { once: true });
      }

      function applyFilter(filter, animate) {
        var nextFilter = filter || 'all';
        var changed = nextFilter !== currentFilter;
        currentFilter = nextFilter;

        pills.forEach(function (pill) {
          var active = pill.getAttribute('data-filter') === nextFilter;
          pill.classList.toggle('active', active);
          pill.setAttribute('aria-selected', active ? 'true' : 'false');
          pill.setAttribute('tabindex', active ? '0' : '-1');
        });

        grid.classList.toggle('is-filtered', nextFilter !== 'all');

        var shouldAnimate = Boolean(animate && changed && !prefersReducedMotion());
        cards.forEach(function (card) {
          var match = nextFilter === 'all' || card.getAttribute('data-cat') === nextFilter;
          card.hidden = !match;
          if (!match) {
            card.classList.remove('is-entering');
          } else if (shouldAnimate) {
            triggerEnter(card);
          }
        });

        // Recalculate rail fill and bottom-of-page nav immediately after reflow.
        paintRail();
        syncEdgeNav();
        window.requestAnimationFrame(function () {
          paintRail();
          syncEdgeNav();
        });
      }

      pills.forEach(function (pill) {
        pill.addEventListener('click', function () {
          applyFilter(pill.getAttribute('data-filter'), true);
        });
      });

      if (filterBar) {
        filterBar.addEventListener('keydown', function (e) {
          var idx = pills.indexOf(document.activeElement);
          if (idx === -1) return;

          var nextIdx = -1;
          if (e.key === 'ArrowRight') {
            nextIdx = (idx + 1) % pills.length;
          } else if (e.key === 'ArrowLeft') {
            nextIdx = (idx - 1 + pills.length) % pills.length;
          } else if (e.key === 'Home') {
            nextIdx = 0;
          } else if (e.key === 'End') {
            nextIdx = pills.length - 1;
          } else {
            return;
          }

          e.preventDefault();
          var target = pills[nextIdx];
          target.focus();
          applyFilter(target.getAttribute('data-filter'), true);
        });
      }

      // Initialize roving tabindex & initial state without running enter animation.
      var initialActive = pills.filter(function (p) { return p.classList.contains('active'); })[0];
      applyFilter(initialActive ? initialActive.getAttribute('data-filter') : 'all', false);
    }
  }
})();
