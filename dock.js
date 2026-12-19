// By svmovo - Poliwag Text Fix: the floating words window on the Maven page (Dec 18).
// Only this card floats: the letter pad, the word chips, and the replace box. Everything else lives in the popup.
(function () {
  if (window.__pwtDock) return;
  var DOC = document;
  // only on the Maven page: the letters card is the one thing this extension draws there
  if (!/(^|\.)appen-maven\.com$/i.test(location.hostname)) return;
  window.__pwtDock = true;

  var DEF_PAD = ['\u0642', '\u0636', '\u0638', '\u0627', '\u0622', '\u064A'];
  var S = { pad: DEF_PAD.slice(), pos: null, size: null, open: false };

  function store(o) { try { chrome.storage.local.set(o); } catch (e) {} }
  function load() {
    try {
      chrome.storage.local.get({ pwtPad: DEF_PAD, pwtDockPos: null, pwtDockSize: null, pwtDockOpen: false }, function (v) {
        if (Array.isArray(v.pwtPad) && v.pwtPad.length) S.pad = v.pwtPad.filter(function (x) { return String(x || '').length; });
        S.pos = v.pwtDockPos || null;
        S.size = v.pwtDockSize || null;
        S.open = !!v.pwtDockOpen;
        draw();
      });
    } catch (e) { draw(); }
  }
  try {
    chrome.storage.onChanged.addListener(function (ch) {
      if (ch.pwtPad) S.pad = (ch.pwtPad.newValue || []).filter(function (x) { return String(x || '').length; });
      draw();
    });
  } catch (e) {}

  var host = DOC.createElement('pw-dock');
  host.id = 'pw-dock';
  host.style.cssText = 'all:initial;position:fixed;top:0;left:0;width:0;height:0;z-index:2147483001;pointer-events:none';
  var sh = host.attachShadow({ mode: 'open' });
  sh.innerHTML = '<style>' +
    ':host{all:initial}*{box-sizing:border-box;margin:0;padding:0}' +
    '.win{pointer-events:auto;position:fixed;display:inline-flex;flex-direction:column;width:auto;max-width:92vw;padding:11px 7px 7px;border-radius:12px;background:#111c2b;border:1px solid rgba(150,190,235,.22);box-shadow:none;color:#e6ecf5;font:13px/1.25 "Segoe UI",Tahoma,"Noto Naskh Arabic",Arial,sans-serif;direction:rtl;overflow:visible}' +
    '.win[hidden]{display:none!important}' +
    '.body{display:flex;flex-direction:column;gap:6px;overflow:visible}' +
    '.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}' +
    '.pad{height:30px;min-width:34px;padding:0 6px;border-radius:8px;border:1px solid rgba(150,190,235,.18);background:rgba(255,255,255,.06);color:#e6ecf5;font:600 15px "Segoe UI",Tahoma,sans-serif;cursor:pointer;transition:filter .12s,transform .1s}' +
    '.pad:hover{filter:brightness(1.18)}.pad:active{transform:scale(.95)}' +
    '.grip{position:absolute;top:2px;right:2px;width:12px;height:12px;cursor:move;opacity:.55;border-radius:4px;background:radial-gradient(circle, rgba(255,255,255,.55) 1px, transparent 1.6px) 0 0/5px 5px;touch-action:none}' +
    '.grip:hover{opacity:.9}' +
    '.rsz{position:absolute;bottom:0;left:0;width:14px;height:14px;cursor:nwse-resize;opacity:.35;border-left:1px solid rgba(150,190,235,.5);border-bottom:1px solid rgba(150,190,235,.5);border-bottom-left-radius:12px;touch-action:none}' +
    '.rsz:hover{opacity:.8}' +
    '</style>' +
    '<div class="win" id="win" hidden>' +
      '<div class="grip" id="grip" title="Drag"></div>' +
      '<div class="body" id="body"></div>' +
      '<div class="rsz" id="rsz" title="Resize"></div>' +
    '</div>';
  DOC.documentElement.appendChild(host);
  var $ = function (id) { return sh.getElementById(id); };
  var win = $('win'), body = $('body');

  function el(tag, cls, txt) { var e = DOC.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function act(o) { try { DOC.dispatchEvent(new CustomEvent('pwt-dock', { detail: JSON.stringify(o) })); } catch (e) {} }

  function draw() {
    body.innerHTML = '';
    body.appendChild(secPad());
    if (S.open) open(); else close();
  }

  function secPad() {
    var s = el('section', 'sec');
    var g = el('div', 'grid');
    S.pad.forEach(function (t) {
      var b = el('button', 'pad', String(t));
      b.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
      b.addEventListener('mousedown', function (e) { e.preventDefault(); });
      b.addEventListener('click', function () { act({ act: 'ins', arg: String(t) }); });
      g.appendChild(b);
    });
    s.appendChild(g);
    return s;
  }

  function clamp(x, y, w, h) {
    var vw = window.innerWidth, vh = window.innerHeight;
    return { x: Math.max(4, Math.min(x, vw - Math.min(w || 320, vw) - 4)), y: Math.max(4, Math.min(y, vh - Math.min(h || 200, vh) - 4)) };
  }
  function applyPos() {
    if (S.size && S.size.w) win.style.width = Math.max(110, Math.min(S.size.w, Math.round(window.innerWidth * 0.92))) + 'px';
    var p = S.pos || { x: Math.max(8, window.innerWidth - (win.offsetWidth || 200) - 12), y: 10 };
    var q = clamp(p.x, p.y, win.offsetWidth || 200, win.offsetHeight || 60);
    win.style.left = q.x + 'px'; win.style.top = q.y + 'px';
  }
  function open() { S.open = true; win.hidden = false; applyPos(); }
  function close() { S.open = false; win.hidden = true; }
  // the popup shows and hides this card through storage; the header's arrow only hides it
  try {
    chrome.storage.onChanged.addListener(function (ch) {
      if (!ch.pwtDockOpen) return;
      S.open = !!ch.pwtDockOpen.newValue;
      if (S.open) { if (!win.firstChild) draw(); open(); } else close();
    });
  } catch (e) {}
  var drag = null, grip = $('grip'), rsz = $('rsz');
  grip.addEventListener('pointerdown', function (e) {
    e.preventDefault(); e.stopPropagation();
    drag = { dx: e.clientX - win.offsetLeft, dy: e.clientY - win.offsetTop };
    try { grip.setPointerCapture(e.pointerId); } catch (x) {}
  });
  grip.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var q = clamp(e.clientX - drag.dx, e.clientY - drag.dy, win.offsetWidth, win.offsetHeight);
    win.style.left = q.x + 'px'; win.style.top = q.y + 'px';
  });
  grip.addEventListener('pointerup', function () {
    if (!drag) return;
    drag = null;
    var p = { x: win.offsetLeft, y: win.offsetTop };
    S.pos = p; store({ pwtDockPos: p });
  });
  var rz = null;
  rsz.addEventListener('pointerdown', function (e) {
    e.preventDefault(); e.stopPropagation();
    rz = { x: e.clientX, w: win.offsetWidth };
    try { rsz.setPointerCapture(e.pointerId); } catch (x) {}
  });
  rsz.addEventListener('pointermove', function (e) {
    if (!rz) return;
    var w = Math.max(110, Math.min(rz.w + (rz.x - e.clientX), Math.round(window.innerWidth * 0.92)));
    win.style.width = w + 'px';
  });
  rsz.addEventListener('pointerup', function () {
    if (!rz) return;
    rz = null;
    var s = { w: Math.round(win.offsetWidth) };
    S.size = s; store({ pwtDockSize: s });
    applyPos();
  });

  load();
})();
