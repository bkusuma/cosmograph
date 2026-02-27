---
title: "Intersection Observer Patterns"
date: 2024-07-30
---

The Intersection Observer API is one of the most under-appreciated browser APIs. It eliminates scroll event listeners for visibility detection, runs off the main thread, and works perfectly for:

- **Lazy loading** — images, iframes, heavy components
- **Scroll-triggered animations** — reveal effects, staggered entrances
- **Infinite scroll** — loading more content when a sentinel enters view
- **Analytics** — tracking which sections users actually see

The key insight: set `rootMargin` to trigger slightly *before* elements enter the viewport, so animations feel seamless rather than reactive.
