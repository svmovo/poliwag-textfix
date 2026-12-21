// By svmovo - Poliwag warnings cleanup and speaker metadata fill. Row-local only, never Submit.
(function (root) {
  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  var SUBMIT = /submit|إرسال|ارسال/i;
  var VERSION = 'v1.19.13';

  // the only actions this module may ever click
  var ALLOW = ['extend-clip', 'extend-forward', 'extend-back', 'merge-gap', 'trim-dead-air'];
  var NEVER = ['dismiss-gap', 'dismiss-same-speaker', 'add-segment', 'play-gap', 'play-edge', 'play-other', 'play-unheard', 'merge', 'submit', 'delete', 'split', 'pii-menu',
               'trim-to-meet', 'apply-span-tag', 'flag-silent', 'open-screening', 'declare-missing', 'dismiss-speech-ratio', 'dismiss-swapped-channel', 'flag-rework', 'remove-speaker'];

  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function rowText(row) {
    var el = row.querySelector('.pw-flag-text');
    return norm(el ? el.textContent : row.textContent);
  }
  function rows(doc) {
    var out = [], list = doc.querySelectorAll('li.pw-flag, .pw-flag');
    for (var i = 0; i < list.length; i++) out.push(list[i]);
    return out;
  }
  // the page's own "speech with no segment" rows: their ranges are speech, not silence
  function speechGapSegs(doc) {
    var out = {};
    rows(doc).forEach(function (r) {
      var t = rowText(r);
      if (!/of speech\s+(right\s+)?(after|before) this segment has no segment/i.test(t)) return;
      var n = segOf(r);
      if (n !== null) out[n] = true;
    });
    return out;
  }
  function isDeadAir(t) { return /^~[\d.]+s of silence at the (start|end) \(allowance/i.test(norm(t)); }
  function deadAirSide(t) { var m = /^~[\d.]+s of silence at the (start|end) \(allowance/i.exec(norm(t)); return m ? m[1] : ''; }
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
  // which segment a flag row belongs to (0-based index the page shows)
  function segOf(row) {
    var box = row.closest ? row.closest('[aria-label^="Segment "], ul.pw-seg-flags') : null;
    var lab = box ? (box.getAttribute('aria-label') || '') : '';
    var m = /Segment\s+(\d+)/.exec(lab);
    if (m) return Number(m[1]);
    var tr = row.closest ? row.closest('tr.pw-seg, [data-seg-row]') : null;
    if (tr) {
      var ix = tr.querySelector('.pw-seg-play-idx');
      if (ix && /^\d+$/.test(norm(ix.textContent))) return Number(norm(ix.textContent));
      if (/^\d+$/.test(tr.getAttribute('data-idx') || '')) return Number(tr.getAttribute('data-idx'));
    }
    var q = row.querySelector ? row.querySelector('[data-seg], [data-index]') : null;
    if (q) { var v = q.getAttribute('data-seg') || q.getAttribute('data-index'); if (/^\d+$/.test(v || '')) return Number(v); }
    return null;
  }
  // flags that currently sit on one segment
  function flagsOf(doc, idx) {
    var out = [];
    if (idx == null) return out;
    rows(doc).forEach(function (r) { if (segOf(r) === idx) out.push(rowText(r)); });
    return out;
  }
  function segRow(doc, idx) {
    var list = doc.querySelectorAll('tr.pw-seg, [data-seg-row]');
    for (var i = 0; i < list.length; i++) {
      var ix = list[i].querySelector('.pw-seg-play-idx');
      var n = ix ? norm(ix.textContent) : (list[i].getAttribute('data-idx') || '');
      if (String(n) === String(idx)) return list[i];
    }
    var byLabel = doc.querySelector('input[data-field="start"][aria-label="Segment ' + idx + ' start"]');
    return byLabel && byLabel.closest ? byLabel.closest('tr') : null;
  }
  function times(doc, idx) {
    var row = segRow(doc, idx);
    if (!row) return null;
    var s = row.querySelector('input[data-field="start"], [data-field="start"]');
    var e = row.querySelector('input[data-field="end"], [data-field="end"]');
    if (!s || !e) return null;
    return { start: s.value, end: e.value, s: s, e: e };
  }
  function setTime(doc, el, val) {
    var win = (el.ownerDocument && el.ownerDocument.defaultView) || root;
    try { Object.getOwnPropertyDescriptor(win.HTMLInputElement.prototype, 'value').set.call(el, val); }
    catch (x) { el.value = val; }
    el.dispatchEvent(new win.Event('input', { bubbles: true }));
    el.dispatchEvent(new win.Event('change', { bubbles: true }));
  }
  function tsec(v) {
    var m = /^(\d+):(\d+(?:\.\d+)?)$/.exec(norm(v));
    if (m) return Number(m[1]) * 60 + Number(m[2]);
    var n = parseFloat(v);
    return isFinite(n) ? n : null;
  }
  function chanOf(doc, idx) {
    var row = segRow(doc, idx);
    if (!row) return 0;
    var ch = row.querySelector('select[data-field="channel"], [data-field="channel"]');
    var v = ch ? parseInt(norm(ch.value), 10) : 0;
    return isFinite(v) ? v : 0;
  }
  function snapshot(doc) {
    var out = {};
    var list = doc.querySelectorAll('tr.pw-seg, [data-seg-row]');
    for (var i = 0; i < list.length; i++) {
      var ix = list[i].querySelector('.pw-seg-play-idx');
      var n = ix ? norm(ix.textContent) : (list[i].getAttribute('data-idx') || '');
      if (!/^\d+$/.test(n)) continue;
      var t = times(doc, n);
      if (t) out[n] = { start: t.start, end: t.end };
    }
    return out;
  }

  // ---- what a row asks for, and whether it is safe to do it
  function decide(row, doc) {
    var t = rowText(row);
    if (isDeadAir(t)) {
      var side = deadAirSide(t);
      var trim = row.querySelector('[data-action="trim-dead-air"]' + (side ? '[data-side="' + side + '"]' : ''));
      if (!trim) trim = row.querySelector('[data-action="trim-dead-air"]');
      if (!trim) return { kind: '', reason: 'no trim button' };
      var am = /~([\d.]+)s of silence/.exec(t);
      return { kind: 'trim', el: trim, side: side, amount: am ? parseFloat(am[1]) : null };
    }
    var merge = row.querySelector('[data-action="merge-gap"]');
    var gap = gapOf(t);
    if (merge || gap !== null) {
      if (/cuts mid-utterance/i.test(t)) return { kind: '', reason: 'cuts mid-utterance' };
      if (gap === null) return { kind: '', reason: 'gap unknown' };
      if (!(gap < 2)) return { kind: '', reason: 'gap ' + gap + 's' };
      if (!merge) return { kind: '', reason: 'no merge button' };
      // the page's own analysis decides whether the gap holds speech: a "speech ... has no segment"
      // row over the same stretch means speech (extend first), no such row means silence (merge is safe)
      var other = /\bsegment\s+(\d+)/i.exec(t);
      var idx = segOf(row);
      var partners = [idx, other ? Number(other[1]) : null].filter(function (v) { return v !== null; });
      var gaps = speechGapSegs(doc), hasSpeech = false, speechOn = null;
      for (var p = 0; p < partners.length; p++) if (gaps[partners[p]]) { hasSpeech = true; speechOn = partners[p]; }
      return { kind: 'merge', el: merge, speechGap: hasSpeech, speechOn: speechOn, seg: idx };
    }
    var clip = row.querySelector('[data-action="extend-clip"]');
    if (clip) {
      var s2 = sideNamed(t) || (clip.getAttribute('data-side') || '').toLowerCase();
      if (!s2) return { kind: '', reason: 'clip side unknown' };
      var want = row.querySelector('[data-action="extend-clip"][data-side="' + s2 + '"]');
      if (!want) return { kind: '', reason: 'no extend-clip for side ' + s2 };
      return { kind: 'clip', el: want, side: s2 };
    }
    var fwd = row.querySelector('[data-action="extend-forward"]');
    var back = row.querySelector('[data-action="extend-back"]');
    if (fwd || back) {
      // never extend into a stretch that the row itself calls quiet
      if (/of silence|no speech|quiet/i.test(t) && !/of speech/i.test(t)) return { kind: '', reason: 'the stretch it would cover is silence' };
      var low = t.toLowerCase(), pickSide = '';
      if (/right after this segment has no segment/.test(low)) pickSide = 'forward';
      else if (/right before this segment has no segment/.test(low)) pickSide = 'back';
      else {
        var iA = low.indexOf('starts right after'), iB = low.indexOf('ends right before');
        if (iA >= 0 && (iB < 0 || iA < iB)) pickSide = 'back';
        else if (iB >= 0) pickSide = 'forward';
      }
      if (!pickSide) return { kind: '', reason: 'the row does not say which side' };
      var el = pickSide === 'back' ? back : fwd;
      if (!el) return { kind: '', reason: 'no extend-' + pickSide + ' in the row' };
      return { kind: pickSide, el: el, side: pickSide === 'back' ? 'start' : 'end' };
    }
    return { kind: '', reason: 'no Extend or Merge button' };
  }
  function plan(doc) {
    var items = [];
    rows(doc).forEach(function (row) {
      var d = decide(row, doc);
      items.push({ row: row, kind: d.kind, el: d.el || null, side: d.side || '', amount: d.amount || null, reason: d.reason || '', seg: segOf(row), text: rowText(row).slice(0, 90) });
    });
    return items;
  }

  // the stretch between two segments a merge would swallow
  function gapWindow(doc, item) {
    var m = /only\s+([\d.]+)s\s+(before|after)\s+segment\s+(\d+)/i.exec(item.text || '');
    if (!m) return null;
    var idx = item.seg, other = Number(m[3]);
    var a = times(doc, idx), b = times(doc, other);
    if (!a || !b) return null;
    var s1 = tsec(a.start), e1 = tsec(a.end), s2 = tsec(b.start), e2 = tsec(b.end);
    if (s1 === null || e1 === null || s2 === null || e2 === null) return null;
    var t0, t1;
    if (m[2] === 'before') { t0 = e2; t1 = s1; } else { t0 = e1; t1 = s2; }
    if (!(t1 > t0)) return null;
    return { idx: idx, t0: t0, t1: t1 };
  }
  // the dead-air stretch a trim would remove
  function trimWindow(doc, item) {
    if (!item.amount || item.seg === null) return null;
    var t = times(doc, item.seg);
    if (!t) return null;
    var st = tsec(t.start), en = tsec(t.end);
    if (st === null || en === null) return null;
    if (item.side === 'start') return { t0: st, t1: Math.min(en, st + item.amount), amount: item.amount };
    return { t0: Math.max(st, en - item.amount), t1: en, amount: item.amount };
  }
  function confirmPatch(on) {
    try { window.dispatchEvent(new CustomEvent('pwt-confirm', { detail: on ? 'on' : 'off' })); } catch (e) {}
  }
  function loadingText(doc) {
    var cands = doc.querySelectorAll('div, p, span, section, header, [role="status"], [role="alert"]');
    for (var i = 0; i < cands.length; i++) {
      var tn = cands[i].tagName;
      if (tn === 'SCRIPT' || tn === 'STYLE') continue;
      var tx = norm(cands[i].textContent);
      if (tx.length < 120 && /audio is loading|please wait/i.test(tx)) return tx;
    }
    return '';
  }
  async function clickAndWait(el, row) {
    var before = norm(row.textContent);
    el.click();
    for (var w = 0; w < 14; w++) {
      await sleep(120);
      if (!row.isConnected || norm(row.textContent) !== before) return true;
    }
    return false;
  }

  // ---- the whole run: extends and merges first, then trim what they touched
  function segTimes(doc, idx) {
    var rows = doc.querySelectorAll('tr.pw-seg, [data-seg-row]');
    for (var i = 0; i < rows.length; i++) {
      if (String(segOf(rows[i])) !== String(idx)) continue;
      var s = rows[i].querySelector('input[data-field="start"], [data-field="start"]');
      var e = rows[i].querySelector('input[data-field="end"], [data-field="end"]');
      var ta = rows[i].querySelector('textarea[data-field="text"], textarea.pw-seg-text, textarea');
      return { s: s ? tsec(s.value) : null, e: e ? tsec(e.value) : null, text: ta ? String(ta.value || '') : '' };
    }
    return null;
  }
  function neighbours(doc) {
    var rows = doc.querySelectorAll('tr.pw-seg, [data-seg-row]'), out = [];
    for (var i = 0; i < rows.length; i++) out.push({ idx: segOf(rows[i]), s: (function () { var e = rows[i].querySelector('[data-field="start"]'); return e ? tsec(e.value) : null; })(), e: (function () { var e = rows[i].querySelector('[data-field="end"]'); return e ? tsec(e.value) : null; })() });
    out.sort(function (a, b) { return (a.s == null ? 1e9 : a.s) - (b.s == null ? 1e9 : b.s); });
    return out;
  }
  // the stretch an extend would actually cover, worked out from the segment times when the row does not name it
  function extendWindow(doc, seg, side) {
    var list = neighbours(doc), me = -1, i;
    for (i = 0; i < list.length; i++) if (String(list[i].idx) === String(seg)) { me = i; break; }
    if (me < 0) return null;
    var a = null, b = null;
    if (side === 'forward' || side === 'end') { a = list[me].e; b = me + 1 < list.length ? list[me + 1].s : null; }
    else { a = me > 0 ? list[me - 1].e : null; b = list[me].s; }
    if (a == null || b == null || !(b > a)) return null;
    return [a, b];
  }

  async function run(doc) {
    var out = { merged: 0, extended: 0, trimmed: 0, skipped: [], failed: [], touched: {}, report: [], snap: null };
    confirmPatch(true);
    try {
      out.snap = snapshot(doc);
      root.__pwtSnap = out.snap;
      var bt = loadingText(doc);
      if (bt) { out.blocked = 'audio'; out.skipped.push('Audio is still loading — wait for it'); return out; }
      var touched = {};
      var mark = function (idx, what) {
        if (idx === null) return;
        touched[idx] = true;
        out.touched[idx] = out.touched[idx] || [];
        out.touched[idx].push(what);
      };

      // pass 1a: extend, so any speech with no segment is covered before anything is merged
      var parkedExt = {};
      for (var round = 0; round < 200; round++) {
        var items = plan(doc), item = null, i;
        for (i = 0; i < items.length; i++) {
          if (!items[i].el || parkedExt[items[i].text]) continue;
          if (items[i].kind === 'clip' || items[i].kind === 'forward' || items[i].kind === 'back') { item = items[i]; break; }
        }
        if (!item) break;
        var act = (item.el.getAttribute('data-action') || '').toLowerCase();
        if (ALLOW.indexOf(act) < 0) { out.skipped.push('not allowed: ' + act); break; }
        if (NEVER.indexOf(act) >= 0 || SUBMIT.test(item.text)) { out.skipped.push('blocked: ' + act); break; }
        // the row names the stretch it would cover: if the channel audio there is silence, leave it
        var mine = segTimes(doc, item.seg);
        if (mine && !String(mine.text || '').trim()) {
          out.skipped.push('extend skipped: segment ' + (item.seg == null ? '?' : item.seg) + ' has no text, so there is nothing to extend — ' + item.text);
          parkedExt[item.text] = true;
          continue;
        }
        var rng = /\b(\d+:\d+(?:\.\d+)?)\s*[\u2013\u2014-]\s*(\d+:\d+(?:\.\d+)?)\b/.exec(item.text || '');
        if (!rng) {
          var win = extendWindow(doc, item.seg, item.kind);
          if (win) rng = [null, win[0].toFixed(2), win[1].toFixed(2)];
        }
        if (rng) {
          var u0 = laneUrl(doc, chanOf(doc, item.seg));
          if (u0) {
            try {
              var spx = await isSpeechWindow(u0, tsec(rng[1]), tsec(rng[2]), null);
              if (spx && !spx.speech) {
                out.skipped.push('extend skipped: that stretch is silence in the audio (rms ' + spx.rms.toFixed(4) + ' vs floor ' + spx.floor.toFixed(4) + ') — ' + item.text);
                parkedExt[item.text] = true;
                continue;
              }
              if (spx) out.probed = (out.probed || 0) + 1;
            } catch (e) {}
          }
        }
        var ok = await clickAndWait(item.el, item.row);
        if (!ok) { out.failed.push('the click did nothing — ' + item.text); break; }
        out.extended++;
        mark(item.seg, 'extended ' + (item.side || ''));
      }

      // pass 1b: merge, but only when the page found no speech in the gap
      var parked = {};
      for (var round2 = 0; round2 < 200; round2++) {
        var items2 = plan(doc), pickM = null, j;
        for (j = 0; j < items2.length; j++) {
          if (items2[j].kind !== 'merge' || !items2[j].el) continue;
          if (parked[items2[j].text]) continue;
          pickM = items2[j]; break;
        }
        if (!pickM) break;
        if (pickM.speechGap) {
          // there is speech in that stretch and it is still uncovered: do not merge over it
          parked[pickM.text] = true;
          out.skipped.push('merge skipped: the page says there is speech with no segment (# ' + pickM.speechOn + ') — ' + pickM.text);
          continue;
        }
        // no speech row: measure the gap itself from the channel audio before merging
        var gap = gapWindow(doc, pickM);
        if (gap) {
          var ch = chanOf(doc, gap.idx);
          var url = laneUrl(doc, ch);
          if (url) {
            try {
              var sp = await isSpeechWindow(url, gap.t0, gap.t1, null);
              if (sp && sp.speech) {
                parked[pickM.text] = true;
                out.skipped.push('merge skipped: the gap has sound (rms ' + sp.rms.toFixed(4) + ' vs floor ' + sp.floor.toFixed(4) + ') — ' + pickM.text);
                continue;
              }
              if (sp) out.probed = (out.probed || 0) + 1;
            } catch (e) { out.skipped.push('could not read the audio for this gap — ' + pickM.text); }
          }
        }
        var okM = await clickAndWait(pickM.el, pickM.row);
        if (!okM) { out.failed.push('the merge click did nothing — ' + pickM.text); break; }
        out.merged++;
        mark(pickM.seg, 'merged (gap was silence)');
      }

      // pass 2: trim the segments the extends and merges touched
      for (var r2 = 0; r2 < 120; r2++) {
        var list = plan(doc), pick = null;
        for (i = 0; i < list.length; i++) {
          if (list[i].kind !== 'trim' || !list[i].el) continue;
          if (list[i].seg === null || !touched[list[i].seg]) continue;
          pick = list[i]; break;
        }
        if (!pick) break;
        var tw = trimWindow(doc, pick);
        if (tw && tw.amount > 0) {
          var ch2 = chanOf(doc, pick.seg), url2 = laneUrl(doc, ch2);
          if (url2) {
            try {
              var sp2 = await isSpeechWindow(url2, tw.t0, tw.t1, null);
              if (sp2 && sp2.speech) {
                parked['t' + pick.text] = true;
                out.skipped.push('trim skipped: the audio in that window is not silence (rms ' + sp2.rms.toFixed(4) + ' vs floor ' + sp2.floor.toFixed(4) + ') — ' + pick.text);
                pick = null;
              } else if (sp2) out.probed = (out.probed || 0) + 1;
            } catch (e) {}
          }
        }
        if (!pick) continue;
        var ok2 = await clickAndWait(pick.el, pick.row);
        if (!ok2) { out.failed.push('the trim did nothing — ' + pick.text); break; }
        out.trimmed++;
        mark(pick.seg, 'trimmed ' + (pick.side || ''));
      }

      // report per segment + the rows we left alone
      Object.keys(out.touched).sort(function (a, b) { return a - b; }).forEach(function (n) {
        out.report.push('#' + n + ': ' + out.touched[n].join(', '));
      });
      plan(doc).forEach(function (it) {
        if (it.kind === 'trim' && (it.seg === null || !touched[it.seg])) { out.skipped.push('#' + it.seg + ' silence left (not touched by this run)'); return; }
        if (!it.kind) out.skipped.push(it.reason + ' — ' + it.text);
      });
      // what is still flagged at the end, so nothing is left silently
      try {
        var errs = doc.querySelectorAll('li.pw-flag-error, .pw-flag-error');
        var wrn = doc.querySelectorAll('li.pw-flag-warning, .pw-flag-warning');
        out.left = { errors: errs.length, warnings: wrn.length, rows: [] };
        var all = [];
        for (var q = 0; q < errs.length; q++) all.push({ el: errs[q], kind: 'error' });
        for (var q2 = 0; q2 < wrn.length; q2++) all.push({ el: wrn[q2], kind: 'warning' });
        for (var q3 = 0; q3 < all.length && q3 < 40; q3++) {
          var rowEl = all[q3].el, acts = [], bs = rowEl.querySelectorAll('button');
          for (var q4 = 0; q4 < bs.length; q4++) { var ac = bs[q4].getAttribute('data-action') || ''; if (ac && acts.indexOf(ac) < 0) acts.push(ac); }
          out.left.rows.push(all[q3].kind + ' (segment ' + (segOf(rowEl) == null ? '?' : segOf(rowEl)) + '): ' + String(rowEl.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 90) + ' [' + acts.join(', ') + ']');
        }
        if (all.length) out.report.push('Still flagged after the cleanup: ' + errs.length + ' error row(s), ' + wrn.length + ' warning row(s). Press the row key on the segment to clear them one by one.');
      } catch (e) {}
      return out;
    } finally { confirmPatch(false); }
  }

  // ---- put the segment edges back the way they were
  async function undo(doc, snap) {
    var out = { restored: 0, failed: [] };
    if (!snap) return out;
    var keys = Object.keys(snap);
    for (var i = 0; i < keys.length; i++) {
      var n = keys[i], t = times(doc, n);
      if (!t) { out.failed.push('#' + n + ' is gone'); continue; }
      if (t.start === snap[n].start && t.end === snap[n].end) continue;
      if (t.start !== snap[n].start) setTime(doc, t.s, snap[n].start);
      if (t.end !== snap[n].end) setTime(doc, t.e, snap[n].end);
      await sleep(60);
      var now = times(doc, n);
      if (now && now.start === snap[n].start && now.end === snap[n].end) out.restored++;
      else out.failed.push('#' + n);
    }
    return out;
  }


  // ---- audio: the page keeps one <audio src="blob:..."> per channel lane, holding that
  // channel's own WAV. We stream just the slice we need, so nothing is decoded or played.
  function laneUrl(doc, chan) {
    var lane = doc.querySelector('.pw-lane[data-ch="' + chan + '"]');
    var sel = 'audio[src^="blob:"], audio[src^="data:"]';
    var a = lane ? lane.querySelector(sel) : null;
    if (!a) { var all = doc.querySelectorAll(sel); a = all[Math.min(chan || 0, all.length - 1)] || null; }
    return a ? a.src : '';
  }
  async function readBytes(url, offset, length) {
    var res = await fetch(url);
    if (!res.ok) throw new Error('blob read failed');
    if (!res.body || !res.body.getReader) {
      var buf = await res.arrayBuffer();
      var off = Math.min(offset, buf.byteLength), len = Math.max(0, Math.min(length, buf.byteLength - off));
      return new Uint8Array(buf, off, len);
    }
    var reader = res.body.getReader(), pos = 0, need = offset + length, chunks = [];
    while (pos < need) {
      var r = await reader.read();
      if (r.done) break;
      var c = r.value;
      if (pos + c.length > offset) chunks.push(c.subarray(Math.max(0, offset - pos)));
      pos += c.length;
    }
    try { reader.cancel(); } catch (e) {}
    var total = 0, i;
    for (i = 0; i < chunks.length; i++) total += chunks[i].length;
    var out = new Uint8Array(Math.min(length, total)), o = 0;
    for (i = 0; i < chunks.length; i++) { var take = Math.min(chunks[i].length, out.length - o); if (take <= 0) break; out.set(chunks[i].subarray(0, take), o); o += take; }
    return out;
  }
  function str4(v, o) { return String.fromCharCode(v.getUint8(o), v.getUint8(o + 1), v.getUint8(o + 2), v.getUint8(o + 3)); }
  function wavInfo(bytes) {
    if (!bytes || bytes.length < 44) return null;
    var v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (str4(v, 0) !== 'RIFF' || str4(v, 8) !== 'WAVE') return null;
    var p = 12, info = null;
    while (p + 8 <= bytes.length) {
      var id = str4(v, p), size = v.getUint32(p + 4, true), body = p + 8;
      if (id === 'fmt ') {
        info = { format: v.getUint16(body, true), channels: v.getUint16(body + 2, true), rate: v.getUint32(body + 4, true), bits: v.getUint16(body + 14, true) };
      } else if (id === 'data' && info) {
        info.dataOffset = body; info.dataSize = size;
        return info;
      }
      p = body + size + (size % 2);
    }
    return info && info.dataOffset ? info : null;
  }
  // read the first 4 KB to learn the format, then the slice itself
  async function wavAt(url) {
    var head = await readBytes(url, 0, 4096);
    var info = wavInfo(head);
    if (!info) return null;
    if (!info.dataOffset || info.dataSize === undefined) {
      // the data chunk header can sit past 4 KB in odd files: read a bigger head
      var big = await readBytes(url, 0, 262144);
      var i2 = wavInfo(big);
      if (i2 && i2.dataOffset) { i2.head = big; return i2; }
      return null;
    }
    info.head = head;
    return info;
  }
  function frameBytes(info) { return Math.max(1, (info.bits / 8) * info.channels); }
  async function energyAt(url, t0, t1) {
    var info = await wavAt(url);
    if (!info) return null;
    var fb = frameBytes(info), start = Math.max(0, Math.floor(t0 * info.rate) * fb), len = Math.max(fb, Math.floor((t1 - t0) * info.rate) * fb);
    var bytes = await readBytes(url, info.dataOffset + start, len);
    if (!bytes.length) return null;
    var v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), n = Math.floor(bytes.length / fb), sum = 0, peak = 0, count = 0;
    for (var i = 0; i < n; i++) {
      var acc = 0;
      for (var c = 0; c < info.channels; c++) {
        var off = i * fb + c * (info.bits / 8), s;
        if (info.bits === 16) s = v.getInt16(off, true) / 32768;
        else if (info.bits === 32 && info.format === 3) s = v.getFloat32(off, true);
        else if (info.bits === 8) s = (v.getUint8(off) - 128) / 128;
        else s = 0;
        acc += s * s;
        var a = Math.abs(s); if (a > peak) peak = a;
      }
      sum += acc / info.channels; count++;
    }
    return { rms: count ? Math.sqrt(sum / count) : 0, peak: peak, seconds: count / info.rate };
  }
  // the file's own noise floor: the quietest fifth of a spread of windows
  async function noiseFloor(url) {
    var info = await wavAt(url);
    if (!info) return null;
    var total = info.dataSize / frameBytes(info) / info.rate;
    var vals = [], i;
    for (i = 1; i <= 12; i++) {
      var t = (total * i) / 14, e = await energyAt(url, Math.max(0, t - 0.25), t + 0.25);
      if (e) vals.push(e.rms);
    }
    if (!vals.length) return null;
    vals.sort(function (a, b) { return a - b; });
    return vals[Math.floor(vals.length * 0.2)];
  }
  async function isSpeechWindow(url, t0, t1, floor) {
    var e = await energyAt(url, t0, t1);
    if (!e) return null;
    var f = (floor === null || floor === undefined) ? await noiseFloor(url) : floor;
    if (f === null) return null;
    var limit = Math.max(f * 6, f + 0.006);
    return { speech: e.rms > limit, rms: e.rms, peak: e.peak, floor: f, limit: limit };
  }

  // ---- speaker metadata: accent, extra speaker = No, and sex when the text is unambiguous
  var FEM = ['انتي', 'انتى', 'مبسوطة', 'مبسوطه', 'رايحة', 'رايحه', 'تعبانة', 'تعبانه', 'جاهزة', 'جاهزه', 'مشغولة', 'مشغوله', 'متأكدة', 'متأكده', 'زعلانة', 'زعلانه',
             'قاعدة', 'واقفة', 'بتقولي', 'بتعملي', 'كنتي', 'قولتي', 'روحتي', 'شوفتي', 'عايزة', 'محتاجة', 'فاكرة', 'ناسية', 'حبيبتي', 'مدام'];
  var FEM_PHRASES = ['يا أستاذة', 'يا استاذة', 'يا حاجة'];
  var MASC = ['مبسوط', 'رايح', 'تعبان', 'جاهز', 'مشغول', 'متأكد', 'زعلان', 'قاعد', 'واقف', 'بتقول', 'بتعمل', 'كنت', 'قولت', 'روحت', 'شوفت', 'عايز', 'محتاج', 'فاكر', 'ناسي', 'باشا'];
  var MASC_PHRASES = ['يا أستاذ', 'يا استاذ'];
  function tokens(text) {
    return String(text || '').toLowerCase().replace(/[^\u0621-\u064A0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
  }
  function countHits(text, words) {
    var tk = tokens(text), n = 0;
    words.forEach(function (w) { if (tk.indexOf(w.toLowerCase()) >= 0) n++; });
    return n;
  }
  function countPhrases(text, phrases) {
    var low = ' ' + String(text || '').toLowerCase().replace(/[^\u0621-\u064A0-9\s]/g, ' ') + ' ';
    var n = 0;
    phrases.forEach(function (p) { if (low.indexOf(' ' + p.toLowerCase() + ' ') >= 0) n++; });
    return n;
  }
  function speakerSegs(doc, idx, chan) {
    var out = [];
    var list = doc.querySelectorAll('tr.pw-seg, [data-seg-row]');
    for (var i = 0; i < list.length; i++) {
      var sel = list[i].querySelector('select[data-field="speakerIdx"], [data-field="speakerIdx"]');
      if (!sel || norm(sel.value) !== String(idx)) continue;
      var ch = list[i].querySelector('select[data-field="channel"], [data-field="channel"]');
      if (chan !== null && ch && norm(ch.value) !== String(chan)) continue;
      var ta = list[i].querySelector('textarea[data-field="text"], textarea.pw-seg-text, textarea');
      if (ta) out.push(ta.value || '');
    }
    return out;
  }
  function evWords(text, words) {
    var tk = tokens(text), out = [];
    words.forEach(function (w) { if (out.length < 3 && tk.indexOf(w.toLowerCase()) >= 0) out.push(w); });
    return out;
  }
  function guessSex(texts) {
    var joined = texts.join(' \n ');
    var f = countHits(joined, FEM) + countPhrases(joined, FEM_PHRASES);
    var m = countHits(joined, MASC) + countPhrases(joined, MASC_PHRASES);
    var ev = [];
    if (f) ev = ev.concat(evWords(joined, FEM));
    if (!ev.length) { for (var i = 0; i < FEM_PHRASES.length; i++) if (joined.indexOf(FEM_PHRASES[i]) >= 0) { ev.push(FEM_PHRASES[i]); break; } }
    if (!f && m) { ev = evWords(joined, MASC); if (!ev.length) { for (var j = 0; j < MASC_PHRASES.length; j++) if (joined.indexOf(MASC_PHRASES[j]) >= 0) { ev.push(MASC_PHRASES[j]); break; } } }
    if (f > 0 && m === 0) return { sex: 'female', f: f, m: m, ev: ev, clean: true };
    if (m > 0 && f === 0) return { sex: 'male', f: f, m: m, ev: ev, clean: true };
    return { sex: '', f: f, m: m, ev: [] };
  }
  // a gendered word in the speaker's own label, used only when the words say nothing
  function labelSex(label) {
    var l = String(label || '').toLowerCase();
    if (/أستاذة|استاذة|مدام|حاجة|miss\b|mrs\b|ms\b/.test(l)) return 'female';
    if (/أستاذ|استاذ|باشا|mr\b|sir\b/.test(l)) return 'male';
    return '';
  }
  // every speaker leaves with a sex. Own words decide when they point one way; otherwise the label, then
  // the rest of the unit's speakers, then a last resort. Anything not from the speaker's own words is
  // marked uncertain so he can see it at a glance.
  function pickSex(items) {
    var fem = 0, masc = 0;
    items.forEach(function (x) { if (x.g.sex === 'female') fem++; else if (x.g.sex === 'male') masc++; });
    items.forEach(function (x) {
      if (x.g.sex) { x.sex = x.g.sex; x.why = 'its own words'; x.uncertain = false; return; }
      if (x.g.f > x.g.m) { x.sex = 'female'; x.why = 'its own words, more feminine than masculine (' + x.g.f + ' / ' + x.g.m + ')'; x.uncertain = true; return; }
      if (x.g.m > x.g.f) { x.sex = 'male'; x.why = 'its own words, more masculine than feminine (' + x.g.m + ' / ' + x.g.f + ')'; x.uncertain = true; return; }
      var ls = labelSex(x.label);
      if (ls) { x.sex = ls; x.why = 'the label «' + x.label + '»'; x.uncertain = true; return; }
      if (fem > masc) { x.sex = 'female'; x.why = "the unit's other speakers (" + fem + ' female, ' + masc + ' male)'; x.uncertain = true; return; }
      if (masc > fem) { x.sex = 'male'; x.why = "the unit's other speakers (" + fem + ' female, ' + masc + ' male)'; x.uncertain = true; return; }
      x.sex = 'male'; x.why = 'nothing in the unit points either way, last resort'; x.uncertain = true;
    });
    return items;
  }
  async function fillSpeaker(doc) {
    var out = { accent: 0, sex: 0, extra: 0, needsEye: [], skipped: [], failed: [], report: [], sexUncertain: [] };
    var win = root;
    // the page-wide question: is a speaker other than the participants present?
    var noRadio = doc.querySelector('input[name="pw-extra-speaker-present"][value="no"]');
    if (noRadio) {
      if (!noRadio.checked) { try { noRadio.click(); } catch (e) {} }
      await sleep(60);
      if (noRadio.checked) out.extra = 1; else out.failed.push('extra speaker = No did not stick');
    }
    var ins = doc.querySelectorAll('input[data-field="accent"]');
    var items = [];
    for (var i = 0; i < ins.length; i++) {
      var el = ins[i];
      if (el.disabled || el.readOnly) continue;
      var row = el.closest ? el.closest('tr, li, .row, [data-key]') : null;
      if (!row) { out.skipped.push('no speaker row'); continue; }
      var langEl = row.querySelector('input[data-field="language"], select[data-field="language"]');
      var lang = langEl ? norm(langEl.value) : '';
      if (!lang) { var mm = /ar-[A-Za-z]{2}/.exec(norm(row.textContent)); lang = mm ? mm[0] : ''; }
      if (!/^ar-EG$/i.test(lang)) { out.skipped.push('language ' + (lang || 'unknown') + ' is not ar-EG'); continue; }
      // accent
      try { Object.getOwnPropertyDescriptor(win.HTMLInputElement.prototype, 'value').set.call(el, 'Egyptian Arabic'); }
      catch (e2) { el.value = 'Egyptian Arabic'; }
      el.dispatchEvent(new win.Event('input', { bubbles: true }));
      el.dispatchEvent(new win.Event('change', { bubbles: true }));
      await sleep(60);
      var nameSpan0 = row.querySelector('.pw-speaker-name');
      var name0 = norm(row.getAttribute('data-speaker') || '') || norm(row.getAttribute('data-key') || '') || (nameSpan0 ? norm(nameSpan0.textContent) : '') || ('row ' + (i + 1));
      if (/^egyptian arabic$/i.test(norm(el.value))) out.accent++; else out.failed.push('accent did not stick for ' + name0);
      var sexSel = row.querySelector('select[data-field="sex"]');
      var cur = sexSel ? norm(sexSel.value) : '';
      items.push({
        el: el, row: row, name: name0, sexSel: sexSel, cur: cur,
        label: (nameSpan0 ? norm(nameSpan0.textContent) : '') || norm(row.getAttribute('data-key') || ''),
        texts: []
      });
    }
    // this speaker's own segments, for the sex decision
    items.forEach(function (x, n) {
      if (!x.sexSel || x.cur === 'male' || x.cur === 'female') return;
      var dm = /speaker-(\d+)/.exec(x.name);
      var di = norm(x.row.getAttribute('data-idx') || '');
      var cm = /channel-(\d+)/.exec(x.name);
      x.texts = speakerSegs(doc, (dm ? dm[1] : (di || n)), cm ? cm[1] : null);
      x.g = guessSex(x.texts);
    });
    pickSex(items);
    for (var k = 0; k < items.length; k++) {
      var x = items[k];
      if (!x.sexSel) { out.needsEye.push(x.name + ': no sex field'); out.report.push(x.name + ': accent set, no sex field on this row'); continue; }
      if (x.cur === 'male' || x.cur === 'female') { out.report.push(x.name + ': accent set, sex already ' + x.cur + ' (left alone)'); continue; }
      if (!x.texts.length) { out.needsEye.push(x.name + ': no segments found'); out.report.push(x.name + ': accent set, sex ' + x.sex + ' — uncertain, no segments found for this speaker'); out.sexUncertain.push(x.name); }
      else {
        var evTxt = (x.g && x.g.ev && x.g.ev.length) ? x.g.ev.join('، ') : '';
        out.report.push(x.name + ': accent set, sex ' + x.sex + (x.uncertain ? ' — uncertain, ' + x.why : (evTxt ? ' (' + evTxt + ')' : '')));
        if (x.uncertain) out.sexUncertain.push(x.name);
      }
      try { Object.getOwnPropertyDescriptor(win.HTMLSelectElement.prototype, 'value').set.call(x.sexSel, x.sex); }
      catch (e3) { x.sexSel.value = x.sex; }
      x.sexSel.dispatchEvent(new win.Event('input', { bubbles: true }));
      x.sexSel.dispatchEvent(new win.Event('change', { bubbles: true }));
      await sleep(60);
      if (norm(x.sexSel.value) === x.sex) out.sex++;
      else out.failed.push('sex did not stick for ' + x.name);
    }
    return out;
  }

  root.PWT_MAINT_VERSION = VERSION;
  root.PWT_MAINT = { plan: plan, run: run, undo: undo, snapshot: snapshot, fillSpeaker: fillSpeaker, fillAccent: fillSpeaker, _decide: decide, _guessSex: guessSex, _pickSex: pickSex, _energyAt: energyAt, _floor: noiseFloor, _isSpeech: isSpeechWindow, _laneUrl: laneUrl, version: VERSION };
// message bridge so the popup can also ask a single frame
try {
  if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener(function (m, snd, send) {
      if (!m) return;
      if (m.type === 'PWT_CLEAN_WARNINGS') { root.PWT_MAINT.run(document).then(send, function (e) { send({ merged: 0, extended: 0, trimmed: 0, skipped: [], failed: [String(e && e.message || e)] }); }); return true; }
      if (m.type === 'PWT_UNDO_CLEAN') { root.PWT_MAINT.undo(document, root.__pwtSnap).then(send, function (e) { send({ restored: 0, failed: [String(e && e.message || e)] }); }); return true; }
      if (m.type === 'PWT_ACCENT') { root.PWT_MAINT.fillSpeaker(document).then(send, function (e) { send({ accent: 0, sex: 0, extra: 0, needsEye: [], skipped: [], failed: [String(e && e.message || e)] }); }); return true; }
    });
  }
} catch (e) {}

})(typeof window !== 'undefined' ? window : this);
