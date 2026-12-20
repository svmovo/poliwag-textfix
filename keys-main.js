// By svmovo - Poliwag Text Fix: keyboard play/pause per channel (runs in the page itself).
(function () {
  if (window.__pwKeys) return;
  var cfg = { on: true, keys: ['Digit1', 'Digit2', 'Digit3', ''], stopOthers: true, all: ['Digit4', ''], tagKeys: ['Alt+Digit1', 'Alt+Digit3', 'Alt+Digit2', 'Alt+KeyQ', 'Alt+KeyW'], delKey: 'Alt+Backquote', copyKey: 'Alt+KeyX', pasteKey: 'Alt+KeyC', nsKey: 'Alt+KeyA', customKeys: [{ key: '', word: '' }, { key: '', word: '' }] };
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

  // ---- Maven's own segment rows: each row has a play button for the segment's channel.
  function docsK() {
    var out = [];
    (function walk(doc, depth) {
      if (!doc || depth > 4) return;
      out.push(doc);
      var fr = doc.querySelectorAll('iframe, frame');
      for (var i = 0; i < fr.length; i++) { var d = null; try { d = fr[i].contentDocument; } catch (e) {} if (d) walk(d, depth + 1); }
    })(document, 0);
    return out;
  }
  function segRows() {
    var out = [];
    docsK().forEach(function (d) { [].forEach.call(d.querySelectorAll('tr.pw-seg, [data-seg-row]'), function (r) { out.push(r); }); });
    return out;
  }
  function rowBtn(r) { return r.querySelector('button[data-action="play"], button.pw-seg-play'); }
  function rowChan(r) { var s = r.querySelector('select[data-field="channel"]'); return s ? String(s.value) : null; }
  function btnPlaying(b) {
    if (!b) return false;
    if (b.getAttribute('aria-pressed') === 'true') return true;
    if (/\bpause\b/i.test(b.getAttribute('aria-label') || '')) return true;
    if (b.querySelector('[class*="pause"]')) return true;
    return /is-playing|playing/.test(b.className + ' ' + ((b.closest('tr') || {}).className || ''));
  }
  function curRowK() { for (var i = 0, ds = docsK(); i < ds.length; i++) { var c = ds[i].querySelector('[data-pwtf-current]'); if (c) return c; } return null; }
  function pickRow(rows, chan, cur) {
    var c = rows.filter(function (r) { return rowBtn(r) && rowChan(r) === String(chan); });
    if (!c.length) return null;
    if (cur && c.indexOf(cur) >= 0) return cur;
    if (cur) { var ci = rows.indexOf(cur); c.sort(function (a, b) { return Math.abs(rows.indexOf(a) - ci) - Math.abs(rows.indexOf(b) - ci); }); }
    return c[0];
  }
  function rowsHaveChannels(rows) { return rows.length && rows.some(function (r) { return rowBtn(r) && rowChan(r) !== null; }); }
  function stopRowsExcept(rows, keep) { rows.forEach(function (r) { var b = rowBtn(r); if (b && keep.indexOf(b) < 0 && btnPlaying(b)) b.click(); }); }

  // No floating element: the message goes to the top bar (if it is there).
  function toast(msg) {
    try { (window.top.document || document).dispatchEvent(new CustomEvent('pwkeys-toast', { detail: String(msg) })); } catch (e) { try { document.dispatchEvent(new CustomEvent('pwkeys-toast', { detail: String(msg) })); } catch (e2) {} }
  }
  // ---- mute: Maven's own per-channel mute button when found, otherwise the media element
  var MUTE_RE = /mute|silen|كتم|صامت/i;
  function muteBtn(ch) {
    var scopes = [], ls = lanes();
    if (ls[ch]) { var n = ls[ch]; for (var u = 0; u < 4 && n; u++, n = n.parentElement) scopes.push(n); }
    var rws = segRows();
    var pr = rws.length ? pickRow(rws, ch, curRowK()) : null;
    if (pr) scopes.push(pr);
    for (var i = 0; i < scopes.length; i++) {
      var bs = scopes[i].querySelectorAll('button, [role="button"], [role="switch"], input[type="checkbox"]');
      for (var j = 0; j < bs.length; j++) {
        var b = bs[j];
        if (b.closest('#poliwag-assistance-bar') || b.closest('pw-dock')) continue;
        var lab = (b.getAttribute('aria-label') || '') + ' ' + (b.title || '') + ' ' + (b.getAttribute('data-action') || '') + ' ' + (typeof b.className === 'string' ? b.className : '');
        if (MUTE_RE.test(lab)) return b;
      }
    }
    return null;
  }
  function btnMuted(b) {
    if (b.type === 'checkbox') return b.checked;
    var a = b.getAttribute('aria-pressed') || b.getAttribute('aria-checked');
    if (a === 'true') return true; if (a === 'false') return false;
    var lab = (b.getAttribute('aria-label') || '') + ' ' + (b.title || '');
    if (/unmute|إلغاء/i.test(lab)) return true;
    return /(^|[\s_-])(muted|is-muted|active|on)([\s_-]|$)/i.test(typeof b.className === 'string' ? b.className : '');
  }
  function setMute(ch, want) {
    var done = false, b = muteBtn(ch);
    if (b) { if (btnMuted(b) !== want) b.click(); done = true; }
    var ms = allMedia();
    if (ms.length >= 2 && ms[ch]) { ms[ch].muted = want; done = true; }
    return done;
  }
  function toggleMute(k) {
    var b = muteBtn(k), on;
    if (b) { on = btnMuted(b); b.click(); toast("Channel " + (k + 1) + (on ? ' \uD83D\uDD0A' : ' \uD83D\uDD08')); return true; }
    var ms = allMedia();
    if (ms.length >= 2 && ms[k]) { ms[k].muted = !ms[k].muted; toast("Channel " + (k + 1) + (ms[k].muted ? ' \uD83D\uDD0A' : ' \uD83D\uDD08')); return true; }
    toast("No mute for channel " + (k + 1));
    return false;
  }
  function toggleChannel(k) {
    if (k > 2) { toast("Only three channels exist"); return false; }
    var a = setMute(1 - k, true), b = setMute(k, false);
    var prev = cfg.stopOthers;
    if (a) cfg.stopOthers = false;
    try { return toggleChannel0(k); } finally { cfg.stopOthers = prev; }
  }
  function toggleChannel0(k) {
    var ms = allMedia();
    var target = null;
    var rws = ms.length >= 2 ? [] : segRows();
    if (rowsHaveChannels(rws)) {
      var pr = pickRow(rws, k, curRowK());
      if (!pr) { toast("No segment on channel " + k); return false; }
      var pb = rowBtn(pr), was = btnPlaying(pb);
      if (!was && cfg.stopOthers) stopRowsExcept(rws, [pb]);
      pb.click(); toast("Channel " + k + (was ? ' ⏸' : ' ▶'));
      return true;
    }
    if (ms.length >= 2) target = ms[k] || null;
    else {
      var lb = laneButton(lanes()[k] || null);
      if (lb) { lb.click(); toast("Channel " + k); return true; }
      if (ms.length === 1 && k === 0) target = ms[0];
    }
    if (!target) {
      var lb2 = lanes()[k] ? laneButton(lanes()[k]) : null;
      if (lb2) { lb2.click(); toast("Channel " + k); return true; }
      toast(ms.length === 1 ? "One audio file only - cannot split the channels" : "No audio for channel " + k);
      return false;
    }
    if (target.paused) {
      if (cfg.stopOthers) ms.forEach(function (m) { if (m !== target && !m.paused) m.pause(); });
      var p = target.play(); if (p && p.catch) p.catch(function () { toast("The browser blocked playback"); });
      toast("Channel " + k + ' ▶');
    } else { target.pause(); toast("Channel " + k + ' ⏸'); }
    return true;
  }
  function toggleAll() { for (var ci = 0; ci < 3; ci++) setMute(ci, false); return toggleAll0(); }
  function toggleAll0() {
    var ms = allMedia();
    var rws0 = ms.length >= 2 ? [] : segRows();
    if (rowsHaveChannels(rws0)) {
      var cur0 = curRowK(), chans = [];
      rws0.forEach(function (r) { var c = rowChan(r); if (c !== null && rowBtn(r) && chans.indexOf(c) < 0) chans.push(c); });
      chans.sort();
      var picks = chans.map(function (c) { return pickRow(rws0, c, cur0); }).filter(Boolean).map(rowBtn);
      var playing = rws0.map(rowBtn).filter(function (b) { return b && btnPlaying(b); });
      if (playing.length >= picks.length && playing.length) { playing.forEach(function (b) { b.click(); }); toast("All paused"); }
      else if (playing.length) { picks.forEach(function (b) { if (!btnPlaying(b)) b.click(); }); toast("All playing"); }
      else { picks.forEach(function (b) { b.click(); }); toast("All playing (" + picks.length + ')'); }
      return picks.length > 0;
    }
    if (ms.length) {
      var anyPlaying = ms.every(function (m) { return !m.paused; });
      if (anyPlaying) { ms.forEach(function (m) { if (!m.paused) m.pause(); }); toast("All paused"); }
      else { ms.forEach(function (m) { if (!m.paused) return; var p = m.play(); if (p && p.catch) p.catch(function () {}); }); toast("All playing"); }
      return true;
    }
    var ls = lanes(), n = 0;
    ls.forEach(function (l) { var b = laneButton(l); if (b) { b.click(); n++; } });
    if (n) { toast("All (" + n + " channels)"); return true; }
    toast("No audio found"); return false;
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
  function inBar(e) {
    try { var p = e.composedPath ? e.composedPath() : []; for (var i = 0; i < p.length; i++) if (p[i] && p[i].id === 'pw-dock') return true; } catch (x) {}
    return false;
  }
  function isDigitKey(e) { return /^(Digit|Numpad)\d$/.test(e.code || ''); }
  function anyPlayingNow() {
    var ms = allMedia();
    if (ms.some(function (m) { return !m.paused && !m.ended; })) return true;
    return segRows().some(function (r) { var b = rowBtn(r); return b && btnPlaying(b); });
  }
  // Any digit other than 1/2/4: pause if something plays, otherwise resume.
  function pauseResume() {
    var ms = allMedia();
    if (anyPlayingNow()) {
      ms.forEach(function (m) { if (!m.paused) m.pause(); });
      segRows().forEach(function (r) { var b = rowBtn(r); if (b && btnPlaying(b)) b.click(); });
      toast('⏸');
      return true;
    }
    return toggleAll0();
  }
  // ---- hold a digit key: speed 2 while held, back to 1 on release; quick press = normal action (By svmovo)
  var HOLD_MS = 350, FAST_RATE = 2, holds = {}, fastTimer = null;
  function keyAction(dc) {
    if (cfg.all.indexOf(dc) >= 0) { toggleAll(); return; }
    var dk = cfg.keys.indexOf(dc);
    if (dk >= 0) { toggleChannel(dk); return; }
    pauseResume();
  }
  function setRate(r) { allMedia().forEach(function (m) { try { m.playbackRate = r; } catch (x) {} }); }
  function startFast(dc) {
    var h = holds[dc]; if (!h) return;
    h.fast = true;
    if (!anyPlayingNow()) keyAction(dc);       // held while paused: start playing first
    setRate(FAST_RATE);
    if (fastTimer) clearInterval(fastTimer);
    fastTimer = setInterval(function () { setRate(FAST_RATE); }, 150);  // keep it at 2x if the page resets the rate
    toast('x' + FAST_RATE);
  }
  function endHold(dc, quick) {
    var h = holds[dc]; if (!h) return;
    clearTimeout(h.t); delete holds[dc];
    if (h.fast) {
      var any = false; for (var k in holds) if (holds[k].fast) any = true;
      if (!any) { if (fastTimer) { clearInterval(fastTimer); fastTimer = null; } setRate(1); toast('x1'); }
    } else if (quick) keyAction(dc);
  }
  function onKeyUp(e) {
    if (!cfg.on || !isDigitKey(e)) return;
    var dc = codeOf(e);
    if (!holds[dc]) return;
    e.preventDefault(); e.stopPropagation();
    endHold(dc, true);
  }
  window.addEventListener('blur', function () { Object.keys(holds).forEach(function (c) { endHold(c, false); }); });

  // ---- tag shortcuts (By svmovo): Alt+1 [breath], Alt+2 [laugh], Alt+3 [other_vocalization], inserted at the cursor with a space on both sides
  var TAG_NAMES = ['[breath]', '[laugh]', '[other_vocalization]', 'آآ', 'امم'];
  var DEF_TAG_KEYS = ['Alt+Digit1', 'Alt+Digit3', 'Alt+Digit2', 'Alt+KeyQ', 'Alt+KeyW'];
  function tagCombo(e) {
    var p = [];
    if (e.ctrlKey) p.push('Ctrl');
    if (e.altKey) p.push('Alt');
    if (e.shiftKey) p.push('Shift');
    if (e.metaKey) p.push('Meta');
    p.push(codeOf(e));
    return p.join('+');
  }
  function tagFor(e) {
    var c = tagCombo(e), ks = cfg.tagKeys || DEF_TAG_KEYS;
    for (var i = 0; i < ks.length && i < TAG_NAMES.length; i++) if (ks[i] && ks[i] === c) return TAG_NAMES[i];
    return null;
  }
  function announceTags() {
    try { document.dispatchEvent(new CustomEvent('pwkeys-tagkeys', { detail: JSON.stringify({ keys: (cfg.tagKeys || DEF_TAG_KEYS), tags: TAG_NAMES }) })); } catch (x) {}
  }
  document.addEventListener('pwkeys-tagkeys-ask', announceTags);
  var lastTa = null, hoverTa = null;
  document.addEventListener('pointermove', function (e) {
    var t = e.target;
    if (t && (t.tagName === 'TEXTAREA' || t.tagName === 'INPUT')) hoverTa = t;
  }, true);
  function frameField() {
    var ds = docsK();
    for (var i = 0; i < ds.length; i++) {
      if (ds[i] === document) continue;
      var a = null;
      try { a = ds[i].activeElement; } catch (e) { a = null; }
      if (a && (a.tagName === 'TEXTAREA' || a.tagName === 'INPUT')) return a;
    }
    return null;
  }
  function hookFrames() {
    docsK().forEach(function (d) {
      if (d === document || d.__pwtHooked) return;
      d.__pwtHooked = true;
      try { d.addEventListener('focusin', function (e) { var t = e.target; if (t && t.tagName === 'TEXTAREA') lastTa = t; }, true); } catch (x) {}
      try { d.addEventListener('pointermove', function (e) { var t = e.target; if (t && (t.tagName === 'TEXTAREA' || t.tagName === 'INPUT')) hoverTa = t; }, true); } catch (x) {}
    });
  }
  setInterval(hookFrames, 1500);
  function targetTa(fromDock) {
    if (fromDock && hoverTa && hoverTa.isConnected) return hoverTa;
    var a = document.activeElement;
    if (a && (a.tagName === 'TEXTAREA' || a.tagName === 'INPUT')) return a;
    var f = frameField();
    if (f) return f;
    return (lastTa && lastTa.isConnected) ? lastTa : null;
  }
  window.addEventListener('focusin', function (e) { var t = e.target; if (t && t.tagName === 'TEXTAREA') lastTa = t; }, true);
  // ---- delete one character before the cursor in the focused segment (By svmovo, Dec 13)
  function deleteChar(fromDock) {
    var ta = targetTa(fromDock);
    if (!ta) { toast("Click inside a segment first"); return false; }
    var v = ta.value, a = ta.selectionStart == null ? v.length : ta.selectionStart, b = ta.selectionEnd == null ? a : ta.selectionEnd;
    if (a === b && a === 0) return true;
    var s0 = a === b ? a - 1 : a;
    var nv = v.slice(0, s0) + v.slice(b), pos = s0;
    var win = ta.ownerDocument.defaultView || window;
    Object.getOwnPropertyDescriptor(win.HTMLTextAreaElement.prototype, 'value').set.call(ta, nv);
    ta.dispatchEvent(new win.Event('input', { bubbles: true }));
    ta.dispatchEvent(new win.Event('change', { bubbles: true }));
    try { ta.focus(); ta.setSelectionRange(pos, pos); } catch (x) {}
    return true;
  }
  // ---- copy / paste the segment text (By svmovo, Dec 17)
  function activeTa() {
    var a = document.activeElement;
    if (a && (a.tagName === 'TEXTAREA' || a.tagName === 'INPUT')) return a;
    var f = frameField();
    if (f) return f;
    return (lastTa && lastTa.isConnected) ? lastTa : null;
  }
  function copySegment(fromDock) {
    var ta = fromDock ? targetTa(true) : activeTa();
    if (!ta) { toast("Click inside a segment first"); return false; }
    var a = ta.selectionStart == null ? 0 : ta.selectionStart, b = ta.selectionEnd == null ? ta.value.length : ta.selectionEnd;
    var txt = (b > a) ? ta.value.slice(a, b) : ta.value;
    if (!txt) { toast("No text"); return false; }
    try { navigator.clipboard.writeText(txt); } catch (x) {}
    toast("Copied");
    return true;
  }
  function pasteSegment(fromDock) {
    var ta = fromDock ? targetTa(true) : activeTa();
    if (!ta) { toast("Click inside a segment first"); return false; }
    try {
      navigator.clipboard.readText().then(function (txt) {
        if (!txt) { toast("The clipboard is empty"); return; }
        var v = ta.value, a = ta.selectionStart == null ? v.length : ta.selectionStart, b = ta.selectionEnd == null ? a : ta.selectionEnd;
        var nv = v.slice(0, a) + txt + v.slice(b), pos = a + txt.length;
        var win = ta.ownerDocument.defaultView || window;
        Object.getOwnPropertyDescriptor(win.HTMLTextAreaElement.prototype, 'value').set.call(ta, nv);
        ta.dispatchEvent(new win.Event('input', { bubbles: true }));
        ta.dispatchEvent(new win.Event('change', { bubbles: true }));
        try { ta.focus(); ta.setSelectionRange(pos, pos); } catch (x) {}
        toast("Pasted");
      }, function () { toast("The browser blocked clipboard reading"); });
    } catch (x) { toast("Couldn't read the clipboard"); }
    return true;
  }
  function insertTag(tag, fromDock) {
    var ta = targetTa(fromDock);
    if (!ta) { toast("Click inside a segment first"); return false; }
    var v = ta.value, a = ta.selectionStart == null ? v.length : ta.selectionStart, b = ta.selectionEnd == null ? a : ta.selectionEnd;
    var before = v.slice(0, a), after = v.slice(b);
    var ins = (before && !/\s$/.test(before) ? ' ' : '') + tag + (after && /^\s/.test(after) ? '' : ' ');
    var nv = before + ins + after, pos = before.length + ins.length;
    var win = ta.ownerDocument.defaultView || window;
    Object.getOwnPropertyDescriptor(win.HTMLTextAreaElement.prototype, 'value').set.call(ta, nv);
    ta.dispatchEvent(new win.Event('input', { bubbles: true }));
    ta.dispatchEvent(new win.Event('change', { bubbles: true }));
    try { ta.focus(); ta.setSelectionRange(pos, pos); } catch (x) {}
    toast(tag);
    return true;
  }
  // ---- raw insert: exactly the text, no spaces added (pad letters go inside a word) (By svmovo, Dec 18)
  function insertRaw(text, fromDock) {
    var ta = targetTa(fromDock);
    if (!ta) { toast("Click inside a segment first"); return false; }
    var v = ta.value, a = ta.selectionStart == null ? v.length : ta.selectionStart, b = ta.selectionEnd == null ? a : ta.selectionEnd;
    var nv = v.slice(0, a) + text + v.slice(b), pos = a + String(text).length;
    var win = ta.ownerDocument.defaultView || window;
    Object.getOwnPropertyDescriptor(win.HTMLTextAreaElement.prototype, 'value').set.call(ta, nv);
    ta.dispatchEvent(new win.Event('input', { bubbles: true }));
    ta.dispatchEvent(new win.Event('change', { bubbles: true }));
    try { ta.focus(); ta.setSelectionRange(pos, pos); } catch (x) {}
    toast(text);
    return true;
  }
  // ---- Not speech: only the red row of the segment he is standing in (By svmovo, Dec 20)
  function segCount(el) {
    if (!el || !el.querySelectorAll) return 0;
    return el.querySelectorAll('textarea[data-field="text"], textarea.pw-seg-text, textarea[aria-label^="Segment "][aria-label$=" text"]').length;
  }
  function redRowFor(ta) {
    var node = ta;
    for (var i = 0; i < 6 && node; i++) {
      // never climb past a container that holds more than one segment: the row must belong to this one
      if (segCount(node) <= 1) {
        var b = node.querySelector ? node.querySelector('li.pw-flag-error button[data-action="dismiss-gap"], .pw-flag-error button[data-action="dismiss-gap"]') : null;
        if (b) return b;
      }
      node = node.parentElement;
    }
    return null;
  }
  // ---- the red-row fix: extend end, extend start, trim end, trim start (By svmovo, Dec 20)
  // One key, whatever that row actually offers. Never Not speech, never dismiss, never trim-to-meet.
  var RED_ORDER = [
    { name: 'extend end', sels: ['button[data-action="extend-clip"][data-side="end"]', 'button[data-action="extend-forward"]', 'button[data-action="extend-clip"][data-side="right"]'], re: /extend[^a-z]*(the\s*)?end|extend\s*end|end[^a-z]{0,6}extend/i },
    { name: 'extend start', sels: ['button[data-action="extend-clip"][data-side="start"]', 'button[data-action="extend-back"]', 'button[data-action="extend-clip"][data-side="left"]'], re: /extend[^a-z]*(the\s*)?start|extend\s*start|start[^a-z]{0,6}extend/i },
    { name: 'trim end', sels: ['button[data-action="trim-dead-air"][data-side="end"]', 'button[data-action="trim-dead-air"][data-side="right"]'], re: /trim[^a-z]*(the\s*)?end|trim\s*end|end[^a-z]{0,6}trim/i },
    { name: 'trim start', sels: ['button[data-action="trim-dead-air"][data-side="start"]', 'button[data-action="trim-dead-air"][data-side="left"]'], re: /trim[^a-z]*(the\s*)?start|trim\s*start|start[^a-z]{0,6}trim/i }
  ];
  function redRowEl(ta) {
    var node = ta;
    for (var i = 0; i < 6 && node; i++) {
      if (segCount(node) <= 1 && node.querySelector) {
        var el = node.querySelector('li.pw-flag-error, .pw-flag-error');
        if (el) return el;
      }
      node = node.parentElement;
    }
    return null;
  }
  function pickRed(row) {
    for (var i = 0; i < RED_ORDER.length; i++) {
      var o = RED_ORDER[i], b = null, k;
      for (k = 0; k < o.sels.length && !b; k++) b = row.querySelector(o.sels[k]);
      if (!b) {
        var bs = row.querySelectorAll('button');
        for (k = 0; k < bs.length; k++) {
          var t = (bs[k].textContent || '') + ' ' + (bs[k].getAttribute('aria-label') || '') + ' ' + (bs[k].getAttribute('title') || '');
          if (o.re.test(t)) { b = bs[k]; break; }
        }
      }
      if (b && !b.disabled) return { b: b, name: o.name };
    }
    return null;
  }
  function rowEls(ta) {
    // every flag row that belongs to this segment, red first
    var out = { red: [], warn: [] };
    var node = ta;
    for (var i = 0; i < 6 && node; i++) {
      if (segCount(node) <= 1 && node.querySelectorAll) {
        var errs = node.querySelectorAll('li.pw-flag-error, .pw-flag-error');
        var wrn = node.querySelectorAll('li.pw-flag-warning, .pw-flag-warning');
        if (errs.length || wrn.length) {
          for (var a = 0; a < errs.length; a++) if (out.red.indexOf(errs[a]) < 0) out.red.push(errs[a]);
          for (var b = 0; b < wrn.length; b++) if (out.warn.indexOf(wrn[b]) < 0) out.warn.push(wrn[b]);
          return out;
        }
      }
      node = node.parentElement;
    }
    return out;
  }
  function notSpeechBtn(row) {
    var b = row.querySelector('button[data-action="dismiss-gap"][aria-label*="not speech" i], button[data-action="dismiss-gap"][aria-label*="Not speech"]');
    if (b) return b;
    var bs = row.querySelectorAll('button');
    for (var i = 0; i < bs.length; i++) {
      var t = (bs[i].textContent || '') + ' ' + (bs[i].getAttribute('aria-label') || '');
      if (/not\s*(a\s*)?speech/i.test(t)) return bs[i];
    }
    return null;
  }
  function redFix(fromDock) {
    var ta = targetTa(fromDock);
    if (!ta) { toast("Click inside a segment first"); return false; }
    var rows = rowEls(ta);
    // a red error row: Not speech, never an extend
    for (var i = 0; i < rows.red.length; i++) {
      var ns = notSpeechBtn(rows.red[i]);
      if (ns && !ns.disabled) {
        try { ns.click(); } catch (e) { toast("Couldn't press it"); return false; }
        toast("Not speech");
        return true;
      }
    }
    // a yellow warning row: whatever that row offers, extend or trim
    for (var j = 0; j < rows.warn.length; j++) {
      var pickW = pickRed(rows.warn[j]);
      if (pickW) {
        try { pickW.b.click(); } catch (e) { toast("Couldn't press it"); return false; }
        toast(pickW.name.charAt(0).toUpperCase() + pickW.name.slice(1));
        return true;
      }
    }
    if (!rows.red.length && !rows.warn.length) { toast("No red or yellow row on this segment"); return false; }
    var acts = [], all = rows.red.concat(rows.warn);
    for (var k = 0; k < all.length; k++) {
      var bs = all[k].querySelectorAll('button');
      for (var m = 0; m < bs.length; m++) { var a = bs[m].getAttribute('data-action') || ''; if (a && acts.indexOf(a) < 0) acts.push(a); }
    }
    toast("Nothing to press here" + (acts.length ? " (found: " + acts.join(', ') + ')' : ''));
    return false;
  }
  function redFixOld(fromDock) {
    var ta = targetTa(fromDock);
    if (!ta) { toast("Click inside a segment first"); return false; }
    var row = redRowEl(ta);
    if (!row) { toast("No red row on this segment"); return false; }
    var pick = pickRed(row);
    if (!pick) {
      var acts = [], bs = row.querySelectorAll('button');
      for (var i = 0; i < bs.length; i++) { var a = bs[i].getAttribute('data-action') || ''; if (a && acts.indexOf(a) < 0) acts.push(a); }
      toast("Nothing to extend or trim here" + (acts.length ? " (found: " + acts.join(', ') + ')' : ''));
      return false;
    }
    try { pick.b.click(); } catch (e) { toast("Couldn't press it"); return false; }
    toast(pick.name.charAt(0).toUpperCase() + pick.name.slice(1));
    return true;
  }
  // ---- the mic bubble: remember the segment and the caret before the bubble takes focus (By svmovo, Dec 20)
  var micTa = null, micSel = null;
  document.addEventListener('pwt-mic-arm', function () {
    var ta = targetTa(true) || targetTa(false);
    micTa = ta || null;
    if (!ta) { micSel = null; return; }
    var v = ta.value || '';
    var a = ta.selectionStart == null ? v.length : ta.selectionStart;
    var b = ta.selectionEnd == null ? v.length : ta.selectionEnd;
    micSel = [Math.min(a, v.length), Math.min(b, v.length)];
  });
  document.addEventListener('pwt-mic-commit', function (ev) {
    var txt = '';
    try { txt = String((JSON.parse(ev.detail || '{}') || {}).text || ''); } catch (x) { return; }
    if (!txt) return;
    var ta = (micTa && micTa.isConnected) ? micTa : (targetTa(true) || targetTa(false));
    if (!ta) { toast("Click inside a segment first"); return; }
    var v = ta.value || '';
    var a = micSel ? Math.min(micSel[0], v.length) : v.length;
    var b = micSel ? Math.min(micSel[1], v.length) : a;
    try { ta.focus(); ta.setSelectionRange(a, b); } catch (x) {}
    var done = false;
    try { done = ta.ownerDocument.execCommand('insertText', false, txt); } catch (x) { done = false; }
    if (!done) {
      var nv = v.slice(0, a) + txt + v.slice(b), pos = a + txt.length;
      var win = ta.ownerDocument.defaultView || window;
      Object.getOwnPropertyDescriptor(win.HTMLTextAreaElement.prototype, 'value').set.call(ta, nv);
      ta.dispatchEvent(new win.Event('input', { bubbles: true }));
      ta.dispatchEvent(new win.Event('change', { bubbles: true }));
      try { ta.setSelectionRange(pos, pos); } catch (x) {}
      a = pos;
    }
    micSel = [a + txt.length, a + txt.length];
    toast("Dictated");
  });
  function onKey(e) {
    if (!cfg.on) return;
    if (!inBar(e) && Array.isArray(cfg.customKeys)) {
      var cc = tagCombo(e);
      for (var ci = 0; ci < cfg.customKeys.length; ci++) {
        var slot = cfg.customKeys[ci];
        if (slot && slot.key && slot.word && slot.key === cc) {
          e.preventDefault(); e.stopPropagation();
          if (!e.repeat) insertTag(String(slot.word), false);
          return;
        }
      }
    }
    if (cfg.nsKey && tagCombo(e) === cfg.nsKey && !inBar(e)) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) redFix(false); return; }
    if (cfg.copyKey && tagCombo(e) === cfg.copyKey && !inBar(e)) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) copySegment(); return; }
    if (cfg.pasteKey && tagCombo(e) === cfg.pasteKey && !inBar(e)) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) pasteSegment(); return; }
    if (cfg.delKey && tagCombo(e) === cfg.delKey && !inBar(e)) {
      e.preventDefault(); e.stopPropagation();
      if (!e.repeat) deleteChar();
      return;
    }
    var tg = tagFor(e);
    if (tg && !inBar(e)) {
      e.preventDefault(); e.stopPropagation();
      if (!e.repeat) insertTag(tg);
      return;
    }
    if (isDigitKey(e) && !e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey && !inBar(e)) {
      // digits never type on the annotate page; they only control the audio
      e.preventDefault(); e.stopPropagation();
      if (e.repeat) return;
      var dc = codeOf(e);
      if (holds[dc]) return;
      // quick press runs the key's normal action on release; holding (HOLD_MS) plays at double speed until release
      holds[dc] = { fast: false, t: setTimeout(function () { startFast(dc); }, HOLD_MS) };
      return;
    }
    if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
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
  // belt and braces: keypress / beforeinput must not insert a digit either
  function blockInsert(e) {
    if (!cfg.on || inBar(e)) return;
    if (e.type === 'keypress' ? /^[0-9]$/.test(e.key || '') && !e.ctrlKey && !e.metaKey && !e.altKey
        : (e.inputType === 'insertText' && /^[0-9\u0660-\u0669]$/.test(e.data || ''))) { e.preventDefault(); e.stopPropagation(); }
  }
  window.addEventListener('keypress', blockInsert, true);
  window.addEventListener('beforeinput', blockInsert, true);
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('keyup', onKeyUp, true);
  document.addEventListener('pwkeys-config', function (ev) {
    try { var c = JSON.parse(ev.detail); if (c) { cfg.on = c.on !== false; if (Array.isArray(c.keys)) cfg.keys = c.keys; cfg.stopOthers = c.stopOthers !== false; if (Array.isArray(c.all)) cfg.all = c.all; if (Array.isArray(c.tagKeys) && c.tagKeys.length >= 3) cfg.tagKeys = c.tagKeys; if (typeof c.delKey === 'string' && c.delKey) cfg.delKey = c.delKey; if (typeof c.copyKey === 'string' && c.copyKey) cfg.copyKey = c.copyKey; if (typeof c.pasteKey === 'string' && c.pasteKey) cfg.pasteKey = c.pasteKey; if (typeof c.nsKey === 'string' && c.nsKey) cfg.nsKey = c.nsKey; if (Array.isArray(c.customKeys)) cfg.customKeys = c.customKeys; announceTags(); } } catch (e) {}
  });
  document.addEventListener('pwkeys-del', function () { deleteChar(); });
  // ---- the floating window (dock.js) asks for an action through this event (By svmovo, Dec 18)
  document.addEventListener('pwt-dock', function (ev) {
    var d = {};
    try { d = JSON.parse(ev.detail); } catch (e) { return; }
    if (!d || !d.act) return;
    var a = d.act;
    if (a === 'tag') insertTag(String(d.arg || ''), true);
    else if (a === 'ins') insertRaw(String(d.arg || ''), true);
    else if (a === 'del') deleteChar(true);
    else if (a === 'copy') copySegment(true);
    else if (a === 'paste') pasteSegment(true);
    else if (a === 'chan') toggleChannel(Number(d.arg) || 0);
    else if (a === 'all') toggleAll();
    else if (a === 'mute') toggleMute(Number(d.arg) || 0);
  });
  document.addEventListener('pwkeys-tag', function (ev) { var t = String(ev.detail || ''); if (/^\[(breath|laugh|other_vocalization)\]$/.test(t) || t === 'آآ' || t === 'امم') insertTag(t); });
  announceTags();
  document.dispatchEvent(new CustomEvent('pwkeys-ready'));

  // ---- confirm patch: answer only the same-speaker merge prompt, only while a cleanup run asks (By svmovo, Dec 18)
  try {
    var realConfirm = window.confirm, confirmOn = false;
    window.addEventListener('pwt-confirm', function (ev) {
      var on = ev && ev.detail === 'on';
      if (on && !confirmOn) {
        confirmOn = true;
        window.confirm = function (msg) {
          if (String(msg || '').indexOf("don't look like a clear split") >= 0) return true;
          return realConfirm.call(window, msg);
        };
      } else if (!on && confirmOn) {
        confirmOn = false;
        window.confirm = realConfirm;
      }
    });
  } catch (e) {}
  window.__pwKeys = { copySegment: copySegment, pasteSegment: pasteSegment, deleteChar: deleteChar, insertTag: insertTag, cfg: cfg, toggleChannel: toggleChannel, toggleAll: toggleAll, pauseResume: pauseResume, onKey: onKey, onKeyUp: onKeyUp, allMedia: allMedia, typing: typing };
})();
