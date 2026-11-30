// By svmovo - Poliwag Text Fix: keyboard play/pause per channel (runs in the page itself).
(function () {
  if (window.__pwKeys) return;
  var cfg = { on: true, keys: ['Digit1', 'Digit2', 'Digit3', ''], stopOthers: true, all: ['Digit4', ''] };
  var media = [];
  function track(el) { if (el && media.indexOf(el) < 0) media.push(el); return el; }
  try {
    var oc = Document.prototype.createElement;
    Document.prototype.createElement = function (n) {
      var el = oc.apply(this, arguments);
      if (/^(audio|video)$/i.test(String(n))) track(el);
      return el;
    };
    var OA = window.Audio;
    window.Audio = function () { var a = new (Function.prototype.bind.apply(OA, [null].concat([].slice.call(arguments))))(); track(a); return a; };
    window.Audio.prototype = OA.prototype;
    var op = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () { track(this); return op.apply(this, arguments); };
  } catch (e) {}

  function walk(root, out) {
    var els = root.querySelectorAll('*');
    for (var i = 0; i < els.length; i++) {
      var e = els[i];
      if (e.tagName === 'AUDIO' || e.tagName === 'VIDEO') out.push(e);
      if (e.shadowRoot) walk(e.shadowRoot, out);
    }
  }
  function allMedia() {
    var out = [];
    walk(document, out);
    var extra = media.filter(function (m) { return out.indexOf(m) < 0 && !m.isConnected && !m.paused && !m.ended; });
    var list = out.concat(extra);
    list = list.filter(function (m) { return !!(m.currentSrc || m.src || m.srcObject); });
    var cur = document.querySelector('[data-pwtf-current]');
    if (cur) { var inRow = list.filter(function (m) { return cur.contains(m); }); if (inRow.length >= 2) return inRow; }
    return list;
  }
  function lanes() {
    var cur = document.querySelector('[data-pwtf-current]');
    var inRow = cur ? [].slice.call(cur.querySelectorAll('.pw-lane-wave')) : [];
    return inRow.length ? inRow : [].slice.call(document.querySelectorAll('.pw-lane-wave'));
  }
  var PLAY = /(^|\b)(play|pause|تشغيل|إيقاف)(\b|$)/i;
  function laneButton(lane) {
    var node = lane;
    for (var up = 0; up < 4 && node; up++, node = node.parentElement) {
      var bs = node.querySelectorAll('button, [role="button"]');
      for (var i = 0; i < bs.length; i++) {
        var b = bs[i];
        if (b.closest('#poliwag-assistance-bar')) continue;
        var da = b.getAttribute('data-action') || '';
        var lab = (b.getAttribute('aria-label') || '') + ' ' + (b.title || '') + ' ' + da;
        if (da === 'play' || /lane-play|play-lane|toggle-play|playpause/i.test(da) || PLAY.test(lab)) return b;
      }
    }
    return null;
  }
  function toast(msg) {
    var d = document.getElementById('pwkeys-toast');
    if (!d) {
      d = document.createElement('div'); d.id = 'pwkeys-toast';
      d.style.cssText = 'position:fixed;bottom:16px;left:50%;transform:translateX(-50%);background:#1c2333;color:#fff;padding:8px 14px;border-radius:8px;font:14px Segoe UI,Tahoma,sans-serif;z-index:2147483647;direction:rtl;pointer-events:none';
      (document.body || document.documentElement).appendChild(d);
    }
    d.textContent = msg; d.style.display = 'block';
    clearTimeout(d._t); d._t = setTimeout(function () { d.style.display = 'none'; }, 1400);
  }
  function toggleChannel(k) {
    var ms = allMedia();
    var target = null;
    if (ms.length >= 2) target = ms[k] || null;
    else {
      var lb = laneButton(lanes()[k] || null);
      if (lb) { lb.click(); toast('قناة ' + k); return true; }
      if (ms.length === 1 && k === 0) target = ms[0];
    }
    if (!target) {
      var lb2 = lanes()[k] ? laneButton(lanes()[k]) : null;
      if (lb2) { lb2.click(); toast('قناة ' + k); return true; }
      toast(ms.length === 1 ? 'ملف صوت واحد بس، مش قادر أفصل القنوات' : 'مش لاقي صوت للقناة ' + k);
      return false;
    }
    if (target.paused) {
      if (cfg.stopOthers) ms.forEach(function (m) { if (m !== target && !m.paused) m.pause(); });
      var p = target.play(); if (p && p.catch) p.catch(function () { toast('المتصفح منع التشغيل'); });
      toast('قناة ' + k + ' ▶');
    } else { target.pause(); toast('قناة ' + k + ' ⏸'); }
    return true;
  }
  function toggleAll() {
    var ms = allMedia();
    if (ms.length) {
      var anyPlaying = ms.some(function (m) { return !m.paused; });
      if (anyPlaying) { ms.forEach(function (m) { if (!m.paused) m.pause(); }); toast('الكل ⏸'); }
      else { ms.forEach(function (m) { var p = m.play(); if (p && p.catch) p.catch(function () {}); }); toast('الكل ▶'); }
      return true;
    }
    var ls = lanes(), n = 0;
    ls.forEach(function (l) { var b = laneButton(l); if (b) { b.click(); n++; } });
    if (n) { toast('الكل (' + n + ' قناة)'); return true; }
    toast('مش لاقي صوت'); return false;
  }
  function typing(e) {
    var t = (e.composedPath && e.composedPath()[0]) || e.target;
    if (!t || !t.tagName) return false;
    if (t.isContentEditable) return true;
    var n = t.tagName;
    if (n === 'TEXTAREA' || n === 'SELECT') return true;
    if (n === 'INPUT') return !/^(button|checkbox|radio|range|submit|reset|image|file|color)$/i.test(t.type || 'text');
    return !!(t.closest && t.closest('[contenteditable=""],[contenteditable="true"]'));
  }
  function codeOf(e) { return (e.code || '').replace(/^Numpad(\d)$/, 'Digit$1'); }
  function onKey(e) {
    if (!cfg.on || e.repeat || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
    var c = codeOf(e);
    if (!c) return;
    if (cfg.all.indexOf(c) >= 0) {
      if (typing(e)) return;
      if (toggleAll()) { e.preventDefault(); e.stopPropagation(); }
      return;
    }
    var k = c ? cfg.keys.indexOf(c) : -1;
    if (k < 0 || typing(e)) return;
    if (toggleChannel(k)) { e.preventDefault(); e.stopPropagation(); }
  }
  window.addEventListener('keydown', onKey, true);
  document.addEventListener('pwkeys-config', function (ev) {
    try { var c = JSON.parse(ev.detail); if (c) { cfg.on = c.on !== false; if (Array.isArray(c.keys)) cfg.keys = c.keys; cfg.stopOthers = c.stopOthers !== false; if (Array.isArray(c.all)) cfg.all = c.all; } } catch (e) {}
  });
  document.dispatchEvent(new CustomEvent('pwkeys-ready'));
  window.__pwKeys = { cfg: cfg, toggleChannel: toggleChannel, toggleAll: toggleAll, allMedia: allMedia, typing: typing };
})();
