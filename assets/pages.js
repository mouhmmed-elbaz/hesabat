/* منطق كل صفحة. كل الصفحات بتستخدم Calc (الحساب) و UI (العرض). */
(function () {
  var Pages = {};

  /* ================= القرض ================= */
  Pages.loan = function () {
    var last = null;
    function run() {
      var res = Calc.loan({
        amount: UI.val('amount'), down: UI.val('down'), rate: UI.val('rate'),
        years: UI.val('years'), method: UI.val('method'), extra: UI.val('extra')
      });
      last = res;
      if (!res) {
        UI.setHTML('rInstallment', '—');
        UI.setRows(UI.$('rows'), []);
        UI.show('extraNote', false);
        UI.setHTML('schedBody', '');
        return;
      }
      UI.setHTML('rInstallment', Calc.fmt(res.installment, 0));
      UI.setRows(UI.$('rows'), [
        { k: 'مبلغ التمويل (بعد المقدم)', v: UI.money(res.principal, 0) },
        { k: 'إجمالي المدفوع (مع المقدم)', v: UI.money(res.totalPaid, 0) },
        { k: 'إجمالي الفايدة', v: UI.money(res.totalInterest, 0) },
        { k: 'الفايدة كنسبة من مبلغ التمويل', v: Calc.pct(res.principal ? (res.totalInterest / res.principal) * 100 : 0), total: true }
      ]);
      if (res.extra && res.extra.monthsSaved > 0) {
        UI.show('extraNote', true);
        UI.setHTML('extraNote', '<b>لو زوّدت ' + Calc.fmt(+UI.val('extra'), 0) + ' ج.م كل شهر:</b> هتخلص قبل الميعاد بـ ' +
          res.extra.monthsSaved + ' شهر، وهتوفر ' + Calc.fmt(res.extra.saved, 0) + ' ج.م فايدة.');
      } else {
        UI.show('extraNote', false);
      }
      UI.setHTML('schedBody', res.schedule.map(function (r) {
        return '<tr><td>' + r.m + '</td><td class="n">' + Calc.fmt(r.payment, 0) + '</td><td class="n">' +
          Calc.fmt(r.interest, 0) + '</td><td class="n">' + Calc.fmt(r.principal, 0) + '</td><td class="n">' +
          Calc.fmt(r.balance, 0) + '</td></tr>';
      }).join(''));
    }
    UI.wire(['amount', 'down', 'rate', 'years', 'method', 'extra'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'حاسبة قسط القرض — حاسبات\n' +
        'مبلغ التمويل: ' + UI.money(last.principal, 0) + '\n' +
        'القسط الشهري: ' + UI.money(last.installment, 0) + '\n' +
        'إجمالي الفايدة: ' + UI.money(last.totalInterest, 0) + '\n' +
        'إجمالي المدفوع: ' + UI.money(last.totalPaid, 0) + UI.siteUrl();
    });
    run();
  };

  /* ================= المرتب ================= */
  Pages.salary = function () {
    var last = null;
    function run() {
      var res = Calc.salary({ gross: UI.val('gross'), insured: UI.val('insured') === '1' });
      last = res;
      UI.setHTML('rNet', Calc.fmt(res.net, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'إجمالي المرتب', v: UI.money(res.gross, 0) },
        { k: 'التأمينات الاجتماعية' + (res.insurance ? ' (11.5٪ على ' + Calc.fmt(res.insWage, 0) + ')' : ''), v: res.insurance ? '− ' + UI.money(res.insurance, 2) : 'مفيش' },
        { k: 'ضريبة كسب العمل', v: '− ' + UI.money(res.monthlyTax, 2) },
        { k: 'إجمالي الخصومات', v: '− ' + UI.money(res.insurance + res.monthlyTax, 2), total: true }
      ]);
      UI.setHTML('taxBody', res.rows.map(function (r) {
        return '<tr><td><span class="num">' + Calc.fmt(r.from, 0) + ' – ' + Calc.fmt(r.to, 0) + '</span></td><td class="n">' +
          Calc.fmt(r.rate * 100, 1) + '٪</td><td class="n">' + Calc.fmt(r.part, 0) + '</td><td class="n">' +
          Calc.fmt(r.tax, 2) + '</td></tr>';
      }).join('') || '<tr><td colspan="4">مفيش دخل خاضع للضريبة.</td></tr>');
      var note = 'الدخل السنوي الخاضع للضريبة: ' + Calc.fmt(res.taxable, 0) + ' ج.م، والضريبة السنوية ' + Calc.fmt(res.annualTax, 2) + ' ج.م.';
      if (res.aboveSpecial) note += ' دخلك فوق 600 ألف ج.م في السنة، والقانون بيطبّق عليه جدول مختلف بيسحب الشرائح الأقل تدريجيًا، والحاسبة دي مش بتغطيه.';
      UI.setHTML('taxNote', note);
    }
    UI.wire(['gross', 'insured'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'حاسبة المرتب والصافي — حاسبات\n' +
        'إجمالي المرتب: ' + UI.money(last.gross, 0) + '\n' +
        'التأمينات: ' + UI.money(last.insurance, 2) + '\n' +
        'الضريبة: ' + UI.money(last.monthlyTax, 2) + '\n' +
        'الصافي: ' + UI.money(last.net, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= الكهربا ================= */
  Pages.electricity = function () {
    var last = null;
    function run() {
      var res = Calc.electricity(UI.val('kwh'));
      last = res;
      UI.setHTML('rTotal', Calc.fmt(res.total, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'قيمة الاستهلاك', v: UI.money(res.energy, 2) },
        { k: 'مقابل خدمة العملاء', v: UI.money(res.fee, 0) },
        { k: 'الشريحة', v: res.slabName },
        { k: 'سعر الكيلو في شريحتك', v: UI.money(res.price, 2) },
        { k: 'متوسط سعر الكيلو الفعلي', v: UI.money(res.avgPrice, 2), total: true }
      ]);
      UI.setHTML('partsBody', res.parts.map(function (p) {
        return '<tr><td>استهلاك ' + Calc.fmt(p.kwh, 0) + ' ك.و.س</td><td class="n">' + Calc.fmt(p.price, 2) +
          '</td><td class="n">' + Calc.fmt(p.amount, 2) + '</td></tr>';
      }).join('') + '<tr><td>مقابل خدمة العملاء</td><td class="n">—</td><td class="n">' +
        Calc.fmt(res.fee, 2) + '</td></tr><tr class="hl"><td>الإجمالي (' + Calc.fmt(res.kwh, 0) +
        ' ك.و.س)</td><td class="n">—</td><td class="n">' + Calc.fmt(res.total, 2) + '</td></tr>');
      if (res.next && res.kwh > 0 && isFinite(res.next.upTo)) {
        var top = res.next.upTo;
        var atTop = Calc.electricity(top).total;
        var after = Calc.electricity(top + 1).total;
        UI.show('jumpNote', true);
        UI.setHTML('jumpNote', '<b>قفزة الشريحة:</b> عند ' + Calc.fmt(top, 0) + ' ك.و.س الفاتورة ' +
          Calc.fmt(atTop, 2) + ' ج.م، وأول كيلو بعدها (' + Calc.fmt(top + 1, 0) + ' ك.و.س) بيرفعها لـ ' +
          Calc.fmt(after, 2) + ' ج.م، يعني زيادة ' + Calc.fmt(after - atTop, 2) + ' ج.م مقابل كيلو واحد.');
      } else {
        UI.show('jumpNote', false);
      }
    }
    UI.wire(['kwh'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'فاتورة الكهربا — حاسبات\n' +
        'الاستهلاك: ' + Calc.fmt(last.kwh, 0) + ' ك.و.س\n' +
        'الفاتورة التقديرية: ' + UI.money(last.total, 2) + '\n' +
        last.slabName + ' بسعر ' + Calc.fmt(last.price, 2) + ' ج.م للكيلو' + UI.siteUrl();
    });
    run();
  };

  /* ================= الغاز ================= */
  Pages.gas = function () {
    var last = null;
    function run() {
      var res = Calc.gas(UI.val('m3'));
      last = res;
      UI.setHTML('rTotal', Calc.fmt(res.total, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'الاستهلاك (م³)', v: Calc.fmt(res.m3, 0) },
        { k: 'الشريحة', v: res.slabName },
        { k: 'سعر المتر في شريحتك', v: UI.money(res.price, 2) },
        { k: 'متوسط سعر المتر الفعلي', v: UI.money(res.avgPrice, 2), total: true }
      ]);
      UI.setHTML('partsBody', res.parts.map(function (p) {
        return '<tr><td>' + p.name + ' — ' + Calc.fmt(p.qty, 0) + ' م³</td><td class="n">' +
          Calc.fmt(p.price, 2) + '</td><td class="n">' + Calc.fmt(p.amount, 2) + '</td></tr>';
      }).join('') + '<tr class="hl"><td>الإجمالي</td><td class="n">—</td><td class="n">' +
        Calc.fmt(res.total, 2) + '</td></tr>');
    }
    UI.wire(['m3'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'فاتورة الغاز — حاسبات\n' +
        'الاستهلاك: ' + Calc.fmt(last.m3, 0) + ' متر مكعب\n' +
        'الفاتورة التقديرية: ' + UI.money(last.total, 2) + '\n' +
        last.slabName + ' بسعر ' + Calc.fmt(last.price, 2) + ' ج.م للمتر' + UI.siteUrl();
    });
    run();
  };

  /* ================= التقسيط ================= */
  Pages.installment = function () {
    var last = null;
    function run() {
      var res = Calc.installment({
        price: UI.val('price'), down: UI.val('down'), months: UI.val('months'),
        adminPct: UI.val('admin'), fixedFee: UI.val('fixed')
      });
      last = res;
      if (!res) {
        UI.setHTML('rMonthly', '—');
        UI.setRows(UI.$('rows'), []);
        return;
      }
      UI.setHTML('rMonthly', Calc.fmt(res.monthly, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'المبلغ الممول (بعد المقدم)', v: UI.money(res.financed, 0) },
        { k: 'المصاريف الإدارية', v: UI.money(res.admin, 2) },
        { k: 'الرسوم الثابتة', v: UI.money(res.fixedFee, 0) },
        { k: 'إجمالي المقسط (بدون المقدم)', v: UI.money(res.totalFinanced, 2) },
        { k: 'إجمالي اللي هتدفعه (مع المقدم)', v: UI.money(res.totalPaid, 2) },
        { k: 'الزيادة عن سعر السلعة', v: UI.money(res.extra, 2) + ' · ' + Calc.fmt(res.extraPct, 1) + '٪', total: true }
      ]);
    }
    UI.wire(['price', 'down', 'months', 'admin', 'fixed'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'حاسبة التقسيط — حاسبات\n' +
        'سعر السلعة: ' + UI.money(last.price, 0) + '\n' +
        'المقدم: ' + UI.money(last.down, 0) + '\n' +
        'القسط الشهري: ' + UI.money(last.monthly, 2) + ' لمدة ' + Calc.fmt(+UI.val('months'), 0) + ' شهر\n' +
        'إجمالي المدفوع: ' + UI.money(last.totalPaid, 2) + ' (زيادة ' + Calc.fmt(last.extraPct, 1) + '٪)' + UI.siteUrl();
    });
    run();
  };

  /* ================= الزكاة ================= */
  Pages.zakat = function () {
    var last = null;
    function run() {
      var res = Calc.zakat({
        cash: UI.val('cash'), gold: UI.val('gold'), silver: UI.val('silver'),
        stocks: UI.val('stocks'), goods: UI.val('goods'), receivables: UI.val('receivables'),
        debts: UI.val('debts'), goldGram: UI.val('goldGram')
      });
      last = res;
      UI.setHTML('rDue', res.reached ? Calc.fmt(res.due, 2) : '0');
      UI.setRows(UI.$('rows'), [
        { k: 'إجمالي الأموال الزكوية', v: UI.money(res.assets, 0) },
        { k: 'الديون اللي عليك', v: '− ' + UI.money(res.debts, 0) },
        { k: 'صافي المال', v: UI.money(res.net, 0) },
        { k: 'النصاب (85 جرام × سعر الجرام)', v: res.nisab > 0 ? UI.money(res.nisab, 0) : 'اكتب سعر الجرام' },
        { k: 'الحالة', v: res.reached ? 'بلغ النصاب' : (res.nisab > 0 ? 'أقل من النصاب' : 'محتاج سعر الجرام') },
        { k: 'الزكاة المستحقة', v: UI.money(res.due, 2), total: true }
      ]);
      if (!res.nisab) {
        UI.show('zNote', true);
        UI.setHTML('zNote', 'اكتب سعر جرام الذهب عيار 21 النهارده عشان نعرف النصاب. سعر الجرام بيتغير يوميًا، فخده من الصاغة أو من نشرة أسعار الذهب يوم ما تحسب.');
      } else if (!res.reached) {
        UI.show('zNote', true);
        UI.setHTML('zNote', 'صافي مالك أقل من النصاب بـ ' + UI.money(res.short, 0) + '، فمفيش زكاة عليه لوحده. لو عندك ذهب أو بضائع مش محسوبة، ضيفها فوق.');
      } else {
        UI.show('zNote', false);
      }
    }
    UI.wire(['cash', 'gold', 'silver', 'stocks', 'goods', 'receivables', 'debts', 'goldGram'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'حاسبة زكاة المال — حاسبات\n' +
        'صافي المال: ' + UI.money(last.net, 0) + '\n' +
        'النصاب: ' + UI.money(last.nisab, 0) + '\n' +
        'الزكاة المستحقة: ' + UI.money(last.due, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= الميراث ================= */
  Pages.inheritance = function () {
    var last = null;
    function run() {
      var res = Calc.inheritance({
        estate: UI.val('estate'), debts: UI.val('debts'), wasiyya: UI.val('wasiyya'),
        husband: UI.chk('husband'), wives: UI.val('wives'),
        father: UI.chk('father'), mother: UI.chk('mother'),
        grandfather: UI.chk('grandfather'), grandmother: UI.chk('grandmother'),
        sons: UI.val('sons'), daughters: UI.val('daughters'),
        fullBrothers: UI.val('fullBrothers'), fullSisters: UI.val('fullSisters'),
        paternalBrothers: UI.val('paternalBrothers'), paternalSisters: UI.val('paternalSisters'),
        maternal: UI.val('maternal')
      });
      last = res;
      if (res.error) {
        UI.setHTML('rShare', '—');
        UI.setRows(UI.$('rows'), []);
        UI.show('inhNote', true);
        UI.setHTML('inhNote', res.error);
        UI.setHTML('sharesBody', '<tr><td colspan="4">' + res.error + '</td></tr>');
        return;
      }
      UI.show('inhNote', res.mode === 'عول');
      if (res.mode === 'عول') {
        UI.setHTML('inhNote', 'الأنصبة الشرعية زادت عن التركة، فاتعملت قسمة عول: كل نصيب بينقص بنفس النسبة عشان يغطي التركة.');
      }
      UI.setHTML('rShare', UI.money(res.net, 0));
      UI.setRows(UI.$('rows'), [
        { k: 'التركة بعد الديون والمصاريف', v: UI.money(res.gross, 0) },
        { k: 'الوصية (بحد أقصى الثلث)', v: res.wasiyya ? UI.money(res.wasiyya, 0) : 'مفيش' },
        { k: 'التركة اللي بتتقسم', v: UI.money(res.net, 0) },
        { k: 'نوع القسمة', v: res.mode || 'فروض بس', total: true }
      ]);
      UI.setHTML('sharesBody', res.shares.map(function (s) {
        return '<tr><td>' + s.label + (s.count > 1 ? ' (' + s.count + ')' : '') + '</td><td class="n">' +
          Calc.frac(s.share) + '</td><td class="n">' + Calc.fmt(s.share * 100, 1) + '٪</td><td class="n">' +
          Calc.fmt(s.amount, 0) + '</td></tr>';
      }).join(''));
    }
    UI.wire(['estate', 'debts', 'wasiyya', 'wives', 'sons', 'daughters', 'fullBrothers', 'fullSisters',
      'paternalBrothers', 'paternalSisters', 'maternal', 'husband', 'father', 'mother', 'grandfather', 'grandmother'], run);
    UI.bindShare(function () {
      if (!last || last.error) return '';
      return 'حاسبة الميراث — حاسبات\n' +
        'التركة اللي بتتقسم: ' + UI.money(last.net, 0) + '\n' +
        last.shares.map(function (s) { return s.label + ': ' + Calc.fmt(s.amount, 0) + ' ج.م'; }).join('\n') + UI.siteUrl();
    });
    run();
  };

  /* ================= إيجار مقابل تمليك ================= */
  Pages.rentbuy = function () {
    var last = null;
    function run() {
      var res = Calc.rentVsBuy({
        price: UI.val('price'), down: UI.val('down'), termYears: UI.val('termYears'),
        monthly: UI.val('monthly'), rent: UI.val('rent'), rentInc: UI.val('rentInc'),
        growth: UI.val('growth'), horizon: UI.val('horizon')
      });
      last = res;
      if (!res) {
        UI.setHTML('rDiff', '—');
        UI.setRows(UI.$('rows'), []);
        return;
      }
      var a = res.at;
      var better = a.diff >= 0;
      UI.setHTML('hzLabel', res.horizon);
      UI.setHTML('rDiff', (better ? '+' : '−') + Calc.fmt(Math.abs(a.diff), 0));
      UI.setRows(UI.$('rows'), [
        { k: 'دفعت كاش في التمليك خلال ' + res.horizon + ' سنة', v: UI.money(a.buyPaid, 0) },
        { k: 'قيمة الوحدة بعد ' + res.horizon + ' سنة (تقديري)', v: UI.money(a.value, 0) },
        { k: 'المتبقي عليك من الأقساط', v: UI.money(a.remaining, 0) },
        { k: 'صافي ملكيتك (القيمة − المتبقي)', v: UI.money(a.equity, 0) },
        { k: 'صافي مركزك في التمليك (الملكية − المدفوع)', v: UI.money(a.buyPosition, 0) },
        { k: 'صافي مركزك لو إجرت (سالب الإيجار)', v: UI.money(a.rentPosition, 0) },
        { k: better ? 'الفرق لصالح التمليك' : 'الفرق لصالح الإيجار', v: UI.money(Math.abs(a.diff), 0), total: true }
      ]);
      UI.setHTML('rbNote', res.breakEven
        ? 'نقطة التعادل: بعد حوالي ' + res.breakEven + ' سنة، صافي ملكيتك في التمليك بيعدّي إجمالي اللي كنت هتدفعه إيجار.'
        : 'بالإعدادات دي التمليك مش بيوصل لنقطة تعادل خلال 40 سنة.');
      UI.setHTML('rbBody', res.rows.map(function (r) {
        return '<tr><td>' + r.year + '</td><td class="n">' + Calc.fmt(r.buyPaid, 0) + '</td><td class="n">' +
          Calc.fmt(r.equity, 0) + '</td><td class="n">' + Calc.fmt(r.rentPaid, 0) + '</td><td class="n">' +
          (r.diff >= 0 ? '+' : '−') + Calc.fmt(Math.abs(r.diff), 0) + '</td></tr>';
      }).join(''));
    }
    UI.wire(['price', 'down', 'termYears', 'monthly', 'rent', 'rentInc', 'growth', 'horizon'], run);
    UI.bindShare(function () {
      if (!last) return '';
      var a = last.at;
      return 'إيجار ولا تمليك؟ — حاسبات\n' +
        'بعد ' + last.horizon + ' سنة:\n' +
        'صافي ملكيتك في التمليك: ' + UI.money(a.equity, 0) + '\n' +
        'اللي دفعته كاش: ' + UI.money(a.buyPaid, 0) + '\n' +
        'إجمالي الإيجار: ' + UI.money(a.rentPaid, 0) + '\n' +
        'الفرق: ' + UI.money(Math.abs(a.diff), 0) + (a.diff >= 0 ? ' لصالح التمليك' : ' لصالح الإيجار') + UI.siteUrl();
    });
    run();
  };


  /* ================= الادخار ================= */
  Pages.savings = function () {
    var last = null;
    function run() {
      var res = Calc.savings({
        monthly: UI.val('monthly'), initial: UI.val('initial'), years: UI.val('years'),
        rate: UI.val('rate'), target: UI.val('target')
      });
      last = res;
      UI.setHTML('rTotal', Calc.fmt(res.total, 0));
      UI.setRows(UI.$('rows'), [
        { k: 'إجمالي اللي هتدفعه من جيبك', v: UI.money(res.contributed, 0) },
        { k: 'الفايدة اللي هتكسبها', v: UI.money(res.interest, 0) },
        { k: 'هتوصل لهدفك في', v: res.monthsToTarget ? res.monthsToTarget + ' شهر (' + (res.monthsToTarget / 12).toFixed(1) + ' سنة)' : 'مش هتوصل في 100 سنة' },
        { k: 'محتاج تدخر شهريًا للهدف في المدة', v: res.requiredMonthly != null ? UI.money(res.requiredMonthly, 0) : '—', total: true }
      ]);
      if (res.target > 0 && res.total < res.target) {
        UI.show('sNote', true);
        UI.setHTML('sNote', 'بالإعدادات دي هتوصل لـ ' + UI.money(res.total, 0) + ' بعد ' + res.years + ' سنة، وده أقل من هدفك بـ ' + UI.money(res.target - res.total, 0) + '. زوّد الدفعة الشهرية أو المدة.');
      } else {
        UI.show('sNote', false);
      }
    }
    UI.wire(['monthly', 'initial', 'years', 'rate', 'target'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'حاسبة الادخار — حاسبات\n' +
        'بدخر ' + UI.money(last.monthly, 0) + ' كل شهر بعائد ' + Calc.fmt(last.rate, 1) + '٪\n' +
        'بعد ' + last.years + ' سنة: ' + UI.money(last.total, 0) + '\n' +
        'منها فايدة ' + UI.money(last.interest, 0) + UI.siteUrl();
    });
    run();
  };

  /* ================= الخصم ================= */
  Pages.discount = function () {
    var last = null;
    function run() {
      var res = Calc.discount({ price: UI.val('price'), discountPct: UI.val('discountPct'), extraPct: UI.val('extraPct') });
      last = res;
      UI.setHTML('rFinal', Calc.fmt(res.final, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'السعر الأصلي', v: UI.money(res.price, 2) },
        { k: 'السعر بعد خصم ' + Calc.fmt(res.discountPct, 0) + '٪', v: UI.money(res.afterFirst, 2) },
        { k: 'إجمالي التوفير', v: UI.money(res.saved, 2) },
        { k: 'النسبة اللي وفّرتها فعلًا', v: Calc.fmt(res.effectivePct, 1) + '٪', total: true }
      ]);
    }
    UI.wire(['price', 'discountPct', 'extraPct'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'حاسبة الخصم — حاسبات\n' +
        'السعر قبل الخصم: ' + UI.money(last.price, 2) + '\n' +
        'بعد خصم ' + Calc.fmt(last.discountPct, 0) + '٪' + (last.extraPct ? ' وخصم إضافي ' + Calc.fmt(last.extraPct, 0) + '٪' : '') + ': ' + UI.money(last.final, 2) + '\n' +
        'وفّرت ' + UI.money(last.saved, 2) + ' (' + Calc.fmt(last.effectivePct, 1) + '٪)' + UI.siteUrl();
    });
    run();
  };

  /* ================= القيمة المضافة ================= */
  Pages.vat = function () {
    var last = null;
    function run() {
      var res = Calc.vat({ amount: UI.val('amount'), mode: UI.val('mode'), rate: UI.val('rate') });
      last = res;
      UI.setHTML('rVat', Calc.fmt(res.vat, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'السعر قبل الضريبة', v: UI.money(res.base, 2) },
        { k: 'قيمة الضريبة (' + Calc.fmt(res.rate, 0) + '٪)', v: UI.money(res.vat, 2) },
        { k: 'الإجمالي شامل الضريبة', v: UI.money(res.total, 2), total: true }
      ]);
    }
    UI.wire(['amount', 'mode', 'rate'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'حاسبة ضريبة القيمة المضافة — حاسبات\n' +
        'السعر قبل الضريبة: ' + UI.money(last.base, 2) + '\n' +
        'الضريبة ' + Calc.fmt(last.rate, 0) + '٪: ' + UI.money(last.vat, 2) + '\n' +
        'الإجمالي: ' + UI.money(last.total, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= نهاية الخدمة ================= */
  Pages.eos = function () {
    var last = null;
    function run() {
      var res = Calc.endOfService({ wage: UI.val('wage'), years: UI.val('years'), kind: UI.val('kind') });
      last = res;
      UI.setHTML('rAmount', Calc.fmt(res.amount, 0));
      UI.setRows(UI.$('rows'), [
        { k: 'آخر أجر شهري', v: UI.money(res.wage, 0) },
        { k: 'سنوات الخدمة', v: Calc.fmt(res.years, 1) + ' سنة' },
        { k: 'المكافأة تساوي', v: Calc.fmt(res.monthsOfWage, 2) + ' شهر من الأجر' },
        { k: 'المعادلة المطبقة', v: res.formula, total: true }
      ]);
    }
    UI.wire(['wage', 'years', 'kind'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'مكافأة نهاية الخدمة — حاسبات\n' +
        'آخر أجر: ' + UI.money(last.wage, 0) + '\n' +
        'سنوات الخدمة: ' + Calc.fmt(last.years, 1) + '\n' +
        'المكافأة: ' + UI.money(last.amount, 0) + UI.siteUrl();
    });
    run();
  };


  /* ================= الميزانية ================= */
  Pages.budget = function () {
    var last = null;
    function run() {
      var res = Calc.budget({
        income: UI.val('income'), housing: UI.val('housing'), bills: UI.val('bills'),
        debts: UI.val('debts'), food: UI.val('food'), transport: UI.val('transport'),
        health: UI.val('health'), other: UI.val('other')
      });
      last = res;
      var deficit = res.left < 0;
      UI.setHTML('rLeftLabel', deficit ? 'العجز في آخر الشهر' : 'الفاضل في آخر الشهر');
      UI.setHTML('rLeft', (deficit ? '−' : '') + Calc.fmt(Math.abs(res.left), 0));
      UI.setRows(UI.$('rows'), [
        { k: 'دخل الشهر', v: UI.money(res.income, 0) },
        { k: 'إجمالي المصاريف', v: UI.money(res.total, 0) },
        { k: 'المصاريف كنسبة من الدخل', v: Calc.fmt(res.pct, 1) + '٪' },
        { k: deficit ? 'عجز' : 'الفاضل كنسبة من الدخل', v: Calc.fmt(Math.abs(res.savingsPct), 1) + '٪', total: true }
      ]);
      UI.setHTML('budgetBody', res.items.filter(function (i) { return i.amount > 0; }).map(function (i) {
        return '<tr><td>' + i.label + '</td><td class="n">' + Calc.fmt(i.amount, 0) + '</td><td class="n">' + Calc.fmt(i.pct, 1) + '٪</td></tr>';
      }).join(''));
      if (res.biggest) {
        UI.show('bNote', true);
        UI.setHTML('bNote', '<b>أكبر بند:</b> ' + res.biggest.label + ' بـ' + UI.money(res.biggest.amount, 0) + '، يعني ' + Calc.fmt(res.biggest.pct, 1) + '٪ من دخلك. لو قلّلته 10٪ هتوفر ' + UI.money(res.biggest.amount * 0.1, 0) + ' في الشهر.');
      } else {
        UI.show('bNote', false);
      }
    }
    UI.wire(['income', 'housing', 'bills', 'debts', 'food', 'transport', 'health', 'other'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'ميزانية البيت — حاسبات\n' +
        'الدخل: ' + UI.money(last.income, 0) + '\n' +
        'المصاريف: ' + UI.money(last.total, 0) + ' (' + Calc.fmt(last.pct, 0) + '٪)\n' +
        (last.left >= 0 ? 'الفاضل: ' + UI.money(last.left, 0) : 'العجز: ' + UI.money(-last.left, 0)) + UI.siteUrl();
    });
    run();
  };

  /* ================= قدرة الاستدانة ================= */
  Pages.borrow = function () {
    var last = null;
    function run() {
      var res = Calc.borrow({
        income: UI.val('income'), existing: UI.val('existing'), dbrPct: UI.val('dbrPct'),
        rate: UI.val('rate'), years: UI.val('years')
      });
      last = res;
      UI.setHTML('rLoan', Calc.fmt(res.maxLoan, 0));
      UI.setRows(UI.$('rows'), [
        { k: 'أقصى قسط شهري تقدر عليه', v: UI.money(res.maxInstallment, 0) },
        { k: 'إجمالي الالتزامات بعد القرض الجديد', v: UI.money(res.allowed, 0) + ' (' + Calc.fmt(res.burdenPct, 1) + '٪ من الدخل)' },
        { k: 'إجمالي اللي هتدفعه على المدة', v: UI.money(res.totalPaid, 0) },
        { k: 'إجمالي الفايدة', v: UI.money(res.interest, 0), total: true }
      ]);
    }
    UI.wire(['income', 'existing', 'dbrPct', 'rate', 'years'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'قدرة الاستدانة — حاسبات\n' +
        'الدخل: ' + UI.money(last.income, 0) + '\n' +
        'أقصى قسط: ' + UI.money(last.maxInstallment, 0) + '\n' +
        'أقصى تمويل: ' + UI.money(last.maxLoan, 0) + ' على ' + last.years + ' سنة بفايدة ' + Calc.fmt(last.rate, 1) + '٪' + UI.siteUrl();
    });
    run();
  };


  /* ================= الساعات الإضافية ================= */
  Pages.overtime = function () {
    var last = null;
    function run() {
      var res = Calc.overtime({
        wage: UI.val('wage'), dailyHours: UI.val('dailyHours'), workDays: UI.val('workDays'),
        dayHours: UI.val('dayHours'), nightHours: UI.val('nightHours')
      });
      last = res;
      UI.setHTML('rTotal', Calc.fmt(res.total, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'أجر الساعة', v: UI.money(res.hourly, 2) },
        { k: 'ساعات نهارية (' + Calc.fmt(res.dayHours, 0) + ') بزيادة 35٪', v: UI.money(res.dayPay, 2) },
        { k: 'ساعات ليلية (' + Calc.fmt(res.nightHours, 0) + ') بزيادة 70٪', v: UI.money(res.nightPay, 2) },
        { k: 'إجمالي ساعات إضافية', v: Calc.fmt(res.hours, 0) + ' ساعة', total: true }
      ]);
    }
    UI.wire(['wage', 'dailyHours', 'workDays', 'dayHours', 'nightHours'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'الساعات الإضافية — حاسبات\n' +
        'أجر الساعة: ' + UI.money(last.hourly, 2) + '\n' +
        'قيمة الساعات الإضافية: ' + UI.money(last.total, 2) + '\n' +
        '(' + Calc.fmt(last.dayHours, 0) + ' نهارًا و' + Calc.fmt(last.nightHours, 0) + ' ليلًا)' + UI.siteUrl();
    });
    run();
  };

  /* ================= كهربا المحلات ================= */
  Pages.shops = function () {
    var last = null;
    function run() {
      var res = Calc.shopElectricity(UI.val('kwh'));
      last = res;
      UI.setHTML('rTotal', Calc.fmt(res.total, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'قيمة الاستهلاك', v: UI.money(res.energy, 2) },
        { k: 'مقابل خدمة العملاء', v: UI.money(res.fee, 0) },
        { k: 'الشريحة', v: res.slabName },
        { k: 'سعر الكيلو في شريحتك', v: UI.money(res.price, 2) },
        { k: 'متوسط سعر الكيلو الفعلي', v: UI.money(res.avgPrice, 2), total: true }
      ]);
      UI.setHTML('partsBody', '<tr><td>استهلاك ' + Calc.fmt(res.kwh, 0) + ' ك.و.س</td><td class="n">' +
        Calc.fmt(res.price, 2) + '</td><td class="n">' + Calc.fmt(res.energy, 2) + '</td></tr>' +
        '<tr><td>مقابل خدمة العملاء</td><td class="n">—</td><td class="n">' + Calc.fmt(res.fee, 2) + '</td></tr>' +
        '<tr class="hl"><td>الإجمالي</td><td class="n">—</td><td class="n">' + Calc.fmt(res.total, 2) + '</td></tr>');
      if (res.next && res.kwh > 0 && isFinite(res.next.upTo)) {
        var top = res.next.upTo;
        var atTop = Calc.shopElectricity(top).total;
        var after = Calc.shopElectricity(top + 1).total;
        UI.show('jumpNote', true);
        UI.setHTML('jumpNote', '<b>قفزة الشريحة:</b> عند ' + Calc.fmt(top, 0) + ' ك.و.س الفاتورة ' + Calc.fmt(atTop, 2) +
          ' ج.م، وأول كيلو بعدها (' + Calc.fmt(top + 1, 0) + ') بيرفعها لـ ' + Calc.fmt(after, 2) +
          ' ج.م، يعني زيادة ' + Calc.fmt(after - atTop, 2) + ' ج.م مقابل كيلو واحد.');
      } else {
        UI.show('jumpNote', false);
      }
    }
    UI.wire(['kwh'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'كهربا المحل — حاسبات\n' +
        'الاستهلاك: ' + Calc.fmt(last.kwh, 0) + ' ك.و.س\n' +
        'الفاتورة التقديرية: ' + UI.money(last.total, 2) + '\n' +
        last.slabName + ' بسعر ' + Calc.fmt(last.price, 2) + ' ج.م للكيلو' + UI.siteUrl();
    });
    run();
  };


  /* ================= الإهلاك ================= */
  Pages.depreciation = function () {
    var last = null;
    function run() {
      var res = Calc.depreciation({
        cost: UI.val('cost'), salvage: UI.val('salvage'), years: UI.val('years'), method: UI.val('method')
      });
      last = res;
      UI.setHTML('rFirst', Calc.fmt(res.firstYear, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'تكلفة الأصل', v: UI.money(res.cost, 0) },
        { k: 'قيمة الخردة', v: UI.money(res.salvage, 0) },
        { k: 'إجمالي الإهلاك على العمر كله', v: UI.money(res.total, 0) },
        { k: 'القيمة الدفترية في آخر سنة', v: UI.money(res.rows[res.rows.length - 1].book, 0), total: true }
      ]);
      UI.setHTML('depBody', res.rows.map(function (r) {
        return '<tr><td>' + r.year + '</td><td class="n">' + Calc.fmt(r.dep, 2) + '</td><td class="n">' +
          Calc.fmt(r.acc, 2) + '</td><td class="n">' + Calc.fmt(r.book, 2) + '</td></tr>';
      }).join(''));
    }
    UI.wire(['cost', 'salvage', 'years', 'method'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'إهلاك الأصول — حاسبات\n' +
        'تكلفة: ' + UI.money(last.cost, 0) + ' · عمر ' + last.years + ' سنة\n' +
        'إهلاك السنة الأولى: ' + UI.money(last.firstYear, 2) + '\n' +
        'إجمالي الإهلاك: ' + UI.money(last.total, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= الشركاء ================= */
  Pages.partner = function () {
    var last = null;
    function read() {
      return [1, 2, 3, 4].map(function (i) {
        return { name: UI.val('n' + i), capital: UI.val('c' + i), pct: UI.val('p' + i) };
      });
    }
    function run() {
      var res = Calc.partners({ profit: UI.val('profit'), partners: read() });
      last = res;
      UI.setHTML('rTotal', Calc.fmt(res.totalShare, 0));
      UI.setRows(UI.$('rows'), [
        { k: 'صافي الربح', v: UI.money(res.profit, 0) },
        { k: 'إجمالي رأس المال', v: UI.money(res.totalCapital, 0) },
        { k: 'مجموع النسب', v: Calc.fmt(res.totalPct, 1) + '٪' + (res.totalPct > 100.5 ? ' (زيادة — راجع الاتفاق)' : '') },
        { k: 'عدد الشركاء', v: String(res.rows.length), total: true }
      ]);
      UI.setHTML('pBody', res.rows.map(function (r) {
        return '<tr><td>' + r.name + '</td><td class="n">' + Calc.fmt(r.capital, 0) + '</td>' +
          '<td class="n">' + Calc.fmt(r.pct, 1) + '٪</td><td class="n">' + Calc.fmt(r.share, 0) + '</td></tr>';
      }).join(''));
    }
    UI.wire(['profit', 'n1', 'c1', 'p1', 'n2', 'c2', 'p2', 'n3', 'c3', 'p3', 'n4', 'c4', 'p4'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'نصيب الشركاء — حاسبات\n' +
        'صافي الربح: ' + UI.money(last.profit, 0) + '\n' +
        last.rows.map(function (r) { return r.name + ': ' + Calc.fmt(r.share, 0) + ' ج.م (' + Calc.fmt(r.pct, 1) + '٪)'; }).join('\n') + UI.siteUrl();
    });
    run();
  };

  /* ================= شيت المرتبات ================= */
  Pages.payroll = function () {
    var people = [
      { name: 'موظف 1', gross: 8500 },
      { name: 'موظف 2', gross: 20000 }
    ];
    var last = null;

    function render() {
      var body = UI.$('payBody');
      body.innerHTML = people.map(function (p, i) {
        var s = Calc.salary({ gross: p.gross, insured: true });
        return '<tr>' +
          '<td><input type="text" data-i="' + i + '" data-k="name" value="' + (p.name || '').replace(/"/g, '&quot;') + '" placeholder="الاسم"></td>' +
          '<td class="n"><input type="number" data-i="' + i + '" data-k="gross" value="' + (p.gross || '') + '" min="0" step="100" inputmode="decimal"></td>' +
          '<td class="n">' + Calc.fmt(s.insurance, 2) + '</td>' +
          '<td class="n">' + Calc.fmt(s.monthlyTax, 2) + '</td>' +
          '<td class="n"><b>' + Calc.fmt(s.net, 2) + '</b></td>' +
          '<td><button class="del" data-del="' + i + '" type="button" title="احذف">×</button></td>' +
          '</tr>';
      }).join('');
      totals();
    }

    function totals() {
      var gross = 0, ins = 0, tax = 0, net = 0;
      people.forEach(function (p) {
        var s = Calc.salary({ gross: p.gross, insured: true });
        gross += s.gross; ins += s.insurance; tax += s.monthlyTax; net += s.net;
      });
      last = { count: people.length, gross: gross, ins: ins, tax: tax, net: net };
      UI.setHTML('rTotalNet', Calc.fmt(net, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'عدد الموظفين', v: String(people.length) },
        { k: 'إجمالي المرتبات', v: UI.money(gross, 2) },
        { k: 'إجمالي التأمينات (حصة الموظف)', v: UI.money(ins, 2) },
        { k: 'إجمالي الضريبة', v: UI.money(tax, 2), total: true }
      ]);
    }

    UI.$('payBody').addEventListener('input', function (e) {
      var t = e.target;
      if (!t.dataset || t.dataset.i == null) return;
      var i = +t.dataset.i;
      if (t.dataset.k === 'gross') people[i].gross = +t.value || 0;
      else people[i].name = t.value;
      var s = Calc.salary({ gross: people[i].gross, insured: true });
      var cells = t.closest('tr').children;
      cells[2].textContent = Calc.fmt(s.insurance, 2);
      cells[3].textContent = Calc.fmt(s.monthlyTax, 2);
      cells[4].innerHTML = '<b>' + Calc.fmt(s.net, 2) + '</b>';
      totals();
    });

    UI.$('payBody').addEventListener('click', function (e) {
      var d = e.target.dataset && e.target.dataset.del;
      if (d == null) return;
      people.splice(+d, 1);
      if (!people.length) people.push({ name: 'موظف 1', gross: 0 });
      render();
    });

    UI.$('addRow').addEventListener('click', function () {
      if (people.length >= 30) return;
      people.push({ name: 'موظف ' + (people.length + 1), gross: 0 });
      render();
    });

    UI.bindShare(function () {
      if (!last) return '';
      return 'شيت المرتبات — حاسبات\n' +
        'عدد الموظفين: ' + last.count + '\n' +
        'إجمالي المرتبات: ' + UI.money(last.gross, 2) + '\n' +
        'التأمينات: ' + UI.money(last.ins, 2) + '\n' +
        'الضريبة: ' + UI.money(last.tax, 2) + '\n' +
        'إجمالي الصافي: ' + UI.money(last.net, 2) + UI.siteUrl();
    });

    render();
  };


  /* ================= صفحات الحالات (سيناريوهات) ================= */
  // نفس محرك القرض والمرتب، بأرقام مبدئية مختلفة في الصفحة
  Pages['loan-100k'] = Pages.loan;
  Pages['car-loan'] = Pages.loan;
  Pages['salary-15k'] = Pages.salary;
  Pages['salary-10k'] = Pages.salary;

  /* ================= تقسيط الموبايل ================= */
  Pages['phone-installment'] = function () {
    var last = null;
    function run() {
      var res = Calc.installment({
        price: UI.val('price'), down: UI.val('down'), months: UI.val('months'),
        adminPct: UI.val('adminPct'), fixedFee: UI.val('fixedFee')
      });
      last = res;
      if (!res) {
        UI.setHTML('rMonthly', '—');
        UI.setRows(UI.$('rows'), []);
        return;
      }
      UI.setHTML('rMonthly', Calc.fmt(res.monthly, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'المبلغ المقسط بعد المقدم', v: UI.money(res.financed, 2) },
        { k: 'المصاريف الإدارية والثابتة', v: UI.money(res.fees, 2) },
        { k: 'إجمالي المدفوع مع المقدم', v: UI.money(res.totalPaid, 2) },
        { k: 'الزيادة عن سعر الكاش', v: UI.money(res.extra, 2) + ' (' + Calc.fmt(res.extraPct, 2) + '٪)', total: true }
      ]);
    }
    UI.wire(['price', 'down', 'months', 'adminPct', 'fixedFee'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'حاسبة تقسيط الموبايل — حاسبات\n' +
        'سعر الجهاز: ' + UI.money(last.price, 0) + '\n' +
        'المقدم: ' + UI.money(last.down, 0) + '\n' +
        'القسط الشهري: ' + UI.money(last.monthly, 2) + '\n' +
        'إجمالي المدفوع: ' + UI.money(last.totalPaid, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= مكافأة نهاية الخدمة ================= */
  Pages['eos-5years'] = function () {
    var last = null;
    function run() {
      var res = Calc.endOfService({ wage: UI.val('wage'), years: UI.val('years'), kind: UI.val('kind') });
      last = res;
      UI.setHTML('rAmount', Calc.fmt(res.amount, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'الأجر الشهري', v: UI.money(res.wage, 2) },
        { k: 'مدة الخدمة', v: Calc.fmt(res.years, 1) + ' سنة' },
        { k: 'المعادلة', v: res.formula },
        { k: 'المكافأة بكام شهر أجر', v: Calc.fmt(res.monthsOfWage, 2) + ' شهر', total: true }
      ]);
    }
    UI.wire(['wage', 'years', 'kind'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'حاسبة مكافأة نهاية الخدمة — حاسبات\n' +
        'الأجر: ' + UI.money(last.wage, 0) + '\n' +
        'المدة: ' + Calc.fmt(last.years, 1) + ' سنة\n' +
        'المكافأة: ' + UI.money(last.amount, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= زكاة الذهب ================= */
  Pages['gold-zakat'] = function () {
    var last = null;
    function run() {
      var res = Calc.goldZakat({
        grams: UI.val('grams'), karat: UI.val('karat'), gramPrice21: UI.val('gramPrice21'),
        otherCash: UI.val('otherCash'), debts: UI.val('debts')
      });
      last = res;
      UI.setHTML('rDue', res.gramPrice21 > 0 ? Calc.fmt(res.due, 2) : '—');
      UI.setRows(UI.$('rows'), [
        { k: 'قيمة الذهب', v: UI.money(res.goldValue, 2) },
        { k: 'النصاب (85 جرام عيار 21)', v: res.gramPrice21 > 0 ? UI.money(res.nisab, 2) : 'اكتب سعر الجرام' },
        { k: 'الإجمالي بعد الديون', v: UI.money(res.net, 2) },
        { k: 'الحالة', v: res.reached ? 'وصل النصاب، والزكاة 2.5٪' : (res.gramPrice21 > 0 ? 'أقل من النصاب بـ ' + UI.money(res.short, 2) : 'محتاج سعر الجرام') },
        { k: 'الزكاة على الذهب لوحده', v: UI.money(res.dueGoldOnly, 2), total: true }
      ]);
    }
    UI.wire(['grams', 'karat', 'gramPrice21', 'otherCash', 'debts'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'حاسبة زكاة الذهب — حاسبات\n' +
        'الوزن: ' + Calc.fmt(last.grams, 0) + ' جرام عيار ' + last.karat + '\n' +
        'قيمة الذهب: ' + UI.money(last.goldValue, 0) + '\n' +
        'الزكاة: ' + UI.money(last.due, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= عائد الشهادة ================= */
  Pages['certificate'] = function () {
    var last = null;
    function run() {
      var res = Calc.certificate({ amount: UI.val('amount'), rate: UI.val('rate'), years: UI.val('years') });
      last = res;
      UI.setHTML('rMonthly', Calc.fmt(res.monthly, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'العائد السنوي', v: UI.money(res.perYear, 2) },
        { k: 'إجمالي العائد المدفوع في المدة', v: UI.money(res.total, 2) },
        { k: 'قيمة الشهادة لو العائد مدفوع', v: UI.money(res.maturitySimple, 2) },
        { k: 'قيمة الشهادة لو العائد تراكمي', v: UI.money(res.maturityCompound, 2) },
        { k: 'الفرق لصالح التراكمي', v: UI.money(res.compoundExtra, 2), total: true }
      ]);
    }
    UI.wire(['amount', 'rate', 'years'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'حاسبة عائد الشهادة البنكية — حاسبات\n' +
        'المبلغ: ' + UI.money(last.amount, 0) + '\n' +
        'العائد الشهري: ' + UI.money(last.monthly, 2) + '\n' +
        'إجمالي العائد: ' + UI.money(last.total, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= غاز الأسرة ================= */
  Pages['gas-family'] = function () {
    var last = null;
    function run() {
      var res = Calc.gas(UI.val('m3'));
      var persons = Math.max(1, +UI.val('persons') || 1);
      last = res;
      UI.setHTML('rTotal', Calc.fmt(res.total, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'الاستهلاك', v: Calc.fmt(res.m3, 0) + ' متر مكعب' },
        { k: 'الشريحة', v: res.slabName + ' (سعر المتر ' + Calc.fmt(res.price, 2) + ' ج.م)' },
        { k: 'قيمة الغاز', v: UI.money(res.energy, 2) },
        { k: 'نصيب الفرد', v: UI.money(res.total / persons, 2) },
        { k: 'متر مكعب للفرد', v: Calc.fmt(res.m3 / persons, 1), total: true }
      ]);
    }
    UI.wire(['m3', 'persons'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'حاسبة فاتورة الغاز — حاسبات\n' +
        'الاستهلاك: ' + Calc.fmt(last.m3, 0) + ' متر مكعب\n' +
        'الفاتورة: ' + UI.money(last.total, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= كهربا 200 كيلوواط ================= */
  Pages['electricity-200'] = function () {
    var last = null;
    function run() {
      var res = Calc.electricity(UI.val('kwh'));
      last = res;
      UI.setHTML('rTotal', Calc.fmt(res.total, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'الشريحة', v: res.slabName + ' (سعر الكيلو ' + Calc.fmt(res.price, 2) + ' ج.م)' },
        { k: 'قيمة الاستهلاك', v: UI.money(res.energy, 2) },
        { k: 'مقابل خدمة العملاء', v: UI.money(res.fee, 2) },
        { k: 'متوسط سعر الكيلوواط', v: Calc.fmt(res.avgPrice, 2) + ' ج.م', total: true }
      ]);
    }
    UI.wire(['kwh'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'حاسبة فاتورة الكهربا — حاسبات\n' +
        'الاستهلاك: ' + Calc.fmt(last.kwh, 0) + ' كيلوواط\n' +
        'الفاتورة: ' + UI.money(last.total, 2) + UI.siteUrl();
    });
    run();
  };


  /* ================= الخصم من المنبع ================= */
  Pages['withholding'] = function () {
    var last = null;
    function run() {
      var res = Calc.withholding({
        amount: UI.val('amount'), rateKey: UI.val('rateKey'),
        vat: UI.chk('vat'), exempt: UI.chk('exempt')
      });
      last = res;
      UI.setHTML('rWithheld', Calc.fmt(res.withheld, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'نوع التعامل', v: res.label + ' (' + Calc.fmt(res.rate, 0) + '٪)' },
        { k: 'صافي المستحق للمورد', v: UI.money(res.netToSupplier, 2) },
        { k: 'ضريبة القيمة المضافة', v: res.vat ? UI.money(res.vat, 2) : 'مش محتسبة' },
        { k: 'إجمالي الفاتورة', v: UI.money(res.invoiceTotal, 2) },
        { k: 'النقد اللي يستلمه المورد', v: UI.money(res.cashToSupplier, 2) },
        { k: 'الحالة', v: res.exempt ? 'معفى (النظام المبسط)' : (res.belowThreshold ? 'أقل من الحد (' + res.threshold + ' ج.م) فمفيش خصم' : 'الخصم مطبق'), total: true }
      ]);
    }
    UI.wire(['amount', 'rateKey', 'vat', 'exempt'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'حاسبة الخصم من المنبع — حاسبات\n' +
        'قيمة الفاتورة: ' + UI.money(last.amount, 0) + '\n' +
        'النسبة: ' + Calc.fmt(last.rate, 0) + '٪\n' +
        'المبلغ المخصوم: ' + UI.money(last.withheld, 2) + '\n' +
        'صافي المستحق للمورد: ' + UI.money(last.netToSupplier, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= صافي ↔ إجمالي ================= */
  Pages['grossup'] = function () {
    var last = null;
    function run() {
      var res = Calc.grossUp({ net: UI.val('net'), insured: UI.val('insured') === '1' });
      last = res;
      if (!res) {
        UI.setHTML('rGross', '—');
        UI.setRows(UI.$('rows'), []);
        return;
      }
      UI.setHTML('rGross', Calc.fmt(res.gross, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'التأمينات الاجتماعية', v: UI.money(res.insurance, 2) },
        { k: 'ضريبة كسب العمل', v: UI.money(res.tax, 2) },
        { k: 'الصافي الناتج', v: UI.money(res.net, 2) },
        { k: 'إجمالي الخصم كنسبة من الإجمالي', v: Calc.fmt(res.effectiveRate, 1) + '٪', total: true }
      ]);
    }
    UI.wire(['net', 'insured'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'حاسبة صافي ↔ إجمالي — حاسبات\n' +
        'الصافي المطلوب: ' + UI.money(last.target, 0) + '\n' +
        'الإجمالي المطلوب: ' + UI.money(last.gross, 2) + '\n' +
        'التأمينات: ' + UI.money(last.insurance, 2) + '\n' +
        'الضريبة: ' + UI.money(last.tax, 2) + UI.siteUrl();
    });
    run();
  };


  /* ================= إقرار ض.ق.م ================= */
  Pages['vat-return'] = function () {
    var last = null;
    function run() {
      var res = Calc.vatReturn({
        sales: UI.val('sales'), salesRate: UI.val('salesRate'),
        purchases: UI.val('purchases'), purchasesRate: UI.val('purchasesRate'),
        creditPrev: UI.val('creditPrev'), lateMonths: UI.val('lateMonths')
      });
      last = res;
      UI.setHTML('rPayable', Calc.fmt(res.payable, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'ضريبة المخرجات', v: UI.money(res.outVat, 2) },
        { k: 'ضريبة المدخلات', v: '− ' + UI.money(res.inVat, 2) },
        { k: 'الرصيد الدائن المرحّل', v: '− ' + UI.money(res.creditPrev, 2) },
        { k: 'الرصيد اللي يترحّل للفترة الجاية', v: UI.money(res.creditNext, 2) },
        { k: 'ضريبة إضافية للتأخير', v: UI.money(res.additional, 2) },
        { k: 'إجمالي اللي يتسدد', v: UI.money(res.totalDue, 2), total: true }
      ]);
    }
    UI.wire(['sales', 'salesRate', 'purchases', 'purchasesRate', 'creditPrev', 'lateMonths'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'حاسبة إقرار ض.ق.م — حاسبات\n' +
        'المبيعات: ' + UI.money(last.sales, 0) + '\n' +
        'ضريبة المخرجات: ' + UI.money(last.outVat, 2) + '\n' +
        'ضريبة المدخلات: ' + UI.money(last.inVat, 2) + '\n' +
        'المستحق: ' + UI.money(last.payable, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= تكلفة المخزون ================= */
  Pages['inventory-cost'] = function () {
    var last = null;
    function run() {
      var res = Calc.inventoryCost({
        openingQty: UI.val('openingQty'), openingValue: UI.val('openingValue'),
        purchaseQty: UI.val('purchaseQty'), purchaseValue: UI.val('purchaseValue'),
        soldQty: UI.val('soldQty')
      });
      last = res;
      UI.setHTML('rAvg', Calc.fmt(res.avgCost, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'المتاح للبيع (كمية)', v: Calc.fmt(res.availQty, 0) },
        { k: 'تكلفة المتاح للبيع', v: UI.money(res.availValue, 2) },
        { k: 'تكلفة المبيعات', v: UI.money(res.cogs, 2) },
        { k: 'مخزون آخر المدة (كمية)', v: Calc.fmt(res.closingQty, 0) },
        { k: 'قيمة مخزون آخر المدة', v: UI.money(res.closingValue, 2) },
        { k: 'تنبيه', v: res.overSold ? 'المبيعات أكبر من المتاح — راجع المشتريات أو كارت الصنف' : 'الأرقام متسقة', total: true }
      ]);
    }
    UI.wire(['openingQty', 'openingValue', 'purchaseQty', 'purchaseValue', 'soldQty'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'حاسبة متوسط تكلفة المخزون — حاسبات\n' +
        'متوسط تكلفة الوحدة: ' + UI.money(last.avgCost, 2) + '\n' +
        'تكلفة المبيعات: ' + UI.money(last.cogs, 2) + '\n' +
        'قيمة آخر المدة: ' + UI.money(last.closingValue, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= مطابقة المورد ================= */
  Pages['supplier-recon'] = function () {
    var last = null;
    function run() {
      var res = Calc.supplierRecon({
        opening: UI.val('opening'), invoices: UI.val('invoices'),
        payments: UI.val('payments'), creditNotes: UI.val('creditNotes'),
        statement: UI.val('statement')
      });
      last = res;
      UI.setHTML('rBalance', Calc.fmt(res.balance, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'فواتير الفترة', v: UI.money(res.invoices, 2) },
        { k: 'المدفوعات', v: '− ' + UI.money(res.payments, 2) },
        { k: 'إشعارات دائنة وخصومات', v: '− ' + UI.money(res.creditNotes, 2) },
        { k: 'كشف المورد', v: res.statement == null ? 'اكتب رقم الكشف' : UI.money(res.statement, 2) },
        { k: 'الفرق', v: res.diff == null ? '—' : UI.money(Math.abs(res.diff), 2) },
        { k: 'الحالة', v: res.diff == null ? 'محتاج رقم الكشف' : (res.match ? 'مطابق' : (res.diff > 0 ? 'دفاترك أعلى من كشف المورد' : 'كشف المورد أعلى من دفاترك')), total: true }
      ]);
    }
    UI.wire(['opening', 'invoices', 'payments', 'creditNotes', 'statement'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'حاسبة مطابقة حساب المورد — حاسبات\n' +
        'الرصيد المستحق: ' + UI.money(last.balance, 2) + '\n' +
        'كشف المورد: ' + (last.statement == null ? '—' : UI.money(last.statement, 2)) + '\n' +
        'الفرق: ' + (last.diff == null ? '—' : UI.money(Math.abs(last.diff), 2)) + UI.siteUrl();
    });
    run();
  };


  /* ================= تسوية ضريبة المرتبات ================= */
  Pages['annual-tax-trueup'] = function () {
    var last = null;
    function run() {
      var res = Calc.payrollTrueup({
        gross: UI.val('gross'), months: UI.val('months'),
        deducted: UI.val('deducted'), insured: UI.val('insured') === '1'
      });
      last = res;
      UI.setHTML('rTax', Calc.fmt(res.taxDue, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'الدخل عن الفترة', v: UI.money(res.grossPeriod, 2) },
        { k: 'التأمينات عن الفترة', v: '− ' + UI.money(res.insPeriod, 2) },
        { k: 'الوعاء الضريبي', v: UI.money(res.taxable, 2) },
        { k: 'المخصوم فعلًا', v: UI.money(res.deducted, 2) },
        { k: 'الصافي عن الفترة', v: UI.money(res.netPeriod, 2) },
        { k: 'الفرق', v: Math.abs(res.diff) < 0.5 ? 'مطابق' : (res.diff > 0 ? 'ناقص عليك ' + UI.money(res.diff, 2) : 'زيادة تترد ' + UI.money(-res.diff, 2)), total: true }
      ]);
    }
    UI.wire(['gross', 'months', 'deducted', 'insured'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'حاسبة تسوية ضريبة كسب العمل — حاسبات\n' +
        'الضريبة المستحقة: ' + UI.money(last.taxDue, 2) + '\n' +
        'المخصوم: ' + UI.money(last.deducted, 2) + '\n' +
        'الفرق: ' + UI.money(Math.abs(last.diff), 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= أعمار الديون ================= */
  Pages['ar-aging'] = function () {
    var last = null;
    function run() {
      var res = Calc.arAging({
        b1: UI.val('b1'), b2: UI.val('b2'), b3: UI.val('b3'), b4: UI.val('b4'),
        r1: UI.val('r1'), r2: UI.val('r2'), r3: UI.val('r3'), r4: UI.val('r4')
      });
      last = res;
      UI.setHTML('rTotal', Calc.fmt(res.total, 2));
      var names = ['حتى 30 يوم', '31–60 يوم', '61–90 يوم', 'أكثر من 90'];
      var rows = res.rows.map(function (r) {
        return { k: names[r.bucket], v: UI.money(r.amount, 2) + ' (' + Calc.fmt(r.pct, 0) + '٪)' };
      });
      rows.push({ k: 'مخصص الديون المشكوك فيها', v: UI.money(res.provision, 2) + ' (' + Calc.fmt(res.provisionPct, 1) + '٪)' });
      rows.push({ k: 'صافي المتوقع تحصيله', v: UI.money(res.net, 2), total: true });
      UI.setRows(UI.$('rows'), rows);
    }
    UI.wire(['b1', 'b2', 'b3', 'b4', 'r1', 'r2', 'r3', 'r4'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'حاسبة أعمار الديون — حاسبات\n' +
        'إجمالي المستحقات: ' + UI.money(last.total, 2) + '\n' +
        'المخصص: ' + UI.money(last.provision, 2) + '\n' +
        'الصافي: ' + UI.money(last.net, 2) + UI.siteUrl();
    });
    run();
  };


  /* ================= نقطة التعادل ================= */
  Pages['breakeven'] = function () {
    var last = null;
    function run() {
      var r = Calc.breakeven({ fix: UI.val('fix'), price: UI.val('price'), varcost: UI.val('varcost'), target: UI.val('target') });
      last = r;
      UI.setHTML('rUnits', r.ok ? Calc.fmt(Math.ceil(r.beUnits), 0) : '—');
      UI.setRows(UI.$('rows'), [
        { k: 'هامش المساهمة للوحدة', v: UI.money(r.cm, 2) },
        { k: 'هامش المساهمة من السعر', v: Calc.pct(r.marginPct, 1) },
        { k: 'إيراد نقطة التعادل', v: r.ok ? UI.money(r.beRevenue, 2) : 'مفيش تعادل' },
        { k: 'وحدات الربح المستهدف (' + UI.money(r.target, 0) + ')', v: r.target > 0 ? (r.ok ? Calc.fmt(Math.ceil(r.unitsForTarget), 0) + ' وحدة' : '—') : '—' },
        { k: 'الربح عند نقطة التعادل', v: UI.money(0, 2), total: true }
      ]);
    }
    UI.wire(['fix', 'price', 'varcost', 'target'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'حاسبة نقطة التعادل — حاسبات\n' +
        'هامش المساهمة للوحدة: ' + UI.money(last.cm, 2) + '\n' +
        'نقطة التعادل: ' + (last.ok ? Calc.fmt(Math.ceil(last.beUnits), 0) + ' وحدة' : 'مفيش تعادل') + '\n' +
        'إيراد التعادل: ' + (last.ok ? UI.money(last.beRevenue, 2) : '—') + UI.siteUrl();
    });
    run();
  };

  /* ================= الهامش والإضافة ================= */
  Pages['margin-markup'] = function () {
    var last = null;
    function run() {
      var r = Calc.marginMarkup({ cost: UI.val('cost'), pct: UI.val('pct'), mode: UI.val('mode') });
      last = r;
      UI.setHTML('rPrice', r.invalid ? '—' : Calc.fmt(r.price, 2));
      var rows = [
        { k: 'التكلفة', v: UI.money(r.cost, 2) },
        { k: 'النسبة المطلوبة', v: Calc.pct(r.pct, 1) + (r.mode === 'markup' ? ' إضافة على التكلفة' : ' هامش على السعر') }
      ];
      if (r.invalid) {
        rows.push({ k: 'النسبة', v: 'الهامش لازم يقل عن 100٪ — استخدم الإضافة', total: true });
      } else {
        rows.push({ k: 'سعر البيع', v: UI.money(r.price, 2) });
        rows.push({ k: 'الربح للوحدة', v: UI.money(r.profit, 2) });
        rows.push({ k: 'الهامش على السعر', v: Calc.pct(r.marginPct, 2) });
        rows.push({ k: 'الإضافة على التكلفة', v: Calc.pct(r.markupPct, 2), total: true });
      }
      UI.setRows(UI.$('rows'), rows);
    }
    UI.wire(['cost', 'pct', 'mode'], run);
    UI.bindShare(function () {
      if (!last || last.invalid) return '';
      return 'حاسبة الهامش والإضافة — حاسبات\n' +
        'التكلفة: ' + UI.money(last.cost, 2) + '\n' +
        'سعر البيع: ' + UI.money(last.price, 2) + '\n' +
        'هامش ' + Calc.pct(last.marginPct, 1) + ' · إضافة ' + Calc.pct(last.markupPct, 1) + UI.siteUrl();
    });
    run();
  };

  /* ================= ضريبة التصرفات العقارية ================= */
  Pages['property-tax'] = function () {
    var last = null;
    function run() {
      var r = Calc.propertyTax({ value: UI.val('value'), paid: UI.val('paid') });
      last = r;
      UI.setHTML('rTax', Calc.fmt(r.due, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'قيمة التصرف', v: UI.money(r.value, 2) },
        { k: 'النسبة', v: Calc.pct(r.rate, 1) },
        { k: 'الضريبة المستحقة', v: UI.money(r.tax, 2) },
        { k: 'المتسدد بالفعل', v: UI.money(r.paid, 2) },
        { k: 'الباقي المطلوب', v: UI.money(r.due, 2), total: true },
        { k: 'الصافي للبائع بعد الضريبة', v: UI.money(r.net, 2) }
      ]);
    }
    UI.wire(['value', 'paid'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'ضريبة التصرفات العقارية 2.5٪ — حاسبات\n' +
        'قيمة التصرف: ' + UI.money(last.value, 2) + '\n' +
        'الضريبة: ' + UI.money(last.tax, 2) + '\n' +
        'الصافي للبائع: ' + UI.money(last.net, 2) + UI.siteUrl();
    });
    run();
  };


  /* ================= مخصص نهاية الخدمة ================= */
  Pages['eos-provision'] = function () {
    var last = null;
    function run() {
      var r = Calc.eosProvision({ wage: UI.val('wage'), years: UI.val('years'), 'case': UI.val('case'), booked: UI.val('booked') });
      last = r;
      UI.setHTML('rProv', Calc.fmt(r.provision, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'أشهر الأجر عن أول 5 سنين', v: Calc.fmt(r.first5 * r.m1, 2) + ' شهر' },
        { k: 'أشهر الأجر عن المدة اللي بعدها', v: Calc.fmt(r.rest * r.m2, 2) + ' شهر' },
        { k: 'إجمالي أشهر الاستحقاق', v: Calc.fmt(r.months, 2) + ' شهر' },
        { k: 'الاستحقاق الشهري', v: UI.money(r.monthly, 2) },
        { k: 'الاستحقاق السنوي الجاي', v: UI.money(r.annualNext, 2) },
        { k: 'المكوّن فعلًا', v: UI.money(r.booked, 2) },
        { k: 'الفرق', v: (r.diff >= 0 ? 'ناقص ' : 'زيادة ') + UI.money(Math.abs(r.diff), 2), total: true }
      ]);
    }
    UI.wire(['wage', 'years', 'case', 'booked'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'مخصص نهاية الخدمة — حاسبات\n' +
        'أشهر الاستحقاق: ' + Calc.fmt(last.months, 2) + '\n' +
        'المخصص: ' + UI.money(last.provision, 2) + '\n' +
        'الاستحقاق الشهري: ' + UI.money(last.monthly, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= الخصم النقدي ================= */
  Pages['cash-discount'] = function () {
    var last = null;
    function run() {
      var r = Calc.cashDiscount({ amount: UI.val('amount'), d: UI.val('d'), days: UI.val('days'), net: UI.val('net'), fin: UI.val('fin') });
      last = r;
      UI.setHTML('rCost', r.valid ? Calc.fmt(r.costPct, 2) : '—');
      UI.setRows(UI.$('rows'), [
        { k: 'قيمة الخصم', v: UI.money(r.discount, 2) },
        { k: 'المبلغ لو دفعت في مدة الخصم', v: UI.money(r.early, 2) },
        { k: 'المبلغ لو دفعت في آخر الأجل', v: UI.money(r.amount, 2) },
        { k: 'أيام التمويل من المورّد', v: Calc.fmt(r.period, 0) + ' يوم' },
        { k: 'تكلفة التمويل بفايدة ' + Calc.pct(r.fin, 1), v: UI.money(r.financingCost, 2) },
        { k: r.benefit >= 0 ? 'صافي المكسب من السداد المبكر' : 'صافي الخسارة من السداد المبكر', v: UI.money(Math.abs(r.benefit), 2), total: true }
      ]);
    }
    UI.wire(['amount', 'd', 'days', 'net', 'fin'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'الخصم النقدي وتكلفة عدم استخدامه — حاسبات\n' +
        'قيمة الخصم: ' + UI.money(last.discount, 2) + '\n' +
        'التكلفة السنوية: ' + Calc.pct(last.costPct, 2) + '\n' +
        'صافي المكسب: ' + UI.money(last.benefit, 2) + UI.siteUrl();
    });
    run();
  };


  /* ================= دوران المخزون ================= */
  Pages['stock-turnover'] = function () {
    var last = null;
    function run() {
      var r = Calc.stockTurnover({ cogs: UI.val('cogs'), inv: UI.val('inv'), days: UI.val('days'), target: UI.val('target') });
      last = r;
      UI.setHTML('rDays', isFinite(r.onHand) ? Calc.fmt(r.onHand, 1) : '—');
      UI.setRows(UI.$('rows'), [
        { k: 'تكلفة المبيعات', v: UI.money(r.cogs, 0) },
        { k: 'متوسط المخزون', v: UI.money(r.inv, 0) },
        { k: 'دوران المخزون', v: Calc.fmt(r.turnover, 2) + ' مرة' },
        { k: 'أيام التخزين', v: isFinite(r.onHand) ? Calc.fmt(r.onHand, 1) + ' يوم' : '—' },
        { k: 'المخزون المناسب لـ' + Calc.fmt(r.target, 0) + ' يوم', v: UI.money(r.targetInv, 2) },
        { k: r.excess >= 0 ? 'مخزون زيادة' : 'مخزون أقل من المستهدف', v: UI.money(Math.abs(r.excess), 2), total: true }
      ]);
    }
    UI.wire(['cogs', 'inv', 'days', 'target'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'دوران المخزون — حاسبات\n' +
        'الدوران: ' + Calc.fmt(last.turnover, 2) + ' مرة\n' +
        'أيام التخزين: ' + Calc.fmt(last.onHand, 1) + '\n' +
        'مخزون زيادة: ' + UI.money(last.excess, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= فترة التحصيل ================= */
  Pages['dso-collection'] = function () {
    var last = null;
    function run() {
      var r = Calc.dso({ ar: UI.val('ar'), sales: UI.val('sales'), days: UI.val('days'), terms: UI.val('terms') });
      last = r;
      UI.setHTML('rDso', Calc.fmt(r.dso, 1));
      UI.setRows(UI.$('rows'), [
        { k: 'المستحقات', v: UI.money(r.ar, 0) },
        { k: 'المبيعات الآجلة', v: UI.money(r.sales, 0) },
        { k: 'فترة التحصيل', v: Calc.fmt(r.dso, 1) + ' يوم' },
        { k: 'الشرط المتفق عليه', v: Calc.fmt(r.terms, 0) + ' يوم' },
        { k: 'تأخير عن الشرط', v: Calc.fmt(r.late, 1) + ' يوم' },
        { k: 'المستحقات المناسبة للشرط', v: UI.money(r.targetAr, 2) },
        { k: r.excess >= 0 ? 'كاش محبوس زيادة' : 'مستحقات أقل من الشرط', v: UI.money(Math.abs(r.excess), 2), total: true }
      ]);
    }
    UI.wire(['ar', 'sales', 'days', 'terms'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'فترة التحصيل DSO — حاسبات\n' +
        'DSO: ' + Calc.fmt(last.dso, 1) + ' يوم\n' +
        'تأخير عن الشرط: ' + Calc.fmt(last.late, 1) + ' يوم\n' +
        'كاش محبوس: ' + UI.money(last.excess, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= دورة التحويل النقدي ================= */
  Pages['cash-cycle'] = function () {
    var last = null;
    function run() {
      var r = Calc.cashCycle({ dio: UI.val('dio'), dso: UI.val('dso'), dpo: UI.val('dpo'), daily: UI.val('daily'), fin: UI.val('fin') });
      last = r;
      UI.setHTML('rCycle', Calc.fmt(r.cycle, 0));
      UI.setRows(UI.$('rows'), [
        { k: 'أيام المخزون', v: Calc.fmt(r.dio, 0) + ' يوم' },
        { k: 'أيام التحصيل', v: Calc.fmt(r.dso, 0) + ' يوم' },
        { k: 'أيام السداد للموردين', v: '− ' + Calc.fmt(r.dpo, 0) + ' يوم' },
        { k: 'دورة التحويل النقدي', v: Calc.fmt(r.cycle, 0) + ' يوم' },
        { k: 'المصروفات النقدية اليومية', v: UI.money(r.daily, 0) },
        { k: 'الكاش المحبوس في الدورة', v: UI.money(r.cash, 2), total: true },
        { k: 'تكلفة تمويله بفايدة ' + Calc.pct(r.fin, 1), v: UI.money(r.cost, 2) }
      ]);
    }
    UI.wire(['dio', 'dso', 'dpo', 'daily', 'fin'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'دورة التحويل النقدي — حاسبات\n' +
        'الدورة: ' + Calc.fmt(last.cycle, 0) + ' يوم\n' +
        'الكاش المحبوس: ' + UI.money(last.cash, 2) + '\n' +
        'تكلفة التمويل: ' + UI.money(last.cost, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= بدل الإجازات ================= */
  Pages['leave-encashment'] = function () {
    var last = null;
    function run() {
      var r = Calc.leaveEncashment({ wage: UI.val('wage'), balance: UI.val('balance'), used: UI.val('used'), daily: UI.val('daily') });
      last = r;
      UI.setHTML('rValue', Calc.fmt(r.net, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'الأجر الشهري', v: UI.money(r.wage, 2) },
        { k: 'أجر اليوم (÷' + r.basis + ')', v: UI.money(r.perDay, 2) },
        { k: 'رصيد الإجازات', v: Calc.fmt(r.balance, 0) + ' يوم' },
        { k: 'قيمة الرصيد', v: UI.money(r.value, 2) },
        { k: 'خصم أيام بدون أجر', v: '− ' + UI.money(r.deducted, 2) },
        { k: 'الصافي المستحق', v: UI.money(r.net, 2), total: true }
      ]);
    }
    UI.wire(['wage', 'balance', 'used', 'daily'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'بدل رصيد الإجازات — حاسبات\n' +
        'أجر اليوم: ' + UI.money(last.perDay, 2) + '\n' +
        'الرصيد: ' + Calc.fmt(last.balance, 0) + ' يوم\n' +
        'المستحق: ' + UI.money(last.net, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= أثر الزيادة ================= */
  Pages['salary-increase'] = function () {
    var last = null;
    function run() {
      var r = Calc.salaryIncrease({ oldgross: UI.val('oldgross'), newgross: UI.val('newgross'), insured: UI.val('insured') === '1' });
      last = r;
      UI.setHTML('rDiff', Calc.fmt(r.diff, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'الإجمالي قبل', v: UI.money(r.oldGross, 0) },
        { k: 'الإجمالي بعد', v: UI.money(r.newGross, 0) },
        { k: 'قيمة الزيادة', v: UI.money(r.raise, 0) },
        { k: 'الصافي قبل', v: UI.money(r.oldNet, 2) },
        { k: 'الصافي بعد', v: UI.money(r.newNet, 2) },
        { k: 'الفرق في الصافي', v: UI.money(r.diff, 2), total: true },
        { k: 'نسبة اللي وصل من الزيادة', v: Calc.pct(r.keepPct, 1) },
        { k: 'الفرق السنوي في الصافي', v: UI.money(r.diff * 12, 2) }
      ]);
    }
    UI.wire(['oldgross', 'newgross', 'insured'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'أثر الزيادة على الصافي — حاسبات\n' +
        'الزيادة: ' + UI.money(last.raise, 0) + '\n' +
        'فرق الصافي: ' + UI.money(last.diff, 2) + '\n' +
        'النسبة اللي وصلت: ' + Calc.pct(last.keepPct, 1) + UI.siteUrl();
    });
    run();
  };


  /* ================= استخراج الضريبة ================= */
  Pages['invoice-vat-reverse'] = function () {
    var last = null;
    function run() {
      var r = Calc.vatReverse({ total: UI.val('total'), rate: UI.val('rate'), crate: UI.val('crate') });
      last = r;
      UI.setHTML('rNet', Calc.fmt(r.net, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'المبلغ شامل الضريبة', v: UI.money(r.total, 2) },
        { k: 'النسبة', v: Calc.pct(r.rate, 1) },
        { k: 'الصافي قبل الضريبة', v: UI.money(r.net, 2) },
        { k: 'قيمة الضريبة', v: UI.money(r.vat, 2), total: true },
        { k: 'التحقق (صافي + ضريبة)', v: UI.money(r.net + r.vat, 2) }
      ]);
    }
    UI.wire(['total', 'rate', 'crate'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'استخراج ض.ق.م من سعر شامل — حاسبات\n' +
        'الإجمالي: ' + UI.money(last.total, 2) + '\n' +
        'الصافي: ' + UI.money(last.net, 2) + '\n' +
        'الضريبة: ' + UI.money(last.vat, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= نقطة إعادة الطلب ================= */
  Pages['reorder-point'] = function () {
    var last = null;
    function run() {
      var r = Calc.reorderPoint({ daily: UI.val('daily'), lead: UI.val('lead'), vary: UI.val('vary'), stock: UI.val('stock') });
      last = r;
      UI.setHTML('rRop', Calc.fmt(r.rop, 0));
      UI.setRows(UI.$('rows'), [
        { k: 'الاستهلاك خلال مدة التوريد', v: Calc.fmt(r.duringLead, 0) + ' وحدة' },
        { k: 'مخزون الأمان', v: Calc.fmt(r.safety, 0) + ' وحدة' },
        { k: 'نقطة إعادة الطلب', v: Calc.fmt(r.rop, 0) + ' وحدة' },
        { k: 'المخزون الحالي', v: Calc.fmt(r.stock, 0) + ' وحدة' },
        { k: 'أيام تغطية المخزون الحالي', v: isFinite(r.coverDays) ? Calc.fmt(r.coverDays, 1) + ' يوم' : '—' },
        { k: r.gap >= 0 ? 'فوق نقطة الطلب بـ' : 'تحت نقطة الطلب بـ', v: Calc.fmt(Math.abs(r.gap), 0) + ' وحدة', total: true }
      ]);
    }
    UI.wire(['daily', 'lead', 'vary', 'stock'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'نقطة إعادة الطلب — حاسبات\n' +
        'نقطة الطلب: ' + Calc.fmt(last.rop, 0) + ' وحدة\n' +
        'مخزون الأمان: ' + Calc.fmt(last.safety, 0) + '\n' +
        'المخزون الحالي: ' + Calc.fmt(last.stock, 0) + UI.siteUrl();
    });
    run();
  };

  /* ================= خصومات المرتب ================= */
  Pages['payroll-deductions'] = function () {
    var last = null;
    function run() {
      var r = Calc.payrollDeductions({
        wage: UI.val('wage'), basis: UI.val('basis'), absent: UI.val('absent'),
        lateh: UI.val('lateh'), dayhours: UI.val('dayhours'), advance: UI.val('advance')
      });
      last = r;
      UI.setHTML('rNet', Calc.fmt(r.net, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'الأجر الشهري', v: UI.money(r.wage, 2) },
        { k: 'أجر اليوم (÷' + r.basis + ')', v: UI.money(r.perDay, 2) },
        { k: 'خصم الغياب', v: '− ' + UI.money(r.absence, 2) },
        { k: 'أجر الساعة', v: UI.money(r.perHour, 2) },
        { k: 'خصم التأخير', v: '− ' + UI.money(r.late, 2) },
        { k: 'إجمالي الخصومات', v: '− ' + UI.money(r.deductions, 2) },
        { k: 'الصافي قبل التأمينات والضريبة', v: UI.money(r.net, 2), total: true },
        { k: 'بعد خصم السلفة', v: UI.money(r.netAfterAdvance, 2) }
      ]);
    }
    UI.wire(['wage', 'basis', 'absent', 'lateh', 'dayhours', 'advance'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'خصومات المرتب — حاسبات\n' +
        'الخصومات: ' + UI.money(last.deductions, 2) + '\n' +
        'الصافي قبل التأمينات: ' + UI.money(last.net, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= انحراف الموازنة ================= */
  Pages['budget-variance'] = function () {
    var last = null;
    function run() {
      var r = Calc.budgetVariance({ planrev: UI.val('planrev'), actrev: UI.val('actrev'), plancost: UI.val('plancost'), actcost: UI.val('actcost') });
      last = r;
      UI.setHTML('rDiff', Calc.fmt(r.profitVar, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'الإيراد: مخطط / فعلي', v: UI.money(r.planRev, 0) + ' / ' + UI.money(r.actRev, 0) },
        { k: 'انحراف الإيراد', v: UI.money(r.revVar, 2) + ' (' + Calc.pct(r.revPct, 1) + ')' },
        { k: 'التكلفة: مخطط / فعلي', v: UI.money(r.planCost, 0) + ' / ' + UI.money(r.actCost, 0) },
        { k: 'انحراف التكلفة', v: UI.money(r.costVar, 2) + ' (' + Calc.pct(r.costPct, 1) + ')' },
        { k: 'الربح المخطط', v: UI.money(r.planProfit, 2) },
        { k: 'الربح الفعلي', v: UI.money(r.actProfit, 2) },
        { k: r.profitVar >= 0 ? 'الربح أعلى من المخطط بـ' : 'الربح أقل من المخطط بـ', v: UI.money(Math.abs(r.profitVar), 2) + ' (' + Calc.pct(Math.abs(r.profitPct), 1) + ')', total: true }
      ]);
    }
    UI.wire(['planrev', 'actrev', 'plancost', 'actcost'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'انحراف الموازنة — حاسبات\n' +
        'فرق الربح: ' + UI.money(last.profitVar, 2) + '\n' +
        'انحراف الإيراد: ' + UI.money(last.revVar, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= مقارنة عرضين ================= */
  Pages['salary-offer-compare'] = function () {
    var last = null;
    function run() {
      var r = Calc.offerCompare({ a: UI.val('a'), b: UI.val('b'), insured: UI.val('insured') === '1' });
      last = r;
      UI.setHTML('rDiff', Calc.fmt(Math.abs(r.diff), 2));
      UI.setRows(UI.$('rows'), [
        { k: 'العرض الأول: إجمالي / صافي', v: UI.money(r.a, 0) + ' / ' + UI.money(r.netA, 2) },
        { k: 'العرض التاني: إجمالي / صافي', v: UI.money(r.b, 0) + ' / ' + UI.money(r.netB, 2) },
        { k: 'فرق الإجمالي', v: UI.money(r.grossDiff, 2) },
        { k: 'فرق الصافي الشهري', v: UI.money(Math.abs(r.diff), 2) },
        { k: 'فرق الصافي السنوي', v: UI.money(Math.abs(r.diffAnnual), 2) },
        { k: 'نسبة اللي وصل من فرق الإجمالي', v: r.grossDiff !== 0 ? Calc.pct(Math.abs(r.diff / r.grossDiff) * 100, 1) : '—' },
        { k: 'الأفضل صافيًا', v: r.diff === 0 ? 'متساويين' : (r.best === 'B' ? 'العرض التاني' : 'العرض الأول'), total: true }
      ]);
    }
    UI.wire(['a', 'b', 'insured'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'مقارنة عرضين مرتب — حاسبات\n' +
        'صافي الأول: ' + UI.money(last.netA, 2) + '\n' +
        'صافي التاني: ' + UI.money(last.netB, 2) + '\n' +
        'الفرق السنوي: ' + UI.money(Math.abs(last.diffAnnual), 2) + UI.siteUrl();
    });
    run();
  };


  /* ================= تكلفة الموظف على الشركة ================= */
  Pages['employee-cost'] = function () {
    var last = null;
    function run() {
      var r = Calc.employeeCost({ gross: UI.val('gross'), months: UI.val('months'), insured: UI.val('insured') === '1' });
      last = r;
      UI.setHTML('rCost', Calc.fmt(r.annualCost, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'المرتب الإجمالي الشهري', v: UI.money(r.gross, 2) },
        { k: 'أجر الاشتراك التأميني', v: UI.money(r.insWage, 2) + (r.capped ? ' (الحد الأقصى)' : '') },
        { k: 'حصة العامل (11.5٪) — بتتخصم منه', v: UI.money(r.employeeIns, 2) },
        { k: 'حصة صاحب العمل (19.25٪) — على الشركة', v: UI.money(r.employerIns, 2) },
        { k: 'التكلفة الشهرية على الشركة', v: UI.money(r.monthlyCost, 2) },
        { k: 'التكلفة على مدى ' + r.months + ' شهر', v: UI.money(r.annualCost, 2), total: true }
      ]);
    }
    UI.wire(['gross', 'months', 'insured'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'تكلفة الموظف — حاسبات\n' +
        'تكلفة شهرية: ' + UI.money(last.monthlyCost, 2) + '\n' +
        'تكلفة ' + last.months + ' شهر: ' + UI.money(last.annualCost, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= ضريبة أرباح الشركات ================= */
  Pages['corporate-tax'] = function () {
    var last = null;
    function run() {
      var r = Calc.corporateTax({ revenue: UI.val('revenue'), expenses: UI.val('expenses'), carryLoss: UI.val('carryLoss') });
      last = r;
      UI.setHTML('rTax', Calc.fmt(r.tax, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'الإيرادات السنوية', v: UI.money(r.revenue, 0) },
        { k: 'المصروفات السنوية', v: UI.money(r.expenses, 0) },
        { k: 'الربح قبل الخسائر المرحّلة', v: UI.money(r.beforeLoss, 0) },
        { k: 'الخسائر المرحّلة المستخدمة', v: UI.money(r.usedLoss, 0) },
        { k: 'الوعاء الخاضع للضريبة', v: UI.money(r.taxable, 0) },
        { k: 'الضريبة بسعر ' + Calc.pct(r.rate * 100, 1), v: UI.money(r.tax, 2) },
        { k: 'الربح بعد الضريبة', v: UI.money(r.net, 2), total: true }
      ]);
    }
    UI.wire(['revenue', 'expenses', 'carryLoss'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'ضريبة أرباح الشركات — حاسبات\n' +
        'الوعاء: ' + UI.money(last.taxable, 0) + '\n' +
        'الضريبة: ' + UI.money(last.tax, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= الاحتياطي القانوني ================= */
  Pages['legal-reserve'] = function () {
    var last = null;
    function run() {
      var r = Calc.legalReserve({ profit: UI.val('profit'), capital: UI.val('capital'), current: UI.val('current') });
      last = r;
      UI.setHTML('rTransfer', Calc.fmt(r.transfer, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'صافي الربح', v: UI.money(r.profit, 0) },
        { k: 'رأس المال المدفوع', v: UI.money(r.capital, 0) },
        { k: 'حد الاحتياطي (50٪ من رأس المال)', v: UI.money(r.cap, 0) },
        { k: 'رصيد الاحتياطي الحالي', v: UI.money(r.current, 0) },
        { k: 'المطلوب هذا العام (5٪ من الربح)', v: UI.money(r.required, 2) },
        { k: r.cappedThisYear ? 'المحوّل فعلًا (لحد السقف)' : 'المحوّل للاحتياطي', v: UI.money(r.transfer, 2) },
        { k: 'الباقي للتوزيع', v: UI.money(r.distributable, 2), total: true }
      ]);
    }
    UI.wire(['profit', 'capital', 'current'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'الاحتياطي القانوني — حاسبات\n' +
        'المحوّل: ' + UI.money(last.transfer, 2) + '\n' +
        'للتوزيع: ' + UI.money(last.distributable, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= ضريبة التصرفات العقارية ================= */
  Pages['property-transfer-tax'] = function () {
    var last = null;
    function run() {
      var r = Calc.propertyTransferTax({ value: UI.val('value') });
      last = r;
      UI.setHTML('rTax', Calc.fmt(r.tax, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'قيمة التصرف (إجمالي الإيراد)', v: UI.money(r.value, 0) },
        { k: 'سعر الضريبة', v: Calc.pct(r.rate * 100, 1) + ' على الإجمالي' },
        { k: 'الضريبة المستحقة', v: UI.money(r.tax, 2) },
        { k: 'الصافي للبائع قبل أي مصاريف تانية', v: UI.money(r.net, 2), total: true }
      ]);
    }
    UI.wire(['value'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'ضريبة التصرفات العقارية — حاسبات\n' +
        'الضريبة: ' + UI.money(last.tax, 2) + '\n' +
        'الصافي: ' + UI.money(last.net, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= مخصص الديون المشكوك فيها ================= */
  Pages['bad-debt-provision'] = function () {
    var last = null;
    function run() {
      var r = Calc.badDebtProvision({ receivables: UI.val('receivables'), pct: UI.val('pct'), current: UI.val('current') });
      last = r;
      UI.setHTML('rCharge', Calc.fmt(r.delta, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'رصيد المدينين', v: UI.money(r.receivables, 0) },
        { k: 'نسبة المخصص', v: Calc.pct(r.pct, 1) },
        { k: 'المخصص المطلوب', v: UI.money(r.required, 2) },
        { k: 'رصيد المخصص الحالي', v: UI.money(r.current, 2) },
        { k: r.delta >= 0 ? 'قيمة القيد المطلوب (مصروف)' : 'مبلغ يُرد للمخصص (إيراد)', v: UI.money(Math.abs(r.delta), 2), total: true },
        { k: 'صافي المدينين بعد المخصص', v: UI.money(r.netReceivables, 2) }
      ]);
    }
    UI.wire(['receivables', 'pct', 'current'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'مخصص الديون المشكوك فيها — حاسبات\n' +
        'المخصص المطلوب: ' + UI.money(last.required, 2) + '\n' +
        'القيد: ' + UI.money(last.delta, 2) + UI.siteUrl();
    });
    run();
  };


  /* ================= خصم الكمبيالة ================= */
  Pages['bill-discount'] = function () {
    var last = null;
    function run() {
      var r = Calc.billDiscount({ amount: UI.val('amount'), rate: UI.val('rate'), days: UI.val('days'), commission: UI.val('commission') });
      last = r;
      UI.setHTML('rNet', Calc.fmt(r.net, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'قيمة الكمبيالة', v: UI.money(r.amount, 2) },
        { k: 'أيام الاستحقاق المتبقية', v: String(r.days) + ' يوم' },
        { k: 'خصم البنك (' + Calc.pct(r.rate, 2) + ' سنويًا)', v: UI.money(r.discount, 2) },
        { k: 'عمولة ومصاريف التحصيل', v: UI.money(r.commission, 2) },
        { k: 'الصافي اللي بيوصلك', v: UI.money(r.net, 2), total: true },
        { k: 'التكلفة الفعلية السنوية', v: Calc.pct(r.effectiveAnnual, 1) }
      ]);
    }
    UI.wire(['amount', 'rate', 'days', 'commission'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'خصم الكمبيالة — حاسبات\n' +
        'الصافي: ' + UI.money(last.net, 2) + '\n' +
        'التكلفة السنوية: ' + Calc.pct(last.effectiveAnnual, 1) + UI.siteUrl();
    });
    run();
  };

  /* ================= تسوية العهدة النقدية ================= */
  Pages['petty-cash-reconciliation'] = function () {
    var last = null;
    function run() {
      var r = Calc.pettyCash({ imprest: UI.val('imprest'), spent: UI.val('spent'), cash: UI.val('cash') });
      last = r;
      UI.setHTML('rDiff', Calc.fmt(r.diff, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'قيمة العهدة', v: UI.money(r.imprest, 2) },
        { k: 'المصروفات الموثقة', v: UI.money(r.spent, 2) },
        { k: 'النقدية المفروض موجودة', v: UI.money(r.expected, 2) },
        { k: 'النقدية الفعلية', v: UI.money(r.cash, 2) },
        { k: r.diff === 0 ? 'العهدة مظبوطة' : (r.diff < 0 ? 'عجز في العهدة' : 'زيادة في العهدة'), v: UI.money(Math.abs(r.diff), 2), total: true },
        { k: 'المبلغ المطلوب لاستكمال العهدة', v: UI.money(r.replenish, 2) }
      ]);
    }
    UI.wire(['imprest', 'spent', 'cash'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'تسوية العهدة — حاسبات\n' +
        'الفرق: ' + UI.money(last.diff, 2) + '\n' +
        'الاستكمال: ' + UI.money(last.replenish, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= نسبة الهالك والفاقد ================= */
  Pages['inventory-shrinkage'] = function () {
    var last = null;
    function run() {
      var r = Calc.inventoryShrinkage({ stockIn: UI.val('stockIn'), stockOut: UI.val('stockOut'), counted: UI.val('counted'), unitCost: UI.val('unitCost') });
      last = r;
      UI.setHTML('rPct', Calc.fmt(r.pct, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'الداخل للمخزن', v: UI.fmt(r.stockIn, 0) + ' وحدة' },
        { k: 'المنصرف (مبيعات ومستخدم)', v: UI.fmt(r.stockOut, 0) + ' وحدة' },
        { k: 'المفروض موجود', v: UI.fmt(r.expected, 0) + ' وحدة' },
        { k: 'الجرد الفعلي', v: UI.fmt(r.counted, 0) + ' وحدة' },
        { k: 'الفاقد بالوحدات', v: UI.fmt(r.shortage, 0) + ' وحدة' },
        { k: 'نسبة الفاقد', v: Calc.pct(r.pct, 2) },
        { k: 'تكلفة الفاقد', v: UI.money(r.cost, 2), total: true }
      ]);
    }
    UI.wire(['stockIn', 'stockOut', 'counted', 'unitCost'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'الفاقد في المخزون — حاسبات\n' +
        'النسبة: ' + Calc.pct(last.pct, 2) + '\n' +
        'التكلفة: ' + UI.money(last.cost, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= كاش بخصم مقابل تقسيط ================= */
  Pages['cash-vs-installment'] = function () {
    var last = null;
    function run() {
      var r = Calc.cashVsInstallment({ price: UI.val('price'), discount: UI.val('discount'), down: UI.val('down'), monthly: UI.val('monthly'), months: UI.val('months') });
      last = r;
      UI.setHTML('rExtra', Calc.fmt(r.extra, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'السعر الأصلي', v: UI.money(r.price, 0) },
        { k: 'صافي الكاش بعد خصم ' + Calc.pct(r.discount, 1), v: UI.money(r.cashNet, 2) },
        { k: 'المقدم في التقسيط', v: UI.money(r.down, 2) },
        { k: 'إجمالي التقسيط (' + r.months + ' شهر)', v: UI.money(r.totalInstall, 2) },
        { k: 'الفرق اللي بتدفعه مقابل التقسيط', v: UI.money(r.extra, 2), total: true },
        { k: 'نسبة الزيادة على الكاش', v: Calc.pct(r.extraPct, 1) },
        { k: 'الفايدة السنوية الضمنية', v: Calc.pct(r.impliedAnnual, 1) }
      ]);
    }
    UI.wire(['price', 'discount', 'down', 'monthly', 'months'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'كاش ولا تقسيط — حاسبات\n' +
        'فرق التقسيط: ' + UI.money(last.extra, 2) + '\n' +
        'فايدة ضمنية: ' + Calc.pct(last.impliedAnnual, 1) + UI.siteUrl();
    });
    run();
  };

  /* ================= تكلفة زيادة عامة على الشيت ================= */
  Pages['salary-raise-budget'] = function () {
    var last = null;
    function run() {
      var r = Calc.salaryRaiseBudget({ payroll: UI.val('payroll'), raise: UI.val('raise'), insuredShare: UI.val('insuredShare') });
      last = r;
      UI.setHTML('rAdd', Calc.fmt(r.addMonthly, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'إجمالي الشيت الحالي', v: UI.money(r.payroll, 0) },
        { k: 'نسبة الزيادة', v: Calc.pct(r.raise, 1) },
        { k: 'الزيادة في الإجمالي', v: UI.money(r.addGross, 2) },
        { k: 'الشيت بعد الزيادة', v: UI.money(r.newPayroll, 2) },
        { k: 'حصة صاحب العمل قبل الزيادة', v: UI.money(r.baseIns, 2) },
        { k: 'الزيادة في حصة صاحب العمل', v: UI.money(r.addIns, 2) },
        { k: 'التكلفة الشهرية الإضافية', v: UI.money(r.addMonthly, 2), total: true },
        { k: 'التكلفة السنوية الإضافية', v: UI.money(r.addAnnual, 2) }
      ]);
    }
    UI.wire(['payroll', 'raise', 'insuredShare'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'تكلفة زيادة الشيت — حاسبات\n' +
        'زيادة شهرية: ' + UI.money(last.addMonthly, 2) + '\n' +
        'سنويًا: ' + UI.money(last.addAnnual, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= صافي القيمة الحالية وIRR ================= */
  Pages['npv-irr'] = function () {
    var last = null;
    function run() {
      var r = Calc.npvIrr({ initial: UI.val('initial'), cashflow: UI.val('cashflow'), years: UI.val('years'), rate: UI.val('rate') });
      last = r;
      UI.setHTML('rNpv', Calc.fmt(r.npv, 0));
      UI.setRows(UI.$('rows'), [
        { k: 'الاستثمار المبدئي', v: UI.money(r.initial, 0) },
        { k: 'التدفق السنوي', v: UI.money(r.cashflow, 0) },
        { k: 'إجمالي التدفقات', v: UI.money(r.totalIn, 0) },
        { k: 'الربح على الورق (من غير خصم)', v: UI.money(r.profit, 0) },
        { k: 'معدل العائد الداخلي IRR', v: r.irr == null ? '—' : Calc.pct(r.irr, 2) },
        { k: 'مؤشر الربحية PI', v: Calc.fmt(r.pi, 2) },
        { k: 'فترة الاسترداد', v: r.payback == null ? 'أكتر من المدة' : Calc.fmt(r.payback, 1) + ' سنة' },
        { k: 'الحكم بمعدل الخصم المدخل', v: r.npv >= 0 ? 'مشروع مقبول' : 'مشروع خاسر', total: true }
      ]);
    }
    UI.wire(['initial', 'cashflow', 'years', 'rate'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'صافي القيمة الحالية — حاسبات\n' +
        'NPV: ' + UI.money(last.npv, 0) + '\n' +
        'IRR: ' + (last.irr == null ? '—' : Calc.pct(last.irr, 2)) + UI.siteUrl();
    });
    run();
  };

  /* ================= مقارنة عرضي تمويل ================= */
  Pages['loan-comparison'] = function () {
    var last = null;
    function run() {
      var r = Calc.loanComparison({
        amount: UI.val('amount'), years: UI.val('years'),
        rateA: UI.val('rateA'), methodA: UI.val('methodA'),
        rateB: UI.val('rateB'), methodB: UI.val('methodB')
      });
      last = r;
      UI.setHTML('rDiff', Calc.fmt(Math.abs(r.diffTotal), 0));
      UI.setRows(UI.$('rows'), [
        { k: 'العرض الأول — القسط', v: UI.money(r.instA, 2) },
        { k: 'العرض الأول — إجمالي الفوايد', v: UI.money(r.interestA, 2) },
        { k: 'العرض الأول — إجمالي المدفوع', v: UI.money(r.totalA, 2) },
        { k: 'العرض التاني — القسط', v: UI.money(r.instB, 2) },
        { k: 'العرض التاني — إجمالي الفوايد', v: UI.money(r.interestB, 2) },
        { k: 'العرض التاني — إجمالي المدفوع', v: UI.money(r.totalB, 2) },
        { k: 'فرق القسط الشهري', v: UI.money(Math.abs(r.diffMonthly), 2) },
        { k: 'الأوفر على المدى كله', v: (r.best === 'B' ? 'العرض التاني' : 'العرض الأول') + ' بفرق ' + UI.money(Math.abs(r.diffTotal), 0), total: true }
      ]);
    }
    UI.wire(['amount', 'years', 'rateA', 'methodA', 'rateB', 'methodB'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'مقارنة عرضي تمويل — حاسبات\n' +
        'قسط أول: ' + UI.money(last.instA, 0) + ' / قسط تاني: ' + UI.money(last.instB, 0) + '\n' +
        'الفرق: ' + UI.money(Math.abs(last.diffTotal), 0) + UI.siteUrl();
    });
    run();
  };

  /* ================= تكلفة أمر شغل ================= */
  Pages['job-costing'] = function () {
    var last = null;
    function run() {
      var r = Calc.jobCosting({
        materials: UI.val('materials'), labor: UI.val('labor'), overhead: UI.val('overhead'),
        quantity: UI.val('quantity'), margin: UI.val('margin')
      });
      last = r;
      UI.setHTML('rUnit', Calc.fmt(r.unitCost, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'المواد المباشرة', v: UI.money(r.materials, 2) },
        { k: 'الأجور المباشرة', v: UI.money(r.labor, 2) },
        { k: 'التكلفة المباشرة', v: UI.money(r.direct, 2) },
        { k: 'التكاليف غير المباشرة المحملة (' + Calc.pct(r.overheadPct, 0) + ')', v: UI.money(r.overhead, 2) },
        { k: 'إجمالي تكلفة الأمر', v: UI.money(r.total, 2) },
        { k: 'عدد الوحدات', v: Calc.fmt(r.quantity, 0) },
        { k: 'تكلفة الوحدة', v: UI.money(r.unitCost, 2), total: true },
        { k: 'سعر البيع المقترح (هامش ' + Calc.pct(r.marginPct, 0) + ')', v: UI.money(r.suggestedPrice, 2) },
        { k: 'الربح المتوقع من الأمر', v: UI.money(r.profit, 2) }
      ]);
    }
    UI.wire(['materials', 'labor', 'overhead', 'quantity', 'margin'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'تكلفة أمر شغل — حاسبات\n' +
        'تكلفة الوحدة: ' + UI.money(last.unitCost, 2) + '\n' +
        'سعر البيع: ' + UI.money(last.suggestedPrice, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= توزيع التكاليف غير المباشرة ================= */
  Pages['overhead-allocation'] = function () {
    var last = null;
    function run() {
      var r = Calc.overheadAllocation({ total: UI.val('total'), baseA: UI.val('baseA'), baseB: UI.val('baseB'), baseC: UI.val('baseC') });
      last = r;
      UI.setHTML('rFirst', Calc.fmt(r.rows[0].amount, 0));
      UI.setRows(UI.$('rows'), [
        { k: 'إجمالي التكاليف غير المباشرة', v: UI.money(r.total, 0) },
        { k: 'مجموع الأساس', v: Calc.fmt(r.sum, 0) },
        { k: 'القسم الأول — نصيبه', v: UI.money(r.rows[0].amount, 0) + ' (' + Calc.pct(r.rows[0].share, 1) + ')' },
        { k: 'القسم التاني — نصيبه', v: UI.money(r.rows[1].amount, 0) + ' (' + Calc.pct(r.rows[1].share, 1) + ')' },
        { k: 'القسم التالت — نصيبه', v: UI.money(r.rows[2].amount, 0) + ' (' + Calc.pct(r.rows[2].share, 1) + ')' },
        { k: 'أكبر قسم في التحميل', v: (function () {
            var m = r.rows[0];
            r.rows.forEach(function (x) { if (x.amount > m.amount) m = x; });
            return m.name;
          })(), total: true }
      ]);
    }
    UI.wire(['total', 'baseA', 'baseB', 'baseC'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'توزيع التكاليف غير المباشرة — حاسبات\n' +
        'القسم الأول: ' + UI.money(last.rows[0].amount, 0) + '\n' +
        'القسم التاني: ' + UI.money(last.rows[1].amount, 0) + UI.siteUrl();
    });
    run();
  };

  /* ================= توزيع الأرباح ================= */
  Pages['dividend-split'] = function () {
    var last = null;
    function run() {
      var r = Calc.dividendSplit({
        profit: UI.val('profit'), reserve: UI.val('reserve'),
        share1: UI.val('share1'), share2: UI.val('share2'), share3: UI.val('share3')
      });
      last = r;
      UI.setHTML('rDist', Calc.fmt(r.distributable, 0));
      UI.setRows(UI.$('rows'), [
        { k: 'صافي الربح', v: UI.money(r.profit, 0) },
        { k: 'الاحتياطي المحجوز (' + Calc.pct(r.reservePct, 1) + ')', v: UI.money(r.reserve, 0) },
        { k: 'المتاح للتوزيع', v: UI.money(r.distributable, 0), total: true },
        { k: 'شريك 1 (' + Calc.pct(r.partners[0].share, 1) + ')', v: UI.money(r.partners[0].amount, 0) },
        { k: 'شريك 2 (' + Calc.pct(r.partners[1].share, 1) + ')', v: UI.money(r.partners[1].amount, 0) },
        { k: 'شريك 3 (' + Calc.pct(r.partners[2].share, 1) + ')', v: UI.money(r.partners[2].amount, 0) },
        { k: 'مجموع الحصص المدخلة', v: Calc.pct(r.sharesSum, 1) }
      ]);
    }
    UI.wire(['profit', 'reserve', 'share1', 'share2', 'share3'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'توزيع الأرباح — حاسبات\n' +
        'المتاح: ' + UI.money(last.distributable, 0) + '\n' +
        'شريك 1: ' + UI.money(last.partners[0].amount, 0) + UI.siteUrl();
    });
    run();
  };

  /* ================= تسوية كشف البنك ================= */
  Pages['bank-reconciliation'] = function () {
    var last = null;
    function run() {
      var r = Calc.bankReconciliation({
        statement: UI.val('statement'), deposits: UI.val('deposits'), checks: UI.val('checks'),
        book: UI.val('book'), fees: UI.val('fees'), interest: UI.val('interest')
      });
      last = r;
      UI.setHTML('rAdjusted', Calc.fmt(r.adjBank, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'رصيد كشف البنك', v: UI.money(r.statement, 2) },
        { k: 'إيداعات في الطريق (+)', v: UI.money(r.deposits, 2) },
        { k: 'شيكات صادرة مش مصروفة (−)', v: UI.money(r.checks, 2) },
        { k: 'رصيد البنك المعدّل', v: UI.money(r.adjBank, 2) },
        { k: 'رصيد الدفاتر', v: UI.money(r.book, 2) },
        { k: 'مصاريف بنكية (−)', v: UI.money(r.fees, 2) },
        { k: 'فوائد دائنة (+)', v: UI.money(r.interest, 2) },
        { k: 'رصيد الدفاتر المعدّل', v: UI.money(r.adjBook, 2) },
        { k: 'الفرق بعد التسوية', v: r.matched ? 'صفر — متطابق' : UI.money(r.diff, 2), total: true }
      ]);
    }
    UI.wire(['statement', 'deposits', 'checks', 'book', 'fees', 'interest'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'تسوية كشف البنك — حاسبات\n' +
        'رصيد البنك المعدّل: ' + UI.money(last.adjBank, 2) + '\n' +
        'الفرق: ' + UI.money(last.diff, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= رأس المال العامل ================= */
  Pages['working-capital'] = function () {
    var last = null;
    function run() {
      var r = Calc.workingCapital({ currentAssets: UI.val('currentAssets'), inventory: UI.val('inventory'), currentLiabilities: UI.val('currentLiabilities') });
      last = r;
      UI.setHTML('rWc', Calc.fmt(r.workingCapital, 0));
      UI.setRows(UI.$('rows'), [
        { k: 'الأصول المتداولة', v: UI.money(r.currentAssets, 0) },
        { k: 'منها مخزون', v: UI.money(r.inventory, 0) + ' (' + Calc.pct(r.inventoryShare, 1) + ')' },
        { k: 'الالتزامات المتداولة', v: UI.money(r.currentLiabilities, 0) },
        { k: 'رأس المال العامل', v: UI.money(r.workingCapital, 0), total: true },
        { k: 'النسبة الجارية', v: Calc.fmt(r.currentRatio, 2) },
        { k: 'النسبة السريعة (بدون مخزون)', v: Calc.fmt(r.quickRatio, 2) },
        { k: 'الحكم', v: r.currentRatio >= 2 ? 'سيولة مريحة' : (r.currentRatio >= 1 ? 'مقبول لكن مش مريح' : 'في خطر سيولة') }
      ]);
    }
    UI.wire(['currentAssets', 'inventory', 'currentLiabilities'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'رأس المال العامل — حاسبات\n' +
        'رأس المال العامل: ' + UI.money(last.workingCapital, 0) + '\n' +
        'النسبة الجارية: ' + Calc.fmt(last.currentRatio, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= الإيراد المقدم ================= */
  Pages['deferred-revenue'] = function () {
    var last = null;
    function run() {
      var r = Calc.deferredRevenue({ contract: UI.val('contract'), months: UI.val('months'), elapsed: UI.val('elapsed') });
      last = r;
      UI.setHTML('rDeferred', Calc.fmt(r.deferred, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'قيمة العقد', v: UI.money(r.contract, 2) },
        { k: 'مدة العقد', v: Calc.fmt(r.months, 0) + ' شهر' },
        { k: 'الاستحقاق الشهري', v: UI.money(r.monthly, 2) },
        { k: 'الشهور المنقضية', v: Calc.fmt(r.elapsed, 0) },
        { k: 'الإيراد المستحق (بيتحسب في الأرباح)', v: UI.money(r.earned, 2) + ' (' + Calc.pct(r.earnedPct, 1) + ')' },
        { k: 'الإيراد المقدم (التزام)', v: UI.money(r.deferred, 2), total: true },
        { k: 'الشهور الباقية', v: Calc.fmt(r.remainingMonths, 0) }
      ]);
    }
    UI.wire(['contract', 'months', 'elapsed'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'الإيراد المقدم — حاسبات\n' +
        'مستحق: ' + UI.money(last.earned, 2) + '\n' +
        'مقدم: ' + UI.money(last.deferred, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= بيع أصل ثابت ================= */
  Pages['asset-disposal'] = function () {
    var last = null;
    function run() {
      var r = Calc.assetDisposal({ cost: UI.val('cost'), accumulated: UI.val('accumulated'), price: UI.val('price') });
      last = r;
      UI.setHTML('rGain', Calc.fmt(Math.abs(r.gain), 2));
      UI.setRows(UI.$('rows'), [
        { k: 'تكلفة الأصل', v: UI.money(r.cost, 2) },
        { k: 'مجمع الإهلاك', v: UI.money(r.accumulated, 2) + ' (' + Calc.pct(r.depreciatedPct, 1) + ')' },
        { k: 'القيمة الدفترية', v: UI.money(r.bookValue, 2), total: true },
        { k: 'سعر البيع', v: UI.money(r.price, 2) },
        { k: r.isGain ? 'ربح رأسمالي' : 'خسارة رأسمالية', v: UI.money(Math.abs(r.gain), 2) },
        { k: 'نسبة الربح/الخسارة من القيمة الدفترية', v: Calc.pct(r.gainPct, 1) }
      ]);
    }
    UI.wire(['cost', 'accumulated', 'price'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'بيع أصل ثابت — حاسبات\n' +
        'القيمة الدفترية: ' + UI.money(last.bookValue, 2) + '\n' +
        (last.isGain ? 'ربح: ' : 'خسارة: ') + UI.money(Math.abs(last.gain), 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= عمولة المبيعات ================= */
  Pages['sales-commission'] = function () {
    var last = null;
    function run() {
      var r = Calc.salesCommission({
        sales: UI.val('sales'), rate: UI.val('rate'), target: UI.val('target'),
        bonus: UI.val('bonus'), deductions: UI.val('deductions')
      });
      last = r;
      UI.setHTML('rComm', Calc.fmt(r.total, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'إجمالي المبيعات', v: UI.money(r.sales, 2) },
        { k: 'نسبة العمولة', v: Calc.pct(r.rate, 2) },
        { k: 'العمولة', v: UI.money(r.commission, 2) },
        { k: 'الهدف الشهري', v: UI.money(r.target, 0) },
        { k: 'الحافز', v: r.reached ? UI.money(r.bonus, 2) + ' (اتحقق)' : 'مش مستحق — ناقص ' + UI.money(r.toTarget, 0) },
        { k: 'خصومات', v: UI.money(r.deductions, 2) },
        { k: 'صافي المستحق للمندوب', v: UI.money(r.total, 2), total: true },
        { k: 'النسبة الفعلية من المبيعات', v: Calc.pct(r.effectivePct, 2) }
      ]);
    }
    UI.wire(['sales', 'rate', 'target', 'bonus', 'deductions'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'عمولة المبيعات — حاسبات\n' +
        'العمولة: ' + UI.money(last.commission, 2) + '\n' +
        'الصافي: ' + UI.money(last.total, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= المصروفات المستحقة ================= */
  Pages['accrued-expenses'] = function () {
    var last = null;
    function run() {
      var r = Calc.accruedExpenses({ monthly: UI.val('monthly'), months: UI.val('months'), paid: UI.val('paid') });
      last = r;
      UI.setHTML('rAccrued', Calc.fmt(r.accrued, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'المصروف الشهري', v: UI.money(r.monthly, 2) },
        { k: 'عدد الشهور', v: Calc.fmt(r.months, 0) },
        { k: 'إجمالي المستحق عليك', v: UI.money(r.due, 2) },
        { k: 'اللي اتدفع فعلًا', v: UI.money(r.paid, 2) + ' (' + Calc.pct(r.paidPct, 1) + ')' },
        { k: 'المصروف المستحق (التزام)', v: UI.money(r.accrued, 2), total: true },
        { k: 'زيادة دفع', v: r.overpaid > 0 ? UI.money(r.overpaid, 2) : 'مفيش' },
        { k: 'متوسط الاستحقاق الشهري', v: UI.money(r.monthlyAfter, 2) }
      ]);
    }
    UI.wire(['monthly', 'months', 'paid'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'المصروفات المستحقة — حاسبات\n' +
        'إجمالي مستحق: ' + UI.money(last.due, 2) + '\n' +
        'لسه مستحق: ' + UI.money(last.accrued, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= المصروفات المقدمة ================= */
  Pages['prepaid-expenses'] = function () {
    var last = null;
    function run() {
      var r = Calc.prepaidExpenses({ total: UI.val('total'), months: UI.val('months'), elapsed: UI.val('elapsed') });
      last = r;
      UI.setHTML('rPrepaid', Calc.fmt(r.remaining, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'المبلغ المدفوع مقدمًا', v: UI.money(r.total, 2) },
        { k: 'مدة التوزيع', v: Calc.fmt(r.months, 0) + ' شهر' },
        { k: 'الحمل الشهري', v: UI.money(r.monthly, 2) },
        { k: 'الشهور المنقضية', v: Calc.fmt(r.elapsed, 0) },
        { k: 'اللي اتحمّل على المصروف', v: UI.money(r.consumed, 2) + ' (' + Calc.pct(r.consumedPct, 1) + ')' },
        { k: 'المتبقي (مصروف مقدم)', v: UI.money(r.remaining, 2), total: true },
        { k: 'الشهور الباقية', v: Calc.fmt(r.remainingMonths, 0) }
      ]);
    }
    UI.wire(['total', 'months', 'elapsed'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'المصروفات المقدمة — حاسبات\n' +
        'اتحمل: ' + UI.money(last.consumed, 2) + '\n' +
        'متبقي: ' + UI.money(last.remaining, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= تكلفة المبيعات ================= */
  Pages['cost-of-goods-sold'] = function () {
    var last = null;
    function run() {
      var r = Calc.costOfGoodsSold({
        opening: UI.val('opening'), purchases: UI.val('purchases'),
        closing: UI.val('closing'), sales: UI.val('sales')
      });
      last = r;
      UI.setHTML('rCogs', Calc.fmt(r.cogs, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'مخزون أول الفترة', v: UI.money(r.opening, 2) },
        { k: '+ المشتريات', v: UI.money(r.purchases, 2) },
        { k: '= المتاح للبيع', v: UI.money(r.available, 2) },
        { k: '− مخزون آخر الفترة', v: UI.money(r.closing, 2) },
        { k: 'تكلفة المبيعات', v: UI.money(r.cogs, 2), total: true },
        { k: 'المبيعات', v: UI.money(r.sales, 2) },
        { k: 'الربح الإجمالي', v: UI.money(r.gross, 2) + ' (' + Calc.pct(r.grossPct, 1) + ')' },
        { k: 'نسبة تكلفة المبيعات', v: Calc.pct(r.cogsPct, 1) }
      ]);
    }
    UI.wire(['opening', 'purchases', 'closing', 'sales'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'تكلفة المبيعات — حاسبات\n' +
        'تكلفة المبيعات: ' + UI.money(last.cogs, 2) + '\n' +
        'الربح الإجمالي: ' + UI.money(last.gross, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= تسوية وردية الكاشير ================= */
  Pages['cashier-shift'] = function () {
    var last = null;
    function run() {
      var r = Calc.cashierShift({
        opening: UI.val('opening'), cashSales: UI.val('cashSales'), expenses: UI.val('expenses'),
        payouts: UI.val('payouts'), counted: UI.val('counted')
      });
      last = r;
      UI.setHTML('rDiff', Calc.fmt(Math.abs(r.diff), 2));
      UI.setRows(UI.$('rows'), [
        { k: 'النقدية الافتتاحية', v: UI.money(r.opening, 2) },
        { k: '+ مبيعات كاش', v: UI.money(r.cashSales, 2) },
        { k: '− مصاريف نقدية', v: UI.money(r.expenses, 2) },
        { k: '− مدفوعات ومستقطعات', v: UI.money(r.payouts, 2) },
        { k: 'المتوقع في الدرج', v: UI.money(r.expected, 2), total: true },
        { k: 'اللي اتعد فعلًا', v: UI.money(r.counted, 2) },
        { k: 'الفرق', v: r.balanced ? 'صفر — متطابق' : (r.diff > 0 ? 'زيادة ' + UI.money(r.diff, 2) : 'عجز ' + UI.money(Math.abs(r.diff), 2)) },
        { k: 'الفرق كنسبة', v: Calc.pct(r.diffPct, 2) }
      ]);
    }
    UI.wire(['opening', 'cashSales', 'expenses', 'payouts', 'counted'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'تسوية وردية الكاشير — حاسبات\n' +
        'المتوقع: ' + UI.money(last.expected, 2) + '\n' +
        'الفرق: ' + UI.money(last.diff, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= سلفة الموظف ================= */
  Pages['employee-advance'] = function () {
    var last = null;
    function run() {
      var r = Calc.employeeAdvance({
        advance: UI.val('advance'), deduction: UI.val('deduction'),
        salary: UI.val('salary'), paidMonths: UI.val('paidMonths')
      });
      last = r;
      UI.setHTML('rRemaining', Calc.fmt(r.remaining, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'قيمة السلفة', v: UI.money(r.advance, 2) },
        { k: 'الخصم الشهري', v: UI.money(r.deduction, 2) },
        { k: 'الشهور اللي اتخصمت', v: Calc.fmt(r.paidMonths, 0) },
        { k: 'اللي اتسدد', v: UI.money(r.repaid, 2) + ' (' + Calc.pct(r.repaidPct, 1) + ')' },
        { k: 'الباقي على الموظف', v: UI.money(r.remaining, 2), total: true },
        { k: 'شهور باقية للسداد', v: Calc.fmt(r.monthsLeft, 0) },
        { k: 'خصم الشهر الجاي', v: UI.money(r.thisMonth, 2) },
        { k: 'صافي المرتب بعد الخصم', v: UI.money(r.netSalary, 2) + ' من ' + UI.money(r.salary, 0) }
      ]);
    }
    UI.wire(['advance', 'deduction', 'salary', 'paidMonths'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'سلفة الموظف — حاسبات\n' +
        'اتسدد: ' + UI.money(last.repaid, 2) + '\n' +
        'باقي: ' + UI.money(last.remaining, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= زيادة الإيجار ================= */
  Pages['rent-escalation'] = function () {
    var last = null;
    function run() {
      var r = Calc.rentEscalation({ rent: UI.val('rent'), increase: UI.val('increase'), years: UI.val('years') });
      last = r;
      UI.setHTML('rTotal', Calc.fmt(r.total, 0));
      var rows = [{ k: 'الإيجار الشهري الحالي', v: UI.money(r.rent, 0) }, { k: 'نسبة الزيادة السنوية', v: Calc.pct(r.increasePct, 1) }];
      r.rows.forEach(function (x) {
        rows.push({ k: 'سنة ' + x.year + ' — شهري ' + UI.money(x.monthly, 0), v: UI.money(x.annual, 0) });
      });
      rows.push({ k: 'إجمالي العقد', v: UI.money(r.total, 0), total: true });
      rows.push({ k: 'متوسط شهري على المدة', v: UI.money(r.averageMonthly, 0) });
      rows.push({ k: 'زيادة عن عقد ثابت', v: UI.money(r.extraVsFlat, 0) });
      UI.setRows(UI.$('rows'), rows);
    }
    UI.wire(['rent', 'increase', 'years'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'تكلفة عقد الإيجار — حاسبات\n' +
        'إجمالي المدة: ' + UI.money(last.total, 0) + '\n' +
        'متوسط شهري: ' + UI.money(last.averageMonthly, 0) + UI.siteUrl();
    });
    run();
  };

  /* ================= دفعة مقدمة لمورد ================= */
  Pages['supplier-advance'] = function () {
    var last = null;
    function run() {
      var r = Calc.supplierAdvance({ advance: UI.val('advance'), invoice: UI.val('invoice') });
      last = r;
      UI.setHTML('rAdv', Calc.fmt(r.remainingAdvance, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'الدفعة المقدمة', v: UI.money(r.advance, 2) },
        { k: 'قيمة الفاتورة', v: UI.money(r.invoice, 2) },
        { k: 'المستخدم من الدفعة', v: UI.money(r.applied, 2) + ' (' + Calc.pct(r.advancePct, 1) + ' من الدفعة)' },
        { k: 'الباقي ليك عند المورد', v: UI.money(r.remainingAdvance, 2), total: true },
        { k: 'مستحق على الشركة للمورد', v: UI.money(r.dueToSupplier, 2) },
        { k: 'الحالة', v: r.settled ? 'الدفعة والفاتورة متساويين' : (r.dueToSupplier > 0 ? 'فيه باقي مستحق للمورد' : 'فيه رصيد دفعة ليك') }
      ]);
    }
    UI.wire(['advance', 'invoice'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'الدفعة المقدمة للمورد — حاسبات\n' +
        'مستخدم: ' + UI.money(last.applied, 2) + '\n' +
        'باقي دفعة: ' + UI.money(last.remainingAdvance, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= تحصيل دين مشطوب ================= */
  Pages['bad-debt-recovery'] = function () {
    var last = null;
    function run() {
      var r = Calc.badDebtRecovery({ debt: UI.val('debt'), recovered: UI.val('recovered') });
      last = r;
      UI.setHTML('rRec', Calc.fmt(r.recovered, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'المبلغ المشطوب', v: UI.money(r.debt, 2) },
        { k: 'اللي اتحصل', v: UI.money(r.recovered, 2) },
        { k: 'نسبة التحصيل', v: Calc.pct(r.recoveryPct, 1) },
        { k: 'الباقي مشطوب', v: UI.money(r.remaining, 2), total: true },
        { k: 'الحالة', v: r.isFull ? 'اتحصل بالكامل' : 'تحصيل جزئي' }
      ]);
    }
    UI.wire(['debt', 'recovered'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'تحصيل دين مشطوب — حاسبات\n' +
        'اتحصل: ' + UI.money(last.recovered, 2) + '\n' +
        'باقي مشطوب: ' + UI.money(last.remaining, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= ربحية الفرع ================= */
  Pages['branch-pnl'] = function () {
    var last = null;
    function run() {
      var r = Calc.branchPnl({ revenue: UI.val('revenue'), direct: UI.val('direct'), overhead: UI.val('overhead') });
      last = r;
      UI.setHTML('rProfit', Calc.fmt(r.profit, 0));
      UI.setRows(UI.$('rows'), [
        { k: 'إيراد الفرع', v: UI.money(r.revenue, 0) },
        { k: 'التكلفة المباشرة', v: UI.money(r.direct, 0) },
        { k: 'هامش المساهمة', v: UI.money(r.gross, 0) + ' (' + Calc.pct(r.grossPct, 1) + ')' },
        { k: 'المصاريف المحملة', v: UI.money(r.overhead, 0) + ' (' + Calc.pct(r.overheadPct, 1) + ')' },
        { k: 'ربح الفرع', v: UI.money(r.profit, 0), total: true },
        { k: 'نسبة ربح الفرع', v: Calc.pct(r.profitPct, 1) },
        { k: 'إيراد التعادل بعد التحميل', v: UI.money(r.breakEvenRevenue, 0) },
        { k: 'الحكم', v: r.profit > 0 ? 'الفرع مغطي تكاليفه المحملة' : 'الفرع مش مغطي التكاليف المحملة' }
      ]);
    }
    UI.wire(['revenue', 'direct', 'overhead'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'ربحية الفرع — حاسبات\n' +
        'هامش المساهمة: ' + UI.money(last.gross, 0) + '\n' +
        'ربح الفرع: ' + UI.money(last.profit, 0) + UI.siteUrl();
    });
    run();
  };

  /* ================= قرض بفترة سماح ================= */
  Pages['loan-grace'] = function () {
    var last = null;
    function run() {
      var r = Calc.loanGrace({
        amount: UI.val('amount'), rate: UI.val('rate'),
        graceMonths: UI.val('graceMonths'), years: UI.val('years')
      });
      last = r;
      UI.setHTML('rInstall', Calc.fmt(r.installment, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'مبلغ القرض', v: UI.money(r.amount, 2) },
        { k: 'شهور السماح', v: Calc.fmt(r.graceMonths, 0) },
        { k: 'فوايد فترة السماح', v: UI.money(r.graceInterest, 2) },
        { k: 'الأصل بعد الرسملة', v: UI.money(r.principal, 2) },
        { k: 'القسط الشهري', v: UI.money(r.installment, 2), total: true },
        { k: 'عدد الأقساط', v: Calc.fmt(r.months, 0) },
        { k: 'إجمالي المدفوع', v: UI.money(r.totalPaid, 2) },
        { k: 'إجمالي الفوايد', v: UI.money(r.totalInterest, 2) }
      ]);
    }
    UI.wire(['amount', 'rate', 'graceMonths', 'years'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'قرض بفترة سماح — حاسبات\n' +
        'القسط: ' + UI.money(last.installment, 2) + '\n' +
        'إجمالي المدفوع: ' + UI.money(last.totalPaid, 0) + UI.siteUrl();
    });
    run();
  };

  /* ================= الضريبة العقارية السنوية ================= */
  Pages['property-tax-annual'] = function () {
    var last = null;
    function run() {
      var r = Calc.propertyTaxIncentive({
        annualTax: UI.val('annualTax'), unitType: UI.val('unitType'),
        underAccount: UI.val('underAccount'), marketValue: UI.val('marketValue')
      });
      last = r;
      UI.setHTML('rNet', Calc.fmt(r.netAfterBase, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'الضريبة السنوية المستحقة', v: UI.money(r.annualTax, 2) },
        { k: 'حافز تقديم الإقرار في الموعد', v: Calc.pct(r.basePct, 0) },
        { k: 'قيمة الحافز', v: UI.money(r.baseDiscount, 2) },
        { k: 'الضريبة بعد حافز الإقرار', v: UI.money(r.netAfterBase, 2), total: true },
        { k: 'حافز السداد تحت الحساب', v: r.extraAnnounced ? '٥٪ إضافية (مش محسوبة هنا)' : 'مش مستخدم' },
        { k: 'نص المصدر عن الحافزين مع بعض', v: 'الإجمالي يصل إلى ٣٠٪ سكني و١٥٪ غير سكني' },
        { k: 'القيمة السوقية للوحدة', v: UI.money(r.marketValue, 0) },
        { k: 'إعفاء السكن الرئيسي', v: r.eligibleExemption ? 'مؤهل لطلب إعفاء إلكتروني (لحد 8 مليون)' : 'فوق حد الإعفاء (8 مليون)' }
      ]);
    }
    UI.wire(['annualTax', 'unitType', 'underAccount', 'marketValue'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'الضريبة العقارية السنوية — حاسبات\n' +
        'حافز الإقرار: ' + Calc.pct(last.basePct, 0) + '\n' +
        'بعد الحافز: ' + UI.money(last.netAfterBase, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= تكلفة الكيلومتر ================= */
  Pages['cost-per-km'] = function () {
    var last = null;
    function run() {
      var r = Calc.costPerKm({
        km: UI.val('km'), fuel: UI.val('fuel'), maintenance: UI.val('maintenance'),
        insurance: UI.val('insurance'), depreciation: UI.val('depreciation'),
        other: UI.val('other'), days: UI.val('days')
      });
      last = r;
      UI.setHTML('rPerKm', Calc.fmt(r.perKm, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'البنزين', v: UI.money(r.fuel, 2) + ' (' + Calc.pct(r.fuelShare, 1) + ')' },
        { k: 'الصيانة والزيت', v: UI.money(r.maintenance, 2) },
        { k: 'التأمين والترخيص', v: UI.money(r.insurance, 2) },
        { k: 'الإهلاك', v: UI.money(r.depreciation, 2) },
        { k: 'مصاريف تانية', v: UI.money(r.other, 2) },
        { k: 'إجمالي المصاريف الشهرية', v: UI.money(r.total, 2), total: true },
        { k: 'تكلفة الكيلومتر', v: UI.money(r.perKm, 2) },
        { k: 'تكلفة يوم العمل', v: UI.money(r.perDay, 2) }
      ]);
    }
    UI.wire(['km', 'fuel', 'maintenance', 'insurance', 'depreciation', 'other', 'days'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'تكلفة الكيلومتر — حاسبات\n' +
        'المصاريف: ' + UI.money(last.total, 0) + '\n' +
        'الكيلومتر: ' + UI.money(last.perKm, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= تسعير رحلة توصيل ================= */
  Pages['delivery-pricing'] = function () {
    var last = null;
    function run() {
      var r = Calc.deliveryPricing({ distance: UI.val('distance'), perKm: UI.val('perKm'), extra: UI.val('extra'), margin: UI.val('margin') });
      last = r;
      UI.setHTML('rPrice', Calc.fmt(r.price, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'المسافة', v: Calc.fmt(r.distance, 1) + ' كم' },
        { k: 'تكلفة المسافة', v: UI.money(r.distance * r.perKm, 2) },
        { k: 'مصاريف ثابتة للرحلة', v: UI.money(r.extra, 2) },
        { k: 'تكلفة الرحلة', v: UI.money(r.tripCost, 2), total: true },
        { k: 'الهامش', v: Calc.pct(r.marginPct, 0) },
        { k: 'الربح من الرحلة', v: UI.money(r.profit, 2) },
        { k: 'سعر التوصيل المقترح', v: UI.money(r.price, 2) },
        { k: 'ربح الكيلومتر', v: UI.money(r.profitPerKm, 2) }
      ]);
    }
    UI.wire(['distance', 'perKm', 'extra', 'margin'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'تسعير التوصيل — حاسبات\n' +
        'التكلفة: ' + UI.money(last.tripCost, 2) + '\n' +
        'السعر: ' + UI.money(last.price, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= التارجت اليومي للمحل ================= */
  Pages['shop-daily-target'] = function () {
    var last = null;
    function run() {
      var r = Calc.shopDailyTarget({ rent: UI.val('rent'), salaries: UI.val('salaries'), other: UI.val('other'), days: UI.val('days'), margin: UI.val('margin') });
      last = r;
      UI.setHTML('rDaily', Calc.fmt(r.dailySales, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'الإيجار', v: UI.money(r.rent, 0) },
        { k: 'المرتبات', v: UI.money(r.salaries, 0) },
        { k: 'مصاريف تانية', v: UI.money(r.other, 0) },
        { k: 'إجمالي المصاريف الشهرية', v: UI.money(r.fixed, 0), total: true },
        { k: 'التكلفة اليومية', v: UI.money(r.dailyCost, 2) },
        { k: 'الهامش', v: Calc.pct(r.marginPct, 0) },
        { k: 'مبيعات التعادل اليومية', v: UI.money(r.dailySales, 2) },
        { k: 'مبيعات التعادل الشهرية', v: UI.money(r.monthlySales, 0) }
      ]);
    }
    UI.wire(['rent', 'salaries', 'other', 'days', 'margin'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'التارجت اليومي للمحل — حاسبات\n' +
        'التكلفة اليومية: ' + UI.money(last.dailyCost, 2) + '\n' +
        'التارجت: ' + UI.money(last.dailySales, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= تاريخ استحقاق الفاتورة ================= */
  Pages['invoice-due-date'] = function () {
    var last = null;
    function run() {
      var r = Calc.invoiceDueDate({ date: UI.val('date'), terms: UI.val('terms'), today: UI.val('today') });
      if (!r) {
        UI.setHTML('rDue', '—');
        UI.setRows(UI.$('rows'), []);
        return;
      }
      last = r;
      UI.setHTML('rDue', r.dueDate);
      UI.setRows(UI.$('rows'), [
        { k: 'تاريخ الفاتورة', v: r.invoiceDate },
        { k: 'مدة الدفع', v: Calc.fmt(r.terms, 0) + ' يوم' },
        { k: 'تاريخ الاستحقاق', v: r.dueDate, total: true },
        { k: 'الأيام الباقية', v: r.daysLeft === null ? '—' : Calc.fmt(r.daysLeft, 0) + ' يوم' },
        { k: 'الحالة', v: r.overdue ? 'متأخرة' : (r.dueToday ? 'مستحقة النهاردة' : 'لسه في المدة') }
      ]);
    }
    UI.wire(['date', 'terms', 'today'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'استحقاق فاتورة — حاسبات\n' +
        'الاستحقاق: ' + last.dueDate + '\n' +
        'باقي: ' + (last.daysLeft === null ? '—' : last.daysLeft + ' يوم') + UI.siteUrl();
    });
    run();
  };

  /* ================= تكلفة ساعة العمل ================= */
  Pages['cost-per-hour'] = function () {
    var last = null;
    function run() {
      var r = Calc.costPerHour({
        salary: UI.val('salary'), insurance: UI.val('insurance'),
        workDays: UI.val('workDays'), hours: UI.val('hours'), leaveDays: UI.val('leaveDays')
      });
      last = r;
      UI.setHTML('rHour', Calc.fmt(r.costPerHour, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'المرتب الشهري', v: UI.money(r.salary, 2) },
        { k: 'تأمينات صاحب العمل', v: UI.money(r.insurance, 2) },
        { k: 'التكلفة السنوية', v: UI.money(r.annualCost, 2), total: true },
        { k: 'أيام العمل المنتجة', v: Calc.fmt(r.productiveDays, 0) },
        { k: 'الساعات المنتجة', v: Calc.fmt(r.productiveHours, 0) },
        { k: 'تكلفة الساعة', v: UI.money(r.costPerHour, 2) },
        { k: 'تكلفة يوم العمل', v: UI.money(r.costPerDay, 2) },
        { k: 'مقارنة: المرتب ÷ 176 ساعة', v: UI.money(r.salary / 176, 2) }
      ]);
    }
    UI.wire(['salary', 'insurance', 'workDays', 'hours', 'leaveDays'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'تكلفة ساعة العمل — حاسبات\n' +
        'الساعة: ' + UI.money(last.costPerHour, 2) + '\n' +
        'اليوم: ' + UI.money(last.costPerDay, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= السداد المبكر للقرض ================= */
  Pages['loan-early-settlement'] = function () {
    var last = null;
    function run() {
      var r = Calc.loanEarlySettlement({
        balance: UI.val('balance'), rate: UI.val('rate'),
        months: UI.val('months'), penalty: UI.val('penalty')
      });
      last = r;
      UI.setHTML('rSaved', Calc.fmt(r.saved, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'الرصيد المتبقي', v: UI.money(r.balance, 2) },
        { k: 'القسط الحالي', v: UI.money(r.installment, 2) },
        { k: 'الأقساط الباقية', v: Calc.fmt(r.months, 0) },
        { k: 'إجمالي اللي هيدفع لو كمّل', v: UI.money(r.totalFuture, 2) },
        { k: 'منها فوايد مستقبلية', v: UI.money(r.futureInterest, 2) },
        { k: 'تعويض السداد المبكر', v: UI.money(r.penalty, 2) + ' (' + Calc.pct(r.penaltyPct, 1) + ')' },
        { k: 'المطلوب دفعه دلوقتي', v: UI.money(r.toPayNow, 2), total: true },
        { k: 'الوفر بعد التعويض', v: UI.money(r.saved, 2) + ' (' + Calc.pct(r.savedPct, 1) + ' من الفوايد)' }
      ]);
    }
    UI.wire(['balance', 'rate', 'months', 'penalty'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'السداد المبكر — حاسبات\n' +
        'المطلوب: ' + UI.money(last.toPayNow, 2) + '\n' +
        'الوفر: ' + UI.money(last.saved, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= حد الائتمان للعميل ================= */
  Pages['customer-credit-limit'] = function () {
    var last = null;
    function run() {
      var r = Calc.customerCreditLimit({
        monthlySales: UI.val('monthlySales'), collectionDays: UI.val('collectionDays'),
        buffer: UI.val('buffer'), risk: UI.val('risk')
      });
      last = r;
      UI.setHTML('rLimit', Calc.fmt(r.limit, 0));
      UI.setRows(UI.$('rows'), [
        { k: 'مبيعات العميل الشهرية', v: UI.money(r.monthlySales, 0) },
        { k: 'مدة التحصيل', v: Calc.fmt(r.collectionDays, 0) + ' يوم' },
        { k: 'التعرض المتوقع', v: UI.money(r.exposure, 0) },
        { k: 'هامش أمان', v: Calc.pct(r.bufferPct, 0) },
        { k: 'حد الائتمان المقترح', v: UI.money(r.limit, 0), total: true },
        { k: 'نسبة المخاطرة المفترضة', v: Calc.pct(r.riskPct, 1) },
        { k: 'الخسارة المتوقعة', v: UI.money(r.expectedLoss, 0) },
        { k: 'مبيعات شهرية عند الحد', v: UI.money(r.monthlyAtLimit, 0) }
      ]);
    }
    UI.wire(['monthlySales', 'collectionDays', 'buffer', 'risk'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'حد الائتمان — حاسبات\n' +
        'الحد المقترح: ' + UI.money(last.limit, 0) + '\n' +
        'التعرض: ' + UI.money(last.exposure, 0) + UI.siteUrl();
    });
    run();
  };

  /* ================= توزيع مكافأة على الفريق ================= */
  Pages['bonus-pool-split'] = function () {
    var last = null;
    function run() {
      var r = Calc.bonusPoolSplit({ pool: UI.val('pool'), w1: UI.val('w1'), w2: UI.val('w2'), w3: UI.val('w3') });
      last = r;
      UI.setHTML('rPool', Calc.fmt(r.pool, 0));
      var rows = [{ k: 'إجمالي المكافأة', v: UI.money(r.pool, 0) }];
      r.parts.forEach(function (p) {
        rows.push({ k: 'موظف ' + p.n + ' — وزن ' + Calc.fmt(p.weight, 0) + ' (' + Calc.pct(p.share, 1) + ')', v: UI.money(p.amount, 2) });
      });
      rows.push({ k: 'مجموع الأوزان', v: Calc.fmt(r.sum, 0), total: true });
      UI.setRows(UI.$('rows'), rows);
    }
    UI.wire(['pool', 'w1', 'w2', 'w3'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'توزيع المكافأة — حاسبات\n' +
        'الإجمالي: ' + UI.money(last.pool, 0) + '\n' +
        'الأول: ' + UI.money(last.parts[0].amount, 0) + UI.siteUrl();
    });
    run();
  };

  /* ================= إيراد الاشتراكات الشهري ================= */
  Pages['subscription-mrr'] = function () {
    var last = null;
    function run() {
      var r = Calc.subscriptionMrr({
        subs: UI.val('subs'), price: UI.val('price'),
        churn: UI.val('churn'), added: UI.val('added')
      });
      last = r;
      UI.setHTML('rMrr', Calc.fmt(r.mrrAfter, 0));
      UI.setRows(UI.$('rows'), [
        { k: 'المشتركون الحاليون', v: Calc.fmt(r.subs, 0) },
        { k: 'سعر الاشتراك الشهري', v: UI.money(r.price, 2) },
        { k: 'الإيراد الشهري الحالي MRR', v: UI.money(r.mrr, 0), total: true },
        { k: 'اللي بيسيبوا (' + Calc.pct(r.churnPct, 1) + ')', v: Calc.fmt(r.churnedSubs, 0) + ' مشترك = ' + UI.money(r.churnLoss, 0) },
        { k: 'مشتركين جدد', v: Calc.fmt(r.added, 0) + ' = ' + UI.money(r.newMrr, 0) },
        { k: 'صافي التغيير', v: UI.money(r.net, 0) + ' (' + Calc.pct(r.growthPct, 1) + ')' },
        { k: 'الإيراد الشهري بعد التغيير', v: UI.money(r.mrrAfter, 0) },
        { k: 'الإيراد السنوي المتكرر ARR', v: UI.money(r.arr, 0) },
        { k: 'متوسط عمر المشترك', v: Calc.fmt(r.lifetimeMonths, 1) + ' شهر' }
      ]);
    }
    UI.wire(['subs', 'price', 'churn', 'added'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'إيراد الاشتراكات — حاسبات\n' +
        'MRR: ' + UI.money(last.mrrAfter, 0) + '\n' +
        'النمو: ' + Calc.pct(last.growthPct, 1) + UI.siteUrl();
    });
    run();
  };

  /* ================= تكلفة تخزين الوحدة ================= */
  Pages['warehouse-cost'] = function () {
    var last = null;
    function run() {
      var r = Calc.warehouseCost({
        rent: UI.val('rent'), salaries: UI.val('salaries'), utilities: UI.val('utilities'),
        other: UI.val('other'), units: UI.val('units'), months: UI.val('months')
      });
      last = r;
      UI.setHTML('rPerUnit', Calc.fmt(r.perUnit, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'إيجار المخزن', v: UI.money(r.rent, 0) },
        { k: 'مرتبات العاملين', v: UI.money(r.salaries, 0) },
        { k: 'كهربا ومياه', v: UI.money(r.utilities, 0) },
        { k: 'مصاريف تانية', v: UI.money(r.other, 0) },
        { k: 'إجمالي تكلفة التخزين الشهرية', v: UI.money(r.total, 0), total: true },
        { k: 'عدد الوحدات في المخزن', v: Calc.fmt(r.units, 0) },
        { k: 'تكلفة الوحدة شهريًا', v: UI.money(r.perUnit, 2) },
        { k: 'متوسط فترة التخزين', v: Calc.fmt(r.months, 0) + ' شهر' },
        { k: 'تكلفة التخزين للوحدة المباعة', v: UI.money(r.holdingCost, 2) }
      ]);
    }
    UI.wire(['rent', 'salaries', 'utilities', 'other', 'units', 'months'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'تكلفة تخزين الوحدة — حاسبات\n' +
        'شهريًا: ' + UI.money(last.perUnit, 2) + '\n' +
        'للمباعة: ' + UI.money(last.holdingCost, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= الجمعية الشهرية ================= */
  Pages['rosca'] = function () {
    var last = null;
    function run() {
      var r = Calc.rosca({ monthly: UI.val('monthly'), members: UI.val('members'), turn: UI.val('turn'), rate: UI.val('rate') });
      last = r;
      UI.setHTML('rPool', Calc.fmt(r.pool, 0));
      UI.setRows(UI.$('rows'), [
        { k: 'الاشتراك الشهري', v: UI.money(r.monthly, 0) },
        { k: 'عدد الأفراد', v: Calc.fmt(r.members, 0) },
        { k: 'المبلغ اللي هتقبضه', v: UI.money(r.pool, 0), total: true },
        { k: 'إجمالي اللي هتدفعه', v: UI.money(r.totalPay, 0) },
        { k: 'دورك', v: 'الشهر ' + Calc.fmt(r.turn, 0) },
        { k: 'بتدفع قبل ما تقبض', v: Calc.fmt(r.monthsBefore, 0) + ' شهر = ' + UI.money(r.paidBefore, 0) },
        { k: 'بتستفيد بالمبلغ', v: Calc.fmt(r.monthsAfter, 0) + ' شهر' },
        { k: 'قيمة الاستفادة بمعدل ' + Calc.pct(+UI.val('rate'), 0), v: UI.money(r.benefit, 0) },
        { k: 'لو دورك الأول', v: UI.money(r.firstTurnBenefit, 0) + ' استفادة' },
        { k: 'لو دورك الأخير', v: 'صفر استفادة — بتدفع سنة كاملة قبل ما تقبض' }
      ]);
    }
    UI.wire(['monthly', 'members', 'turn', 'rate'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'الجمعية الشهرية — حاسبات\n' +
        'هتقبض: ' + UI.money(last.pool, 0) + '\n' +
        'دورك: ' + last.turn + ' من ' + last.members + UI.siteUrl();
    });
    run();
  };

  /* ================= التمويل العقاري ================= */
  Pages['mortgage'] = function () {
    var last = null;
    function run() {
      var r = Calc.mortgage({
        price: UI.val('price'), down: UI.val('down'), rate: UI.val('rate'),
        years: UI.val('years'), income: UI.val('income')
      });
      last = r;
      UI.setHTML('rInstall', Calc.fmt(r.installment, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'سعر الوحدة', v: UI.money(r.price, 0) },
        { k: 'المقدم', v: UI.money(r.down, 0) + ' (' + Calc.pct(r.downPct, 1) + ')' },
        { k: 'مبلغ التمويل', v: UI.money(r.principal, 0), total: true },
        { k: 'النسبة السنوية', v: Calc.pct(r.rate, 2) },
        { k: 'المدة', v: Calc.fmt(r.years, 0) + ' سنة (' + Calc.fmt(r.months, 0) + ' قسط)' },
        { k: 'القسط الشهري', v: UI.money(r.installment, 2) },
        { k: 'إجمالي المدفوع', v: UI.money(r.totalPaid, 0) },
        { k: 'إجمالي الفوايد', v: UI.money(r.totalInterest, 0) },
        { k: 'القسط من الدخل', v: r.income > 0 ? Calc.pct(r.incomeShare, 1) + (r.affordable ? ' — في الحدود' : ' — أعلى من 40٪') : 'ادخل الدخل' }
      ]);
    }
    UI.wire(['price', 'down', 'rate', 'years', 'income'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'التمويل العقاري — حاسبات\n' +
        'القسط: ' + UI.money(last.installment, 2) + '\n' +
        'إجمالي الفوايد: ' + UI.money(last.totalInterest, 0) + UI.siteUrl();
    });
    run();
  };

  /* ================= النسبة المئوية ================= */
  Pages['percentage'] = function () {
    var last = null;
    function run() {
      var r = Calc.percentage({ value: UI.val('value'), pct: UI.val('pct'), from: UI.val('from'), to: UI.val('to') });
      last = r;
      UI.setHTML('rPart', Calc.fmt(r.part, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'المبلغ الأساسي', v: UI.money(r.value, 2) },
        { k: 'النسبة', v: Calc.pct(r.pct, 2) },
        { k: 'قيمة النسبة', v: UI.money(r.part, 2), total: true },
        { k: 'المبلغ بعد الإضافة', v: UI.money(r.add, 2) },
        { k: 'المبلغ بعد الخصم', v: UI.money(r.sub, 2) },
        { k: 'التغيير من ' + Calc.fmt(r.from, 0) + ' لـ' + Calc.fmt(r.to, 0), v: Calc.pct(r.changePct, 2) },
        { k: 'الأول نسبة من التاني', v: Calc.pct(r.sharePct, 2) }
      ]);
    }
    UI.wire(['value', 'pct', 'from', 'to'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'النسبة المئوية — حاسبات\n' +
        Calc.pct(last.pct, 2) + ' من ' + UI.money(last.value, 0) + ' = ' + UI.money(last.part, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= التأمينات الاجتماعية ================= */
  Pages['social-insurance'] = function () {
    var last = null;
    function run() {
      var r = Calc.socialInsurance({ wage: UI.val('wage') });
      last = r;
      UI.setHTML('rEmployee', Calc.fmt(r.employee, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'الأجر الشهري', v: UI.money(r.wage, 2) },
        { k: 'أجر الاشتراك المستخدم', v: UI.money(r.base, 2) + (r.capped ? ' (الحد الأقصى)' : (r.belowMin ? ' (الحد الأدنى)' : '')) },
        { k: 'حصة العامل (' + Calc.pct(r.employeeRate, 2) + ')', v: UI.money(r.employee, 2) },
        { k: 'حصة صاحب العمل (' + Calc.pct(r.employerRate, 2) + ')', v: UI.money(r.employer, 2) },
        { k: 'إجمالي المساهمة الشهرية', v: UI.money(r.total, 2), total: true },
        { k: 'صافي الأجر بعد حصة العامل', v: UI.money(r.netAfterEmployee, 2) },
        { k: 'حدود أجر الاشتراك', v: UI.money(r.minWage, 0) + ' — ' + UI.money(r.maxWage, 0) }
      ]);
    }
    UI.wire(['wage'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'التأمينات الاجتماعية — حاسبات\n' +
        'حصة العامل: ' + UI.money(last.employee, 2) + '\n' +
        'حصة صاحب العمل: ' + UI.money(last.employer, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= ضريبة دخل الفرد ================= */
  Pages['individual-tax'] = function () {
    var last = null;
    function run() {
      var r = Calc.individualTax({ monthly: UI.val('monthly'), insured: UI.val('insured') });
      last = r;
      UI.setHTML('rAnnualTax', Calc.fmt(r.annualTax, 0));
      var rows = [
        { k: 'المرتب الشهري', v: UI.money(r.monthly, 2) },
        { k: 'التأمينات الشهرية', v: UI.money(r.monthlyInsurance, 2) },
        { k: 'ضريبة الشهر', v: UI.money(r.monthlyTax, 2) },
        { k: 'صافي الشهر', v: UI.money(r.net, 2) },
        { k: 'الدخل السنوي', v: UI.money(r.annualGross, 0) },
        { k: 'الإعفاء الشخصي', v: UI.money(r.exemption, 0) },
        { k: 'الوعاء الخاضع', v: UI.money(r.taxable, 0) },
        { k: 'الضريبة السنوية', v: UI.money(r.annualTax, 0), total: true },
        { k: 'النسبة الفعلية من الدخل', v: Calc.pct(r.effectiveRate, 2) }
      ];
      UI.setRows(UI.$('rows'), rows);
    }
    UI.wire(['monthly', 'insured'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'ضريبة دخل الفرد — حاسبات\n' +
        'الضريبة السنوية: ' + UI.money(last.annualTax, 0) + '\n' +
        'الفعلية: ' + Calc.pct(last.effectiveRate, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= شطب مخزون تالف ================= */
  Pages['stock-write-off'] = function () {
    var last = null;
    function run() {
      var r = Calc.stockWriteOff({ units: UI.val('units'), unitCost: UI.val('unitCost'), sellPrice: UI.val('sellPrice') });
      last = r;
      UI.setHTML('rLoss', Calc.fmt(r.loss, 0));
      UI.setRows(UI.$('rows'), [
        { k: 'عدد الوحدات التالفة', v: Calc.fmt(r.units, 0) },
        { k: 'تكلفة الوحدة', v: UI.money(r.unitCost, 2) },
        { k: 'الخسارة في المخزون', v: UI.money(r.loss, 0), total: true },
        { k: 'سعر البيع المفترض', v: UI.money(r.sellPrice, 2) },
        { k: 'إيراد ضائع', v: UI.money(r.lostRevenue, 0) },
        { k: 'هامش ضائع', v: UI.money(r.lostMargin, 0) },
        { k: 'تكلفة الوحدة المشطوبة', v: UI.money(r.avgUnit, 2) }
      ]);
    }
    UI.wire(['units', 'unitCost', 'sellPrice'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'شطب مخزون — حاسبات\n' +
        'الخسارة: ' + UI.money(last.loss, 0) + '\n' +
        'هامش ضائع: ' + UI.money(last.lostMargin, 0) + UI.siteUrl();
    });
    run();
  };

  /* ================= غرامة تأخير القسط ================= */
  Pages['late-installment-fee'] = function () {
    var last = null;
    function run() {
      var r = Calc.lateInstallmentFee({ installment: UI.val('installment'), days: UI.val('days'), dailyPct: UI.val('dailyPct') });
      last = r;
      UI.setHTML('rFee', Calc.fmt(r.fee, 2));
      UI.setRows(UI.$('rows'), [
        { k: 'قيمة القسط', v: UI.money(r.installment, 2) },
        { k: 'أيام التأخير', v: Calc.fmt(r.days, 0) },
        { k: 'غرامة اليوم', v: Calc.pct(r.dailyPct, 3) },
        { k: 'قيمة الغرامة', v: UI.money(r.fee, 2), total: true },
        { k: 'إجمالي المطلوب', v: UI.money(r.total, 2) },
        { k: 'الغرامة كنسبة من القسط', v: Calc.pct(r.feePct, 2) },
        { k: 'الغرامة لو استمرت سنة', v: Calc.pct(r.annualizedPct, 1) }
      ]);
    }
    UI.wire(['installment', 'days', 'dailyPct'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'غرامة تأخير قسط — حاسبات\n' +
        'الغرامة: ' + UI.money(last.fee, 2) + '\n' +
        'الإجمالي: ' + UI.money(last.total, 2) + UI.siteUrl();
    });
    run();
  };

  /* ================= شروط دفع المورد ================= */
  Pages['supplier-terms'] = function () {
    var last = null;
    function run() {
      var r = Calc.supplierTerms({
        invoice: UI.val('invoice'), discPct: UI.val('discPct'),
        discDays: UI.val('discDays'), netDays: UI.val('netDays')
      });
      last = r;
      UI.setHTML('rAnnual', Calc.fmt(r.annualCostPct, 1));
      UI.setRows(UI.$('rows'), [
        { k: 'قيمة الفاتورة', v: UI.money(r.invoice, 0) },
        { k: 'الخصم', v: Calc.pct(r.discPct, 1) + ' = ' + UI.money(r.discount, 0) },
        { k: 'المدفوع لو استفدت بالخصم', v: UI.money(r.payNow, 0) },
        { k: 'الأيام الإضافية لو استنيت', v: Calc.fmt(r.extraDays, 0) + ' يوم' },
        { k: 'تكلفة التنازل عن الخصم سنويًا', v: Calc.pct(r.annualCostPct, 1), total: true },
        { k: 'القرار', v: r.annualCostPct > 20 ? 'خد الخصم — التكلفة عالية' : 'قارن بتكلفة تمويلك' }
      ]);
    }
    UI.wire(['invoice', 'discPct', 'discDays', 'netDays'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'شروط دفع المورد — حاسبات\n' +
        'الخصم: ' + UI.money(last.discount, 0) + '\n' +
        'تكلفة التنازل: ' + Calc.pct(last.annualCostPct, 1) + UI.siteUrl();
    });
    run();
  };

  /* ================= تكلفة استبدال موظف ================= */
  Pages['turnover-cost'] = function () {
    var last = null;
    function run() {
      var r = Calc.turnoverCost({
        salary: UI.val('salary'), recruit: UI.val('recruit'),
        trainingMonths: UI.val('trainingMonths'), productivityLoss: UI.val('productivityLoss')
      });
      last = r;
      UI.setHTML('rTotal', Calc.fmt(r.total, 0));
      UI.setRows(UI.$('rows'), [
        { k: 'المرتب الشهري', v: UI.money(r.salary, 0) },
        { k: 'تكلفة التوظيف والاختيار', v: UI.money(r.recruit, 0) },
        { k: 'شهور التدريب', v: Calc.fmt(r.trainingMonths, 0) },
        { k: 'فقد إنتاجية أثناء التدريب', v: Calc.pct(r.productivityLossPct, 0) },
        { k: 'تكلفة فقد الإنتاجية', v: UI.money(r.trainingCost, 0) },
        { k: 'إجمالي تكلفة الاستبدال', v: UI.money(r.total, 0), total: true },
        { k: 'بكام شهر من المرتب', v: Calc.fmt(r.monthsOfSalary, 2) + ' شهر' }
      ]);
    }
    UI.wire(['salary', 'recruit', 'trainingMonths', 'productivityLoss'], run);
    UI.bindShare(function () {
      if (!last) return '';
      return 'تكلفة استبدال موظف — حاسبات\n' +
        'الإجمالي: ' + UI.money(last.total, 0) + '\n' +
        'يعني ' + Calc.fmt(last.monthsOfSalary, 1) + ' شهر مرتب' + UI.siteUrl();
    });
    run();
  };

  var page = document.body.getAttribute('data-page');
  if (Pages[page]) Pages[page]();

  document.querySelectorAll('.reviewed').forEach(function (el) {
    el.textContent = DATA.reviewedAr;
  });
})();
