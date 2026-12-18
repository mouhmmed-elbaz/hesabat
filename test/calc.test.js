const DATA = require('/downloads/hesabat/assets/data.js');
const Calc = require('/downloads/hesabat/assets/calc.js');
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
eq('salary 8500 insurance', S.insurance, 935);
eq('salary 8500 taxable', S.taxable, 70780);
eq('salary 8500 annual tax', S.annualTax, 3906);
eq('salary 8500 net', S.net, 7239.50);
const S5 = Calc.salary({gross:5000, insured:true});
eq('salary 5000 tax', S5.monthlyTax, 0);
eq('salary 5000 net', S5.net, 4450);
const S20 = Calc.salary({gross:20000, insured:true});
eq('salary 20000 ins wage capped', S20.insWage, 16700);
eq('salary 20000 insurance', S20.insurance, 1837);
eq('salary 20000 net', S20.net, 15718.00, 0.05);
const Sno = Calc.salary({gross:10000, insured:false});
eq('no-insurance 10000 net', Sno.net, 9187.50);
console.log('     no-ins net=' + Sno.net.toFixed(2));

// ---- electricity
const cases = [[50,35],[100,79.5],[101,101*1.06+6],[200,200*1.06+6],[300,200*1.06+100*1.74+11],[350,200*1.06+150*1.74+11],[500,200*1.06+150*1.74+150*2.18+15],[650,200*1.06+150*1.74+300*2.18+15],[651,651*2.35+25],[1000,1000*2.35+25],[1001,1001*2.89+40]];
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

console.log(fail === 0 ? '\nALL PASS' : '\n' + fail + ' FAILURES');
process.exit(fail ? 1 : 0);
