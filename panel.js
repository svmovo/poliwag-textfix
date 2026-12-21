// By svmovo - Poliwag Text Fix: the arrow at the top right and the panel it opens (Dec 20).
// The arrow is the only thing on the page until he presses it; the panel is the extension's own
// popup page, framed, so there is one UI to maintain and he never has to open the toolbar again.
(function () {
  if (window.__pwtPanel) return;
  if (!/(^|\.)appen-maven\.com$/i.test(location.hostname)) return;
  window.__pwtPanel = true;
  var DOC = document;

  var S = { open: false, w: 460, y: 8 };
  function store(o) { try { chrome.storage.local.set(o); } catch (e) {} }

  var host = DOC.createElement('pw-panel');
  host.id = 'pw-panel';
  host.style.cssText = 'all:initial;position:fixed;top:0;left:0;width:0;height:0;z-index:2147483002;pointer-events:none';
  var sh = host.attachShadow({ mode: 'open' });
  sh.innerHTML = '<style>' +
    ':host{all:initial}*{box-sizing:border-box;margin:0;padding:0}' +
    '.arw{pointer-events:auto;position:fixed;width:26px;height:30px;display:flex;align-items:center;justify-content:center;cursor:pointer;background:#111c2b;border:1px solid rgba(150,190,235,.22);border-right:0;border-radius:9px 0 0 9px;color:#cfe2f5;touch-action:none;opacity:.92;z-index:3;box-shadow:0 1px 4px rgba(0,0,0,.35)}' +
    '.arw:hover{opacity:1;filter:brightness(1.15)}' +
    '.arw svg{transition:transform .16s}' +
    '.arw.open svg{transform:rotate(180deg)}' +
    '.drw{pointer-events:auto;position:fixed;top:0;right:0;height:100vh;background:#0d1522;border-left:1px solid rgba(150,190,235,.22);display:flex;flex-direction:column;overflow:hidden;z-index:2}' +
    '.drw[hidden]{display:none!important}' +
    '.rz{position:absolute;left:0;top:0;width:6px;height:100%;cursor:ew-resize;background:transparent;touch-action:none}' +
    '.rz:hover{background:rgba(120,200,255,.18)}' +
    'iframe{width:100%;height:100%;border:0;background:#0d1522;display:block}' +
    '</style>' +
    '<div class="arw" id="arw" title="Poliwag Text Fix">' +
      '<svg id="arwChev" viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3.5L5.5 8 10 12.5"/></svg>' +
      '<svg id="arwX" viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="display:none"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7"/></svg>' +
    '</div>' +
    '<div class="drw" id="drw" hidden><div class="rz" id="rz" title="Resize"></div><iframe id="fr" title="Poliwag Text Fix"></iframe></div>';
  try {
    var stale = DOC.getElementById('pw-panel');
    if (stale && stale !== host) stale.parentNode.removeChild(stale);
  } catch (e) {}
  DOC.documentElement.appendChild(host);
  var $ = function (id) { return sh.getElementById(id); };
  var arw = $('arw'), drw = $('drw'), fr = $('fr'), rz = $('rz'), chev = $('arwChev'), cross = $('arwX');

  function clampY(y) { return Math.max(4, Math.min(y, window.innerHeight - 34)); }
  function apply() {
    arw.style.top = clampY(S.y) + 'px';
    arw.style.right = '0px';   // always the top right corner, never slides left when the panel opens
    if (S.open) { drw.style.width = Math.max(320, Math.min(S.w, Math.round(window.innerWidth * 0.92))) + 'px'; }
    arw.classList.toggle('open', S.open);
    if (chev && cross) { chev.style.display = S.open ? 'none' : ''; cross.style.display = S.open ? '' : 'none'; }
    arw.title = S.open ? 'Close Poliwag Text Fix' : 'Poliwag Text Fix';
  }
  function open() {
    S.open = true;
    if (!fr.src) { try { fr.src = chrome.runtime.getURL('popup.html'); } catch (e) { fr.src = 'popup.html'; } }
    drw.hidden = false;
    apply();
  }
  function close() { S.open = false; drw.hidden = true; apply(); }

  var drag = null;
  arw.addEventListener('pointerdown', function (e) {
    e.preventDefault(); e.stopPropagation();
    drag = { dy: e.clientY - arw.offsetTop, y0: e.clientY, moved: false };
    try { arw.setPointerCapture(e.pointerId); } catch (x) {}
  });
  arw.addEventListener('pointermove', function (e) {
    if (!drag) return;
    if (Math.abs(e.clientY - drag.y0) > 3) drag.moved = true;
    if (!drag.moved) return;
    S.y = clampY(e.clientY - drag.dy);
    apply();
  });
  arw.addEventListener('pointerup', function () {
    if (!drag) return;
    var moved = drag.moved; drag = null;
    if (moved) { store({ pwtArrowY: S.y }); return; }
    if (S.open) { close(); store({ pwtPanelOpen: false }); } else { open(); store({ pwtPanelOpen: true }); }
  });

  var rsz = null;
  rz.addEventListener('pointerdown', function (e) {
    e.preventDefault(); e.stopPropagation();
    rsz = { x: e.clientX, w: drw.offsetWidth };
    try { rz.setPointerCapture(e.pointerId); } catch (x) {}
  });
  rz.addEventListener('pointermove', function (e) {
    if (!rsz) return;
    S.w = Math.max(320, Math.min(rsz.w + (rsz.x - e.clientX), Math.round(window.innerWidth * 0.92)));
    apply();
  });
  rz.addEventListener('pointerup', function () {
    if (!rsz) return;
    rsz = null;
    store({ pwtPanelW: Math.round(S.w) });
  });

  window.addEventListener('resize', apply);
  DOC.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && S.open) { close(); store({ pwtPanelOpen: false }); }
  }, true);

  try {
    chrome.storage.local.get({ pwtPanelOpen: false, pwtPanelW: 460, pwtArrowY: 8 }, function (v) {
      S.w = Math.max(320, Math.min(Number(v.pwtPanelW) || 460, Math.round(window.innerWidth * 0.92)));
      S.y = Number(v.pwtArrowY) || 8;
      if (v.pwtPanelOpen) open(); else apply();
    });
  } catch (e) { apply(); }
})();
