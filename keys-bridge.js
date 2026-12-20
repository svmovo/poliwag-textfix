// By svmovo - bridge: sends the saved key settings into the page.
(function () {
  if (window.__pwKeysBridge) return;
  window.__pwKeysBridge = true;
  var DEF = { keysOn: true, keysMap: ['Digit1', 'Digit2', 'Digit3', ''], stopOthers: true, keysAll: ['Digit4', ''], tagKeys: ['Alt+Digit1', 'Alt+Digit3', 'Alt+Digit2', 'Alt+KeyQ', 'Alt+KeyW'], delKey: 'Alt+Backquote', copyKey: 'Alt+KeyX', pasteKey: 'Alt+KeyC', nsKey: 'Alt+KeyA', customKeys: [{ key: '', word: '' }, { key: '', word: '' }] };
  function push() {
    chrome.storage.local.get(DEF, function (r) {
      var OLDTAG = ['Alt+Digit1', 'Alt+Digit2', 'Alt+Digit3', 'Alt+Digit4', 'Alt+Digit5'];
      var tk = (Array.isArray(r.tagKeys) && r.tagKeys.length >= 3) ? r.tagKeys : DEF.tagKeys;
      if (tk.join() === OLDTAG.join()) tk = DEF.tagKeys;
      var dk = (typeof r.delKey === 'string' && r.delKey) ? r.delKey : DEF.delKey; if (dk === 'Alt+Digit6') dk = DEF.delKey;
      var ck = (typeof r.copyKey === 'string' && r.copyKey) ? r.copyKey : DEF.copyKey; if (ck === 'Alt+Digit7') ck = DEF.copyKey;
      var pk = (typeof r.pasteKey === 'string' && r.pasteKey) ? r.pasteKey : DEF.pasteKey; if (pk === 'Alt+Digit8') pk = DEF.pasteKey;
      var nk = (typeof r.nsKey === 'string' && r.nsKey) ? r.nsKey : DEF.nsKey; if (nk === 'Alt+KeyE') nk = DEF.nsKey;
      var ck2 = (Array.isArray(r.customKeys) ? r.customKeys : DEF.customKeys).map(function (x) { return { key: String((x && x.key) || ''), word: String((x && x.word) || '') }; });
      document.dispatchEvent(new CustomEvent('pwkeys-config', { detail: JSON.stringify({ on: r.keysOn, keys: (/^Digit1,Digit2,(Digit3,Digit4|Digit3,|,)$/.test(r.keysMap.join()) ? DEF.keysMap : r.keysMap), stopOthers: r.stopOthers, all: r.keysAll, tagKeys: tk, delKey: dk, copyKey: ck, pasteKey: pk, nsKey: nk, customKeys: ck2 }) }));
    });
  }
  push();
  document.addEventListener('pwkeys-ready', push);
  chrome.storage.onChanged.addListener(push);
})();
