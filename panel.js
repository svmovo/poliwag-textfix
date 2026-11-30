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
    '*{box-sizing:border-box}.bar{background:rgba(24,24,27,.92);border:1px solid #2A2A30;border-radius:14px;box-shadow:0 12px 32px rgba(0,0,0,.35),0 2px 6px rgba(0,0,0,.25);display:flex;flex-direction:column;gap:8px;padding:10px 14px;width:min(560px,calc(100vw - 24px));font:13px/1.45 "Segoe UI",Inter,system-ui,sans-serif;color:#E7E7EA}' +
    '.row{display:flex;align-items:center;gap:10px;flex-wrap:nowrap}.row>*{flex:none}.brand{display:flex;flex-direction:column;line-height:1.2}.brand b{font-size:13px}.brand span{font-size:11px;color:#A1A1AA}' +
    '.sep{width:1px;height:30px;background:#2A2A30}.sp{display:none}' +
    '.find{display:inline-flex;align-items:center;gap:6px;padding:2px 10px;border-radius:999px;background:#151517;border:1px solid #3A3A42}.find label{font-size:12px;color:#A1A1AA}' +
    '.find input{width:56px;height:26px;border:0;background:transparent;color:#fff;font:700 14px Consolas,monospace;text-align:center;outline:none}' +
    '.btn{height:34px;border-radius:9px;border:1px solid;padding:0 16px;font-weight:600;font-size:13px;cursor:pointer;font-family:inherit;color:#fff}.btn:hover:not(:disabled){filter:brightness(1.12)}.btn:disabled{opacity:.45;cursor:not-allowed}' +
    '.fix{background:#7A1C38;border-color:#9B2A4B}.green{background:#15803D;border-color:#22A052}' +
    '.min{background:#2A2A30;border:1px solid #3A3A42;color:#E7E7EA;border-radius:999px;height:24px;padding:0 10px;cursor:pointer;font-size:12px}' +
    '.box{min-height:36px;max-height:160px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;background:#151517;border:1px solid #3A3A42;border-radius:8px;color:#E7E7EA;font-size:15px;line-height:1.5;padding:6px 10px;direction:rtl;font-family:"Segoe UI",Tahoma,"Noto Naskh Arabic",Arial,sans-serif}' +
    '.box.empty{color:#71717A;font-style:italic}.lbl{font-size:11px;color:#A1A1AA}.note{font-size:12px;font-weight:600;flex:1 1 auto!important;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ok{color:#6EE7A0}.err{color:#FCA5A5}.muted{color:#A1A1AA}' +
    '.mini{background:#18181B;border:1px solid #3A3A42;color:#E7E7EA;border-radius:999px;height:34px;padding:0 14px;font:600 12px "Segoe UI",system-ui,sans-serif;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.3)}.hidden{display:none!important}' +
    '</style>' +
    '<button class="mini hidden" id="mini">Text Fix ▴</button>' +
    '<div class="bar" id="bar">' +
      '<div class="row"><div class="brand"><b>Text Fix</b><span>By svmovo</span></div><div class="sep"></div>' +
      '<span class="find"><label for="n">N°</label><input id="n" inputmode="numeric" autocomplete="off" aria-label="رقم السيجمنت"></span>' +
      '<button class="btn fix" id="fix">فيكس</button><button class="btn green" id="rep" disabled>استبدال</button>' +
      '<span class="sp"></span><span class="note muted" id="note"></span><button class="min" id="hide">▾</button></div>' +
      '<div class="lbl">النص بعد التصحيح</div><div class="box empty" id="out" dir="rtl">اكتب رقم السيجمنت ودوس فيكس</div>' +
    '</div>';
  var $ = function (id) { return sh.getElementById(id); };
  var cur = null; // { n, ta, fixed, orig }
  function note(msg, cls) { var e = $('note'); e.textContent = msg || ''; e.className = 'note ' + (cls || 'muted'); }
  function show(txt) { var o = $('out'); o.textContent = txt; o.classList.toggle('empty', !txt); }

  function doFix() {
    cur = null; $('rep').disabled = true;
    var raw = $('n').value.trim();
    if (!/^\d+$/.test(raw)) { note('اكتب رقم السيجمنت الأول', 'err'); return; }
    var n = String(Number(raw));
    var ta = segTextarea(n);
    if (!ta) { note('السيجمنت ' + n + ' مش موجود (' + count() + ' في الصفحة، الأرقام من 0)', 'err'); show(''); return; }
    var orig = ta.value, fixed = fixText(orig);
    try { (ta.closest('tr') || ta).scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
    cur = { n: n, ta: ta, fixed: fixed, orig: orig };
    show(fixed || '(فاضي)');
    if (!orig.trim()) { note('#' + n + ' النص فاضي', 'err'); return; }
    $('rep').disabled = false;
    note(fixed === orig ? '#' + n + ' سليم' : '#' + n + ' جاهز', fixed === orig ? 'ok' : 'muted');
    $('rep').focus();
  }
  function doReplace() {
    if (!cur) { note('دوس فيكس الأول', 'err'); return; }
    var ta = cur.ta;
    if (!ta.isConnected) { ta = segTextarea(cur.n); if (!ta) { note('السيجمنت ' + cur.n + ' اختفى من الصفحة', 'err'); return; } }
    var latest = fixText(ta.value);
    if (!write(ta, latest)) { note('الصفحة ما قبلتش الكتابة', 'err'); return; }
    show(latest);
    var n = cur.n; cur = null; $('rep').disabled = true;
    note('✓ #' + n + ' اتبدّل', 'ok');
    var old = ta.style.outline; ta.style.outline = '2px solid #1a7f37'; setTimeout(function () { ta.style.outline = old; }, 900);
    $('n').value = ''; $('n').focus();
  }
  $('fix').onclick = doFix;
  $('rep').onclick = doReplace;
  $('n').addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); doFix(); } });
  $('n').addEventListener('input', function () { cur = null; $('rep').disabled = true; });
  $('hide').onclick = function () { $('bar').classList.add('hidden'); $('mini').classList.remove('hidden'); };
  $('mini').onclick = function () { $('mini').classList.add('hidden'); $('bar').classList.remove('hidden'); };

  function mount() { if (!host.isConnected) (document.body || document.documentElement).appendChild(host); host.style.display = on ? '' : 'none'; }
  try {
    chrome.storage.local.get({ panelOn: true }, function (r) { on = r.panelOn !== false; mount(); });
    chrome.storage.onChanged.addListener(function (c) { if (c.panelOn) { on = c.panelOn.newValue !== false; mount(); } });
  } catch (e) { mount(); }
  window.__pwPanel = { doFix: doFix, doReplace: doReplace };
})();
