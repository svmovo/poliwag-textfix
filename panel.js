// By svmovo - Poliwag Text Fix: segment panel (N, Fix, Replace). No AI, only the fixed rules.
(function () {
  if (window !== window.top || window.__pwPanel) return;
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

  var host = document.createElement('div');
  host.id = 'pw-textfix-panel';
  host.style.cssText = 'all:initial;position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:2147483000';
  var sh = host.attachShadow({ mode: 'open' });
  sh.innerHTML = '<style>' +
    '*{box-sizing:border-box}.bar{background:rgba(24,24,27,.92);border:1px solid #2A2A30;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.35);display:flex;align-items:center;gap:8px;padding:5px 10px;width:min(920px,calc(100vw - 24px));font:13px/1.3 "Segoe UI",Inter,system-ui,sans-serif;color:#E7E7EA}' +
    '.bar>*{flex:none}.brand{display:flex;flex-direction:column;line-height:1.1}.brand b{font-size:12px}.brand span{font-size:10px;color:#A1A1AA}' +
    '.sep{width:1px;height:26px;background:#2A2A30}' +
    '.find{display:inline-flex;align-items:center;gap:4px;padding:1px 8px;border-radius:999px;background:#151517;border:1px solid #3A3A42}.find label{font-size:11px;color:#A1A1AA}' +
    '.find input{width:48px;height:24px;border:0;background:transparent;color:#fff;font:700 13px Consolas,monospace;text-align:center;outline:none}' +
    '.btn{height:28px;border-radius:8px;border:1px solid;padding:0 12px;font-weight:600;font-size:12px;cursor:pointer;font-family:inherit;color:#fff}.btn:hover:not(:disabled){filter:brightness(1.12)}.btn:disabled{opacity:.45;cursor:not-allowed}' +
    '.fix{background:#7A1C38;border-color:#9B2A4B}.green,.nxt{background:#15803D;border-color:#22A052}' +
    '.min{background:#2A2A30;border:1px solid #3A3A42;color:#E7E7EA;border-radius:999px;height:24px;width:24px;cursor:pointer;font-size:11px;padding:0}' +
    '.out{flex:1 1 auto!important;min-width:0;height:28px;line-height:26px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;background:#151517;border:1px solid #3A3A42;border-radius:8px;color:#E7E7EA;font-size:14px;padding:0 10px;direction:rtl;text-align:right;font-family:"Segoe UI",Tahoma,"Noto Naskh Arabic",Arial,sans-serif}' +
    '.out.empty{color:#71717A;font-style:italic}.note{font-size:11px;font-weight:700;white-space:nowrap;max-width:150px;overflow:hidden;text-overflow:ellipsis}.ok{color:#6EE7A0}.err{color:#FCA5A5}.muted{color:#A1A1AA}' +
    '.mini{background:#18181B;border:1px solid #3A3A42;color:#E7E7EA;border-radius:999px;height:28px;padding:0 12px;font:600 12px "Segoe UI",system-ui,sans-serif;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.3)}.hidden{display:none!important}' +
    '</style>' +
    '<button class="mini hidden" id="mini">Text Fix ▴</button>' +
    '<div class="bar" id="bar">' +
      '<div class="brand"><b>Text Fix</b><span>By svmovo</span></div><div class="sep"></div>' +
      '<span class="find"><label for="n">N°</label><input id="n" inputmode="numeric" autocomplete="off" aria-label="رقم السيجمنت"></span>' +
      '<button class="btn fix" id="fix">بحث</button>' +
      '<div class="out empty" id="out" dir="rtl" title="">اكتب رقم السيجمنت ودوس بحث</div>' +
      '<span class="note muted" id="note"></span>' +
      '<button class="btn green" id="rep" disabled>استبدال</button><button class="btn nxt" id="nxt">التالي</button>' +
      '<button class="min" id="hide" title="تصغير">▾</button>' +
    '</div>';
  var $ = function (id) { return sh.getElementById(id); };
  var cur = null; // { n, ta, fixed, orig }
  var lastN = null;
  function note(msg, cls) { var e = $('note'); e.textContent = msg || ''; e.className = 'note ' + (cls || 'muted'); }
  function show(txt) { var o = $('out'); o.textContent = txt.replace(/\s*\n\s*/g, ' '); o.title = txt; o.classList.toggle('empty', !txt); }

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
    lastN = n;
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
    if (!write(ta, latest)) { note('الصفحة ما قبلتش الكتابة', 'err'); return; }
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
  $('fix').onclick = doFix;
  $('rep').onclick = doReplace;
  $('nxt').onclick = doNext;
  $('n').addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); doFix(); } });
  $('n').addEventListener('input', function () { cur = null; lastN = null; $('rep').disabled = true; });
  $('hide').onclick = function () { $('bar').classList.add('hidden'); $('mini').classList.remove('hidden'); };
  $('mini').onclick = function () { $('mini').classList.add('hidden'); $('bar').classList.remove('hidden'); };

  function mount() { if (!host.isConnected) (document.body || document.documentElement).appendChild(host); host.style.display = on ? '' : 'none'; }
  try {
    chrome.storage.local.get({ panelOn: true }, function (r) { on = r.panelOn !== false; mount(); });
    chrome.storage.onChanged.addListener(function (c) { if (c.panelOn) { on = c.panelOn.newValue !== false; mount(); } });
  } catch (e) { mount(); }
  window.__pwPanel = { doFix: doFix, doReplace: doReplace, doNext: doNext };
})();
