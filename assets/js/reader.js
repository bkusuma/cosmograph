/**
 * reader.js — Intersection Observer scroll storytelling + reading progress
 *
 * - Observes [data-reveal] elements and applies staggered entrance animations
 * - Drives the reading-progress bar via scroll position
 * - ~55 lines, zero dependencies.
 */
(function () {
  'use strict';

  // --- Intersection Observer for reveal animations ---
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');

        // Stagger children
        var siblings = entry.target.querySelectorAll('[data-stagger]');
        siblings.forEach(function (el, i) {
          el.style.transitionDelay = (i * 80) + 'ms';
          el.classList.add('revealed');
        });

        // Unobserve once revealed (one-shot animation)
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

  // --- Theme restoration (for pages without constellation.js) ---
  var savedTheme = localStorage.getItem('cosmograph-theme');
  if (savedTheme) {
    document.documentElement.setAttribute('data-theme', savedTheme);
  }

  // Theme toggle (duplicated here for non-constellation pages)
  var themeToggle = document.getElementById('theme-toggle');
  var themeSweep = document.getElementById('theme-sweep');
  var themes = ['dark', 'light', 'terminal'];

  if (themeToggle && !window._constellationThemeInit) {
    themeToggle.addEventListener('click', function () {
      var current = document.documentElement.getAttribute('data-theme') || 'dark';
      var idx = themes.indexOf(current);
      var next = themes[(idx + 1) % themes.length];

      if (themeSweep) {
        var rect = themeToggle.getBoundingClientRect();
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
    });
  }
})();
