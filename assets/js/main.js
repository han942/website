// Shared interactions for index.html, index_kr.html, and kr/index.html.
// Handles theme toggle, single .site-controls node reparenting across the
// 760px breakpoint, footer year, dual-nav scroll-spy, and accessible
// project category filter tabs (preserving Featured #1 span rules).
'use strict';

(function () {
  var root = document.documentElement;
  var reducedMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

  function prefersReducedMotion() {
    return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
  }

  /* -------------- Reparent single .site-controls at 760px --------------- */
  var controls = document.querySelector('.site-controls');
  var railSlot = document.getElementById('rail-controls-slot');
  var mobileSlot = document.getElementById('mobile-controls-slot');
  var mobileQuery = window.matchMedia ? window.matchMedia('(max-width: 759px)') : null;

  function placeControls() {
    if (!controls || !railSlot || !mobileSlot) return;
    var target = mobileQuery && mobileQuery.matches ? mobileSlot : railSlot;
    if (controls.parentNode !== target) {
      target.appendChild(controls);
    }
  }

  placeControls();
  if (mobileQuery) {
    if (typeof mobileQuery.addEventListener === 'function') {
      mobileQuery.addEventListener('change', placeControls);
    } else if (typeof mobileQuery.addListener === 'function') {
      mobileQuery.addListener(placeControls);
    }
  }

  /* ---------------------------- Theme toggle ---------------------------- */
  var themeButtons = Array.prototype.slice.call(
    document.querySelectorAll('.js-theme-toggle')
  );

  function updateThemeButtonLabels() {
    var isDark = root.getAttribute('data-theme') === 'dark';
    var isKo = root.getAttribute('lang') === 'ko';
    themeButtons.forEach(function (btn) {
      btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
      if (isKo) {
        btn.setAttribute('aria-label', isDark ? '라이트 모드로 전환' : '다크 모드로 전환');
      } else {
        btn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
      }
    });
  }

  updateThemeButtonLabels();

  themeButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      updateThemeButtonLabels();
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

  /* ------------------------ Dual-nav scroll-spy ------------------------- */
  var mobileNav = document.querySelector('.mobile-bar__nav');
  var sections = Array.prototype.slice.call(
    document.querySelectorAll('main section[id]')
  );

  var railLinksById = {};
  Array.prototype.slice.call(
    document.querySelectorAll('.rail-nav__link[href^="#"]')
  ).forEach(function (link) {
    var id = (link.getAttribute('href') || '').slice(1);
    if (id) railLinksById[id] = link;
  });

  var mobileLinksById = {};
  Array.prototype.slice.call(
    document.querySelectorAll('.mobile-nav__link[href^="#"]')
  ).forEach(function (link) {
    var id = (link.getAttribute('href') || '').slice(1);
    if (id) mobileLinksById[id] = link;
  });

  var sectionEntries = sections.map(function (section) {
    return {
      id: section.id,
      section: section,
      railLink: railLinksById[section.id] || null,
      mobileLink: mobileLinksById[section.id] || null
    };
  });

  var currentId = sectionEntries.length ? sectionEntries[0].id : null;
  var scrollQueued = false;

  function keepActiveVisibleInMobileNav(entry) {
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
    var activeEntry = null;
    for (var i = 0; i < sectionEntries.length; i++) {
      if (sectionEntries[i].id === id) {
        activeEntry = sectionEntries[i];
        break;
      }
    }
    if (!activeEntry) return;

    var changed = id !== currentId;
    currentId = id;

    sectionEntries.forEach(function (entry) {
      var active = entry.id === id;
      [entry.railLink, entry.mobileLink].forEach(function (link) {
        if (!link) return;
        link.classList.toggle('is-active', active);
        if (active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    });

    if (changed) {
      keepActiveVisibleInMobileNav(activeEntry);
    }
  }

  function updateScrollState() {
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

    var isMobile = Boolean(mobileQuery && mobileQuery.matches);
    var readingLine = isMobile
      ? 124
      : Math.min(240, Math.max(110, window.innerHeight * 0.25));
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
      updateScrollState();
    });
  }

  if (sectionEntries.length) {
    setActiveSection(sectionEntries[0].id);
    updateScrollState();
    window.addEventListener('scroll', queueUpdate, { passive: true });
    window.addEventListener('resize', queueUpdate);
    window.addEventListener('load', queueUpdate);
  }

  /* Smooth anchor clicks with viewport-matched offset */
  Array.prototype.slice.call(
    document.querySelectorAll('.rail-nav__link[href^="#"], .mobile-nav__link[href^="#"], .mobile-brand[href^="#"], .rail-name a[href^="#"]')
  ).forEach(function (link) {
    link.addEventListener('click', function (e) {
      var targetId = (link.getAttribute('href') || '').slice(1);
      var targetEl = targetId ? document.getElementById(targetId) : null;
      if (!targetEl) return;
      e.preventDefault();
      var offset = mobileQuery && mobileQuery.matches ? 100 : 40;
      var top = targetEl.getBoundingClientRect().top + (window.scrollY || 0) - offset;
      window.scrollTo({
        top: Math.max(0, top),
        behavior: prefersReducedMotion() ? 'auto' : 'smooth'
      });
      setActiveSection(targetId);
      if (history && typeof history.replaceState === 'function') {
        history.replaceState(null, '', '#' + targetId);
      }
    });
  });

  /* ---------------------- Project category filter ----------------------- */
  var filterBar = document.querySelector('.filter-bar');
  var filterTabs = filterBar
    ? Array.prototype.slice.call(filterBar.querySelectorAll('.filter-tab[data-filter]'))
    : [];
  var projectsGrid = document.querySelector('.projects-grid');
  var projectCards = projectsGrid
    ? Array.prototype.slice.call(projectsGrid.querySelectorAll('.project-card[data-cat]'))
    : [];

  if (filterBar && filterTabs.length && projectsGrid && projectCards.length) {
    function applyFilter(nextFilter) {
      var target = nextFilter || 'all';
      projectsGrid.setAttribute('data-active-filter', target);

      filterTabs.forEach(function (tab) {
        var selected = tab.getAttribute('data-filter') === target;
        tab.classList.toggle('is-active', selected);
        tab.setAttribute('aria-selected', selected ? 'true' : 'false');
        tab.setAttribute('tabindex', selected ? '0' : '-1');
      });

      projectCards.forEach(function (card) {
        var match = target === 'all' || card.getAttribute('data-cat') === target;
        card.hidden = !match;
      });

      queueUpdate();
    }

    filterTabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        applyFilter(tab.getAttribute('data-filter'));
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
      applyFilter(nextTab.getAttribute('data-filter'));
    });

    var initialTab = filterTabs.filter(function (t) {
      return t.classList.contains('is-active');
    })[0];
    applyFilter(initialTab ? initialTab.getAttribute('data-filter') : 'all');
  }
})();
