var inp = document.getElementById('inp'), out = document.getElementById('out');
var msg = document.getElementById('msg'), auto = document.getElementById('auto');
function flash(t) { msg.textContent = t; setTimeout(function () { msg.textContent = ''; }, 1500); }
function copy() {
  if (!out.value) return;
  navigator.clipboard.writeText(out.value).then(function () { flash('اتنسخ ✓'); }, function () {
    out.select(); document.execCommand('copy'); flash('اتنسخ ✓');
  });
}
function run() { out.value = fixText(inp.value); }
inp.addEventListener('input', run);
inp.addEventListener('paste', function () {
  setTimeout(function () { run(); if (auto.checked) copy(); }, 0);
});
document.getElementById('copy').onclick = copy;
document.getElementById('clear').onclick = function () { inp.value = ''; out.value = ''; inp.focus(); };
auto.checked = localStorage.getItem('auto') !== '0';
auto.onchange = function () { localStorage.setItem('auto', auto.checked ? '1' : '0'); };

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
      var name = document.createElement('span'); name.textContent = i >= 4 ? 'الكل (تشغيل القناتين)' : 'قناة ' + i;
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
      var x = document.createElement('button'); x.className = 'sec'; x.textContent = '✕'; x.title = 'مسح';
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
      var x = document.createElement('button'); x.className = 'sec'; x.textContent = '\u21ba'; x.title = '\u0627\u0644\u0627\u0641\u062a\u0631\u0627\u0636\u064a';
      x.onclick = function () {
        var bak = keys[i]; keys[i] = DEF[i];
        var m = problem(DEF[i]);
        if (m) { keys[i] = bak; err.textContent = m; } else { err.textContent = ''; save(); }
        draw();
      };
      row.append(name, inp, x); box.appendChild(row);
    });
    // delete / copy / paste sit in the same alt list
    function extraRow(label, ph, getV, setV) {
      var drow = document.createElement('div'); drow.className = 'krow';
      var dname = document.createElement('span'); dname.textContent = label; dname.style.width = '150px';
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
      var dx = document.createElement('button'); dx.className = 'sec'; dx.textContent = '↺'; dx.title = 'الافتراضي';
      dx.onclick = function () { setV(ph); draw(); };
      drow.append(dname, dinp, dx); box.appendChild(drow);
    }
    extraRow('⌫ مسح حرف', DELDEF, function () { return del; }, function (c) { del = c; chrome.storage.local.set({ delKey: c }); });
    extraRow('⧉ نسخ', 'Alt+Digit7', function () { return copyK; }, function (c) { copyK = c; chrome.storage.local.set({ copyKey: c }); });
    extraRow('⇩ لصق', 'Alt+Digit8', function () { return pasteK; }, function (c) { pasteK = c; chrome.storage.local.set({ pasteKey: c }); });
  }
  draw();
})();

// ---- PII names ----
(async function () {
  var DEFN = ['محمد','أحمد','محمود','مصطفى','إبراهيم','يوسف','عمر','علي','حسن','حسين','خالد','طارق','سامي','هشام','عمرو','كريم','شريف','وليد','ياسر','رفاعي','عبد الله','عبد الرحمن','مينا','بيشوي','مريم','فاطمة','عائشة','نور','سارة','هدى','منى','إيمان','دينا','ياسمين','شيماء','رنا','نهى','أمل','سلمى','مروة','هبة','ندى','رانيا','دعاء','آية','إسراء','هند','نجلاء','صفاء','وفاء','عبير','سعاد','ليلى','هالة','غادة'];
  var on = document.getElementById('piion'), br = document.getElementById('piibrace'), ta = document.getElementById('piinames'), ms = document.getElementById('piimsg');
  if (!on) return;
  var s = await chrome.storage.local.get({ piiOn: false, piiNames: null, piiStyle: 'brace' });
  var names = Array.isArray(s.piiNames) && s.piiNames.length ? s.piiNames : DEFN.slice();
  on.checked = !!s.piiOn;
  br.checked = s.piiStyle !== 'tag';
  ta.value = names.join('\n');
  function parseNames(v) {
    return String(v || '').split(/[\n,،]+/).map(function (x) { return x.trim(); }).filter(Boolean);
  }
  function apply() {
    var list = parseNames(ta.value);
    var cfg = { on: on.checked, names: list, style: br.checked ? 'brace' : 'tag' };
    chrome.storage.local.set({ piiOn: cfg.on, piiNames: list, piiStyle: cfg.style });
    if (typeof setPII === 'function') setPII(cfg);
    ms.textContent = 'اتحفظ (' + list.length + ' اسم)';
    setTimeout(function () { ms.textContent = ''; }, 1500);
  }
  on.onchange = apply; br.onchange = apply; ta.onchange = apply;
  if (typeof setPII === 'function') setPII({ on: on.checked, names: names, style: s.piiStyle });
})();
