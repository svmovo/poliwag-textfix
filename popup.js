// one icon family for the whole popup: 16px box, 1.5 stroke, round caps, outline only (By svmovo, Dec 17)
var PWT_ICON = function (name) {
  var d = {
    x: '<path d="M4.5 4.5l7 7M11.5 4.5l-7 7"/>',
    reset: '<path d="M3.5 6.2A5.5 5.5 0 1 1 3.2 9.6"/><path d="M3.2 3.2v3.2h3.2"/>',
    del: '<path d="M3 5.5A1.5 1.5 0 0 1 4.5 4h8l3 4-3 4h-8A1.5 1.5 0 0 1 3 10.5z"/><path d="M7.5 6.5l3 3M10.5 6.5l-3 3"/>',
    copy: '<rect x="5.5" y="5.5" width="7" height="7" rx="1.5"/><path d="M10.5 5.5V4A1.5 1.5 0 0 0 9 2.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5"/>',
    paste: '<rect x="3.5" y="3.2" width="9" height="10.3" rx="1.5"/><path d="M6 3.2v-.7c0-.7.6-1.3 1.3-1.3h1.4c.7 0 1.3.6 1.3 1.3v.7"/>',
    ns: '<path d="M3 6.5v3A1.5 1.5 0 0 0 4.5 11h7A1.5 1.5 0 0 0 13 9.5v-3"/><path d="M8 2.5v5.5"/><path d="M6 6l2 2 2-2"/>'
  }[name] || '';
  return '<svg class="ic" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
};
var msg = document.getElementById('msg');
function flash(t) { msg.textContent = t; setTimeout(function () { msg.textContent = ''; }, 2200); }
// copies the corrected text of the segment he is standing on, from the page (By svmovo, Dec 17)
var csBtn = document.getElementById('copyseg');
if (csBtn) csBtn.onclick = async function () {
  try {
    var tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    var tab = tabs[0];
    if (!tab || !/^https:/.test(tab.url || '')) { flash("Open the Poliwag page first"); return; }
    var res = await chrome.tabs.sendMessage(tab.id, { type: 'PWT_SEGMENT_TEXT' }).catch(function () { return null; });
    var txt = res && res.text ? String(res.text) : '';
    if (!txt.trim()) { flash("No corrected text yet — open a segment first"); return; }
    await navigator.clipboard.writeText(txt);
    flash("Copied");
  } catch (e) { flash("Couldn't copy"); }
};

// ---- Activate: the site permission, then the arrow and the panel on the page (By svmovo, Dec 20)
(async function () {
  var $ = function (i) { return document.getElementById(i); };
  var btn = $('showbar'); if (!btn) return;
  var tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  var tab = tabs[0], url = tab && tab.url;
  if (!url || !/^https:/.test(url)) { $('where').textContent = "Open the Poliwag page first"; btn.disabled = true; return; }
  var origin = new URL(url).origin;
  $('where').textContent = new URL(url).host;
  async function has() { try { return await chrome.permissions.contains({ origins: [origin + '/*'] }); } catch (e) { return false; } }
  async function render() { btn.textContent = (await has()) ? 'Activate' : 'Enable on this site'; }
  async function inject() {
    var t = { tabId: tab.id, allFrames: true };
    await chrome.scripting.executeScript({ target: t, files: ['fix.js', 'bridge.js'] });
    chrome.scripting.executeScript({ target: t, files: ['maint.js'] }).catch(function () {});
    chrome.scripting.executeScript({ target: t, world: 'MAIN', files: ['keys-main.js'] }).catch(function () {});
    chrome.scripting.executeScript({ target: t, files: ['keys-bridge.js'] }).catch(function () {});
    chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['dock.js'] }).catch(function () {});
    chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['panel.js'] }).catch(function () {});
  }
  btn.onclick = async function () {
    $('err').textContent = '';
    try {
      if (!(await has())) {
        var got = await chrome.permissions.request({ origins: [origin + '/*'] });
        if (!got) { $('err').style.color = '#f0a6b0'; $('err').textContent = "Permission was declined."; return; }
        await chrome.runtime.sendMessage({ type: 'SYNC' });
      }
      await inject();
      $('err').style.color = '#8fd0e8'; $('err').textContent = "Done. The arrow is on the page.";
      render();
    } catch (e) { $('err').style.color = '#f0a6b0'; $('err').textContent = "Couldn't: " + String(e && e.message || e); }
  };
  render();
})();

// ---- keyboard shortcuts per channel
(async function () {
  var DEF = { keysOn: true, keysMap: ['Digit1', 'Digit2', 'Digit3', ''], stopOthers: true, keysAll: ['Digit4', ''] };
  var s = await chrome.storage.local.get(DEF);
  if (/^Digit1,Digit2,(Digit3,Digit4|Digit3,|,)$/.test(s.keysMap.join())) s.keysMap = DEF.keysMap.slice();
  var box = document.getElementById('keyrows');
  function label(c) { return c ? c.replace(/^Digit/, '').replace(/^Key/, '').replace(/^Numpad/, 'Num ') : '—'; }
  function save() { chrome.storage.local.set({ keysMap: s.keysMap, keysAll: s.keysAll }); }
  function get(i) { return i >= 4 ? s.keysAll[i - 4] : s.keysMap[i]; }
  function put(i, c) { if (i >= 4) s.keysAll[i - 4] = c; else s.keysMap[i] = c; }
  function draw() {
    box.innerHTML = '';
    [0, 1, 2, 4].forEach(function (i) {
      var row = document.createElement('div'); row.className = 'krow';
      var name = document.createElement('span'); name.textContent = i >= 4 ? "All channels" : "Channel " + i;
      var b = document.createElement('button'); b.className = 'sec kbtn'; b.textContent = label(get(i));
      b.onclick = function () {
        b.textContent = "Press a key…"; b.focus();
        function h(e) {
          e.preventDefault(); e.stopPropagation();
          document.removeEventListener('keydown', h, true);
          if (e.code !== 'Escape') {
            var c = e.code.replace(/^Numpad(\d)$/, 'Digit$1');
            if (/^(Control|Alt|Shift|Meta)/.test(c)) { draw(); return; }
            for (var j = 0; j < 6; j++) if (j !== i && get(j) === c) put(j, '');
            put(i, c); save();
          }
          draw();
        }
        document.addEventListener('keydown', h, true);
      };
      var x = document.createElement('button'); x.className = 'sec'; x.innerHTML = PWT_ICON('x'); x.title = "Clear";
      x.onclick = function () { put(i, ''); save(); draw(); };
      row.append(name, b, x); box.appendChild(row);
    });
  }
  var sw = document.getElementById('swapch'), swm = document.getElementById('swapmsg');
  if (sw) sw.onclick = function () {
    var a = s.keysMap[0]; s.keysMap[0] = s.keysMap[1]; s.keysMap[1] = a;
    save(); draw();
    if (swm) swm.textContent = 'Channel 0 is key ' + label(get(0)) + ' and channel 1 is key ' + label(get(1)) + '. Key 4 plays both channels.';
  };
  var on = document.getElementById('keyson'), so = document.getElementById('stopothers');
  on.checked = s.keysOn; so.checked = s.stopOthers;
  on.onchange = function () { chrome.storage.local.set({ keysOn: on.checked }); };
  so.onchange = function () { chrome.storage.local.set({ stopOthers: so.checked }); };
  draw();
})();

// ---- tag shortcuts ([breath], [laugh], [other_vocalization]) ----
(async function () {
  var DEF = ['Alt+Digit1', 'Alt+Digit3', 'Alt+Digit2', 'Alt+KeyQ', 'Alt+KeyW'];
  var TAGS = ['[breath]', '[laugh]', '[other_vocalization]', 'آآ', 'امم'];
  var DELDEF = 'Alt+Backquote';
  var COPYDEF = 'Alt+KeyX', PASTEDEF = 'Alt+KeyC', NSDEF = 'Alt+KeyA';
  var s = await chrome.storage.local.get({ tagKeys: DEF, keysMap: ['Digit1', 'Digit2', '', ''], keysAll: ['Digit4', ''], delKey: DELDEF, copyKey: COPYDEF, pasteKey: PASTEDEF, nsKey: NSDEF, customKeys: [{ key: '', word: '' }, { key: '', word: '' }] });
  var keys = DEF.slice();
  var OLDTAG = ['Alt+Digit1', 'Alt+Digit2', 'Alt+Digit3', 'Alt+Digit4', 'Alt+Digit5'];
  if (Array.isArray(s.tagKeys)) for (var z = 0; z < s.tagKeys.length && z < DEF.length; z++) if (s.tagKeys[z]) keys[z] = s.tagKeys[z];
  // v1.19.17: the old default order (1,2,3,4,5) becomes 1,3,2,Q,W; old delete/copy/paste defaults move to ` X C
  if (keys.join() === OLDTAG.join()) { keys = DEF.slice(); chrome.storage.local.set({ tagKeys: keys }); }
  var del = (typeof s.delKey === 'string' && s.delKey) ? s.delKey : DELDEF;
  var copyK = (typeof s.copyKey === 'string' && s.copyKey) ? s.copyKey : COPYDEF;
  var pasteK = (typeof s.pasteKey === 'string' && s.pasteKey) ? s.pasteKey : PASTEDEF;
  var nsK = (typeof s.nsKey === 'string' && s.nsKey) ? s.nsKey : NSDEF;
  if (nsK === 'Alt+KeyE') { nsK = NSDEF; chrome.storage.local.set({ nsKey: NSDEF }); }
  var custom = (Array.isArray(s.customKeys) ? s.customKeys : []).map(function (x) { return { key: String((x && x.key) || ''), word: String((x && x.word) || '') }; });
  while (custom.length < 2) custom.push({ key: '', word: '' });
  var mig = {};
  if (del === 'Alt+Digit6') { del = DELDEF; mig.delKey = del; }
  if (copyK === 'Alt+Digit7') { copyK = COPYDEF; mig.copyKey = copyK; }
  if (pasteK === 'Alt+Digit8') { pasteK = PASTEDEF; mig.pasteKey = pasteK; }
  if (Object.keys(mig).length) chrome.storage.local.set(mig);
  var audio = [].concat(s.keysMap || [], s.keysAll || []).filter(Boolean);
  var box = document.getElementById('tagrows'), err = document.getElementById('tagerr');
  if (!box) return;
  function pretty(c) {
    if (!c) return '\u2014';
    var parts = String(c).split('+'), code = parts.pop(), out = '';
    for (var i = 0; i < parts.length; i++) out += parts[i] + '+';
    return out + code.replace(/^Digit/, '').replace(/^Key/, '').replace(/^Numpad(\d)$/, 'Num $1');
  }
  function comboOf(e) {
    var p = [];
    if (e.ctrlKey) p.push('Ctrl');
    if (e.altKey) p.push('Alt');
    if (e.shiftKey) p.push('Shift');
    if (e.metaKey) p.push('Meta');
    p.push((e.code || '').replace(/^Numpad(\d)$/, 'Digit$1'));
    return p.join('+');
  }
  function parse(txt) {
    if (!txt) return '';
    var parts = String(txt).split('+').map(function (x) { return x.trim(); }).filter(Boolean);
    var mods = [], code = '';
    parts.forEach(function (p) {
      var l = p.toLowerCase();
      if (l === 'alt' || l === 'option' || l === 'opt') mods.push('Alt');
      else if (l === 'ctrl' || l === 'control') mods.push('Ctrl');
      else if (l === 'shift') mods.push('Shift');
      else if (l === 'meta' || l === 'cmd' || l === 'command' || l === 'win') mods.push('Meta');
      else code = p;
    });
    if (!code) return '';
    var c = code;
    if (/^\d$/.test(c)) c = 'Digit' + c;
    else if (/^num\s*\d$/i.test(c)) c = 'Digit' + c.replace(/\D/g, '');
    else if (/^[a-z]$/i.test(c)) c = 'Key' + c.toUpperCase();
    else if (/^f\d{1,2}$/i.test(c)) c = c.toUpperCase();
    var out = [];
    ['Ctrl', 'Alt', 'Shift', 'Meta'].forEach(function (m) { if (mods.indexOf(m) >= 0) out.push(m); });
    out.push(c);
    return out.join('+');
  }
  function problem(c) {
    if (!c) return "No shortcut";
    var mods = String(c).split('+').slice(0, -1);
    if (!(mods.indexOf('Ctrl') >= 0 || mods.indexOf('Alt') >= 0 || mods.indexOf('Meta') >= 0)) return "It needs Alt, Ctrl or Cmd with the key";
    var n = 0; keys.forEach(function (x) { if (x === c) n++; });
    if (n > 1) return "That shortcut is already used by another tag";
    if (audio.indexOf(c) >= 0) return "That shortcut is already used by a channel key";
    return '';
  }
  function save() { chrome.storage.local.set({ tagKeys: keys }); }
  function set(i, c) {
    var bak = keys[i]; keys[i] = c;
    var m = problem(c);
    if (m) { keys[i] = bak; err.textContent = m + " — put back as it was"; draw(); return; }
    err.textContent = ''; save(); draw();
  }
  function draw() {
    box.innerHTML = '';
    TAGS.forEach(function (tag, i) {
      var row = document.createElement('div'); row.className = 'krow';
      var name = document.createElement('span'); name.textContent = tag; name.dir = 'ltr'; name.style.width = '150px';
      var inp = document.createElement('input'); inp.type = 'text'; inp.className = 'tin'; inp.value = pretty(keys[i]); inp.placeholder = 'Alt+1';
      inp.onfocus = function () { inp.select(); };
      inp.onkeydown = function (e) {
        e.preventDefault(); e.stopPropagation();
        if (e.code === 'Escape') { draw(); return; }
        if (/^(Control|Alt|Shift|Meta)/.test(e.code)) return;
        var c = comboOf(e); inp.value = pretty(c); set(i, c);
      };
      inp.onchange = function () { var c = parse(inp.value); if (c) set(i, c); else draw(); };
      var x = document.createElement('button'); x.className = 'sec'; x.innerHTML = PWT_ICON('reset'); x.title = "Default";
      x.onclick = function () {
        var bak = keys[i]; keys[i] = DEF[i];
        var m = problem(DEF[i]);
        if (m) { keys[i] = bak; err.textContent = m; } else { err.textContent = ''; save(); }
        draw();
      };
      row.append(name, inp, x); box.appendChild(row);
    });
    // delete / copy / paste sit in the same alt list
    function extraRow(ic, label, codeDef, getV, setV) {
      var drow = document.createElement('div'); drow.className = 'krow';
      var dname = document.createElement('span'); dname.className = 'lbl'; dname.innerHTML = PWT_ICON(ic) + '<span>' + label + '</span>';
      var dinp = document.createElement('input'); dinp.type = 'text'; dinp.className = 'tin'; dinp.value = pretty(getV()); dinp.placeholder = pretty(codeDef);
      dinp.onfocus = function () { dinp.select(); };
      function setDel(c) {
        var m = problem(c);
        if (!m && keys.indexOf(c) >= 0) m = "That shortcut is already used by tag";
        if (!m && c !== getV() && [del, copyK, pasteK, nsK].indexOf(c) >= 0) m = "That shortcut is already used by another shortcut";
        if (m) { err.textContent = m + " — put back as it was"; draw(); return; }
        setV(c); err.textContent = ''; draw();
      }
      dinp.onkeydown = function (e) {
        e.preventDefault(); e.stopPropagation();
        if (e.code === 'Escape') { draw(); return; }
        if (/^(Control|Alt|Shift|Meta)/.test(e.code)) return;
        setDel(comboOf(e));
      };
      dinp.onchange = function () { var c = parse(dinp.value); if (c) setDel(c); else draw(); };
      var dx = document.createElement('button'); dx.className = 'sec'; dx.innerHTML = PWT_ICON('reset'); dx.title = "Default";
      dx.onclick = function () { setV(codeDef); draw(); };
      drow.append(dname, dinp, dx); box.appendChild(drow);
    }
    extraRow('del', "Delete a character", DELDEF, function () { return del; }, function (c) { del = c; chrome.storage.local.set({ delKey: c }); });
    extraRow('copy', "Copy", COPYDEF, function () { return copyK; }, function (c) { copyK = c; chrome.storage.local.set({ copyKey: c }); });
    extraRow('paste', "Paste", PASTEDEF, function () { return pasteK; }, function (c) { pasteK = c; chrome.storage.local.set({ pasteKey: c }); });
    extraRow('ns', "Not speech / fix the row", NSDEF, function () { return nsK; }, function (c) { nsK = c; chrome.storage.local.set({ nsKey: c }); });
    // two slots of his own: type the word, press the key (By svmovo, Dec 21)
    [0, 1].forEach(function (ci) {
      var crow = document.createElement('div'); crow.className = 'krow';
      var cw = document.createElement('input'); cw.type = 'text'; cw.className = 'tin'; cw.placeholder = 'Your word'; cw.dir = 'rtl';
      cw.value = custom[ci].word || '';
      cw.style.width = '110px';
      cw.onchange = function () { custom[ci].word = String(cw.value || ''); chrome.storage.local.set({ customKeys: custom }); };
      var ck = document.createElement('input'); ck.type = 'text'; ck.className = 'tin'; ck.value = pretty(custom[ci].key); ck.placeholder = 'Alt+…';
      ck.onfocus = function () { ck.select(); };
      ck.onkeydown = function (e) {
        e.preventDefault(); e.stopPropagation();
        if (e.code === 'Escape') { draw(); return; }
        if (/^(Control|Alt|Shift|Meta)/.test(e.code)) return;
        var c = comboOf(e), m = problem(c);
        if (!m && [del, copyK, pasteK, nsK].indexOf(c) >= 0) m = "That shortcut is already used by another shortcut";
        if (!m) { for (var q = 0; q < custom.length; q++) if (q !== ci && custom[q].key === c) m = "That shortcut is already used by the other slot"; }
        if (m) { err.textContent = m + " — put back as it was"; draw(); return; }
        custom[ci].key = c; chrome.storage.local.set({ customKeys: custom }); err.textContent = ''; draw();
      };
      ck.onchange = function () { var c = parse(ck.value); if (c) { custom[ci].key = c; chrome.storage.local.set({ customKeys: custom }); } draw(); };
      var cx = document.createElement('button'); cx.className = 'sec'; cx.innerHTML = PWT_ICON('x'); cx.title = 'Clear';
      cx.onclick = function () { custom[ci] = { key: '', word: '' }; chrome.storage.local.set({ customKeys: custom }); draw(); };
      crow.append(cw, ck, cx); box.appendChild(crow);
    });
  }
  draw();
})();

// ---- topics: parse a block and drop it into Maven's picker (By svmovo, Dec 17)
(function () {
  var OFFICIAL = ["Local Traditions", "Dream Jobs", "Arts & Culture", "Transportation & Travel", "Games & Entertainment", "Ways to Relax", "Fashion & Style", "Food & Cuisine", "Parenting", "Household Chores", "Books & Reading", "Education & Learning", "Time Management & Productivity", "Communication & Social Media", "Best Advice You've Been Given", "Home & Living", "Future Trends & Innovation", "Morning Routines", "Nature & Environment", "Technology & Digital Life", "TV Shows & Movies", "Relationships", "Recent Discoveries", "Skills You Wish You Had", "Weather & Seasons", "Music & Audio Entertainment", "Pets", "Health & Wellness", "Childhood Cartoons", "Weekend Plans", "Shopping & Consumer Trends", "Sports & Physical Activities", "Celebrities", "Hobbies & Leisure Activities", "Helpful Habits", "Favorite Cities", "Aging & Getting Older", "Celebrations & Festivals", "Collecting & Memorabilia", "Community & Neighborhood Life", "Cooking & Recipes", "Cultural Traditions vs. Modern Life", "Death, Grief & Remembrance", "DIY & Home Repairs", "Dreams & Aspirations", "Family Dynamics", "Humor & Comedy", "Immigration & Living Abroad", "Language & Multilingualism", "Money & Personal Finance", "National Identity & Pride", "Religion & Spirituality", "Safety & Security", "Social Issues & Justice", "Street Food & Markets", "Superstitions & Folk Beliefs", "Volunteering & Giving Back", "Work-Life Balance", "Favorites & Recommendations", "Getting Started", "Memories & Nostalgia", "Habits & Routines", "Opinions & Hot Takes", "What's Changed", "Future Hopes", "People Who Influenced You", "Cultural Differences", "Biggest Misconceptions"];
  window.__OFFICIAL = OFFICIAL;
  var box = document.getElementById('topicsbox'), go = document.getElementById('topicsgo'), cp = document.getElementById('topicscopy'), ms = document.getElementById('topicsmsg');
  if (!box) return;
  function norm(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
  function keyOf(s) { return norm(s).toLowerCase(); }
  var MAP = {};
  OFFICIAL.forEach(function (n) { MAP[keyOf(n)] = n; });
  function parse(text) {
    var lines = String(text || '').split(/\r?\n/), out = [], cur = null;
    lines.forEach(function (raw) {
      var line = norm(raw);
      if (!line) return;
      var hit = MAP[keyOf(line)];
      if (hit) { cur = { name: hit, lines: [] }; out.push(cur); return; }
      if (cur) cur.lines.push(line);
    });
    var seen = {}, uniq = [];
    out.forEach(function (t) { if (seen[t.name]) return; seen[t.name] = 1; uniq.push({ name: t.name, desc: t.lines.join(' ') }); });
    return uniq.slice(0, 9);
  }
  window.__parseTopics = parse;
  function say(t, cls) { ms.textContent = t; ms.className = 'note ' + (cls || ''); }
  go.onclick = async function () {
    var list = parse(box.value);
    if (!list.length) { say("No known topic names in that text", 'err'); return; }
    // he does not want a small list refused: one or two real topics go in
    var unknown = String(box.value).split(/\r?\n/).filter(function (l) { var x = norm(l); return x && !MAP[keyOf(x)]; }).length;
    say("Adding " + list.length + " topics…");
    try {
      var tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      var tab = tabs[0];
      if (!tab) { say("Open the Poliwag page first", 'err'); return; }
      var r = await chrome.tabs.sendMessage(tab.id, { type: 'PWT_INSERT_TOPICS', topics: list }).catch(function () { return null; });
      if (!r) { say("The page is not answering. Press Activate at the top, then try again, or use \"Copy only\" instead.", 'err'); return; }
      if (r.failed) {
        var done = r.ok.length;
        say("Added " + done + " of " + list.length + ". Stopped at \"" + r.failed.name + '»: ' + r.failed.reason, 'err');
        return;
      }
      var noDesc = r.ok.filter(function (x) { return !x.desc; }).length;
      say("Added " + r.ok.length + " topics" + (noDesc ? ' (' + noDesc + " with no description — type it yourself)" : " with their descriptions"), noDesc ? '' : 'ok');
    } catch (e) { say("Couldn't: " + String(e.message || e), 'err'); }
  };
  cp.onclick = async function () {
    var list = parse(box.value);
    if (!list.length) { say("No known topic names in that text", 'err'); return; }
    // he does not want a small list refused: one or two real topics go in
    var txt = list.map(function (t) { return t.name + '\n' + t.desc; }).join('\n\n');
    try { await navigator.clipboard.writeText(txt); say("Copied — paste it into Maven yourself", 'ok'); } catch (e) { say("Couldn't copy", 'err'); }
  };
})();

// ---- AI topics: read the whole unit text, ask the model for 3 topics, insert them (By svmovo, Dec 17)
(function () {
  var OFFICIAL = window.__OFFICIAL || [];
  var MAP = {};
  OFFICIAL.forEach(function (n) { MAP[String(n).replace(/\s+/g, ' ').trim().toLowerCase()] = n; });
  var PRESET = {
    gemini: { base: 'https://generativelanguage.googleapis.com/v1beta/openai', model: 'gemini-3.5-flash-lite' },
    groq: { base: 'https://api.groq.com/openai/v1', model: 'llama-3.3-70b-versatile' },
    openrouter: { base: 'https://openrouter.ai/api/v1', model: 'google/gemini-2.5-flash' },
    openai: { base: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
    custom: { base: '', model: '' }
  };
  var btn = document.getElementById('topicsai');
  if (!btn) return;
  var pv = document.getElementById('aiprov'), kk = document.getElementById('aikey'), md = document.getElementById('aimodel'),
      bs = document.getElementById('aibase'), bw = document.getElementById('aibasewrap'), sv = document.getElementById('aisave'),
      st = document.getElementById('aistate'), ms = document.getElementById('topicsmsg'), box = document.getElementById('topicsbox');
  function norm(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
  function say(t, cls) { if (!ms) return; ms.textContent = t; ms.className = 'note ' + (cls || ''); }
  function load() {
    return new Promise(function (res) {
      try { chrome.storage.local.get(['ai'], function (v) { res((v && v.ai) || null); }); } catch (e) { res(null); }
    });
  }
  function apply(p) {
    var pr = PRESET[p.provider] || PRESET.gemini;
    bw.hidden = p.provider !== 'custom';
    md.value = p.model || pr.model || '';
    if (md) md.placeholder = pr.model || '';
    bs.value = p.base || pr.base || '';
    kk.value = p.key || '';
  }
  (async function () {
    var saved = await load();
    if (saved && saved.provider === 'gemini' && (!saved.model || saved.model === 'gemini-2.5-flash')) {
      saved.model = 'gemini-3.5-flash-lite';
      try { chrome.storage.local.set({ ai: saved }); } catch (e) {}
    }
    var p = saved || { provider: 'gemini' };
    pv.value = p.provider || 'gemini';
    apply(p);
    if (saved && saved.key) { st.textContent = "Key saved"; st.className = 'note ok'; }
  })();
  pv.onchange = function () { apply({ provider: pv.value }); st.textContent = ''; st.className = 'note'; };
  sv.onclick = function () {
    var pr = PRESET[pv.value] || {};
    var p = {
      provider: pv.value,
      key: kk.value.trim(),
      model: (md.value.trim() || pr.model || ''),
      base: ((bs.value.trim() || pr.base || '')).replace(/\/+$/, '')
    };
    chrome.storage.local.set({ ai: p }, function () {
      st.textContent = p.key ? "Saved" : "Saved, but the key is empty";
      st.className = 'note ' + (p.key ? 'ok' : 'err');
    });
  };
  function SYSTEM() {
    return 'You pick topics for one spoken-transcript unit. You receive the unit segments as plain text; there is no audio.\n' +
      'Choose between 3 and 9 topics from this fixed list, as many as the unit really supports. Three is the floor: if you can only justify one or two, still return those one or two and the panel adds a close one itself. Use each name exactly as written, character for character:\n' +
      OFFICIAL.join('; ') + '\n' +
      'Rules:\n' +
      '1. The topics must be the ones the unit actually spends the most talking time on. Put the strongest first. Use more topics when the unit genuinely covers more, never pad to reach a number.\n' +
      '2. For each topic write two or three short plain English lines summarising what the speakers actually say about it. Only what they say. Never invent names, numbers, places or opinions.\n' +
      '3. No markdown, no numbering, no headings. Plain sentences separated by newlines.\n' +
      'Return only this JSON and nothing else:\n' +
      '{"topics":[{"name":"<exact name from the list>","notes":"<line 1>\\n<line 2>"}]}';
  }
  function parseReply(raw) {
    var txt = String(raw || '').replace(/^```[a-z]*\s*/i, '').replace(/```\s*$/, '');
    var obj = null, arr = null, out = [], seen = {};
    var i = txt.indexOf('{'), j = txt.lastIndexOf('}');
    if (i >= 0 && j > i) {
      var chunk = txt.slice(i, j + 1);
      try { obj = JSON.parse(chunk); } catch (e) {
        try { obj = JSON.parse(chunk.replace(/[\u0000-\u001f]+/g, ' ')); } catch (e2) { obj = null; }
      }
    }
    if (obj && Array.isArray(obj.topics)) arr = obj.topics;
    else if (Array.isArray(obj)) arr = obj;
    if (!arr) { try { var a = JSON.parse(txt.trim()); if (Array.isArray(a)) arr = a; } catch (e) {} }
    (arr || []).forEach(function (t) {
      if (!t || typeof t !== 'object') return;
      var name = norm(t.name || t.topic || t.title || '');
      var canon = MAP[name.toLowerCase()];
      if (!canon || seen[canon]) return;
      var d = t.notes || t.desc || t.description || t.note || '';
      if (Array.isArray(d)) d = d.join('\n');
      seen[canon] = 1;
      out.push({ name: canon, desc: String(d).split(/\r?\n/).map(norm).filter(Boolean).join('\n') });
    });
    if (!out.length && window.__parseTopics) out = window.__parseTopics(txt);
    return out;
  }
  window.__parseAI = parseReply;
  // three is the floor: if the model justifies only one or two, ask it once more for one close topic,
  // and if it still cannot, take the official name the unit's own words point at and describe it with the
  // unit's own sentences. The description is always quoted from what was said, never written by us.
  async function askOneMore(have, text, cfg) {
    var used = have.map(function (t) { return t.name; });
    var sys = 'You pick topics for one spoken-transcript unit. Choose exactly one more topic from this fixed list, the one closest to what the unit actually talks about, and it must not be one of these: ' + (used.join('; ') || '(none)') + '.\n' +
      'Use a name from the list exactly as written, character for character: ' + OFFICIAL.join('; ') + '\n' +
      'Write two or three short plain English lines saying only what the speakers actually say about it. Never invent names, numbers, places or opinions. No markdown, no numbering.\n' +
      'Return only this JSON: {"topics":[{"name":"<exact name from the list>","notes":"<line 1>\\n<line 2>"}]}';
    var res = await fetch(cfg.base + '/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + cfg.key },
      body: JSON.stringify({ model: cfg.model, temperature: 0.3, messages: [{ role: 'system', content: sys }, { role: 'user', content: 'Unit segments:\n' + String(text).slice(0, 12000) }] })
    });
    if (!res.ok) return [];
    var raw = await res.text(), data = null;
    try { data = JSON.parse(raw); } catch (e) {}
    var reply = data && data.choices && data.choices[0] && data.choices[0].message ? data.choices[0].message.content : '';
    if (!reply) return [];
    return parseReply(reply).filter(function (t) { return used.indexOf(t.name) < 0; });
  }
  function wordsOf(s) {
    return String(s || '').toLowerCase().replace(/[^\u0621-\u064aa-z0-9 ]+/g, ' ').split(/\s+/).filter(function (w) { return w.length > 2; });
  }
  function sentencesOf(text) {
    return String(text || '').split(/[.!\u061F?\n]+/).map(norm).filter(function (x) { return x.length > 12; });
  }
  function localFill(have, text) {
    var used = have.map(function (t) { return t.name; });
    var low = String(text || '').toLowerCase(), sents = sentencesOf(text);
    var best = null, bestScore = -1;
    OFFICIAL.forEach(function (n) {
      if (used.indexOf(n) >= 0) return;
      var score = 0;
      wordsOf(n).forEach(function (w) { score += (low.match(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length; });
      if (score > bestScore) { bestScore = score; best = n; }
    });
    if (!best) return null;
    var ws = wordsOf(best), ranked = sents.map(function (x, i) {
      var l = x.toLowerCase(), sc = 0;
      ws.forEach(function (w) { if (l.indexOf(w) >= 0) sc++; });
      return { s: x, sc: sc, i: i };
    }).sort(function (a, b) { return (b.sc - a.sc) || (a.i - b.i); });
    var pick = ranked.filter(function (x) { return x.sc > 0; }).slice(0, 3);
    if (!pick.length) pick = ranked.slice(0, 2);
    return { name: best, desc: pick.map(function (x) { return x.s; }).join('\n') };
  }
  // a repeated name is never allowed, whatever the model returns
  function dedupeByName(list) {
    var out = [], seen = {};
    (list || []).forEach(function (t) {
      if (!t || !t.name) return;
      var k = String(t.name);            // exact official string
      if (seen[k]) return;
      seen[k] = 1; out.push(t);
    });
    return out;
  }
  function has(list, name) { return list.some(function (x) { return x.name === name; }); }
  async function topUp(list, text, cfg) {
    var have = dedupeByName(list), tries = 0;
    // the chosen names are sent as forbidden, and nothing already in the set can be added again
    while (have.length < 3 && tries < 2) {
      tries++;
      var more = [];
      try { more = await askOneMore(have, text, cfg); } catch (e) { more = []; }
      var added = 0;
      dedupeByName(more).forEach(function (t) {
        if (have.length >= 3 || has(have, t.name)) return;
        have.push(t); added++;
      });
      if (!added) break;
    }
    // still short, or the model kept repeating: the next unused official name, described from the unit itself
    var guard = 0;
    while (have.length < 3 && guard++ < 68) {
      var extra = localFill(have, text);
      if (!extra || has(have, extra.name)) break;
      have.push(extra);
    }
    return dedupeByName(have);
  }
  window.__topUp = topUp;
  window.__localFill = localFill;
  window.__dedupeByName = dedupeByName;
  btn.onclick = async function () {
    var p = await load();
    if (!p || !p.key) { say("No AI key. Put the key in AI settings below, or paste the topics in the box and press Insert.", 'err'); return; }
    var pr = PRESET[p.provider] || {};
    var base = String(p.base || pr.base || '').replace(/\/+$/, '');
    var model = String(p.model || pr.model || '');
    if (!base || !model) { say("AI settings are incomplete (Base URL or model)", 'err'); return; }
    btn.disabled = true;
    try {
      say("Reading the unit text…");
      var tabs = await chrome.tabs.query({ active: true, currentWindow: true }), tab = tabs[0];
      if (!tab) { say("Open the Poliwag page first", 'err'); return; }
      var u = await chrome.tabs.sendMessage(tab.id, { type: 'PWT_UNIT_TEXT' }).catch(function () { return null; });
      var text = u && u.text ? String(u.text).trim() : '';
      if (!text) { say("No text found on the page. Open the unit, wait for the segments to load, then press again.", 'err'); return; }
      if (text.length > 24000) text = text.slice(0, 24000);
      say("Sending " + text.length + " characters to the AI…");
      var res = await fetch(base + '/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + p.key },
        body: JSON.stringify({
          model: model,
          temperature: 0.2,
          messages: [{ role: 'system', content: SYSTEM() }, { role: 'user', content: 'Unit segments:\n' + text }]
        })
      });
      var raw = await res.text();
      if (!res.ok) {
        var msg = "The AI refused (" + res.status + '): ' + norm(raw).slice(0, 170);
        if (res.status === 404) {
          var cand = [], re404 = /models\/([A-Za-z0-9._-]+)/g, m4;
          while ((m4 = re404.exec(raw))) cand.push(m4[1]);
          var pick = null;
          for (var ci = 0; ci < cand.length; ci++) { if (cand[ci] !== model) { pick = cand[ci]; break; } }
          if (pick) {
            msg = "The model \"" + model + "\" is not available (404). Try \"" + pick + "\" — it is in the model box now, press Save and try again.";
            if (md) md.value = pick;
          }
        }
        say(msg, 'err');
        return;
      }
      var data = null; try { data = JSON.parse(raw); } catch (e) {}
      var reply = data && data.choices && data.choices[0] && data.choices[0].message ? data.choices[0].message.content : '';
      if (!reply) { say("Odd reply from the AI: " + norm(raw).slice(0, 170), 'err'); return; }
      var list = parseReply(reply);
      if (!list.length) { say("The AI returned names outside the 68: " + norm(reply).slice(0, 170), 'err'); return; }
      // never fewer than three and never a repeated name: top up from the model, then from the unit's own words
      if (list.length < 3) say("The AI gave " + list.length + ". Making it three…");
      try { list = await topUp(list, text, { base: base, model: model, key: p.key }); } catch (e) {}
      if (list.length < 3) { say("Could only get " + list.length + " topics for this unit, so nothing was inserted.", 'err'); return; }
      if (box) box.value = list.map(function (t) { return t.name + '\n' + (t.desc || ''); }).join('\n\n');
      say("Adding " + list.length + " topics in Maven…");
      var r = await chrome.tabs.sendMessage(tab.id, { type: 'PWT_INSERT_TOPICS', topics: list }).catch(function () { return null; });
      if (!r) { say("The page is not responding. The topics are in the box — press Insert or copy them yourself.", 'err'); return; }
      if (r.failed) { say("Added " + r.ok.length + " of " + list.length + ". Stopped at \"" + r.failed.name + '»: ' + r.failed.reason, 'err'); return; }
      var noDesc = r.ok.filter(function (x) { return !x.desc; }).length;
      say("Added " + r.ok.length + " topics" + (noDesc ? ' (' + noDesc + " with no description — type it yourself)" : " with their descriptions"), noDesc ? '' : 'ok');
    } catch (e) {
      say("Couldn't: " + norm((e && e.message) || e), 'err');
    } finally { btn.disabled = false; }
  };
})();


function pwtWhy(r) {
  var what = (r && r.what) || 'maint.js';
  if (r && r.missing) {
    if (r.why === 'inject') return "Could not inject " + what + " into this tab" + (r.error ? ": " + r.error : '') + ". Press Activate at the top, then try again.";
    return what + " was injected but still not callable on this page. Press Activate at the top, then try again.";
  }
  return "The page did not answer after injecting " + what + ". Press Activate at the top, then try again.";
}

// is the cleanup code present and callable in this frame? if it is missing, put it there ourselves
// instead of telling him to reload a page that is already fresh (By svmovo, Dec 20)
async function pwtEnsure(tabId, kind) {
  var files, probe, what;
  if (kind === 'maint') {
    what = 'maint.js';
    files = ['maint.js'];
    probe = function () {
      try { return !!(window.PWT_MAINT && typeof window.PWT_MAINT.run === 'function' && typeof window.PWT_MAINT.fillAccent === 'function'); }
      catch (e) { return false; }
    };
  } else {
    what = 'fix.js';
    files = ['fix.js', 'bridge.js'];
    probe = function () {
      try { return !!(typeof window.fixText === 'function' && typeof window.pwtReplaceWord === 'function'); }
      catch (e) { return false; }
    };
  }
  var res;
  try {
    res = await chrome.scripting.executeScript({ target: { tabId: tabId, allFrames: true }, func: probe });
  } catch (e) {
    return { ok: false, why: 'inject', error: String((e && e.message) || e), what: what };
  }
  if ((res || []).some(function (x) { return x && x.result === true; })) return { ok: true };
  try {
    await chrome.scripting.executeScript({ target: { tabId: tabId, allFrames: true }, files: files });
  } catch (e) {
    return { ok: false, why: 'inject', error: String((e && e.message) || e), what: what };
  }
  try {
    res = await chrome.scripting.executeScript({ target: { tabId: tabId, allFrames: true }, func: probe });
  } catch (e) {
    return { ok: false, why: 'inject', error: String((e && e.message) || e) };
  }
  if ((res || []).some(function (x) { return x && x.result === true; })) return { ok: true, healed: true };
  return { ok: false, why: 'missing', what: what };
}

// run a maintenance job in every frame (the editor lives in an about:srcdoc iframe) and sum the results
async function pwtRunAllFrames(tabId, kind) {
  var have = await pwtEnsure(tabId, 'maint');
  if (!have.ok) return { missing: true, why: have.why, error: have.error || '', what: have.what || 'maint.js', frames: 0 };
  await chrome.scripting.executeScript({
    target: { tabId: tabId, allFrames: true },
    func: function (k) {
      if (!window.PWT_MAINT) return false;
      window.__pwtState = { done: false };
      var p = (k === 'clean') ? window.PWT_MAINT.run(document) : window.PWT_MAINT.fillAccent(document);
      p.then(function (r) { window.__pwtState = { done: true, r: r }; }, function (e) { window.__pwtState = { done: true, r: { error: String((e && e.message) || e) } }; });
      return true;
    },
    args: [kind]
  });
  var states = [], tries = 0, allDone = false;
  while (tries++ < 300) {
    await new Promise(function (r) { setTimeout(r, 300); });
    var res;
    try {
      res = await chrome.scripting.executeScript({
        target: { tabId: tabId, allFrames: true },
        func: function () { return window.__pwtState || null; }
      });
    } catch (e) { break; }
    states = (res || []).map(function (x) { return x && x.result; }).filter(function (v) { return v && typeof v === 'object'; });
    if (!states.length) continue;
    allDone = states.every(function (v) { return v.done; });
    if (allDone) break;
  }
  var out = { merged: 0, extended: 0, trimmed: 0, filled: 0, accent: 0, sex: 0, extra: 0, skipped: [], failed: [], needsEye: [], report: [], sexUncertain: [], deadair: 0, noaction: 0, frames: states.length, stillRunning: states.filter(function (v) { return !v.done; }).length, healed: !!have.healed };
  states.forEach(function (st) {
    var r = st.r || {};
    if (r.error) out.failed.push(r.error);
    out.merged += r.merged || 0;
    out.extended += r.extended || 0;
    out.filled += r.filled || 0;
    out.trimmed += r.trimmed || 0;
    out.accent += r.accent || 0;
    out.sex += r.sex || 0;
    if (r.sexUncertain) out.sexUncertain = (out.sexUncertain || []).concat(r.sexUncertain);
    out.extra += r.extra || 0;
    if (r.needsEye) out.needsEye = out.needsEye.concat(r.needsEye);
    if (r.report) out.report = out.report.concat(r.report);
    out.deadair += r.deadair || 0;
    out.noaction += r.noaction || 0;
    if (r.skipped) out.skipped = out.skipped.concat(r.skipped);
    if (r.failed) out.failed = out.failed.concat(r.failed);
  });
  return out;
}

// ---- clean warnings: one press, dismiss yellows and merge the <2s same-speaker splits (By svmovo, Dec 17)
(function () {
  var b = document.getElementById('cleanw'), m = document.getElementById('cleanmsg');
  if (!b) return;
  b.onclick = async function () {
    b.disabled = true;
    try {
      m.textContent = "Working…"; m.className = 'note';
      var tabs = await chrome.tabs.query({ active: true, currentWindow: true }), tab = tabs[0];
      if (!tab) { m.textContent = "Open the Poliwag page first"; m.className = 'note err'; return; }
      var r = await pwtRunAllFrames(tab.id, 'clean');
      if (!r || !r.frames) { m.textContent = pwtWhy(r); m.className = 'note err'; return; }
      if (!r.extended && !r.merged && !(r.skipped && r.skipped.length)) { m.textContent = "Nothing to extend or merge"; m.className = 'note'; return; }
      var parts = [];
      if (r.extended) parts.push("extended " + r.extended);
      if (r.merged) parts.push("merged " + r.merged);
      if (r.trimmed) parts.push("trimmed " + r.trimmed);
      var line = parts.length ? ("Done: " + parts.join(", ")) : "Nothing was done";
      if (r.report && r.report.length) line += "\n" + r.report.join("\n");
      if (r.skipped && r.skipped.length) line += "\nLeft alone: " + r.skipped.slice(0, 8).join(" | ") + (r.skipped.length > 8 ? " (+" + (r.skipped.length - 8) + ")" : "");
      if (r.failed && r.failed.length) line += "\nFailed: " + r.failed.slice(0, 5).join(" | ");
      if (r.stillRunning) line += "\nStill working on " + r.stillRunning + (r.stillRunning === 1 ? " frame" : " frames") + " — press again in a moment for the rest";
      m.textContent = line;
      m.className = 'note ok';
      var u = document.getElementById('cleanundo');
      if (u) { u.disabled = !(r.extended || r.merged || r.trimmed); u.title = u.disabled ? '' : 'Put the segment edges back the way they were'; }
    } catch (e) {
      m.textContent = "Couldn't: " + String(e.message || e); m.className = 'note err';
    } finally { b.disabled = false; }
  };
})();

// ---- undo the last cleanup run: put the segment edges back
(function () {
  var b = document.getElementById('cleanundo'), m = document.getElementById('cleanmsg');
  if (!b) return;
  b.onclick = async function () {
    b.disabled = true;
    try {
      var tabs = await chrome.tabs.query({ active: true, currentWindow: true }), tab = tabs[0];
      if (!tab) { m.textContent = "Open the Poliwag page first"; m.className = 'note err'; return; }
      var res = await chrome.tabs.sendMessage(tab.id, { type: 'PWT_UNDO_CLEAN' }).catch(function () { return null; });
      if (!res) { m.textContent = "Nothing to undo"; m.className = 'note'; return; }
      m.textContent = res.restored ? ("Put back " + res.restored + " segments") : "Nothing to put back";
      m.className = 'note ' + (res.restored ? 'ok' : '');
    } catch (e) { m.textContent = "Couldn't: " + String(e.message || e); m.className = 'note err'; }
  };
})();

// ---- accent fill: one press, only the Accent control (By svmovo, Dec 17)
(function () {
  var b = document.getElementById('accentgo'), m = document.getElementById('accentmsg');
  if (!b) return;
  b.onclick = async function () {
    b.disabled = true;
    try {
      m.textContent = "Working…"; m.className = 'note';
      var tabs = await chrome.tabs.query({ active: true, currentWindow: true }), tab = tabs[0];
      if (!tab) { m.textContent = "Open the Poliwag page first"; m.className = 'note err'; return; }
      var r = await pwtRunAllFrames(tab.id, 'accent');
      if (!r || !r.frames) { m.textContent = pwtWhy(r); m.className = 'note err'; return; }
      var bits = [];
      if (r.accent) bits.push("accent " + r.accent);
      if (r.sex) bits.push("sex " + r.sex);
      if (r.extra) bits.push("extra speaker = No");
      var line = bits.length ? ("Filled: " + bits.join(", ")) : "Nothing was filled";
      if (r.sexUncertain && r.sexUncertain.length) line += " · sex picked, not proven: " + r.sexUncertain.join(", ");
      if (r.report && r.report.length) line += "\n" + r.report.join("\n");
      if (r.needsEye && r.needsEye.length) line += "\nNeeds your eye: " + r.needsEye.join(" | ");
      var why = (r.skipped && r.skipped[0]) || (r.failed && r.failed[0]) || "";
      if (why) line += "\n" + why;
      m.textContent = line;
      m.className = 'note ' + (bits.length ? 'ok' : 'err');
    } catch (e) { m.textContent = "Couldn't: " + String(e.message || e); m.className = 'note err'; }
    finally { b.disabled = false; }
  };
})();

// ---- the pad: how many buttons, and what each one says (By svmovo, Dec 18)
(async function () {
  var DEF = ['\u0642', '\u0636', '\u0638', '\u0627', '\u0622', '\u064A'];
  var box = document.getElementById('padslots'), sel = document.getElementById('padn'),
      save = document.getElementById('padsave'), msg = document.getElementById('padmsg');
  if (!box || !sel || !save) return;
  var s = await chrome.storage.local.get({ pwtPad: DEF });
  var vals = (Array.isArray(s.pwtPad) && s.pwtPad.length ? s.pwtPad : DEF.slice()).map(function (x) { return String(x == null ? '' : x); });
  for (var n = 1; n <= 12; n++) { var o = document.createElement('option'); o.value = n; o.textContent = n; sel.appendChild(o); }
  sel.value = String(Math.min(Math.max(vals.length, 1), 12));
  function draw() {
    var n = +sel.value || 6;
    while (vals.length < n) vals.push('');
    box.innerHTML = '';
    for (var i = 0; i < n; i++) {
      var inp = document.createElement('input');
      inp.type = 'text'; inp.className = 'tin'; inp.style.width = '100%';
      inp.value = vals[i] || '';
      inp.placeholder = "Box " + (i + 1);
      inp.oninput = (function (k) { return function () { vals[k] = this.value; }; })(i);
      box.appendChild(inp);
    }
  }
  sel.onchange = draw;
  save.onclick = function () {
    var out = vals.slice(0, +sel.value || 6).map(function (x) { return String(x || '').trim(); });
    if (!out.some(function (x) { return x.length; })) { msg.textContent = "Type a letter in at least one box"; msg.className = 'note err'; return; }
    out = out.filter(function (x) { return x.length; });
    chrome.storage.local.set({ pwtPad: out });
    vals = out.slice(); sel.value = String(Math.min(out.length, 12)); draw();
    msg.textContent = "Saved " + out.length + " buttons"; msg.className = 'note ok';
  };
  draw();
})();

// ---- search inside the unit, from the popup (By svmovo, Dec 18)
(function () {
  var inp = document.getElementById('findw'), go = document.getElementById('findgo'),
      list = document.getElementById('findlist'), msg = document.getElementById('findmsg');
  if (!inp || !go || !list) return;
  function numFn() {
    function num(ta) {
      var row = ta.closest('tr, [data-seg-row], li');
      if (row) {
        var ix = row.querySelector('.pw-seg-play-idx');
        if (ix && ix.textContent.trim()) return ix.textContent.trim();
        var di = row.getAttribute('data-idx') || row.getAttribute('data-index');
        if (di) return String(di);
        var cell = row.querySelector('td, th');
        if (cell && /^\d+$/.test(cell.textContent.trim())) return cell.textContent.trim();
      }
      return '';
    }
    var w = String(arguments[0] || '').toLowerCase(), out = [], all = document.querySelectorAll('textarea');
    for (var i = 0; i < all.length; i++) {
      var ta = all[i], v = ta.value || '';
      if (!v) continue;
      var low = v.toLowerCase(), c = 0, from = 0, p, first = -1;
      while ((p = low.indexOf(w, from)) >= 0) { if (first < 0) first = p; c++; from = p + w.length; }
      if (c) out.push({ i: i, n: num(ta) || String(i + 1), c: c, first: first });
    }
    return out;
  }
  function jumpFn(i, pos, len) {
    var all = document.querySelectorAll('textarea'), ta = all[i];
    if (!ta) return false;
    try { ta.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { try { ta.scrollIntoView(); } catch (x) {} }
    try { ta.focus(); ta.setSelectionRange(pos, pos + len); } catch (e) {}
    return true;
  }
  async function run() {
    var w = String(inp.value || '').trim();
    list.innerHTML = '';
    if (!w) { msg.textContent = "Type a word first"; msg.className = 'note err'; return; }
    msg.textContent = "Searching…"; msg.className = 'note';
    try {
      var tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      var tab = tabs && tabs[0];
      if (!tab) throw new Error("No tab");
      var res = await chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, func: numFn, args: [w] });
      var rows = [];
      (res || []).forEach(function (r) { if (r && r.result) r.result.forEach(function (x) { rows.push(x); }); });
      rows.sort(function (a, b) { return (+a.n || 0) - (+b.n || 0); });
      if (!rows.length) { msg.textContent = "No segment has that word"; msg.className = 'note'; if (window.__pwtShowPii) window.__pwtShowPii(false); return; }
      var total = rows.reduce(function (a, x) { return a + x.c; }, 0);
      rows.forEach(function (x) {
        var b = document.createElement('button');
        b.className = 'sec'; b.style.display = 'flex'; b.style.justifyContent = 'space-between'; b.style.width = '100%'; b.style.marginTop = '6px';
        b.innerHTML = "<span>Segment " + x.n + '</span><b style="color:#8fd0e8;font-size:11px">' + x.c + '</b>';
        b.onclick = async function () {
          try { await chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, func: jumpFn, args: [x.i, x.first, w.length] }); } catch (e) {}
        };
        list.appendChild(b);
      });
      msg.textContent = rows.length + " segments · " + total + " times";
      msg.className = 'note ok';
      if (window.__pwtShowPii) window.__pwtShowPii(true);
    } catch (e) {
      msg.textContent = "Couldn't: " + String(e && e.message || e); msg.className = 'note err';
    }
  }
  go.onclick = run;
  inp.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); run(); } };
})();

// ---- show / hide the floating letters card on the page (By svmovo, Dec 18)
(async function () {
  var on = document.getElementById('dockon'), off = document.getElementById('dockoff'), msg = document.getElementById('dockmsg');
  if (!on || !off) return;
  var tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  var tab = tabs && tabs[0];
  function say(t, cls) { if (msg) { msg.textContent = t; msg.className = 'note ' + (cls || ''); } }
  async function live() {
    if (!tab) return false;
    try {
      var r = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: function () {
        var h = document.getElementById('pw-dock');
        if (!h || !h.shadowRoot) return false;
        var w = h.shadowRoot.getElementById('win');
        return !!(w && !w.hidden);
      } });
      return !!(r && r[0] && r[0].result);
    } catch (e) { return false; }
  }
  try { var s = await chrome.storage.local.get({ pwtDockOpen: false }); say(s.pwtDockOpen ? 'The card is on the page' : 'The card is hidden', s.pwtDockOpen ? 'ok' : ''); } catch (e) {}
  on.onclick = async function () {
    if (!tab) { say('Open the Poliwag page first', 'err'); return; }
    try {
      await chrome.storage.local.set({ pwtDockOpen: true });
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['dock.js'] }).catch(function () {});
      await new Promise(function (r) { setTimeout(r, 250); });
      if (await live()) say('The card is on the page. It stays there after you close this popup.', 'ok');
      else say("Couldn't put the card on the page - open a Poliwag task page first.", 'err');
    } catch (e) { say("Couldn't: " + String(e.message || e), 'err'); }
  };
  off.onclick = async function () {
    try { await chrome.storage.local.set({ pwtDockOpen: false }); say('The card is hidden'); }
    catch (e) { say("Couldn't: " + String(e.message || e), 'err'); }
  };
})();

// ---- the segment write path, shared by Replace and Fix All (By svmovo, Dec 21)
// Maven's editor lives in an about:srcdoc iframe: #pw-segments holds every segment row at once and each
// row's text is a plain textarea[data-field="text"]. The page listens for a delegated input event on
// #pw-segments (handleSegmentInput -> updateSegmentField -> commit -> 400ms debounce -> STATE_UPDATE),
// so the input event IS the API: set the value through the prototype setter and fire input. If the
// #pw-segments editor is not there, the older click-into-edit-mode path is used instead.
var PWT_TEXT_SEL = '[data-field="text"], .pw-seg-text, [role="textbox"], textarea, input[type="text"], input:not([type]), [contenteditable=""], [contenteditable="true"]';
var PWT_ROW_SEL = 'tr[data-idx], [data-seg-row], tr.pw-seg, li.pw-seg, .pw-seg, [class*="pw-seg-row"], [class*="seg-row"]';

// everything the page shows about where the text lives, so the panel line can name it
function pwtScanFn(a) {
  // every helper an injected function uses must live inside it: executeScript carries only this function
  function pwtShape(el) {
    if (!el || !el.tagName) return '?';
    var cls = String(el.className || '').replace(/\s+/g, '.').slice(0, 46);
    var ce = (el.getAttribute && (el.getAttribute('contenteditable') === '' || el.getAttribute('contenteditable') === 'true')) || el.isContentEditable;
    return el.tagName + (cls ? '.' + cls : '') + (ce ? ' [contenteditable]' : '');
  }
  function applet() {
    try { if (document.querySelector('#pw-segments textarea[data-field="text"]')) return { d: document, own: true }; } catch (e) {}
    try {
      var fs = document.querySelectorAll('iframe');
      for (var i = 0; i < fs.length; i++) {
        var d = null;
        try { d = fs[i].contentDocument; } catch (e) { d = null; }
        if (d && d.querySelector && d.querySelector('#pw-segments textarea[data-field="text"]')) return { d: d, own: false };
      }
    } catch (e) {}
    return null;
  }
  function roots() {
    var out = [document];
    (function walk(r) {
      var all = r.querySelectorAll('*');
      for (var i = 0; i < all.length; i++) if (all[i].shadowRoot) { out.push(all[i].shadowRoot); walk(all[i].shadowRoot); }
    })(document);
    return out;
  }
  function qsa(sel) {
    var out = [];
    roots().forEach(function (r) { [].forEach.call(r.querySelectorAll(sel), function (e) { if (out.indexOf(e) < 0) out.push(e); }); });
    return out;
  }
  function val(el) {
    var ce = el.getAttribute && (el.getAttribute('contenteditable') === '' || el.getAttribute('contenteditable') === 'true');
    if (ce || el.isContentEditable) return String(el.innerText || el.textContent || '');
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') return String(el.value == null ? '' : el.value);
    return String(el.innerText || el.textContent || '');
  }
  var found = applet(), segs = [], mode = 'none', rowCount = 0;
  if (found) {
    mode = found.own ? 'page' : 'srcdoc';
    var rows = found.d.querySelectorAll('#pw-segments [data-seg-row][data-idx]');
    if (!rows.length) rows = found.d.querySelectorAll('#pw-segments [data-seg-row]');
    rowCount = rows.length;
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i], ta = r.querySelector('textarea[data-field="text"]') || r.querySelector('textarea');
      if (!ta) continue;
      segs.push({ i: segs.length, idx: String(r.getAttribute('data-idx') == null ? '' : r.getAttribute('data-idx')), v: String(ta.value || ''), shape: pwtShape(ta), own: found.own ? 1 : 0 });
    }
  }
  if (!segs.length) {
    // older shape of the page: find the element that holds the text and click it into edit mode later
    var rows2 = qsa(a.rowSel), seen = [];
    rowCount = rows2.length;
    rows2.forEach(function (r) {
      var holders = [].slice.call(r.querySelectorAll(a.textSel)).filter(function (e) { return val(e).trim(); });
      var holder = holders[0] || null;
      if (holder) { if (seen.indexOf(holder) >= 0) return; seen.push(holder); segs.push({ el: holder, v: val(holder) }); return; }
      var t = String(r.innerText || r.textContent || '').replace(/\s+/g, ' ').trim();
      if (t && t.length > 1 && t.length < 400 && /[\u0621-\u064AA-Za-z]/.test(t)) { if (seen.indexOf(r) >= 0) return; seen.push(r); segs.push({ el: r, v: t }); }
    });
    if (!segs.length) qsa(a.textSel).forEach(function (e) { var v = val(e); if (!v.trim() || seen.indexOf(e) >= 0) return; seen.push(e); segs.push({ el: e, v: v }); });
    segs.forEach(function (s, i) { try { s.el.setAttribute('data-pwtf-id', String(i)); } catch (e) {} });
    segs = segs.map(function (s, i) { return { i: i, idx: '', v: s.v, shape: pwtShape(s.el), own: 1 }; });
  }
  var near = qsa('[class*="seg"]').slice(0, 4).map(pwtShape);
  return {
    segs: segs, mode: mode,
    diag: {
      where: String(location.href || '').slice(0, 70), mode: mode,
      rows: rowCount, segs: segs.length,
      textareas: document.querySelectorAll('textarea').length,
      inputs: document.querySelectorAll('input').length,
      editables: document.querySelectorAll('[contenteditable=""], [contenteditable="true"]').length,
      near: near
    }
  };
}

async function pwtWriteFn(a) {
  // same rule as the scan: no top-level helper can be reached from here
  function pwtShape(el) {
    if (!el || !el.tagName) return '?';
    var cls = String(el.className || '').replace(/\s+/g, '.').slice(0, 46);
    var ce = (el.getAttribute && (el.getAttribute('contenteditable') === '' || el.getAttribute('contenteditable') === 'true')) || el.isContentEditable;
    return el.tagName + (cls ? '.' + cls : '') + (ce ? ' [contenteditable]' : '');
  }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function applet() {
    try { if (document.querySelector('#pw-segments textarea[data-field="text"]')) return { d: document, own: true }; } catch (e) {}
    try {
      var fs = document.querySelectorAll('iframe');
      for (var i = 0; i < fs.length; i++) {
        var d = null;
        try { d = fs[i].contentDocument; } catch (e) { d = null; }
        if (d && d.querySelector && d.querySelector('#pw-segments textarea[data-field="text"]')) return { d: d, own: false };
      }
    } catch (e) {}
    return null;
  }
  function roots() {
    var out = [document];
    (function walk(r) {
      var all = r.querySelectorAll('*');
      for (var i = 0; i < all.length; i++) if (all[i].shadowRoot) { out.push(all[i].shadowRoot); walk(all[i].shadowRoot); }
    })(document);
    return out;
  }
  function qsa(sel) {
    var out = [];
    roots().forEach(function (r) { [].forEach.call(r.querySelectorAll(sel), function (e) { if (out.indexOf(e) < 0) out.push(e); }); });
    try {
      var ap = applet();
      if (ap && ap.d && ap.d !== document) [].forEach.call(ap.d.querySelectorAll(sel), function (e) { if (out.indexOf(e) < 0) out.push(e); });
    } catch (e) {}
    return out;
  }
  function ceOf(el) { var v = el.getAttribute && el.getAttribute('contenteditable'); return v === '' || v === 'true' || el.isContentEditable; }
  function val(el) {
    if (ceOf(el)) return String(el.innerText || el.textContent || '');
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') return String(el.value == null ? '' : el.value);
    return String(el.innerText || el.textContent || '');
  }
  function isEd(el) {
    if (!el || !el.tagName) return false;
    if (el.tagName === 'TEXTAREA') return true;
    if (el.tagName === 'INPUT') return !/^(button|checkbox|radio|range|submit|reset|image|file|color|hidden)$/i.test(el.type || 'text');
    return ceOf(el);
  }
  function fire(el, tp) { try { el.dispatchEvent(new (el.ownerDocument.defaultView || window).Event(tp, { bubbles: true })); } catch (e) {} }
  function setNative(el, text) {
    var w = el.ownerDocument.defaultView || window;
    try {
      if (el.tagName === 'TEXTAREA') Object.getOwnPropertyDescriptor(w.HTMLTextAreaElement.prototype, 'value').set.call(el, text);
      else if (el.tagName === 'INPUT') Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, 'value').set.call(el, text);
      else el.textContent = text;
    } catch (e) { try { el.value = text; } catch (e2) { el.textContent = text; } }
    fire(el, 'input');
    fire(el, 'change');
  }
  function clickOn(el, dbl) {
    var w = el.ownerDocument.defaultView || window, r = el.getBoundingClientRect();
    var o = { bubbles: true, cancelable: true, view: w, button: 0, buttons: 1, clientX: r.left + Math.min(r.width / 2, 40), clientY: r.top + Math.min(r.height / 2, 8) };
    ['pointerover', 'mouseover', 'pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach(function (tp) {
      try { el.dispatchEvent(tp.indexOf('pointer') === 0 && w.PointerEvent ? new w.PointerEvent(tp, o) : new w.MouseEvent(tp, o)); } catch (e) {}
    });
    if (dbl) { try { el.dispatchEvent(new w.MouseEvent('dblclick', o)); } catch (e) {} }
    try { el.focus(); } catch (e) {}
  }
  function put(el, text) {
    try { el.focus(); } catch (e) {}
    if (el.tagName !== 'TEXTAREA' && el.tagName !== 'INPUT') {
      try {
        var w = el.ownerDocument.defaultView || window, rg = el.ownerDocument.createRange();
        rg.selectNodeContents(el);
        var ss = w.getSelection ? w.getSelection() : null;
        if (ss) { ss.removeAllRanges(); ss.addRange(rg); }
        el.ownerDocument.execCommand('insertText', false, text);
      } catch (e) {}
    }
    if (val(el) !== text) setNative(el, text);
    return val(el) === text;
  }
  var found = applet(), d = found ? found.d : document;
  var out = { wrote: 0, putBack: 0, gone: 0, shapes: [], mode: found ? (found.own ? 'page' : 'srcdoc') : 'none' };
  var keep = [], items = a.items || [];
  for (var n = 0; n < items.length; n++) {
    var it = items[n], ta = null;
    if (it.idx !== '' && it.idx != null) {
      // the applet iframe can be replaced under us: resolve its document again for every row
      if (!d || !d.querySelector) { var again = applet(); d = again ? again.d : document; }
      try { ta = d.querySelector('#pw-segments [data-seg-row][data-idx="' + it.idx + '"] textarea[data-field="text"]'); } catch (e) {}
      if (!ta) { var again2 = applet(); if (again2) { d = again2.d; try { ta = d.querySelector('#pw-segments [data-seg-row][data-idx="' + it.idx + '"] textarea[data-field="text"]'); } catch (e) {} } }
      if (ta) {
        if (String(ta.value == null ? '' : ta.value) !== it.before) { out.gone++; continue; }
        setNative(ta, it.after);
        if (out.shapes.indexOf('textarea.pw-seg-text') < 0) out.shapes.push('textarea.pw-seg-text');
        keep.push({ el: ta, after: it.after });
        continue;
      }
    }
    // older shape of the page: click the text element into edit mode, then write into what becomes editable
    var el = document.querySelector('[data-pwtf-id="' + it.i + '"]');
    if (!el || val(el) !== it.before) {
      var alt = qsa(a.textSel).filter(function (e) { return isEd(e) && val(e) === it.before; })[0];
      if (alt) el = alt;
    }
    if (!el) { out.gone++; continue; }
    var target = null;
    if (isEd(el) && val(el) === it.before) target = el;
    if (!target) {
      clickOn(el, false);
      await sleep(150);
      var act = document.activeElement;
      if (isEd(act) && (val(act) === it.before || !String(val(act)).trim())) target = act;
      if (!target) target = qsa(a.textSel).filter(function (e) { return isEd(e) && val(e) === it.before; })[0] || null;
      if (!target) { var inner = el.querySelector ? el.querySelector('textarea, input, [contenteditable=""], [contenteditable="true"], [role="textbox"]') : null; if (isEd(inner)) target = inner; }
      if (!target && isEd(el)) target = el;
      if (!target) {
        clickOn(el, true);
        await sleep(150);
        var act2 = document.activeElement;
        if (isEd(act2)) target = act2;
        if (!target) target = qsa(a.textSel).filter(function (e) { return isEd(e) && val(e) === it.before; })[0] || null;
        if (!target && isEd(el)) target = el;
      }
    }
    if (!target) { out.gone++; continue; }
    put(target, it.after);
    var sh = pwtShape(target);
    if (out.shapes.indexOf(sh) < 0 && out.shapes.length < 3) out.shapes.push(sh);
    keep.push({ el: target, after: it.after });
  }
  // Maven commits on a 400ms debounce: read the same boxes back after it has had time to run
  await sleep(500);
  for (var k = 0; k < keep.length; k++) {
    if (val(keep[k].el) === keep[k].after) out.wrote++;
    else out.putBack++;
  }
  return out;
}

// keep Maven's 120s idle timer from firing during a long run: it only counts the applet's own activity
function pwtKeepAliveFn() {
  try { window.parent.postMessage({ type: 'USER_ACTIVITY' }, '*'); } catch (e) {}
  try { if (window.top && window.top !== window) window.top.postMessage({ type: 'USER_ACTIVITY' }, '*'); } catch (e) {}
  return true;
}

// is Maven showing its «Edits are not saving…» banner? then the commit did not land
function pwtSavingFn() {
  function hit(d) {
    try {
      var els = d.querySelectorAll('[role="alert"], [class*="banner"], [class*="warn"], [class*="save"], [class*="status"], [class*="toast"]');
      for (var i = 0; i < els.length; i++) {
        var el = els[i], t = String(el.textContent || '');
        if (!/not saving|are not saving|failed to save|could not save/i.test(t)) continue;
        // Maven keeps a hidden copy of that banner in the DOM: only a visible one is a real failure
        try {
          var cs = (d.defaultView || window).getComputedStyle(el);
          if (!cs || cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') continue;
          if (!el.getClientRects || !el.getClientRects().length) continue;
        } catch (e) {}
        return t.replace(/\s+/g, ' ').slice(0, 90);
      }
    } catch (e) {}
    return '';
  }
  var s = hit(document);
  if (s) return s;
  try {
    var fs = document.querySelectorAll('iframe');
    for (var i = 0; i < fs.length; i++) {
      var d = null;
      try { d = fs[i].contentDocument; } catch (e) { d = null; }
      if (!d) continue;
      var t = hit(d);
      if (t) return t;
    }
  } catch (e) {}
  return '';
}

function pwtCleanFn() {
  var all = document.querySelectorAll('[data-pwtf-id]');
  for (var i = 0; i < all.length; i++) { try { all[i].removeAttribute('data-pwtf-id'); } catch (e) {} }
  return all.length;
}

// run one injected function in every frame, then keep only the frames that answered
async function pwtAllFrames(tabId, fn, arg) {
  var res = await chrome.scripting.executeScript({ target: { tabId: tabId, allFrames: true }, func: fn, args: [arg] });
  return res || [];
}
async function pwtOneFrame(tabId, frameId, fn, arg) {
  var res = await chrome.scripting.executeScript({ target: { tabId: tabId, frameIds: [frameId] }, func: fn, args: [arg] });
  return (res && res[0] && res[0].result) || {};
}
function pwtSleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

// the editor iframe can arrive a couple of seconds after the page does: look again before saying nothing
async function pwtScanWithRetry(tabId) {
  var all = [], frames = [], tries = 0;
  while (tries < 4) {
    tries++;
    all = await pwtAllFrames(tabId, pwtScanFn, { rowSel: PWT_ROW_SEL, textSel: PWT_TEXT_SEL });
    frames = pwtOwnFrames(all);
    var n = 0;
    frames.forEach(function (r) { n += ((r && r.result && r.result.segs) || []).length; });
    if (n) return { all: all, frames: frames, tries: tries };
    if (tries < 4) await pwtSleep(800);
  }
  return { all: all, frames: frames, tries: tries };
}

// only the frame that OWNS the editor does the work: the one whose own document has #pw-segments, or,
// when no frame owns it, the one that reaches into the srcdoc iframe
function pwtOwnFrames(frames) {
  var own = (frames || []).filter(function (r) { return r && r.result && (r.result.segs || []).some(function (s) { return s.own; }); });
  return own.length ? own : (frames || []).filter(function (r) { return r && r.result && (r.result.segs || []).length; });
}

// what the panel says when it found nothing to write into: the counts and the shape of the nearest things
function pwtNoBoxLine(frames) {
  var rows = 0, ta = 0, inp = 0, ce = 0, near = [], where = '', mode = '', n = 0;
  (frames || []).forEach(function (r) {
    var d = r && r.result && r.result.diag;
    if (!d) return;
    n++;
    rows += d.rows || 0; ta += d.textareas || 0; inp += d.inputs || 0; ce += d.editables || 0;
    if (!where && d.where) where = d.where;
    if (!mode && d.mode) mode = d.mode;
    (d.near || []).forEach(function (x) { if (near.indexOf(x) < 0 && near.length < 4) near.push(x); });
  });
  return 'Nothing to write into. ' + rows + ' segment row(s), ' + ta + ' textarea, ' + inp + ' input, ' + ce + ' contenteditable in ' + n + ' frame(s), editor ' + (mode || 'not found')
    + (near.length ? ' · nearest: ' + near.join(' , ') : '') + (where ? ' · ' + where : '');
}

// ---- replace inside the unit: one standalone word at a time, one undo, and the pair saved as a rule (By svmovo, Dec 21)
(function () {
  var oldI = document.getElementById('repold'), newI = document.getElementById('repnew'),
      go = document.getElementById('repgo'), undoB = document.getElementById('repundo'), msg = document.getElementById('repmsg');
  if (!oldI || !go) return;
  var last = [], tabId = null, armed = '', ka = null;

  async function saving(tabId) {
    try {
      var res = await pwtAllFrames(tabId, pwtSavingFn, null);
      for (var i = 0; i < (res || []).length; i++) { var r = res[i] && res[i].result; if (r) return String(r); }
    } catch (e) {}
    return '';
  }
  function keepAlive(tabId) {
    if (ka) clearInterval(ka);
    ka = setInterval(function () { try { chrome.scripting.executeScript({ target: { tabId: tabId, allFrames: true }, func: pwtKeepAliveFn }); } catch (e) {} }, 20000);
    return ka;
  }
  function stopKeep() { if (ka) { clearInterval(ka); ka = null; } }

  go.onclick = async function () {
    var from = String(oldI.value || ''), to = String(newI.value || '');
    if (!from) { msg.textContent = "Type the old word first"; msg.className = 'note err'; return; }
    if (from === to) { msg.textContent = "The old and the new word are the same"; msg.className = 'note err'; return; }
    if (from.length === 1 && armed !== from) {
      armed = from;
      msg.textContent = 'The old value is one character: "' + from + '" (1 character). Press Replace again to confirm.';
      msg.className = 'note err';
      return;
    }
    armed = '';
    try {
      var tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      var tab = tabs && tabs[0]; if (!tab) throw new Error("No tab");
      tabId = tab.id;
      var repl = (typeof window.pwtReplaceWord === 'function') ? window.pwtReplaceWord : null;
      if (!repl) { msg.textContent = "The fixer did not load in this panel. Close the panel and open it again."; msg.className = 'note err'; return; }
      var scanRes = await pwtScanWithRetry(tabId);
      var all = scanRes.all, frames = scanRes.frames;
      var plan = [], found = 0, shape = '', mode = '';
      frames.forEach(function (r) {
        var segs = (r && r.result && r.result.segs) || [];
        found += segs.length;
        if (!mode && r.result.mode) mode = r.result.mode;
        var items = [];
        segs.forEach(function (s) {
          if (!s.v) return;
          if (!shape && s.shape) shape = s.shape;
          var o = repl(s.v, from, to, false);   // one standalone word only, never inside another word
          if (!o || !o.n || o.text === s.v) return;
          items.push({ i: s.i, idx: s.idx, before: s.v, after: o.text, n: o.n });
        });
        if (items.length) plan.push({ frameId: r.frameId, items: items });
      });
      if (!found) { msg.textContent = pwtNoBoxLine(all) + ' · looked ' + scanRes.tries + 'x'; msg.className = 'note err'; return; }
      last = []; undoB.disabled = true;
      if (!plan.length) {
        for (var q = 0; q < frames.length; q++) { try { await pwtOneFrame(tabId, frames[q].frameId, pwtCleanFn, null); } catch (e) {} }
        msg.textContent = 'No standalone «' + from + '» in this unit · the text sits in ' + (shape || 'an unnamed element');
        msg.className = 'note';
        return;
      }
      var total = 0, hits = 0, putBack = 0, gone = 0, shapes = [];
      keepAlive(tabId);
      for (var k = 0; k < plan.length; k++) {
        var wr = await pwtOneFrame(tabId, plan[k].frameId, pwtWriteFn, { items: plan[k].items, textSel: PWT_TEXT_SEL });
        putBack += wr.putBack || 0; gone += wr.gone || 0;
        (wr.shapes || []).forEach(function (x) { if (shapes.indexOf(x) < 0 && shapes.length < 3) shapes.push(x); });
        total += plan[k].items.length;
        plan[k].items.forEach(function (x) { hits += x.n || 0; });
        last.push({ frameId: plan[k].frameId, changed: plan[k].items });
      }
      stopKeep();
      undoB.disabled = !last.length;
      var saveMsg = await saving(tabId);
      try {
        var st = await chrome.storage.local.get({ pwtRules: [] });
        var list = Array.isArray(st.pwtRules) ? st.pwtRules.slice() : [];
        if (!list.some(function (r) { return r && r.from === from && r.to === to && !r.inside; })) {
          list.push({ from: from, to: to, inside: false, allowSingle: false });
          await chrome.storage.local.set({ pwtRules: list });
        }
      } catch (e) {}
      msg.className = 'note ' + (saveMsg ? 'err' : 'ok');
      msg.textContent = (saveMsg ? 'Wrote into ' + total + ' segments but Maven says «' + saveMsg + '», so it may not stick'
        : 'Replaced «' + from + '» with «' + to + '» in ' + total + ' segments, ' + hits + ' places')
        + ' · saved in My edits' + (shapes.length ? ' · wrote into ' + shapes.join(' , ') : '') + (mode === 'srcdoc' ? ' · srcdoc editor' : '');
      if (putBack) msg.textContent += ' · ' + putBack + ' the page put back';
      if (gone) msg.textContent += ' · ' + gone + ' changed while the run was going, left alone';
    } catch (e) { stopKeep(); msg.textContent = "Couldn't: " + String(e && e.message || e); msg.className = 'note err'; }
  };
  oldI.addEventListener('input', function () { armed = ''; });
  undoB.onclick = async function () {
    if (!last.length || tabId == null) return;
    var n = 0, skipped = 0;
    try {
      for (var k = 0; k < last.length; k++) {
        var back = last[k].changed.map(function (c) { return { i: c.i, idx: c.idx, before: c.after, after: c.before, n: 0 }; });
        var r = await pwtOneFrame(tabId, last[k].frameId, pwtWriteFn, { items: back, textSel: PWT_TEXT_SEL });
        n += r.wrote || 0; skipped += r.gone || 0;
      }
      last = []; undoB.disabled = true;
      msg.textContent = "Restored " + n + " segments" + (skipped ? " · skipped " + skipped + " you edited since the run" : '');
      msg.className = 'note ok';
    } catch (e) { msg.textContent = "Couldn't: " + String(e && e.message || e); msg.className = 'note err'; }
  };
})();

// ---- Fix All: the fixer plus the saved rules, on segment text only (By svmovo, Dec 21)
(function () {
  var btn = document.getElementById('fixall'), msg = document.getElementById('fixmsg');
  if (!btn) return;
  var ka = null;
  function stopKeep() { if (ka) { clearInterval(ka); ka = null; } }
  btn.onclick = async function () {
    if (msg) { msg.textContent = "Working…"; msg.className = 'note'; }
    try {
      var tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      var tab = tabs && tabs[0]; if (!tab) throw new Error("No tab");
      var fx = (typeof window.fixText === 'function') ? window.fixText : null;
      var rp = (typeof window.pwtReplaceWord === 'function') ? window.pwtReplaceWord : null;
      if (!fx) { if (msg) { msg.textContent = "The fixer did not load in this panel. Close the panel and open it again."; msg.className = 'note err'; } return; }
      var st = await chrome.storage.local.get({ pwtRules: [] });
      var rules = Array.isArray(st.pwtRules) ? st.pwtRules : [];
      var scanRes = await pwtScanWithRetry(tab.id);
      var all = scanRes.all, frames = scanRes.frames;
      var plan = [], found = 0, skipped = [], shape = '', mode = '';
      frames.forEach(function (r) {
        var segs = (r && r.result && r.result.segs) || [];
        found += segs.length;
        if (!mode && r.result.mode) mode = r.result.mode;
        var items = [];
        segs.forEach(function (s) {
          if (!s.v) return;
          if (!shape && s.shape) shape = s.shape;
          var out = fx(s.v);
          rules.forEach(function (rule) {
            if (!rule || !rule.from) return;
            if (String(rule.from).length === 1 && !rule.allowSingle) { if (skipped.indexOf(rule.from) < 0) skipped.push(rule.from); return; }
            out = rp ? rp(out, rule.from, rule.to || '', !!rule.inside).text : out.split(rule.from).join(rule.to || '');
          });
          if (!out || out === s.v) return;
          items.push({ i: s.i, idx: s.idx, before: s.v, after: out, n: 0 });
        });
        if (items.length) plan.push({ frameId: r.frameId, items: items });
      });
      if (!found) { if (msg) { msg.textContent = pwtNoBoxLine(all) + ' · looked ' + scanRes.tries + 'x'; msg.className = 'note err'; } return; }
      if (!plan.length) {
        for (var q = 0; q < frames.length; q++) { try { await pwtOneFrame(tab.id, frames[q].frameId, pwtCleanFn, null); } catch (e) {} }
      }
      var total = 0, putBack = 0, gone = 0, shapes = [];
      ka = setInterval(function () { try { chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, func: pwtKeepAliveFn }); } catch (e) {} }, 20000);
      for (var k = 0; k < plan.length; k++) {
        var wr = await pwtOneFrame(tab.id, plan[k].frameId, pwtWriteFn, { items: plan[k].items, textSel: PWT_TEXT_SEL });
        putBack += wr.putBack || 0; gone += wr.gone || 0;
        (wr.shapes || []).forEach(function (x) { if (shapes.indexOf(x) < 0 && shapes.length < 3) shapes.push(x); });
        total += plan[k].items.length;
      }
      stopKeep();
      var saveMsg = '';
      try {
        var res = await pwtAllFrames(tab.id, pwtSavingFn, null);
        for (var i = 0; i < (res || []).length; i++) { var rr = res[i] && res[i].result; if (rr) { saveMsg = String(rr); break; } }
      } catch (e) {}
      if (msg) {
        var line = saveMsg ? ("Wrote into " + total + " segments but Maven says «" + saveMsg + "», so it may not stick")
          : (total ? ("Fixed " + total + " segments") : ("No segment needed fixing · the text sits in " + (shape || 'an unnamed element')));
        if (shapes.length && total && !saveMsg) line += " · wrote into " + shapes.join(' , ');
        if (skipped.length) line += " · skipped one-character rules: " + skipped.join(' , ') + " (switch one on in My edits if you want it)";
        if (putBack) line += " · " + putBack + " the page put back";
        if (gone) line += " · " + gone + " changed while the run was going, left alone";
        msg.textContent = line;
        msg.className = 'note ' + (saveMsg ? 'err' : (total ? 'ok' : ''));
      }
    } catch (e) { stopKeep(); if (msg) { msg.textContent = "Couldn't: " + String(e && e.message || e); msg.className = 'note err'; } }
  };
})();

// ---- PII: mark every whole-word occurrence of the searched word as Name (By svmovo, Dec 19)
(function () {
  var bar = document.getElementById('piibar'), go = document.getElementById('piigo'),
      msg = document.getElementById('findmsg');
  if (!go) return;
  window.__pwtShowPii = function (show) { if (bar) bar.hidden = !show; };
  var last = [], tabId = null;
  var undoB = document.getElementById('piundo');
  if (undoB) undoB.onclick = async function () {
    if (!last.length || tabId == null) return;
    var n = 0;
    try {
      for (var k = 0; k < last.length; k++) {
        var r = await chrome.scripting.executeScript({ target: { tabId: tabId, frameIds: [last[k].frameId] }, func: piiUndoFn, args: [last[k].items] });
        (r || []).forEach(function (x) { n += (x && x.result) || 0; });
      }
      last = []; undoB.disabled = true;
      if (msg) { msg.textContent = "Restored " + n + " segments"; msg.className = 'note ok'; }
    } catch (e) { if (msg) { msg.textContent = "Couldn't: " + String(e && e.message || e); msg.className = 'note err'; } }
  };
  function piiMarkFn(word, type) {
    var MARK = /\{([a-z_]+)\|([^{}|\[\]]*)\}/g;
    function marksOf(s) {
      var out = [], m; MARK.lastIndex = 0;
      while ((m = MARK.exec(s)) !== null) out.push({ start: m.index, end: m.index + m[0].length, type: m[1], value: m[2] });
      return out;
    }
    function isWordChar(ch) {
      if (!ch) return false;
      return /[\u0621-\u064A\u064B-\u0652\u0670\u0640\u0660-\u0669A-Za-z0-9_]/.test(ch);
    }
    function boundaryBefore(v, p) {
      var ch = v.charAt(p - 1);
      if (!isWordChar(ch)) return true;
      // a conjunction attached to the name is still a boundary: وسامي / فسامي
      if (ch === '\u0648' || ch === '\u0641') { var pp = v.charAt(p - 2); return !isWordChar(pp); }
      return false;
    }
    var all = document.querySelectorAll('textarea[data-field="text"], textarea.pw-seg-text');
    var made = 0, segs = 0, skipped = [], undo = [];
    for (var i = 0; i < all.length; i++) {
      var ta = all[i], v = ta.value || '';
      if (!v) continue;
      var marks = marksOf(v), hits = [], from = 0, p;
      var low = v.toLowerCase(), lw = String(word).toLowerCase();
      if (!lw) continue;
      while ((p = low.indexOf(lw, from)) >= 0) {
        var before = v.charAt(p - 1), after = v.charAt(p + lw.length);
        var whole = boundaryBefore(v, p) && !isWordChar(after);
        if (whole) {
          var inside = null;
          for (var k = 0; k < marks.length; k++) { if (p >= marks[k].start && p + lw.length <= marks[k].end) { inside = marks[k]; break; } }
          if (inside) { if (inside.type !== type) skipped.push({ seg: i, type: inside.type }); }
          else {
            var val = v.slice(p, p + lw.length);
            if (!/[{}|\[\]]/.test(val)) hits.push(p);
          }
        }
        from = p + lw.length;
      }
      if (!hits.length) continue;
      var out = v;
      for (var h = hits.length - 1; h >= 0; h--) {
        var a = hits[h], b = a + lw.length;
        out = out.slice(0, a) + '{' + type + '|' + out.slice(a, b) + '}' + out.slice(b);
      }
      if (out === v) continue;
      undo.push({ i: i, before: v });
      var w = ta.ownerDocument.defaultView || window;
      Object.getOwnPropertyDescriptor(w.HTMLTextAreaElement.prototype, 'value').set.call(ta, out);
      ta.dispatchEvent(new w.Event('input', { bubbles: true }));
      ta.dispatchEvent(new w.Event('change', { bubbles: true }));
      made += hits.length; segs++;
    }
    return { made: made, segs: segs, skipped: skipped, undo: undo };
  }
  function piiUndoFn(items) {
    var all = document.querySelectorAll('textarea[data-field="text"], textarea.pw-seg-text'), n = 0;
    (items || []).forEach(function (it) {
      var ta = all[it.i]; if (!ta) return;
      var w = ta.ownerDocument.defaultView || window;
      Object.getOwnPropertyDescriptor(w.HTMLTextAreaElement.prototype, 'value').set.call(ta, it.before);
      ta.dispatchEvent(new w.Event('input', { bubbles: true }));
      ta.dispatchEvent(new w.Event('change', { bubbles: true }));
      n++;
    });
    return n;
  }
  go.onclick = async function () {
    var word = String((document.getElementById('findw') || {}).value || '').trim();
    if (!word) { if (msg) { msg.textContent = "Type the word in the search box first"; msg.className = 'note err'; } return; }
    if (msg) { msg.textContent = "Marking…"; msg.className = 'note'; }
    try {
      var tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      var tab = tabs && tabs[0]; if (!tab) throw new Error("No tab");
      tabId = tab.id;
      var res = await chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, func: piiMarkFn, args: [word, 'name'] });
      last = []; var made = 0, segs = 0, skipped = 0;
      (res || []).forEach(function (r) {
        var v = r && r.result;
        if (!v) return;
        if (v.undo && v.undo.length) last.push({ frameId: r.frameId, items: v.undo });
        made += v.made || 0; segs += v.segs || 0; skipped += (v.skipped || []).length;
      });
      if (undoB) undoB.disabled = !last.length;
      if (msg) {
        msg.textContent = made
          ? ("Marked " + made + " times in " + segs + " segments" + (skipped ? (" · skipped " + skipped + " already marked as another type") : ''))
          : '\u0645\u0641\u064A\u0634 \u062D\u0627\u062C\u0629 \u0627\u062A\u0639\u0644\u0651\u0645\u062A';
        msg.className = 'note ' + (made ? 'ok' : '');
      }
    } catch (e) { if (msg) { msg.textContent = "Couldn't: " + String(e && e.message || e); msg.className = 'note err'; } }
  };
})();

// ---- pre-submit check: empty text, missing sentiment, Latin words in Arabic (By svmovo, Dec 19)
(function () {
  var go = document.getElementById('prego'), list = document.getElementById('prelist'), msg = document.getElementById('premsg');
  if (!go) return;
  function preFn() {
    function num(ta) {
      var row = ta.closest('tr, [data-seg-row], li');
      if (row) {
        var ix = row.querySelector('.pw-seg-play-idx');
        if (ix && ix.textContent.trim()) return ix.textContent.trim();
        var di = row.getAttribute('data-idx') || row.getAttribute('data-index');
        if (di) return String(di);
        var cell = row.querySelector('td, th');
        if (cell && /^\d+$/.test(cell.textContent.trim())) return cell.textContent.trim();
      }
      return '';
    }
    var AR = /[\u0621-\u064A]/g, AR_ALL = /[\u0621-\u064A]/;
    var all = document.querySelectorAll('textarea[data-field="text"], textarea.pw-seg-text');
    var empty = [], sent = [], latin = [];
    for (var i = 0; i < all.length; i++) {
      var ta = all[i], v = ta.value || '', t = v.trim();
      var n = num(ta) || String(i + 1);
      if (!t) { empty.push({ i: i, n: n }); continue; }
      var row = ta.closest('tr, [data-seg-row], li');
      var sel = row ? row.querySelector('select[data-field="sentiment"]') : null;
      if (sel && !String(sel.value || '').trim()) sent.push({ i: i, n: n });
      var ar = (t.match(AR) || []).length, total = t.replace(/\s/g, '').length || 1;
      if (AR_ALL.test(t) && ar / total > 0.5) {
        var words = t.match(/[A-Za-z][A-Za-z'’-]{1,}/g) || [];
        if (words.length) latin.push({ i: i, n: n, words: words.slice(0, 12), count: words.length });
      }
    }
    return { empty: empty, sent: sent, latin: latin };
  }
  function jumpFn(i) {
    var all = document.querySelectorAll('textarea[data-field="text"], textarea.pw-seg-text'), ta = all[i];
    if (!ta) return false;
    try { ta.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { try { ta.scrollIntoView(); } catch (x) {} }
    try { ta.focus(); } catch (e) {}
    return true;
  }
  go.onclick = async function () {
    if (msg) { msg.textContent = "Checking…"; msg.className = 'note'; }
    if (list) list.innerHTML = '';
    try {
      var tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      var tab = tabs && tabs[0]; if (!tab) throw new Error("No tab");
      var res = await chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, func: preFn });
      var empty = [], sent = [], latin = [];
      (res || []).forEach(function (r) { var v = r && r.result; if (!v) return; empty = empty.concat(v.empty || []); sent = sent.concat(v.sent || []); latin = latin.concat(v.latin || []); });
      function row(label, sub, i) {
        var b = document.createElement('button');
        b.className = 'sec'; b.style.display = 'flex'; b.style.justifyContent = 'space-between'; b.style.width = '100%'; b.style.marginTop = '6px';
        b.innerHTML = '<span>' + label + '</span><b style="color:#8fd0e8;font-size:11px">' + sub + '</b>';
        b.onclick = function () { chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, func: jumpFn, args: [i] }).catch(function () {}); };
        list.appendChild(b);
      }
      if (list) {
        empty.forEach(function (x) { row("Segment " + x.n + " — no text", "empty", x.i); });
        sent.forEach(function (x) { row("Segment " + x.n + " — no sentiment", '\u2014', x.i); });
        latin.forEach(function (x) { row("Segment " + x.n + " — Latin words", String(x.count), x.i); });
      }
      if (msg) {
        var bits = [];
        if (empty.length) bits.push(empty.length + " with no text");
        if (sent.length) bits.push(sent.length + " with no sentiment");
        if (latin.length) bits.push(latin.length + " have Latin words");
        msg.textContent = bits.length ? bits.join(' \u00B7 ') : "Everything looks fine";
        msg.className = 'note ' + (bits.length ? 'ok' : '');
      }
    } catch (e) { if (msg) { msg.textContent = "Couldn't: " + String(e && e.message || e); msg.className = 'note err'; } }
  };
})();

// ---- My edits: the saved permanent rules, collapsed by default (By svmovo, Dec 20)
(function () {
  var hd = document.getElementById('ruleshd'), bodyEl = document.getElementById('rulesbody'),
      list = document.getElementById('ruleslist'), cnt = document.getElementById('rulescnt'),
      tog = document.getElementById('rulestog');
  if (!hd || !list) return;
  var open = false;
  function paint() {
    if (tog) tog.textContent = open ? 'Hide' : 'Show';
    if (tog) tog.title = open ? 'Hide the saved rules' : 'Show every rule you saved';
  }
  function toggle() {
    open = !open;
    bodyEl.hidden = !open;
    hd.classList.toggle('open', open);
    paint();
    if (open) load();
  }
  hd.onclick = toggle;
  if (tog) tog.onclick = function (e) { e.stopPropagation(); toggle(); };
  paint();
  function save(arr) { chrome.storage.local.set({ pwtRules: arr }); }
  function load() { chrome.storage.local.get({ pwtRules: [] }, function (r) { draw(Array.isArray(r.pwtRules) ? r.pwtRules : []); }); }
  function draw(rules) {
    if (cnt) cnt.textContent = String(rules.length);
    list.innerHTML = '';
    if (!rules.length) {
      var e = document.createElement('div'); e.className = 'rnote';
      e.textContent = 'No permanent rules yet. Every pair you replace in the unit is saved here on its own.';
      list.appendChild(e); return;
    }
    var order = rules.map(function (r, i) { return i; });
    order.sort(function (a, b) {
      var oa = String(rules[a] && rules[a].from || '').length === 1 ? 0 : 1;
      var ob = String(rules[b] && rules[b].from || '').length === 1 ? 0 : 1;
      return oa - ob;
    });
    order.forEach(function (i) {
      var r = rules[i] || {}, one = String(r.from || '').length === 1;
      var row = document.createElement('div'); row.className = 'rrow';
      var a = document.createElement('input'); a.type = 'text'; a.className = 'tin' + (one ? ' bad' : ''); a.value = r.from || ''; a.dir = 'rtl'; a.title = 'Old';
      var b = document.createElement('input'); b.type = 'text'; b.className = 'tin'; b.value = r.to || ''; b.dir = 'rtl'; b.title = 'New';
      if (one) { var bg = document.createElement('span'); bg.className = 'badge'; bg.textContent = '1'; bg.title = 'One character: Fix All skips it unless you switch it on'; row.appendChild(bg); }
      row.append(a, b);
      var use = document.createElement('button'); use.className = 'sec'; use.title = one ? 'Use this one-character rule in Fix All' : 'Use inside words too';
      use.innerHTML = (r.allowSingle || r.inside) ? '&#10003;' : '&#9675;';
      use.onclick = function () {
        if (one) { r.allowSingle = !r.allowSingle; } else { r.inside = !r.inside; }
        rules[i] = r; save(rules); draw(rules);
      };
      var del = document.createElement('button'); del.className = 'sec'; del.title = 'Delete';
      del.innerHTML = PWT_ICON('x');
      del.onclick = function () { rules.splice(i, 1); save(rules); draw(rules); };
      row.append(use, del);
      function commit() {
        var nf = String(a.value || ''), nt = String(b.value || '');
        if (!nf) { draw(rules); return; }
        r.from = nf; r.to = nt; rules[i] = r; save(rules); draw(rules);
      }
      a.onchange = commit; b.onchange = commit;
      list.appendChild(row);
    });
    var note = document.createElement('div'); note.className = 'rnote';
    note.textContent = 'The round button on a one-character rule switches it on for Fix All; on a longer rule it switches «inside words too».';
    list.appendChild(note);
  }
  chrome.storage.onChanged.addListener(function (ch) { if (ch.pwtRules && open) draw(Array.isArray(ch.pwtRules.newValue) ? ch.pwtRules.newValue : []); });
  chrome.storage.local.get({ pwtRules: [], pwtSeeded2: false }, function (r) {
    var list = Array.isArray(r.pwtRules) ? r.pwtRules.slice() : [];
    if (!r.pwtSeeded2) {
      [{ from: '\u0642\u0644\u064a', to: '\u0642\u0648\u0644\u064a' }, { from: '\u062b\u0644\u0627\u062b\u0629', to: '\u062a\u0644\u0627\u062a\u0629' }].forEach(function (pair) {
        if (!list.some(function (x) { return x && x.from === pair.from && x.to === pair.to; })) list.push({ from: pair.from, to: pair.to, inside: false, allowSingle: false });
      });
      chrome.storage.local.set({ pwtRules: list, pwtSeeded2: true });
    }
    if (cnt) cnt.textContent = String(list.length);
  });
})();

// ---- the mic bubble on the page: shown and hidden from here (By svmovo, Dec 20)
(function () {
  var on = document.getElementById('micon'), off = document.getElementById('micoff');
  if (!on || !off) return;
  on.onclick = async function () {
    try {
      await chrome.storage.local.set({ pwtMicOpen: true });
      var tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      var tab = tabs && tabs[0];
      if (tab) await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['dock.js'] }).catch(function () {});
    } catch (e) {}
  };
  off.onclick = function () { chrome.storage.local.set({ pwtMicOpen: false }); };
})();
