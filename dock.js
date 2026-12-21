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
      chrome.storage.local.get({ pwtPad: DEF_PAD, pwtDockPos: null, pwtDockSize: null, pwtDockOpen: false, pwtMicOpen: false, pwtMicPos: null, pwtMicLang: 'ar-EG' }, function (v) {
        if (Array.isArray(v.pwtPad) && v.pwtPad.length) S.pad = v.pwtPad.filter(function (x) { return String(x || '').length; });
        S.pos = v.pwtDockPos || null;
        S.size = v.pwtDockSize || null;
        S.open = !!v.pwtDockOpen;
        if (v.pwtMicPos) MS.pos = v.pwtMicPos;
        if (v.pwtMicLang === 'en-US' || v.pwtMicLang === 'ar-EG') MS.lang = v.pwtMicLang;
        paintLang();
        micShow(!!v.pwtMicOpen);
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
    '.grid{display:grid;grid-auto-flow:column;grid-template-rows:repeat(2,auto);grid-auto-columns:minmax(0,1fr);gap:5px}' +
    '.pad{height:30px;min-width:34px;padding:0 6px;border-radius:8px;border:1px solid rgba(150,190,235,.18);background:rgba(255,255,255,.06);color:#e6ecf5;font:600 15px "Segoe UI",Tahoma,sans-serif;cursor:pointer;transition:filter .12s,transform .1s}' +
    '.pad:hover{filter:brightness(1.18)}.pad:active{transform:scale(.95)}' +
    '.grip{position:absolute;top:2px;right:2px;width:12px;height:12px;cursor:move;opacity:.55;border-radius:4px;background:radial-gradient(circle, rgba(255,255,255,.55) 1px, transparent 1.6px) 0 0/5px 5px;touch-action:none}' +
    '.grip:hover{opacity:.9}' +
    '.rsz{position:absolute;bottom:0;left:0;width:14px;height:14px;cursor:nwse-resize;opacity:.35;border-left:1px solid rgba(150,190,235,.5);border-bottom:1px solid rgba(150,190,235,.5);border-bottom-left-radius:12px;touch-action:none}' +
    '.rsz:hover{opacity:.8}' +
    '.mic{pointer-events:auto;position:fixed;width:46px;height:46px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#152234;border:1px solid rgba(150,190,235,.28);color:#cfe2f5;cursor:pointer;touch-action:none}' +
    '.mic[hidden]{display:none!important}' +
    '.mic:hover{filter:brightness(1.12)}' +
    '.mic.on{background:#8d1f2d;border-color:#e35d6a;color:#fff}' +
    '.mic .cloud{position:absolute;right:-1px;bottom:-1px;width:15px;height:15px;border-radius:50%;background:#0d1522;border:1px solid rgba(150,190,235,.35);display:flex;align-items:center;justify-content:center;font-size:9px;color:#9ec8e0}' +
    '.mic .ring{position:absolute;inset:-5px;border-radius:50%;border:2px solid rgba(227,93,106,.55);opacity:0}' +
    '.mic.on .ring{opacity:1;animation:pwtpulse 1.15s ease-out infinite}' +
    '@keyframes pwtpulse{0%{transform:scale(.92);opacity:.85}100%{transform:scale(1.18);opacity:0}}' +
    '.mtip{pointer-events:none;position:fixed;max-width:180px;padding:6px 9px;border-radius:10px;background:#0d1522;border:1px solid rgba(150,190,235,.28);color:#e6ecf5;font:11.5px/1.35 "Segoe UI",Tahoma,"Noto Naskh Arabic",Arial,sans-serif;direction:rtl;text-align:right;z-index:1}' +
    '.mtip[hidden]{display:none!important}' +
    '.mlang{pointer-events:auto;position:fixed;min-width:32px;height:21px;padding:0 6px;border-radius:11px;background:#0d1522;border:1px solid rgba(150,190,235,.38);color:#9ec8e0;font:600 10.5px Consolas,monospace;letter-spacing:.6px;display:flex;align-items:center;justify-content:center;cursor:pointer;touch-action:none}' +
    '.mlang[hidden]{display:none!important}' +
    '.mlang:hover{filter:brightness(1.2)}' +
    '</style>' +
    '<div class="win" id="win" hidden>' +
      '<div class="grip" id="grip" title="Drag"></div>' +
      '<div class="body" id="body"></div>' +
      '<div class="rsz" id="rsz" title="Resize"></div>' +
    '</div>' +
    '<div class="mic" id="mic" hidden title="Dictate into this segment">' +
      '<span class="ring"></span>' +
      '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0"/><path d="M12 18v3"/><path d="M9 21h6"/>' +
      '</svg>' +
      '<span class="cloud" title="Uses Chrome\'s speech service">&#9729;</span>' +
    '</div>' +
    '<div class="mlang" id="mlang" hidden title="Dictation language">AR</div>' +
    '<div class="mtip" id="mtip" hidden></div>';
  try {
    var stale = DOC.getElementById('pw-dock');
    if (stale && stale !== host) stale.parentNode.removeChild(stale);
  } catch (e) {}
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
      if (ch.pwtMicOpen) micShow(!!ch.pwtMicOpen.newValue);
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

  // ---- the mic bubble: his own voice, dictated at the caret of the segment he was in (By svmovo, Dec 20)
  var micEl = $('mic'), mtip = $('mtip'), langEl = $('mlang');
  var MS = { open: false, pos: null, on: false, rec: null, final: '', live: '', buffer: '', pending: false, switching: false, lang: 'ar-EG' };
  function langLabel() { return /^ar/i.test(MS.lang) ? 'AR' : 'EN'; }
  function paintLang() {
    if (!langEl) return;
    langEl.textContent = langLabel();
    langEl.title = /^ar/i.test(MS.lang) ? 'Arabic (ar-EG) · press for English' : 'English (en-US) · press for Arabic';
  }
  var sayT = null;
  function micSay(t) {
    if (!mtip) return;
    mtip.textContent = String(t || '');
    mtip.hidden = false;
    clearTimeout(sayT);
    sayT = setTimeout(function () { mtip.hidden = true; }, 3000);
  }
  function applyMicPos() {
    var p = MS.pos || { x: Math.max(8, window.innerWidth - 64), y: Math.max(8, window.innerHeight - 160) };
    var x = Math.max(4, Math.min(p.x, window.innerWidth - 54));
    var y = Math.max(4, Math.min(p.y, window.innerHeight - 54));
    micEl.style.left = x + 'px'; micEl.style.top = y + 'px';
    if (langEl) {
      langEl.style.left = x + 'px';
      langEl.style.top = Math.max(2, y - 26) + 'px';
    }
    mtip.style.left = Math.max(4, Math.min(x - 120, window.innerWidth - 196)) + 'px';
    mtip.style.top = (y + 52) + 'px';
  }
  function micShow(v) {
    MS.open = !!v;
    micEl.hidden = !MS.open;
    if (langEl) langEl.hidden = !MS.open;
    if (MS.open) { paintLang(); applyMicPos(); } else { mtip.hidden = true; if (MS.on) stopMic(); }
  }
  function recCtor() { return window.SpeechRecognition || window.webkitSpeechRecognition || null; }
  function makeRec() {
    var C = recCtor();
    if (!C) return null;
    var r = new C();
    r.lang = MS.lang;
    r.continuous = true;
    r.interimResults = true;
    r.maxAlternatives = 1;
    try { r.processLocally = false; } catch (e) {}  // Arabic has no on-device pack in Chrome, so this is the cloud recognizer
    r.onresult = function (ev) {
      var done = '', live = '';
      for (var i = 0; i < ev.results.length; i++) {
        var res = ev.results[i];
        if (res.isFinal) done += res[0].transcript; else live += res[0].transcript;
      }
      MS.final = done; MS.live = live;
      micSay(live || done || 'Listening…');
    };
    r.onerror = function (ev) {
      var e = ev && ev.error || '';
      MS.on = false; micEl.classList.remove('on');
      if (e === 'not-allowed' || e === 'service-not-allowed') micSay('Allow the microphone for this site once, then press again');
      else if (e === 'no-speech') micSay('Nothing heard');
      else if (e === 'network') micSay('No connection for the speech service');
      else if (e) micSay('Mic: ' + e);
    };
    r.onend = function () {
      micEl.classList.remove('on');
      if (!MS.pending && MS.on) MS.pending = true;
      MS.on = false;
      if (MS.switching) {
        // he changed the language mid-dictation: keep what was already heard and start again in the new one
        MS.switching = false;
        MS.buffer += String(MS.final || '') + String(MS.live || '');
        MS.final = ''; MS.live = '';
        MS.rec = null;
        MS.pending = false;
        startMic();
        return;
      }
      if (MS.pending) { MS.pending = false; commitMic(); }
    };
    return r;
  }
  function commitMic() {
    var txt = String(MS.buffer || '') + String(MS.final || '') + String(MS.live || '');
    MS.buffer = ''; MS.final = ''; MS.live = '';
    if (!txt.trim()) { micSay('Nothing heard'); return; }
    try { document.dispatchEvent(new CustomEvent('pwt-mic-commit', { detail: JSON.stringify({ text: txt }) })); } catch (e) {}
    micSay('Done');
  }
  function startMic() {
    var r = MS.rec || makeRec();
    if (!r) { micSay('This browser has no speech recognition'); return; }
    MS.rec = r; MS.final = ''; MS.live = ''; MS.pending = false; MS.buffer = '';
    try {
      r.start();
      MS.on = true;
      micEl.classList.add('on');
      micEl.title = 'Listening — press to stop';
      micSay('Listening…');
    } catch (e) { micSay("Couldn't start the mic"); }
  }
  function stopMic() {
    if (!MS.rec || !MS.on) { MS.on = false; micEl.classList.remove('on'); return; }
    MS.on = false;
    micEl.classList.remove('on');
    micEl.title = 'Dictate into this segment';
    MS.pending = true;
    try { MS.rec.stop(); } catch (e) { MS.pending = false; commitMic(); }
  }
  function switchLang() {
    MS.lang = /^ar/i.test(MS.lang) ? 'en-US' : 'ar-EG';
    store({ pwtMicLang: MS.lang });
    paintLang();
    if (MS.on && MS.rec) {
      MS.switching = true;
      micSay(/^ar/i.test(MS.lang) ? 'Arabic now' : 'English now');
      try { MS.rec.stop(); } catch (e) { MS.switching = false; MS.rec = null; startMic(); }
    } else {
      MS.rec = null;
      micSay(/^ar/i.test(MS.lang) ? 'Arabic' : 'English');
    }
  }
  if (langEl) {
    langEl.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); });
    langEl.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); switchLang(); });
  }
  var mdrag = null;
  micEl.addEventListener('pointerdown', function (e) {
    e.preventDefault(); e.stopPropagation();
    // arm before the bubble takes the focus: keys-main remembers the segment and the caret now
    try { document.dispatchEvent(new CustomEvent('pwt-mic-arm')); } catch (x) {}
    mdrag = { dx: e.clientX - micEl.offsetLeft, dy: e.clientY - micEl.offsetTop, x0: e.clientX, y0: e.clientY, moved: false };
    try { micEl.setPointerCapture(e.pointerId); } catch (x) {}
  });
  micEl.addEventListener('pointermove', function (e) {
    if (!mdrag) return;
    if (Math.abs(e.clientX - mdrag.x0) + Math.abs(e.clientY - mdrag.y0) > 4) mdrag.moved = true;
    if (!mdrag.moved) return;
    var x = Math.max(4, Math.min(e.clientX - mdrag.dx, window.innerWidth - 54));
    var y = Math.max(4, Math.min(e.clientY - mdrag.dy, window.innerHeight - 54));
    micEl.style.left = x + 'px';
    micEl.style.top = y + 'px';
    mtip.style.left = Math.max(4, Math.min(x - 120, window.innerWidth - 196)) + 'px';
    mtip.style.top = (y + 52) + 'px';
  });
  micEl.addEventListener('pointerup', function () {
    if (!mdrag) return;
    var moved = mdrag.moved; mdrag = null;
    if (moved) { MS.pos = { x: micEl.offsetLeft, y: micEl.offsetTop }; store({ pwtMicPos: MS.pos }); applyMicPos(); return; }
    if (MS.on) stopMic(); else startMic();
  });
  window.addEventListener('resize', function () { if (MS.open) applyMicPos(); });

  load();
})();
