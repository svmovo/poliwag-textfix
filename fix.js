(function (root) {
  var MARKS = '[\\u064B-\\u0652\\u0670]*'; // Arabic diacritics

  // ---- numbers as Egyptian colloquial words (By svmovo) ----
  var ONES = ['صفر','واحد','اتنين','تلاتة','اربعة','خمسة','ستة','سبعة','تمانية','تسعة','عشرة','احداشر','اتناشر','تلتاشر','اربعتاشر','خمستاشر','ستاشر','سبعتاشر','تمنتاشر','تسعتاشر'];
  var TENS = ['','','عشرين','تلاتين','اربعين','خمسين','ستين','سبعين','تمانين','تسعين'];
  var HUND = ['','مية','ميتين','تلتمية','ربعمية','خمسمية','ستمية','سبعمية','تمنمية','تسعمية'];
  var THOU = ['','','','تلات','اربع','خمس','ست','سبع','تمن','تسع','عشر'];
  var AR_DIGITS = { '٠':0,'١':1,'٢':2,'٣':3,'٤':4,'٥':5,'٦':6,'٧':7,'٨':8,'٩':9,'۰':0,'۱':1,'۲':2,'۳':3,'۴':4,'۵':5,'۶':6,'۷':7,'۸':8,'۹':9 };
  function below1000(n) {
    if (n < 20) return ONES[n];
    var h = Math.floor(n / 100), r = n % 100, parts = [];
    if (h) parts.push(HUND[h]);
    if (r) {
      if (r < 20) parts.push(ONES[r]);
      else { var u = r % 10, t = Math.floor(r / 10); parts.push(u ? ONES[u] + ' و' + TENS[t] : TENS[t]); }
    }
    return parts.join(' و');
  }
  function scale(n, one, two, few, many) {
    if (n === 1) return one;
    if (n === 2) return two;
    if (n >= 3 && n <= 10) return few ? THOU[n] + ' ' + few : below1000(n) + ' ' + many;
    return below1000(n) + ' ' + many;
  }
  function intToWords(n) {
    if (n === 0) return ONES[0];
    var parts = [];
    var bil = Math.floor(n / 1e9), mil = Math.floor(n / 1e6) % 1000, th = Math.floor(n / 1000) % 1000, r = n % 1000;
    if (bil) parts.push(bil === 1 ? 'مليار' : bil === 2 ? 'ملياريين' : bil <= 10 ? THOU[bil] + ' مليارات' : below1000(bil) + ' مليار');
    if (mil) parts.push(mil === 1 ? 'مليون' : mil === 2 ? 'مليونين' : mil <= 10 ? THOU[mil] + ' ملايين' : below1000(mil) + ' مليون');
    if (th) parts.push(th === 1 ? 'الف' : th === 2 ? 'الفين' : th <= 10 ? THOU[th] + ' تلاف' : below1000(th) + ' الف');
    if (r) parts.push(below1000(r));
    return parts.join(' و');
  }
  function digitsWords(str) { return str.split('').map(function (d) { return ONES[+d]; }).join(' '); }
  function numToWords(str) {
    var m = /^(\d+)(?:\.(\d+))?$/.exec(str);
    if (!m) return str;
    var ip = m[1], fp = m[2];
    var out;
    if ((ip.length > 1 && ip.charAt(0) === '0') || ip.length > 12) out = digitsWords(ip);
    else out = intToWords(parseInt(ip, 10));
    if (fp !== undefined) out += ' فاصلة ' + digitsWords(fp);
    return out;
  }
  function timeWords(h, mi) {
    var hh = parseInt(h, 10), mm = parseInt(mi, 10);
    if (hh > 24 || mm > 59) return null;
    if (mm === 0) return intToWords(hh);
    if (mm === 30) return intToWords(hh) + ' ونص';
    if (mm === 15) return intToWords(hh) + ' وربع';
    if (mm === 45) return intToWords(hh % 12 + 1) + ' الا ربع';
    return intToWords(hh) + ' و' + intToWords(mm);
  }
  function convertNumbers(t) {
    t = t.replace(/[٠-٩۰-۹]/g, function (d) { return String(AR_DIGITS[d]); });
    t = t.replace(/(?<![A-Za-z\d.,:])(\d{1,2}):([0-5]\d)(?![\d:A-Za-z])/g, function (m, h, mi) { var w = timeWords(h, mi); return w === null ? m : w; });
    return t.replace(/(?<![A-Za-z\d])(\d{1,3}(?:,\d{3})+(?!\d)(?:\.\d+)?|\d+(?:\.\d+)?)(?![A-Za-z])(\s*[%٪])?/g, function (m, num, pct) {
      var w = numToWords(num.replace(/,/g, ''));
      return pct ? w + ' في المية' : w;
    });
  }
  function fixText(input, opts) {
    var t = String(input == null ? '' : input);
    t = t.replace(/\r\n?/g, '\n');
    var tags = [];
    t = t.replace(/\[[^\]\[\n]{1,40}\]/g, function (m) { tags.push(m); return 'ZQTAG' + (tags.length - 1) + 'ZQ'; });

    t = convertNumbers(t);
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
  fixText.numToWords = numToWords;
  root.fixText = fixText;
  if (typeof module !== 'undefined') module.exports = { fixText: fixText };
})(typeof window !== 'undefined' ? window : globalThis);
