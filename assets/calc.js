/* حاسبات — كل المعادلات هنا. مفيش أي رقم مخترع: الأرقام الرسمية في data.js */
(function (root) {
  var DATA = root.DATA || (typeof require !== 'undefined' ? require('./data.js') : null);
  var Calc = {};

  /* ---------------- تنسيق ---------------- */
  Calc.fmt = function (v, dp) {
    if (v == null || !isFinite(v)) return '—';
    dp = dp == null ? 2 : dp;
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: dp,
      maximumFractionDigits: dp
    }).format(v);
  };

  Calc.pct = function (v, dp) {
    return Calc.fmt(v, dp == null ? 1 : dp) + '٪';
  };

  // كسر تقريبي للعرض (١/٢، ٤/٥، ٧/٢٤ ...)
  Calc.frac = function (x) {
    if (!isFinite(x) || x <= 0) return '—';
    var bestN = 1, bestD = 1, bestErr = 1;
    for (var d = 1; d <= 120; d++) {
      var n = Math.round(x * d);
      if (n <= 0) continue;
      var err = Math.abs(x - n / d);
      if (err < bestErr - 1e-12) { bestErr = err; bestN = n; bestD = d; }
    }
    if (bestErr > 1e-6) return '≈ ' + Calc.fmt(x * 100, 1) + '٪';
    if (bestD === 1) return String(bestN);
    return bestN + '/' + bestD;
  };

  /* ---------------- القرض ---------------- */
  Calc.loan = function (o) {
    var amount = Math.max(0, +o.amount || 0);
    var down = Math.min(Math.max(0, +o.down || 0), amount);
    var years = Math.max(0, +o.years || 0);
    var rate = Math.max(0, +o.rate || 0);
    var extra = Math.max(0, +o.extra || 0);
    var months = Math.round(years * 12);
    var principal = amount - down;

    if (principal <= 0 || months <= 0) return null;

    var r = rate / 100 / 12;
    var installment, schedule = [], balance = principal, totalInterest = 0;

    if (o.method === 'flat') {
      installment = (principal + principal * (rate / 100) * years) / months;
      for (var m = 1; m <= months; m++) {
        var intPart = (principal * (rate / 100) * years) / months;
        var prinPart = installment - intPart;
        balance = Math.max(0, balance - prinPart);
        totalInterest += intPart;
        schedule.push({ m: m, payment: installment, interest: intPart, principal: prinPart, balance: balance });
      }
    } else {
      installment = r === 0 ? principal / months
        : principal * r / (1 - Math.pow(1 + r, -months));
      for (var k = 1; k <= months; k++) {
        var i = balance * r;
        var p = Math.min(balance, installment - i);
        balance = Math.max(0, balance - p);
        totalInterest += i;
        schedule.push({ m: k, payment: p + i, interest: i, principal: p, balance: balance });
      }
    }

    var res = {
      principal: principal,
      months: months,
      installment: installment,
      totalPaid: installment * months + down,
      totalInterest: totalInterest,
      schedule: schedule,
      extra: null
    };

    if (extra > 0) {
      var b = principal, count = 0, intSum = 0, guard = 0;
      while (b > 0.005 && guard < 1200) {
        guard++;
        var mi = b * r;
        var pay = installment + extra;
        if (pay > b + mi) pay = b + mi;
        var pr = pay - mi;
        b = Math.max(0, b - pr);
        intSum += mi;
        count++;
      }
      res.extra = {
        months: count,
        monthsSaved: months - count,
        totalInterest: intSum,
        saved: totalInterest - intSum
      };
    }
    return res;
  };

  /* ---------------- المرتب ---------------- */
  Calc.salary = function (o) {
    var gross = Math.max(0, +o.gross || 0);
    var insured = o.insured !== false;
    var S = DATA.salary;

    var insWage = insured ? Math.min(Math.max(gross, S.insurance.minWage), S.insurance.maxWage) : 0;
    var insurance = insWage * S.insurance.employeeRate;

    var annualGross = gross * 12;
    var annualInsurance = insurance * 12;
    var taxable = annualGross - annualInsurance - S.personalExemption;
    if (taxable < 0) taxable = 0;
    taxable = Math.floor(taxable / 10) * 10;

    var prev = 0, tax = 0, rows = [];
    for (var i = 0; i < S.brackets.length; i++) {
      var br = S.brackets[i];
      if (taxable > prev) {
        var part = Math.min(taxable, br.upTo) - prev;
        if (part > 0) {
          var t = part * br.rate;
          tax += t;
          rows.push({ from: prev, to: Math.min(taxable, br.upTo), rate: br.rate, part: part, tax: t });
        }
      }
      prev = br.upTo;
      if (taxable <= br.upTo) break;
    }

    var monthlyTax = tax / 12;
    return {
      gross: gross,
      insWage: insWage,
      insurance: insurance,
      annualInsurance: annualInsurance,
      taxable: taxable,
      annualTax: tax,
      monthlyTax: monthlyTax,
      rows: rows,
      net: gross - insurance - monthlyTax,
      effectiveRate: gross > 0 ? (tax / (gross * 12)) * 100 : 0,
      aboveSpecial: taxable > S.specialScheduleAbove
    };
  };

  /* ---------------- الكهربا ---------------- */
  Calc.electricity = function (kwh) {
    var k = Math.max(0, +kwh || 0);
    var S = DATA.electricity.slabs;
    var price = S[0].price, fee = S[0].fee, slabIdx = 0, energy = 0, parts = [];

    if (k <= 0) {
      return { kwh: 0, slabIndex: 0, slabName: S[0].name, price: S[0].price, fee: 0, energy: 0,
               total: 0, avgPrice: 0, parts: [], next: { upTo: S[0].upTo, name: S[0].name } };
    }

    if (k <= 50) {
      slabIdx = 0; price = S[0].price; fee = S[0].fee;
      energy = k * price;
      parts.push({ kwh: k, price: price, amount: energy });
    } else if (k <= 100) {
      slabIdx = 1; price = S[1].price; fee = S[1].fee;
      var a = 50 * S[0].price;
      var b = (k - 50) * S[1].price;
      energy = a + b;
      parts.push({ kwh: 50, price: S[0].price, amount: a });
      parts.push({ kwh: k - 50, price: S[1].price, amount: b });
    } else if (k <= 200) {
      slabIdx = 2; price = S[2].price; fee = S[2].fee;
      energy = k * price;
      parts.push({ kwh: k, price: price, amount: energy });
    } else if (k <= 350) {
      slabIdx = 3; price = S[3].price; fee = S[3].fee;
      var base = 200 * S[2].price;
      energy = base + (k - 200) * price;
      parts.push({ kwh: 200, price: S[2].price, amount: base });
      parts.push({ kwh: k - 200, price: price, amount: (k - 200) * price });
    } else if (k <= 650) {
      slabIdx = 4; price = S[4].price; fee = S[4].fee;
      var b2 = 200 * S[2].price;
      var b3 = 150 * S[3].price;
      energy = b2 + b3 + (k - 350) * price;
      parts.push({ kwh: 200, price: S[2].price, amount: b2 });
      parts.push({ kwh: 150, price: S[3].price, amount: b3 });
      parts.push({ kwh: k - 350, price: price, amount: (k - 350) * price });
    } else if (k <= 1000) {
      slabIdx = 5; price = S[5].price; fee = S[5].fee;
      energy = k * price;
      parts.push({ kwh: k, price: price, amount: energy });
    } else {
      slabIdx = 6; price = S[6].price; fee = S[6].fee;
      energy = k * price;
      parts.push({ kwh: k, price: price, amount: energy });
    }

    var total = energy + fee;
    var slab = S[slabIdx];
    var next = S[slabIdx + 1] || null;

    return {
      kwh: k,
      slabIndex: slabIdx,
      slabName: slab.name,
      price: price,
      fee: fee,
      energy: energy,
      total: total,
      avgPrice: k > 0 ? total / k : 0,
      parts: parts,
      next: next ? { upTo: slab.upTo, name: next.name } : null
    };
  };

  /* ---------------- الغاز ---------------- */
  Calc.gas = function (m3) {
    var k = Math.max(0, +m3 || 0);
    var S = DATA.gas.slabs;
    var parts = [], energy = 0, prev = 0, slabIdx = 0;

    for (var i = 0; i < S.length; i++) {
      if (k > prev) {
        var q = Math.min(k, S[i].upTo) - prev;
        if (q > 0) {
          parts.push({ qty: q, price: S[i].price, amount: q * S[i].price, name: S[i].name });
          energy += q * S[i].price;
          slabIdx = i;
        }
      }
      prev = S[i].upTo;
      if (k <= S[i].upTo) break;
    }

    return {
      m3: k,
      slabIndex: slabIdx,
      slabName: S[slabIdx].name,
      price: S[slabIdx].price,
      parts: parts,
      energy: energy,
      total: energy,
      avgPrice: k > 0 ? energy / k : 0
    };
  };

  /* ---------------- التقسيط ---------------- */
  Calc.installment = function (o) {
    var price = Math.max(0, +o.price || 0);
    var down = Math.min(Math.max(0, +o.down || 0), price);
    var months = Math.max(0, Math.round(+o.months || 0));
    var adminPct = Math.max(0, +o.adminPct || 0);
    var fixedFee = Math.max(0, +o.fixedFee || 0);
    if (months <= 0 || price <= 0) return null;

    var financed = price - down;
    var admin = financed * (adminPct / 100);
    var fees = admin + fixedFee;
    var totalFinanced = financed + fees;
    var monthly = totalFinanced / months;
    var totalPaid = down + totalFinanced;

    return {
      price: price,
      down: down,
      financed: financed,
      admin: admin,
      fixedFee: fixedFee,
      fees: fees,
      totalFinanced: totalFinanced,
      monthly: monthly,
      totalPaid: totalPaid,
      extra: totalPaid - price,
      extraPct: price > 0 ? ((totalPaid - price) / price) * 100 : 0
    };
  };

  /* ---------------- الزكاة ---------------- */
  Calc.zakat = function (o) {
    var Z = DATA.zakat;
    var cash = Math.max(0, +o.cash || 0);
    var gold = Math.max(0, +o.gold || 0);
    var silver = Math.max(0, +o.silver || 0);
    var stocks = Math.max(0, +o.stocks || 0);
    var goods = Math.max(0, +o.goods || 0);
    var receivables = Math.max(0, +o.receivables || 0);
    var debts = Math.max(0, +o.debts || 0);
    var goldGram = Math.max(0, +o.goldGram || 0);

    var assets = cash + gold + silver + stocks + goods + receivables;
    var net = Math.max(0, assets - debts);
    var nisab = goldGram > 0 ? Z.nisabGoldGrams * goldGram : 0;
    var reached = nisab > 0 && net >= nisab;
    var due = reached ? net * Z.rate : 0;

    return {
      assets: assets, debts: debts, net: net, nisab: nisab,
      reached: reached, due: due, rate: Z.rate,
      grams: Z.nisabGoldGrams, karat: Z.karat,
      short: Math.max(0, nisab - net)
    };
  };

  /* ---------------- الميراث ---------------- */
  // نطاق الحاسبة: الزوج/الزوجات، الأب، الأم، الأبناء والبنات، الإخوة الأشقاء ولأب ولأم، الجدة.
  // الحالات اللي فيها جد مع إخوة، أو أبناء ابن، أو وصية بأكثر من الثلث، بترجع برسالة لمختص.
  Calc.inheritance = function (o) {
    var estate = Math.max(0, +o.estate || 0);
    var debts = Math.max(0, +o.debts || 0);
    var wasiyyaIn = Math.max(0, +o.wasiyya || 0);
    var gross = estate - debts;

    if (gross <= 0) return { error: 'مفيش تركة بعد خصم الديون والمصاريف.' };

    var wasiyya = Math.min(wasiyyaIn, gross / 3);
    var net = gross - wasiyya;

    var husband = !!o.husband;
    var wives = Math.min(4, Math.max(0, Math.round(+o.wives || 0)));
    var father = !!o.father;
    var mother = !!o.mother;
    var grandfather = !!o.grandfather && !father;
    var grandmother = !!o.grandmother && !mother;
    var sons = Math.max(0, Math.round(+o.sons || 0));
    var daughters = Math.max(0, Math.round(+o.daughters || 0));
    var fb = Math.max(0, Math.round(+o.fullBrothers || 0));
    var fs = Math.max(0, Math.round(+o.fullSisters || 0));
    var pb = Math.max(0, Math.round(+o.paternalBrothers || 0));
    var ps = Math.max(0, Math.round(+o.paternalSisters || 0));
    var mat = Math.max(0, Math.round(+o.maternal || 0));

    if (grandfather && (fb + fs + pb + ps) > 0) {
      return { error: 'حالة الجد مع الإخوة فيها خلاف وتفصيل بين المذاهب، ومحتاجة مختص (دار الإفتاء). الحاسبة مش بتحسبها.' };
    }

    // الحجب
    if (father) { fb = fs = pb = ps = mat = 0; grandfather = false; }
    if (sons > 0) { fb = fs = pb = ps = mat = 0; }
    var hasDesc = (sons + daughters) > 0;
    if (hasDesc || father || grandfather) mat = 0;
    var sibCount = fb + fs + pb + ps + mat;

    var F = {};
    var keys = [];
    function setF(k, v) { if (v > 0) { F[k] = v; keys.push(k); } }

    if (husband) setF('husband', hasDesc ? 1 / 4 : 1 / 2);
    if (wives > 0) setF('wives', hasDesc ? 1 / 8 : 1 / 4);
    if (mother) setF('mother', (hasDesc || sibCount >= 2) ? 1 / 6 : 1 / 3);
    if (grandmother) setF('grandmother', 1 / 6);
    if (father) setF('father', (sons > 0 || daughters > 0) ? 1 / 6 : 0);
    if (grandfather) setF('grandfather', (sons > 0 || daughters > 0) ? 1 / 6 : 0);

    // أم مع زوج/زوجة وأب: ثلث الباقي (المسألتان العمريتان)
    if (mother && father && !hasDesc && sibCount < 2 && (husband || wives > 0)) {
      var spouseShare = husband ? 1 / 2 : 1 / 4;
      F.mother = (1 - spouseShare) / 3;
    }

    if (sons === 0 && daughters > 0) setF('daughters', daughters === 1 ? 1 / 2 : 2 / 3);

    if (fb === 0 && fs > 0 && !father && sons === 0 && daughters === 0) {
      setF('fullSisters', fs === 1 ? 1 / 2 : 2 / 3);
    }
    if (pb === 0 && ps > 0 && !father && sons === 0 && fb === 0 && fs === 0 && daughters === 0) {
      setF('paternalSisters', ps === 1 ? 1 / 2 : 2 / 3);
    } else if (pb === 0 && ps > 0 && !father && sons === 0 && fb === 0 && fs > 0) {
      // تكملة الثلثين: الشقيقات أخذن النصف، فلأب للأب السدس
      if (Math.abs((F.fullSisters || 0) - 1 / 2) < 1e-9) setF('paternalSisters', 1 / 6);
    }
    if (mat > 0) setF('maternal', mat === 1 ? 1 / 6 : 1 / 3);

    // العصبة
    var asaba = null;
    if (sons > 0) asaba = 'children';
    else if (father) asaba = 'father';
    else if (grandfather) asaba = 'grandfather';
    else if (fb > 0) asaba = 'full';
    else if (pb > 0) asaba = 'paternal';
    else if (fs > 0 && daughters > 0) asaba = 'fsWithDaughters';
    else if (ps > 0 && daughters > 0 && fs === 0) asaba = 'psWithDaughters';

    var sum = 0;
    keys.forEach(function (k) { sum += F[k]; });

    var shares = {}; // key -> final share of net
    keys.forEach(function (k) { shares[k] = F[k]; });

    var mode = '';
    if (sum > 1 + 1e-9) {
      mode = 'عول';
      keys.forEach(function (k) { shares[k] = F[k] / sum; });
    } else {
      var residue = 1 - sum;
      if (residue > 1e-9) {
        if (asaba === 'children') {
          var units = sons * 2 + daughters;
          shares.sons = residue * (sons * 2 / units);
          shares.daughters = (shares.daughters || 0) + residue * (daughters / units);
          mode = 'تعصيب';
        } else if (asaba === 'father' || asaba === 'grandfather') {
          shares[asaba] = (shares[asaba] || 0) + residue;
          mode = 'تعصيب';
        } else if (asaba === 'full') {
          var u2 = fb * 2 + fs;
          shares.fullBrothers = residue * (fb * 2 / u2);
          shares.fullSisters = (shares.fullSisters || 0) + residue * (fs / u2);
          mode = 'تعصيب';
        } else if (asaba === 'paternal') {
          var u3 = pb * 2 + ps;
          shares.paternalBrothers = residue * (pb * 2 / u3);
          shares.paternalSisters = (shares.paternalSisters || 0) + residue * (ps / u3);
          mode = 'تعصيب';
        } else if (asaba === 'fsWithDaughters') {
          shares.fullSisters = (shares.fullSisters || 0) + residue;
          mode = 'تعصيب مع الغير';
        } else if (asaba === 'psWithDaughters') {
          shares.paternalSisters = (shares.paternalSisters || 0) + residue;
          mode = 'تعصيب مع الغير';
        } else {
          // رد على أصحاب الفروض ما عدا الزوجين
          var raddKeys = keys.filter(function (k) { return k !== 'husband' && k !== 'wives'; });
          var raddSum = raddKeys.reduce(function (a, k) { return a + F[k]; }, 0);
          if (raddSum > 0) {
            raddKeys.forEach(function (k) { shares[k] = F[k] + residue * (F[k] / raddSum); });
            mode = 'رد';
          } else {
            return { error: 'الورثة هنا الزوج/الزوجة بس، والباقي بعد نصيبه بيتصرف حسب ذوي الأرحام أو القانون — راجع دار الإفتاء.' };
          }
        }
      }
    }

    var labels = {
      husband: 'الزوج', wives: 'الزوجة', father: 'الأب', mother: 'الأم',
      grandmother: 'الجدة', grandfather: 'الجد', sons: 'الأبناء', daughters: 'البنات',
      fullBrothers: 'الإخوة الأشقاء', fullSisters: 'الأخوات الشقيقات',
      paternalBrothers: 'الإخوة لأب', paternalSisters: 'الأخوات لأب',
      maternal: 'الإخوة لأم'
    };
    var counts = {
      wives: wives, sons: sons, daughters: daughters, fullBrothers: fb, fullSisters: fs,
      paternalBrothers: pb, paternalSisters: ps, maternal: mat
    };

    var out = [];
    Object.keys(shares).forEach(function (k) {
      if (shares[k] <= 1e-9) return;
      var n = counts[k] || 1;
      out.push({
        key: k,
        label: labels[k],
        count: counts[k] || 0,
        share: shares[k],
        shareEach: shares[k] / n,
        amount: shares[k] * net
      });
    });

    var total = out.reduce(function (a, r) { return a + r.share; }, 0);
    if (Math.abs(total - 1) > 0.01) {
      return { error: 'الحالة دي مش داخلة في نطاق الحاسبة (النصيب الإجمالي مش بيساوي التركة). محتاجة مختص.' };
    }

    return {
      gross: gross, wasiyya: wasiyya, net: net, mode: mode, shares: out,
      asaba: asaba, sibCount: sibCount, hasDesc: hasDesc
    };
  };

  /* ---------------- إيجار مقابل تمليك ---------------- */
  Calc.rentVsBuy = function (o) {
    var price = Math.max(0, +o.price || 0);
    var down = Math.min(Math.max(0, +o.down || 0), price);
    var termYears = Math.max(0, +o.termYears || 0);
    var monthly = Math.max(0, +o.monthly || 0);
    var rent = Math.max(0, +o.rent || 0);
    var rentInc = +o.rentInc || 0;
    var growth = +o.growth || 0;
    var horizon = Math.max(1, Math.round(+o.horizon || 10));

    if (price <= 0 || horizon <= 0) return null;

    function atYear(y) {
      var paidMonths = Math.min(y, termYears) * 12;
      var paidInstallments = paidMonths * monthly;
      var principal = price - down;
      var remaining = termYears > y ? principal * (1 - y / termYears) : 0;
      var value = price * Math.pow(1 + growth / 100, y);
      var equity = value - remaining;
      var rentTotal = 0;
      for (var i = 0; i < y; i++) rentTotal += rent * 12 * Math.pow(1 + rentInc / 100, i);
      // مركز التمليك = الملكية − اللي دفعته كاش، ومركز الإيجار = سالب الإيجار المدفوع
      var buyPosition = equity - (down + paidInstallments);
      return {
        year: y,
        buyPaid: down + paidInstallments,
        remaining: remaining,
        value: value,
        equity: equity,
        rentPaid: rentTotal,
        buyPosition: buyPosition,
        rentPosition: -rentTotal,
        diff: buyPosition + rentTotal
      };
    }

    var rows = [];
    for (var y = 1; y <= horizon; y++) rows.push(atYear(y));

    var breakEven = null;
    for (var k = 1; k <= 40; k++) {
      if (atYear(k).diff >= 0) { breakEven = k; break; }
    }

    return { horizon: horizon, rows: rows, at: atYear(horizon), breakEven: breakEven };
  };


  /* ---------------- الادخار ---------------- */
  Calc.savings = function (o) {
    var monthly = Math.max(0, +o.monthly || 0);
    var initial = Math.max(0, +o.initial || 0);
    var years = Math.max(0, +o.years || 0);
    var rate = Math.max(0, +o.rate || 0);
    var target = Math.max(0, +o.target || 0);
    var r = rate / 100 / 12;
    var n = Math.round(years * 12);

    function fv(months, extra) {
      var dep = monthly + (extra || 0);
      if (r === 0) return initial + dep * months;
      var growth = Math.pow(1 + r, months);
      return initial * growth + dep * (growth - 1) / r;
    }

    var total = fv(n);
    var contributed = initial + monthly * n;

    var monthsToTarget = null;
    if (target > 0) {
      var b = initial, m = 0, guard = 0;
      while (b < target && guard < 1200) {
        b = b * (1 + r) + monthly;
        m++; guard++;
      }
      if (b >= target) monthsToTarget = m;
    }

    var requiredMonthly = null;
    if (target > 0 && n > 0) {
      var need = target - initial * (r === 0 ? 1 : Math.pow(1 + r, n));
      if (r === 0) requiredMonthly = Math.max(0, need / n);
      else requiredMonthly = Math.max(0, need * r / (Math.pow(1 + r, n) - 1));
    }

    return {
      monthly: monthly, initial: initial, years: years, rate: rate, target: target,
      months: n, total: total, contributed: contributed, interest: total - contributed,
      monthsToTarget: monthsToTarget, requiredMonthly: requiredMonthly
    };
  };

  /* ---------------- الخصم ---------------- */
  Calc.discount = function (o) {
    var price = Math.max(0, +o.price || 0);
    var pct = Math.min(100, Math.max(0, +o.discountPct || 0));
    var extra = Math.min(100, Math.max(0, +o.extraPct || 0));
    var afterFirst = price * (1 - pct / 100);
    var final = afterFirst * (1 - extra / 100);
    var saved = price - final;
    return {
      price: price, discountPct: pct, extraPct: extra,
      afterFirst: afterFirst, savedFirst: price - afterFirst,
      final: final, saved: saved,
      effectivePct: price > 0 ? (saved / price) * 100 : 0
    };
  };

  /* ---------------- القيمة المضافة ---------------- */
  Calc.vat = function (o) {
    var amount = Math.max(0, +o.amount || 0);
    var rate = o.rate == null ? 14 : Math.max(0, +o.rate);
    var inclusive = o.mode === 'inclusive';
    var base, vat, total;
    if (inclusive) {
      base = amount / (1 + rate / 100);
      vat = amount - base;
      total = amount;
    } else {
      base = amount;
      vat = amount * (rate / 100);
      total = amount + vat;
    }
    return { amount: amount, rate: rate, inclusive: inclusive, base: base, vat: vat, total: total };
  };

  /* ---------------- نهاية الخدمة ----------------
     قانون العمل 14 لسنة 2025:
     م172: بلوغ سن الستين (لو مله حقوق من التأمينات) — نصف شهر لكل سنة من أول 5، وشهر لكل سنة بعدها.
     م154: إنهاء عقد محدد المدة من صاحب العمل — شهر عن كل سنة.
     م241 (تعديل شروط العقد): شهر لكل سنة من أول 5، وشهر ونصف لكل سنة بعدها. */
  Calc.endOfService = function (o) {
    var wage = Math.max(0, +o.wage || 0);
    var years = Math.max(0, +o.years || 0);
    var kind = o.kind || 'age60';
    var amount, formula;

    if (kind === 'fixedTerm') {
      amount = wage * years;
      formula = 'أجر شهر عن كل سنة خدمة (مادة 154)';
    } else if (kind === 'contractChange') {
      amount = wage * Math.min(years, 5) + wage * 1.5 * Math.max(0, years - 5);
      formula = 'شهر عن كل سنة من أول 5 سنين، وشهر ونصف عن كل سنة بعدها';
    } else {
      amount = wage * 0.5 * Math.min(years, 5) + wage * Math.max(0, years - 5);
      formula = 'نصف شهر عن كل سنة من أول 5 سنين، وشهر عن كل سنة بعدها (مادة 172)';
    }

    return { wage: wage, years: years, kind: kind, amount: amount, formula: formula, monthsOfWage: wage > 0 ? amount / wage : 0 };
  };


  /* ---------------- ميزانية البيت ---------------- */
  Calc.budget = function (o) {
    var income = Math.max(0, +o.income || 0);
    var defs = [
      ['housing', 'سكن (إيجار أو قسط)'],
      ['bills', 'فواتير (كهربا وغاز ومياه ونت)'],
      ['debts', 'أقساط وديون'],
      ['food', 'أكل وشرب'],
      ['transport', 'مواصلات'],
      ['health', 'علاج وتعليم'],
      ['other', 'مصاريف تانية']
    ];
    var items = defs.map(function (d) {
      var v = Math.max(0, +o[d[0]] || 0);
      return { key: d[0], label: d[1], amount: v, pct: income > 0 ? (v / income) * 100 : 0 };
    });
    var total = items.reduce(function (a, i) { return a + i.amount; }, 0);
    var left = income - total;
    var biggest = items.slice().sort(function (a, b) { return b.amount - a.amount; })[0];
    return {
      income: income, items: items, total: total, left: left,
      pct: income > 0 ? (total / income) * 100 : 0,
      savingsPct: income > 0 ? (left / income) * 100 : 0,
      biggest: biggest && biggest.amount > 0 ? biggest : null
    };
  };

  /* ---------------- قدرة الاستدانة ---------------- */
  Calc.borrow = function (o) {
    var income = Math.max(0, +o.income || 0);
    var dbr = Math.min(100, Math.max(0, +o.dbrPct || 0));
    var existing = Math.max(0, +o.existing || 0);
    var rate = Math.max(0, +o.rate || 0);
    var years = Math.max(0, +o.years || 0);
    var n = Math.round(years * 12);

    var allowed = income * (dbr / 100);
    var maxInstallment = Math.max(0, allowed - existing);
    var r = rate / 100 / 12;
    var maxLoan = 0;
    if (n > 0) {
      maxLoan = r === 0 ? maxInstallment * n
        : maxInstallment * (1 - Math.pow(1 + r, -n)) / r;
    }
    var totalPaid = maxInstallment * n;
    return {
      income: income, dbrPct: dbr, allowed: allowed, existing: existing,
      maxInstallment: maxInstallment, rate: rate, years: years, months: n,
      maxLoan: maxLoan, totalPaid: totalPaid, interest: Math.max(0, totalPaid - maxLoan),
      burdenPct: income > 0 ? ((existing + maxInstallment) / income) * 100 : 0
    };
  };


  /* ---------------- الساعات الإضافية ---------------- */
  Calc.overtime = function (o) {
    var wage = Math.max(0, +o.wage || 0);
    var daily = Math.max(1, +o.dailyHours || 8);
    var days = Math.max(1, +o.workDays || 22);
    var dayH = Math.max(0, +o.dayHours || 0);
    var nightH = Math.max(0, +o.nightHours || 0);
    var hourly = wage / (daily * days);
    var dayPay = dayH * hourly * 1.35;
    var nightPay = nightH * hourly * 1.70;
    return {
      wage: wage, daily: daily, days: days, hourly: hourly,
      dayHours: dayH, nightHours: nightH, dayPay: dayPay, nightPay: nightPay,
      total: dayPay + nightPay, hours: dayH + nightH
    };
  };

  /* ---------------- كهربا المحلات ---------------- */
  Calc.shopElectricity = function (kwh) {
    var k = Math.max(0, +kwh || 0);
    var S = DATA.shopElectricity.slabs;
    var idx = 0;
    for (var i = 0; i < S.length; i++) { idx = i; if (k <= S[i].upTo) break; }
    var s = S[idx];
    if (k <= 0) return { kwh: 0, slabName: S[0].name, price: S[0].price, fee: 0, energy: 0, total: 0, avgPrice: 0, next: { upTo: S[0].upTo, name: S[0].name } };
    var energy = k * s.price;
    return {
      kwh: k, slabName: s.name, price: s.price, fee: s.fee,
      energy: energy, total: energy + s.fee,
      avgPrice: (energy + s.fee) / k,
      next: S[idx + 1] ? { upTo: S[idx].upTo, name: S[idx + 1].name } : null
    };
  };


  /* ---------------- إهلاك الأصول ---------------- */
  Calc.depreciation = function (o) {
    var cost = Math.max(0, +o.cost || 0);
    var salvage = Math.min(Math.max(0, +o.salvage || 0), cost);
    var years = Math.max(1, Math.round(+o.years || 1));
    var method = o.method || 'straight';
    var rows = [], book = cost, acc = 0;

    if (method === 'declining') {
      var rate = Math.min(1, 2 / years);
      for (var i = 1; i <= years; i++) {
        var dep = Math.max(0, (book - salvage) * rate);
        if (i === years) dep = Math.max(0, book - salvage);
        book = Math.max(salvage, book - dep);
        acc += dep;
        rows.push({ year: i, dep: dep, acc: acc, book: book, rate: rate });
      }
      return { cost: cost, salvage: salvage, years: years, method: method, rows: rows, firstYear: rows[0].dep, total: acc, rate: rate };
    }

    var annual = (cost - salvage) / years;
    for (var j = 1; j <= years; j++) {
      var d = annual;
      book = Math.max(salvage, book - d);
      acc += d;
      rows.push({ year: j, dep: d, acc: acc, book: book });
    }
    return { cost: cost, salvage: salvage, years: years, method: method, rows: rows, firstYear: annual, total: acc };
  };

  /* ---------------- الشركاء ---------------- */
  Calc.partners = function (o) {
    var profit = +o.profit || 0;
    var list = (o.partners || []).map(function (p) {
      return {
        name: (p.name || '').trim(),
        capital: Math.max(0, +p.capital || 0),
        pct: p.pct == null || p.pct === '' ? null : Math.max(0, +p.pct)
      };
    }).filter(function (p) { return p.capital > 0 || p.pct; });

    var totalCapital = list.reduce(function (a, p) { return a + p.capital; }, 0);
    var givenPct = list.reduce(function (a, p) { return a + (p.pct || 0); }, 0);
    var remaining = Math.max(0, 100 - givenPct);

    var capitalOfRest = list.filter(function (p) { return !p.pct; }).reduce(function (a, p) { return a + p.capital; }, 0);

    var rows = list.map(function (p) {
      var pct;
      if (p.pct != null) pct = p.pct;
      else if (capitalOfRest > 0) pct = remaining * (p.capital / capitalOfRest);
      else pct = list.length ? remaining / list.length : 0;
      return {
        name: p.name || 'شريك',
        capital: p.capital,
        pct: pct,
        capitalPct: totalCapital > 0 ? (p.capital / totalCapital) * 100 : 0,
        share: profit * pct / 100
      };
    });

    return {
      profit: profit, totalCapital: totalCapital, rows: rows,
      totalPct: rows.reduce(function (a, r) { return a + r.pct; }, 0),
      totalShare: rows.reduce(function (a, r) { return a + r.share; }, 0)
    };
  };


  /* ---------------- زكاة الذهب ----------------
     النصاب 85 جرام من عيار 21 (دار الإفتاء)، والمقدار ربع العشر 2.5٪.
     قيمة الذهب = الوزن × (العيار ÷ 21) × سعر جرام عيار 21. */
  Calc.goldZakat = function (o) {
    var Z = DATA.zakat;
    var grams = Math.max(0, +o.grams || 0);
    var karat = Math.max(0, +o.karat || 0) || Z.karat;
    var p21 = Math.max(0, +o.gramPrice21 || 0);
    var cash = Math.max(0, +o.otherCash || 0);
    var debts = Math.max(0, +o.debts || 0);

    var purity = karat / 21;
    var goldValue = grams * purity * p21;
    var nisab = Z.nisabGoldGrams * p21;
    var net = Math.max(0, goldValue + cash - debts);
    var reached = nisab > 0 && net >= nisab;

    return {
      grams: grams, karat: karat, purity: purity, gramPrice21: p21,
      goldValue: goldValue, cash: cash, debts: debts, net: net,
      nisab: nisab, nisabGrams: Z.nisabGoldGrams, reached: reached,
      due: reached ? net * Z.rate : 0,
      dueGoldOnly: reached ? goldValue * Z.rate : 0,
      short: Math.max(0, nisab - net),
      rate: Z.rate
    };
  };

  /* ---------------- عائد الشهادة ----------------
     عائد بسيط مدفوع شهريًا: المبلغ × النسبة ÷ 12.
     عائد متراكم: المبلغ × (1 + النسبة) أس عدد السنين. */
  Calc.certificate = function (o) {
    var amount = Math.max(0, +o.amount || 0);
    var rate = Math.max(0, +o.rate || 0);
    var years = Math.max(0, +o.years || 0);

    var monthly = amount * (rate / 100) / 12;
    var perYear = amount * (rate / 100);
    var total = perYear * years;
    var maturitySimple = amount + total;
    var maturityCompound = amount * Math.pow(1 + rate / 100, years);
    var compoundGain = maturityCompound - amount;

    return {
      amount: amount, rate: rate, years: years,
      monthly: monthly, perYear: perYear, total: total,
      maturitySimple: maturitySimple, maturityCompound: maturityCompound,
      compoundGain: compoundGain, compoundExtra: compoundGain - total
    };
  };


  /* ---------------- الخصم من المنبع ----------------
     النسب من قرار 405 لسنة 2018، والحد من المادة 59 (300 جنيه) والمادة 70 (100 جنيه).
     الوعاء: صافي السطر بعد الخصم التجاري وقبل ضريبة القيمة المضافة. */
  Calc.withholding = function (o) {
    var W = DATA.withholding;
    var amount = Math.max(0, +o.amount || 0);
    var key = o.rateKey || 'supplies';
    var row = null;
    for (var i = 0; i < W.rates.length; i++) if (W.rates[i].key === key) row = W.rates[i];
    if (!row) row = W.rates[0];

    var exempt = !!o.exempt;
    var withVat = !!o.vat;
    var belowThreshold = amount <= row.threshold;
    var applied = amount > 0 && !exempt && !belowThreshold;

    var withheld = applied ? amount * row.rate / 100 : 0;
    var netToSupplier = amount - withheld;
    var vat = withVat ? amount * W.vatRate / 100 : 0;
    var invoiceTotal = amount + vat;
    var cashToSupplier = netToSupplier + vat;

    return {
      amount: amount, key: key, label: row.label, rate: row.rate,
      threshold: row.threshold, belowThreshold: belowThreshold,
      exempt: exempt, applied: applied, withheld: withheld,
      netToSupplier: netToSupplier, vat: vat, vatRate: W.vatRate,
      invoiceTotal: invoiceTotal, cashToSupplier: cashToSupplier,
      effectivePct: amount > 0 ? (withheld / amount) * 100 : 0
    };
  };

  /* ---------------- صافي ↔ إجمالي ----------------
     بحث ثنائي على معادلة المرتب نفسها (Calc.salary) لحد ما الصافي يساوي المطلوب. */
  Calc.grossUp = function (o) {
    var target = Math.max(0, +o.net || 0);
    var insured = o.insured !== false;
    if (target <= 0) return null;

    var lo = target, hi = Math.max(target * 4, target + 50000);
    for (var i = 0; i < 120; i++) {
      var mid = (lo + hi) / 2;
      var s = Calc.salary({ gross: mid, insured: insured });
      if (s.net < target) lo = mid; else hi = mid;
    }
    var gross = (lo + hi) / 2;
    var res = Calc.salary({ gross: gross, insured: insured });
    return {
      target: target, gross: gross, insurance: res.insurance,
      tax: res.monthlyTax, net: res.net, insured: insured,
      insWage: res.insWage, effectiveRate: gross > 0 ? ((res.insurance + res.monthlyTax) / gross) * 100 : 0
    };
  };


  /* ---------------- إقرار ض.ق.م ----------------
     ضريبة المخرجات − ضريبة المدخلات − رصيد دائن مرحّل. الموجب يتسدد، والسالب يترحّل.
     الضريبة الإضافية 1.5٪ من الضريبة المستحقة عن كل شهر تأخير. */
  Calc.vatReturn = function (o) {
    var V = DATA.vatReturn;
    var sales = Math.max(0, +o.sales || 0);
    var salesRate = o.salesRate == null ? V.rate : Math.max(0, +o.salesRate);
    var purchases = Math.max(0, +o.purchases || 0);
    var purchasesRate = o.purchasesRate == null ? V.rate : Math.max(0, +o.purchasesRate);
    var creditPrev = Math.max(0, +o.creditPrev || 0);
    var lateMonths = Math.max(0, Math.round(+o.lateMonths || 0));

    var outVat = sales * salesRate / 100;
    var inVat = purchases * purchasesRate / 100;
    var net = outVat - inVat - creditPrev;
    var payable = Math.max(0, net);
    var creditNext = Math.max(0, -net);
    var additional = payable * V.additionalPerMonth * lateMonths;

    return {
      sales: sales, salesRate: salesRate, purchases: purchases, purchasesRate: purchasesRate,
      outVat: outVat, inVat: inVat, creditPrev: creditPrev, net: net,
      payable: payable, creditNext: creditNext, lateMonths: lateMonths,
      additional: additional, totalDue: payable + additional,
      effectiveRate: sales > 0 ? (payable / sales) * 100 : 0
    };
  };

  /* ---------------- متوسط تكلفة المخزون ----------------
     المتوسط المرجح: (قيمة أول المدة + قيمة المشتريات) ÷ (كمية أول المدة + كمية المشتريات). */
  Calc.inventoryCost = function (o) {
    var oQty = Math.max(0, +o.openingQty || 0);
    var oVal = Math.max(0, +o.openingValue || 0);
    var pQty = Math.max(0, +o.purchaseQty || 0);
    var pVal = Math.max(0, +o.purchaseValue || 0);
    var sold = Math.max(0, +o.soldQty || 0);

    var availQty = oQty + pQty;
    var availVal = oVal + pVal;
    var avg = availQty > 0 ? availVal / availQty : 0;
    var cogs = sold * avg;
    var closingQty = availQty - sold;
    var closingVal = Math.max(0, closingQty) * avg;

    return {
      openingQty: oQty, openingValue: oVal, purchaseQty: pQty, purchaseValue: pVal,
      availQty: availQty, availValue: availVal, avgCost: avg,
      soldQty: sold, cogs: cogs, closingQty: closingQty, closingValue: closingVal,
      overSold: sold > availQty, totalCost: oVal + pVal
    };
  };


  /* ---------------- مطابقة حساب المورد ----------------
     الرصيد = افتتاحي + فواتير − مدفوعات − إشعارات دائنة، والفرق = الرصيد − كشف المورد. */
  Calc.supplierRecon = function (o) {
    var opening = Math.max(0, +o.opening || 0);
    var invoices = Math.max(0, +o.invoices || 0);
    var payments = Math.max(0, +o.payments || 0);
    var creditNotes = Math.max(0, +o.creditNotes || 0);
    var statement = o.statement == null || o.statement === '' ? null : Math.max(0, +o.statement);

    var balance = opening + invoices - payments - creditNotes;
    var diff = statement == null ? null : balance - statement;

    return {
      opening: opening, invoices: invoices, payments: payments, creditNotes: creditNotes,
      statement: statement, balance: balance, diff: diff,
      match: diff != null && Math.abs(diff) < 0.5,
      overpaid: diff != null && diff < -0.5,
      owed: diff != null && diff > 0.5
    };
  };


  /* ---------------- تسوية ضريبة كسب العمل ----------------
     نفس شرائح Calc.salary لكن على أساس عدد شهور العمل، مع مقارنة بالمخصوم فعليًا. */
  Calc.payrollTrueup = function (o) {
    var S = DATA.salary;
    var gross = Math.max(0, +o.gross || 0);
    var months = Math.min(12, Math.max(0, +o.months || 0)) || 12;
    var deducted = Math.max(0, +o.deducted || 0);
    var insured = o.insured !== false;

    var insWage = insured ? Math.min(Math.max(gross, S.insurance.minWage), S.insurance.maxWage) : 0;
    var insMonthly = insWage * S.insurance.employeeRate;
    var grossPeriod = gross * months;
    var insPeriod = insMonthly * months;

    var taxable = grossPeriod - insPeriod - S.personalExemption * (months / 12);
    if (taxable < 0) taxable = 0;
    taxable = Math.floor(taxable / 10) * 10;

    var prev = 0, tax = 0;
    for (var i = 0; i < S.brackets.length; i++) {
      var br = S.brackets[i];
      if (taxable > prev) {
        var part = Math.min(taxable, br.upTo) - prev;
        if (part > 0) tax += part * br.rate;
      }
      prev = br.upTo;
      if (taxable <= br.upTo) break;
    }

    return {
      gross: gross, months: months, insured: insured, deducted: deducted,
      grossPeriod: grossPeriod, insPeriod: insPeriod, insMonthly: insMonthly,
      taxable: taxable, taxDue: tax, diff: tax - deducted,
      netPeriod: grossPeriod - insPeriod - tax,
      effectiveRate: grossPeriod > 0 ? (tax / grossPeriod) * 100 : 0
    };
  };

  /* ---------------- أعمار الديون ---------------- */
  Calc.arAging = function (o) {
    var b = [Math.max(0, +o.b1 || 0), Math.max(0, +o.b2 || 0), Math.max(0, +o.b3 || 0), Math.max(0, +o.b4 || 0)];
    var r = [Math.max(0, +o.r1 || 0), Math.max(0, +o.r2 || 0), Math.max(0, +o.r3 || 0), Math.max(0, +o.r4 || 0)];
    var total = b.reduce(function (a, x) { return a + x; }, 0);
    var rows = b.map(function (v, i) {
      return {
        bucket: i, amount: v,
        pct: total > 0 ? (v / total) * 100 : 0,
        rate: r[i],
        provision: v * r[i] / 100
      };
    });
    var provision = rows.reduce(function (a, x) { return a + x.provision; }, 0);
    return {
      rows: rows, total: total, provision: provision,
      net: total - provision,
      provisionPct: total > 0 ? (provision / total) * 100 : 0
    };
  };

  /* ---------------- نقطة التعادل ---------------- */
  Calc.breakeven = function (o) {
    var fix = Math.max(0, +o.fix || 0);
    var price = Math.max(0, +o.price || 0);
    var varcost = Math.max(0, +o.varcost || 0);
    var target = Math.max(0, +o.target || 0);
    var cm = price - varcost;
    var ok = cm > 0;
    var beUnits = ok ? fix / cm : Infinity;
    return {
      fix: fix, price: price, varcost: varcost, target: target,
      cm: cm, ok: ok,
      marginPct: price > 0 ? (cm / price) * 100 : 0,
      beUnits: beUnits,
      beRevenue: ok ? beUnits * price : Infinity,
      unitsForTarget: ok ? (fix + target) / cm : Infinity,
      profitAtBe: 0
    };
  };

  /* ---------------- الهامش والإضافة ---------------- */
  Calc.marginMarkup = function (o) {
    var cost = Math.max(0, +o.cost || 0);
    var pct = Math.max(0, +o.pct || 0);
    var mode = o.mode === 'markup' ? 'markup' : 'margin';
    var price, invalid = false;
    if (mode === 'markup') { price = cost * (1 + pct / 100); }
    else { if (pct >= 100) { invalid = true; price = 0; } else { price = cost / (1 - pct / 100); } }
    var profit = price - cost;
    return {
      cost: cost, pct: pct, mode: mode, price: price, profit: profit, invalid: invalid,
      marginPct: price > 0 ? (profit / price) * 100 : 0,
      markupPct: cost > 0 ? (profit / cost) * 100 : 0
    };
  };

  /* ---------------- ضريبة التصرفات العقارية ---------------- */
  Calc.propertyTax = function (o) {
    var value = Math.max(0, +o.value || 0);
    var paid = Math.max(0, +o.paid || 0);
    var rate = 2.5;
    var tax = value * rate / 100;
    return {
      value: value, rate: rate, tax: tax, paid: paid,
      due: Math.max(0, tax - paid),
      net: value - tax
    };
  };

  /* ---------------- مخصص نهاية الخدمة ---------------- */
  Calc.eosProvision = function (o) {
    var wage = Math.max(0, +o.wage || 0);
    var years = Math.max(0, +o.years || 0);
    var booked = Math.max(0, +o.booked || 0);
    var kind = o['case'] || 'econ';
    var m1 = 1, m2 = 1.5;
    if (kind === 'fixed') { m1 = 1; m2 = 1; }
    else if (kind === 'after60') { m1 = 0.5; m2 = 1; }
    else if (kind === 'resign') { m1 = 0; m2 = 0; }
    var first5 = Math.min(years, 5);
    var rest = Math.max(years - 5, 0);
    var months = first5 * m1 + rest * m2;
    var provision = months * wage;
    return {
      wage: wage, years: years, kind: kind, booked: booked,
      first5: first5, rest: rest, m1: m1, m2: m2,
      months: months, provision: provision,
      monthly: years > 0 ? provision / (years * 12) : 0,
      annualNext: wage * (years >= 5 ? m2 : m1),
      diff: provision - booked,
      shortfallMonthly: years > 0 ? Math.max(0, provision - booked) / (years * 12) : 0
    };
  };

  /* ---------------- الخصم النقدي ---------------- */
  Calc.cashDiscount = function (o) {
    var amount = Math.max(0, +o.amount || 0);
    var d = Math.max(0, +o.d || 0);
    var days = Math.max(0, +o.days || 0);
    var net = Math.max(0, +o.net || 0);
    var fin = Math.max(0, +o.fin || 0);
    var period = net - days;
    var discount = amount * d / 100;
    var early = amount - discount;
    var costPct = (d > 0 && d < 100 && period > 0) ? (d / (100 - d)) * (365 / period) * 100 : 0;
    var financingCost = early * fin / 100 * (period > 0 ? period : 0) / 365;
    return {
      amount: amount, d: d, days: days, net: net, fin: fin, period: period,
      discount: discount, early: early, costPct: costPct,
      financingCost: financingCost, benefit: discount - financingCost,
      valid: period > 0 && d > 0 && d < 100
    };
  };

  /* ---------------- دوران المخزون ---------------- */
  Calc.stockTurnover = function (o) {
    var cogs = Math.max(0, +o.cogs || 0);
    var inv = Math.max(0, +o.inv || 0);
    var days = Math.max(1, +o.days || 365);
    var target = Math.max(0, +o.target || 0);
    var turnover = inv > 0 ? cogs / inv : 0;
    var onHand = turnover > 0 ? days / turnover : Infinity;
    var targetInv = days > 0 ? cogs * (target / days) : 0;
    return {
      cogs: cogs, inv: inv, days: days, target: target,
      turnover: turnover, onHand: onHand,
      targetInv: targetInv, excess: inv - targetInv
    };
  };

  /* ---------------- فترة التحصيل ---------------- */
  Calc.dso = function (o) {
    var ar = Math.max(0, +o.ar || 0);
    var sales = Math.max(0, +o.sales || 0);
    var days = Math.max(1, +o.days || 365);
    var terms = Math.max(0, +o.terms || 0);
    var dso = sales > 0 ? (ar / sales) * days : 0;
    var targetAr = sales > 0 ? (sales / days) * terms : 0;
    return {
      ar: ar, sales: sales, days: days, terms: terms,
      dso: dso, late: dso - terms,
      targetAr: targetAr, excess: ar - targetAr
    };
  };

  /* ---------------- دورة التحويل النقدي ---------------- */
  Calc.cashCycle = function (o) {
    var dio = Math.max(0, +o.dio || 0);
    var dso = Math.max(0, +o.dso || 0);
    var dpo = Math.max(0, +o.dpo || 0);
    var daily = Math.max(0, +o.daily || 0);
    var fin = Math.max(0, +o.fin || 0);
    var cycle = dio + dso - dpo;
    var cash = cycle * daily;
    return {
      dio: dio, dso: dso, dpo: dpo, daily: daily, fin: fin,
      cycle: cycle, cash: cash, cost: cash * fin / 100
    };
  };

  /* ---------------- بدل رصيد الإجازات ---------------- */
  Calc.leaveEncashment = function (o) {
    var wage = Math.max(0, +o.wage || 0);
    var balance = Math.max(0, +o.balance || 0);
    var used = Math.max(0, +o.used || 0);
    var basis = String(o.daily) === '26' ? 26 : 30;
    var perDay = wage / basis;
    var value = balance * perDay;
    var deducted = used * perDay;
    return {
      wage: wage, balance: balance, used: used, basis: basis,
      perDay: perDay, value: value, deducted: deducted, net: value - deducted
    };
  };

  /* ---------------- أثر الزيادة ---------------- */
  Calc.salaryIncrease = function (o) {
    var oldG = Math.max(0, +o.oldgross || 0);
    var newG = Math.max(0, +o.newgross || 0);
    var insured = o.insured !== false;
    var a = Calc.salary({ gross: oldG, insured: insured });
    var b = Calc.salary({ gross: newG, insured: insured });
    var raise = newG - oldG;
    var diff = b.net - a.net;
    return {
      oldGross: oldG, newGross: newG, raise: raise,
      oldNet: a.net, newNet: b.net, diff: diff,
      oldTax: a.monthlyTax, newTax: b.monthlyTax,
      oldIns: a.insurance, newIns: b.insurance,
      keepPct: raise > 0 ? (diff / raise) * 100 : 0
    };
  };

  /* ---------------- استخراج الضريبة من الشامل ---------------- */
  Calc.vatReverse = function (o) {
    var total = Math.max(0, +o.total || 0);
    var rate = String(o.rate) === 'custom' ? Math.max(0, +o.crate || 0) : Math.max(0, +o.rate || 0);
    var net = rate > -100 ? total / (1 + rate / 100) : total;
    return {
      total: total, rate: rate, net: net, vat: total - net
    };
  };

  /* ---------------- نقطة إعادة الطلب ---------------- */
  Calc.reorderPoint = function (o) {
    var daily = Math.max(0, +o.daily || 0);
    var lead = Math.max(0, +o.lead || 0);
    var vary = Math.max(0, +o.vary || 0);
    var stock = Math.max(0, +o.stock || 0);
    var safety = daily * vary;
    var during = daily * lead;
    var rop = during + safety;
    return {
      daily: daily, lead: lead, vary: vary, stock: stock,
      safety: safety, duringLead: during, rop: rop,
      gap: stock - rop,
      coverDays: daily > 0 ? stock / daily : Infinity
    };
  };

  /* ---------------- خصومات المرتب ---------------- */
  Calc.payrollDeductions = function (o) {
    var wage = Math.max(0, +o.wage || 0);
    var basis = String(o.basis) === '26' ? 26 : 30;
    var absent = Math.max(0, +o.absent || 0);
    var lateh = Math.max(0, +o.lateh || 0);
    var dayhours = Math.max(1, +o.dayhours || 8);
    var advance = Math.max(0, +o.advance || 0);
    var perDay = wage / basis;
    var perHour = perDay / dayhours;
    var absence = absent * perDay;
    var late = lateh * perHour;
    return {
      wage: wage, basis: basis, perDay: perDay, perHour: perHour,
      absence: absence, late: late, advance: advance,
      deductions: absence + late,
      net: Math.max(0, wage - absence - late),
      netAfterAdvance: Math.max(0, wage - absence - late - advance)
    };
  };

  /* ---------------- انحراف الموازنة ---------------- */
  Calc.budgetVariance = function (o) {
    var pr = +o.planrev || 0, ar = +o.actrev || 0;
    var pc = +o.plancost || 0, ac = +o.actcost || 0;
    var planProfit = pr - pc, actProfit = ar - ac;
    return {
      planRev: pr, actRev: ar, planCost: pc, actCost: ac,
      revVar: ar - pr, revPct: pr !== 0 ? ((ar - pr) / Math.abs(pr)) * 100 : 0,
      costVar: ac - pc, costPct: pc !== 0 ? ((ac - pc) / Math.abs(pc)) * 100 : 0,
      planProfit: planProfit, actProfit: actProfit,
      profitVar: actProfit - planProfit,
      profitPct: planProfit !== 0 ? ((actProfit - planProfit) / Math.abs(planProfit)) * 100 : 0
    };
  };

  /* ---------------- مقارنة عرضين ---------------- */
  Calc.offerCompare = function (o) {
    var a = Math.max(0, +o.a || 0), b = Math.max(0, +o.b || 0);
    var insured = o.insured !== false;
    var A = Calc.salary({ gross: a, insured: insured });
    var B = Calc.salary({ gross: b, insured: insured });
    return {
      a: a, b: b,
      netA: A.net, netB: B.net,
      taxA: A.monthlyTax, taxB: B.monthlyTax,
      insA: A.insurance, insB: B.insurance,
      diff: B.net - A.net, diffAnnual: (B.net - A.net) * 12,
      grossDiff: b - a,
      best: B.net >= A.net ? 'B' : 'A'
    };
  };


  /* ---------------- تكلفة الموظف على الشركة ---------------- */
  Calc.employeeCost = function (o) {
    var gross = Math.max(0, +o.gross || 0);
    var months = Math.max(1, Math.round(+o.months || 12));
    var insured = o.insured !== false;
    var S = DATA.salary;
    var insWage = insured ? Math.min(Math.max(gross, S.insurance.minWage), S.insurance.maxWage) : 0;
    var empIns = insWage * S.insurance.employeeRate;
    var erIns = insWage * (S.insurance.employerRate || 0.1925);
    var monthly = gross + erIns;
    return {
      gross: gross, months: months, insWage: insWage,
      employeeIns: empIns, employerIns: erIns,
      monthlyCost: monthly, annualCost: monthly * months,
      annualGross: gross * months,
      loadPct: gross > 0 ? (erIns / gross) * 100 : 0,
      capped: insured && gross > S.insurance.maxWage,
      floored: insured && gross < S.insurance.minWage
    };
  };

  /* ---------------- ضريبة أرباح الأشخاص الاعتبارية ---------------- */
  Calc.corporateTax = function (o) {
    var rev = Math.max(0, +o.revenue || 0);
    var exp = Math.max(0, +o.expenses || 0);
    var loss = Math.max(0, +o.carryLoss || 0);
    var rate = (DATA.corporateTax && DATA.corporateTax.rate) || 0.225;
    var beforeLoss = rev - exp;
    var taxable = Math.max(0, beforeLoss - loss);
    var usedLoss = Math.min(loss, Math.max(0, beforeLoss));
    var tax = taxable * rate;
    return {
      revenue: rev, expenses: exp, beforeLoss: beforeLoss,
      carryLoss: loss, usedLoss: usedLoss, taxable: taxable,
      rate: rate, tax: tax, net: taxable - tax,
      effectivePct: rev > 0 ? (tax / rev) * 100 : 0
    };
  };

  /* ---------------- الاحتياطي القانوني ---------------- */
  Calc.legalReserve = function (o) {
    var profit = Math.max(0, +o.profit || 0);
    var capital = Math.max(0, +o.capital || 0);
    var current = Math.max(0, +o.current || 0);
    var R = (DATA.legalReserve && DATA.legalReserve) || { rate: 0.05, capRatio: 0.5 };
    var cap = capital * R.capRatio;
    var required = profit * R.rate;
    var room = Math.max(0, cap - current);
    var transfer = Math.min(required, room);
    return {
      profit: profit, capital: capital, current: current,
      cap: cap, room: room, required: required, transfer: transfer,
      distributable: profit - transfer,
      reachedCap: room <= 0,
      cappedThisYear: required > room,
      remainingToCap: Math.max(0, cap - current - transfer)
    };
  };

  /* ---------------- ضريبة التصرفات العقارية ---------------- */
  Calc.propertyTransferTax = function (o) {
    var value = Math.max(0, +o.value || 0);
    var rate = (DATA.propertyTransfer && DATA.propertyTransfer.rate) || 0.025;
    var tax = value * rate;
    return {
      value: value, rate: rate, tax: tax,
      net: value - tax,
      effectivePct: value > 0 ? (tax / value) * 100 : 0
    };
  };

  /* ---------------- مخصص الديون المشكوك فيها ---------------- */
  Calc.badDebtProvision = function (o) {
    var receivables = Math.max(0, +o.receivables || 0);
    var pct = Math.max(0, +o.pct || 0) / 100;
    var current = Math.max(0, +o.current || 0);
    var required = receivables * pct;
    var delta = required - current;
    return {
      receivables: receivables, pct: pct * 100, current: current,
      required: required, delta: delta,
      charge: delta > 0 ? delta : 0,
      release: delta < 0 ? -delta : 0,
      netReceivables: receivables - required
    };
  };


  /* ---------------- خصم الكمبيالة ---------------- */
  Calc.billDiscount = function (o) {
    var amount = Math.max(0, +o.amount || 0);
    var rate = Math.max(0, +o.rate || 0) / 100;
    var days = Math.max(0, +o.days || 0);
    var commission = Math.max(0, +o.commission || 0);
    var discount = amount * rate * (days / 365);
    var net = amount - discount - commission;
    var cost = discount + commission;
    return {
      amount: amount, rate: rate * 100, days: days,
      discount: discount, commission: commission, net: net,
      cost: cost,
      effectivePct: net > 0 ? (cost / net) * 100 : 0,
      effectiveAnnual: net > 0 && days > 0 ? (cost / net) * (365 / days) * 100 : 0
    };
  };

  /* ---------------- تسوية العهدة النقدية ---------------- */
  Calc.pettyCash = function (o) {
    var imprest = Math.max(0, +o.imprest || 0);
    var spent = Math.max(0, +o.spent || 0);
    var cash = Math.max(0, +o.cash || 0);
    var expected = imprest - spent;
    var diff = cash - expected;
    return {
      imprest: imprest, spent: spent, cash: cash,
      expected: expected, diff: diff,
      replenish: imprest - cash,
      short: diff < 0 ? -diff : 0,
      over: diff > 0 ? diff : 0
    };
  };

  /* ---------------- نسبة الهالك والفاقد ---------------- */
  Calc.inventoryShrinkage = function (o) {
    var stockIn = Math.max(0, +o.stockIn || 0);
    var stockOut = Math.max(0, +o.stockOut || 0);
    var counted = Math.max(0, +o.counted || 0);
    var unitCost = Math.max(0, +o.unitCost || 0);
    var expected = Math.max(0, stockIn - stockOut);
    var shortage = expected - counted;
    return {
      stockIn: stockIn, stockOut: stockOut, counted: counted, unitCost: unitCost,
      expected: expected, shortage: shortage,
      pct: expected > 0 ? (shortage / expected) * 100 : 0,
      cost: shortage * unitCost,
      countedValue: counted * unitCost
    };
  };

  /* ---------------- كاش بخصم مقابل تقسيط ---------------- */
  Calc.cashVsInstallment = function (o) {
    var price = Math.max(0, +o.price || 0);
    var discPct = Math.max(0, +o.discount || 0) / 100;
    var down = Math.max(0, +o.down || 0);
    var monthly = Math.max(0, +o.monthly || 0);
    var months = Math.max(1, Math.round(+o.months || 12));
    var cashNet = price * (1 - discPct);
    var financed = Math.max(0, cashNet - down);
    var totalInstall = down + monthly * months;
    var extra = totalInstall - cashNet;
    // معدل الفايدة الشهري الضمني (IRR) على الفرق بين الكاش والتقسيط
    var lo = 0, hi = 1;
    function npv(r) {
      if (r === 0) return financed - monthly * months;
      return financed - monthly * (1 - Math.pow(1 + r, -months)) / r;
    }
    for (var i = 0; i < 80; i++) {
      var mid = (lo + hi) / 2;
      // npv موجب يعني معدل الخصم عالي (القيمة الحالية للدفعات أقل من الممول) → نقلل الحد الأعلى
      if (npv(mid) > 0) hi = mid; else lo = mid;
    }
    var monthlyRate = (lo + hi) / 2;
    return {
      price: price, discount: discPct * 100, cashNet: cashNet, down: down,
      monthly: monthly, months: months, totalInstall: totalInstall,
      extra: extra, extraPct: cashNet > 0 ? (extra / cashNet) * 100 : 0,
      impliedMonthly: monthlyRate * 100,
      impliedAnnual: (Math.pow(1 + monthlyRate, 12) - 1) * 100
    };
  };

  /* ---------------- تكلفة زيادة عامة على الشيت ---------------- */
  Calc.salaryRaiseBudget = function (o) {
    var payroll = Math.max(0, +o.payroll || 0);
    var raise = (+o.raise || 0) / 100;
    var insuredShare = Math.min(100, Math.max(0, +o.insuredShare == null ? 100 : +o.insuredShare)) / 100;
    var S = DATA.salary;
    var newPayroll = payroll * (1 + raise);
    var addGross = newPayroll - payroll;
    var baseIns = payroll * insuredShare * (S.insurance.employerRate || 0.1925);
    var newIns = newPayroll * insuredShare * (S.insurance.employerRate || 0.1925);
    var addIns = newIns - baseIns;
    return {
      payroll: payroll, raise: raise * 100, insuredShare: insuredShare * 100,
      newPayroll: newPayroll, addGross: addGross,
      baseIns: baseIns, newIns: newIns, addIns: addIns,
      addMonthly: addGross + addIns,
      addAnnual: (addGross + addIns) * 12,
      newMonthlyCost: newPayroll + newIns
    };
  };

  /* ---------------- صافي القيمة الحالية ومعدل العائد ---------------- */
  Calc.npvIrr = function (o) {
    var initial = Math.max(0, +o.initial || 0);
    var cf = +o.cashflow || 0;
    var years = Math.max(1, Math.round(+o.years || 5));
    var rate = (+o.rate || 0) / 100;
    var flows = [], npv = -initial, cum = -initial, payback = null;
    for (var t = 1; t <= years; t++) {
      var pv = cf / Math.pow(1 + rate, t);
      npv += pv;
      flows.push({ year: t, cf: cf, pv: pv });
      if (payback === null && cf > 0) {
        if (cum + cf >= 0) payback = t - 1 + (-cum / cf);
      }
      cum += cf;
    }
    var lo = -0.9, hi = 5;
    function f(r) {
      var v = -initial;
      for (var t = 1; t <= years; t++) v += cf / Math.pow(1 + r, t);
      return v;
    }
    var hasIrr = f(lo) * f(hi) < 0;
    for (var i = 0; i < 100 && hasIrr; i++) {
      var mid = (lo + hi) / 2;
      if (f(mid) > 0) lo = mid; else hi = mid;
    }
    var irr = hasIrr ? ((lo + hi) / 2) * 100 : null;
    return {
      initial: initial, cashflow: cf, years: years, rate: rate * 100,
      npv: npv, flows: flows, irr: irr,
      totalIn: cf * years, profit: cf * years - initial,
      pi: initial > 0 ? (npv + initial) / initial : 0,
      payback: payback
    };
  };

  /* ---------------- مقارنة عرضي تمويل ---------------- */
  Calc.loanComparison = function (o) {
    var amount = Math.max(0, +o.amount || 0);
    var years = Math.max(0, +o.years || 0);
    var a = Calc.loan({ amount: amount, down: 0, years: years, rate: +o.rateA || 0, method: o.methodA || 'declining' });
    var b = Calc.loan({ amount: amount, down: 0, years: years, rate: +o.rateB || 0, method: o.methodB || 'declining' });
    if (!a || !b) return null;
    return {
      amount: amount, years: years,
      instA: a.installment, totalA: a.totalPaid, interestA: a.totalInterest, rateA: +o.rateA || 0,
      instB: b.installment, totalB: b.totalPaid, interestB: b.totalInterest, rateB: +o.rateB || 0,
      diffMonthly: a.installment - b.installment,
      diffTotal: a.totalPaid - b.totalPaid,
      best: b.totalPaid <= a.totalPaid ? 'B' : 'A'
    };
  };

  /* ---------------- تكلفة أمر شغل ---------------- */
  Calc.jobCosting = function (o) {
    var materials = Math.max(0, +o.materials || 0);
    var labor = Math.max(0, +o.labor || 0);
    var overheadPct = Math.max(0, +o.overhead || 0) / 100;
    var qty = Math.max(0, +o.quantity || 0);
    var marginPct = Math.max(0, +o.margin || 0) / 100;
    var direct = materials + labor;
    var overhead = direct * overheadPct;
    var total = direct + overhead;
    var unit = qty > 0 ? total / qty : 0;
    var price = unit * (1 + marginPct);
    return {
      materials: materials, labor: labor, direct: direct,
      overheadPct: overheadPct * 100, overhead: overhead, total: total,
      quantity: qty, unitCost: unit,
      marginPct: marginPct * 100, suggestedPrice: price,
      revenue: price * qty, profit: (price - unit) * qty,
      directPct: total > 0 ? (direct / total) * 100 : 0
    };
  };

  /* ---------------- توزيع التكاليف غير المباشرة ---------------- */
  Calc.overheadAllocation = function (o) {
    var total = Math.max(0, +o.total || 0);
    var a = Math.max(0, +o.baseA || 0), b = Math.max(0, +o.baseB || 0), c = Math.max(0, +o.baseC || 0);
    var sum = a + b + c;
    var rows = [
      { name: 'القسم الأول', base: a },
      { name: 'القسم التاني', base: b },
      { name: 'القسم التالت', base: c }
    ].map(function (r) {
      var share = sum > 0 ? r.base / sum : 0;
      return { name: r.name, base: r.base, share: share * 100, amount: total * share };
    });
    return { total: total, sum: sum, rows: rows };
  };

  /* ---------------- توزيع الأرباح على الشركاء ---------------- */
  Calc.dividendSplit = function (o) {
    var profit = Math.max(0, +o.profit || 0);
    var reserve = Math.min(profit, Math.max(0, +o.reserve || 0));
    var distributable = profit - reserve;
    var shares = [+o.share1 || 0, +o.share2 || 0, +o.share3 || 0];
    var sum = shares.reduce(function (s, x) { return s + Math.max(0, x); }, 0);
    var partners = shares.map(function (s, i) {
      var pct = sum > 0 ? Math.max(0, s) / sum : 0;
      return { name: 'شريك ' + (i + 1), share: pct * 100, amount: distributable * pct };
    });
    return {
      profit: profit, reserve: reserve, distributable: distributable,
      sharesSum: sum, partners: partners,
      reservePct: profit > 0 ? (reserve / profit) * 100 : 0
    };
  };

  /* ---------------- تسوية كشف البنك ---------------- */
  Calc.bankReconciliation = function (o) {
    var statement = +o.statement || 0, deposits = +o.deposits || 0, checks = +o.checks || 0;
    var fees = Math.max(0, +o.fees || 0), interest = Math.max(0, +o.interest || 0);
    var book = +o.book || 0;
    var adjBank = statement + deposits - checks;
    var adjBook = book - fees + interest;
    var diff = adjBank - adjBook;
    return {
      statement: statement, deposits: deposits, checks: checks, book: book,
      fees: fees, interest: interest,
      adjBank: adjBank, adjBook: adjBook, diff: diff,
      matched: Math.abs(diff) < 0.5,
      gapBefore: statement - book
    };
  };

  /* ---------------- رأس المال العامل والنسب ---------------- */
  Calc.workingCapital = function (o) {
    var ca = Math.max(0, +o.currentAssets || 0);
    var inv = Math.min(ca, Math.max(0, +o.inventory || 0));
    var cl = Math.max(0, +o.currentLiabilities || 0);
    return {
      currentAssets: ca, inventory: inv, currentLiabilities: cl,
      workingCapital: ca - cl,
      currentRatio: cl > 0 ? ca / cl : 0,
      quickRatio: cl > 0 ? (ca - inv) / cl : 0,
      inventoryShare: ca > 0 ? (inv / ca) * 100 : 0,
      cashShare: ca > 0 ? ((ca - inv) / ca) * 100 : 0
    };
  };

  /* ---------------- الإيراد المقدم والاستحقاق ---------------- */
  Calc.deferredRevenue = function (o) {
    var contract = Math.max(0, +o.contract || 0);
    var months = Math.max(1, Math.round(+o.months || 12));
    var elapsed = Math.min(months, Math.max(0, Math.round(+o.elapsed || 0)));
    var monthly = contract / months;
    var earned = monthly * elapsed;
    return {
      contract: contract, months: months, elapsed: elapsed,
      monthly: monthly, earned: earned, deferred: contract - earned,
      earnedPct: contract > 0 ? (earned / contract) * 100 : 0,
      remainingMonths: months - elapsed
    };
  };

  /* ---------------- بيع أصل ثابت ---------------- */
  Calc.assetDisposal = function (o) {
    var cost = Math.max(0, +o.cost || 0);
    var acc = Math.min(cost, Math.max(0, +o.accumulated || 0));
    var price = Math.max(0, +o.price || 0);
    var bookValue = cost - acc;
    var gain = price - bookValue;
    return {
      cost: cost, accumulated: acc, price: price,
      bookValue: bookValue, gain: gain,
      gainPct: bookValue > 0 ? (gain / bookValue) * 100 : 0,
      depreciatedPct: cost > 0 ? (acc / cost) * 100 : 0,
      isGain: gain >= 0
    };
  };

  /* ---------------- عمولة المبيعات ---------------- */
  Calc.salesCommission = function (o) {
    var sales = Math.max(0, +o.sales || 0);
    var rate = Math.max(0, +o.rate || 0) / 100;
    var target = Math.max(0, +o.target || 0);
    var bonus = Math.max(0, +o.bonus || 0);
    var deductions = Math.max(0, +o.deductions || 0);
    var commission = sales * rate;
    var reached = target > 0 && sales >= target;
    var total = commission + (reached ? bonus : 0) - deductions;
    return {
      sales: sales, rate: rate * 100, commission: commission,
      target: target, reached: reached, bonus: reached ? bonus : 0,
      deductions: deductions, total: total,
      effectivePct: sales > 0 ? (total / sales) * 100 : 0,
      toTarget: Math.max(0, target - sales)
    };
  };

  /* ---------------- المصروفات المستحقة ---------------- */
  Calc.accruedExpenses = function (o) {
    var monthly = Math.max(0, +o.monthly || 0);
    var months = Math.max(1, Math.round(+o.months || 1));
    var paid = Math.max(0, +o.paid || 0);
    var due = monthly * months;
    var accrued = Math.max(0, due - paid);
    return {
      monthly: monthly, months: months, paid: paid, due: due,
      accrued: accrued, overpaid: Math.max(0, paid - due),
      paidPct: due > 0 ? Math.min(100, (paid / due) * 100) : 0,
      monthlyAfter: months > 0 ? accrued / months : 0
    };
  };

  /* ---------------- المصروفات المقدمة ---------------- */
  Calc.prepaidExpenses = function (o) {
    var total = Math.max(0, +o.total || 0);
    var months = Math.max(1, Math.round(+o.months || 12));
    var elapsed = Math.min(months, Math.max(0, Math.round(+o.elapsed || 0)));
    var monthly = total / months;
    var consumed = monthly * elapsed;
    return {
      total: total, months: months, elapsed: elapsed, monthly: monthly,
      consumed: consumed, remaining: total - consumed,
      consumedPct: total > 0 ? (consumed / total) * 100 : 0,
      remainingMonths: months - elapsed
    };
  };

  /* ---------------- تكلفة المبيعات ---------------- */
  Calc.costOfGoodsSold = function (o) {
    var opening = Math.max(0, +o.opening || 0);
    var purchases = Math.max(0, +o.purchases || 0);
    var closing = Math.max(0, +o.closing || 0);
    var sales = Math.max(0, +o.sales || 0);
    var cogs = opening + purchases - closing;
    var gross = sales - cogs;
    return {
      opening: opening, purchases: purchases, closing: closing, sales: sales,
      available: opening + purchases, cogs: cogs, gross: gross,
      grossPct: sales > 0 ? (gross / sales) * 100 : 0,
      cogsPct: sales > 0 ? (cogs / sales) * 100 : 0,
      closingPct: cogs > 0 ? (closing / cogs) * 100 : 0
    };
  };

  /* ---------------- تسوية وردية الكاشير ---------------- */
  Calc.cashierShift = function (o) {
    var opening = Math.max(0, +o.opening || 0);
    var cashSales = Math.max(0, +o.cashSales || 0);
    var expenses = Math.max(0, +o.expenses || 0);
    var payouts = Math.max(0, +o.payouts || 0);
    var counted = Math.max(0, +o.counted || 0);
    var expected = opening + cashSales - expenses - payouts;
    var diff = counted - expected;
    return {
      opening: opening, cashSales: cashSales, expenses: expenses, payouts: payouts,
      counted: counted, expected: expected, diff: diff,
      balanced: Math.abs(diff) < 0.5,
      diffPct: expected > 0 ? (diff / expected) * 100 : 0
    };
  };

  /* ---------------- سلفة الموظف ---------------- */
  Calc.employeeAdvance = function (o) {
    var advance = Math.max(0, +o.advance || 0);
    var deduction = Math.max(0, +o.deduction || 0);
    var salary = Math.max(0, +o.salary || 0);
    var paidMonths = Math.max(0, Math.round(+o.paidMonths || 0));
    var repaid = Math.min(advance, deduction * paidMonths);
    var remaining = advance - repaid;
    var thisMonth = remaining > 0 ? Math.min(deduction, remaining) : 0;
    return {
      advance: advance, deduction: deduction, salary: salary, paidMonths: paidMonths,
      repaid: repaid, remaining: remaining,
      monthsLeft: deduction > 0 ? Math.ceil(remaining / deduction) : 0,
      thisMonth: thisMonth,
      netSalary: salary - thisMonth,
      repaidPct: advance > 0 ? (repaid / advance) * 100 : 0
    };
  };

  /* ---------------- زيادة الإيجار السنوية ---------------- */
  Calc.rentEscalation = function (o) {
    var rent = Math.max(0, +o.rent || 0);
    var pct = (+o.increase || 0) / 100;
    var years = Math.max(1, Math.min(20, Math.round(+o.years || 3)));
    var rows = [], total = 0, cur = rent;
    for (var y = 1; y <= years; y++) {
      var annual = cur * 12;
      rows.push({ year: y, monthly: cur, annual: annual });
      total += annual;
      cur = cur * (1 + pct);
    }
    return {
      rent: rent, increasePct: pct * 100, years: years, rows: rows,
      total: total, averageMonthly: total / (years * 12),
      lastMonthly: rows[rows.length - 1].monthly,
      extraVsFlat: total - rent * 12 * years
    };
  };

  /* ---------------- دفعة مقدمة لمورد ---------------- */
  Calc.supplierAdvance = function (o) {
    var advance = Math.max(0, +o.advance || 0);
    var invoice = Math.max(0, +o.invoice || 0);
    var applied = Math.min(advance, invoice);
    return {
      advance: advance, invoice: invoice, applied: applied,
      remainingAdvance: advance - applied,
      dueToSupplier: Math.max(0, invoice - advance),
      advancePct: advance > 0 ? (applied / advance) * 100 : 0,
      settled: Math.abs(advance - invoice) < 0.5
    };
  };

  /* ---------------- تحصيل دين مشطوب ---------------- */
  Calc.badDebtRecovery = function (o) {
    var debt = Math.max(0, +o.debt || 0);
    var recovered = Math.max(0, +o.recovered || 0);
    var got = Math.min(debt, recovered);
    return {
      debt: debt, recovered: got,
      remaining: debt - got,
      recoveryPct: debt > 0 ? (got / debt) * 100 : 0,
      isFull: debt > 0 && Math.abs(debt - got) < 0.5
    };
  };

  /* ---------------- ربحية الفرع ---------------- */
  Calc.branchPnl = function (o) {
    var revenue = Math.max(0, +o.revenue || 0);
    var direct = Math.max(0, +o.direct || 0);
    var overhead = Math.max(0, +o.overhead || 0);
    var gross = revenue - direct;
    var profit = gross - overhead;
    return {
      revenue: revenue, direct: direct, overhead: overhead,
      gross: gross, profit: profit,
      grossPct: revenue > 0 ? (gross / revenue) * 100 : 0,
      profitPct: revenue > 0 ? (profit / revenue) * 100 : 0,
      overheadPct: revenue > 0 ? (overhead / revenue) * 100 : 0,
      breakEvenRevenue: (revenue > 0 && gross > 0) ? (overhead / (gross / revenue)) : 0
    };
  };

  /* ---------------- قرض بفترة سماح ---------------- */
  Calc.loanGrace = function (o) {
    var amount = Math.max(0, +o.amount || 0);
    var rate = Math.max(0, +o.rate || 0) / 100;
    var grace = Math.max(0, Math.round(+o.graceMonths || 0));
    var years = Math.max(1, Math.round(+o.years || 5));
    var monthlyRate = rate / 12;
    var graceInterest = amount * rate * (grace / 12);
    var principal = amount + graceInterest;
    var n = years * 12;
    var installment = monthlyRate > 0
      ? principal * monthlyRate / (1 - Math.pow(1 + monthlyRate, -n))
      : principal / n;
    var totalPaid = installment * n;
    return {
      amount: amount, rate: rate * 100, graceMonths: grace, years: years,
      graceInterest: graceInterest, principal: principal,
      installment: installment, months: n, totalPaid: totalPaid,
      totalInterest: totalPaid - principal,
      costVsNoGrace: graceInterest + (totalPaid - principal)
    };
  };

  /* ---------------- حوافز الضريبة العقارية ---------------- */
  Calc.propertyTaxIncentive = function (o) {
    var tax = Math.max(0, +o.annualTax || 0);
    var res = (o.unitType || 'res') === 'res';
    var under = (o.underAccount || 'yes') === 'yes';
    var basePct = res ? 25 : 10;
    var baseDiscount = tax * basePct / 100;
    var marketValue = Math.max(0, +o.marketValue || 0);
    return {
      annualTax: tax, unitType: res ? 'res' : 'non', underAccount: under,
      basePct: basePct, baseDiscount: baseDiscount, netAfterBase: tax - baseDiscount,
      extraAnnounced: under ? 5 : 0,
      marketValue: marketValue,
      eligibleExemption: marketValue > 0 && marketValue <= 8000000,
      exemptionLimit: 8000000
    };
  };

  /* ---------------- تكلفة الكيلومتر ---------------- */
  Calc.costPerKm = function (o) {
    var km = Math.max(0, +o.km || 0);
    var fuel = Math.max(0, +o.fuel || 0), maint = Math.max(0, +o.maintenance || 0);
    var ins = Math.max(0, +o.insurance || 0), dep = Math.max(0, +o.depreciation || 0);
    var other = Math.max(0, +o.other || 0), days = Math.max(1, +o.days || 26);
    var total = fuel + maint + ins + dep + other;
    return {
      km: km, total: total, perKm: km > 0 ? total / km : 0,
      perDay: total / days, days: days,
      fuel: fuel, maintenance: maint, insurance: ins, depreciation: dep, other: other,
      fuelShare: total > 0 ? (fuel / total) * 100 : 0
    };
  };

  /* ---------------- تسعير رحلة توصيل ---------------- */
  Calc.deliveryPricing = function (o) {
    var distance = Math.max(0, +o.distance || 0);
    var perKm = Math.max(0, +o.perKm || 0);
    var extra = Math.max(0, +o.extra || 0);
    var margin = Math.max(0, +o.margin || 0) / 100;
    var tripCost = distance * perKm + extra;
    var price = tripCost * (1 + margin);
    return {
      distance: distance, perKm: perKm, extra: extra, marginPct: margin * 100,
      tripCost: tripCost, price: price, profit: price - tripCost,
      profitPerKm: distance > 0 ? (price - tripCost) / distance : 0
    };
  };

  /* ---------------- التارجت اليومي للمحل ---------------- */
  Calc.shopDailyTarget = function (o) {
    var rent = Math.max(0, +o.rent || 0), salaries = Math.max(0, +o.salaries || 0);
    var other = Math.max(0, +o.other || 0);
    var days = Math.max(1, Math.round(+o.days || 26));
    var margin = Math.max(0, +o.margin || 0) / 100;
    var fixed = rent + salaries + other;
    var dailyCost = fixed / days;
    var dailySales = margin > 0 ? dailyCost / margin : 0;
    return {
      rent: rent, salaries: salaries, other: other, days: days, marginPct: margin * 100,
      fixed: fixed, dailyCost: dailyCost, dailySales: dailySales,
      monthlySales: dailySales * days
    };
  };

  /* ---------------- تاريخ استحقاق الفاتورة ---------------- */
  Calc.invoiceDueDate = function (o) {
    function parse(d) {
      var p = String(d || '').split('-');
      if (p.length !== 3) return null;
      var dt = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
      return isNaN(dt.getTime()) ? null : dt;
    }
    var inv = parse(o.date), today = parse(o.today);
    var terms = Math.max(0, Math.round(+o.terms || 0));
    if (!inv) return null;
    var due = new Date(inv.getTime() + terms * 86400000);
    var daysLeft = today ? Math.round((due - today) / 86400000) : null;
    return {
      invoiceDate: inv.toISOString().slice(0, 10),
      dueDate: due.toISOString().slice(0, 10),
      terms: terms, daysLeft: daysLeft,
      overdue: daysLeft !== null && daysLeft < 0,
      dueToday: daysLeft === 0
    };
  };

  /* ---------------- تكلفة ساعة العمل ---------------- */
  Calc.costPerHour = function (o) {
    var salary = Math.max(0, +o.salary || 0);
    var insurance = Math.max(0, +o.insurance || 0);
    var workDays = Math.max(1, Math.round(+o.workDays || 26));
    var hours = Math.max(1, +o.hours || 8);
    var leaveDays = Math.max(0, Math.round(+o.leaveDays || 0));
    var annualCost = (salary + insurance) * 12;
    var productiveDays = workDays * 12 - leaveDays;
    var productiveHours = productiveDays * hours;
    return {
      salary: salary, insurance: insurance, annualCost: annualCost,
      workDays: workDays, hours: hours, leaveDays: leaveDays,
      productiveDays: productiveDays, productiveHours: productiveHours,
      costPerHour: productiveHours > 0 ? annualCost / productiveHours : 0,
      costPerDay: productiveDays > 0 ? annualCost / productiveDays : 0
    };
  };

  /* ---------------- السداد المبكر للقرض ---------------- */
  Calc.loanEarlySettlement = function (o) {
    var balance = Math.max(0, +o.balance || 0);
    var rate = Math.max(0, +o.rate || 0) / 100;
    var months = Math.max(1, Math.round(+o.months || 12));
    var penaltyPct = Math.max(0, +o.penalty || 0) / 100;
    var mr = rate / 12;
    var installment = mr > 0 ? balance * mr / (1 - Math.pow(1 + mr, -months)) : balance / months;
    var totalFuture = installment * months;
    var futureInterest = totalFuture - balance;
    var penalty = balance * penaltyPct;
    return {
      balance: balance, rate: rate * 100, months: months, penaltyPct: penaltyPct * 100,
      installment: installment, totalFuture: totalFuture, futureInterest: futureInterest,
      penalty: penalty, toPayNow: balance + penalty,
      saved: futureInterest - penalty,
      savedPct: futureInterest > 0 ? ((futureInterest - penalty) / futureInterest) * 100 : 0
    };
  };

  /* ---------------- حد الائتمان للعميل ---------------- */
  Calc.customerCreditLimit = function (o) {
    var sales = Math.max(0, +o.monthlySales || 0);
    var days = Math.max(0, +o.collectionDays || 0);
    var buffer = Math.max(0, +o.buffer || 0) / 100;
    var risk = Math.max(0, +o.risk || 0) / 100;
    var exposure = (sales / 30) * days;
    var limit = exposure * (1 + buffer);
    return {
      monthlySales: sales, collectionDays: days, bufferPct: buffer * 100,
      exposure: exposure, limit: limit,
      riskPct: risk * 100, expectedLoss: limit * risk,
      monthlyAtLimit: limit > 0 ? (limit / days) * 30 : 0
    };
  };

  /* ---------------- توزيع مكافأة على الفريق ---------------- */
  Calc.bonusPoolSplit = function (o) {
    var pool = Math.max(0, +o.pool || 0);
    var w = [Math.max(0, +o.w1 || 0), Math.max(0, +o.w2 || 0), Math.max(0, +o.w3 || 0)];
    var sum = w[0] + w[1] + w[2];
    var parts = w.map(function (x, i) {
      var share = sum > 0 ? x / sum : 0;
      return { n: i + 1, weight: x, share: share * 100, amount: pool * share };
    });
    return { pool: pool, sum: sum, parts: parts };
  };

  /* ---------------- إيراد الاشتراكات الشهري ---------------- */
  Calc.subscriptionMrr = function (o) {
    var subs = Math.max(0, Math.round(+o.subs || 0));
    var price = Math.max(0, +o.price || 0);
    var churn = Math.max(0, +o.churn || 0) / 100;
    var added = Math.max(0, Math.round(+o.added || 0));
    var mrr = subs * price;
    var churnedSubs = subs * churn;
    var churnLoss = churnedSubs * price;
    var newMrr = added * price;
    var net = newMrr - churnLoss;
    var after = mrr + net;
    return {
      subs: subs, price: price, churnPct: churn * 100, added: added,
      mrr: mrr, churnedSubs: churnedSubs, churnLoss: churnLoss,
      newMrr: newMrr, net: net, mrrAfter: after,
      growthPct: mrr > 0 ? (net / mrr) * 100 : 0,
      arr: after * 12, arpu: price,
      lifetimeMonths: churn > 0 ? 1 / churn : 0
    };
  };

  /* ---------------- تكلفة تخزين الوحدة ---------------- */
  Calc.warehouseCost = function (o) {
    var rent = Math.max(0, +o.rent || 0), salaries = Math.max(0, +o.salaries || 0);
    var utilities = Math.max(0, +o.utilities || 0), other = Math.max(0, +o.other || 0);
    var units = Math.max(0, +o.units || 0);
    var months = Math.max(0, +o.months || 0);
    var total = rent + salaries + utilities + other;
    var perUnit = units > 0 ? total / units : 0;
    return {
      rent: rent, salaries: salaries, utilities: utilities, other: other,
      total: total, units: units, months: months,
      perUnit: perUnit, perUnitPerMonth: perUnit,
      holdingCost: perUnit * months,
      perDay: units > 0 ? total / units / 30 : 0
    };
  };

  /* ---------------- الجمعية الشهرية ---------------- */
  Calc.rosca = function (o) {
    var monthly = Math.max(0, +o.monthly || 0);
    var members = Math.max(1, Math.round(+o.members || 1));
    var turn = Math.min(members, Math.max(1, Math.round(+o.turn || 1)));
    var rate = Math.max(0, +o.rate || 0) / 100;
    var pool = monthly * members;
    var totalPay = monthly * members;
    var monthsAfter = members - turn;
    var monthsBefore = turn - 1;
    var benefit = pool * rate * (monthsAfter / 12);
    var cost = monthly * monthsBefore;
    return {
      monthly: monthly, members: members, turn: turn, pool: pool,
      totalPay: totalPay, monthsBefore: monthsBefore, monthsAfter: monthsAfter,
      benefit: benefit, paidBefore: cost, net: benefit,
      firstTurnBenefit: pool * rate * ((members - 1) / 12),
      lastTurnBenefit: 0,
      breakEvenRate: pool > 0 && monthsAfter > 0 ? 0 : 0
    };
  };

  /* ---------------- التمويل العقاري ---------------- */
  Calc.mortgage = function (o) {
    var price = Math.max(0, +o.price || 0);
    var down = Math.min(price, Math.max(0, +o.down || 0));
    var rate = Math.max(0, +o.rate || 0) / 100;
    var years = Math.max(1, Math.round(+o.years || 20));
    var income = Math.max(0, +o.income || 0);
    var principal = price - down;
    var n = years * 12;
    var mr = rate / 12;
    var installment = mr > 0 ? principal * mr / (1 - Math.pow(1 + mr, -n)) : principal / n;
    return {
      price: price, down: down, principal: principal, rate: rate * 100, years: years,
      months: n, installment: installment, totalPaid: installment * n,
      totalInterest: installment * n - principal,
      downPct: price > 0 ? (down / price) * 100 : 0,
      income: income,
      incomeShare: income > 0 ? (installment / income) * 100 : 0,
      maxInstallment: income * 0.4,
      affordable: income > 0 ? installment <= income * 0.4 : null
    };
  };

  /* ---------------- النسبة المئوية ---------------- */
  Calc.percentage = function (o) {
    var value = +o.value || 0;
    var pct = +o.pct || 0;
    var part = value * pct / 100;
    var from = +o.from || 0, to = +o.to || 0;
    return {
      value: value, pct: pct, part: part,
      add: value + part, sub: value - part,
      from: from, to: to,
      changePct: from !== 0 ? ((to - from) / Math.abs(from)) * 100 : 0,
      sharePct: to !== 0 ? (from / to) * 100 : 0
    };
  };

  /* ---------------- التأمينات الاجتماعية ---------------- */
  Calc.socialInsurance = function (o) {
    var S = DATA.salary.insurance;
    var wage = Math.max(0, +o.wage || 0);
    var base = Math.min(Math.max(wage, S.minWage), S.maxWage);
    var employee = base * S.employeeRate;
    var employer = base * S.employerRate;
    return {
      wage: wage, base: base, minWage: S.minWage, maxWage: S.maxWage,
      employeeRate: S.employeeRate * 100, employerRate: S.employerRate * 100,
      employee: employee, employer: employer, total: employee + employer,
      capped: wage > S.maxWage, belowMin: wage < S.minWage,
      netAfterEmployee: wage - employee
    };
  };

  /* ---------------- ضريبة دخل الفرد السنوية ---------------- */
  Calc.individualTax = function (o) {
    var monthly = Math.max(0, +o.monthly || 0);
    var r = Calc.salary({ gross: monthly, insured: o.insured !== false });
    var annualGross = monthly * 12;
    return {
      monthly: monthly, gross: r.gross, net: r.net,
      monthlyInsurance: r.insurance, monthlyTax: r.monthlyTax,
      annualGross: annualGross, annualInsurance: r.annualInsurance,
      annualTax: r.annualTax, annualNet: r.net * 12,
      taxable: r.taxable, exemption: DATA.salary.personalExemption,
      effectiveRate: annualGross > 0 ? (r.annualTax / annualGross) * 100 : 0,
      rows: r.rows
    };
  };

  /* ---------------- شطب مخزون تالف ---------------- */
  Calc.stockWriteOff = function (o) {
    var units = Math.max(0, +o.units || 0);
    var unitCost = Math.max(0, +o.unitCost || 0);
    var sellPrice = Math.max(0, +o.sellPrice || 0);
    var loss = units * unitCost;
    var lostRevenue = units * sellPrice;
    return {
      units: units, unitCost: unitCost, sellPrice: sellPrice,
      loss: loss, lostRevenue: lostRevenue,
      lostMargin: lostRevenue - loss,
      avgUnit: units > 0 ? loss / units : 0
    };
  };

  /* ---------------- غرامة تأخير القسط ---------------- */
  Calc.lateInstallmentFee = function (o) {
    var installment = Math.max(0, +o.installment || 0);
    var days = Math.max(0, Math.round(+o.days || 0));
    var dailyPct = Math.max(0, +o.dailyPct || 0) / 100;
    var fee = installment * dailyPct * days;
    return {
      installment: installment, days: days, dailyPct: dailyPct * 100,
      fee: fee, total: installment + fee,
      feePct: installment > 0 ? (fee / installment) * 100 : 0,
      annualizedPct: dailyPct * 365 * 100
    };
  };

  /* ---------------- شروط دفع المورد ---------------- */
  Calc.supplierTerms = function (o) {
    var invoice = Math.max(0, +o.invoice || 0);
    var discPct = Math.max(0, +o.discPct || 0) / 100;
    var discDays = Math.max(0, Math.round(+o.discDays || 0));
    var netDays = Math.max(discDays, Math.round(+o.netDays || 0));
    var discount = invoice * discPct;
    var extraDays = netDays - discDays;
    var annualCost = discPct < 1 && extraDays > 0
      ? (discPct / (1 - discPct)) * (365 / extraDays) * 100
      : 0;
    return {
      invoice: invoice, discPct: discPct * 100, discDays: discDays, netDays: netDays,
      discount: discount, payNow: invoice - discount, extraDays: extraDays,
      annualCostPct: annualCost
    };
  };

  /* ---------------- تكلفة استبدال موظف ---------------- */
  Calc.turnoverCost = function (o) {
    var salary = Math.max(0, +o.salary || 0);
    var recruit = Math.max(0, +o.recruit || 0);
    var trainingMonths = Math.max(0, +o.trainingMonths || 0);
    var productivityLoss = Math.min(100, Math.max(0, +o.productivityLoss || 0)) / 100;
    var trainingCost = salary * trainingMonths * productivityLoss;
    return {
      salary: salary, recruit: recruit, trainingMonths: trainingMonths,
      productivityLossPct: productivityLoss * 100,
      trainingCost: trainingCost, total: recruit + trainingCost,
      monthsOfSalary: salary > 0 ? (recruit + trainingCost) / salary : 0
    };
  };

  root.Calc = Calc;
  if (typeof module !== 'undefined' && module.exports) module.exports = Calc;
})(typeof window !== 'undefined' ? window : globalThis);
