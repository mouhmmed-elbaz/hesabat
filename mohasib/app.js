/* حاسبات المحاسب — حسابات وأرقام مصرية */
(function () {
  "use strict";

  /* ================= الأرقام ================= */
  var AR = '٠١٢٣٤٥٦٧٨٩';
  var arabic = true;

  function num(v) {
    if (v === null || v === undefined) return 0;
    var s = String(v).trim()
      .replace(/[٠-٩]/g, function (c) { return String(AR.indexOf(c)); })
      .replace(/[۰-۹]/g, function (c) { return String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c)); })
      .replace(/[٬,\s]/g, '').replace(/٫/g, '.').replace(/[^\d.\-]/g, '');
    var n = parseFloat(s);
    return isFinite(n) ? n : 0;
  }
  function fmt(n, dec) {
    if (dec === undefined) dec = 2;
    if (!isFinite(n)) return '—';
    var neg = n < 0;
    var s = Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
    if (arabic) s = s.replace(/,/g, '٬').replace(/\./g, '٫').replace(/[0-9]/g, function (d) { return AR[+d]; });
    return (neg ? '−' : '') + s;
  }
  function egp(n, dec) { return fmt(n, dec === undefined ? 2 : dec) + ' ج.م'; }
  function pc(n, dec) {
    if (dec === undefined) dec = Math.abs(n - Math.round(n)) < 1e-9 ? 0 : (Math.abs(n * 10 - Math.round(n * 10)) < 1e-9 ? 1 : 2);
    return fmt(n, dec) + '٪';
  }

  /* ================= ضريبة كسب العمل ================= */
  var BRACKETS = [[40000, 0], [55000, .10], [70000, .15], [200000, .20], [400000, .225], [1200000, .25], [Infinity, .275]];
  var COLUMNS = [
    { limit: 600000, bands: [[40000, 0], [55000, .10], [70000, .15], [200000, .20], [400000, .225], [Infinity, .25]] },
    { limit: 700000, bands: [[55000, .10], [70000, .15], [200000, .20], [400000, .225], [Infinity, .25]] },
    { limit: 800000, bands: [[70000, .15], [200000, .20], [400000, .225], [Infinity, .25]] },
    { limit: 900000, bands: [[200000, .20], [400000, .225], [Infinity, .25]] },
    { limit: 1200000, bands: [[400000, .225], [Infinity, .25]] },
    { limit: Infinity, bands: [[1200000, .25], [Infinity, .275]] }
  ];
  var EXEMPT = 20000;
  var INS = { '2026': { rate: .11, min: 2700, max: 16700 }, '2027': { rate: .115, min: 3200, max: 19300 } };

  function bandsTax(base, bands) {
    var tax = 0, prev = 0, rows = [];
    for (var i = 0; i < bands.length; i++) {
      if (base <= prev) break;
      var up = bands[i][0], rate = bands[i][1];
      var amount = Math.min(base, up) - prev, t = amount * rate;
      tax += t;
      rows.push({ from: prev, to: Math.min(base, up), rate: rate, amount: amount, tax: t });
      prev = up;
      if (base <= up) break;
    }
    return { tax: tax, rows: rows };
  }
  function columnIndex(base) {
    var i = 0;
    while (i < COLUMNS.length - 1 && base > COLUMNS[i].limit) i++;
    return i;
  }
  function taxOn(base) {
    base = Math.max(0, base);
    var rounded = Math.floor(base / 10) * 10;
    var prog = bandsTax(rounded, BRACKETS);
    var col = columnIndex(rounded);
    var colTax = col > 0 ? bandsTax(rounded, COLUMNS[col].bands).tax : null;
    return { base: rounded, rows: prog.rows, tax: prog.tax, col: col, colTax: colTax };
  }

  /* ================= الحاسبات ================= */
  var CALCS = [];

  /* ---- ١ المرتب ---- */
  CALCS.push({
    id: 'salary', nav: 'المرتب', icon: '=',
    h1: 'حاسبة المرتب والضريبة',
    lede: 'من الرقم الإجمالي للصافي: تأمينات، إعفاء شخصي، وبعدها شرائح ضريبة كسب العمل.',
    intro: 'بتخصم حصة العامل في التأمينات من أجر الاشتراك، بعدها الإعفاء الشخصي ٢٠٬٠٠٠ جنيه، وبعدها تطبّق شرائح المادة ٨ على الوعاء السنوي. استخدمها قبل ما تتفق على راتب، أو لما تراجع شيت مرتبات وتشك في الصافي.',
    fields: [
      { k: 'gross', label: 'الراتب الإجمالي الشهري', unit: 'ج.م', v: 15000 },
      { k: 'excluded', label: 'بدلات مستثناة من أجر الاشتراك', unit: 'ج.م', v: 0, hint: 'اللي بيطلعه القانون من أجر الاشتراك. لو مش متأكد سيبها صفر.' },
      { k: 'texempt', label: 'مبالغ معفاة من الضريبة شهريًا', unit: 'ج.م', v: 0, hint: 'زي أقساط تأمين على الحياة أو تأمين صحي خاص (المادة ١٣).' },
      { k: 'year', type: 'select', label: 'سنة الحساب', v: '2027', options: [['2027', '٢٠٢٧ — تأمينات ١١٫٥٪'], ['2026', '٢٠٢٦ — تأمينات ١١٪']], hint: '٢٠٢٧ (الحالي): أجر الاشتراك ٣٬٢٠٠–١٩٬٣٠٠ · ٢٠٢٦ (للمراجعات القديمة): ٢٬٧٠٠–١٦٬٧٠٠.' },
      { k: 'insured', type: 'toggle', label: 'عليه تأمينات', v: true }
    ],
    compute: function (f) {
      var cfg = INS[f.year] || INS['2027'];
      var contrib = f.insured ? Math.min(Math.max(f.gross - f.excluded, cfg.min), cfg.max) : 0;
      var insurance = contrib * cfg.rate;
      var annual = f.gross * 12;
      var baseRaw = Math.max(0, annual - insurance * 12 - f.texempt * 12 - EXEMPT);
      var t = taxOn(baseRaw);
      var taxMonthly = Math.round((t.tax / 12) * 100) / 100;
      return {
        cfg: cfg, contrib: contrib, insurance: insurance, annual: annual, baseRaw: baseRaw, t: t,
        taxMonthly: taxMonthly, taxAnnual: t.tax, net: Math.round((f.gross - insurance - taxMonthly) * 100) / 100,
        clampLow: f.insured && (f.gross - f.excluded) < cfg.min,
        clampHigh: f.insured && (f.gross - f.excluded) > cfg.max,
        effective: f.gross > 0 ? (insurance + taxMonthly) / f.gross * 100 : 0
      };
    },
    big: function (r) { return { label: 'صافي المرتب الشهري', value: r.net, unit: 'ج.م' }; },
    rows: function (r, f) {
      var out = [
        ['الراتب الإجمالي', egp(f.gross)],
        ['أجر الاشتراك التأميني', egp(r.contrib)],
        ['تأمينات العامل ' + pc(r.cfg.rate * 100), '− ' + egp(r.insurance), 'neg'],
        ['الوعاء السنوي بعد التأمينات والإعفاء', egp(r.t.base)],
        ['ضريبة كسب العمل السنوية', egp(r.t.tax)],
        ['ضريبة كسب العمل الشهرية', '− ' + egp(r.taxMonthly), 'neg'],
        ['نسبة الاستقطاع من الإجمالي', pc(r.effective)],
        ['الصافي السنوي', egp(r.net * 12), 'total']
      ];
      return out;
    },
    extra: function (r, f) {
      var h = '';
      if (r.clampLow) h += '<div class="note"><b>الحد الأدنى:</b> أجر الاشتراك أقل من ' + egp(r.cfg.min) + '، فالتأمينات اتحسبت على الحد الأدنى زي ما القانون بيلزم.</div>';
      if (r.clampHigh) h += '<div class="note"><b>الحد الأقصى:</b> الأجر فوق ' + egp(r.cfg.max) + '، فالتأمينات اتحسبت على الحد الأقصى بس.</div>';
      if (!f.insured) h += '<div class="note">الحساب من غير تأمينات: الوعاء = الإجمالي − الإعفاء الشخصي.</div>';
      if (r.t.col > 0) h += '<div class="note"><b>الوعاء تعدّى ٦٠٠٬٠٠٠ جنيه.</b> جدول المادة ٨ أعمدة، وعلى قراءة الأعمدة الضريبة السنوية ' + egp(r.t.colTax) + ' بدل ' + egp(r.t.tax) + ' بالتدرّج. الحاسبة بتعرض التدرّج وراجع القراءة دي مع محاسبك.</div>';
      h += '<p class="tiny">الوعاء اتقرّب لأقرب ١٠ جنيه أقل (نص المادة ٨). الإعفاء الشخصي ٢٠٬٠٠٠ جنيه (المادة ١٣).</p>';
      h += '<details><summary>تفصيل الشرائح</summary><div class="table-scroll"><table><thead><tr><th>الشريحة السنوية</th><th>النسبة</th><th>المبلغ الخاضع</th><th>الضريبة</th></tr></thead><tbody>' +
        r.t.rows.map(function (x) {
          var lbl = x.to === Infinity ? 'أكثر من ' + fmt(x.from, 0) : 'حتى ' + fmt(x.to, 0);
          return '<tr><td>' + lbl + '</td><td class="n">' + pc(x.rate * 100) + '</td><td class="n">' + fmt(x.amount, 0) + '</td><td class="n">' + fmt(x.tax, 2) + '</td></tr>';
        }).join('') +
        '<tr class="hl"><td>الإجمالي</td><td></td><td class="n">' + fmt(r.t.base, 0) + '</td><td class="n">' + fmt(r.t.tax, 2) + '</td></tr></tbody></table></div></details>';
      return h;
    },
    sources: '<li>شرائح ضريبة كسب العمل والإعفاء الشخصي: قانون الضريبة على الدخل ٩١ لسنة ٢٠٠٥، المادتان ٨ و١٣ كما استبدلهما <b>القانون ٧ لسنة ٢٠٢٤</b> (الجريدة الرسمية ٢١ فبراير ٢٠٢٤). القانون ١٥١ لسنة ٢٠٢٦ ما لمسش المادتين.</li>' +
      '<li>التأمينات: قانون ١٤٨ لسنة ٢٠١٩، وحصة العامل ١١٪. حدود أجر الاشتراك ٢٠٢٦ (٢٬٧٠٠–١٦٬٧٠٠) من إعلان الهيئة القومية للتأمين الاجتماعي ٣٠ نوفمبر ٢٠٢٥، وحدود ٢٠٢٧ (٣٬٢٠٠–١٩٬٣٠٠) وحصة ١١٫٥٪ من كتاب الهيئة ٢٩ نوفمبر ٢٠٢٦.</li>'
  });

  /* ---- ٢ الفاتورة ---- */
  CALCS.push({
    id: 'invoice', nav: 'الفاتورة', icon: '▤',
    h1: 'حاسبة الفاتورة الإلكترونية',
    lede: 'قيمة البنود + خصم وإضافات + ض.ق.م ← الإجمالي والصافي.',
    intro: 'بتحسب الوعاء الخاضع للضريبة بعد الخصم التجاري، وبعدها ض.ق.م والإجمالي المستحق. استخدمها لما تجهّز فاتورة أو تراجع فاتورة مورّد وتتأكد إن الضريبة اتحسبت على الوعاء الصح.',
    fields: [
      { k: 'sub', label: 'إجمالي البنود قبل الضريبة', unit: 'ج.م', v: 10000 },
      { k: 'add', label: 'إضافات خاضعة للضريبة (نقل، خدمة)', unit: 'ج.م', v: 0 },
      { k: 'disc', label: 'قيمة الخصم', unit: 'ج.م', v: 0 },
      { k: 'dtype', type: 'select', label: 'نوع الخصم', v: 'amt', options: [['amt', 'خصم بمبلغ'], ['pct', 'خصم بنسبة ٪']] },
      { k: 'when', type: 'select', label: 'توقيت الخصم', v: 'before', options: [['before', 'خصم تجاري — قبل الضريبة'], ['after', 'خصم نقدي — بعد الضريبة']], hint: 'التجاري بيقلّل الوعاء الخاضع. النقدي بيتخصم من الإجمالي بعد ما الضريبة تتحسب.' },
      { k: 'rate', type: 'select', label: 'نسبة ض.ق.م', v: '14', options: [['14', '١٤٪ — السعر العام'], ['5', '٥٪ — آلات وأجهزة طبية'], ['0', '٠٪ — معفى'], ['custom', 'نسبة تانية']] },
      { k: 'crate', label: 'النسبة المخصصة', unit: '٪', v: 0 }
    ],
    compute: function (f) {
      var rate = f.rate === 'custom' ? f.crate : num(f.rate);
      var disc = f.dtype === 'pct' ? f.sub * f.disc / 100 : f.disc;
      var base, vat, total;
      if (f.when === 'before') { base = Math.max(0, f.sub - disc) + f.add; vat = base * rate / 100; total = base + vat; }
      else { base = f.sub + f.add; vat = base * rate / 100; total = base + vat - disc; }
      return { rate: rate, disc: disc, base: base, vat: vat, total: total, before: f.when === 'before' };
    },
    big: function (r) { return { label: 'الإجمالي المستحق', value: r.total, unit: 'ج.م' }; },
    rows: function (r, f) {
      var out = [['إجمالي البنود', egp(f.sub)]];
      if (f.add > 0) out.push(['إضافات خاضعة للضريبة', egp(f.add)]);
      if (r.disc > 0) out.push(['الخصم' + (f.dtype === 'pct' ? ' (' + pc(f.disc) + ')' : ''), '− ' + egp(r.disc), 'neg']);
      out.push(['الوعاء الخاضع للضريبة', egp(r.base)]);
      out.push(['ضريبة القيمة المضافة ' + pc(r.rate), egp(r.vat)]);
      out.push(['الإجمالي المستحق', egp(r.total), 'total']);
      return out;
    },
    extra: function (r) {
      var h = '';
      if (!r.before) h += '<div class="note">الخصم نقدي بعد الضريبة: الضريبة اتحسبت على القيمة الأصلية، والخصم اتخصم من الإجمالي.</div>';
      h += '<p class="tiny">التقريب لخانتين عشريتين زي الفاتورة الإلكترونية. ضريبة الجدول والدمغة مش داخلة هنا.</p>';
      return h;
    },
    sources: '<li>السعر العام <b>١٤٪</b> والاستثناء <b>٥٪</b> للآلات والمعدات والأجهزة الطبية: المادة ٣ من قانون ضريبة القيمة المضافة ٦٧ لسنة ٢٠١٦ كما أعاد القانون ١٤٩ لسنة ٢٠٢٦ صياغتها (٢٨ يوليو ٢٠٢٦).</li><li>الخصم التجاري بيقلّل الوعاء؛ الخصم النقدي بيُعالج بعد الضريبة.</li>'
  });

  /* ---- ٣ التكلفة والتسعير ---- */
  CALCS.push({
    id: 'product', nav: 'التكلفة', icon: '⬢',
    h1: 'حاسبة تكلفة وتسعير المنتج',
    lede: 'من مكوّنات التكلفة للتكلفة الحقيقية للوحدة، وسعر بيع بنسبة ربح، ونقطة التعادل.',
    intro: 'بتحوّل مكوّنات التكلفة لتكلفة الوحدة الحقيقية (المتغيرة + نصيبها من الثابتة)، وبعدها لسعر بيع، ولمين نقطة التعادل. استخدمها قبل ما تحدّد سعر منتج، أو لما تحس إن المكسب مش ظاهر رغم إن البيع شغّال.',
    fields: [
      { k: 'mat', label: 'مواد خام للوحدة', unit: 'ج.م', v: 10 },
      { k: 'pack', label: 'تغليف للوحدة', unit: 'ج.م', v: 2 },
      { k: 'lab', label: 'مصنعية مباشرة للوحدة', unit: 'ج.م', v: 3 },
      { k: 'ovar', label: 'مصاريف متغيرة تانية للوحدة', unit: 'ج.م', v: 0 },
      { k: 'fix', label: 'مصاريف ثابتة شهرية', unit: 'ج.م', v: 30000, hint: 'إيجار، رواتب، كهربا…' },
      { k: 'units', label: 'الوحدات المنتجة شهريًا', unit: 'وحدة', v: 1000 },
      { k: 'profit', label: 'نسبة الربح المستهدفة', unit: '٪', v: 25 },
      { k: 'method', type: 'select', label: 'طريقة التسعير', v: 'margin', options: [['margin', 'هامش ربح على سعر البيع'], ['markup', 'إضافة على التكلفة (Markup)']], hint: '٢٠٪ هامش ≠ ٢٠٪ إضافة.' }
    ],
    compute: function (f) {
      var varUnit = f.mat + f.pack + f.lab + f.ovar;
      var fixedUnit = f.units > 0 ? f.fix / f.units : 0;
      var unitCost = varUnit + fixedUnit;
      var p = Math.max(0, f.profit) / 100;
      var invalid = false, price = 0;
      if (f.method === 'markup') price = unitCost * (1 + p);
      else { if (p >= 1) invalid = true; else price = unitCost / (1 - p); }
      var contribution = price - varUnit;
      var be = contribution > 0 ? f.fix / contribution : Infinity;
      return {
        varUnit: varUnit, fixedUnit: fixedUnit, unitCost: unitCost, price: price, invalid: invalid,
        profitUnit: price - unitCost, contribution: contribution, be: be, beRevenue: be * price,
        monthly: (price - unitCost) * f.units,
        marginPct: price > 0 ? (price - unitCost) / price * 100 : 0,
        markupPct: unitCost > 0 ? (price - unitCost) / unitCost * 100 : 0
      };
    },
    big: function (r) { return { label: 'سعر البيع المقترح للوحدة', value: r.invalid ? NaN : r.price, unit: 'ج.م' }; },
    rows: function (r, f) {
      if (r.invalid) return [['نسبة الربح', 'لازم تكون أقل من ١٠٠٪', 'neg']];
      return [
        ['التكلفة المتغيرة للوحدة', egp(r.varUnit)],
        ['نصيب الوحدة من الثابتة', egp(r.fixedUnit)],
        ['التكلفة الحقيقية للوحدة', egp(r.unitCost)],
        ['سعر البيع المقترح', egp(r.price), 'pos'],
        ['ربح الوحدة', egp(r.profitUnit), 'pos'],
        ['هامش المساهمة للوحدة', egp(r.contribution)],
        ['الهامش الفعلي على السعر', pc(r.marginPct)],
        ['يعادل إضافة على التكلفة', pc(r.markupPct)],
        ['نقطة التعادل', isFinite(r.be) ? fmt(Math.ceil(r.be), 0) + ' وحدة' : 'مفيش تعادل'],
        ['إيراد نقطة التعادل', isFinite(r.beRevenue) ? egp(r.beRevenue) : '—'],
        ['الربح المتوقع شهريًا عند ' + fmt(f.units, 0) + ' وحدة', egp(r.monthly), r.monthly >= 0 ? 'pos' : 'neg']
      ];
    },
    extra: function (r, f) {
      var h = '';
      if (r.invalid) h += '<div class="note"><b>الهامش لازم يقل عن ١٠٠٪.</b> لو عايز ربح ١٠٠٪ من التكلفة استخدم طريقة «إضافة على التكلفة».</div>';
      else if (r.contribution <= 0) h += '<div class="note"><b>السعر أقل من التكلفة المتغيرة</b> — كل وحدة بتزود الخسارة، ومفيش نقطة تعادل.</div>';
      else h += '<div class="note">عند ' + fmt(f.units, 0) + ' وحدة شهريًا بتغطي الثابتة عند ' + fmt(Math.ceil(r.be), 0) + ' وحدة، وبعدها كل وحدة بتضيف ' + egp(r.contribution) + '.</div>';
      h += '<div class="formula">الفرق بين الهامش والـ Markup: نسبة الربح (' + pc(f.profit) + ') بالطريقة المختارة طلّعت ' + egp(r.price) + '، يعني ' + pc(r.marginPct) + ' من السعر و' + pc(r.markupPct) + ' على التكلفة.</div>';
      return h;
    },
    sources: '<li>التسعير مش منصوص عليه في قانون؛ الأرقام كلها من مدخلاتك. المعادلات: التكلفة الحقيقية = المتغيرة + (الثابتة ÷ عدد الوحدات)، ونقطة التعادل = الثابتة ÷ (السعر − التكلفة المتغيرة).</li>'
  });

  /* ---- ٤ نهاية الخدمة ---- */
  CALCS.push({
    id: 'eos', nav: 'المكافأة', icon: '⚑',
    h1: 'حاسبة نهاية الخدمة والمكافأة',
    lede: 'مكافأة نهاية الخدمة على قانون العمل ١٤ لسنة ٢٠٢٥ حسب سبب إنهاء العلاقة.',
    intro: 'القانون ١٤ لسنة ٢٠٢٥ (ساري من ١ سبتمبر ٢٠٢٥) ألغى قانون ١٢ لسنة ٢٠٠٣، وحط المكافأة في ٣ مواد بمعدلات مختلفة: ١٥٤ لعقد محدد المدة ينهيه صاحب العمل، ٢٤١ للإنهاء الاقتصادي، ١٧٢ للعمل بعد الستين. اختار الحالة الأول.',
    fields: [
      { k: 'start', type: 'date', label: 'تاريخ بداية الخدمة', v: '2018-01-01' },
      { k: 'end', type: 'date', label: 'تاريخ نهاية الخدمة', v: '' },
      { k: 'wage', label: 'آخر أجر شهري شامل (أساسي + متغير)', unit: 'ج.م', v: 12000 },
      { k: 'leave', label: 'رصيد إجازات مستحق (اختياري)', unit: 'يوم', v: 0 },
      { k: 'case', type: 'select', label: 'سبب انتهاء العلاقة', v: 'econ', options: [
        ['econ', 'أسباب اقتصادية — إغلاق أو تقليص (م ٢٤١)'],
        ['fixed', 'إنهاء عقد محدد المدة من صاحب العمل (م ١٥٤)'],
        ['after60', 'عمل بعد الستين (م ١٧٢)'],
        ['resign', 'استقالة العامل (م ١٦٧)']] }
    ],
    compute: function (f) {
      var s = new Date(f.start + 'T00:00:00'), e = new Date(f.end + 'T00:00:00');
      if (!f.start || !f.end || isNaN(s.getTime()) || isNaN(e.getTime()) || e <= s) return null;
      var y = e.getFullYear() - s.getFullYear(), m = e.getMonth() - s.getMonth(), d = e.getDate() - s.getDate();
      if (d < 0) { m -= 1; d += new Date(e.getFullYear(), e.getMonth(), 0).getDate(); }
      if (m < 0) { y -= 1; m += 12; }
      var years = (y * 12 + m + d / 30) / 12;
      var first5 = Math.min(years, 5), rest = Math.max(years - 5, 0);
      var m1 = 0, m2 = 0;
      if (f.case === 'econ') { m1 = 1; m2 = 1.5; }
      else if (f.case === 'fixed') { m1 = 1; m2 = 1; }
      else if (f.case === 'after60') { m1 = .5; m2 = 1; }
      var amount = f.wage * (first5 * m1 + rest * m2);
      var leaveValue = f.wage / 30 * f.leave;
      return {
        y: y, m: m, d: d, years: years, first5: first5, rest: rest, m1: m1, m2: m2,
        months: first5 * m1 + rest * m2, amount: amount, leave: leaveValue, total: amount + leaveValue,
        unlawful: f.wage * 2 * years
      };
    },
    big: function (r) { return { label: 'مكافأة نهاية الخدمة', value: r ? r.amount : NaN, unit: 'ج.م' }; },
    rows: function (r, f) {
      if (!r) return [['راجع تواريخ الخدمة', 'النهاية لازم تكون بعد البداية', 'neg']];
      var out = [
        ['مدة الخدمة', fmt(r.y, 0) + ' سنة و' + fmt(r.m, 0) + ' شهر و' + fmt(r.d, 0) + ' يوم'],
        ['سنوات الخدمة بالكسر', fmt(r.years, 2) + ' سنة'],
        ['أشهر الأجر عن أول ٥ سنوات', fmt(r.first5 * r.m1, 2) + ' شهر'],
        ['أشهر الأجر عن المدة اللي بعدها', fmt(r.rest * r.m2, 2) + ' شهر'],
        ['إجمالي أشهر الأجر', fmt(r.months, 2) + ' شهر'],
        ['المكافأة = أشهر الأجر × آخر أجر', egp(r.amount), 'total']
      ];
      if (f.leave > 0) {
        out.push(['رصيد الإجازات (' + fmt(f.leave, 0) + ' يوم)', egp(r.leave)]);
        out.push(['إجمالي المستحقات', egp(r.total), 'total']);
      }
      out.push(['لو الإنهاء تعسفي (م ١٦٥): تعويض لا يقل عن', egp(r.unlawful)]);
      return out;
    },
    extra: function (r, f) {
      if (!r) return '';
      var h = '';
      if (f.case === 'resign') h += '<div class="note"><b>الاستقالة</b> مش من حالات المادتين ١٥٤ و٢٤١، فمفيش مكافأة قانونية. فيه قراءة تانية للمادة ٢٤١ بتقول «في جميع الأحوال» تشمل كل إنهاء، وهي مش مستقرة قضائيًا.</div>';
      else if (f.case === 'after60') h += '<div class="note">مكافأة المادة ١٧٢ مرتبطة بغياب حقوق تأمينية عن المدة دي. لو العامل كان مؤمّن عليه عنها، الحقوق بتصرف من التأمينات.</div>';
      else if (f.case === 'fixed') h += '<div class="note">المادة ١٥٤ فيها قراءتين؛ الحاسبة ماشية على الأوسع (كل عقد محدد المدة ينهيه صاحب العمل)، وهي الأأمن للمنشأة.</div>';
      else h += '<div class="note">مكافأة المادة ٢٤١ حد أدنى في الإغلاق الجزئي والتقليص (قرار وزير العمل ٣٠١ لسنة ٢٠٢٥). أي مكافأة أفضل في العقد أو اللائحة بتُعمل بها (م ٦).</div>';
      h += '<p class="tiny">الأجر = آخر أجر شامل زي تعريف المادة ١، مش الأجر التأميني. كسر السنة بيتحسب بنسبته. المستحقات تُصرف خلال ٧ أيام من مطالبة العامل (م ١٠٨).</p>';
      return h;
    },
    sources: '<li><b>قانون العمل ١٤ لسنة ٢٠٢٥</b> — نُشر ٣ مايو ٢٠٢٥، ساري من ١ سبتمبر ٢٠٢٥، وألغى ١٢ لسنة ٢٠٠٣. المواد ٦، ١٠٨، ١٥٤، ١٦٥، ١٦٧، ٢٤١، ٢٧٢.</li><li>تحليل النصوص: NPI Egypt، «مكافأة نهاية الخدمة في قانون العمل ١٤ لسنة ٢٠٢٥»، ٢٢ أكتوبر ٢٠٢٦.</li><li>رصيد «نظام المكافأة» في التأمينات (١٪ + ١٪) حاجة منفصلة — قانون ١٤٨ لسنة ٢٠١٩، المادتان ٣٦ و٣٧.</li>'
  });

  /* ---- ٥ ضريبة الخصم والإضافة ---- */
  CALCS.push({
    id: 'withhold', nav: 'الخصم والإضافة', icon: '٪',
    h1: 'حاسبة ضريبة الخصم والإضافة',
    lede: 'اللي الجهة الدافعة تخصمه من مستحقات المورد تحت حساب الضريبة، وصافي اللي المورد بيقبضه.',
    intro: 'الخصم تحت حساب الضريبة نسبة بتخصمها الجهة الدافعة من مبلغ المورد وتورّدها للمصلحة على نموذج ٤١. النسب ١٪ و٣٪ و٥٪، والحدود ٣٠٠ و١٠٠ جنيه، والوعاء صافي السطر قبل ض.ق.م.',
    fields: [
      { k: 'type', type: 'select', label: 'نوع التعامل', v: '3', options: [
        ['1', 'مقاولات وتوريدات ومشتريات — ١٪'],
        ['3', 'خدمات — ٣٪'],
        ['5c', 'وكالة بالعمولة أو سمسرة — ٥٪'],
        ['5p', 'أتعاب مهن غير تجارية (م ٧٠) — ٥٪'],
        ['custom', 'نسبة تانية']] },
      { k: 'crate', label: 'النسبة المخصصة', unit: '٪', v: 0 },
      { k: 'amount', label: 'قيمة المعاملة قبل ض.ق.م', unit: 'ج.م', v: 10000 },
      { k: 'vat', type: 'select', label: 'ض.ق.م على الفاتورة (للعرض)', v: '14', options: [['14', '١٤٪'], ['5', '٥٪'], ['0', 'بدون ض.ق.م']] },
      { k: 'law6', type: 'toggle', label: 'المورد مشروع قانون ٦/٢٠٢٥', v: false, hint: 'حجم أعماله ≤ ٢٠ مليون: مش خاضع لنظام الخصم.' },
      { k: 'cert', type: 'toggle', label: 'المورد مقدّم شهادة دفعات مقدمة', v: false }
    ],
    compute: function (f) {
      var map = { '1': { r: 1, th: 300 }, '3': { r: 3, th: 300 }, '5c': { r: 5, th: 300 }, '5p': { r: 5, th: 100 } };
      var t = map[f.type] || null;
      var rate = f.type === 'custom' ? f.crate : t.r;
      var th = f.type === 'custom' ? 300 : t.th;
      var exempt = f.law6 || f.cert;
      var deduct = (!exempt && f.amount > th) ? f.amount * rate / 100 : 0;
      var vat = f.amount * num(f.vat) / 100;
      return { rate: rate, th: th, exempt: exempt, deduct: deduct, vat: vat, total: f.amount + vat, payable: f.amount + vat - deduct, overCap: rate > 5 };
    },
    big: function (r) { return { label: 'مبلغ الخصم تحت حساب الضريبة', value: r.deduct, unit: 'ج.م' }; },
    rows: function (r, f) {
      var out = [
        ['قيمة المعاملة قبل ض.ق.م', egp(f.amount)],
        ['وعاء الخصم', egp(f.amount)],
        ['نسبة الخصم', pc(r.rate)],
        ['مبلغ الخصم', '− ' + egp(r.deduct), 'neg']
      ];
      if (r.vat > 0) out.push(['ض.ق.م على الفاتورة', egp(r.vat)]);
      out.push(['إجمالي الفاتورة', egp(r.total)]);
      out.push(['صافي المستحق للمورد', egp(r.payable), 'total']);
      return out;
    },
    extra: function (r, f) {
      var h = '';
      if (f.law6) h += '<div class="note"><b>قانون ٦ لسنة ٢٠٢٥:</b> المشروعات اللي حجم أعمالها ≤ ٢٠ مليون مش خاضعة لنظام الخصم ولا الدفعات المقدمة (المادة ١١). احتفظ بما يثبت الحالة.</div>';
      if (f.cert) h += '<div class="note"><b>شهادة الدفعات المقدمة:</b> بتعفي الجهة الدافعة من الخصم في مدة سريانها (المادة ٦٠). لو انتهت وماتجددتش، الخصم بيرجع تلقائي.</div>';
      if (!r.exempt && f.amount <= r.th) h += '<div class="note">المبلغ ما زادش عن حد الخصم (' + egp(r.th) + '). بس لو تعاملاتك مع نفس الشخص زادت على ٣٠٠ جنيه في الربع، لازم إخطار على نموذج ٤٦.</div>';
      if (r.overCap) h += '<div class="note"><b>أقصى نسبة ٥٪</b> (المادة ٥٩). النسبة اللي كتبتها أعلى — راجعها.</div>';
      if (f.type === '5c') h += '<div class="note">العمولة لشخص طبيعي مش بيمارس مهنة: ٢٠٪ على المادة ٥٦، مش خصم تحت الحساب.</div>';
      h += '<p class="tiny">نموذج ٤١ ربع سنوي: آخره أبريل ويوليو وأكتوبر ويناير. الخصم بيتخصم من ضريبة المورد في إقراره، مش ضريبة زيادة عليه.</p>';
      return h;
    },
    sources: '<li><b>المادة ٥٩</b> من قانون الضريبة على الدخل ٩١ لسنة ٢٠٠٥ (كما استبدلها القانون ٥٣ لسنة ٢٠١٤): خصم من كل مبلغ يزيد على ٣٠٠ جنيه، بما لا يجاوز ٥٪. و<b>المادة ٧٠</b>: ٥٪ من كل مبلغ يزيد على ١٠٠ جنيه لأصحاب المهن غير التجارية.</li><li>النسب: قرار وزير المالية <b>٤٠٥ لسنة ٢٠١٨</b> (١ سبتمبر ٢٠١٨).</li><li>الوعاء: قواعد منظومة الفاتورة الإلكترونية — صافي السطر بعد الخصم التجاري ودون ض.ق.م. المرجع: NPI Egypt، ٢٧ سبتمبر ٢٠٢٦.</li><li>الإعفاء: المادة ١١ من القانون ٦ لسنة ٢٠٢٥ والتعليمات ٢٥ لسنة ٢٠٢٥؛ والمادة ٦٠ للدفعات المقدمة.</li>'
  });

  /* ---- ٦ تسوية المخزون ---- */
  CALCS.push({
    id: 'stock', nav: 'تسوية المخزون', icon: '▦',
    h1: 'حاسبة تسوية المخزون',
    lede: 'قارن رصيد المخزون الدفتري بالجرد الفعلي، واعرف العجز أو الزيادة وقيمته وقيد التسوية.',
    intro: 'بتفرق بين الرصيد الدفتري والكمية الفعلية بالجرد، وتحوّل الفرق بالتكلفة لرقم واحد تعرف بيه أثر التسوية على المخزون والأرباح. استخدمها آخر السنة أو آخر الشهر، وقبل ما تقفل المخزون.',
    fields: [
      { k: 'book', label: 'الرصيد الدفتري (كمية)', unit: 'وحدة', v: 1000 },
      { k: 'count', label: 'الكمية الفعلية بالجرد', unit: 'وحدة', v: 940 },
      { k: 'cost', label: 'تكلفة الوحدة', unit: 'ج.م', v: 25 },
      { k: 'sales', label: 'مبيعات الفترة (اختياري)', unit: 'ج.م', v: 0, hint: 'لو كتبتها، الحاسبة بتطلع نسبة العجز من المبيعات.' }
    ],
    compute: function (f) {
      var diff = f.count - f.book;
      var value = diff * f.cost;
      var pct = f.book > 0 ? diff / f.book * 100 : 0;
      return {
        diff: diff, value: value, pct: pct, shortage: diff < 0,
        bookValue: f.book * f.cost, countValue: f.count * f.cost,
        salesPct: f.sales > 0 ? Math.abs(value) / f.sales * 100 : null
      };
    },
    big: function (r) { return { label: r.shortage ? 'قيمة العجز' : 'قيمة الزيادة', value: Math.abs(r.value), unit: 'ج.م' }; },
    rows: function (r, f) {
      return [
        ['الرصيد الدفتري', fmt(f.book, 0) + ' وحدة · ' + egp(r.bookValue)],
        ['الجرد الفعلي', fmt(f.count, 0) + ' وحدة · ' + egp(r.countValue)],
        ['فرق الكمية', (r.diff > 0 ? '+' : '') + fmt(r.diff, 0) + ' وحدة', r.shortage ? 'neg' : 'pos'],
        ['نسبة الفرق من الدفتري', pc(r.pct)],
        ['قيمة الفرق بالتكلفة', egp(Math.abs(r.value)), 'total'],
        ['قيد التسوية', r.shortage ? 'مدين: فروق الجرد (مصروف) / دائن: المخزون' : 'مدين: المخزون / دائن: فروق الجرد (إيراد)']
      ];
    },
    extra: function (r, f) {
      var h = '';
      if (r.shortage) h += '<div class="note"><b>عجز:</b> العجز بيقلّل المخزون ويزوّد المصروف، فبيقلّل الربح بنفس القيمة. راجع أسبابه قبل ما تسجّله: تالف، تبخير، سرقة، أو غلط في التكلفة.</div>';
      else if (r.diff > 0) h += '<div class="note"><b>زيادة:</b> زيادة المخزون بترفع الربح، فلازم تتحقق منها — غالبًا بضاعة مستلمة وماتسجلتش فاتورتها أو مردودات مش مسجلة.</div>';
      else h += '<div class="note">الفرق صفر: الدفتري مطابق للجرد.</div>';
      if (r.salesPct !== null) h += '<p class="tiny">نسبة العجز من مبيعات الفترة: ' + pc(r.salesPct) + '. المعدلات الطبيعية بتختلف بين الأنشطة، والمهم إنها تبقى ثابتة من فترة لفترة.</p>';
      h += '<p class="tiny">التسوية بتتسجل على تكلفة الوحدة (أو متوسط التكلفة المرجّح). لو الفرق كبير، راجع تقييم المخزون نفسه قبل التسوية.</p>';
      return h;
    },
    sources: '<li>مفيش نسبة قانونية للتسوية؛ القيد والمعالجة من أصول المحاسبة (الجرد الفعلي مقابل الدفتري، والفرق يُحمّل على نتيجة النشاط).</li><li>وعاء ضريبة الأرباح بيتأثر بالتسوية، فراجع المستندات قبل التحميل على المصروف.</li>'
  });

  /* ---- ٧ الخصم التجاري والنقدي ---- */
  CALCS.push({
    id: 'discount', nav: 'الخصم التجاري', icon: '⇩',
    h1: 'حاسبة الخصم التجاري والخصم النقدي',
    lede: 'الفرق بين خصم بيقلّل الوعاء الضريبي وخصم بيتحمّل بعد الضريبة، وكلفة إنك تسيب الخصم النقدي.',
    intro: 'الخصم التجاري بيتخصم من سعر القائمة قبل الضريبة، فبيقلّل الوعاء وض.ق.م. الخصم النقدي (خصم السداد السريع) بيتحسب بعد الضريبة ومابيقلّلش وعاء الضريبة. الحاسبة بتفرّق بينهم وبتطلع كلفة السنة لو سبت الخصم النقدي.',
    fields: [
      { k: 'list', label: 'سعر القائمة قبل أي خصم', unit: 'ج.م', v: 100000 },
      { k: 'trade', label: 'نسبة الخصم التجاري', unit: '٪', v: 10 },
      { k: 'vat', label: 'نسبة ض.ق.م', unit: '٪', v: 14 },
      { k: 'cash', label: 'نسبة الخصم النقدي', unit: '٪', v: 2, hint: 'زي «٢٪ خصم لو دفعت خلال ١٠ أيام».' },
      { k: 'cashDays', label: 'مدة الخصم النقدي', unit: 'يوم', v: 10 },
      { k: 'netDays', label: 'مدة السداد الكاملة', unit: 'يوم', v: 60 }
    ],
    compute: function (f) {
      var afterTrade = f.list * (1 - f.trade / 100);
      var tradeValue = f.list - afterTrade;
      var vat = afterTrade * f.vat / 100;
      var total = afterTrade + vat;
      var cashValue = total * f.cash / 100;
      var days = Math.max(0, f.netDays - f.cashDays);
      var annualCost = (f.cash > 0 && f.cash < 100 && days > 0) ? (f.cash / (100 - f.cash)) * (365 / days) * 100 : null;
      return { afterTrade: afterTrade, tradeValue: tradeValue, vat: vat, total: total, cashValue: cashValue, pay: total - cashValue, days: days, annualCost: annualCost };
    },
    big: function (r) { return { label: 'الإجمالي بعد الخصم التجاري والضريبة', value: r.total, unit: 'ج.م' }; },
    rows: function (r, f) {
      return [
        ['سعر القائمة', egp(f.list)],
        ['الخصم التجاري ' + pc(f.trade), '− ' + egp(r.tradeValue), 'neg'],
        ['الصافي بعد الخصم التجاري', egp(r.afterTrade)],
        ['ض.ق.م ' + pc(f.vat) + ' على الصافي', egp(r.vat)],
        ['إجمالي الفاتورة', egp(r.total), 'total'],
        ['الخصم النقدي ' + pc(f.cash) + ' لو دفعت خلال ' + fmt(f.cashDays, 0) + ' يوم', '− ' + egp(r.cashValue), 'neg'],
        ['المبلغ المدفوع مع الخصم النقدي', egp(r.pay), 'total']
      ];
    },
    extra: function (r, f) {
      var h = '';
      h += '<div class="note"><b>وعاء الضريبة:</b> الخصم التجاري بيقلّل الوعاء (اتحسب قبل الضريبة). الخصم النقدي بيتحمّل بعد الضريبة ومابيقلّلش ض.ق.م، وبيتعالج في الحسابات كخصم مسموح بيه على الإيراد.</div>';
      if (r.annualCost !== null) h += '<div class="formula">كلفة إنك تسيب الخصم النقدي وتدفع بعد ' + fmt(f.netDays, 0) + ' يوم: <b>' + pc(r.annualCost) + '</b> في السنة. لو الفايدة اللي هتقترض بيها أقل من كده، الخصم أوفر.</div>';
      else h += '<p class="tiny">اكتب نسبة الخصم ومدد السداد عشان تطلع كلفة السنة للخصم النقدي.</p>';
      return h;
    },
    sources: '<li>الخصم التجاري بيُخصم قبل الضريبة لأنه بيقلّل مقابل البيع نفسه (قانون ض.ق.م ٦٧ لسنة ٢٠١٦، المادة ١٢: الوعاء = المقابل المستحق).</li><li>الخصم النقدي معالجة تمويلية بعد إصدار الفاتورة، ومابيغيّرش وعاء الضريبة.</li>'
  });

  /* ---- ٨ الفائدة ---- */
  CALCS.push({
    id: 'interest', nav: 'الفائدة', icon: '↗',
    h1: 'حاسبة الفائدة البسيطة والمركبة',
    lede: 'فايدة مبلغ على مدة، بسيطة أو مركبة، والمعدل الفعلي السنوي.',
    intro: 'الفايدة البسيطة بتتحسب على المبلغ الأصلي طول المدة. المركبة بتتضاف على الأصل وبتفايد معاه في كل فترة تركيب، فبتفرق كتير في المدد الطويلة. استخدمها لمقارنة عرضين أو لحساب عائد وديعة.',
    fields: [
      { k: 'p', label: 'المبلغ', unit: 'ج.م', v: 100000 },
      { k: 'rate', label: 'النسبة السنوية', unit: '٪', v: 22 },
      { k: 'years', label: 'المدة', unit: 'سنة', v: 3 },
      { k: 'mode', type: 'select', label: 'نوع الفايدة', v: 'compound', options: [['simple', 'بسيطة'], ['compound', 'مركبة']] },
      { k: 'per', type: 'select', label: 'عدد مرات التركيب في السنة', v: '12', options: [['1', 'سنوي'], ['4', 'ربع سنوي'], ['12', 'شهري'], ['365', 'يومي']] }
    ],
    compute: function (f) {
      var r = f.rate / 100, n = num(f.per), y = f.years;
      var total, interest;
      if (f.mode === 'simple') { interest = f.p * r * y; total = f.p + interest; }
      else { total = f.p * Math.pow(1 + r / n, n * y); interest = total - f.p; }
      var ear = f.mode === 'simple' ? r * 100 : (Math.pow(1 + r / n, n) - 1) * 100;
      var perYear = [];
      for (var i = 1; i <= Math.min(Math.ceil(y), 30); i++) {
        var v = f.mode === 'simple' ? f.p * (1 + r * i) : f.p * Math.pow(1 + r / n, n * i);
        perYear.push({ year: i, value: v });
      }
      return { total: total, interest: interest, ear: ear, perYear: perYear, simpleTotal: f.p * (1 + r * y) };
    },
    big: function (r) { return { label: 'إجمالي المبلغ بعد الفايدة', value: r.total, unit: 'ج.م' }; },
    rows: function (r, f) {
      return [
        ['المبلغ الأصلي', egp(f.p)],
        ['الفايدة', egp(r.interest), 'pos'],
        ['الإجمالي', egp(r.total), 'total'],
        ['المعدل الفعلي السنوي', pc(r.ear)],
        ['الفرق عن الفايدة البسيطة', egp(r.total - r.simpleTotal), r.total - r.simpleTotal >= 0 ? 'pos' : 'neg']
      ];
    },
    extra: function (r, f) {
      var h = '<details><summary>رصيد آخر كل سنة</summary><div class="table-scroll"><table><thead><tr><th>السنة</th><th>الرصيد</th><th>الفايدة التراكمية</th></tr></thead><tbody>' +
        r.perYear.map(function (x) {
          return '<tr><td class="n">' + fmt(x.year, 0) + '</td><td class="n">' + fmt(x.value, 2) + '</td><td class="n">' + fmt(x.value - f.p, 2) + '</td></tr>';
        }).join('') + '</tbody></table></div></details>';
      h += '<p class="tiny">المعدل الفعلي بيفرق عن الاسمي لما التركيب أكتر من مرة في السنة. المقارنة بين عرضين تبقى بالمعدل الفعلي مش الاسمي.</p>';
      return h;
    },
    sources: '<li>معادلات الفايدة البسيطة والمركبة، والمعدل الفعلي السنوي (EAR). مفيش نسبة قانونية هنا؛ الأرقام من مدخلاتك.</li>'
  });

  /* ---- ٩ تسوية ضريبة المرتبات ---- */
  CALCS.push({
    id: 'trueup', nav: 'تسوية الضريبة', icon: '⇄',
    h1: 'حاسبة تسوية ضريبة المرتبات',
    lede: 'الضريبة المستحقة على الموظف في السنة مقابل اللي اتخصم منه فعلًا — والفرق.',
    intro: 'الخصم الشهري تقديري، والتسوية السنوية هي اللي بتحدد الضريبة النهائية. اكتب الراتب الخاضع للضريبة (بعد التأمينات)، عدد شهور العمل، وإجمالي اللي اتخصم — واعرف الفرق اللي يتسوّى آخر السنة.',
    fields: [
      { k: 'monthly', label: 'الراتب الشهري الخاضع للضريبة', unit: 'ج.م', v: 15000, hint: 'بعد خصم حصة التأمينات.' },
      { k: 'months', label: 'عدد شهور العمل في السنة', unit: 'شهر', v: 12 },
      { k: 'exempt', label: 'مبالغ معفاة سنوية', unit: 'ج.م', v: 0 },
      { k: 'withheld', label: 'إجمالي الضريبة اللي اتخصمت فعلًا', unit: 'ج.م', v: 0 }
    ],
    compute: function (f) {
      var annual = f.monthly * f.months;
      var base = Math.max(0, annual - f.exempt - EXEMPT);
      var t = taxOn(base);
      return { annual: annual, base: t.base, t: t, due: t.tax, withheld: f.withheld, diff: f.withheld - t.tax, monthlyDue: t.tax / 12 };
    },
    big: function (r) { return { label: r.diff >= 0 ? 'ضريبة زيادة اتخصمت (مستحقة للموظف)' : 'ضريبة ناقصة (مستحقة للمصلحة)', value: Math.abs(r.diff), unit: 'ج.م' }; },
    rows: function (r, f) {
      return [
        ['الدخل السنوي الخاضع', egp(r.annual)],
        ['بعد الإعفاء الشخصي والمبالغ المعفاة', egp(r.base)],
        ['الضريبة المستحقة سنويًا', egp(r.due), 'total'],
        ['متوسط شهري', egp(r.monthlyDue)],
        ['اللي اتخصم فعلًا', egp(r.withheld)],
        ['الفرق', (r.diff >= 0 ? '− ' : '+ ') + egp(Math.abs(r.diff)), r.diff >= 0 ? 'pos' : 'neg']
      ];
    },
    extra: function (r, f) {
      var h = '<div class="note">' + (r.diff > 0
        ? '<b>خصم زيادة:</b> اتخصم من الموظف أكتر من المستحق بـ' + egp(r.diff) + '. الفرق بيرجع له أو بيتسوّى في الإقرار.'
        : (r.diff < 0 ? '<b>خصم ناقص:</b> مطلوب يتخصم ' + egp(-r.diff) + ' إضافية قبل نهاية السنة أو في التسوية.' : '<b>مطابق:</b> اللي اتخصم يساوي المستحق.')) + '</div>';
      h += '<p class="tiny">التسوية بتتعمل على إجمالي دخل السنة من كل المصادر، والحاسبة دي على دخل المرتب بس. الوعاء اتقرّب لأقرب ١٠ جنيه أقل.</p>';
      return h;
    },
    sources: '<li>المادة ١٠ من قانون ٩١ لسنة ٢٠٠٥: الخصم الشهري على أساس الإيراد السنوي مع تسوية سنوية؛ والمادة ١٤: التوريد خلال ١٥ يومًا من الشهر التالي.</li><li>الشرائح والإعفاء الشخصي: القانون ٧ لسنة ٢٠٢٤ (المادتان ٨ و١٣).</li>'
  });


  /* ================= الحاسبات اللي ليها صفحة كاملة على الموقع =================
     الصفحة المستقلة هي الأصل (بتتفهرس وبتجيب زائر من جوجل)، والتطبيق بيلينك ليها
     بدل ما يكرر نفس الحاسبة. اللي بيفضل جوه التطبيق هو اللي ملوش صفحة. */
  var EXTERNAL = [
    { id: 'grossup',  nav: 'صافي ↔ إجمالي',   href: '../grossup.html',     why: 'من الصافي المتفق عليه للإجمالي اللي يتكتب في العقد' },
    { id: 'withhold', nav: 'الخصم والإضافة',  href: '../withholding.html', why: 'الخصم من المنبع بنسب قرار ٤٠٥ لسنة ٢٠١٨ والحدود ونموذج ٤١' },
    { id: 'discount', nav: 'الخصم التجاري',   href: '../discount.html',    why: 'الخصم التجاري والنقدي على الفاتورة' }
  ];
  /* الحاسبات اللي جوه التطبيق وليها صفحة كاملة على الموقع — بنحط اللينك جنبها مش بدلها،
     عشان التطبيق يفضل شغال أوفلاين. */
  var ALSO_ON_SITE = [
    { id: 'salary',  href: '../salary.html',      why: 'الشرح الكامل والمصادر' },
    { id: 'invoice', href: '../vat.html',         why: 'الشرح الكامل والمصادر' },
    { id: 'eos',     href: '../eos.html',         why: 'الشرح الكامل والمصادر' }
  ];

  /* ================= الواجهة ================= */
  var KEY = 'mohasib.v3';
  var state = loadState();
  var active = location.hash ? location.hash.replace('#', '') : (state.tab || CALCS[0].id);
  if (!CALCS.some(function (c) { return c.id === active; })) active = CALCS[0].id;
  if (typeof state.arabic === 'boolean') arabic = state.arabic;

  function loadState() {
    try { var s = JSON.parse(localStorage.getItem(KEY) || '{}'); return s && typeof s === 'object' ? s : {}; }
    catch (e) { return {}; }
  }
  function saveState() {
    state.tab = active; state.arabic = arabic;
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { }
  }
  function todayISO() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function valOf(c, f) {
    var key = c.id + '.' + f.k;
    var v = state.vals && state.vals[key] !== undefined ? state.vals[key] : f.v;
    if (f.type === 'date') return v || todayISO();
    if (f.type === 'toggle') return v === true || v === 'true';
    if (f.type === 'select') return v === undefined || v === null ? String(f.v) : String(v);
    return num(v);
  }
  function setVal(c, f, v) {
    state.vals = state.vals || {};
    state.vals[c.id + '.' + f.k] = v;
    saveState();
  }
  function inputsOf(c) {
    var o = {};
    c.fields.forEach(function (f) { o[f.k] = valOf(c, f); });
    return o;
  }

  function fieldHTML(c, f) {
    var id = c.id + '_' + f.k;
    var v = valOf(c, f);
    var h = '<div class="field">';
    if (f.type === 'toggle') {
      h += '<label class="toggle"><input type="checkbox" id="' + id + '"' + (v ? ' checked' : '') + '> ' + f.label + '</label>';
    } else if (f.type === 'select') {
      h += '<label for="' + id + '">' + f.label + '</label><select id="' + id + '">' +
        f.options.map(function (o) { return '<option value="' + o[0] + '"' + (String(v) === String(o[0]) ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>';
    } else if (f.type === 'date') {
      h += '<label for="' + id + '">' + f.label + '</label><input type="date" id="' + id + '" value="' + v + '">';
    } else {
      h += '<label for="' + id + '">' + f.label + (f.unit ? ' <span class="u">(' + f.unit + ')</span>' : '') + '</label>' +
        '<input type="text" inputmode="decimal" id="' + id + '" value="' + (arabic ? fmt(v, Math.abs(v - Math.round(v)) < 1e-9 ? 0 : 2) : String(v)) + '">';
    }
    if (f.hint) h += '<div class="hint">' + f.hint + '</div>';
    return h + '</div>';
  }

  function calcHTML(c) {
    return '<section class="calc" id="calc-' + c.id + '" data-calc="' + c.id + '">' +
      '<section class="card intro-card"><p class="intro">' + c.intro + '</p></section>' +
      '<section class="card">' +
      '<div class="inputs-grid">' + c.fields.map(function (f) { return fieldHTML(c, f); }).join('') + '</div>' +
      '<div class="result"><div class="label"></div><div class="big"><span class="num" data-big>—</span><span class="unit">ج.م</span></div></div>' +
      '<ul class="rows" data-rows></ul>' +
      '<div class="sharebar"><button class="btn" type="button" data-share>شارك النتيجة</button>' +
      '<button class="btn btn-ghost" type="button" data-print>اطبع / حفظ PDF</button></div>' +
      '</section>' +
      '<section class="card" data-extra></section>' +
      '<section class="card sources"><b>المصادر</b><ul>' + c.sources + '</ul>' +
      '<p class="tiny">آخر مراجعة للأرقام والقوانين: ٢١ ديسمبر ٢٠٢٦. النتائج استرشادية ومراجعتها على المحاسب قبل الاستخدام الرسمي.</p></section>' +
      '</section>';
  }

  function render(c) {
    var sec = document.getElementById('calc-' + c.id);
    if (!sec) return;
    var f = inputsOf(c);
    var r = c.compute(f);
    var big = c.big(r);
    sec.querySelector('.result .label').textContent = big.label;
    sec.querySelector('[data-big]').textContent = isFinite(big.value) ? fmt(big.value, 2) : '—';
    sec.querySelector('.result .unit').textContent = big.unit || '';
    var rows = c.rows(r, f) || [];
    sec.querySelector('[data-rows]').innerHTML = rows.map(function (row) {
      return '<li' + (row[2] ? ' class="' + row[2] + '"' : '') + '><span class="k">' + row[0] + '</span><span class="v">' + row[1] + '</span></li>';
    }).join('');
    sec.querySelector('[data-extra]').innerHTML = c.extra ? c.extra(r, f) : '';
    sec._last = { big: big, rows: rows };
  }

  function renderAll() { CALCS.forEach(render); }

  function shareText(c) {
    var d = document.getElementById('calc-' + c.id)._last;
    var lines = [c.h1, d.big.label + ': ' + (isFinite(d.big.value) ? fmt(d.big.value, 2) : '—') + ' ' + (d.big.unit || '')];
    d.rows.forEach(function (row) { lines.push('• ' + row[0] + ': ' + row[1]); });
    lines.push('— من «حاسبات المحاسب»');
    return lines.join('\n');
  }
  function share(c) {
    var text = shareText(c);
    if (navigator.share) { navigator.share({ title: c.h1, text: text }).catch(function () { }); return; }
    window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank');
  }

  /* ---- بناء الصفحة ---- */
  var tabsEl = document.getElementById('tabs');
  var calcsEl = document.getElementById('calcs');
  var fullEl = document.getElementById('fullList');
  if (fullEl) {
    var items = EXTERNAL.map(function (x) {
      return '<li><a href="' + x.href + '">' + x.nav + '</a> — ' + x.why + '</li>';
    });
    items = items.concat(ALSO_ON_SITE.map(function (x) {
      var c = CALCS.filter(function (k) { return k.id === x.id; })[0];
      return '<li><a href="' + x.href + '">' + (c ? c.nav : x.id) + '</a> — موجودة جوه التطبيق أوفلاين، ودي ' + x.why + '</li>';
    }));
    fullEl.innerHTML = items.join('');
  }
  tabsEl.innerHTML = CALCS.map(function (c) {
    return '<button class="chip" type="button" data-tab="' + c.id + '">' + c.nav + '</button>';
  }).join('');
  calcsEl.innerHTML = CALCS.map(calcHTML).join('');

  function show(id) {
    active = id;
    CALCS.forEach(function (c) {
      var sec = document.getElementById('calc-' + c.id);
      if (sec) sec.classList.toggle('on', c.id === id);
    });
    Array.prototype.forEach.call(tabsEl.children, function (b) {
      b.classList.toggle('on', b.getAttribute('data-tab') === id);
    });
    var chip = tabsEl.querySelector('[data-tab="' + id + '"]');
    if (chip && chip.scrollIntoView) setTimeout(function () { chip.scrollIntoView({ block: 'nearest', inline: 'center' }); }, 30);
    var cur = CALCS.filter(function (c) { return c.id === id; })[0];
    document.getElementById('h1').textContent = cur ? cur.h1 : 'حاسبات المحاسب';
    var lede = document.getElementById('lede');
    if (lede && cur) lede.textContent = cur.lede;
    if (history.replaceState) history.replaceState(null, '', '#' + id);
    saveState();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  tabsEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-tab]');
    if (b) { renderAll(); show(b.getAttribute('data-tab')); }
  });

  calcsEl.addEventListener('input', function (e) {
    var sec = e.target.closest('.calc');
    if (!sec) return;
    var c = CALCS.filter(function (x) { return x.id === sec.getAttribute('data-calc'); })[0];
    var f = c.fields.filter(function (x) { return c.id + '_' + x.k === e.target.id; })[0];
    if (!f) return;
    if (f.type === 'toggle') setVal(c, f, e.target.checked);
    else if (f.type === 'select') setVal(c, f, e.target.value);
    else if (f.type === 'date') setVal(c, f, e.target.value);
    else setVal(c, f, num(e.target.value));
    render(c);
  });
  calcsEl.addEventListener('change', function (e) {
    var sec = e.target.closest('.calc');
    if (!sec) return;
    var c = CALCS.filter(function (x) { return x.id === sec.getAttribute('data-calc'); })[0];
    var f = c.fields.filter(function (x) { return c.id + '_' + x.k === e.target.id; })[0];
    if (!f) return;
    if (f.type === 'select') { setVal(c, f, e.target.value); render(c); }
    if (f.type === 'date') { setVal(c, f, e.target.value); render(c); }
  });
  calcsEl.addEventListener('focusout', function (e) {
    if (e.target.tagName !== 'INPUT' || e.target.type !== 'text') return;
    var v = num(e.target.value);
    if (e.target.value.trim() !== '') e.target.value = arabic ? fmt(v, Math.abs(v - Math.round(v)) < 1e-9 ? 0 : 2) : String(v);
  });
  calcsEl.addEventListener('focusin', function (e) {
    if (e.target.tagName !== 'INPUT' || e.target.type !== 'text') return;
    if (e.target.value.trim() !== '') e.target.value = String(num(e.target.value));
  });
  calcsEl.addEventListener('click', function (e) {
    var sec = e.target.closest('.calc');
    if (!sec) return;
    var c = CALCS.filter(function (x) { return x.id === sec.getAttribute('data-calc'); })[0];
    if (e.target.closest('[data-share]')) share(c);
    if (e.target.closest('[data-print]')) { document.body.setAttribute('data-print-calc', c.id); window.print(); }
  });

  /* ---- الأرقام ---- */
  document.getElementById('digits').addEventListener('click', function () {
    arabic = !arabic;
    this.textContent = arabic ? '١٢٣' : '123';
    renderAll();
    CALCS.forEach(function (c) {
      c.fields.forEach(function (f) {
        if (f.type === 'date' || f.type === 'select' || f.type === 'toggle') return;
        var el = document.getElementById(c.id + '_' + f.k);
        if (!el) return;
        var v = num(el.value);
        el.value = arabic ? fmt(v, Math.abs(v - Math.round(v)) < 1e-9 ? 0 : 2) : String(v);
      });
    });
    saveState();
  });
  document.getElementById('digits').textContent = arabic ? '١٢٣' : '123';

  /* ---- PWA ---- */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js', { scope: './' }).catch(function () { });
    });
  }
  var deferred = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); deferred = e;
    var b = document.getElementById('install');
    if (b) b.hidden = false;
  });
  var installBtn = document.getElementById('install');
  if (installBtn) installBtn.addEventListener('click', function () {
    if (deferred) { deferred.prompt(); deferred = null; installBtn.hidden = true; }
    else alert('التثبيت من قائمة المتصفح: ⋮ ← «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».');
  });

  /* ---- التشغيل ---- */
  renderAll();
  show(active);
  document.getElementById('year').textContent = new Date().getFullYear();
})();
