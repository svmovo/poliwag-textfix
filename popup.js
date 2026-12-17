// one icon family for the whole popup: 16px box, 1.5 stroke, round caps, outline only (By svmovo, Dec 17)
var PWT_ICON = function (name) {
  var d = {
    x: '<path d="M4.5 4.5l7 7M11.5 4.5l-7 7"/>',
    reset: '<path d="M3.5 6.2A5.5 5.5 0 1 1 3.2 9.6"/><path d="M3.2 3.2v3.2h3.2"/>',
    del: '<path d="M3 5.5A1.5 1.5 0 0 1 4.5 4h8l3 4-3 4h-8A1.5 1.5 0 0 1 3 10.5z"/><path d="M7.5 6.5l3 3M10.5 6.5l-3 3"/>',
    copy: '<rect x="5.5" y="5.5" width="7" height="7" rx="1.5"/><path d="M10.5 5.5V4A1.5 1.5 0 0 0 9 2.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5"/>',
    paste: '<rect x="3.5" y="3.2" width="9" height="10.3" rx="1.5"/><path d="M6 3.2v-.7c0-.7.6-1.3 1.3-1.3h1.4c.7 0 1.3.6 1.3 1.3v.7"/>'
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
    if (!tab || !/^https:/.test(tab.url || '')) { flash('افتح صفحة Poliwag الأول'); return; }
    var res = await chrome.tabs.sendMessage(tab.id, { type: 'PWT_SEGMENT_TEXT' }).catch(function () { return null; });
    var txt = res && res.text ? String(res.text) : '';
    if (!txt.trim()) { flash('مفيش نص مصحح لسه — افتح السيجمنت من البار الأول'); return; }
    await navigator.clipboard.writeText(txt);
    flash('اتنسخ');
  } catch (e) { flash('مقدرتش أنسخ'); }
};

// ---- live correction inside the Poliwag page
(async function () {
  var $ = function (i) { return document.getElementById(i); };
  var tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  var tab = tabs[0], url = tab && tab.url;
  if (!url || !/^https:/.test(url)) { $('where').textContent = 'افتح صفحة Poliwag الأول'; return; }
  var origin = new URL(url).origin;
  $('where').textContent = new URL(url).host;
  async function render() {
    var ok = await chrome.permissions.contains({ origins: [origin + '/*'] });
    $('need').hidden = ok; $('active').hidden = !ok;
    var r = await chrome.storage.local.get({ autoOn: true, panelOn: true });
    $('live').checked = r.autoOn !== false; $('panelon').checked = r.panelOn !== false;
  }
  $('enable').onclick = async function () {
    $('err').textContent = '';
    try {
      var ok = await chrome.permissions.request({ origins: [origin + '/*'] });
      if (!ok) { $('err').textContent = 'الإذن اترفض.'; return; }
      await chrome.runtime.sendMessage({ type: 'SYNC' });
      await chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, files: ['fix.js', 'autofix.js', 'panel.js'] }).catch(function () {});
      chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, world: 'MAIN', files: ['keys-main.js'] }).catch(function () {});
      chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, files: ['keys-bridge.js'] }).catch(function () {});
      render();
    } catch (e) { $('err').textContent = String(e.message || e); }
  };
  $('showbar').onclick = async function () {
    $('err').textContent = '';
    try {
      await chrome.storage.local.set({ panelOn: true });
      var t = { tabId: tab.id, allFrames: true };
      await chrome.scripting.executeScript({ target: t, files: ['fix.js', 'autofix.js', 'panel.js'] });
      chrome.scripting.executeScript({ target: t, world: 'MAIN', files: ['keys-main.js'] }).catch(function () {});
      chrome.scripting.executeScript({ target: t, files: ['keys-bridge.js'] }).catch(function () {});
      $('err').style.color = '#1a7f37'; $('err').textContent = 'تم. البار فوق في الصفحة.';
    } catch (e) { $('err').style.color = '#b42318'; $('err').textContent = 'مقدرتش: ' + String(e.message || e) + ' (دوس تفعيل في الموقع ده الأول)'; }
  };
  $('live').onchange = function () { chrome.storage.local.set({ autoOn: $('live').checked }); };
  $('panelon').onchange = function () { chrome.storage.local.set({ panelOn: $('panelon').checked }); };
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
      var name = document.createElement('span'); name.textContent = i >= 4 ? 'الكل (تشغيل القنوات التلاتة)' : 'قناة ' + i;
      var b = document.createElement('button'); b.className = 'sec kbtn'; b.textContent = label(get(i));
      b.onclick = function () {
        b.textContent = 'اضغط زر…'; b.focus();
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
      var x = document.createElement('button'); x.className = 'sec'; x.innerHTML = PWT_ICON('x'); x.title = 'مسح';
      x.onclick = function () { put(i, ''); save(); draw(); };
      row.append(name, b, x); box.appendChild(row);
    });
  }
  var on = document.getElementById('keyson'), so = document.getElementById('stopothers');
  on.checked = s.keysOn; so.checked = s.stopOthers;
  on.onchange = function () { chrome.storage.local.set({ keysOn: on.checked }); };
  so.onchange = function () { chrome.storage.local.set({ stopOthers: so.checked }); };
  draw();
})();

// ---- tag shortcuts ([breath], [laugh], [other_vocalization]) ----
(async function () {
  var DEF = ['Alt+Digit1', 'Alt+Digit2', 'Alt+Digit3', 'Alt+Digit4', 'Alt+Digit5'];
  var TAGS = ['[breath]', '[laugh]', '[other_vocalization]', 'آآ', 'امم'];
  var DELDEF = 'Alt+Digit6';
  var COPYDEF = 'Alt+Digit7', PASTEDEF = 'Alt+Digit8';
  var s = await chrome.storage.local.get({ tagKeys: DEF, keysMap: ['Digit1', 'Digit2', '', ''], keysAll: ['Digit4', ''], delKey: DELDEF, copyKey: COPYDEF, pasteKey: PASTEDEF });
  var keys = DEF.slice();
  if (Array.isArray(s.tagKeys)) for (var z = 0; z < s.tagKeys.length && z < DEF.length; z++) if (s.tagKeys[z]) keys[z] = s.tagKeys[z];
  var del = (typeof s.delKey === 'string' && s.delKey) ? s.delKey : DELDEF;
  var copyK = (typeof s.copyKey === 'string' && s.copyKey) ? s.copyKey : COPYDEF;
  var pasteK = (typeof s.pasteKey === 'string' && s.pasteKey) ? s.pasteKey : PASTEDEF;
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
    if (!c) return '\u0645\u0641\u064a\u0634 \u0627\u062e\u062a\u0635\u0627\u0631';
    var mods = String(c).split('+').slice(0, -1);
    if (!(mods.indexOf('Ctrl') >= 0 || mods.indexOf('Alt') >= 0 || mods.indexOf('Meta') >= 0)) return '\u0644\u0627\u0632\u0645 Alt \u0623\u0648 Ctrl \u0623\u0648 \u2318 \u0645\u0639 \u0627\u0644\u062d\u0631\u0641';
    var n = 0; keys.forEach(function (x) { if (x === c) n++; });
    if (n > 1) return '\u0627\u0644\u0627\u062e\u062a\u0635\u0627\u0631 \u062f\u0647 \u0645\u0633\u062a\u0639\u0645\u0644 \u0644\u062a\u0627\u062c \u062a\u0627\u0646\u064a';
    if (audio.indexOf(c) >= 0) return '\u0627\u0644\u0627\u062e\u062a\u0635\u0627\u0631 \u062f\u0647 \u0645\u0633\u062a\u0639\u0645\u0644 \u0644\u0623\u0632\u0631\u0627\u0631 \u0627\u0644\u0635\u0648\u062a';
    return '';
  }
  function save() { chrome.storage.local.set({ tagKeys: keys }); }
  function set(i, c) {
    var bak = keys[i]; keys[i] = c;
    var m = problem(c);
    if (m) { keys[i] = bak; err.textContent = m + ' \u2014 \u0631\u062c\u0639\u062a\u0647 \u0632\u064a \u0645\u0627 \u0643\u0627\u0646'; draw(); return; }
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
      var x = document.createElement('button'); x.className = 'sec'; x.innerHTML = PWT_ICON('reset'); x.title = '\u0627\u0644\u0627\u0641\u062a\u0631\u0627\u0636\u064a';
      x.onclick = function () {
        var bak = keys[i]; keys[i] = DEF[i];
        var m = problem(DEF[i]);
        if (m) { keys[i] = bak; err.textContent = m; } else { err.textContent = ''; save(); }
        draw();
      };
      row.append(name, inp, x); box.appendChild(row);
    });
    // delete / copy / paste sit in the same alt list
    function extraRow(ic, label, ph, getV, setV) {
      var drow = document.createElement('div'); drow.className = 'krow';
      var dname = document.createElement('span'); dname.className = 'lbl'; dname.innerHTML = PWT_ICON(ic) + '<span>' + label + '</span>';
      var dinp = document.createElement('input'); dinp.type = 'text'; dinp.className = 'tin'; dinp.value = pretty(getV()); dinp.placeholder = ph;
      dinp.onfocus = function () { dinp.select(); };
      function setDel(c) {
        var m = problem(c);
        if (!m && keys.indexOf(c) >= 0) m = 'الاختصار ده مستعمل لتاج';
        if (!m && (c === del || c === copyK || c === pasteK) && c !== getV()) m = 'الاختصار ده مستعمل لاختصار تاني';
        if (m) { err.textContent = m + ' — رجعته زي ما كان'; draw(); return; }
        setV(c); err.textContent = ''; draw();
      }
      dinp.onkeydown = function (e) {
        e.preventDefault(); e.stopPropagation();
        if (e.code === 'Escape') { draw(); return; }
        if (/^(Control|Alt|Shift|Meta)/.test(e.code)) return;
        setDel(comboOf(e));
      };
      dinp.onchange = function () { var c = parse(dinp.value); if (c) setDel(c); else draw(); };
      var dx = document.createElement('button'); dx.className = 'sec'; dx.innerHTML = PWT_ICON('reset'); dx.title = 'الافتراضي';
      dx.onclick = function () { setV(ph); draw(); };
      drow.append(dname, dinp, dx); box.appendChild(drow);
    }
    extraRow('del', 'مسح حرف', DELDEF, function () { return del; }, function (c) { del = c; chrome.storage.local.set({ delKey: c }); });
    extraRow('copy', 'نسخ', 'Alt+Digit7', function () { return copyK; }, function (c) { copyK = c; chrome.storage.local.set({ copyKey: c }); });
    extraRow('paste', 'لصق', 'Alt+Digit8', function () { return pasteK; }, function (c) { pasteK = c; chrome.storage.local.set({ pasteKey: c }); });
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
    return uniq;
  }
  window.__parseTopics = parse;
  function say(t, cls) { ms.textContent = t; ms.className = 'note ' + (cls || ''); }
  go.onclick = async function () {
    var list = parse(box.value);
    if (!list.length) { say('مفيش أسماء توبيكس معروفة في النص', 'err'); return; }
    var unknown = String(box.value).split(/\r?\n/).filter(function (l) { var x = norm(l); return x && !MAP[keyOf(x)]; }).length;
    say('بضيف ' + list.length + ' توبيك…');
    try {
      var tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      var tab = tabs[0];
      if (!tab) { say('افتح صفحة Poliwag الأول', 'err'); return; }
      var r = await chrome.tabs.sendMessage(tab.id, { type: 'PWT_INSERT_TOPICS', topics: list }).catch(function () { return null; });
      if (!r) { say('الصفحة مش مستجيبة — اعمل refresh واستخدم «نسخ فقط» لو حبيت', 'err'); return; }
      if (r.failed) {
        var done = r.ok.length;
        say('اتضاف ' + done + ' من ' + list.length + '. وقفت عند «' + r.failed.name + '»: ' + r.failed.reason, 'err');
        return;
      }
      var noDesc = r.ok.filter(function (x) { return !x.desc; }).length;
      say('اتضاف ' + r.ok.length + ' توبيك' + (noDesc ? ' (' + noDesc + ' من غير وصف — اكتبه بإيدك)' : ' بالوصف'), noDesc ? '' : 'ok');
    } catch (e) { say('مقدرتش: ' + String(e.message || e), 'err'); }
  };
  cp.onclick = async function () {
    var list = parse(box.value);
    if (!list.length) { say('مفيش أسماء توبيكس معروفة في النص', 'err'); return; }
    var txt = list.map(function (t) { return t.name + '\n' + t.desc; }).join('\n\n');
    try { await navigator.clipboard.writeText(txt); say('اتنسخ — الصقه في Maven بإيدك', 'ok'); } catch (e) { say('مقدرتش أنسخ', 'err'); }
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
    if (saved && saved.key) { st.textContent = 'مفتاح محفوظ'; st.className = 'note ok'; }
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
      st.textContent = p.key ? 'اتحفظ' : 'اتحفظ، بس المفتاح فاضي';
      st.className = 'note ' + (p.key ? 'ok' : 'err');
    });
  };
  function SYSTEM() {
    return 'You pick topics for one spoken-transcript unit. You receive the unit segments as plain text; there is no audio.\n' +
      'Choose between 3 and 9 topics from this fixed list, as many as the unit really supports. Use each name exactly as written, character for character:\n' +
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
  btn.onclick = async function () {
    var p = await load();
    if (!p || !p.key) { say('مفيش مفتاح AI. حط المفتاح في إعدادات الـ AI تحت، أو الصق التوبيكس في الخانة واستخدم Insert.', 'err'); return; }
    var pr = PRESET[p.provider] || {};
    var base = String(p.base || pr.base || '').replace(/\/+$/, '');
    var model = String(p.model || pr.model || '');
    if (!base || !model) { say('إعدادات الـ AI ناقصة (Base URL أو الموديل)', 'err'); return; }
    btn.disabled = true;
    try {
      say('بقرا كلام اليونت…');
      var tabs = await chrome.tabs.query({ active: true, currentWindow: true }), tab = tabs[0];
      if (!tab) { say('افتح صفحة Poliwag الأول', 'err'); return; }
      var u = await chrome.tabs.sendMessage(tab.id, { type: 'PWT_UNIT_TEXT' }).catch(function () { return null; });
      var text = u && u.text ? String(u.text).trim() : '';
      if (!text) { say('مش لاقي كلام في الصفحة. افتح اليونت واستنى السيجمنتات تحمّل، وبعدين دوس تاني.', 'err'); return; }
      if (text.length > 24000) text = text.slice(0, 24000);
      say('ببعت ' + text.length + ' حرف للـ AI…');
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
        var msg = 'الـ AI رفض (' + res.status + '): ' + norm(raw).slice(0, 170);
        if (res.status === 404) {
          var cand = [], re404 = /models\/([A-Za-z0-9._-]+)/g, m4;
          while ((m4 = re404.exec(raw))) cand.push(m4[1]);
          var pick = null;
          for (var ci = 0; ci < cand.length; ci++) { if (cand[ci] !== model) { pick = cand[ci]; break; } }
          if (pick) {
            msg = 'الموديل «' + model + '» مش متاح (404). جرّب «' + pick + '» — حطيته في خانة الموديل، دوس حفظ وجرب تاني.';
            if (md) md.value = pick;
          }
        }
        say(msg, 'err');
        return;
      }
      var data = null; try { data = JSON.parse(raw); } catch (e) {}
      var reply = data && data.choices && data.choices[0] && data.choices[0].message ? data.choices[0].message.content : '';
      if (!reply) { say('رد غريب من الـ AI: ' + norm(raw).slice(0, 170), 'err'); return; }
      var list = parseReply(reply);
      if (!list.length) { say('الـ AI رجّع أسماء مش من الـ 68: ' + norm(reply).slice(0, 170), 'err'); return; }
      if (box) box.value = list.map(function (t) { return t.name + '\n' + (t.desc || ''); }).join('\n\n');
      say('بضيف ' + list.length + ' توبيك في Maven…');
      var r = await chrome.tabs.sendMessage(tab.id, { type: 'PWT_INSERT_TOPICS', topics: list }).catch(function () { return null; });
      if (!r) { say('الصفحة مش مستجيبة. التوبيكس اتحطوا في الخانة — استخدم Insert أو انسخهم بإيدك.', 'err'); return; }
      if (r.failed) { say('اتضاف ' + r.ok.length + ' من ' + list.length + '. وقفت عند «' + r.failed.name + '»: ' + r.failed.reason, 'err'); return; }
      var noDesc = r.ok.filter(function (x) { return !x.desc; }).length;
      say('اتضاف ' + r.ok.length + ' توبيك' + (noDesc ? ' (' + noDesc + ' من غير وصف — اكتبه بإيدك)' : ' بالوصف'), noDesc ? '' : 'ok');
    } catch (e) {
      say('مقدرتش: ' + norm((e && e.message) || e), 'err');
    } finally { btn.disabled = false; }
  };
})();


// run a maintenance job in every frame (the editor lives in an about:srcdoc iframe) and sum the results
async function pwtRunAllFrames(tabId, kind) {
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
  var states = [], tries = 0;
  while (tries++ < 40) {
    await new Promise(function (r) { setTimeout(r, 300); });
    var res = await chrome.scripting.executeScript({
      target: { tabId: tabId, allFrames: true },
      func: function () { return window.__pwtState || null; }
    });
    states = (res || []).map(function (x) { return x && x.result; }).filter(function (v) { return v && typeof v === 'object'; });
    if (!states.length) continue;
    var allDone = states.every(function (v) { return v.done; });
    if (allDone) break;
  }
  var out = { merged: 0, extended: 0, filled: 0, skipped: [], failed: [], frames: states.length };
  states.forEach(function (st) {
    var r = st.r || {};
    if (r.error) out.failed.push(r.error);
    out.merged += r.merged || 0;
    out.extended += r.extended || 0;
    out.filled += r.filled || 0;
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
      m.textContent = 'بشتغل…'; m.className = 'note';
      var tabs = await chrome.tabs.query({ active: true, currentWindow: true }), tab = tabs[0];
      if (!tab) { m.textContent = 'افتح صفحة Poliwag الأول'; m.className = 'note err'; return; }
      var r = await pwtRunAllFrames(tab.id, 'clean');
      if (!r || !r.frames) { m.textContent = 'مفيش فريم مستجيب — اعمل refresh للصفحة'; m.className = 'note err'; return; }
      if (!r.extended && !r.merged && !(r.skipped && r.skipped.length)) { m.textContent = 'مفيش حاجة ليها Extend أو Merge'; m.className = 'note'; return; }
      var parts = [];
      if (r.extended) parts.push('عملت Extend لـ ' + r.extended);
      if (r.merged) parts.push('ودمجت ' + r.merged);
      var line = parts.length ? parts.join(' و') : 'مفيش حاجة عملتها';
      if (r.skipped && r.skipped.length) line += ' — سيبته: ' + r.skipped.length;
      if (r.failed && r.failed.length) line += ' — فشل: ' + r.failed.length;
      m.textContent = line;
      m.className = 'note ok';
    } catch (e) {
      m.textContent = 'مقدرتش: ' + String(e.message || e); m.className = 'note err';
    } finally { b.disabled = false; }
  };
})();

// ---- accent fill: one press, only the Accent control (By svmovo, Dec 17)
(function () {
  var b = document.getElementById('accentgo'), m = document.getElementById('accentmsg');
  if (!b) return;
  b.onclick = async function () {
    b.disabled = true;
    try {
      m.textContent = 'بشغل…'; m.className = 'note';
      var tabs = await chrome.tabs.query({ active: true, currentWindow: true }), tab = tabs[0];
      if (!tab) { m.textContent = 'افتح صفحة Poliwag الأول'; m.className = 'note err'; return; }
      var r = await pwtRunAllFrames(tab.id, 'accent');
      if (!r || !r.frames) { m.textContent = 'مفيش فريم مستجيب — اعمل refresh'; m.className = 'note err'; return; }
      if (r.filled) { m.textContent = 'اتحط Egyptian Arabic في ' + r.filled + ' خانة'; m.className = 'note ok'; return; }
      var why = (r.skipped && r.skipped[0]) || (r.failed && r.failed[0]) || 'مش لاقي خانة Accent';
      m.textContent = 'مسيبتهاش: ' + why; m.className = 'note err';
    } catch (e) { m.textContent = 'مقدرتش: ' + String(e.message || e); m.className = 'note err'; }
    finally { b.disabled = false; }
  };
})();
