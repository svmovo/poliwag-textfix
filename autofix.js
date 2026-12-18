// By svmovo - Poliwag Text Fix: live correction inside the Poliwag page.

(function () {
  if (window.__poliwagTextFix) return;
  window.__poliwagTextFix = true;
  var on = true;
  try {
    chrome.storage.local.get({ autoOn: true }, function (r) { on = r.autoOn !== false; });
    chrome.storage.onChanged.addListener(function (c) { if (c.autoOn) on = c.autoOn.newValue !== false; });
  } catch (e) {}

  var rules = [];
  try {
    chrome.storage.local.get({ pwtRules: [] }, function (r) { rules = Array.isArray(r.pwtRules) ? r.pwtRules : []; });
    chrome.storage.onChanged.addListener(function (c) { if (c.pwtRules) rules = Array.isArray(c.pwtRules.newValue) ? c.pwtRules.newValue : []; });
  } catch (e) {}
  function applyRules(t) {
    if (!rules || !rules.length) return t;
    for (var i = 0; i < rules.length; i++) { var r = rules[i]; if (!r || !r.from) continue; t = t.split(r.from).join(r.to || ''); }
    return t;
  }
  var SEL = 'textarea[data-field="text"], textarea.pw-seg-text, textarea[aria-label^="Segment "][aria-label$=" text"]';
  function isSeg(el) {
    if (!el || el.tagName !== 'TEXTAREA') return false;
    if (el.matches(SEL)) return true;
    if (el.closest('#poliwag-assistance-bar')) return false;
    if (el.getAttribute('data-field') === 'annotation') return false;
    return !!el.closest('tr.pw-seg, [data-seg-row]');
  }
  function apply(ta, toEnd) {
    if (!on || !isSeg(ta)) return;
    var v = ta.value, f = applyRules(fixText(v));
    if (f === v) return;
    var win = ta.ownerDocument.defaultView || window;
    Object.getOwnPropertyDescriptor(win.HTMLTextAreaElement.prototype, 'value').set.call(ta, f);
    ta.dispatchEvent(new win.Event('input', { bubbles: true }));
    ta.dispatchEvent(new win.Event('change', { bubbles: true }));
    if (toEnd) { try { ta.setSelectionRange(f.length, f.length); } catch (e) {} }
    var old = ta.style.outline;
    ta.style.outline = '2px solid #1a7f37';
    setTimeout(function () { ta.style.outline = old; }, 700);
  }
  document.addEventListener('paste', function (e) {
    var ta = e.target;
    setTimeout(function () { apply(ta, true); }, 0);
  }, true);
  document.addEventListener('focusout', function (e) { apply(e.target, false); }, true);
})();
