(function (root) {
  var MARKS = '[\\u064B-\\u0652\\u0670]*'; // Arabic diacritics
  function fixText(input, opts) {
    var t = String(input == null ? '' : input);
    t = t.replace(/\r\n?/g, '\n');
    var tags = [];
    t = t.replace(/\[[^\]\[\n]{1,40}\]/g, function (m) { tags.push(m); return 'ZQTAG' + (tags.length - 1) + 'ZQ'; });

    // 1) comma after an "آآآ" filler is removed (the filler stays)
    t = t.replace(/(آ+)[ \t]*[،,]/g, '$1');
    // 2) dashes / hyphens are removed
    t = t.replace(/[ \t]*[-\u2013\u2014\u2010\u2011][ \t]*/g, ' ');
    // 3) بالضبط -> بالظبط
    t = t.replace(/بالضبط/g, 'بالظبط');
    // 4) والَّا -> ولا (with any diacritics)
    t = t.replace(new RegExp('و' + MARKS + 'ا' + MARKS + 'ل' + MARKS + 'ا', 'g'), function (m) {
      return /[\u064B-\u0652\u0670]/.test(m) ? 'ولا' : m;
    });
    // 5) feminine kasra at the end of a word becomes ya (انتِ -> انتي)
    t = t.replace(/([\u0621-\u064A])[\u064E\u064F\u0651\u0652]*\u0650[\u064E\u064F\u0651\u0652]*(?![\u0621-\u064A\u064B-\u0652])/g, '$1ي');
    // any remaining kasra inside words is left alone

    // 6) punctuation: only period, comma and question mark are allowed
    t = t.replace(/[،]/g, ',').replace(/[؟]/g, '?').replace(/[؛;:]/g, ',').replace(/[!\u203C\u2049]/g, '.');
    t = t.replace(/[\u2026]/g, '.');
    // remove everything that is not a letter, digit, space, newline, period, comma or question mark
    t = t.replace(/[^\p{L}\p{N}\p{M}\s.,?]/gu, '');
    // a run of marks becomes one: ? wins, then period, then comma (1,000 style numbers are kept)
    t = t.replace(/(?<=\d),(?=\d)/g, '\u0001');
    t = t.replace(/[ \t]*[.,?](?:[ \t]*[.,?])*/g, function (m) {
      if (m.indexOf('?') >= 0) return '?';
      if (m.indexOf('.') >= 0) return '.';
      return ',';
    });
    t = t.replace(/([.,?])(?=[^\s\d])/g, '$1 ');        // one space after a mark
    t = t.replace(/[ \t]{2,}/g, ' ');
    t = t.replace(/^[ \t]+|[ \t]+$/gm, '');
    t = t.replace(/^[.,?]+/gm, '').replace(/^[ \t]+/gm, '');
    t = t.replace(/,/g, '\u060C'); // Arabic comma (1,000 style digits restored below)
    t = t.replace(/\u0001/g, ',');
    t = t.replace(/\?/g, '\u061F'); // Arabic question mark
    t = t.replace(/ZQTAG(\d+)ZQ/g, function (m, i) { return tags[+i]; });
    return t.trim();
  }
  root.fixText = fixText;
  if (typeof module !== 'undefined') module.exports = { fixText: fixText };
})(typeof window !== 'undefined' ? window : globalThis);
