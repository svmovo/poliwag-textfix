// By svmovo - Poliwag warnings cleanup and accent fill. Row-local only, never Submit.
(function (root) {
  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function txt(el) { return norm(el && el.textContent); }
  var SUBMIT = /submit|إرسال|ارسال/i;
  var ACTIONS = ['Merge', 'Extend back', 'Extend forward', 'Extend'];

  function buttons(scope) {
    var out = [], list = scope.querySelectorAll('button, [role="button"]');
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      if (SUBMIT.test(txt(b))) continue;
      if (b.disabled) continue;
      out.push(b);
    }
    return out;
  }
  function rowOf(btn) {
    var n = btn.parentElement, best = null;
    for (var i = 0; i < 5 && n; i++, n = n.parentElement) {
      if (buttons(n).length >= 2) { best = n; break; }
    }
    return best || btn.parentElement;
  }
  function sideOf(text) {
    var t = String(text || '').toLowerCase();
    if (/at the (start|beginning)|before the segment|starts? with silence|silence (at|in) the (start|beginning)|leading silence|missing audio (at|in) the (start|beginning)|gap before/.test(t)) return 'back';
    if (/at the end|after the segment|ends? with silence|trailing silence|silence (at|in) the end|gap after|missing audio (at|in) the end/.test(t)) return 'forward';
    return '';
  }
  function classify(row) {
    var t = txt(row);
    if (/same[\s-]*speaker splits? closer than 2/i.test(t)) return { kind: 'merge' };
    var bs = buttons(row), hasBack = false, hasFwd = false, plain = false;
    for (var i = 0; i < bs.length; i++) {
      var l = norm(bs[i].textContent);
      if (l === 'Extend back') hasBack = true;
      else if (l === 'Extend forward') hasFwd = true;
      else if (l === 'Extend') plain = true;
    }
    if (hasBack || hasFwd) {
      var side = sideOf(t);
      if (!side) return { kind: '', reason: 'الناحية مش واضحة من نص الصف' };
      if (side === 'back' && hasBack) return { kind: 'back' };
      if (side === 'forward' && hasFwd) return { kind: 'forward' };
      return { kind: '', reason: 'الصف بيقول ناحية مش موجودة كزرار' };
    }
    if (plain) return { kind: 'extend' };
    return { kind: '', reason: 'مفيش Extend ولا Merge في الصف' };
  }
  function plan(doc) {
    var bs = buttons(doc), seen = [], items = [];
    for (var i = 0; i < bs.length; i++) {
      if (ACTIONS.indexOf(norm(bs[i].textContent)) < 0) continue;
      var row = rowOf(bs[i]);
      if (!row || seen.indexOf(row) >= 0) continue;
      seen.push(row);
      var c = classify(row);
      items.push({ row: row, kind: c.kind, reason: c.reason || '', text: txt(row).slice(0, 90) });
    }
    return items;
  }
  function pick(row, kind) {
    var bs = buttons(row), want = kind === 'merge' ? 'Merge' : kind === 'back' ? 'Extend back' : kind === 'forward' ? 'Extend forward' : 'Extend';
    for (var i = 0; i < bs.length; i++) if (norm(bs[i].textContent) === want) return bs[i];
    return null;
  }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  async function run(doc) {
    var out = { merged: 0, extended: 0, skipped: [], failed: [] };
    var items = plan(doc);
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (!it.kind) { out.skipped.push(it.reason + ' — ' + it.text); continue; }
      var btn = pick(it.row, it.kind);
      if (!btn) { out.skipped.push('الزرار اختفى — ' + it.text); continue; }
      var before = txt(it.row);
      btn.click();
      var changed = false;
      for (var w = 0; w < 14 && !changed; w++) {
        await sleep(120);
        changed = !it.row.isConnected || txt(it.row) !== before;
      }
      if (!changed) { out.failed.push('الضغطة ما اتأثرتش — ' + it.text); continue; }
      if (it.kind === 'merge') out.merged++; else out.extended++;
    }
    return out;
  }
  // ---- accent fill: only the control whose label says Accent
  function labelText(el) {
    var t = (el.getAttribute && (el.getAttribute('aria-label') || '')) + ' ' + (el.getAttribute && (el.getAttribute('placeholder') || '')) + ' ' + (el.name || '');
    var doc = el.ownerDocument;
    if (el.id) { var l = doc.querySelector('label[for="' + el.id + '"]'); if (l) t += ' ' + l.textContent; }
    var wrap = el.closest ? el.closest('label') : null; if (wrap) t += ' ' + wrap.textContent;
    var prev = el.previousElementSibling; if (prev) t += ' ' + prev.textContent;
    var par = el.parentElement; if (par) t += ' ' + String(par.textContent || '').slice(0, 140);
    return norm(t);
  }
  var ACCENT = /accent|لهجة/i;
  var WANT = /^egyptian arabic/i;
  async function fillAccent(doc) {
    var out = { filled: 0, skipped: [], failed: [] };
    var all = doc.querySelectorAll('select, input, [role="combobox"], [role="button"]'), done = [];
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (done.indexOf(el) >= 0) continue;
      if (!ACCENT.test(labelText(el))) continue;
      if (norm(el.textContent) === 'Accent' || /^accent$/i.test(norm(el.textContent))) continue;
      done.push(el);
      var win = el.ownerDocument.defaultView || root;
      if (el.tagName === 'SELECT') {
        var opt = null, os = el.options || [];
        for (var j = 0; j < os.length; j++) if (WANT.test(norm(os[j].textContent))) { opt = os[j]; break; }
        if (!opt) { out.skipped.push('مفيش اختيار Egyptian Arabic في اللستة'); continue; }
        el.value = opt.value;
        el.dispatchEvent(new win.Event('input', { bubbles: true }));
        el.dispatchEvent(new win.Event('change', { bubbles: true }));
        if (WANT.test(norm(el.options[el.selectedIndex] && el.options[el.selectedIndex].textContent))) out.filled++;
        else out.failed.push('الاختيار ما ثبتش');
        continue;
      }
      if (el.tagName === 'INPUT') {
        var proto = win.HTMLInputElement.prototype;
        Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, 'Egyptian Arabic');
        el.dispatchEvent(new win.Event('input', { bubbles: true }));
        el.dispatchEvent(new win.Event('change', { bubbles: true }));
        if (WANT.test(norm(el.value))) out.filled++;
        else out.failed.push('الكتابة ما ثبتتش');
        continue;
      }
      try { el.click(); } catch (e) {}
      var chosen = null;
      for (var w = 0; w < 10 && !chosen; w++) {
        await sleep(120);
        var opts = doc.querySelectorAll('[role="option"], li, [data-value]');
        for (var k = 0; k < opts.length; k++) if (WANT.test(norm(opts[k].textContent)) && norm(opts[k].textContent).length < 40) { chosen = opts[k]; break; }
      }
      if (!chosen) { out.skipped.push('اللستة ما ظهرش فيها Egyptian Arabic'); continue; }
      chosen.click();
      await sleep(200);
      if (WANT.test(norm(el.value || el.textContent || ''))) out.filled++;
      else out.failed.push('الاختيار ما ثبتش');
    }
    return out;
  }
  root.PWT_MAINT = { plan: plan, run: run, fillAccent: fillAccent, _side: sideOf, _classify: classify };
})(typeof window !== 'undefined' ? window : this);

// By svmovo - Poliwag Text Fix: segment panel (N, Fix, Replace). No AI, only the fixed rules.
(function () {
  if (window.__pwPanel) return;
  // top frame always; a sub-frame only when the top frame cannot reach into it (cross-origin) and it holds segments
  var isTop = window === window.top;
  var topCanSee = true;
  if (!isTop) { try { void window.top.document.body; } catch (e) { topCanSee = false; } if (topCanSee) return; }
  window.__pwPanel = true;
  var on = true;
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

  var prev = document.querySelectorAll('#pw-textfix-panel'); for (var pi = 0; pi < prev.length; pi++) prev[pi].remove();
  var host = document.createElement('pw-textfix-panel');
  host.id = 'pw-textfix-panel';
  host.style.cssText = 'all:initial;display:block;position:fixed;top:8px;left:12px;right:12px;width:auto;height:auto;margin:0;padding:0;z-index:2147483000;pointer-events:none';
  var sh = host.attachShadow({ mode: 'open' });
  sh.innerHTML = '<style>' +
    '*{box-sizing:border-box}.bar{pointer-events:auto;background:rgba(24,24,27,.86);backdrop-filter:blur(10px) saturate(1.2);-webkit-backdrop-filter:blur(10px) saturate(1.2);border:1px solid #2A2A30;border-radius:14px;box-shadow:0 12px 32px rgba(0,0,0,.35),0 2px 6px rgba(0,0,0,.25);display:flex;flex-wrap:nowrap;align-items:center;gap:10px;padding:6px 14px;width:100%;max-height:70vh;font:13px/1.3 "Segoe UI",Inter,system-ui,sans-serif;color:#E7E7EA}' +
    '.bar>*{flex:none}.brand{display:flex;flex-direction:column;line-height:1.1}.brand b{font-size:12px}.brand span{font-size:10px;color:#A1A1AA}' +
    '.sep{width:1px;height:26px;background:#2A2A30}' +
    '.find{display:inline-flex;align-items:center;gap:4px;padding:1px 8px;border-radius:999px;background:#151517;border:1px solid #3A3A42}.find label{font-size:11px;color:#A1A1AA}' +
    '.find input{width:48px;height:24px;border:0;background:transparent;color:#fff;font:700 13px Consolas,monospace;text-align:center;outline:none}' +
    '.btn{height:34px;border-radius:9px;border:1px solid;padding:0 12px;font-weight:600;font-size:12px;cursor:pointer;font-family:inherit;color:#fff}.btn:hover:not(:disabled){filter:brightness(1.12)}.btn:disabled{opacity:.45;cursor:not-allowed}' +
    '.fix{background:#7A1C38;border-color:#9B2A4B}.green,.nxt{background:#15803D;border-color:#22A052}.keep{background:#EAB308;border-color:#FACC15;color:#18181B}.all{background:#7A1C38;border-color:#9B2A4B}.undo{background:#6B4226;border-color:#8A5A37}.prv{background:#D4D4D8;border-color:#E4E4E7;color:#18181B}.pbtn{width:32px;height:32px;border-radius:50%;border:1px solid #9B2A4B;background:#7A1C38;color:#fff;cursor:pointer;padding:0;font-size:12px;display:inline-flex;align-items:center;justify-content:center}.pbtn:disabled{opacity:.45;cursor:not-allowed}.seg{font-weight:700;font-size:13px;color:#E7E7EA;white-space:nowrap;min-width:54px;text-align:center}' +
    '.tg{height:26px;border-radius:7px;border:1px solid #3A3A42;background:#2A2A30;color:#E7E7EA;padding:0 8px;font:600 11px Consolas,monospace;cursor:pointer}.tg:hover{filter:brightness(1.25)}.tg.main{border-color:#9B2A4B}.tg .tk{opacity:.55;font-size:10px;margin-inline-start:4px;direction:ltr;display:inline-block}' +
    '.min{background:#2A2A30;border:1px solid #3A3A42;color:#E7E7EA;border-radius:999px;height:24px;width:24px;cursor:pointer;font-size:11px;padding:0}' +
    '.out{flex:1 1 auto!important;min-width:0;min-height:34px;height:auto;line-height:1.6;max-height:calc(70vh - 20px);overflow-y:auto;white-space:pre-wrap;overflow-wrap:anywhere;background:#151517;border:1px solid #3A3A42;border-radius:8px;color:#E7E7EA;font-size:14px;padding:3px 10px;direction:rtl;text-align:right;font-family:"Segoe UI",Tahoma,"Noto Naskh Arabic",Arial,sans-serif}' +
    '.out.empty{color:#71717A;font-style:italic}.note{font-size:11px;font-weight:700;white-space:normal;max-width:230px;line-height:1.3}.ok{color:#6EE7A0}.err{color:#FCA5A5}.muted{color:#A1A1AA}' +
    '.mini{pointer-events:auto;position:absolute;top:0;right:0;background:#18181B;border:1px solid #3A3A42;color:#E7E7EA;border-radius:999px;height:28px;padding:0 12px;font:600 12px "Segoe UI",system-ui,sans-serif;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.3)}.hidden{display:none!important}' +
    '</style>' +
    '<button class="mini hidden" id="mini">Text Fix ▴</button>' +
    '<div class="bar" id="bar">' +
      '<div class="brand"><b>Poliwag</b><span>Text Fix · By svmovo</span></div><div class="sep"></div>' +
      '<span class="find"><label for="n">N°</label><input id="n" inputmode="numeric" autocomplete="off" aria-label="رقم السيجمنت"></span>' +
      '<button class="btn fix" id="fix">بحث</button>' +
      '<span class="seg" id="seg" dir="rtl"></span>' +
      '<button class="btn nxt" id="nxt">التالي</button><button class="btn green" id="rep" disabled>استبدال</button><button class="btn undo" id="undo" disabled>رجوع</button><button class="btn all" id="all" title="يصلّح ويستبدل كل السيجمنتات في الصفحة">تصليح الكل</button>' +
      '<button class="tg main" data-tag="[breath]" title="Alt+1">[breath]<span class="tk" dir="ltr"></span></button><button class="tg" data-tag="[laugh]" title="Alt+2">[laugh]<span class="tk" dir="ltr"></span></button><button class="tg" data-tag="[other_vocalization]" title="Alt+3">[other]<span class="tk" dir="ltr"></span></button><button class="tg" data-tag="آآ" title="Alt+4">آآ<span class="tk" dir="ltr"></span></button><button class="tg" data-tag="امم" title="Alt+5">امم<span class="tk" dir="ltr"></span></button><button class="tg" id="del" title="Alt+6">⌫<span class="tk" dir="ltr"></span></button>' +
      '<div class="out empty" id="out" dir="rtl" title="">اكتب رقم السيجمنت ودوس بحث</div>' +
      '<span class="note muted" id="note"></span>' +
      '<button class="btn prv" id="prv">السابق</button>' +
      '<button class="min" id="hide" title="تصغير">▾</button>' +
    '</div>';
  var $ = function (id) { return sh.getElementById(id); };
  var cur = null; // { n, ta, fixed, orig }
  var toastT = null, toastPrev = null;
  document.addEventListener('pwkeys-toast', function (ev) {
    var e = $('note'); if (toastT) clearTimeout(toastT); else toastPrev = { t: e.textContent, c: e.className };
    e.textContent = String(ev.detail || ''); e.className = 'note ok';
    toastT = setTimeout(function () { e.textContent = toastPrev.t; e.className = toastPrev.c; toastT = null; }, 1500);
  });
  var lastN = null;
  var hist = []; // undo stack: each item is a batch [{ n, ta, before }]
  function syncUndo() { $('undo').disabled = !hist.length; $('undo').title = hist.length ? (hist[hist.length - 1].length > 1 ? 'يرجّع آخر تصليح لـ ' + hist[hist.length - 1].length + ' سيجمنت' : 'يرجّع آخر استبدال (#' + hist[hist.length - 1][0].n + ')') : ''; }
  function note(msg, cls) { var e = $('note'); e.textContent = msg || ''; e.className = 'note ' + (cls || 'muted'); }
  function show(txt) { var o = $('out'); o.textContent = txt; o.title = txt; o.classList.toggle('empty', !txt); }

  function doFix() {
    cur = null; $('rep').disabled = true;
    var raw = $('n').value.trim();
    if (!/^\d+$/.test(raw)) { note('اكتب رقم السيجمنت الأول', 'err'); return; }
    var n = String(Number(raw));
    var ta = segTextarea(n);
    if (!ta) { note('السيجمنت ' + n + ' مش موجود (' + count() + ' في الصفحة، الأرقام من 0)', 'err'); show(''); return; }
    var orig = ta.value, fixed = fixText(orig);
    try { (ta.closest('tr') || ta).scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
    allDocs().forEach(function (d) { var o = d.querySelectorAll('[data-pwtf-current]'); for (var k = 0; k < o.length; k++) o[k].removeAttribute('data-pwtf-current'); });
    var rw = findRow(n); if (rw) rw.setAttribute('data-pwtf-current', '1');
    lastN = n; $('seg').textContent = 'سيجمنت #' + n;
    cur = { n: n, ta: ta, fixed: fixed, orig: orig };
    show(fixed || '(فاضي)');
    if (!orig.trim()) { note('#' + n + ' النص فاضي', 'err'); return; }
    $('rep').disabled = false;
    note(fixed === orig ? '#' + n + ' سليم' : '#' + n + ' جاهز', fixed === orig ? 'ok' : 'muted');
  }
  function doReplace() {
    if (!cur) { note('دوس بحث الأول', 'err'); return; }
    var ta = cur.ta;
    if (!ta.isConnected) { ta = segTextarea(cur.n); if (!ta) { note('السيجمنت ' + cur.n + ' اختفى من الصفحة', 'err'); return; } }
    var latest = fixText(ta.value);
    var before = ta.value;
    if (!write(ta, latest)) { note('الصفحة ما قبلتش الكتابة', 'err'); return; }
    if (before !== latest) { hist.push([{ n: cur.n, ta: ta, before: before }]); if (hist.length > 200) hist.shift(); syncUndo(); }
    show(latest);
    var n = cur.n; $('rep').disabled = true;
    note('✓ #' + n + ' اتبدّل', 'ok');
    var old = ta.style.outline; ta.style.outline = '2px solid #1a7f37'; setTimeout(function () { ta.style.outline = old; }, 900);
  }
  function doNext() {
    var base = lastN !== null ? Number(lastN) : (/^\d+$/.test($('n').value.trim()) ? Number($('n').value.trim()) : null);
    if (base === null) { note('اكتب رقم السيجمنت الأول', 'err'); return; }
    var nx = base + 1;
    if (!segTextarea(String(nx))) { note('#' + base + ' كان آخر سيجمنت', 'err'); return; }
    $('n').value = String(nx); doFix();
  }
  function doPrev() {
    var base = lastN !== null ? Number(lastN) : (/^\d+$/.test($('n').value.trim()) ? Number($('n').value.trim()) : null);
    if (base === null) { note('اكتب رقم السيجمنت الأول', 'err'); return; }
    if (base <= 0 || !segTextarea(String(base - 1))) { note('ده أول سيجمنت', 'err'); return; }
    $('n').value = String(base - 1); doFix();
  }
  function doUndo() {
    if (!hist.length) { note('مفيش حاجة أرجّعها', 'err'); return; }
    var batch = hist[hist.length - 1], bad = 0, last = null;
    batch.forEach(function (e) {
      var ta = e.ta && e.ta.isConnected ? e.ta : segTextarea(e.n);
      if (!ta || !write(ta, e.before)) { bad++; return; }
      last = { n: e.n, ta: ta, before: e.before };
    });
    hist.pop(); syncUndo();
    if (batch.length > 1) {
      cur = null; $('rep').disabled = true;
      note(bad ? '↩ رجّعت ' + (batch.length - bad) + ' وفيه ' + bad + ' مش موجود' : '↩ رجّعت ' + batch.length + ' سيجمنت للأصلي', bad ? 'err' : 'ok');
      return;
    }
    if (!last) { note('السيجمنت ' + batch[0].n + ' مش موجود', 'err'); return; }
    allDocs().forEach(function (d) { var o = d.querySelectorAll('[data-pwtf-current]'); for (var k = 0; k < o.length; k++) o[k].removeAttribute('data-pwtf-current'); });
    var rw = findRow(last.n); if (rw) { rw.setAttribute('data-pwtf-current', '1'); try { rw.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {} }
    lastN = last.n; $('n').value = last.n; $('seg').textContent = 'سيجمنت #' + last.n;
    cur = { n: last.n, ta: last.ta, fixed: fixText(last.before), orig: last.before };
    show(last.before || '(فاضي)'); $('rep').disabled = !last.before.trim();
    note('↩ #' + last.n + ' رجع للأصلي' + (hist.length ? ' (' + hist.length + ' كمان)' : ''), 'ok');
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
  function doAll() {
    var segs = allSegs();
    if (!segs.length) { note('مش لاقي سيجمنتات في الصفحة', 'err'); return; }
    var batch = [], same = 0, bad = 0;
    segs.forEach(function (sg) {
      var before = sg.ta.value;
      if (!before.trim()) return;
      var fixed = fixText(before);
      if (fixed === before) { same++; return; }
      if (write(sg.ta, fixed)) batch.push({ n: sg.n, ta: sg.ta, before: before }); else bad++;
    });
    if (batch.length) { hist.push(batch); if (hist.length > 200) hist.shift(); syncUndo(); }
    cur = null; $('rep').disabled = true;
    note('✓ اتبدّل ' + batch.length + ' سيجمنت' + (same ? ' (' + same + ' سليم)' : '') + (bad ? ' (' + bad + ' فشل)' : ''), bad ? 'err' : 'ok');
  }
  [].forEach.call(sh.querySelectorAll('.tg'), function (b) {
    b.addEventListener('mousedown', function (e) { e.preventDefault(); });
    b.addEventListener('click', function () {
      var tag = b.getAttribute('data-tag');
      var docs = allDocs(), ta = null;
      for (var i = 0; i < docs.length && !ta; i++) { var a = docs[i].activeElement; if (a && a.tagName === 'TEXTAREA') ta = a; }
      if (ta) { ta.ownerDocument.dispatchEvent(new CustomEvent('pwkeys-tag', { detail: tag })); }
      else document.dispatchEvent(new CustomEvent('pwkeys-tag', { detail: tag }));
    });
  });
  // the key shown next to each tag button comes from the page (keys-main.js)
  function shortKey(c) {
    if (!c) return '';
    var parts = String(c).split('+'), code = parts.pop(), out = '';
    for (var i = 0; i < parts.length; i++) out += parts[i] === 'Ctrl' ? '\u2303' : parts[i] === 'Alt' ? '\u2325' : parts[i] === 'Shift' ? '\u21e7' : parts[i] === 'Meta' ? '\u2318' : parts[i];
    return out + code.replace(/^Digit/, '').replace(/^Key/, '').replace(/^Numpad(\d)$/, 'N$1');
  }
  document.addEventListener('pwkeys-tagkeys', function (ev) {
    try {
      var d = JSON.parse(ev.detail || '{}'), ks = d.keys || [], ts = d.tags || [], dk = d.delKey || '';
      if (delBtn) { var sp0 = delBtn.querySelector('.tk'); if (sp0) sp0.textContent = shortKey(dk); if (dk) delBtn.title = dk; }
      [].forEach.call(sh.querySelectorAll('.tg'), function (b) {
        var i = ts.indexOf(b.getAttribute('data-tag')), k = i >= 0 ? ks[i] : '';
        var sp = b.querySelector('.tk'); if (sp) sp.textContent = shortKey(k);
        if (k) b.title = k;
      });
    } catch (x) {}
  });
  try { document.dispatchEvent(new CustomEvent('pwkeys-tagkeys-ask')); } catch (x) {}
  var delBtn = sh.getElementById('del');
  if (delBtn) {
    delBtn.addEventListener('mousedown', function (e) { e.preventDefault(); });
    delBtn.addEventListener('click', function () {
      var docs = allDocs(), ta = null;
      for (var i = 0; i < docs.length && !ta; i++) { var a = docs[i].activeElement; if (a && a.tagName === 'TEXTAREA') ta = a; }
      (ta ? ta.ownerDocument : document).dispatchEvent(new CustomEvent('pwkeys-del'));
    });
  }
  $('all').onclick = doAll;
  $('undo').onclick = doUndo;
  $('prv').onclick = doPrev;
  $('fix').onclick = doFix;
  $('rep').onclick = doReplace;
  $('nxt').onclick = doNext;
  $('n').addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); doFix(); } });
  $('n').addEventListener('input', function () { cur = null; lastN = null; $('rep').disabled = true; });
  $('hide').onclick = function () { $('bar').classList.add('hidden'); $('mini').classList.remove('hidden'); };
  $('mini').onclick = function () { $('mini').classList.add('hidden'); $('bar').classList.remove('hidden'); };

  function avoidOld() {
    try {
      var o = document.getElementById('poliwag-assistance-bar'), top = 8;
      if (o && o.shadowRoot) { var w = o.shadowRoot.querySelector('.wrap, .bar'); if (w) { var r = w.getBoundingClientRect(); if (r.height > 0) top = Math.round(r.bottom + 6); } }
      host.style.top = top + 'px';
    } catch (e) {}
  }
  setInterval(function () { if (on && (!host.isConnected)) mount(); avoidOld(); }, 1500);
  function hasSegs() { return !!document.querySelector('tr.pw-seg, textarea[data-field="text"]'); }
  function mount() {
    if (!isTop && !hasSegs()) return; if (!host.isConnected) (document.body || document.documentElement).appendChild(host); host.style.display = on ? 'block' : 'none'; avoidOld(); }
  try {
    chrome.storage.local.get({ panelOn: true }, function (r) { on = r.panelOn !== false; mount(); });
    chrome.storage.onChanged.addListener(function (c) { if (c.panelOn) { on = c.panelOn.newValue !== false; mount(); } });
  } catch (e) { mount(); }
  // the popup asks for the segment he is standing on (By svmovo, Dec 17)
  try {
    chrome.runtime.onMessage.addListener(function (m, snd, send) {
      if (!m || m.type !== 'PWT_SEGMENT_TEXT') return;
      var ta = null;
      var row = document.querySelector('[data-pwtf-current]');
      if (row) ta = row.querySelector('textarea');
      if (!ta) { var ds = allDocs(); for (var i = 0; i < ds.length && !ta; i++) { var a = ds[i].activeElement; if (a && a.tagName === 'TEXTAREA') ta = a; } }
      if (!ta && cur && cur.ta && cur.ta.isConnected) ta = cur.ta;
      var raw = ta ? ta.value : '';
      send({ text: raw ? fixText(raw) : '', raw: !!raw });
      return true;
    });
  } catch (e) {}
  // ---- topics: fill Maven's topic picker from a parsed block (By svmovo, Dec 17)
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
    if (!list || !list.length) { out.failed = { name: '', reason: 'مفيش توبيكس في النص' }; return out; }
    for (var i = 0; i < list.length; i++) {
      var t = list[i];
      var pick = findPicker();
      if (!pick) { out.failed = { name: t.name, reason: 'مش لاقي خانة Choose or search في الصفحة' }; return out; }
      var key = topicKey(t.name);
      var tas0 = taList(pick.doc).length;
      try { pick.el.focus(); pick.el.click(); } catch (e) {}
      setVal(pick.el, '');
      await sleep(150);
      setVal(pick.el, t.name);
      var row = null;
      for (var w = 0; w < 20 && !row; w++) { await sleep(120); row = findOption(pick.doc, key); }
      if (!row) { out.failed = { name: t.name, reason: 'اللستة ما ظهرش فيها صف مطابق لـ ' + key }; return out; }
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
      if (!landed) { out.failed = { name: t.name, reason: 'الصف ظهر بس الضغط ما اتحطش (جرّبت ماوس و Enter)' }; return out; }
      await sleep(260);
      out.ok.push({ name: t.name, desc: fillDesc(pick.doc, t, tas0) });
    }
    return out;
  }
  // ---- warnings cleanup: Dismiss the yellow ones, Merge the <2s same-speaker splits (By svmovo, Dec 17)
  function btnText(b) { return norm(b && b.textContent); }
  function isSubmit(t) { return /submit|إرسال|ارسال/i.test(t); }
  function bgYellow(el) {
    var d = el.ownerDocument.defaultView || window, n = el;
    for (var i = 0; i < 8 && n && n.nodeType === 1; i++, n = n.parentElement) {
      var cn = String(n.className || '') + ' ' + String(n.getAttribute('data-testid') || '');
      if (/warn|yellow|amber|caution/i.test(cn)) return true;
      try {
        var c = d.getComputedStyle(n).backgroundColor || '';
        var mm = c.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
        if (mm) {
          var r = +mm[1], g = +mm[2], b = +mm[3];
          if (r >= 200 && g >= 150 && b <= 160 && (r - b) > 40) return true;
        }
      } catch (e) {}
    }
    return false;
  }
  function inSplitRow(btn) {
    var n = btn;
    for (var i = 0; i < 6 && n && n.nodeType === 1; i++, n = n.parentElement) {
      var t = norm(n.textContent);
      if (/same[\s-]*speaker splits? closer than 2/i.test(t)) return true;
      if (t.length > 900) break;
    }
    return false;
  }
  function buttonsMatching(label) {
    var out = [];
    allDocs().forEach(function (d) {
      var bs = d.querySelectorAll('button, [role="button"]');
      for (var i = 0; i < bs.length; i++) {
        var b = bs[i];
        if (isSubmit(btnText(b))) continue;
        if (norm(btnText(b)) === label) { try { if (b.offsetParent !== null) out.push(b); } catch (e) { out.push(b); } }
      }
    });
    return out;
  }
  async function cleanWarnings() {
    if (!window.PWT_MAINT) return { merged: 0, extended: 0, skipped: [], failed: ['cleanup.js مش محمّل'] };
    return await window.PWT_MAINT.run(document);
  }
  try {
    chrome.runtime.onMessage.addListener(function (m, snd, send) {
      if (!m || m.type !== 'PWT_CLEAN_WARNINGS') return;
      cleanWarnings().then(function (r) { send(r); }, function (e) { send({ dismissed: 0, merged: 0, note: 'مقدرتش: ' + String(e && e.message || e) }); });
      return true;
    });
  } catch (e) {}
  try {
    chrome.runtime.onMessage.addListener(function (m, snd, send) {
      if (!m || m.type !== 'PWT_ACCENT') return;
      var p = window.PWT_MAINT ? window.PWT_MAINT.fillAccent(document) : Promise.resolve({ filled: 0, skipped: ['cleanup.js مش محمّل'], failed: [] });
      p.then(function (r) { send(r); }, function (e) { send({ filled: 0, skipped: [], failed: [String(e && e.message || e)] }); });
      return true;
    });
  } catch (e) {}
  try {
    chrome.runtime.onMessage.addListener(function (m, snd, send) {
      if (!m || m.type !== 'PWT_UNIT_TEXT') return;
      var segs = allSegs(), parts = [];
      segs.forEach(function (sg) { var v = String(sg.ta.value || '').trim(); if (v) parts.push(v); });
      send({ text: parts.join('\n'), count: segs.length });
      return true;
    });
  } catch (e) {}
  try {
    chrome.runtime.onMessage.addListener(function (m, snd, send) {
      if (!m || m.type !== 'PWT_INSERT_TOPICS') return;
      insertTopics(m.topics).then(function (r) { send(r); }, function (e) { send({ ok: [], failed: { name: '', reason: String(e && e.message || e) } }); });
      return true;
    });
  } catch (e) {}
  window.__pwPanel = { doAll: doAll, doUndo: doUndo, doPrev: doPrev, doFix: doFix, doReplace: doReplace, doNext: doNext };
})();
