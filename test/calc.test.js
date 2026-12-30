const path = require('path');
const DATA = require(path.join(__dirname, '..', 'assets', 'data.js'));
const Calc = require(path.join(__dirname, '..', 'assets', 'calc.js'));
let fail = 0;
function eq(name, got, want, tol) {
  tol = tol == null ? 0.01 : tol;
  const ok = Math.abs(got - want) <= tol;
  if (!ok) fail++;
  console.log((ok ? 'OK  ' : 'FAIL') + '  ' + name + '  got=' + (typeof got === 'number' ? got.toFixed(4) : got) + '  want=' + want);
}
// ---- loan
const L = Calc.loan({amount:500000, down:50000, rate:22, years:5, method:'declining'});
eq('loan principal', L.principal, 450000);
eq('loan installment ~12428', L.installment, 12428.29, 1);
eq('loan months', L.months, 60);
eq('loan sum principal = principal', L.schedule.reduce((a,r)=>a+r.principal,0), 450000, 0.05);
eq('loan final balance', L.schedule[L.schedule.length-1].balance, 0, 0.01);
eq('loan totalInterest = payments - principal', L.totalInterest, L.installment*60-450000, 0.05);
// zero rate
const L0 = Calc.loan({amount:120000, down:0, rate:0, years:2, method:'declining'});
eq('loan 0% installment', L0.installment, 5000);
// flat
const Lf = Calc.loan({amount:100000, down:0, rate:12, years:1, method:'flat'});
eq('flat installment (100k,12%,1y)', Lf.installment, 100000/12 + 1000);
// extra
const Le = Calc.loan({amount:500000, down:50000, rate:22, years:5, method:'declining', extra:2000});
console.log('     extra: months=' + Le.extra.months + ' saved=' + Le.extra.saved.toFixed(0) + ' monthsSaved=' + Le.extra.monthsSaved);
if (!(Le.extra.months < 60 && Le.extra.saved > 0)) { fail++; console.log('FAIL  extra payment should shorten loan'); }

// ---- salary
const S = Calc.salary({gross:8500, insured:true});
eq('salary 8500 insurance', S.insurance, 977.50);
eq('salary 8500 taxable', S.taxable, 70270);
eq('salary 8500 annual tax', S.annualTax, 3804);
eq('salary 8500 net', S.net, 7205.50);
const S5 = Calc.salary({gross:5000, insured:true});
eq('salary 5000 tax', S5.monthlyTax, 0);
eq('salary 5000 net', S5.net, 4425);
const S20 = Calc.salary({gross:20000, insured:true});
eq('salary 20000 ins wage capped', S20.insWage, 19300);
eq('salary 20000 insurance', S20.insurance, 2219.50);
eq('salary 20000 net', S20.net, 15412.00, 0.05);
const Sno = Calc.salary({gross:10000, insured:false});
eq('no-insurance 10000 net', Sno.net, 9187.50);
console.log('     no-ins net=' + Sno.net.toFixed(2));

// ---- electricity
const cases = [[50,37],[100,83.68],[101,119.46],[200,224.8],[300,406.4],[350,493.2],[500,850.8],[650,1178.4],[651,1591.15],[1000,2412],[1001,2992.89]];
cases.forEach(([k,w]) => eq('electricity ' + k + ' kWh', Calc.electricity(k).total, w, 0.02));
eq('electricity 0', Calc.electricity(0).total, 0);

// ---- installment
const I = Calc.installment({price:20000, down:4000, months:12, adminPct:2, fixedFee:0});
eq('installment monthly', I.monthly, 1360);
eq('installment total', I.totalPaid, 20320);
eq('installment extra pct', I.extraPct, 1.6);


// ---- gas
eq('gas 30 m3', Calc.gas(30).total, 180);
eq('gas 40 m3', Calc.gas(40).total, 260);
eq('gas 60 m3', Calc.gas(60).total, 420);
eq('gas 61 m3', Calc.gas(61).total, 432);
eq('gas 0', Calc.gas(0).total, 0);

// ---- zakat
const Z = Calc.zakat({cash:600000, gold:0, silver:0, stocks:0, goods:0, receivables:0, debts:0, goldGram:5950});
eq('zakat nisab (85x5950)', Z.nisab, 505750);
eq('zakat due on 600k', Z.due, 15000);
const Z2 = Calc.zakat({cash:400000, debts:50000, goldGram:5950});
eq('zakat below nisab', Z2.due, 0);
eq('zakat net after debts', Z2.net, 350000);
const Z3 = Calc.zakat({cash:100000, goldGram:0});
eq('zakat without gold price', Z3.due, 0);

// ---- inheritance
function inh(name, o, expect) {
  const r = Calc.inheritance(o);
  if (r.error) { fail++; console.log('FAIL  ' + name + '  -> ' + r.error); return; }
  const got = r.shares.map(s => s.label + ':' + s.share.toFixed(4)).join(',');
  const ok = got === expect;
  if (!ok) fail++;
  console.log((ok ? 'OK  ' : 'FAIL') + '  ' + name + '  ' + got);
}
inh('husband+mother+father', {estate:100000, husband:true, mother:true, father:true},
    'الزوج:0.5000,الأم:0.1667,الأب:0.3333');
inh('wife+son+daughter', {estate:100000, wives:1, sons:1, daughters:1},
    'الزوجة:0.1250,الأبناء:0.5833,البنات:0.2917');
inh('2 daughters+mother', {estate:100000, daughters:2, mother:true},
    'الأم:0.2000,البنات:0.8000');
inh('husband+2 full sisters (awl)', {estate:100000, husband:true, fullSisters:2},
    'الزوج:0.4286,الأخوات الشقيقات:0.5714');
inh('father+mother+daughter', {estate:100000, father:true, mother:true, daughters:1},
    'الأم:0.1667,الأب:0.3333,البنات:0.5000');
inh('husband+daughter (radd)', {estate:100000, husband:true, daughters:1},
    'الزوج:0.2500,البنات:0.7500');
inh('mother+2 maternal', {estate:100000, mother:true, maternal:2},
    'الأم:0.3333,الإخوة لأم:0.6667');
inh('parents only', {estate:100000, father:true, mother:true},
    'الأم:0.3333,الأب:0.6667');
inh('wife+parents', {estate:100000, wives:1, father:true, mother:true},
    'الزوجة:0.2500,الأم:0.2500,الأب:0.5000');
const INH = Calc.inheritance({estate:100000, wives:1, sons:1, daughters:1});
eq('inheritance amounts sum to estate', INH.shares.reduce((a,s)=>a+s.amount,0), 100000, 0.01);
eq('inheritance wasiyya capped at third', Calc.inheritance({estate:300000, wasiyya:200000, sons:1}).wasiyya, 100000);
console.log(Calc.inheritance({estate:100000, grandfather:true, fullBrothers:1}).error ? 'OK    grandfather+siblings refused' : 'FAIL  grandfather+siblings should refuse');

// ---- rent vs buy
const RB = Calc.rentVsBuy({price:2500000,down:500000,termYears:15,monthly:25000,rent:8000,rentInc:10,growth:12,horizon:10});
eq('rentbuy equity', RB.at.equity, 7097954, 2);
eq('rentbuy rent paid', RB.at.rentPaid, 1529993, 2);
eq('rentbuy diff = buyPos + rent', RB.at.diff, RB.at.buyPosition + RB.at.rentPaid, 0.01);
eq('rentbuy zero-growth: rent wins early', Calc.rentVsBuy({price:2500000,down:500000,termYears:15,monthly:25000,rent:8000,rentInc:10,growth:0,horizon:1}).at.diff < 0 ? 1 : 0, 1);


// ---- savings / discount / vat / eos
eq('savings 5k x 60m @18%', Calc.savings({monthly:5000, initial:0, years:5, rate:18, target:500000}).total, 481073, 2);
eq('savings no interest', Calc.savings({monthly:1000, initial:0, years:1, rate:0}).total, 12000, 0.01);
eq('savings months to target', Calc.savings({monthly:1000, initial:0, years:5, rate:0, target:6000}).monthsToTarget, 6);
const D = Calc.discount({price:1000, discountPct:25, extraPct:10});
eq('discount final', D.final, 675, 0.01);
eq('discount effective pct', D.effectivePct, 32.5, 0.01);
eq('vat exclusive', Calc.vat({amount:2000, mode:'exclusive', rate:14}).vat, 280, 0.01);
eq('vat inclusive base', Calc.vat({amount:1140, mode:'inclusive', rate:14}).base, 1000, 0.01);
eq('vat inclusive vat', Calc.vat({amount:1140, mode:'inclusive', rate:14}).vat, 140, 0.01);
eq('eos age60 8y', Calc.endOfService({wage:10000, years:8, kind:'age60'}).amount, 55000);
eq('eos fixedTerm 3y', Calc.endOfService({wage:10000, years:3, kind:'fixedTerm'}).amount, 30000);
eq('eos contractChange 8y', Calc.endOfService({wage:10000, years:8, kind:'contractChange'}).amount, 95000);
eq('eos age60 3y', Calc.endOfService({wage:10000, years:3, kind:'age60'}).amount, 15000);


// ---- budget / borrow / overtime / shops / depreciation / partners
const B = Calc.budget({income:20000,housing:6000,bills:1500,debts:3000,food:5000,transport:1500,health:1000,other:1000});
eq('budget total', B.total, 19000); eq('budget left', B.left, 1000); eq('budget pct', B.pct, 95);
const BR = Calc.borrow({income:20000,dbrPct:35,existing:2000,rate:22,years:5});
eq('borrow max installment', BR.maxInstallment, 5000);
eq('borrow max loan', BR.maxLoan, 181035, 2);
const OT = Calc.overtime({wage:10000,dailyHours:8,workDays:22,dayHours:10,nightHours:10});
eq('overtime hourly', OT.hourly, 56.8181, 0.01);
eq('overtime day pay', OT.dayPay, 767.05, 0.01);
eq('overtime night pay', OT.nightPay, 965.91, 0.01);
eq('shop elec 100', Calc.shopElectricity(100).total, 167, 0.01);
eq('shop elec 101 (jump)', Calc.shopElectricity(101).total, 233.16, 0.01);
eq('shop elec 400', Calc.shopElectricity(400).total, 1076, 0.01);
const DP = Calc.depreciation({cost:100000,salvage:10000,years:5,method:'straight'});
eq('dep straight annual', DP.firstYear, 18000);
eq('dep straight ends at salvage', DP.rows[4].book, 10000);
const DP2 = Calc.depreciation({cost:100000,salvage:10000,years:5,method:'declining'});
eq('dep declining first year', DP2.firstYear, 36000);
eq('dep declining ends at salvage', DP2.rows[4].book, 10000, 0.01);
eq('dep declining total = cost - salvage', DP2.total, 90000, 0.01);
const PT = Calc.partners({profit:300000, partners:[{name:'a',capital:300000},{name:'b',capital:200000}]});
eq('partners a share', PT.rows[0].share, 180000);
eq('partners b share', PT.rows[1].share, 120000);
const PT2 = Calc.partners({profit:100000, partners:[{name:'a',capital:100000},{name:'b',capital:100000,pct:30}]});
eq('partners with agreed pct', PT2.rows[1].share, 30000);
eq('partners remainder by capital', PT2.rows[0].share, 70000);


// ---- صفحات الحالات: أرقام منشورة في الصفحات
const L100 = Calc.loan({amount:100000, down:0, rate:22, years:5, method:'declining'});
eq('loan100k 5y installment', L100.installment, 2761.89, 0.01);
eq('loan100k 5y interest', L100.totalInterest, 65713.47, 0.01);
eq('loan100k 5y total', L100.totalPaid, 165713.47, 0.01);
const L100_3 = Calc.loan({amount:100000, down:0, rate:22, years:3, method:'declining'});
eq('loan100k 3y installment', L100_3.installment, 3819.05, 0.01);
eq('loan100k 3y interest', L100_3.totalInterest, 37485.63, 0.01);
const L100_7 = Calc.loan({amount:100000, down:0, rate:22, years:7, method:'declining'});
eq('loan100k 7y installment', L100_7.installment, 2342.59, 0.01);
eq('loan100k 7y interest', L100_7.totalInterest, 96777.93, 0.01);
const L100e = Calc.loan({amount:100000, down:0, rate:22, years:5, method:'declining', extra:1000});
eq('loan100k extra 1000 saved', L100e.extra.saved, 27354.35, 0.01);
eq('loan100k extra 1000 months', L100e.extra.months, 37);
const CAR = Calc.loan({amount:700000, down:140000, rate:22, years:5, method:'declining'});
eq('car 5y installment', CAR.installment, 15466.59, 0.01);
eq('car 5y interest', CAR.totalInterest, 367995.44, 0.01);
eq('car 3y installment', Calc.loan({amount:700000, down:140000, rate:22, years:3}).installment, 21386.65, 0.01);
eq('car 7y installment', Calc.loan({amount:700000, down:140000, rate:22, years:7}).installment, 13118.53, 0.01);

const S15 = Calc.salary({gross:15000, insured:true});
eq('salary 15000 insurance', S15.insurance, 1725);
eq('salary 15000 taxable', S15.taxable, 139300);
eq('salary 15000 monthly tax', S15.monthlyTax, 1467.50, 0.01);
eq('salary 15000 net', S15.net, 11807.50, 0.01);
const S10 = Calc.salary({gross:10000, insured:true});
eq('salary 10000 net', S10.net, 8267.50, 0.01);
eq('salary 10000 monthly tax', S10.monthlyTax, 582.50, 0.01);
const S10u = Calc.salary({gross:10000, insured:false});
eq('salary 10000 uninsured net', S10u.net, 9187.50, 0.01);
const oldIns = DATA.salary.insurance.employeeRate;
DATA.salary.insurance.employeeRate = 0.11;
eq('salary 15000 net at old 11%', Calc.salary({gross:15000, insured:true}).net, 11867.50, 0.01);
DATA.salary.insurance.employeeRate = oldIns;

eq('eos age60 5y', Calc.endOfService({wage:8000, years:5, kind:'age60'}).amount, 20000);
eq('eos fixedTerm 5y', Calc.endOfService({wage:8000, years:5, kind:'fixedTerm'}).amount, 40000);
eq('eos contractChange 5y', Calc.endOfService({wage:8000, years:5, kind:'contractChange'}).amount, 40000);
eq('eos age60 4y', Calc.endOfService({wage:8000, years:4, kind:'age60'}).amount, 16000);
eq('eos age60 6y', Calc.endOfService({wage:8000, years:6, kind:'age60'}).amount, 28000);
eq('eos age60 7y', Calc.endOfService({wage:8000, years:7, kind:'age60'}).amount, 36000);

eq('gas 40 m3', Calc.gas(40).total, 260, 0.01);
eq('gas 30 m3', Calc.gas(30).total, 180, 0.01);
eq('gas 60 m3', Calc.gas(60).total, 420, 0.01);
eq('gas 80 m3', Calc.gas(80).total, 660, 0.01);

eq('elec 200 kwh', Calc.electricity(200).total, 224.8, 0.01);
eq('elec 201 kwh', Calc.electricity(201).total, 234.54, 0.01);
eq('elec 250 kwh', Calc.electricity(250).total, 319.6, 0.01);
eq('elec 150 kwh', Calc.electricity(150).total, 171.6, 0.01);

const PI = Calc.installment({price:40000, down:4000, months:12, adminPct:3, fixedFee:100});
eq('phone 12m monthly', PI.monthly, 3098.33, 0.01);
eq('phone 12m total', PI.totalPaid, 41180, 0.01);
eq('phone 12m extra pct', PI.extraPct, 2.95, 0.01);
eq('phone 24m monthly', Calc.installment({price:40000, down:4000, months:24, adminPct:3, fixedFee:100}).monthly, 1549.17, 0.01);

const GZ = Calc.goldZakat({grams:100, karat:21, gramPrice21:7000});
eq('gold 100g value', GZ.goldValue, 700000);
eq('gold nisab', GZ.nisab, 595000);
eq('gold 100g due', GZ.due, 17500);
eq('gold 85g due', Calc.goldZakat({grams:85, karat:21, gramPrice21:7000}).due, 14875);
const GZ50 = Calc.goldZakat({grams:50, karat:21, gramPrice21:7000});
eq('gold 50g not reached', GZ50.reached ? 1 : 0, 0);
eq('gold 50g short', GZ50.short, 245000);
eq('gold 100g 18k due', Calc.goldZakat({grams:100, karat:18, gramPrice21:7000}).due, 15000);
eq('gold 100g 24k due', Calc.goldZakat({grams:100, karat:24, gramPrice21:7000}).due, 20000);

const CE = Calc.certificate({amount:100000, rate:20, years:3});
eq('cert monthly', CE.monthly, 1666.67, 0.01);
eq('cert total', CE.total, 60000);
eq('cert maturity simple', CE.maturitySimple, 160000);
eq('cert maturity compound', CE.maturityCompound, 172800, 0.01);
eq('cert compound extra', CE.compoundExtra, 12800, 0.01);
eq('cert 18% monthly', Calc.certificate({amount:100000, rate:18, years:3}).monthly, 1500, 0.01);
eq('cert 25% monthly', Calc.certificate({amount:100000, rate:25, years:3}).monthly, 2083.33, 0.01);


// ---- الخصم من المنبع وصافي/إجمالي
const WH = Calc.withholding({amount:200000, rateKey:'supplies', vat:true});
eq('wh supplies withheld', WH.withheld, 2000, 0.01);
eq('wh supplies net', WH.netToSupplier, 198000, 0.01);
eq('wh vat', WH.vat, 28000, 0.01);
eq('wh cash', WH.cashToSupplier, 226000, 0.01);
eq('wh services 3%', Calc.withholding({amount:50000, rateKey:'services'}).withheld, 1500, 0.01);
eq('wh commission 5%', Calc.withholding({amount:200000, rateKey:'commission'}).withheld, 10000, 0.01);
const WHlow = Calc.withholding({amount:250, rateKey:'services'});
eq('wh below threshold no deduction', WHlow.withheld, 0);
eq('wh threshold 300', WHlow.threshold, 300);
eq('wh profession threshold 100', Calc.withholding({amount:250, rateKey:'profession'}).threshold, 100);
eq('wh profession applies at 250', Calc.withholding({amount:250, rateKey:'profession'}).withheld, 12.5, 0.01);
eq('wh exempt', Calc.withholding({amount:100000, rateKey:'supplies', exempt:true}).withheld, 0);

const GU = Calc.grossUp({net:15000, insured:true});
eq('grossup 15000 gross', GU.gross, 19485.00, 0.05);
eq('grossup 15000 net back', GU.net, 15000, 0.02);
eq('grossup 15000 insurance capped', GU.insurance, 2219.50, 0.01);
eq('grossup 8267.5 gross ~10000', Calc.grossUp({net:8267.5, insured:true}).gross, 10000, 0.5);
eq('grossup 20000 gross', Calc.grossUp({net:20000, insured:true}).gross, 25902.23, 0.05);
eq('grossup uninsured 15000', Calc.grossUp({net:15000, insured:false}).gross, 17265.50, 0.05);
eq('grossup roundtrip 25000', Calc.salary({gross:Calc.grossUp({net:25000, insured:true}).gross, insured:true}).net, 25000, 0.02);


// ---- إقرار ض.ق.م / المخزون / مطابقة المورد
const VR = Calc.vatReturn({sales:500000, purchases:300000, lateMonths:0});
eq('vat-return out', VR.outVat, 70000, 0.01);
eq('vat-return in', VR.inVat, 42000, 0.01);
eq('vat-return payable', VR.payable, 28000, 0.01);
eq('vat-return late2 additional', Calc.vatReturn({sales:500000, purchases:300000, lateMonths:2}).additional, 840, 0.01);
const VRc = Calc.vatReturn({sales:200000, purchases:350000});
eq('vat-return credit carried', VRc.creditNext, 21000, 0.01);
eq('vat-return payable zero', VRc.payable, 0);
eq('vat-return prev credit', Calc.vatReturn({sales:500000, purchases:300000, creditPrev:10000}).payable, 18000, 0.01);

const IC = Calc.inventoryCost({openingQty:100, openingValue:50000, purchaseQty:300, purchaseValue:180000, soldQty:250});
eq('inventory avg cost', IC.avgCost, 575, 0.01);
eq('inventory cogs', IC.cogs, 143750, 0.01);
eq('inventory closing qty', IC.closingQty, 150);
eq('inventory closing value', IC.closingValue, 86250, 0.01);
eq('inventory oversold flag', Calc.inventoryCost({openingQty:10, openingValue:1000, purchaseQty:0, purchaseValue:0, soldQty:15}).overSold ? 1 : 0, 1);

const SR = Calc.supplierRecon({opening:45000, invoices:180000, payments:150000, creditNotes:5000, statement:70000});
eq('recon balance', SR.balance, 70000, 0.01);
eq('recon diff zero', SR.diff, 0, 0.01);
eq('recon match flag', SR.match ? 1 : 0, 1);
const SR2 = Calc.supplierRecon({opening:45000, invoices:180000, payments:150000, creditNotes:5000, statement:75000});
eq('recon diff 5000', SR2.diff, -5000, 0.01);
eq('recon no statement diff null', Calc.supplierRecon({opening:1000, invoices:0, payments:0, creditNotes:0}).diff === null ? 1 : 0, 1);


// ---- تسوية ضريبة المرتبات / أعمار الديون
const TRU = Calc.payrollTrueup({gross:15000, months:12, deducted:17790, insured:true});
eq('trueup taxable', TRU.taxable, 139300, 0.01);
eq('trueup tax due', TRU.taxDue, 17610, 0.01);
eq('trueup diff vs 17790', TRU.diff, -180, 0.01);
const TRU6 = Calc.payrollTrueup({gross:15000, months:6, deducted:6000, insured:true});
eq('trueup 6m tax', TRU6.taxDue, 3697.50, 0.01);
eq('trueup 6m diff', TRU6.diff, -2302.50, 0.01);
const AG = Calc.arAging({b1:120000,b2:60000,b3:30000,b4:40000,r1:0,r2:5,r3:10,r4:50});
eq('aging total', AG.total, 250000, 0.01);
eq('aging provision', AG.provision, 26000, 0.01);
eq('aging net', AG.net, 224000, 0.01);
eq('aging pct first', AG.rows[0].pct, 48, 0.01);


// ---- breakeven / margin / property tax
const BE = Calc.breakeven({fix:30000, price:60, varcost:15, target:0});
eq('breakeven cm', BE.cm, 45, 0.01);
eq('breakeven units', BE.beUnits, 666.6667, 0.01);
eq('breakeven revenue', BE.beRevenue, 40000, 0.5);
const BE2 = Calc.breakeven({fix:30000, price:60, varcost:15, target:9000});
eq('breakeven units for target', BE2.unitsForTarget, 866.6667, 0.01);
const MM = Calc.marginMarkup({cost:80, pct:20, mode:'margin'});
eq('margin price', MM.price, 100, 0.01);
eq('margin markup pct', MM.markupPct, 25, 0.01);
const MM2 = Calc.marginMarkup({cost:80, pct:20, mode:'markup'});
eq('markup price', MM2.price, 96, 0.01);
eq('markup margin pct', MM2.marginPct, 16.6667, 0.01);
const PTX = Calc.propertyTax({value:2000000, paid:0});
eq('property tax 2m', PTX.tax, 50000, 0.01);
eq('property net', PTX.net, 1950000, 0.01);
const PTB = Calc.propertyTax({value:750000, paid:10000});
eq('property due after paid', PTB.due, 8750, 0.01);


// ---- eos provision / cash discount
const EP = Calc.eosProvision({wage:10000, years:7, 'case':'econ', booked:40000});
eq('eos prov months', EP.months, 8, 0.001);
eq('eos prov amount', EP.provision, 80000, 0.01);
eq('eos prov monthly', EP.monthly, 952.3809, 0.01);
eq('eos prov diff', EP.diff, 40000, 0.01);
const EP2 = Calc.eosProvision({wage:10000, years:2, 'case':'econ', booked:0});
eq('eos prov 2y', EP2.provision, 20000, 0.01);
const EP3 = Calc.eosProvision({wage:10000, years:10, 'case':'fixed', booked:0});
eq('eos prov fixed 10y', EP3.provision, 100000, 0.01);
const CD = Calc.cashDiscount({amount:100000, d:2, days:10, net:30, fin:22});
eq('cash discount amount', CD.discount, 2000, 0.01);
eq('cash discount early pay', CD.early, 98000, 0.01);
eq('cash discount annual cost', CD.costPct, 37.2449, 0.01);
eq('cash discount benefit', CD.benefit, 818.63, 0.5);


// ---- stock turnover / DSO / cash cycle / leave / raise
const ST = Calc.stockTurnover({cogs:1440000, inv:180000, days:365, target:30});
eq('turnover ratio', ST.turnover, 8, 0.001);
eq('days on hand', ST.onHand, 45.625, 0.001);
eq('target inventory 30d', ST.targetInv, 118356.16, 0.5);
eq('excess inventory', ST.excess, 61643.84, 0.5);
const DS = Calc.dso({ar:450000, sales:2700000, days:365, terms:30});
eq('dso days', DS.dso, 60.8333, 0.01);
eq('dso late', DS.late, 30.8333, 0.01);
eq('dso target ar', DS.targetAr, 221917.81, 0.5);
eq('dso excess', DS.excess, 228082.19, 0.5);
const CC = Calc.cashCycle({dio:45, dso:60, dpo:30, daily:5000, fin:22});
eq('cash cycle days', CC.cycle, 75, 0.001);
eq('cash locked', CC.cash, 375000, 0.01);
eq('cash cycle cost', CC.cost, 82500, 0.01);
const LE = Calc.leaveEncashment({wage:12000, balance:18, used:0, daily:'30'});
eq('leave per day 30', LE.perDay, 400, 0.01);
eq('leave value 30', LE.value, 7200, 0.01);
const LE2 = Calc.leaveEncashment({wage:12000, balance:18, used:0, daily:'26'});
eq('leave value 26', LE2.value, 8307.69, 0.5);
const SI = Calc.salaryIncrease({oldgross:15000, newgross:20000, insured:true});
eq('raise old net', SI.oldNet, 11807.5, 0.5);
eq('raise new net', SI.newNet, 15412, 1);
eq('raise net diff', SI.diff, 3604.5, 1);
eq('raise keep pct', SI.keepPct, 72.09, 0.5);


// ---- vat reverse / reorder / payroll deductions / budget variance / offer compare
const VRV = Calc.vatReverse({total:11400, rate:'14', crate:0});
eq('vat reverse net', VRV.net, 10000, 0.01);
eq('vat reverse vat', VRV.vat, 1400, 0.01);
const VRV2 = Calc.vatReverse({total:10500, rate:'5', crate:0});
eq('vat reverse 5pct net', VRV2.net, 10000, 0.01);
const ROP = Calc.reorderPoint({daily:40, lead:10, vary:4, stock:600});
eq('reorder safety', ROP.safety, 160, 0.01);
eq('reorder during lead', ROP.duringLead, 400, 0.01);
eq('reorder point', ROP.rop, 560, 0.01);
eq('reorder gap', ROP.gap, 40, 0.01);
const PDD = Calc.payrollDeductions({wage:9000, basis:'30', absent:2, lateh:3, dayhours:8, advance:0});
eq('ded per day', PDD.perDay, 300, 0.01);
eq('ded absence', PDD.absence, 600, 0.01);
eq('ded per hour', PDD.perHour, 37.5, 0.01);
eq('ded late', PDD.late, 112.5, 0.01);
eq('ded net', PDD.net, 8287.5, 0.01);
const BVX = Calc.budgetVariance({planrev:500000, actrev:460000, plancost:350000, actcost:340000});
eq('budget rev var', BVX.revVar, -40000, 0.01);
eq('budget cost var', BVX.costVar, -10000, 0.01);
eq('budget profit var', BVX.profitVar, -30000, 0.01);
eq('budget profit pct', BVX.profitPct, -20, 0.01);
const OCX = Calc.offerCompare({a:9000, b:12000, insured:true});
eq('offer net A', OCX.netA, 7559.5, 1);
eq('offer net B', OCX.netB, 9683.5, 1);
eq('offer diff', OCX.diff, 2124, 1);
eq('offer best is B', OCX.best === 'B' ? 1 : 0, 1);


// ---- تكلفة الموظف / ضريبة الشركات / الاحتياطي / التصرفات / المخصص
const EC = Calc.employeeCost({gross:20000, months:12, insured:true});
eq('emp ins wage capped', EC.insWage, 19300);
eq('emp employee share', EC.employeeIns, 2219.50, 0.01);
eq('emp employer share', EC.employerIns, 3715.25, 0.01);
eq('emp monthly cost', EC.monthlyCost, 23715.25, 0.01);
eq('emp annual cost', EC.annualCost, 284583, 0.01);
eq('emp 8500 load pct', Calc.employeeCost({gross:8500, months:12, insured:true}).loadPct, 19.25, 0.01);
const CT = Calc.corporateTax({revenue:2000000, expenses:1400000, carryLoss:0});
eq('corp taxable', CT.taxable, 600000);
eq('corp tax', CT.tax, 135000, 0.01);
eq('corp net', CT.net, 465000, 0.01);
eq('corp with loss tax', Calc.corporateTax({revenue:2000000, expenses:1400000, carryLoss:100000}).tax, 112500, 0.01);
const LR = Calc.legalReserve({profit:400000, capital:1000000, current:300000});
eq('reserve transfer', LR.transfer, 20000, 0.01);
eq('reserve distributable', LR.distributable, 380000, 0.01);
const LRc = Calc.legalReserve({profit:400000, capital:1000000, current:495000});
eq('reserve capped transfer', LRc.transfer, 5000, 0.01);
eq('reserve capped flag', LRc.cappedThisYear ? 1 : 0, 1);
const PTTR = Calc.propertyTransferTax({value:2000000});
eq('ptt tax', PTTR.tax, 50000, 0.01);
eq('ptt net', PTTR.net, 1950000, 0.01);
const BDP = Calc.badDebtProvision({receivables:500000, pct:5, current:10000});
eq('bad debt required', BDP.required, 25000, 0.01);
eq('bad debt delta', BDP.delta, 15000, 0.01);
eq('bad debt net receivables', BDP.netReceivables, 475000, 0.01);
eq('bad debt release', Calc.badDebtProvision({receivables:500000, pct:5, current:30000}).delta, -5000, 0.01);


// ---- خصم الكمبيالة / العهدة / الفاقد / كاش-تقسيط / زيادة الشيت
const BL = Calc.billDiscount({amount:100000, rate:22, days:90, commission:150});
eq('bill discount', BL.discount, 5424.66, 0.02);
eq('bill net', BL.net, 94425.34, 0.02);
eq('bill effective annual', BL.effectiveAnnual, 23.94, 0.05);
const PC = Calc.pettyCash({imprest:10000, spent:6500, cash:3400});
eq('petty expected', PC.expected, 3500, 0.01);
eq('petty diff', PC.diff, -100, 0.01);
eq('petty replenish', PC.replenish, 6600, 0.01);
const SH = Calc.inventoryShrinkage({stockIn:1000, stockOut:850, counted:135, unitCost:25});
eq('shrink expected', SH.expected, 150);
eq('shrink pct', SH.pct, 10, 0.01);
eq('shrink cost', SH.cost, 375, 0.01);
const CI = Calc.cashVsInstallment({price:20000, discount:10, down:4000, monthly:1000, months:18});
eq('cvi cash net', CI.cashNet, 18000, 0.01);
eq('cvi extra', CI.extra, 4000, 0.01);
eq('cvi implied annual ~39', CI.impliedAnnual, 39.1, 1);
eq('cvi implied annual 2nd', Calc.cashVsInstallment({price:50000, discount:0, down:10000, monthly:2000, months:24}).impliedAnnual, 19.75, 0.6);
const RBG = Calc.salaryRaiseBudget({payroll:500000, raise:10, insuredShare:100});
eq('raise add gross', RBG.addGross, 50000, 0.01);
eq('raise add ins', RBG.addIns, 9625, 0.01);
eq('raise add monthly', RBG.addMonthly, 59625, 0.01);
eq('raise add annual', RBG.addAnnual, 715500, 0.01);

// ---- دفعة 11: NPV/IRR / مقارنة تمويل / أمر شغل / توزيع تكاليف / توزيع أرباح
const NPVI = Calc.npvIrr({initial:200000, cashflow:60000, years:5, rate:15});
eq('npv value', NPVI.npv, 1129.31, 0.5);
eq('npv irr', NPVI.irr, 15.24, 0.05);
eq('npv profit', NPVI.profit, 100000, 0.01);
eq('npv payback', NPVI.payback, 3.3333, 0.01);
eq('npv negative at 16', Calc.npvIrr({initial:200000, cashflow:60000, years:5, rate:16}).npv, -3542.38, 1);
const LCP = Calc.loanComparison({amount:200000, years:4, rateA:22, rateB:19});
eq('lc inst a', LCP.instA, 6301.22, 0.5);
eq('lc inst b', LCP.instB, 5980.02, 0.5);
eq('lc interest a', LCP.interestA, 102458.35, 2);
eq('lc interest b', LCP.interestB, 87041.13, 2);
eq('lc diff total', LCP.diffTotal, 15417.21, 2);
eq('lc best is B', LCP.best === 'B' ? 1 : 0, 1);
const JBC = Calc.jobCosting({materials:40000, labor:15000, overhead:20, quantity:500, margin:25});
eq('job direct', JBC.direct, 55000, 0.01);
eq('job overhead', JBC.overhead, 11000, 0.01);
eq('job total', JBC.total, 66000, 0.01);
eq('job unit', JBC.unitCost, 132, 0.01);
eq('job price', JBC.suggestedPrice, 165, 0.01);
eq('job profit', JBC.profit, 16500, 0.01);
const OVA = Calc.overheadAllocation({total:120000, baseA:400000, baseB:300000, baseC:100000});
eq('oh a', OVA.rows[0].amount, 60000, 0.01);
eq('oh b', OVA.rows[1].amount, 45000, 0.01);
eq('oh c', OVA.rows[2].amount, 15000, 0.01);
eq('oh share b', OVA.rows[1].share, 37.5, 0.01);
const DVS = Calc.dividendSplit({profit:600000, reserve:30000, share1:50, share2:30, share3:20});
eq('div distributable', DVS.distributable, 570000, 0.01);
eq('div p1', DVS.partners[0].amount, 285000, 0.01);
eq('div p2', DVS.partners[1].amount, 171000, 0.01);
eq('div p3', DVS.partners[2].amount, 114000, 0.01);
eq('div reserve capped by profit', Calc.dividendSplit({profit:20000, reserve:50000, share1:100}).distributable, 0, 0.01);

// ---- دفعة 12: تسوية البنك / رأس المال العامل / إيراد مقدم / بيع أصل / عمولة مبيعات
const BRC = Calc.bankReconciliation({statement:250000, deposits:30000, checks:18000, book:261500, fees:500, interest:1000});
eq('bank adj bank', BRC.adjBank, 262000, 0.01);
eq('bank adj book', BRC.adjBook, 262000, 0.01);
eq('bank diff', BRC.diff, 0, 0.01);
eq('bank matched', BRC.matched ? 1 : 0, 1);
eq('bank unmatched diff', Calc.bankReconciliation({statement:100000, book:100000, fees:250}).diff, 250, 0.01);
const WKC = Calc.workingCapital({currentAssets:800000, inventory:300000, currentLiabilities:400000});
eq('wc value', WKC.workingCapital, 400000, 0.01);
eq('wc current ratio', WKC.currentRatio, 2, 0.001);
eq('wc quick ratio', WKC.quickRatio, 1.25, 0.001);
eq('wc inventory share', WKC.inventoryShare, 37.5, 0.01);
const DFR = Calc.deferredRevenue({contract:120000, months:12, elapsed:5});
eq('deferred monthly', DFR.monthly, 10000, 0.01);
eq('deferred earned', DFR.earned, 50000, 0.01);
eq('deferred balance', DFR.deferred, 70000, 0.01);
eq('deferred remaining', DFR.remainingMonths, 7);
eq('deferred elapsed capped', Calc.deferredRevenue({contract:120000, months:12, elapsed:20}).deferred, 0, 0.01);
const ADS = Calc.assetDisposal({cost:500000, accumulated:380000, price:150000});
eq('disposal book value', ADS.bookValue, 120000, 0.01);
eq('disposal gain', ADS.gain, 30000, 0.01);
eq('disposal gain pct', ADS.gainPct, 25, 0.01);
eq('disposal loss', Calc.assetDisposal({cost:500000, accumulated:380000, price:100000}).gain, -20000, 0.01);
eq('disposal accum capped', Calc.assetDisposal({cost:100000, accumulated:150000, price:0}).bookValue, 0, 0.01);
const SCM = Calc.salesCommission({sales:400000, rate:2.5, target:300000, bonus:5000, deductions:1000});
eq('comm commission', SCM.commission, 10000, 0.01);
eq('comm bonus added', SCM.bonus, 5000, 0.01);
eq('comm total', SCM.total, 14000, 0.01);
eq('comm effective pct', SCM.effectivePct, 3.5, 0.01);
eq('comm target missed', Calc.salesCommission({sales:200000, rate:2.5, target:300000, bonus:5000, deductions:0}).total, 5000, 0.01);
eq('comm to target', Calc.salesCommission({sales:200000, rate:2.5, target:300000}).toTarget, 100000, 0.01);

// ---- دفعة 13: مصروفات مستحقة / مقدمة / تكلفة مبيعات / وردية كاشير / سلفة موظف
const ACR = Calc.accruedExpenses({monthly:20000, months:3, paid:35000});
eq('accrued due', ACR.due, 60000, 0.01);
eq('accrued balance', ACR.accrued, 25000, 0.01);
eq('accrued paid pct', ACR.paidPct, 58.333, 0.01);
eq('accrued overpaid', Calc.accruedExpenses({monthly:10000, months:2, paid:25000}).overpaid, 5000, 0.01);
eq('accrued zero when paid', Calc.accruedExpenses({monthly:10000, months:2, paid:25000}).accrued, 0, 0.01);
const PRP = Calc.prepaidExpenses({total:120000, months:12, elapsed:4});
eq('prepaid monthly', PRP.monthly, 10000, 0.01);
eq('prepaid consumed', PRP.consumed, 40000, 0.01);
eq('prepaid remaining', PRP.remaining, 80000, 0.01);
eq('prepaid remaining months', PRP.remainingMonths, 8);
eq('prepaid elapsed capped', Calc.prepaidExpenses({total:120000, months:12, elapsed:20}).remaining, 0, 0.01);
const CGS = Calc.costOfGoodsSold({opening:200000, purchases:600000, closing:250000, sales:800000});
eq('cogs available', CGS.available, 800000, 0.01);
eq('cogs value', CGS.cogs, 550000, 0.01);
eq('cogs gross', CGS.gross, 250000, 0.01);
eq('cogs gross pct', CGS.grossPct, 31.25, 0.01);
const CSH = Calc.cashierShift({opening:2000, cashSales:18500, expenses:1200, payouts:800, counted:18200});
eq('shift expected', CSH.expected, 18500, 0.01);
eq('shift diff', CSH.diff, -300, 0.01);
eq('shift not balanced', CSH.balanced ? 1 : 0, 0);
eq('shift balanced case', Calc.cashierShift({opening:1000, cashSales:5000, expenses:0, payouts:0, counted:6000}).balanced ? 1 : 0, 1);
const EAV = Calc.employeeAdvance({advance:10000, deduction:2000, salary:15000, paidMonths:3});
eq('advance repaid', EAV.repaid, 6000, 0.01);
eq('advance remaining', EAV.remaining, 4000, 0.01);
eq('advance months left', EAV.monthsLeft, 2);
eq('advance net salary', EAV.netSalary, 13000, 0.01);
eq('advance last month partial', Calc.employeeAdvance({advance:5000, deduction:3000, salary:15000, paidMonths:1}).thisMonth, 2000, 0.01);
eq('advance fully paid', Calc.employeeAdvance({advance:4000, deduction:2000, salary:15000, paidMonths:5}).remaining, 0, 0.01);

// ---- دفعة 14: زيادة إيجار / دفعة مورد / تحصيل مشطوب / ربحية فرع / قرض بسماح
const RTE = Calc.rentEscalation({rent:15000, increase:10, years:3});
eq('rent y1 annual', RTE.rows[0].annual, 180000, 0.01);
eq('rent y2 monthly', RTE.rows[1].monthly, 16500, 0.01);
eq('rent y3 annual', RTE.rows[2].annual, 217800, 0.01);
eq('rent total', RTE.total, 595800, 0.01);
eq('rent avg monthly', RTE.averageMonthly, 16550, 0.01);
eq('rent extra vs flat', RTE.extraVsFlat, 55800, 0.01);
const SPA = Calc.supplierAdvance({advance:100000, invoice:60000});
eq('adv applied', SPA.applied, 60000, 0.01);
eq('adv remaining', SPA.remainingAdvance, 40000, 0.01);
eq('adv due', SPA.dueToSupplier, 0, 0.01);
const SPA2 = Calc.supplierAdvance({advance:100000, invoice:250000});
eq('adv2 remaining', SPA2.remainingAdvance, 0, 0.01);
eq('adv2 due', SPA2.dueToSupplier, 150000, 0.01);
const BDR = Calc.badDebtRecovery({debt:50000, recovered:30000});
eq('recovery amount', BDR.recovered, 30000, 0.01);
eq('recovery remaining', BDR.remaining, 20000, 0.01);
eq('recovery pct', BDR.recoveryPct, 60, 0.01);
eq('recovery capped', Calc.badDebtRecovery({debt:20000, recovered:50000}).recovered, 20000, 0.01);
const BPN = Calc.branchPnl({revenue:900000, direct:600000, overhead:150000});
eq('branch gross', BPN.gross, 300000, 0.01);
eq('branch profit', BPN.profit, 150000, 0.01);
eq('branch gross pct', BPN.grossPct, 33.3333, 0.01);
eq('branch profit pct', BPN.profitPct, 16.6667, 0.01);
eq('branch breakeven', BPN.breakEvenRevenue, 450000, 0.5);
const LNG = Calc.loanGrace({amount:500000, rate:18, graceMonths:6, years:5});
eq('grace interest', LNG.graceInterest, 45000, 0.01);
eq('grace principal', LNG.principal, 545000, 0.01);
eq('grace installment', LNG.installment, 13839.42, 0.05);
eq('grace total paid', LNG.totalPaid, 830365.08, 1);
eq('grace total interest', LNG.totalInterest, 285365.08, 1);
eq('grace zero months', Calc.loanGrace({amount:500000, rate:18, graceMonths:0, years:5}).graceInterest, 0, 0.01);


// ---- دفعة 15: حافز تقديم إقرار الضريبة العقارية (من غير جمع الحافزين)
const PTI = Calc.propertyTaxIncentive({annualTax:1200, unitType:'res', underAccount:'yes', marketValue:5000000});
eq('pti base pct res', PTI.basePct, 25, 0.01);
eq('pti base discount', PTI.baseDiscount, 300, 0.01);
eq('pti net after base', PTI.netAfterBase, 900, 0.01);
eq('pti extra announced', PTI.extraAnnounced, 5, 0.01);
eq('pti eligible', PTI.eligibleExemption ? 1 : 0, 1);
eq('pti non base pct', Calc.propertyTaxIncentive({annualTax:1200, unitType:'non', underAccount:'yes', marketValue:100}).basePct, 10, 0.01);
eq('pti non net', Calc.propertyTaxIncentive({annualTax:1200, unitType:'non', underAccount:'no', marketValue:100}).netAfterBase, 1080, 0.01);
eq('pti extra off when no under-account', Calc.propertyTaxIncentive({annualTax:1200, unitType:'res', underAccount:'no', marketValue:100}).extraAnnounced, 0, 0.01);
eq('pti limit inclusive', Calc.propertyTaxIncentive({annualTax:1000, marketValue:8000000}).eligibleExemption ? 1 : 0, 1);
eq('pti above limit', Calc.propertyTaxIncentive({annualTax:1000, marketValue:8000001}).eligibleExemption ? 1 : 0, 0);

// ---- دفعة 16: تكلفة كيلومتر / تسعير توصيل / تارجت محل / استحقاق فاتورة / تكلفة ساعة
const CPK = Calc.costPerKm({km:3000, fuel:6000, maintenance:1500, insurance:800, depreciation:2500, other:700, days:26});
eq('cpk total', CPK.total, 11500, 0.01);
eq('cpk per km', CPK.perKm, 3.8333, 0.001);
eq('cpk per day', CPK.perDay, 442.31, 0.01);
eq('cpk fuel share', CPK.fuelShare, 52.17, 0.01);
const DLP = Calc.deliveryPricing({distance:12, perKm:4, extra:12, margin:25});
eq('delivery cost', DLP.tripCost, 60, 0.01);
eq('delivery price', DLP.price, 75, 0.01);
eq('delivery profit', DLP.profit, 15, 0.01);
eq('delivery profit per km', DLP.profitPerKm, 1.25, 0.01);
const SDT = Calc.shopDailyTarget({rent:15000, salaries:20000, other:5000, days:26, margin:30});
eq('target fixed', SDT.fixed, 40000, 0.01);
eq('target daily cost', SDT.dailyCost, 1538.46, 0.01);
eq('target daily sales', SDT.dailySales, 5128.21, 0.01);
eq('target monthly sales', SDT.monthlySales, 133333.33, 0.5);
const IDD = Calc.invoiceDueDate({date:'2026-12-01', terms:30, today:'2026-12-28'});
eq('due date', IDD.dueDate === '2026-12-31' ? 1 : 0, 1);
eq('due days left', IDD.daysLeft, 3);
eq('due overdue flag', IDD.overdue ? 1 : 0, 0);
eq('due 60 days', Calc.invoiceDueDate({date:'2026-12-01', terms:60, today:'2026-12-28'}).dueDate === '2027-01-30' ? 1 : 0, 1);
eq('due overdue case', Calc.invoiceDueDate({date:'2026-12-01', terms:10, today:'2026-12-28'}).overdue ? 1 : 0, 1);
const CPH = Calc.costPerHour({salary:15000, insurance:2000, workDays:26, hours:8, leaveDays:21});
eq('hour annual cost', CPH.annualCost, 204000, 0.01);
eq('hour productive days', CPH.productiveDays, 291);
eq('hour productive hours', CPH.productiveHours, 2328);
eq('hour cost', CPH.costPerHour, 87.63, 0.01);
eq('hour cost per day', CPH.costPerDay, 701.03, 0.01);

// ---- دفعة 17: سداد مبكر / حد ائتمان / توزيع مكافأة / MRR / تكلفة مخزن
const LES = Calc.loanEarlySettlement({balance:300000, rate:18, months:36, penalty:3});
eq('early installment', LES.installment, 10845.72, 0.05);
eq('early future interest', LES.futureInterest, 90445.87, 1);
eq('early penalty', LES.penalty, 9000, 0.01);
eq('early to pay', LES.toPayNow, 309000, 0.01);
eq('early saved', LES.saved, 81445.87, 1);
const CCL = Calc.customerCreditLimit({monthlySales:80000, collectionDays:45, buffer:10, risk:2});
eq('credit exposure', CCL.exposure, 120000, 0.01);
eq('credit limit', CCL.limit, 132000, 0.01);
eq('credit expected loss', CCL.expectedLoss, 2640, 0.01);
eq('credit 60 days limit', Calc.customerCreditLimit({monthlySales:80000, collectionDays:60, buffer:10, risk:2}).limit, 176000, 0.01);
const BPS = Calc.bonusPoolSplit({pool:60000, w1:50, w2:30, w3:20});
eq('bonus p1', BPS.parts[0].amount, 30000, 0.01);
eq('bonus p2', BPS.parts[1].amount, 18000, 0.01);
eq('bonus p3', BPS.parts[2].amount, 12000, 0.01);
eq('bonus share1', BPS.parts[0].share, 50, 0.01);
eq('bonus uneven', Calc.bonusPoolSplit({pool:60000, w1:40, w2:40, w3:20}).parts[0].amount, 24000, 0.01);
const SMR = Calc.subscriptionMrr({subs:400, price:250, churn:5, added:60});
eq('mrr base', SMR.mrr, 100000, 0.01);
eq('mrr churn loss', SMR.churnLoss, 5000, 0.01);
eq('mrr new', SMR.newMrr, 15000, 0.01);
eq('mrr after', SMR.mrrAfter, 110000, 0.01);
eq('mrr growth', SMR.growthPct, 10, 0.01);
eq('mrr arr', SMR.arr, 1320000, 0.01);
eq('mrr lifetime', SMR.lifetimeMonths, 20, 0.01);
const WCS = Calc.warehouseCost({rent:30000, salaries:20000, utilities:5000, other:5000, units:12000, months:2});
eq('wh total', WCS.total, 60000, 0.01);
eq('wh per unit', WCS.perUnit, 5, 0.01);
eq('wh holding', WCS.holdingCost, 10, 0.01);

// ---- دفعة 18: جمعية / تمويل عقاري / نسبة مئوية
const RSC = Calc.rosca({monthly:2000, members:10, turn:3, rate:20});
eq('rosca pool', RSC.pool, 20000, 0.01);
eq('rosca total pay', RSC.totalPay, 20000, 0.01);
eq('rosca months before', RSC.monthsBefore, 2);
eq('rosca months after', RSC.monthsAfter, 7);
eq('rosca benefit', RSC.benefit, 2333.33, 0.01);
eq('rosca first turn benefit', RSC.firstTurnBenefit, 3000, 0.01);
eq('rosca last turn', Calc.rosca({monthly:2000, members:10, turn:10, rate:20}).benefit, 0, 0.01);
const MGT = Calc.mortgage({price:1500000, down:300000, rate:12, years:20, income:40000});
eq('mortgage principal', MGT.principal, 1200000, 0.01);
eq('mortgage installment', MGT.installment, 13213.03, 0.05);
eq('mortgage total', MGT.totalPaid, 3171128.06, 1);
eq('mortgage interest', MGT.totalInterest, 1971128.06, 1);
eq('mortgage down pct', MGT.downPct, 20, 0.01);
eq('mortgage income share', MGT.incomeShare, 33.03, 0.05);
eq('mortgage affordable', MGT.affordable ? 1 : 0, 1);
eq('mortgage not affordable', Calc.mortgage({price:1500000, down:300000, rate:12, years:20, income:20000}).affordable ? 1 : 0, 0);
const PCT = Calc.percentage({value:250000, pct:15, from:800, to:1000});
eq('pct part', PCT.part, 37500, 0.01);
eq('pct add', PCT.add, 287500, 0.01);
eq('pct sub', PCT.sub, 212500, 0.01);
eq('pct change', PCT.changePct, 25, 0.01);
eq('pct share', PCT.sharePct, 80, 0.01);
eq('pct negative change', Calc.percentage({value:0, pct:0, from:1000, to:800}).changePct, -20, 0.01);

// ---- دفعة 19: تأمينات / ضريبة الفرد
const SIN = Calc.socialInsurance({wage:15000});
eq('ins base', SIN.base, 15000, 0.01);
eq('ins employee', SIN.employee, 1725, 0.01);
eq('ins employer', SIN.employer, 2887.5, 0.01);
eq('ins total', SIN.total, 4612.5, 0.01);
eq('ins capped base', Calc.socialInsurance({wage:25000}).base, 19300, 0.01);
eq('ins capped employee', Calc.socialInsurance({wage:25000}).employee, 2219.5, 0.01);
eq('ins min base', Calc.socialInsurance({wage:1000}).base, 3200, 0.01);
const ITX = Calc.individualTax({monthly:15000});
eq('itax annual', ITX.annualTax, 17610, 0.01);
eq('itax monthly', ITX.monthlyTax, 1467.5, 0.01);
eq('itax taxable', ITX.taxable, 139300, 0.01);
eq('itax effective', ITX.effectiveRate, 9.7833, 0.01);
eq('itax net annual', ITX.annualNet, 141690, 0.01);

// ---- دفعة 21: شطب مخزون / غرامة تأخير / شروط مورد / تكلفة استبدال
const SWO = Calc.stockWriteOff({units:200, unitCost:150, sellPrice:250});
eq('writeoff loss', SWO.loss, 30000, 0.01);
eq('writeoff lost revenue', SWO.lostRevenue, 50000, 0.01);
eq('writeoff lost margin', SWO.lostMargin, 20000, 0.01);
const LIF = Calc.lateInstallmentFee({installment:3000, days:15, dailyPct:0.1});
eq('late fee', LIF.fee, 45, 0.01);
eq('late total', LIF.total, 3045, 0.01);
eq('late fee pct', LIF.feePct, 1.5, 0.01);
eq('late annualized', LIF.annualizedPct, 36.5, 0.01);
const STM = Calc.supplierTerms({invoice:100000, discPct:2, discDays:10, netDays:30});
eq('terms discount', STM.discount, 2000, 0.01);
eq('terms pay now', STM.payNow, 98000, 0.01);
eq('terms extra days', STM.extraDays, 20);
eq('terms annual cost', STM.annualCostPct, 37.2449, 0.01);
const TCO = Calc.turnoverCost({salary:10000, recruit:5000, trainingMonths:2, productivityLoss:50});
eq('turnover training', TCO.trainingCost, 10000, 0.01);
eq('turnover total', TCO.total, 15000, 0.01);
eq('turnover months', TCO.monthsOfSalary, 1.5, 0.01);

console.log(fail === 0 ? '\nALL PASS' : '\n' + fail + ' FAILURES');
process.exit(fail ? 1 : 0);
