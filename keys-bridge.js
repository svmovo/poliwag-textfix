// By svmovo - bridge: sends the saved key settings into the page.
(function () {
  if (window.__pwKeysBridge) return;
  window.__pwKeysBridge = true;
  var DEF = { keysOn: true, keysMap: ['Digit1', 'Digit2', 'Digit3', ''], stopOthers: true, keysAll: ['Digit4', ''], tagKeys: ['Alt+Digit1', 'Alt+Digit2', 'Alt+Digit3', 'Alt+Digit4', 'Alt+Digit5'], delKey: 'Alt+Digit6', copyKey: 'Alt+Digit7', pasteKey: 'Alt+Digit8' };
  function push() {
    chrome.storage.local.get(DEF, function (r) {
      document.dispatchEvent(new CustomEvent('pwkeys-config', { detail: JSON.stringify({ on: r.keysOn, keys: (/^Digit1,Digit2,(Digit3,Digit4|Digit3,|,)$/.test(r.keysMap.join()) ? DEF.keysMap : r.keysMap), stopOthers: r.stopOthers, all: r.keysAll, tagKeys: (Array.isArray(r.tagKeys) && r.tagKeys.length >= 3 ? r.tagKeys : DEF.tagKeys), delKey: (typeof r.delKey === 'string' && r.delKey ? r.delKey : DEF.delKey), copyKey: (typeof r.copyKey === 'string' && r.copyKey ? r.copyKey : DEF.copyKey), pasteKey: (typeof r.pasteKey === 'string' && r.pasteKey ? r.pasteKey : DEF.pasteKey) }) }));
    });
  }
  push();
  document.addEventListener('pwkeys-ready', push);
  chrome.storage.onChanged.addListener(push);
})();
