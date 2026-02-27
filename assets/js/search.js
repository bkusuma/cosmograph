/**
 * search.js — Client-side fuzzy search over Jekyll-generated JSON index
 *
 * - Fetches /search.json (built by Liquid at compile time)
 * - Scores results by weighted term frequency across title, tags, excerpt
 * - Highlights matched terms with <mark>
 * - ~100 lines, zero dependencies.
 */
(function () {
  'use strict';

  var input = document.getElementById('search-input');
  var resultsContainer = document.getElementById('search-results');
  if (!input || !resultsContainer) return;

  var index = null;
  var debounceTimer = null;

  // Fetch the JSON index
  fetch(input.getAttribute('data-index') || '/search.json')
    .then(function (res) { return res.json(); })
    .then(function (data) { index = data; })
    .catch(function () {
      resultsContainer.innerHTML = '<p class="search-empty">Could not load search index.</p>';
    });

  // Scoring weights
  var WEIGHTS = {
    title: 10,
    tags: 6,
    excerpt: 1
  };

  /**
   * Score a single document against query terms.
   */
  function scoreDoc(doc, terms) {
    var score = 0;
    var matched = false;

    terms.forEach(function (term) {
      var t = term.toLowerCase();

      // Title match
      if (doc.title && doc.title.toLowerCase().indexOf(t) !== -1) {
        score += WEIGHTS.title;
        matched = true;
      }

      // Tags match
      if (doc.tags) {
        doc.tags.forEach(function (tag) {
          if (tag.toLowerCase().indexOf(t) !== -1) {
            score += WEIGHTS.tags;
            matched = true;
          }
        });
      }

      // Excerpt match
      if (doc.excerpt && doc.excerpt.toLowerCase().indexOf(t) !== -1) {
        score += WEIGHTS.excerpt;
        matched = true;
      }
    });

    return matched ? score : 0;
  }

  /**
   * Highlight matched terms in a string.
   */
  function highlight(text, terms) {
    if (!text) return '';
    var escaped = terms.map(function (t) {
      return t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    });
    var regex = new RegExp('(' + escaped.join('|') + ')', 'gi');
    return text.replace(regex, '<mark>$1</mark>');
  }

  /**
   * Perform search and render results.
   */
  function search(query) {
    if (!index) return;

    var terms = query.trim().split(/\s+/).filter(function (t) {
      return t.length > 1;
    });

    if (terms.length === 0) {
      resultsContainer.innerHTML = '<p class="search-empty">Start typing to search the constellation...</p>';
      return;
    }

    // Score and sort
    var scored = index.map(function (doc) {
      return { doc: doc, score: scoreDoc(doc, terms) };
    }).filter(function (item) {
      return item.score > 0;
    }).sort(function (a, b) {
      return b.score - a.score;
    });

    if (scored.length === 0) {
      resultsContainer.innerHTML = '<p class="search-empty">No results found for "' +
        terms.join(' ').replace(/</g, '&lt;') + '"</p>';
      return;
    }

    var html = '<ul class="search-results">';
    scored.forEach(function (item, i) {
      var doc = item.doc;
      html += '<li class="search-result" style="animation-delay: ' + (i * 50) + 'ms">';
      html += '<div class="search-result__title"><a href="' + doc.url + '">' +
        highlight(doc.title, terms) + '</a></div>';
      if (doc.excerpt) {
        html += '<div class="search-result__excerpt">' + highlight(doc.excerpt, terms) + '</div>';
      }
      if (doc.tags && doc.tags.length > 0) {
        html += '<div class="search-result__tags">' + highlight(doc.tags.join(', '), terms) + '</div>';
      }
      html += '</li>';
    });
    html += '</ul>';

    resultsContainer.innerHTML = html;
  }

  // Debounced input listener
  input.addEventListener('input', function () {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(function () {
      search(input.value);
    }, 200);
  });
})();
