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
  if (/^Digit1,Digit2,(Digit3,Digit4|,)$/.test(s.keysMap.join())) s.keysMap = DEF.keysMap.slice();
  var box = document.getElementById('keyrows');
  function label(c) { return c ? c.replace(/^Digit/, '').replace(/^Key/, '').replace(/^Numpad/, 'Num ') : '—'; }
  function save() { chrome.storage.local.set({ keysMap: s.keysMap, keysAll: s.keysAll }); }
  function get(i) { return i >= 4 ? s.keysAll[i - 4] : s.keysMap[i]; }
  function put(i, c) { if (i >= 4) s.keysAll[i - 4] = c; else s.keysMap[i] = c; }
  function draw() {
    box.innerHTML = '';
    for (var i = 0; i < 6; i++) (function (i) {
      var row = document.createElement('div'); row.className = 'krow';
      var name = document.createElement('span'); name.textContent = i >= 4 ? 'الكل (' + (i - 3) + ')' : 'قناة ' + i;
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
    })(i);
  }
  var on = document.getElementById('keyson'), so = document.getElementById('stopothers');
  on.checked = s.keysOn; so.checked = s.stopOthers;
  on.onchange = function () { chrome.storage.local.set({ keysOn: on.checked }); };
  so.onchange = function () { chrome.storage.local.set({ stopOthers: so.checked }); };
  draw();
})();
