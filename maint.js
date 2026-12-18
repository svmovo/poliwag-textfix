// By svmovo - Poliwag warnings cleanup and accent fill. Row-local only, never Submit.
(function (root) {
  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function txt(el) { return norm(el && el.textContent); }
  var SUBMIT = /submit|إرسال|ارسال/i;
  var LABELS = ['extend start', 'extend end', 'extend forward', 'extend back', 'merge'];

  var NEVER = ['dismiss-gap', 'dismiss-same-speaker', 'add-segment', 'play-gap', 'play-edge', 'play-other', 'merge', 'submit', 'delete', 'split', 'pii-menu'];
  function rowText(row) {
    var el = row.querySelector('.pw-flag-text');
    return norm(el ? el.textContent : row.textContent);
  }
  function gapOf(t) {
    var low = String(t || '').toLowerCase();
    var m = /only\s+([\d.]+)\s*s\s+(?:before|after)\s+segment\s+\d+/.exec(low);
    if (m) return parseFloat(m[1]);
    m = /([\d.]+)\s*s\s+apart/.exec(low);
    if (m) return parseFloat(m[1]);
    if (/closer than 2s/.test(low)) return 1.99;
    return null;
  }
  function sideNamed(t) {
    var low = String(t || '').toLowerCase();
    if (/at the start|clipped at the start/.test(low)) return 'start';
    if (/at the end|clipped at the end/.test(low)) return 'end';
    return '';
  }
  function decide(row) {
    var t = rowText(row);
    var merge = row.querySelector('[data-action="merge-gap"]');
    var gap = gapOf(t);
    if (merge && gap === null && !/same speaker/i.test(t)) { /* fall through to extend logic */ }
    if (merge || gap !== null) {
      if (/cuts mid-utterance/i.test(t)) return { kind: '', reason: 'cuts mid-utterance' };
      if (gap === null) return { kind: '', reason: 'مش عارف الفجوة' };
      if (!(gap < 2)) return { kind: '', reason: 'الفجوة ' + gap + ' ث' };
      if (!merge) return { kind: '', reason: 'مفيش merge-gap' };
      return { kind: 'merge', el: merge };
    }
    var clip = row.querySelector('[data-action="extend-clip"]');
    if (clip) {
      var side = sideNamed(t) || (clip.getAttribute('data-side') || '').toLowerCase();
      if (!side) return { kind: '', reason: 'مش عارف ناحية الـ clip' };
      var want = row.querySelector('[data-action="extend-clip"][data-side="' + side + '"]');
      if (!want) return { kind: '', reason: 'مفيش extend-clip بـ data-side=' + side };
      return { kind: 'clip', el: want };
    }
    var fwd = row.querySelector('[data-action="extend-forward"]');
    var back = row.querySelector('[data-action="extend-back"]');
    if (fwd || back) {
      var low = t.toLowerCase();
      var pickSide = '';
      if (/right after this segment has no segment/.test(low)) pickSide = 'forward';
      else if (/right before this segment has no segment/.test(low)) pickSide = 'back';
      else {
        var iA = low.indexOf('starts right after'), iB = low.indexOf('ends right before');
        if (iA >= 0 && (iB < 0 || iA < iB)) pickSide = 'back';
        else if (iB >= 0) pickSide = 'forward';
      }
      if (!pickSide) return { kind: '', reason: 'الصف مش بيقول ناحية' };
      var el = pickSide === 'back' ? back : fwd;
      if (!el) return { kind: '', reason: 'مفيش extend-' + pickSide + ' في الصف' };
      return { kind: pickSide, el: el };
    }
    return { kind: '', reason: 'مفيش زرار Extend أو Merge في الصف' };
  }
  function rows(doc) {
    var out = [], list = doc.querySelectorAll('li.pw-flag, .pw-flag');
    for (var i = 0; i < list.length; i++) out.push(list[i]);
    return out;
  }
  function plan(doc) {
    var items = [];
    rows(doc).forEach(function (row) {
      var d = decide(row);
      items.push({ row: row, kind: d.kind, el: d.el || null, reason: d.reason || '', text: rowText(row).slice(0, 90) });
    });
    return items;
  }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function confirmPatch(on) {
    try { window.dispatchEvent(new CustomEvent('pwt-confirm', { detail: on ? 'on' : 'off' })); } catch (e) {}
  }
  async function run(doc) {
    var out = { merged: 0, extended: 0, skipped: [], failed: [], deadair: 0, noaction: 0 };
    confirmPatch(true);
    try { return await runInner(doc, out); } finally { confirmPatch(false); }
  }
  async function runInner(doc, out) {
    var bt = '';
    var cands = doc.querySelectorAll('div, p, span, section, header, [role="status"], [role="alert"]');
    for (var bi = 0; bi < cands.length; bi++) {
      var tn = cands[bi].tagName;
      if (tn === 'SCRIPT' || tn === 'STYLE') continue;
      var tx = norm(cands[bi].textContent);
      if (tx.length < 120 && /audio is loading|please wait/i.test(tx)) { bt = tx; break; }
    }
    if (bt) {
      out.blocked = 'audio';
      out.skipped.push('الصوت لسه بيحمّل — استنى لحد ما يخلص');
      return out;
    }
    for (var round = 0; round < 200; round++) {
      var items = plan(doc), item = null, i;
      for (i = 0; i < items.length; i++) if (items[i].kind && items[i].el) { item = items[i]; break; }
      if (!item) {
        items.forEach(function (it) {
          if (it.kind) return;
          var low = String(it.text || '').toLowerCase();
          if (/of silence at the (end|start)|allowance/.test(low) || /^مفيش زرار/.test(it.reason)) {
            if (/silence|allowance/.test(low)) out.deadair++; else out.noaction++;
            return;
          }
          if (/مفيش زرار/.test(it.reason)) { out.noaction++; return; }
          out.skipped.push(it.reason + ' — ' + it.text);
        });
        break;
      }
      var act = (item.el.getAttribute('data-action') || '').toLowerCase();
      if (NEVER.indexOf(act) >= 0 || SUBMIT.test(item.text)) { out.skipped.push('ممنوع: ' + act); break; }
      var before = norm(item.row.textContent);
      item.el.click();
      var changed = false;
      for (var w = 0; w < 14 && !changed; w++) {
        await sleep(120);
        changed = !item.row.isConnected || norm(item.row.textContent) !== before;
      }
      if (!changed) { out.failed.push('الضغطة ما اتأثرتش — ' + item.text); break; }
      if (item.kind === 'merge') out.merged++; else out.extended++;
    }
    return out;
  }
  // ---- accent fill: input[data-field="accent"] on a speaker row whose language is ar-EG
  async function fillAccent(doc) {
    var out = { filled: 0, skipped: [], failed: [] };
    var ins = doc.querySelectorAll('input[data-field="accent"]');
    for (var i = 0; i < ins.length; i++) {
      var el = ins[i];
      if (el.disabled || el.readOnly) continue;
      var row = el.closest ? el.closest('tr, li, .row, [data-key]') : null;
      if (!row) { out.skipped.push('مش لاقي صف المتكلم'); continue; }
      var langEl = row.querySelector('input[data-field="language"], select[data-field="language"]');
      var lang = langEl ? norm(langEl.value) : '';
      if (!lang) {
        var m = /ar-[A-Za-z]{2}/.exec(norm(row.textContent));
        lang = m ? m[0] : '';
      }
      if (!/^ar-EG$/i.test(lang)) { out.skipped.push('اللغة ' + (lang || 'مش معروفة') + ' مش ar-EG'); continue; }
      var win = el.ownerDocument.defaultView || root;
      try { Object.getOwnPropertyDescriptor(win.HTMLInputElement.prototype, 'value').set.call(el, 'Egyptian Arabic'); }
      catch (e) { el.value = 'Egyptian Arabic'; }
      el.dispatchEvent(new win.Event('input', { bubbles: true }));
      el.dispatchEvent(new win.Event('change', { bubbles: true }));
      await sleep(80);
      if (/^egyptian arabic$/i.test(norm(el.value))) out.filled++;
      else out.failed.push('الكتابة ما ثبتتش');
    }
    return out;
  }
  root.PWT_MAINT_VERSION = 'v1.19.8';
  root.PWT_MAINT = { plan: plan, run: run, fillAccent: fillAccent, _decide: decide, version: 'v1.19.8' };
// message bridge so the popup can also ask a single frame
try {
  if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener(function (m, snd, send) {
      if (!m) return;
      if (m.type === 'PWT_CLEAN_WARNINGS') { root.PWT_MAINT.run(document).then(send, function (e) { send({ merged: 0, extended: 0, skipped: [], failed: [String(e && e.message || e)] }); }); return true; }
      if (m.type === 'PWT_ACCENT') { root.PWT_MAINT.fillAccent(document).then(send, function (e) { send({ filled: 0, skipped: [], failed: [String(e && e.message || e)] }); }); return true; }
    });
  }
} catch (e) {}

})(typeof window !== 'undefined' ? window : this);
