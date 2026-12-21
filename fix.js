(function (root) {
  var MARKS = '[\\u064B-\\u0652\\u0670]*'; // Arabic diacritics
  // Hamza switch (one line): 'keep' leaves hamza letters (أ إ ؤ ئ ء) as written; 'strip' turns them into plain letters.
  var HAMZA_MODE = 'keep';

  // ---- number words: formal Arabic -> Egyptian colloquial spelling (By svmovo). Digits are never touched.
  var NUM = {
    'اثنان': 'اتنين', 'اثنين': 'اتنين', 'اثنتان': 'اتنين', 'اثنتين': 'اتنين', 'اتنين': 'اتنين',
    'ثلاثة': ['تلاتة', 'تلت'], 'تلاتة': ['تلاتة', 'تلت'], 'ثلاث': ['تلات', 'تلت'], 'تلات': ['تلات', 'تلت'],
    'اربعة': ['اربعة', 'اربع'], 'اربع': ['اربع', 'اربع'],
    'خمسة': ['خمسة', 'خمس'], 'خمس': ['خمس', 'خمس'],
    'ستة': ['ستة', 'ست'], 'ست': ['ست', 'ست'],
    'سبعة': ['سبعة', 'سبع'], 'سبع': ['سبع', 'سبع'],
    'ثمانية': ['تمانية', 'تمن'], 'تمانية': ['تمانية', 'تمن'], 'ثماني': ['تمن', 'تمن'], 'ثمان': ['تمن', 'تمن'], 'تمن': ['تمن', 'تمن'],
    'تسعة': ['تسعة', 'تسع'], 'تسع': ['تسع', 'تسع'],
    'عشرة': ['عشرة', 'عشر'], 'عشر': ['عشر', 'عشر'],
    'عشرون': 'عشرين', 'عشرين': 'عشرين', 'ثلاثون': 'تلاتين', 'ثلاثين': 'تلاتين', 'اربعون': 'اربعين', 'اربعين': 'اربعين',
    'خمسون': 'خمسين', 'خمسين': 'خمسين', 'ستون': 'ستين', 'ستين': 'ستين', 'سبعون': 'سبعين', 'سبعين': 'سبعين',
    'ثمانون': 'تمانين', 'ثمانين': 'تمانين', 'تمانين': 'تمانين', 'تسعون': 'تسعين', 'تسعين': 'تسعين',
    'مائة': 'مية', 'مئة': 'مية', 'ميه': 'مية', 'مائتان': 'ميتين', 'مئتان': 'ميتين', 'مائتين': 'ميتين', 'مئتين': 'ميتين', 'ميتان': 'ميتين',
    'ثلاثمائة': 'تلتمية', 'ثلاثمئة': 'تلتمية', 'ثلثمائة': 'تلتمية', 'اربعمائة': 'ربعمية', 'اربعمئة': 'ربعمية',
    'خمسمائة': 'خمسمية', 'خمسمئة': 'خمسمية', 'ستمائة': 'ستمية', 'ستمئة': 'ستمية', 'سبعمائة': 'سبعمية', 'سبعمئة': 'سبعمية',
    'ثمانمائة': 'تمنمية', 'ثمانمئة': 'تمنمية', 'ثمانيمائة': 'تمنمية', 'تسعمائة': 'تسعمية', 'تسعمئة': 'تسعمية',
    'الفان': 'الفين', 'الفين': 'الفين', 'الاف': 'تلاف', 'مليونان': 'مليونين', 'مليونين': 'مليونين'
  };
  ['تلاتين','مية','ميتين','تلتمية','ربعمية','خمسمية','ستمية','سبعمية','تمنمية','تسعمية','احداشر','اتناشر','تلتاشر','اربعتاشر','خمستاشر','ستاشر','سبعتاشر','تمنتاشر','تسعتاشر'].forEach(function (w) { if (NUM[w] === undefined) NUM[w] = w; });
  var TEENS = {
    'احد عشر': 'احداشر', 'احدي عشرة': 'احداشر', 'احدي عشر': 'احداشر', 'اثنا عشر': 'اتناشر', 'اثني عشر': 'اتناشر', 'اثنتا عشرة': 'اتناشر', 'اثنتي عشرة': 'اتناشر',
    'ثلاثة عشر': 'تلتاشر', 'ثلاث عشرة': 'تلتاشر', 'اربعة عشر': 'اربعتاشر', 'اربع عشرة': 'اربعتاشر', 'خمسة عشر': 'خمستاشر', 'خمس عشرة': 'خمستاشر',
    'ستة عشر': 'ستاشر', 'ست عشرة': 'ستاشر', 'سبعة عشر': 'سبعتاشر', 'سبع عشرة': 'سبعتاشر', 'ثمانية عشر': 'تمنتاشر', 'ثماني عشرة': 'تمنتاشر', 'ثمان عشرة': 'تمنتاشر',
    'تسعة عشر': 'تسعتاشر', 'تسع عشرة': 'تسعتاشر',
    'اربع تاشر': 'اربعتاشر', 'خمس تاشر': 'خمستاشر', 'ست تاشر': 'ستاشر', 'سبع تاشر': 'سبعتاشر', 'تمن تاشر': 'تمنتاشر', 'تسع تاشر': 'تسعتاشر', 'تلت تاشر': 'تلتاشر'
  };
  var UNIT_TEEN = {};
  [['احداشر', 'احد احدي واحد حداشر واحده واحدة واحدھ'], ['اتناشر', 'اثنا اثني اثنتا اثنتي اتنين اتنا'], ['تلتاشر', 'ثلاثة ثلاث تلاتة تلات تلت ثلاثه تلاته'], ['اربعتاشر', 'اربعة اربع اربعه'], ['خمستاشر', 'خمسة خمس خمسه'], ['ستاشر', 'ستة ست سته'], ['سبعتاشر', 'سبعة سبع سبعه'], ['تمنتاشر', 'ثمانية ثماني ثمان تمانية تماني تمنية تمن ثمنية ثمانيه تمانيه'], ['تسعتاشر', 'تسعة تسع تسعه']].forEach(function (p) { p[1].split(' ').forEach(function (w) { UNIT_TEEN[w] = p[0]; }); });
  var THOUSANDS = { 'ثلاثة': 'تلات', 'ثلاث': 'تلات', 'تلاتة': 'تلات', 'اربعة': 'اربع', 'اربع': 'اربع', 'خمسة': 'خمس', 'خمس': 'خمس', 'ستة': 'ست', 'ست': 'ست', 'سبعة': 'سبع', 'سبع': 'سبع', 'ثمانية': 'تمن', 'ثماني': 'تمن', 'ثمان': 'تمن', 'تمانية': 'تمن', 'تسعة': 'تسع', 'تسع': 'تسع', 'عشرة': 'عشر', 'عشر': 'عشر' };
  var HUNDREDS = { 'ثلاثة': 'تلتمية', 'ثلاث': 'تلتمية', 'تلاتة': 'تلتمية', 'اربعة': 'ربعمية', 'اربع': 'ربعمية', 'خمسة': 'خمسمية', 'خمس': 'خمسمية', 'ستة': 'ستمية', 'ست': 'ستمية', 'سبعة': 'سبعمية', 'سبع': 'سبعمية', 'ثمانية': 'تمنمية', 'ثماني': 'تمنمية', 'ثمان': 'تمنمية', 'تمانية': 'تمنمية', 'تسعة': 'تسعمية', 'تسع': 'تسعمية' };
  // words that never count as a counted noun after a number
  var NOT_NOUN = {}; 'جنيه جنيها دولار دولارا ريال درهم دينار قرش من في على الى عن مع او ثم بس لكن ده دي دول كده كمان اوي جدا اللي ان انه انها لا ما مش هو هي هم انا انت احنا انتو يعني طيب بعد قبل حتى لما لو اذا الا ولا كل بين زي فوق تحت عند ده'.split(' ').forEach(function (w) { NOT_NOUN[w] = 1; });
  var AR_WORD = /[\u0621-\u064A\u064B-\u0652\u0670]+/g;
  function normKey(w) {
    return w.replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ئ/g, 'ئ');
  }
  function splitPrefix(k) { // optional leading و
    if (k === '\u0648\u0627\u062D\u062F' || k === '\u0648\u0627\u062D\u062F\u0647' || k === '\u0648\u0627\u062D\u062F\u0629') return ['', k]; // واحد اعشر / واحد وعشرين: the و is part of the word, not a prefix
    if (k.length > 2 && k.charAt(0) === 'و' && (NUM[k.slice(1)] !== undefined || UNIT_TEEN[k.slice(1)] !== undefined || /^(الاف|الفان|الفين|مائة|مئة)/.test(k.slice(1)))) return ['و', k.slice(1)];
    return ['', k];
  }
  function isNumKey(k) { var r = splitPrefix(k)[1]; return NUM[r] !== undefined || r === 'الف' || r === 'مليون' || r === 'مليار' || r === 'مليونين' || r === 'ملايين' || r === 'صفر' || r === 'واحد'; }
  function convertNumberWords(t) {
    var parts = [], last = 0, m;
    AR_WORD.lastIndex = 0;
    while ((m = AR_WORD.exec(t)) !== null) {
      if (m.index > last) parts.push({ sep: t.slice(last, m.index) });
      parts.push({ w: m[0], k: normKey(m[0]) });
      last = m.index + m[0].length;
    }
    if (last < t.length) parts.push({ sep: t.slice(last) });
    var out = [], i, j;
    function next(i) { // next word part reachable through plain spaces only
      if (parts[i + 1] && parts[i + 1].sep !== undefined && /^[ \t]+$/.test(parts[i + 1].sep) && parts[i + 2] && parts[i + 2].w !== undefined) return i + 2;
      return -1;
    }
    for (i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (p.w === undefined) { out.push(p.sep); continue; }
      var sp = splitPrefix(p.k), pre = sp[0], k = sp[1], pw = pre ? 'و' : '';
      var n = next(i), nk = n >= 0 ? splitPrefix(parts[n].k) : null;
      // two-word phrases
      if (n >= 0) {
        var pair = k + ' ' + nk[1];
        var teen = TEENS[pair] || ((nk[1] === 'عشر' || nk[1] === 'عشرة') && UNIT_TEEN[k]);
        if (!nk[0] && teen) { out.push(pw + teen); i = n; continue; }
        if (!nk[0] && (nk[1] === 'الاف' || nk[1] === 'الاف') && THOUSANDS[k]) { out.push(pw + THOUSANDS[k] + ' تلاف'); i = n; continue; }
        if (!nk[0] && (nk[1] === 'مائة' || nk[1] === 'مئة') && HUNDREDS[k]) { out.push(pw + HUNDREDS[k]); i = n; continue; }
      }
      if ((k === 'احد' || k === 'احدي') && n >= 0 && nk[0] && /^(عشرون|عشرين|ثلاثون|ثلاثين|تلاتين|اربعون|اربعين|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تمانين|تسعون|تسعين)$/.test(nk[1])) { out.push(pw + 'واحد'); continue; }
      var v = NUM[k];
      if (v === undefined) { out.push(p.w); continue; }
      if (typeof v === 'string') { out.push(pw + v); continue; }
      // 3..10: short form when a counted noun follows directly
      var useShort = false;
      if (n >= 0 && !nk[0]) {
        var nxt = nk[1];
        useShort = nxt.length >= 2 && !(nxt.charAt(0) === 'و' && (isNumKey(nxt) || /^و(نص|ربع|الف|مليون|مليار|مية|ميتين)/.test(nxt) || NUM[nxt.slice(1)] !== undefined)) && !NOT_NOUN[nxt] && !/^(تلاف|مليارات|ملياريين|فاصلة|ربع|نص)$/.test(nxt) && !isNumKey(parts[n].k) && !/^(الف|مليون|مليار|ملايين|صفر|واحد|واحدة)$/.test(nxt);
      }
      out.push(pw + (useShort ? v[1] : v[0]));
    }
    return out.join('');
  }

  // ---- digits -> Egyptian colloquial number words (By svmovo) ----
  var ONES = ['صفر','واحد','اتنين','تلاتة','اربعة','خمسة','ستة','سبعة','تمانية','تسعة','عشرة','احداشر','اتناشر','تلتاشر','اربعتاشر','خمستاشر','ستاشر','سبعتاشر','تمنتاشر','تسعتاشر'];
  var TENS = ['','','عشرين','تلاتين','اربعين','خمسين','ستين','سبعين','تمانين','تسعين'];
  var HUND = ['','ميت','ميتين','تلتمية','ربعمية','خمسمية','ستمية','سبعمية','تمنمية','تسعمية'];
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
    var ip = m[1], fp = m[2], out;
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
  function convertDigits(t) {
    t = t.replace(/[٠-٩۰-۹]/g, function (d) { return String(AR_DIGITS[d]); });
    t = t.replace(/(?<![A-Za-z\d.,:])(\d{1,2}):([0-5]\d)(?![\d:A-Za-z])/g, function (m, h, mi) { var w = timeWords(h, mi); return w === null ? m : w; });
    return t.replace(/(?<![A-Za-z\d])(\d{1,3}(?:,\d{3})+(?!\d)(?:\.\d+)?|\d+(?:\.\d+)?)(?![A-Za-z])(\s*[%٪])?/g, function (m, num, pct) {
      var w = numToWords(num.replace(/,/g, ''));
      return pct ? w + ' في المية' : w;
    });
  }
  // ---- separated pronoun endings joined to the verb: "هاقول لك" -> "هقولك" (By svmovo). Pattern only, no word list.
  var PRON = 'لك|لي|له|لها|لهم|لنا|لكم|لكن|لهن'.replace('|لكن', '');
  // words that are not verbs and must not swallow the pronoun ("ده لك", "من لي", "الكتاب لك", "ما لك")
  var NO_JOIN = /^(في|من|على|الى|إلى|الي|عن|مع|ده|دي|دول|هذا|هذه|هذي|ذلك|تلك|او|أو|ثم|بس|لكن|ولكن|ان|إن|أن|انه|انها|لا|ما|مش|هو|هي|هم|انا|أنا|انت|أنت|احنا|نحن|كل|بين|عند|قبل|بعد|حتى|لما|لو|اذا|إذا|الا|إلا|ولا|يعني|كمان|اوي|جدا|ايه|ليه|فين|مين|ازاي|امتى|كام|زي|دلوقتي|فوق|تحت|طيب|هات|هاك)$/;
  var AR_L = '\\u0621-\\u064A';
  // Only a verb takes the attached pronoun (هقول لك -> هقولك). Anything else stays as written, so
  // «يشفع له» is never joined: the word before the pronoun must be a known verb stem, after stripping
  // the Egyptian prefixes (ه/ا/ي/ت/ن/ب) and the past endings.
  var VERB_STEMS = {};
  ('قول قال راح روح جيب جاب عمل حط وصل خد شوف شاف عرف قعد لبس بقى دي جري نام صحى قدر حب فتح قفل كتب قرا سمع باع دفع سيب مسك كل شرب ركب نزل طلع دخل خرج رجع بات لعب كسب خسر شرح فهم درس حضر سافر صرف غسل مسح نظف طبخ جهز رتب حجز خلي شايف جايب واخد حكي كلم ساعد جرب قابل شكر سلم سأل سال جاوب حسب ظبط ضبط ركز حس فكر استنى اتكلم اتحرك رايح نازل طالع داخل خارج قاعد واقف جالس ماشي').split(' ').forEach(function (w) { VERB_STEMS[normKey(w)] = 1; });
  var VERB_END = /(ت|تي|توا|تم|تن|نا|وا|ها|هم|هما|ه|اها)$/;
  function isVerbWord(w) {
    var x = normKey(String(w || '')).replace(/^[وف]/, '');
    if (!x) return false;
    var cand = [x];
    if (/^ه/.test(x)) cand.push(x.slice(1));
    if (/^(ا|ي|ت|ن|ب)/.test(x)) cand.push(x.slice(1));
    if (/^(بت|مب|ما)/.test(x)) cand.push(x.replace(/^(بت|مب|ما)/, ''));
    for (var i = 0; i < cand.length; i++) {
      var c = cand[i];
      if (VERB_STEMS[c]) return true;
      var base = c.replace(VERB_END, '');
      if (base !== c && VERB_STEMS[base]) return true;
      if (base !== c && VERB_STEMS[normKey(base).replace(/^(ا|ي|ت|ن|ب)/, '')]) return true;
    }
    return false;
  }
  var JOIN_RE = new RegExp('(^|[^' + AR_L + '])([' + AR_L + ']{2,})[ \\t]+(' + PRON + ')(?![' + AR_L + '])', 'g');
  function joinPronouns(t) {
    return t.replace(JOIN_RE, function (m, pre, w, p) {
      var k = normKey(w);
      var bm = /^([وف]?)بالنسب[ةه]$/.exec(k);
      if (bm) return pre + bm[1] + 'بالنسبا' + p;  // بالنسبة لي -> بالنسبالي
      if (NO_JOIN.test(w) || NO_JOIN.test(k) || NO_JOIN.test(k.replace(/^[وف]/, '')) || /^(ال|وال|بال|لل|فال)/.test(k) || /[ةىشه]$/.test(w) || isNumKey(k)) return m;   // a word ending in ه already carries a pronoun (معاه لها stays)
      if (!isVerbWord(w)) return m;   // not a verb, so no pronoun to attach: «يشفع له» stays as it is
      if (/^[وف]?ها.{3,}/.test(w) && !/^[وف]?هات$/.test(w)) w = w.replace(/^([وف]?)ها/, '$1ه');   // colloquial future: هاقول -> هقول
      if (p === 'له' && /^[وف]?[\u0621-\u064A]{2,}اها$/.test(w)) w = w.slice(0, -3) + 'ها';   // participle + her + له: جايباها له -> جايبهاله
      if (/^[\u0621-\u064A]{3,}وا$/.test(w)) w = w.slice(0, -1);        // قالوا لي -> قالولي
      // after a long vowel + ل (قال, قول) the two ل merge into one: هقول لك -> هقولك; otherwise plain join: جاب لك -> جابلك
      if (/\u0644$/.test(w)) p = p.slice(1);   // word ends in ل: قال/قول and also فيوصل/أعمل -> one ل only
      return pre + w + p;
    });
  }
  // ---- feminine word ending in ة + separate له / لها joined into one word: رايحة لها -> رايحالها (By svmovo, Dec 5)
  // The ة becomes ا and the pronoun keeps its ل. Only له and لها are applied, which is what he asked for.
  var PART_PRON = 'لها|له|لي';
  var PART_NOUN = {}; 'حاجة حاجه كلمة كلمه ورقة ورقه شنطة شنطه فكرة فكره شقة شقه قصة قصه غرفة غرفه مدرسة مدرسه سيارة عربية نقطة نكتة'.split(' ').forEach(function (w) { PART_NOUN[w] = 1; });
  var PART_RE = new RegExp('(^|[^' + AR_L + '])([' + AR_L + ']{2,})\u0629[ \\t]+(' + PART_PRON + ')(?![' + AR_L + '])', 'g');
  function joinParticiple(t) {
    return t.replace(PART_RE, function (m, pre, stem, p) {
      var k = normKey(stem + '\u0629');
      if (PART_NOUN[k] || PART_NOUN[normKey(stem + '\u0647')]) return m;          // common nouns, not participles
      if (/^(ال|وال|بال|لل|فال|كال)/.test(k) || NO_JOIN.test(stem) || NO_JOIN.test(k)) return m;  // definite nouns and function words stay
      return pre + stem + '\u0627' + p;
    });
  }
  // ---- Sameh's Dec 13 pairs, first word becomes the second (By svmovo)
  // 1) ها + present verb -> ه + verb: هابقى -> هبقى, هاخرج -> هخرج
  var HA_NOUN = /^(هات|هاتف|هاتفية|هانم|هامة|هام|هامش|هامشية|هائل|هائلة|هالك|هالكة|هارب|هاربة|هاجر|هاجس|هاوي|هاوية|هابط|هابطة|هايل|هايف|هايفة|هادي|هادية|هايج|هايجة|هاك|هاكر|هاند|هاي|هال|هالوين|هايت)$/;
  var HA_RE = new RegExp('(^|[^' + AR_L + '])([وف]?)(ها)([' + AR_L + ']{2,5})(?![' + AR_L + '])', 'g');
  function joinFuture(t) {
    return t.replace(HA_RE, function (m, pre, wf, ha, stem) {
      var w = ha + stem;
      if (HA_NOUN.test(w)) return m;
      if (/(ة|ه|ات|ان|ين|ون)$/.test(stem)) return m;
      return pre + wf + 'ه' + stem;
    });
  }
  // 2) مب + ا + verb + ش -> مب + verb + ش: مباعرفش -> مبعرفش, مبافهمش -> مبفهمش
  var MUB_RE = new RegExp('(^|[^' + AR_L + '])([وف]?مب)([أإ]?ا)((?:[' + AR_L + ']){2,})ش(?![' + AR_L + '])', 'g');
  function joinMub(t) {
    return t.replace(MUB_RE, function (m, pre, mub, alef, stem) { return pre + mub + stem + 'ش'; });
  }
  // 3) hollow verbs written short: قلت -> قولت, رحت -> روحت (with their endings)
  var HOLLOW = { 'قلت': 'قولت', 'قلتي': 'قولتي', 'قلنا': 'قولنا', 'قلتوا': 'قولتوا', 'قلتم': 'قولتم', 'قلتن': 'قولتن', 'قلتها': 'قولتها', 'قلته': 'قولته', 'قلتهم': 'قولتهم', 'قلتهن': 'قولتهن',
                 'شفت': 'شوفت', 'شفتي': 'شوفتي', 'شفنا': 'شوفنا', 'شفتوا': 'شوفتوا', 'شفتم': 'شوفتم', 'شفتن': 'شوفتن',
                 'رحت': 'روحت', 'رحتي': 'روحتي', 'رحنا': 'روحنا', 'رحتوا': 'روحتوا', 'رحتم': 'روحتم', 'رحتن': 'روحتن', 'رحتلها': 'روحتلها', 'رحتلهم': 'روحتلهم' };
  var HOLLOW_WORD = new RegExp('(^|[^' + AR_L + '])([' + AR_L + ']{2,6})(?![' + AR_L + '])', 'g');
  function fixHollow(t) {
    return t.replace(HOLLOW_WORD, function (m, pre, w) {
      var v = HOLLOW[w];
      if (v) return pre + v;
      var pfx = /^([وف])/.exec(w);
      if (pfx && HOLLOW[w.slice(1)]) return pre + pfx[1] + HOLLOW[w.slice(1)];
      return m;
    });
  }
  // 4) حوالي -> حواليا only when no word follows it (قعدوا حوالي -> قعدوا حواليا; حوالي الساعة stays)
  var HAWALI_RE = new RegExp('(^|[^' + AR_L + '])حوالي(?![ \t]*[' + AR_L + '])', 'g');
  function fixHawali(t) { return t.replace(HAWALI_RE, function (m, pre) { return pre + 'حواليا'; }); }
  // 5) هم -> هما when it stands alone (By svmovo, Dec 17)
  var HOM_RE = new RegExp('(^|[ \t])هم(?![' + AR_L + '])', 'g');
  function fixHom(t) { return t.replace(HOM_RE, function (m, pre) { return pre + 'هما'; }); }

  // ---- negation: ما + verb + ش joined as م (ما عملتش -> معملتش). Tashkeel on short hollow verbs decides the vowel letter (By svmovo)
  var AR1 = '[\u0621-\u064A]', MK = '[\u064B-\u0652\u0670]*';
  var NEG_RE = new RegExp('(^|[^\u0621-\u064A])([\u0648\u0641]?)\u0645' + MK + '\u0627' + MK + '[ \\t]+((?:' + AR1 + MK + '){2,}\u0634' + MK + ')(?![\u0621-\u064A])', 'g');
  var HOLLOW_RE = new RegExp('^(' + AR1 + ')([\u064F\u0650])[\u064E\u064F\u0650\u0651\u0652]*(' + AR1 + ')' + MK + '((?:\u062A|\u0646\u0627|\u062A\u064A|\u062A\u0648|\u062A\u0648\u0627)?)' + MK + '\u0634' + MK + '$');
  var KAN = { 'كان': 'كن', 'كانت': 'كنت', 'كانوا': 'كنوا', 'كنت': 'كنت', 'كنتوا': 'كنتوا' };
  var KAN_RE = new RegExp('(^|[^\u0621-\u064A])([\u0648\u0641]?)\u0645' + MK + '\u0627' + MK + '[ \t]+(' + Object.keys(KAN).map(function (w) { return w.split('').join(MK); }).join('|') + ')(?![\u0621-\u064A])', 'g');
  function joinKan(t) {
    return t.replace(KAN_RE, function (m, pre, wf, w) {
      var k = w.replace(/[\u064B-\u0652\u0670]/g, '');
      return pre + wf + '\u0645' + (KAN[k] || k);
    });
  }
  function joinNegation(t) {
    return t.replace(NEG_RE, function (m, pre, wf, w) {
      w = w.replace(/^[\u0623\u0625\u0622][\u064B-\u0652\u0670]*/, '');   // alef after ما drops when it joins: ما أروحهاش -> مروحهاش (By svmovo, Dec 6)
      if (/^\u0643\u0627\u0646/.test(w)) w = '\u0643\u0646' + w.slice(3);   // كان family: ما كانش -> مكنش (By svmovo, Dec 6)
      var h = HOLLOW_RE.exec(w);
      if (h && h[0].charAt(2) !== '\u0652') {
        // damma -> و, kasra -> ي (only for C+vowel+C+suffix+ش shapes, e.g. رُحتش, جِبتش); skip if the vowel letter is already there
        var vowel = h[2] === '\u064F' ? '\u0648' : '\u064A';
        if (h[3] !== vowel && h[1] !== vowel) w = h[1] + vowel + h[3] + h[4] + '\u0634';
      }
      return pre + wf + '\u0645' + w;
    });
  }
  // ---- first person present: با/بأ + verb -> ب + verb (باقول -> بقول). Conservative: no nouns/names list below, no ال, no noun endings.
  var BA_NOUN = /^(باب|بابا|بارد|باكر|باقي|باص|بار|بانك|بالغ|بازار|بادي|باريس|باسم|باسل|بالون|بايظ|بابور|بات|باي|باشا|باطل|باهت|باهر|بارع|بائع|بائس|بالفعل|بأس|بأي|بأن|بأكمله|بأكملها|بادرة|باهظ|بالله|باحث|باحثة|بازل|باذنجان|بامية|باميه|بانيو|باتشوالي|بايك|بايب|باند|باسبور|باستا|باسورد|بانر|بادج|باركينج|بارتي|باردة|بارزة|بابل|بابك|بأول|باول|بأسلوب|باسلوب)$/;
  var BA_RE = new RegExp('(^|[^' + AR_L + '])([\u0648\u0641]?)(\u0628[\u0627\u0623])([' + AR_L + ']{2,5})(?![' + AR_L + '])', 'g');
  function joinFirstPerson(t) {
    return t.replace(BA_RE, function (m, pre, wf, ba, stem) {
      var w = ba + stem;
      if (BA_NOUN.test(w) || /^(ست|نت|خت|مت|حت|جت)/.test(stem)) return m;
      if (/^ل/.test(stem) && !/^ل(بس|عب|حق|مس|ف|م)/.test(stem)) return m;
      if (/(ة|ه|ات|ان|ين|ون)$/.test(stem)) return m;
      if (/ى$/.test(stem) && stem !== 'بقى') return m;
      return pre + wf + '\u0628' + stem;
    });
  }
  // ---- with a joined pronoun: با + present verb + ه/ها/هم -> ب + verb + pronoun (باقوله -> بقوله). Whitelisted verbs only, so nouns like باقيه stay.
  var BA_PRON_VERB = /^(قول|عمل|خد|جيب|شوف|روح|عرف|حب|حسب|فهم|كتب|قرا|سمع|كلم|سلم|بيع|جاب|دفع|قعد|نام|فطر|شرح|ظبط|صور|سال|طلب|كسب|لعب|فتح|قفل|مسك|سيب|ضرب|شرب|اكل|نزل|طلع|رجع|وصل|بعت|جبت|هزر|ركز|ساعد|كمل|حاول|جرب|قص|بني)$/;
  var BA_PRON_RE = new RegExp('(^|[^' + AR_L + '])([\u0648\u0641]?)(\u0628[\u0627\u0623])([' + AR_L + ']{2,4}?)(\u0647\u0627|\u0647\u0645|\u0647)(?![' + AR_L + '])', 'g');
  function joinFirstPersonPron(t) {
    return t.replace(BA_PRON_RE, function (m, pre, wf, ba, stem, pron) {
      var k = normKey(stem);
      if (!BA_PRON_VERB.test(k)) return m;
      return pre + wf + '\u0628' + stem + pron;
    });
  }
  // ---- tashkeel is stripped; fathatan (tanween) is kept only on common words normally written with it (By svmovo, Dec 6)
  var TW_KEEP = {}; 'شكرا جدا ايضا اصلا مثلا فعلا دايما طبعا غالبا عموما يوميا خصوصا اساسا ابدا تماما'.split(' ').forEach(function (w) { TW_KEEP[w] = 1; });
  function stripMarksWord(w) {
    var plain = w.replace(/[\u064B-\u065F\u0670\u0640]/g, '');
    if (w.indexOf('\u064B') < 0 || plain.charAt(plain.length - 1) !== '\u0627') return plain;
    var k = normKey(plain).replace(/[أإآٱ]/g, 'ا'), k2 = k.replace(/^[وفب]/, '');
    if (TW_KEEP[k] || TW_KEEP[k2]) return plain.slice(0, -1) + '\u064B\u0627';
    return plain;
  }

  // ---- English words the machine writes in Arabic go back to English (By svmovo, Dec 17)
  var EN = {
    'سوشيال ميديا': 'social media',
    'ديلي روتين': 'daily routine',
    'بلاي ستيشن': 'PlayStation',
    'فيديو كول': 'video call',
    'باي ذا وي': 'by the way',
    'بلايستيشن': 'PlayStation',
    'اوريجينال': 'original',
    'ويب سايت': 'website',
    'سكين كير': 'skincare',
    'انستجرام': 'Instagram',
    'انستقرام': 'Instagram',
    'لينكد ان': 'LinkedIn',
    'ابليكيشن': 'app',
    'اكتشوالي': 'actually',
    'ويك اند': 'weekend',
    'واتس اب': 'WhatsApp',
    'تيك توك': 'TikTok',
    'ايفون': 'iPhone', 'أيفون': 'iPhone', 'إيفون': 'iPhone', 'سامسونج': 'Samsung', 'سامسونغ': 'Samsung',
    'ترند': 'trend',
    'إنستجرام': 'Instagram', 'أنستجرام': 'Instagram', 'إنستقرام': 'Instagram', 'أنستقرام': 'Instagram',
    'فيس بوك': 'Facebook',
    'تليجرام': 'Telegram',
    'تليقرام': 'Telegram',
    'نتفليكس': 'Netflix',
    'اونلاين': 'online',
    'بودكاست': 'podcast',
    'مورنينج': 'morning',
    'ديدلاين': 'deadline',
    'انترفيو': 'interview',
    'اوفلاين': 'offline',
    'باسوورد': 'password',
    'ميدتيرم': 'midterm',
    'اسايمنت': 'assignment',
    'ليترالي': 'literally',
    'اولريدي': 'already',
    'ميك اب': 'makeup',
    'اتش ار': 'HR',
    'ايه اي': 'AI',
    'واتساب': 'WhatsApp',
    'فيسبوك': 'Facebook',
    'ماسنجر': 'Messenger',
    'يوتيوب': 'YouTube',
    'شوبينج': 'shopping',
    'كاجوال': 'casual',
    'كلاسيك': 'classic',
    'فورمال': 'formal',
    'لابتوب': 'laptop',
    'ميوزيك': 'music',
    'ميتينج': 'meeting',
    'بروجكت': 'project',
    'كلاينت': 'client',
    'فيدباك': 'feedback',
    'اكاونت': 'account',
    'باسورد': 'password',
    'اوتفيت': 'outfit',
    'دليفري': 'delivery',
    'لوكيشن': 'location',
    'باركنج': 'parking',
    'نورمال': 'normal',
    'سي في': 'CV',
    'تويتر': 'Twitter',
    'جيميل': 'Gmail',
    'درايف': 'Drive',
    'اوكيه': 'okay',
    'اوكей': 'okay',
    'تريند': 'trend',
    'سكرول': 'scroll',
    'روتين': 'routine',
    'فاينل': 'final',
    'سيستم': 'system',
    'ابديت': 'update',
    'كومنت': 'comment',
    'ستوري': 'story',
    'فيديو': 'video',
    'ايميل': 'email',
    'ستريس': 'stress',
    'فايبس': 'vibes',
    'ستايل': 'style',
    'براند': 'brand',
    'مينيو': 'menu',
    'اوردر': 'order',
    'انيوي': 'anyway',
    'اوبشن': 'option',
    'سيرفر': 'server',
    'كلاود': 'cloud',
    'ميتنج': 'meeting',
    'جوجل': 'Google',
    'تيمز': 'Teams',
    'اوكي': 'okay',
    'كورس': 'course',
    'تاسك': 'task',
    'لينك': 'link',
    'بوست': 'post',
    'لايك': 'like',
    'فولو': 'follow',
    'ريلز': 'reels',
    'لايف': 'live',
    'جروب': 'group',
    'ميسج': 'message',
    'دايت': 'diet',
    'كويز': 'quiz',
    'ليفل': 'level',
    'بلان': 'plan',
    'فوكس': 'focus',
    'داتا': 'data',
    'زوم': 'Zoom',
    'جيم': 'gym',
    'تيم': 'team',
    'شير': 'share',
    'شات': 'chat',
    'مود': 'mood'
  };
  var EN_KEYS = Object.keys(EN).sort(function (a, b) { return b.length - a.length; });
  function convertEnglish(t) {
    for (var i = 0; i < EN_KEYS.length; i++) {
      var k = EN_KEYS[i];
      var re = new RegExp('(^|[^' + AR_L + '])((?:[وف]?ال)|[وف])?' + k + '(?![' + AR_L + '])', 'g');
      t = t.replace(re, function (m, pre, pfx) {
        var out = pre;
        if (pfx) {
          if (/ال$/.test(pfx)) { var w = pfx.slice(0, -2); out += w ? w + ' ' : ''; }
          else out += pfx;
        }
        return out + EN[k];
      });
    }
    return t;
  }
  function fixText(input, opts) {
    var t = String(input == null ? '' : input);
    t = t.replace(/\r\n?/g, '\n');
    t = t.replace(/[\u00a0\u1680\u2000-\u200a\u202f\u205f\u3000]/g, ' ').replace(/[\u200b-\u200f\u202a-\u202e\u2060\ufeff]/g, '');  // odd spaces and invisible marks
    var tags = [];
    t = t.replace(/\[[^\]\[\n]{1,40}\]|\{[^{}\n]{1,60}\}/g, function (m) { tags.push(m); return 'ZQTAG' + (tags.length - 1) + 'ZQ'; });

    // ميّة (with shadda) is water -> مياه; runs before the number words, which would drop the shadda (By svmovo, Dec 6)
    var MK0 = '[\u064B-\u0650\u0652\u0670]*';
    t = t.replace(new RegExp('م' + MK0 + 'ي' + MK0 + '\u0651' + MK0 + '[ةه]', 'g'), 'مياه');
    // مئة / مائة -> مية, also behind ال / بال / وال (By svmovo, Dec 17)
    var MIAA = new RegExp('(^|[^' + AR_L + '])([وفبك]?ال)م[\u064B-\u0652]*[\u0627]?[\u064B-\u0652]*[\u0626][\u064B-\u0652]*[\u0629](?![' + AR_L + '])', 'g');
    t = t.replace(MIAA, function (m, pre, pfx) { return pre + pfx + 'مية'; });
    t = convertDigits(t);
    t = convertNumberWords(t);
    // 1) comma after an "آآآ" filler is removed (the filler stays)
    t = t.replace(/(آ+)[ \t]*[،,]/g, '$1');
    // 2) dashes / hyphens are removed
    t = t.replace(/[ \t]*[-\u2013\u2014\u2010\u2011][ \t]*/g, ' ');
    // 3a) برضه / برضو -> بردو (By svmovo, Dec 6)
    t = t.replace(/برضه|برضو/g, 'بردو');
    // 3) بالضبط -> بالظبط
    t = t.replace(/بالضبط/g, 'بالظبط');
    // 4) والَّا -> ولا (with any diacritics)
    t = t.replace(new RegExp('و' + MARKS + 'ا' + MARKS + 'ل' + MARKS + 'ا', 'g'), function (m) {
      return /[\u064B-\u0652\u0670]/.test(m) ? 'ولا' : m;
    });
    // 5) feminine kasra at the end of a word becomes ya (انتِ -> انتي)
    t = t.replace(/([\u0621-\u064A])[\u064E\u064F\u0651\u0652]*\u0650[\u064E\u064F\u0651\u0652]*(?![\u0621-\u064A\u064B-\u0652])/g, '$1ي');
    // 5z) ميّة (with shadda) is water -> مياه; bare مية counts as hundred -> ميت only next to a currency, ألف or في المية (By svmovo, Dec 6)
    t = t.replace(new RegExp('(^|[^\u0621-\u064A])م' + MARKS + 'ي' + MARKS + 'ة(?=[ \t]+(?:جنيه|جنيها|دولار|ريال|يورو|درهم|دينار|قرش|الف|ألف|في المية|في المائة|بالمية))', 'g'), function (m, pre) { return pre + 'ميت'; });
    // 5a) negation ما + verb + ش (needs tashkeel, so before it is removed)
    t = joinKan(t);
    t = joinNegation(t);
    // 5b) remove tashkeel (fatha, damma, kasra, tanwin, shadda, sukun, dagger alif, small marks) and tatweel
    t = t.replace(/[\u0621-\u064A\u064B-\u065F\u0670\u0640]+/g, stripMarksWord);
    // 5c) hamza: letters are kept unless HAMZA_MODE is 'strip' (the filler آ is never touched)
    if (((opts && opts.hamza) || HAMZA_MODE) === 'strip') {
      t = t.replace(/[أإٱ]/g, 'ا').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ء/g, '');
    }

    // 5d) separated pronoun endings are joined to the word before them
    t = joinFirstPersonPron(t);
    t = joinFirstPerson(t);
    t = joinFuture(t);
    t = joinMub(t);
    t = fixHollow(t);
    t = fixHawali(t);
    t = fixHom(t);
    t = convertEnglish(t);
    t = joinParticiple(t);
    t = joinPronouns(t);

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

  // ---- whole-word matching shared by the replace box, Fix All, the rules and PII (By svmovo, Dec 20)
  // A hit must be a whole word: Arabic letters, digits, Latin letters/digits and _ count as word
  // characters. The attached prefixes (ال، وال، بال، كال، فال، لل، و، ف) count as a boundary, so
  // «الدوة» matches «دوة» while «عمودية» cannot. Tashkeel is ignored while matching but the real
  // characters are what get edited.
  function pwtIsW(ch) { return !!ch && /[\u0621-\u064A\u0660-\u0669A-Za-z0-9_]/.test(ch); }
  // longest first, so «وبالدوة» walks back بال then و and still counts as a whole word
  var PWT_PRE = ['\u0648\u0627\u0644', '\u0628\u0627\u0644', '\u0643\u0627\u0644', '\u0641\u0627\u0644', '\u0627\u0644', '\u0644\u0644', '\u0648', '\u0641'];
  function pwtBoundaryBefore(v, p) {
    // walk back over the attached prefixes: «الدوة», «وبالدوة», «فاللجنة» are still whole words
    var i = p;
    for (var guard = 0; guard < 4; guard++) {
      if (!pwtIsW(v.charAt(i - 1))) return true;
      var moved = false;
      for (var k = 0; k < PWT_PRE.length; k++) {
        var pre = PWT_PRE[k];
        if (i >= pre.length && v.slice(i - pre.length, i) === pre) { i -= pre.length; moved = true; break; }
      }
      if (!moved) return false;
    }
    return false;
  }
  function pwtStripMarks(s) {
    var out = '', map = [];
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (/[\u064B-\u0652\u0670\u0640]/.test(ch)) continue;
      out += ch; map.push(i);
    }
    map.push(s.length);
    return { s: out, map: map };
  }
  function pwtWordHits(text, word) {
    var t = String(text == null ? '' : text), f = String(word == null ? '' : word), hits = [];
    if (!f) return hits;
    var st = pwtStripMarks(t), sf = pwtStripMarks(f).s;
    if (!sf) return hits;
    var p = 0;
    while ((p = st.s.indexOf(sf, p)) >= 0) {
      var a = st.map[p], b = st.map[p + sf.length];
      if (b == null) b = t.length;
      if (pwtBoundaryBefore(st.s, p) && !pwtIsW(st.s.charAt(p + sf.length))) hits.push([a, b]);
      p += sf.length;
    }
    return hits;
  }
  function pwtReplaceWord(text, from, to, inside) {
    var t = String(text == null ? '' : text), f = String(from == null ? '' : from), rep = String(to == null ? '' : to);
    if (!f) return { text: t, n: 0 };
    if (inside) { var parts = t.split(f); return { text: parts.join(rep), n: parts.length - 1 }; }
    var hits = pwtWordHits(t, f);
    if (!hits.length) return { text: t, n: 0 };
    var out = t;
    for (var i = hits.length - 1; i >= 0; i--) out = out.slice(0, hits[i][0]) + rep + out.slice(hits[i][1]);
    return { text: out, n: hits.length };
  }
  root.pwtReplaceWord = pwtReplaceWord;
  root.pwtWordHits = pwtWordHits;
  root.fixText = fixText;
  if (typeof module !== 'undefined') module.exports = { fixText: fixText, pwtReplaceWord: pwtReplaceWord, pwtWordHits: pwtWordHits };
})(typeof window !== 'undefined' ? window : globalThis);
