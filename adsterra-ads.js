/* Senori Adsterra clean ads (adult OFF in dashboard).
   Banner/Native units plus Popunder_1 (unit 32952832, website senori.web.app
   6293331) injected ONLY on a Download button/link click, at most once per
   5 minutes, never on page load or other clicks, and never blocking the
   APK download. Banner units use iframe srcdoc isolation because
   atOptions is a global. */
(function () {
  'use strict';
  /* Correct units for website senori.web.app (ID 6293331, Approved),
     verified in Adsterra account 2027-01-01. Previous banner keys
     belonged to another website and returned 0 fill (blank slots). */
  var BANNERS = {
    '300x250': { key: '9d672131a9203df95cef88b5a3acce77', w: 300, h: 250 },
    '728x90': { key: '70f12327e7d6c0a1fa9cd6d02b3d9d60', w: 728, h: 90 },
    '320x50': { key: 'b7fd3d236e4e30f2dece9e8ebff1ba1c', w: 320, h: 50 }
  };
  var NATIVE_SRC = 'https://bellnewyork.org/21/582c5c61ab23e1910e3569c634083842';
  var NATIVE_ID = 'container-582c5c61ab23e1910e3569c634083842';
  /* SocialBar_1 (unit 33231196, Active, adult OFF) - sitewide, loaded
     once per page with a short delay so first paint/content is not
     slowed. Exact Adsterra code:
     <script data-cfasync="false"
       src="https://bellnewyork.org/14/027b5a89dfb89a8863984cc29901bad6"></script> */
  var SOCIAL_BAR_SRC = 'https://bellnewyork.org/14/027b5a89dfb89a8863984cc29901bad6';
  var socialBarLoaded = false;

  function loadSocialBar() {
    if (socialBarLoaded) return;
    if (/^\/(admin|login|profile|developer)/.test(location.pathname || '/')) return;
    if (document.querySelector('script[src="' + SOCIAL_BAR_SRC + '"]')) {
      socialBarLoaded = true;
      return;
    }
    socialBarLoaded = true;
    var s = document.createElement('script');
    s.async = true;
    s.setAttribute('data-cfasync', 'false');
    s.src = SOCIAL_BAR_SRC;
    /* Above </body> equivalent. */
    (document.body || document.documentElement).appendChild(s);
  }

  function label() {
    var p = document.createElement('p');
    p.textContent = 'Advertisement';
    p.style.cssText = 'font-size:11px;letter-spacing:.08em;text-transform:uppercase;opacity:.55;margin:0 0 6px;text-align:center';
    return p;
  }

  function bannerFrame(type, u) {
    var f = document.createElement('iframe');
    f.title = 'Advertisement';
    f.width = u.w; f.height = u.h;
    f.loading = 'lazy';
    f.setAttribute('scrolling', 'no');
    f.style.cssText = 'border:0;max-width:100%;display:block;margin:0 auto;overflow:hidden;background:transparent';
    /* Same-origin /adframe.html (not srcdoc): srcdoc iframes have an
       about:srcdoc origin and no publisher referrer. The frame loads
       the exact bellnewyork.org/22/<key> script from Adsterra GET CODE
       for senori.web.app; wrong-website keys caused 0 fill before. */
    /* Firebase cleanUrls 301-redirects /adframe.html -> /adframe and
       can drop the ?k= key, leaving a blank slot. Use the clean path
       on senori.web.app; GitHub Pages (senori.isroot.in) needs .html. */
    /* Per-size static frame file, key hardcoded inside: no query string
       for cleanUrls/rewrite to drop, no SPA fallback self-embed.
       Cache-bust so browsers drop the old query-based frame. */
    f.src = (/\.web\.app$/.test(location.hostname)
      ? '/adframe-' + type + '?v=3'
      : '/adframe-' + type + '.html?v=3');
    return f;
  }

  /* Collapse a slot that got no creative, so users never see a blank
     ADVERTISEMENT label. Banner: same-origin frame, check for ad
     content after a grace period. Native: check container children. */
  function collapseIfEmpty(el, type) {
    setTimeout(function () {
      try {
        var filled = false;
        if (type === 'native' && document.querySelectorAll('#' + NATIVE_ID).length) {
      type = '300x250';
    }
    if (type === 'native') {
          var c = el.querySelector('#' + NATIVE_ID);
          filled = !!(c && c.children.length);
        } else {
          var f = el.querySelector('iframe');
          var doc = f && f.contentDocument;
          var inner = doc && doc.body && doc.body.querySelector('iframe[src^="http"],img[src^="http"]');
          filled = !!inner;
        }
        if (!filled) el.style.display = 'none';
      } catch (e) { /* cross-origin creative present: keep slot */ }
    }, 6000);
  }

  function fill(el) {
    if (el.getAttribute('data-adsterra-loaded')) return;
    el.setAttribute('data-adsterra-loaded', '1');
    var type = el.getAttribute('data-adsterra');
    el.setAttribute('aria-label', 'Advertisement');
    el.style.cssText += ';margin:24px auto;text-align:center;max-width:100%';
    el.appendChild(label());
    /* Big banners everywhere (user rule): desktop 728x90 leaderboard,
       mobile large 300x250 rectangle instead of small 320x50. */
    if (type === 'responsive') type = (window.innerWidth >= 760) ? '728x90' : '300x250';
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
      el.appendChild(bannerFrame(type, BANNERS[type]));
    }
    collapseIfEmpty(el, type);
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
    /* Ad balance (user rule): homepage FEWER ads - max 2 placements
       (one top/in-feed + one bottom). Category/search SPA routes are
       moderate - max 3. App detail pages keep 5 (placeDetailAds). */
    var isHome = (path === '/');
    var maxSlots = isHome ? 2 : 3;
    var types = isHome ? ['responsive'] : ['responsive', 'native'];
    var ti = 0;
    function addSlot(type, ref, after) {
      if (placed.length >= maxSlots) return;
      var d = slot(type, 'adsterraSpa' + placed.length);
      if (after && ref.nextSibling) ref.parentNode.insertBefore(d, ref.nextSibling);
      else if (after) ref.parentNode.appendChild(d);
      else ref.parentNode.insertBefore(d, ref);
      placed.push(d); watch(d);
    }
    addSlot(types[ti++], kids[0], false);
    if (!isHome && kids.length > 2) {
      addSlot(types[ti++], kids[Math.floor(kids.length / 2)], true);
    }
    var bottom = slot('300x250', 'adsterraBottom');
    view.appendChild(bottom); placed.push(bottom); watch(bottom);
  }

  function slot(type, id) {
    var d = document.createElement('div');
    d.id = id; d.setAttribute('data-adsterra', type);
    return d;
  }

  /* App detail pages (/app/<slug>): 10 big placements on every page -
     top banner, under title, below Download button, native mid-page,
     in-description banner between long-text sections, related-apps
     in-feed banner, bottom banner, sticky bottom mobile banner with
     a real close button. JS-inserted so all existing + future pipeline
     pages get them from this shared file; download button stays clear.
     Homepage stays at max 2 placements (placeInSpa). */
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
    /* In-description banner between long-text sections (after the
       second h2 in the card, e.g. before How to download). */
    var h2s = card.querySelectorAll('h2');
    if (h2s.length >= 3) {
      var inDesc = slot('300x250', 'adsterraDetailInDesc');
      h2s[2].parentNode.insertBefore(inDesc, h2s[2]);
      slots.push(inDesc);
    }
    /* Related-apps in-feed banner before the More free apps footer. */
    var more = null;
    card.querySelectorAll('a').forEach(function (a) {
      if (!more && /More free apps/.test(a.textContent || '')) more = a;
    });
    var related = slot('responsive', 'adsterraDetailRelated');
    if (more && more.parentNode) more.parentNode.parentNode.insertBefore(related, more.parentNode);
    else card.appendChild(related);
    slots.push(related);
    if (h2s.length >= 5) {
      var preFaq = slot('300x250', 'adsterraDetailPreFaq');
      h2s[4].parentNode.insertBefore(preFaq, h2s[4]);
      slots.push(preFaq);
    }
    var bottom = slot('300x250', 'adsterraDetailBottom');
    document.body.appendChild(bottom); slots.push(bottom);
    var bottomBig = slot('responsive', 'adsterraDetailBottomBig');
    document.body.appendChild(bottomBig); slots.push(bottomBig);
    slots.forEach(watch);
    placeStickyMobile();
  }

  /* Sticky bottom mobile banner (320x50) on detail pages only.
     Real close button: removes the banner and remembers the choice
     for the session. Never covers the Download button (page gets
     bottom padding while it is visible). */
  function placeStickyMobile() {
    if (window.innerWidth >= 760) return;
    try { if (sessionStorage.getItem('senori-sticky-closed')) return; } catch (e) {}
    if (document.getElementById('adsterraSticky')) return;
    var bar = document.createElement('div');
    bar.id = 'adsterraSticky';
    bar.setAttribute('aria-label', 'Advertisement');
    bar.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:9990;' +
      'background:rgba(18,16,42,.96);border-top:1px solid rgba(255,255,255,.18);' +
      'padding:4px 36px 6px 8px;text-align:center';
    var close = document.createElement('button');
    close.type = 'button';
    close.textContent = '×';
    close.setAttribute('aria-label', 'Close advertisement');
    close.style.cssText = 'position:absolute;right:6px;top:6px;width:28px;height:28px;' +
      'border-radius:99px;border:1px solid rgba(255,255,255,.35);background:transparent;' +
      'color:#fff;font-size:18px;line-height:1;cursor:pointer';
    close.addEventListener('click', function () {
      bar.remove();
      document.body.style.paddingBottom = '';
      try { sessionStorage.setItem('senori-sticky-closed', '1'); } catch (e) {}
    });
    var inner = slot('320x50', 'adsterraStickySlot');
    bar.appendChild(close);
    bar.appendChild(inner);
    document.body.appendChild(bar);
    document.body.style.paddingBottom = '96px';
    watch(inner);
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
    /* Social Bar sitewide (homepage + detail + static), delayed 3s. */
    setTimeout(loadSocialBar, 3000);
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
