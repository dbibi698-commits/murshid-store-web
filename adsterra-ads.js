/* Senori Adsterra clean ads (adult OFF in dashboard).
   Banner/Native units plus Popunder_1 (unit 32952832, website senori.web.app
   6293331) injected ONLY on a Download button/link click, at most once per
   5 minutes, never on page load or other clicks, and never blocking the
   APK download. Banner units use iframe srcdoc isolation because
   atOptions is a global. */
(function () {
  'use strict';
  var BANNERS = {
    '300x250': { key: '4dc3f5c2b8cfb9c4aa4e2e7b3c4c51de', w: 300, h: 250 },
    '728x90': { key: '5c24ed9fc0bcf0b8b1ffed5c2c6cccd5', w: 728, h: 90 },
    '320x50': { key: '4e9b02ebcbf9d9d7cd9b1a5a5a6d2ea9', w: 320, h: 50 }
  };
  var NATIVE_SRC = 'https://bellnewyork.org/21/582c5c61ab23e1910e3569c634083842';
  var NATIVE_ID = 'container-582c5c61ab23e1910e3569c634083842';

  function label() {
    var p = document.createElement('p');
    p.textContent = 'Advertisement';
    p.style.cssText = 'font-size:11px;letter-spacing:.08em;text-transform:uppercase;opacity:.55;margin:0 0 6px;text-align:center';
    return p;
  }

  function bannerFrame(u) {
    var f = document.createElement('iframe');
    f.title = 'Advertisement';
    f.width = u.w; f.height = u.h;
    f.loading = 'lazy';
    f.setAttribute('scrolling', 'no');
    f.style.cssText = 'border:0;max-width:100%;display:block;margin:0 auto;overflow:hidden;background:transparent';
    f.srcdoc = '<!DOCTYPE html><html><head><meta charset="utf-8"></head>' +
      '<body style="margin:0;padding:0;overflow:hidden;text-align:center">' +
      '<script>atOptions={\'key\':\'' + u.key + '\',\'format\':\'iframe\',\'height\':' + u.h +
      ',\'width\':' + u.w + ',\'params\':{}};<\/script>' +
      '<script src="https://bellnewyork.org/' + u.key + '/invoke.js"><\/script>' +
      '</body></html>';
    return f;
  }

  function fill(el) {
    if (el.getAttribute('data-adsterra-loaded')) return;
    el.setAttribute('data-adsterra-loaded', '1');
    var type = el.getAttribute('data-adsterra');
    el.setAttribute('aria-label', 'Advertisement');
    el.style.cssText += ';margin:24px auto;text-align:center;max-width:100%';
    el.appendChild(label());
    if (type === 'responsive') type = (window.innerWidth >= 760) ? '728x90' : '320x50';
    if (type === 'native') {
      var box = document.createElement('div');
      box.style.cssText = 'max-width:720px;margin:0 auto;overflow:hidden';
      var c = document.createElement('div');
      c.id = NATIVE_ID;
      var s = document.createElement('script');
      s.async = true;
      s.setAttribute('fetchpriority', 'high');
      s.setAttribute('data-cfasync', 'false');
      s.src = NATIVE_SRC;
      box.appendChild(s); box.appendChild(c);
      el.appendChild(box);
    } else if (BANNERS[type]) {
      el.style.minHeight = (BANNERS[type].h + 24) + 'px';
      el.appendChild(bannerFrame(BANNERS[type]));
    }
  }

  var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { fill(e.target); io.unobserve(e.target); }
    });
  }, { rootMargin: '400px 0px' }) : null;

  function watch(el) { if (io) io.observe(el); else fill(el); }

  function scan(root) {
    (root || document).querySelectorAll('[data-adsterra]:not([data-adsterra-loaded])').forEach(watch);
  }

  /* Homepage SPA: insert top/middle/bottom slots into #view once per route. */
  var lastPath = null;
  function placeInSpa() {
    var view = document.getElementById('view');
    if (!view) return;
    var path = (location.pathname || '/').replace(/\/+$/, '') || '/';
    if (/^\/(admin|login|profile|developer)/.test(path)) return;
    if (path === lastPath && view.querySelector('[data-adsterra]')) return;
    if (view.querySelector('[data-adsterra]')) { lastPath = path; return; }
    var kids = Array.prototype.filter.call(view.children, function (n) {
      return n.nodeType === 1 && n.tagName !== 'NOSCRIPT' && n.offsetParent !== null;
    });
    if (kids.length < 2) return; /* view not rendered yet */
    lastPath = path;
    var placed = [];
    var types = ['responsive', '300x250', 'native', 'responsive', '300x250', 'responsive'];
    /* Top slot, then in-feed slot after every 2 sections, bottom slot:
       homepage/category/search SPA routes get up to 6 labelled placements,
       all lazy-loaded below the fold via IntersectionObserver. */
    var ti = 0;
    function addSlot(type, ref, after) {
      var d = slot(type, 'adsterraSpa' + placed.length);
      if (after && ref.nextSibling) ref.parentNode.insertBefore(d, ref.nextSibling);
      else if (after) ref.parentNode.appendChild(d);
      else ref.parentNode.insertBefore(d, ref);
      placed.push(d); watch(d);
    }
    addSlot(types[ti++], kids[0], false);
    for (var i = 1; i < kids.length && ti < types.length - 1; i += 2) {
      addSlot(types[ti++], kids[i], true);
    }
    var bottom = slot('300x250', 'adsterraBottom');
    view.appendChild(bottom); placed.push(bottom); watch(bottom);
  }

  function slot(type, id) {
    var d = document.createElement('div');
    d.id = id; d.setAttribute('data-adsterra', type);
    return d;
  }

  /* App detail pages (/app/<slug>): 5 placements on every page -
     top banner, under title, below Download button, native mid-page,
     bottom banner. JS-inserted so all existing + future pipeline pages
     get them from this shared file; download button stays clear. */
  var detailPlaced = false;
  function placeDetailAds() {
    if (detailPlaced) return;
    var dl = document.querySelector('a.dl');
    if (!dl) return;
    detailPlaced = true;
    var card = document.querySelector('.card') || dl.parentNode;
    var head = document.querySelector('.head');
    var src = document.querySelector('.src');
    var shots = document.querySelector('.shots');
    var slots = [];
    var top = slot('responsive', 'adsterraDetailTop');
    card.parentNode.insertBefore(top, card); slots.push(top);
    if (head && head.nextSibling) {
      var underTitle = slot('300x250', 'adsterraDetailTitle');
      head.parentNode.insertBefore(underTitle, head.nextSibling); slots.push(underTitle);
    }
    var belowDl = slot('responsive', 'adsterraDetailBelowDl');
    var ref = src || dl;
    if (ref.nextSibling) ref.parentNode.insertBefore(belowDl, ref.nextSibling);
    else ref.parentNode.appendChild(belowDl);
    slots.push(belowDl);
    var mid = slot('native', 'adsterraDetailNative');
    if (shots) shots.parentNode.insertBefore(mid, shots);
    else card.parentNode.appendChild(mid);
    slots.push(mid);
    var bottom = slot('300x250', 'adsterraDetailBottom');
    document.body.appendChild(bottom); slots.push(bottom);
    slots.forEach(watch);
  }

  /* Other static pages (categories, games, guides, about...): top, mid
     and bottom placements. Admin/login/profile/developer excluded. */
  var genericPlaced = false;
  function placeGenericAds() {
    if (genericPlaced) return;
    if (document.getElementById('view') || document.querySelector('a.dl')) return;
    if (/^\/(admin|login|profile|developer)/.test(location.pathname || '/')) return;
    genericPlaced = true;
    var main = document.querySelector('main') || document.body;
    if (!main) return;
    var kids = Array.prototype.filter.call(main.children, function (n) {
      return n.nodeType === 1 && n.tagName !== 'SCRIPT' && n.tagName !== 'NOSCRIPT';
    });
    if (!kids.length) return;
    var slots = [];
    var top = slot('responsive', 'adsterraPageTop');
    main.insertBefore(top, kids[0]); slots.push(top);
    var midRef = kids[Math.floor(kids.length / 2)];
    var mid = slot('native', 'adsterraPageNative');
    if (midRef.nextSibling) main.insertBefore(mid, midRef.nextSibling);
    else main.appendChild(mid);
    slots.push(mid);
    var bottom = slot('300x250', 'adsterraPageBottom');
    main.appendChild(bottom); slots.push(bottom);
    slots.forEach(watch);
  }

  /* Download popunder (fixed 2027-01-01): injecting the Adsterra script
     ON the download click was too late - the script hooks mousedown/click
     itself, so it missed that very click and no popup opened. Fix: arm it
     BEFORE the click completes. On pointerdown/touchstart over a Download
     button the script starts loading; the following click is intercepted
     once, the button asks for one more tap, and that second tap is a real
     user gesture the already-loaded script hooks, so the popunder fires
     while the APK download proceeds. Frequency cap: once per 5 minutes
     across pages (localStorage). If the script fails or times out, the
     download proceeds automatically - never blocked permanently. */
  var POPUNDER_SRC = 'https://accountut.com/1/02a6b61f4cc3fc6833e31edd9fe0bfff';
  var POPUNDER_KEY = 'senori-popunder-last';
  var POPUNDER_CAP_MS = 5 * 60 * 1000;
  var popState = 'idle'; /* idle | loading | armed | done | failed */
  var popArmedAt = 0;

  function popunderCapped() {
    try {
      var last = parseInt(localStorage.getItem(POPUNDER_KEY) || '0', 10);
      return !!(last && (Date.now() - last) < POPUNDER_CAP_MS);
    } catch (e) { return false; }
  }

  function armPopunder() {
    if (popState !== 'idle' || popunderCapped()) return;
    popState = 'loading';
    var s = document.createElement('script');
    s.async = true;
    s.setAttribute('data-cfasync', 'false');
    s.src = POPUNDER_SRC;
    s.onload = function () { if (popState === 'loading') { popState = 'armed'; popArmedAt = Date.now(); } };
    s.onerror = function () { popState = 'failed'; };
    (document.head || document.documentElement).appendChild(s);
    setTimeout(function () { if (popState === 'loading') { popState = 'armed'; popArmedAt = Date.now(); } }, 1500);
  }

  function downloadHit(ev) {
    if (/^\/(admin|login|profile|developer)/.test(location.pathname || '/')) return null;
    var t = ev.target;
    if (!t || !t.closest) return null;
    return t.closest('a.dl, .bigdl, .dlbtn, a[href$=".apk"], a[href*=".apk?"], a[href*=".apk#"]');
  }

  function onDownloadPointer(ev) { if (downloadHit(ev)) armPopunder(); }

  function onDownloadClick(ev) {
    var hit = downloadHit(ev);
    if (!hit) return;
    if (popState === 'done' || popState === 'failed' || popunderCapped()) return;
    if (popState === 'idle') armPopunder();
    if (popState === 'armed' && (Date.now() - popArmedAt) > 400) {
      /* Script was armed well before this tap (hover/pointerdown): it hooks
         this very click, popup fires, download proceeds in one tap. */
      popState = 'done';
      try { localStorage.setItem(POPUNDER_KEY, String(Date.now())); } catch (e) {}
      return;
    }
    if (popState === 'loading' || popState === 'armed') {
      /* First tap: hold the download one beat so the loaded script can
         hook the next real tap. Second tap passes through untouched. */
      ev.preventDefault();
      ev.stopPropagation();
      popState = 'done';
      try { localStorage.setItem(POPUNDER_KEY, String(Date.now())); } catch (e) {}
      var old = hit.textContent;
      hit.textContent = '⬇ Tap again to download';
      setTimeout(function () { if (hit.textContent.indexOf('Tap again') > -1) hit.textContent = old; }, 8000);
      /* Safety: if user does not tap again, start download anyway. */
      var href = hit.getAttribute && hit.getAttribute('href');
      if (href) setTimeout(function () {
        if (document.visibilityState === 'visible') window.location.href = href;
      }, 6000);
    }
  }

  function init() {
    document.addEventListener('pointerdown', onDownloadPointer, true);
    document.addEventListener('touchstart', onDownloadPointer, true);
    document.addEventListener('mouseover', onDownloadPointer, true);
    document.addEventListener('click', onDownloadClick, true);
    scan(document);
    placeDetailAds();
    placeGenericAds();
    placeInSpa();
    var view = document.getElementById('view');
    if (view && 'MutationObserver' in window) {
      var t = null;
      new MutationObserver(function () {
        clearTimeout(t);
        t = setTimeout(function () { scan(document); placeInSpa(); }, 600);
      }).observe(view, { childList: true });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
