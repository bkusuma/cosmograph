/**
 * constellation.js — Interactive SVG knowledge graph
 *
 * Reads Liquid-baked data attributes from SVG elements and adds:
 * - Hover halos with connected-node highlighting
 * - Click-to-navigate behavior
 * - Gentle spring-physics idle animation via requestAnimationFrame
 * - Theme-aware colors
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
      ox: ox,     // original x
      oy: oy,     // original y
      x: ox,      // current x (for animation)
      y: oy,
      vx: 0,
      vy: 0
    };
  });

  // --- Hover highlighting ---
  nodeGroups.forEach(function (g) {
    g.addEventListener('mouseenter', function () {
      var id = g.getAttribute('data-id');
      var node = nodeMap[id];
      if (!node) return;

      var connected = new Set(node.links);
      connected.add(id);

      // Dim unrelated nodes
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

      // Highlight connected edges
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

      // Update info panel
      if (infoPanel) {
        infoPanel.innerHTML =
          '<p><strong>' + g.querySelector('.node__label').textContent +
          '</strong> — connected to: ' + node.links.map(function (l) {
            var linked = nodeMap[l];
            return linked ? linked.el.querySelector('.node__label').textContent : l;
          }).join(', ') + '</p>';
      }
    });

    g.addEventListener('mouseleave', function () {
      // Reset all
      nodeGroups.forEach(function (n) {
        n.classList.remove('dimmed', 'active');
      });
      edges.forEach(function (e) {
        e.classList.remove('highlighted', 'dimmed');
      });
      if (infoPanel) {
        infoPanel.innerHTML = '<p class="constellation-page__hint">Hover over a node to see its connections</p>';
      }
    });
  });

  // --- Spring-physics idle animation ---
  var SPRING = 0.0002;
  var DAMPING = 0.97;
  var AMPLITUDE = 0.3; // max drift in SVG units
  var animating = true;

  // Give each node a small random initial velocity
  Object.keys(nodeMap).forEach(function (id) {
    var node = nodeMap[id];
    node.vx = (Math.random() - 0.5) * 0.02;
    node.vy = (Math.random() - 0.5) * 0.02;
  });

  function tick() {
    if (!animating) return;

    Object.keys(nodeMap).forEach(function (id) {
      var node = nodeMap[id];

      // Spring force back to origin
      var dx = node.ox - node.x;
      var dy = node.oy - node.y;
      node.vx += dx * SPRING;
      node.vy += dy * SPRING;

      // Small random perturbation
      node.vx += (Math.random() - 0.5) * 0.001;
      node.vy += (Math.random() - 0.5) * 0.001;

      // Damping
      node.vx *= DAMPING;
      node.vy *= DAMPING;

      // Clamp amplitude
      node.x += node.vx;
      node.y += node.vy;
      node.x = Math.max(node.ox - AMPLITUDE, Math.min(node.ox + AMPLITUDE, node.x));
      node.y = Math.max(node.oy - AMPLITUDE, Math.min(node.oy + AMPLITUDE, node.y));

      // Apply transform
      node.el.setAttribute('transform', 'translate(' + node.x.toFixed(2) + ', ' + node.y.toFixed(2) + ')');
    });

    // Update edge positions to follow nodes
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

  requestAnimationFrame(tick);

  // Pause animation when tab hidden
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      animating = false;
    } else {
      animating = true;
      requestAnimationFrame(tick);
    }
  });

  // --- Theme toggle ---
  var themeToggle = document.getElementById('theme-toggle');
  var themeSweep = document.getElementById('theme-sweep');
  var themes = ['dark', 'light', 'terminal'];

  // Restore saved theme
  var savedTheme = localStorage.getItem('cosmograph-theme');
  if (savedTheme && themes.indexOf(savedTheme) !== -1) {
    document.documentElement.setAttribute('data-theme', savedTheme);
  }

  if (themeToggle) {
    themeToggle.addEventListener('click', function (e) {
      var current = document.documentElement.getAttribute('data-theme') || 'dark';
      var idx = themes.indexOf(current);
      var next = themes[(idx + 1) % themes.length];

      // Sweep animation from button position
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
