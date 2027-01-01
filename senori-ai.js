/* Senori AI (phase 1, on-device, no API key, no server):
   - Learns from this browser only: viewed/downloaded categories and
     search words (localStorage, never sent anywhere).
   - "For You" section on homepage: category affinity + AI quality
     score (ai_score from publish pipeline, else icon/description/
     rating/download signals) + popularity.
   - Search results re-ranked by relevance + quality.
   Inspired by hybrid recommenders (LightFM/implicit on GitHub);
   a heavy ML model needs a backend + user data, so phase 1 runs
   the same signal blend locally with zero cost and zero secrets. */
(function () {
  'use strict';
  var KEY = 'senori-ai-history';
  function load() {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; }
  }
  function save(h) { try { localStorage.setItem(KEY, JSON.stringify(h)); } catch (e) {} }
  var hist = load();
  hist.cats = hist.cats || {}; hist.terms = hist.terms || {};

  function bump(map, k, n) { if (k) map[k] = (map[k] || 0) + n; }
  function slugify(name, pkg) {
    var s = String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');
    return s || String(pkg || '').replace(/\./g, '-');
  }
  function quality(a) {
    if (typeof a.ai_score === 'number') return a.ai_score;
    var q = 0;
    if (a.icon_url && a.icon_url.indexOf('app_logo.png') < 0) q += 25;
    q += Math.min(30, (a.description || '').length / 5);
    if (a.rating_avg) q += a.rating_avg * 6;
    q += Math.min(15, Math.log10(1 + (a.download_count || 0)) * 5);
    return q;
  }
  function affinity(a) {
    var s = (hist.cats[a.category] || 0) * 12;
    var words = String(a.name || '').toLowerCase().split(/[^a-z0-9]+/);
    words.forEach(function (w) { if (w.length > 2) s += (hist.terms[w] || 0) * 8; });
    return s;
  }

  /* Learn: card clicks, download clicks, searches (this browser only). */
  document.addEventListener('click', function (ev) {
    try {
      var t = ev.target;
      if (!t || !t.closest) return;
      var card = t.closest('.card');
      var dl = t.closest('.bigdl, .dlbtn, a.dl');
      if (!card && !dl) return;
      var text = (card ? card.textContent : document.body.textContent) || '';
      ['Games', 'Tools', 'Music', 'Social', 'Education', 'Apps', 'News'].forEach(function (c) {
        if (text.indexOf(c) >= 0) bump(hist.cats, c, dl ? 3 : 1);
      });
      save(hist);
    } catch (e) {}
  }, true);

  var appsCache = null;
  function fetchApps() {
    if (appsCache) return Promise.resolve(appsCache);
    return fetch('/apps-lite.json').then(function (r) { return r.json(); })
      .then(function (d) { appsCache = d.apps || d; return appsCache; })
      .catch(function () { return []; });
  }

  function renderForYou() {
    try {
      if ((location.pathname || '/').replace(/\/+$/, '') !== '') return;
      var view = document.getElementById('view');
      if (!view || document.getElementById('senoriForYou')) return;
      if (!view.children.length) return;
      fetchApps().then(function (apps) {
        if (!apps.length || document.getElementById('senoriForYou')) return;
        var top = apps.slice().sort(function (x, y) {
          return (affinity(y) + quality(y)) - (affinity(x) + quality(x));
        }).slice(0, 12);
        var sec = document.createElement('section');
        sec.id = 'senoriForYou';
        sec.setAttribute('aria-label', 'For You');
        sec.style.cssText = 'margin:18px 0 6px';
        var h = document.createElement('h2');
        h.textContent = 'For You';
        h.style.cssText = 'font-size:20px;margin:0 0 10px';
        sec.appendChild(h);
        var row = document.createElement('div');
        row.style.cssText = 'display:flex;gap:12px;overflow-x:auto;padding:4px 2px 10px';
        top.forEach(function (a) {
          var link = document.createElement('a');
          link.href = '/app/' + (a.slug || slugify(a.name, a.package_name));
          link.style.cssText = 'flex:0 0 96px;text-align:center;text-decoration:none;color:inherit';
          var img = document.createElement('img');
          img.loading = 'lazy'; img.alt = a.name + ' icon';
          img.src = a.icon_url || '/app_logo.png';
          img.style.cssText = 'width:64px;height:64px;border-radius:16px;object-fit:cover';
          var nm = document.createElement('div');
          nm.textContent = a.name;
          nm.style.cssText = 'font-size:12px;line-height:1.3;margin-top:6px;' +
            'display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden';
          var ct = document.createElement('div');
          ct.textContent = a.category || '';
          ct.style.cssText = 'font-size:11px;opacity:.65';
          link.appendChild(img); link.appendChild(nm); link.appendChild(ct);
          link.addEventListener('click', function () {
            bump(hist.cats, a.category, 2); save(hist);
          });
          row.appendChild(link);
        });
        sec.appendChild(row);
        view.insertBefore(sec, view.firstChild);
      });
    } catch (e) {}
  }

  /* Search re-rank: relevance to query + quality signals in the DOM. */
  var reranking = false;
  function rerankSearch() {
    try {
      if (reranking) return;
      var input = document.getElementById('soInput');
      var box = document.getElementById('soResults');
      if (!input || !box) return;
      var q = (input.value || '').trim().toLowerCase();
      if (q.length < 2 || box.children.length < 2) return;
      q.split(/\s+/).forEach(function (w) { if (w.length > 2) bump(hist.terms, w, 1); });
      save(hist);
      var items = Array.prototype.slice.call(box.children);
      function score(el) {
        var text = (el.textContent || '').toLowerCase();
        var s = 0;
        if (text.indexOf(q) === 0) s += 50;
        q.split(/\s+/).forEach(function (w) { if (w && text.indexOf(w) >= 0) s += 20; });
        var img = el.querySelector('img');
        if (img && img.src && img.src.indexOf('app_logo.png') < 0) s += 10;
        s += Math.min(10, text.length / 40);
        return s;
      }
      var sorted = items.slice().sort(function (x, y) { return score(y) - score(x); });
      if (sorted.every(function (el, i) { return el === items[i]; })) return;
      reranking = true;
      sorted.forEach(function (el) { box.appendChild(el); });
      setTimeout(function () { reranking = false; }, 50);
    } catch (e) { reranking = false; }
  }

  function init() {
    renderForYou();
    var view = document.getElementById('view');
    if (view && 'MutationObserver' in window) {
      var t = null;
      new MutationObserver(function () {
        clearTimeout(t); t = setTimeout(renderForYou, 700);
      }).observe(view, { childList: true });
    }
    var input = document.getElementById('soInput');
    if (input) input.addEventListener('input', function () {
      setTimeout(rerankSearch, 450);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
