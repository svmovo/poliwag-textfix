// By svmovo - Poliwag Text Fix: page bridge. Answers the popup's questions about the unit
// (the segment he is on, the whole unit text) and fills Maven's topic picker.
// No bar and no panel: nothing is drawn on the page by this file.
(function () {
  if (window.__pwtBridge) return;
  window.__pwtBridge = true;
  function norm(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }

  function allDocs() {
    var out = [];
    (function walk(doc, depth) {
      if (!doc || depth > 4) return;
      out.push(doc);
      var fr = doc.querySelectorAll('iframe, frame');
      for (var i = 0; i < fr.length; i++) { var d = null; try { d = fr[i].contentDocument; } catch (e) {} if (d) walk(d, depth + 1); }
    })(document, 0);
    return out;
  }

  function findRow(n) {
    var want = String(n), docs = allDocs(), i, j, rows;
    for (i = 0; i < docs.length; i++) {
      rows = docs[i].querySelectorAll('tr.pw-seg, [data-seg-row]');
      for (j = 0; j < rows.length; j++) { var ix = rows[j].querySelector('.pw-seg-play-idx'); if (ix && ix.textContent.trim() === want) return rows[j]; }
      for (j = 0; j < rows.length; j++) if (rows[j].getAttribute('data-idx') === want) return rows[j];
    }
    for (i = 0; i < docs.length; i++) {
      var ta = docs[i].querySelector('textarea[aria-label="Segment ' + want.replace(/[^0-9]/g, '') + ' text"]');
      if (ta) return ta.closest('tr') || ta.parentElement;
    }
    return null;
  }
  function segTextarea(n) {
    var row = findRow(n);
    if (!row) return null;
    return row.querySelector('textarea[data-field="text"]') || row.querySelector('textarea.pw-seg-text') || row.querySelector('textarea');
  }

  function count() {
    var c = 0; allDocs().forEach(function (d) { c += d.querySelectorAll('tr.pw-seg, [data-seg-row]').length || d.querySelectorAll('textarea[aria-label^="Segment "][aria-label$=" text"]').length; });
    return c;
  }
  function write(ta, text) {
    var win = ta.ownerDocument.defaultView || window;
    Object.getOwnPropertyDescriptor(win.HTMLTextAreaElement.prototype, 'value').set.call(ta, text);
    ta.dispatchEvent(new win.Event('input', { bubbles: true }));
    ta.dispatchEvent(new win.Event('change', { bubbles: true }));
    return ta.value === text;
  }

  function allSegs() {
    var out = [], seen = [];
    allDocs().forEach(function (d) {
      var rows = d.querySelectorAll('tr.pw-seg, [data-seg-row]');
      if (rows.length) {
        [].forEach.call(rows, function (r) {
          var ta = r.querySelector('textarea[data-field="text"]') || r.querySelector('textarea.pw-seg-text') || r.querySelector('textarea');
          var ix = r.querySelector('.pw-seg-play-idx');
          var n = ix ? ix.textContent.trim() : (r.getAttribute('data-idx') || '');
          if (ta && seen.indexOf(ta) < 0) { seen.push(ta); out.push({ n: n, ta: ta }); }
        });
      } else {
        [].forEach.call(d.querySelectorAll('textarea[aria-label^="Segment "][aria-label$=" text"]'), function (ta) {
          var m = /Segment (\d+) text/.exec(ta.getAttribute('aria-label')); if (seen.indexOf(ta) < 0) { seen.push(ta); out.push({ n: m ? m[1] : '', ta: ta }); }
        });
      }
    });
    return out;
  }

  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function topicKey(name) { return String(name).toLowerCase().replace(/&/g, ' ').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, ''); }
  function findPicker() {
    var docs = allDocs();
    for (var i = 0; i < docs.length; i++) {
      var ins = docs[i].querySelectorAll('input');
      for (var j = 0; j < ins.length; j++) {
        var el = ins[j];
        var lab = (el.placeholder || '') + ' ' + (el.getAttribute('aria-label') || '') + ' ' + (el.name || '') + ' ' + (el.id || '');
        if (/choose or search|topics?\b/i.test(lab) && !el.disabled && el.type !== 'checkbox') return { el: el, doc: docs[i] };
      }
    }
    return null;
  }
  function setVal(el, val) {
    var win = el.ownerDocument.defaultView || window;
    var proto = el.tagName === 'TEXTAREA' ? win.HTMLTextAreaElement.prototype : win.HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, val);
    el.dispatchEvent(new win.Event('input', { bubbles: true }));
    el.dispatchEvent(new win.Event('change', { bubbles: true }));
  }
  function findOption(doc, key) {
    var sel = '[role="option"], li, [data-value], button';
    var list = doc.querySelectorAll(sel);
    for (var i = 0; i < list.length; i++) {
      var t = (list[i].textContent || '').toLowerCase();
      if (t.indexOf(key) >= 0 && t.length < 140) return list[i];
    }
    return null;
  }
  function taList(doc) { return [].slice.call(doc.querySelectorAll('textarea')); }
  function fireMouse(el) {
    var win = el.ownerDocument.defaultView || window;
    var r = el.getBoundingClientRect();
    var o = { bubbles: true, cancelable: true, view: win, button: 0, buttons: 1,
              clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
    ['pointerover', 'mouseover', 'pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach(function (tp) {
      var ev;
      try { ev = (tp.indexOf('pointer') === 0 && win.PointerEvent) ? new win.PointerEvent(tp, o) : new win.MouseEvent(tp, o); }
      catch (e) { try { ev = new win.MouseEvent(tp.replace('pointer', 'mouse'), o); } catch (e2) { return; } }
      el.dispatchEvent(ev);
    });
  }
  function keyOn(el, name, code, num) {
    var win = el.ownerDocument.defaultView || window;
    ['keydown', 'keypress', 'keyup'].forEach(function (tp) {
      var ev;
      try { ev = new win.KeyboardEvent(tp, { bubbles: true, cancelable: true, key: name, code: code, view: win }); }
      catch (e) { return; }
      try { Object.defineProperty(ev, 'keyCode', { get: function () { return num; } }); Object.defineProperty(ev, 'which', { get: function () { return num; } }); } catch (e2) {}
      el.dispatchEvent(ev);
    });
  }
  function fillDesc(doc, topic, before) {
    var tas = taList(doc), cand = null, i;
    for (i = 0; i < tas.length; i++) {
      var t = tas[i];
      if (t.disabled || t.readOnly) continue;
      var near = (t.getAttribute('placeholder') || '') + ' ' + (t.getAttribute('aria-label') || '') + ' ' + (t.name || '');
      if (/topic|description|notes|وصف/i.test(near)) cand = t;
    }
    if (!cand) for (i = tas.length - 1; i >= 0; i--) { if (tas[i].disabled || tas[i].readOnly) continue; if (!String(tas[i].value || '').trim()) { cand = tas[i]; break; } }
    if (!cand && tas.length > before) cand = tas[tas.length - 1];
    if (!cand) return false;
    setVal(cand, topic.desc || '');
    return String(cand.value || '').trim() === String(topic.desc || '').trim();
  }
  async function waitLanded(doc, key, tas0) {
    for (var i = 0; i < 12; i++) {
      await sleep(140);
      var pk = findPicker();
      if (!pk) return true;
      if (!String(pk.el.value || '').trim()) return true;
      if (!findOption(doc, key)) return true;
      if (taList(doc).length > tas0) return true;
    }
    return false;
  }
  async function insertTopics(list) {
    var out = { ok: [], failed: null };
    if (!list || !list.length) { out.failed = { name: '', reason: "No topics in that text" }; return out; }
    for (var i = 0; i < list.length; i++) {
      var t = list[i];
      var pick = findPicker();
      if (!pick) { out.failed = { name: t.name, reason: "No \"Choose or search\" box on the page" }; return out; }
      var key = topicKey(t.name);
      var tas0 = taList(pick.doc).length;
      try { pick.el.focus(); pick.el.click(); } catch (e) {}
      setVal(pick.el, '');
      await sleep(150);
      setVal(pick.el, t.name);
      var row = null;
      for (var w = 0; w < 20 && !row; w++) { await sleep(120); row = findOption(pick.doc, key); }
      if (!row) { out.failed = { name: t.name, reason: "No matching row appeared in the list for " + key }; return out; }
      try { row.scrollIntoView({ block: 'center' }); } catch (e) {}
      fireMouse(row);
      var landed = await waitLanded(pick.doc, key, tas0);
      if (!landed) {
        var pk2 = findPicker();
        if (pk2) {
          try { pk2.el.focus(); } catch (e) {}
          keyOn(pk2.el, 'ArrowDown', 'ArrowDown', 40);
          await sleep(220);
          keyOn(pk2.el, 'Enter', 'Enter', 13);
          landed = await waitLanded(pick.doc, key, tas0);
        }
      }
      if (!landed) { out.failed = { name: t.name, reason: "The row appeared but the click did not land (tried mouse and Enter)" }; return out; }
      await sleep(260);
      out.ok.push({ name: t.name, desc: fillDesc(pick.doc, t, tas0) });
    }
    return out;
  }

  // ---- the segment he is standing on, already fixed
  try {
    chrome.runtime.onMessage.addListener(function (m, snd, send) {
      if (!m || m.type !== 'PWT_SEGMENT_TEXT') return;
      var ta = null, ds = allDocs();
      for (var i = 0; i < ds.length && !ta; i++) { var a = ds[i].activeElement; if (a && a.tagName === 'TEXTAREA') ta = a; }
      if (!ta) { var cur = document.querySelector('[data-pwtf-current]'); if (cur) ta = cur.querySelector('textarea'); }
      var raw = ta ? ta.value : '';
      send({ text: raw ? fixText(raw) : '', raw: !!raw });
      return true;
    });
  } catch (e) {}

  // ---- the whole unit text, for the topic AI
  try {
    chrome.runtime.onMessage.addListener(function (m, snd, send) {
      if (!m || m.type !== 'PWT_UNIT_TEXT') return;
      var segs = allSegs(), parts = [];
      segs.forEach(function (sg) { var v = String(sg.ta.value || '').trim(); if (v) parts.push(v); });
      send({ text: parts.join('\n'), count: segs.length });
      return true;
    });
  } catch (e) {}

  // ---- drop a parsed topic list into Maven's picker
  try {
    chrome.runtime.onMessage.addListener(function (m, snd, send) {
      if (!m || m.type !== 'PWT_INSERT_TOPICS') return;
      insertTopics(m.topics).then(function (r) { send(r); }, function (e) { send({ ok: [], failed: { name: '', reason: String(e && e.message || e) } }); });
      return true;
    });
  } catch (e) {}
})();
