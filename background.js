// By svmovo - Poliwag Text Fix
var SCRIPT_ID = 'poliwag-textfix';
async function origins() {
  var all = await chrome.permissions.getAll();
  return all.origins || [];
}
async function sync() {
  var o = await origins();
  var ex = await chrome.scripting.getRegisteredContentScripts({ ids: [SCRIPT_ID] }).catch(function () { return []; });
  if (!o.length) {
    await chrome.scripting.unregisterContentScripts({ ids: [SCRIPT_ID, 'poliwag-keys-main', 'poliwag-keys-bridge', 'poliwag-dock', 'poliwag-panel'] }).catch(function () {});
    return;
  }
  var defs = [
    { id: 'poliwag-keys-main', matches: o, js: ['keys-main.js'], allFrames: true, runAt: 'document_start', world: 'MAIN', persistAcrossSessions: true },
    { id: 'poliwag-keys-bridge', matches: o, js: ['keys-bridge.js'], allFrames: true, runAt: 'document_start', persistAcrossSessions: true },
    { id: 'poliwag-dock', matches: o, js: ['dock.js'], allFrames: false, runAt: 'document_idle', persistAcrossSessions: true },
    { id: 'poliwag-panel', matches: o, js: ['panel.js'], allFrames: false, runAt: 'document_idle', persistAcrossSessions: true }
  ];
  var exIds = (await chrome.scripting.getRegisteredContentScripts().catch(function () { return []; })).map(function (s) { return s.id; });
  for (var d of defs) { if (exIds.indexOf(d.id) >= 0) await chrome.scripting.updateContentScripts([d]); else await chrome.scripting.registerContentScripts([d]); }
  var def = { id: SCRIPT_ID, matches: o, js: ['fix.js', 'bridge.js'], allFrames: true, matchAboutBlank: true, matchOriginAsFallback: true, runAt: 'document_idle', persistAcrossSessions: true };
  if (ex.length) await chrome.scripting.updateContentScripts([def]);
  else await chrome.scripting.registerContentScripts([def]);
}
chrome.permissions.onAdded.addListener(sync);
chrome.permissions.onRemoved.addListener(sync);
chrome.runtime.onInstalled.addListener(sync);
chrome.runtime.onStartup.addListener(sync);
sync();
chrome.runtime.onMessage.addListener(function (m, s, send) {
  if (m && m.type === 'SYNC') { sync().then(function () { send({ ok: true }); }); return true; }
});
