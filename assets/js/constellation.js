/**
 * constellation.js — Interactive SVG knowledge graph
 *
 * Reads Liquid-baked data attributes from SVG elements and adds:
 * - Hover halos with connected-node highlighting (pointer devices)
 * - Tap-to-select with toggle behavior (touch devices)
 * - Gentle spring-physics idle animation via requestAnimationFrame
 * - Theme switching with sweep animation
 * - Reduced-motion awareness
 *
 * Zero dependencies.
 */
(function () {
  'use strict';

  var svg = document.getElementById('constellation');
  if (!svg) return;

  var nodeGroups = svg.querySelectorAll('.node');
  var edges = svg.querySelectorAll('.edge');
  var infoPanel = document.getElementById('node-info');

  // Detect touch-primary device
  var isTouch = window.matchMedia('(pointer: coarse)').matches;
  // Detect reduced-motion preference
  var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Mark that constellation.js owns the theme toggle
  window._constellationThemeInit = true;

  // Parse node data from SVG attributes into a lookup map
  var nodeMap = {};
  nodeGroups.forEach(function (g) {
    var id = g.getAttribute('data-id');
    var links = (g.getAttribute('data-links') || '').split(',').filter(Boolean);
    var transform = g.getAttribute('transform');
    var match = transform.match(/translate\(\s*([\d.]+)\s*,\s*([\d.]+)\s*\)/);
    var ox = match ? parseFloat(match[1]) : 0;
    var oy = match ? parseFloat(match[2]) : 0;

    nodeMap[id] = {
      el: g,
      id: id,
      links: links,
      ox: ox,
      oy: oy,
      x: ox,
      y: oy,
      vx: 0,
      vy: 0
    };
  });

  // --- Shared highlight/reset logic ---
  function highlightNode(id) {
    var node = nodeMap[id];
    if (!node) return;

    var connected = new Set(node.links);
    connected.add(id);

    nodeGroups.forEach(function (other) {
      var otherId = other.getAttribute('data-id');
      if (connected.has(otherId)) {
        other.classList.remove('dimmed');
        other.classList.add('active');
      } else {
        other.classList.add('dimmed');
        other.classList.remove('active');
      }
    });

    edges.forEach(function (edge) {
      var from = edge.getAttribute('data-from');
      var to = edge.getAttribute('data-to');
      if ((from === id && connected.has(to)) || (to === id && connected.has(from))) {
        edge.classList.add('highlighted');
        edge.classList.remove('dimmed');
      } else {
        edge.classList.add('dimmed');
        edge.classList.remove('highlighted');
      }
    });

    if (infoPanel) {
      var g = node.el;
      infoPanel.innerHTML =
        '<p><strong>' + g.querySelector('.node__label').textContent +
        '</strong> — connected to: ' + node.links.map(function (l) {
          var linked = nodeMap[l];
          return linked ? linked.el.querySelector('.node__label').textContent : l;
        }).join(', ') + '</p>';
    }
  }

  function resetHighlight() {
    nodeGroups.forEach(function (n) {
      n.classList.remove('dimmed', 'active', 'touch-selected');
    });
    edges.forEach(function (e) {
      e.classList.remove('highlighted', 'dimmed');
    });
    if (infoPanel) {
      infoPanel.innerHTML = isTouch
        ? '<p class="constellation-page__hint">Tap a node to see its connections</p>'
        : '<p class="constellation-page__hint">Hover over a node to see its connections</p>';
    }
  }

  // Set initial hint text for touch
  if (isTouch && infoPanel) {
    infoPanel.innerHTML = '<p class="constellation-page__hint">Tap a node to see its connections</p>';
  }

  // --- Pointer (mouse) interaction ---
  if (!isTouch) {
    nodeGroups.forEach(function (g) {
      g.addEventListener('mouseenter', function () {
        highlightNode(g.getAttribute('data-id'));
      });
      g.addEventListener('mouseleave', function () {
        resetHighlight();
      });
    });
  }

  // --- Touch interaction: tap to toggle ---
  var selectedNodeId = null;

  if (isTouch) {
    nodeGroups.forEach(function (g) {
      g.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();

        var id = g.getAttribute('data-id');

        if (selectedNodeId === id) {
          // Tap same node again → deselect
          selectedNodeId = null;
          resetHighlight();
        } else {
          // Select new node
          selectedNodeId = id;
          resetHighlight();
          g.classList.add('touch-selected');
          highlightNode(id);
        }
      });
    });

    // Tap on empty SVG area → deselect
    svg.addEventListener('click', function (e) {
      if (e.target === svg || e.target.tagName === 'line') {
        selectedNodeId = null;
        resetHighlight();
      }
    });
  }

  // --- Spring-physics idle animation ---
  var SPRING = 0.0002;
  var DAMPING = 0.97;
  var AMPLITUDE = 0.3;
  var animating = !prefersReducedMotion;

  if (!prefersReducedMotion) {
    Object.keys(nodeMap).forEach(function (id) {
      var node = nodeMap[id];
      node.vx = (Math.random() - 0.5) * 0.02;
      node.vy = (Math.random() - 0.5) * 0.02;
    });
  }

  function tick() {
    if (!animating) return;

    Object.keys(nodeMap).forEach(function (id) {
      var node = nodeMap[id];

      var dx = node.ox - node.x;
      var dy = node.oy - node.y;
      node.vx += dx * SPRING;
      node.vy += dy * SPRING;

      node.vx += (Math.random() - 0.5) * 0.001;
      node.vy += (Math.random() - 0.5) * 0.001;

      node.vx *= DAMPING;
      node.vy *= DAMPING;

      node.x += node.vx;
      node.y += node.vy;
      node.x = Math.max(node.ox - AMPLITUDE, Math.min(node.ox + AMPLITUDE, node.x));
      node.y = Math.max(node.oy - AMPLITUDE, Math.min(node.oy + AMPLITUDE, node.y));

      node.el.setAttribute('transform', 'translate(' + node.x.toFixed(2) + ', ' + node.y.toFixed(2) + ')');
    });

    edges.forEach(function (edge) {
      var fromNode = nodeMap[edge.getAttribute('data-from')];
      var toNode = nodeMap[edge.getAttribute('data-to')];
      if (fromNode && toNode) {
        edge.setAttribute('x1', fromNode.x.toFixed(2));
        edge.setAttribute('y1', fromNode.y.toFixed(2));
        edge.setAttribute('x2', toNode.x.toFixed(2));
        edge.setAttribute('y2', toNode.y.toFixed(2));
      }
    });

    requestAnimationFrame(tick);
  }

  if (!prefersReducedMotion) {
    requestAnimationFrame(tick);
  }

  // Pause animation when tab hidden
  document.addEventListener('visibilitychange', function () {
    if (prefersReducedMotion) return;
    if (document.hidden) {
      animating = false;
    } else {
      animating = true;
      requestAnimationFrame(tick);
    }
  });

  // --- Theme toggle (shared helper) ---
  var themeSweep = document.getElementById('theme-sweep');
  var themes = ['dark', 'light', 'terminal'];

  // Restore saved theme
  var savedTheme = localStorage.getItem('cosmograph-theme');
  if (savedTheme && themes.indexOf(savedTheme) !== -1) {
    document.documentElement.setAttribute('data-theme', savedTheme);
  }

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

  // Bind both desktop and mobile toggle buttons
  var desktopToggle = document.getElementById('theme-toggle');
  var mobileToggle = document.getElementById('theme-toggle-mobile');

  if (desktopToggle) {
    desktopToggle.addEventListener('click', function () { cycleTheme(desktopToggle); });
  }
  if (mobileToggle) {
    mobileToggle.addEventListener('click', function () { cycleTheme(mobileToggle); });
  }
})();
