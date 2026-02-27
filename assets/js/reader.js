/**
 * reader.js — Intersection Observer scroll storytelling + reading progress
 *
 * - Observes [data-reveal] elements and applies staggered entrance animations
 * - Drives the reading-progress bar via scroll position
 * - Handles hamburger nav toggle on mobile
 * - Respects prefers-reduced-motion
 * - Theme toggle fallback for non-constellation pages
 *
 * Zero dependencies.
 */
(function () {
  'use strict';

  var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // --- Intersection Observer for reveal animations ---
  if (prefersReducedMotion) {
    // Immediately reveal everything if user prefers reduced motion
    document.querySelectorAll('[data-reveal], [data-stagger]').forEach(function (el) {
      el.classList.add('revealed');
    });
  } else {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');

          var siblings = entry.target.querySelectorAll('[data-stagger]');
          siblings.forEach(function (el, i) {
            el.style.transitionDelay = (i * 80) + 'ms';
            el.classList.add('revealed');
          });

          observer.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.15,
      rootMargin: '0px 0px -60px 0px'
    });

    document.querySelectorAll('[data-reveal]').forEach(function (el) {
      observer.observe(el);
    });
  }

  // --- Reading progress bar ---
  var progressBar = document.getElementById('reading-progress-bar');
  if (progressBar) {
    var ticking = false;

    window.addEventListener('scroll', function () {
      if (!ticking) {
        requestAnimationFrame(function () {
          var scrollTop = window.scrollY || document.documentElement.scrollTop;
          var docHeight = document.documentElement.scrollHeight - window.innerHeight;
          var progress = docHeight > 0 ? scrollTop / docHeight : 0;
          progressBar.style.transform = 'scaleX(' + Math.min(progress, 1) + ')';
          ticking = false;
        });
        ticking = true;
      }
    });
  }

  // --- Hamburger nav toggle ---
  var burger = document.getElementById('nav-burger');
  var navLinks = document.getElementById('nav-links');

  if (burger && navLinks) {
    burger.addEventListener('click', function () {
      var isOpen = burger.getAttribute('aria-expanded') === 'true';
      burger.setAttribute('aria-expanded', String(!isOpen));
      navLinks.classList.toggle('open');
    });

    // Close nav when a link is clicked (mobile UX)
    navLinks.querySelectorAll('.site-nav__link').forEach(function (link) {
      link.addEventListener('click', function () {
        burger.setAttribute('aria-expanded', 'false');
        navLinks.classList.remove('open');
      });
    });
  }

  // --- Theme restoration ---
  var savedTheme = localStorage.getItem('cosmograph-theme');
  if (savedTheme) {
    document.documentElement.setAttribute('data-theme', savedTheme);
  }

  // --- Theme toggle for non-constellation pages ---
  // constellation.js sets window._constellationThemeInit; skip if already handled
  if (!window._constellationThemeInit) {
    var themeSweep = document.getElementById('theme-sweep');
    var themes = ['dark', 'light', 'terminal'];

    function cycleTheme(triggerEl) {
      var current = document.documentElement.getAttribute('data-theme') || 'dark';
      var idx = themes.indexOf(current);
      var next = themes[(idx + 1) % themes.length];

      if (themeSweep && !prefersReducedMotion) {
        var rect = triggerEl.getBoundingClientRect();
        themeSweep.style.left = rect.left + rect.width / 2 + 'px';
        themeSweep.style.top = rect.top + rect.height / 2 + 'px';
        themeSweep.style.width = '100px';
        themeSweep.style.height = '100px';
        themeSweep.style.marginLeft = '-50px';
        themeSweep.style.marginTop = '-50px';
        themeSweep.classList.add('active');

        setTimeout(function () {
          document.documentElement.setAttribute('data-theme', next);
          localStorage.setItem('cosmograph-theme', next);
          themeSweep.classList.remove('active');
        }, 350);
      } else {
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem('cosmograph-theme', next);
      }
    }

    var desktopToggle = document.getElementById('theme-toggle');
    var mobileToggle = document.getElementById('theme-toggle-mobile');

    if (desktopToggle) {
      desktopToggle.addEventListener('click', function () { cycleTheme(desktopToggle); });
    }
    if (mobileToggle) {
      mobileToggle.addEventListener('click', function () { cycleTheme(mobileToggle); });
    }
  }
})();
