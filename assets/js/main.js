// Shared interactions for index.html and index_kr.html (Classic Academic edition).
// Handles theme toggles (desktop + mobile), footer year, unified scroll-spy
// syncing left sidebar navigation and mobile sticky bar, and accessible project filtering.
'use strict';

(function () {
  var root = document.documentElement;
  var reducedMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

  function prefersReducedMotion() {
    return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
  }

  /* ---------------------------- Theme toggles --------------------------- */
  var themeButtons = Array.prototype.slice.call(
    document.querySelectorAll('.js-theme-toggle')
  );
  themeButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try {
        localStorage.setItem('theme', next);
      } catch (e) {
        /* ignore storage errors */
      }
    });
  });

  /* ------------------------------ Footer year --------------------------- */
  var yearEl = document.getElementById('year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  /* ----------------------- Unified section scroll-spy ------------------- */
  var sidebarLinks = Array.prototype.slice.call(
    document.querySelectorAll('.sidebar__nav-link[href^="#"]')
  );
  var mobileLinks = Array.prototype.slice.call(
    document.querySelectorAll('.mobile-nav__link[href^="#"]')
  );
  var mobileNav = document.querySelector('.mobile-nav');

  var sectionEntries = [];
  var sectionMap = {};

  sidebarLinks.forEach(function (link) {
    var id = (link.getAttribute('href') || '').slice(1);
    var section = id ? document.getElementById(id) : null;
    if (!section) return;
    var entry = { id: id, section: section, sidebarLink: link, mobileLink: null };
    sectionEntries.push(entry);
    sectionMap[id] = entry;
  });

  mobileLinks.forEach(function (link) {
    var id = (link.getAttribute('href') || '').slice(1);
    if (sectionMap[id]) {
      sectionMap[id].mobileLink = link;
    }
  });

  var currentId = sectionEntries.length ? sectionEntries[0].id : null;
  var scrollQueued = false;

  function keepMobileLinkVisible(entry) {
    if (!mobileNav || !entry || !entry.mobileLink) return;
    if (mobileNav.scrollWidth <= mobileNav.clientWidth + 1) return;

    var link = entry.mobileLink;
    var targetLeft = link.offsetLeft - (mobileNav.clientWidth - link.offsetWidth) / 2;
    var maxLeft = mobileNav.scrollWidth - mobileNav.clientWidth;
    var clamped = Math.max(0, Math.min(maxLeft, targetLeft));

    if (Math.abs(mobileNav.scrollLeft - clamped) > 4) {
      mobileNav.scrollTo({
        left: clamped,
        behavior: prefersReducedMotion() ? 'auto' : 'smooth'
      });
    }
  }

  function setActiveSection(id) {
    if (!sectionMap[id]) return;
    var changed = id !== currentId;
    currentId = id;

    sectionEntries.forEach(function (entry) {
      var active = entry.id === id;
      if (entry.sidebarLink) {
        entry.sidebarLink.classList.toggle('is-active', active);
        if (active) entry.sidebarLink.setAttribute('aria-current', 'location');
        else entry.sidebarLink.removeAttribute('aria-current');
      }
      if (entry.mobileLink) {
        entry.mobileLink.classList.toggle('is-active', active);
        if (active) entry.mobileLink.setAttribute('aria-current', 'location');
        else entry.mobileLink.removeAttribute('aria-current');
      }
    });

    if (changed) {
      keepMobileLinkVisible(sectionMap[id]);
    }
  }

  function updateScrollSpy() {
    if (!sectionEntries.length) return;
    var maxScroll = root.scrollHeight - window.innerHeight;
    var scrollY = window.scrollY || window.pageYOffset || 0;

    if (maxScroll > 0 && scrollY >= maxScroll - 6) {
      setActiveSection(sectionEntries[sectionEntries.length - 1].id);
      return;
    }
    if (scrollY <= 12) {
      setActiveSection(sectionEntries[0].id);
      return;
    }

    var readingLine = Math.min(240, Math.max(120, window.innerHeight * 0.28));
    var chosen = sectionEntries[0].id;
    for (var i = 0; i < sectionEntries.length; i++) {
      var rect = sectionEntries[i].section.getBoundingClientRect();
      if (rect.top <= readingLine) {
        chosen = sectionEntries[i].id;
      } else {
        break;
      }
    }
    setActiveSection(chosen);
  }

  function queueUpdate() {
    if (scrollQueued) return;
    scrollQueued = true;
    window.requestAnimationFrame(function () {
      scrollQueued = false;
      updateScrollSpy();
    });
  }

  if (sectionEntries.length) {
    setActiveSection(sectionEntries[0].id);
    updateScrollSpy();
    window.addEventListener('scroll', queueUpdate, { passive: true });
    window.addEventListener('resize', queueUpdate);
    window.addEventListener('load', queueUpdate);
  }

  /* ---------------------- Project category filter ----------------------- */
  var filterBar = document.querySelector('.filter-bar');
  var filterTabs = filterBar
    ? Array.prototype.slice.call(filterBar.querySelectorAll('.filter-tab[data-filter]'))
    : [];
  var projectItems = Array.prototype.slice.call(
    document.querySelectorAll('.pub-list > li[data-cat]')
  );

  if (filterBar && filterTabs.length && projectItems.length) {
    var activeFilter = 'all';

    function triggerEnter(item) {
      item.classList.remove('is-entering');
      void item.offsetWidth;
      item.classList.add('is-entering');
      item.addEventListener('animationend', function onEnd() {
        item.classList.remove('is-entering');
      }, { once: true });
    }

    function applyFilter(nextFilter, animate) {
      var target = nextFilter || 'all';
      var changed = target !== activeFilter;
      activeFilter = target;

      filterTabs.forEach(function (tab) {
        var selected = tab.getAttribute('data-filter') === target;
        tab.classList.toggle('is-active', selected);
        tab.setAttribute('aria-selected', selected ? 'true' : 'false');
        tab.setAttribute('tabindex', selected ? '0' : '-1');
      });

      var shouldAnimate = Boolean(animate && changed && !prefersReducedMotion());
      projectItems.forEach(function (item) {
        var match = target === 'all' || item.getAttribute('data-cat') === target;
        item.hidden = !match;
        if (!match) {
          item.classList.remove('is-entering');
        } else if (shouldAnimate) {
          triggerEnter(item);
        }
      });

      updateScrollSpy();
      window.requestAnimationFrame(updateScrollSpy);
    }

    filterTabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        applyFilter(tab.getAttribute('data-filter'), true);
      });
    });

    filterBar.addEventListener('keydown', function (e) {
      var idx = filterTabs.indexOf(document.activeElement);
      if (idx === -1) return;

      var nextIdx = -1;
      if (e.key === 'ArrowRight') nextIdx = (idx + 1) % filterTabs.length;
      else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + filterTabs.length) % filterTabs.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = filterTabs.length - 1;
      else return;

      e.preventDefault();
      var nextTab = filterTabs[nextIdx];
      nextTab.focus();
      applyFilter(nextTab.getAttribute('data-filter'), true);
    });

    var initialTab = filterTabs.filter(function (t) { return t.classList.contains('is-active'); })[0];
    applyFilter(initialTab ? initialTab.getAttribute('data-filter') : 'all', false);
  }

  /* Update scroll-spy when disclosures expand/collapse */
  var disclosures = Array.prototype.slice.call(document.querySelectorAll('.disclosure'));
  disclosures.forEach(function (d) {
    d.addEventListener('toggle', queueUpdate);
  });
})();
