// By svmovo - Poliwag Text Fix: the floating words window on the Maven page (Dec 18).
// Only this card floats: the letter pad, the word chips, and the replace box. Everything else lives in the popup.
(function () {
  if (window.__pwtDock) return;
  var DOC = document;
  function hasEditor() {
    try {
      if (DOC.querySelector('textarea[data-field="text"], textarea.pw-seg-text')) return true;
      if (DOC.querySelector('tr.pw-seg, [data-seg-row], li.pw-flag')) return true;
    } catch (e) {}
    return false;
  }
  if (!hasEditor()) return;
  window.__pwtDock = true;

  // no injected bar anywhere on the page
  function hideOldBar() {
    try {
      var old = DOC.getElementById('pw-textfix-panel');
      if (old && old.style.display !== 'none') old.style.display = 'none';
    } catch (e) {}
  }
  hideOldBar();
  try { new MutationObserver(hideOldBar).observe(DOC.documentElement, { childList: true, subtree: true }); } catch (e) {}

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
    '.win{pointer-events:auto;position:fixed;display:flex;flex-direction:column;width:320px;min-width:170px;min-height:0;max-width:96vw;max-height:86vh;overflow:hidden;border-radius:20px;background:linear-gradient(180deg,#111c2b,#0a111c);border:1px solid rgba(150,190,235,.16);box-shadow:0 24px 60px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.05);color:#e6ecf5;font:13px/1.35 "Segoe UI",Tahoma,"Noto Naskh Arabic",Arial,sans-serif;direction:rtl;transition:opacity .16s ease,transform .18s cubic-bezier(.32,.72,0,1);resize:both}' +
    '.win[hidden]{display:none!important}' +
    '.body{display:flex;flex-direction:column;gap:9px;padding:12px;overflow:auto;cursor:grab}.body:active{cursor:grabbing}' +
    '.ttl{font-size:11.5px;font-weight:700;color:#9fb3c9;margin-bottom:7px}' +
    '.sec{padding:9px 10px 10px;border-radius:15px;background:rgba(120,165,230,.06);border:1px solid rgba(150,190,235,.13)}' +
    '.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(34px,1fr));gap:6px}' +
    '.pad{height:34px;border-radius:11px;border:1px solid rgba(150,190,235,.16);background:rgba(255,255,255,.05);color:#e6ecf5;font:600 15px "Segoe UI",Tahoma,sans-serif;cursor:pointer;transition:filter .15s,transform .12s}' +
    '.pad:hover{filter:brightness(1.15)}.pad:active{transform:scale(.94)}' +
    '</style>' +
    '<div class="win" id="win" hidden>' +
      '<div class="body" id="body"></div>' +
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
    var p = S.pos || { x: Math.max(8, window.innerWidth - 350), y: 10 };
    var q = clamp(p.x, p.y, win.offsetWidth || 320, win.offsetHeight || 90);
    win.style.left = q.x + 'px'; win.style.top = q.y + 'px';
    if (S.size) { win.style.width = S.size.w + 'px'; if (S.size.h) win.style.height = S.size.h + 'px'; }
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
  var drag = null;
  win.addEventListener('pointerdown', function (e) {
    var t = e.target;
    if (t && t.closest && t.closest('button, input, a')) return;   // buttons insert, the rest of the card drags
    drag = { dx: e.clientX - win.offsetLeft, dy: e.clientY - win.offsetTop };
    try { win.setPointerCapture(e.pointerId); } catch (x) {}
  });
  win.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var q = clamp(e.clientX - drag.dx, e.clientY - drag.dy, win.offsetWidth, win.offsetHeight);
    win.style.left = q.x + 'px'; win.style.top = q.y + 'px';
  });
  win.addEventListener('pointerup', function () {
    if (!drag) return;
    drag = null;
    var p = { x: win.offsetLeft, y: win.offsetTop };
    S.pos = p; store({ pwtDockPos: p });
  });
  var sizeT = null;
  try {
    new ResizeObserver(function () {
      if (!S.open) return;
      clearTimeout(sizeT);
      sizeT = setTimeout(function () {
        var s = { w: Math.round(win.offsetWidth), h: Math.round(win.offsetHeight) };
        if (s.w && s.h) { S.size = s; store({ pwtDockSize: s }); }
      }, 350);
    }).observe(win);
  } catch (e) {}

  load();
})();
