---
title: "Constellation Engine"
date: 2024-11-20
tags: [svg, javascript, data-viz]
---

A zero-dependency system for rendering interactive knowledge graphs from YAML data using Liquid-templated SVG and vanilla JavaScript physics simulation.

<section data-reveal>

## Architecture

The engine reads node and edge definitions from `_data/` YAML files. Liquid iterates these at build time and emits SVG `<circle>` and `<line>` elements with data attributes encoding positions, weights, and relationships.

At runtime, JavaScript reads those attributes and drives:
- Hover-based highlighting of connected subgraphs
- Spring-physics idle animation using `requestAnimationFrame`
- Click-to-navigate deep linking

</section>

<section data-reveal>

## Key Decisions

**Percentage-based coordinates** ensure the graph is responsive without any resize calculations. The SVG `viewBox` normalizes everything to a 0-100 space.

**Golden-angle distribution** for the starfield background means the stars look random but never overlap, all computed at Sass compile time.

**No canvas, no WebGL** — pure SVG stays accessible, inspectable, and style-able via CSS.

</section>
