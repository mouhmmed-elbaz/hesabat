# -*- coding: utf-8 -*-
"""مولّد أدوات أصحاب المتاجر (/tools/). يكتب صفحات HTML مستقلة + فهرس + sw.js.
كل البيانات تجريبية ومكتوبة جوه الصفحة عشان تتغيّر بسهولة."""
import os, json

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, 'tools')
os.makedirs(OUT, exist_ok=True)
BASE = 'https://mouhmmed-elbaz.github.io/hesabat/tools/'

HEAD = '''<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="حاسبات">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:locale" content="ar_EG">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;700;800&display=swap" rel="stylesheet" media="print" onload="this.media='all'">
<noscript><link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;700;800&display=swap" rel="stylesheet"></noscript>
<link rel="stylesheet" href="../assets/style.css">
<link rel="stylesheet" href="tools.css">
<script data-goatcounter="https://elbaz.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>
</head>
<body>
<header class="site-head">
  <div class="wrap">
    <a class="brand" href="../index.html">حاسبات<span>أدوات لأصحاب المتاجر</span></a>
    <nav class="head-nav">
      <a href="index.html">كل الأدوات</a>
      <a href="../index.html">الحاسبات</a>
    </nav>
  </div>
</header>
<main class="wrap">
'''

FOOT = '''
  <section class="related">
    <h2>أدوات تانية</h2>
    <div class="chips">{links}</div>
  </section>
</main>
<footer class="site-foot">
  <div class="wrap">
    <p class="small">أداة مجانية تشتغل في متصفحك بدون تسجيل. البيانات اللي بتكتبها مش بتطلع من جهازك.</p>
    <p class="small"><a href="../index.html">حاسبات مالية</a> · <a href="index.html">كل أدوات المتاجر</a></p>
  </div>
</footer>
<script>
if ('serviceWorker' in navigator) { window.addEventListener('load', function(){ navigator.serviceWorker.register('sw.js').catch(function(){}); }); }
</script>
</body>
</html>
'''

TOOLS = [
 ('compare','مقارنة منتجات','اختر ٣ منتجات من الكتالوج وقارن السعر والمواصفات والضمان في جدول واحد، والأداة بتعلّم الأرخص والأعلى تقييم.'),
 ('finder','مرشّح المنتج المناسب','جاوب ٣ أسئلة عن الاستخدام والميزانية والأولوية، والأداة تقترح أنسب منتج من الكتالوج مع سبب الاختيار.'),
 ('service-cost','حاسبة تكلفة الخدمات','اختار نوع الخدمة والإضافات والكمية، واعرف التقدير المبدئي للتكلفة قبل ما تطلب عرض سعر.'),
 ('materials','حاسبة كمية الخامات','اكتب أبعاد المساحة ونسبة الهدر وتغطية العبوة، واعرف عدد العبوات المطلوبة والتكلفة.'),
 ('subscription-cost','حاسبة تكلفة الاشتراك','حدّد عدد المستخدمين والمدة والمميزات الإضافية، واعرف إجمالي الاشتراك ومتوسط تكلفة المستخدم.'),
 ('sizing','دليل مقاسات تفاعلي','اكتب مقاس صدرك وطولك، والأداة تقولك المقاس المناسب من جدول المقاسات.'),
 ('shipping','حاسبة تكلفة الشحن','اختار المحافظة والوزن وقيمة الطلب، واعرف تكلفة الشحن والإجمالي، والشحن المجاني فوق حد معيّن.'),
 ('tracking','تتبع الطلبات','اكتب رقم الطلب واعرف حالته وآخر تحديث في خط زمني واضح.'),
 ('satisfaction','قياس رضا العملاء','تقييم 1-5 وملاحظة، ولوحة متوسطات وتوزيع بتتخزن في متصفحك.'),
]

def head(t, d, u):
    return HEAD.format(title=t, desc=d, url=u)

def foot(slug):
    links = ''.join('<a class="chip" href="%s.html">%s</a>' % (s, n) for s, n, _ in TOOLS if s != slug)
    links += '<a class="chip" href="index.html">كل الأدوات</a>'
    return FOOT.replace('{links}', links)

def page(slug, title, desc, body):
    return head(title, desc, BASE + slug + '.html') + body + foot(slug)

# ---------------------------------------------------------------- 1) مقارنة منتجات
compare_body = '''  <section class="intro">
    <h1>مقارنة منتجات</h1>
    <p class="lede">اختر ٣ منتجات من الكتالوج وقارن السعر والمواصفات والضمان في جدول واحد. الأداة بتعلّم أرخص منتج وأعلى تقييم، وبتوريك الفرق بينهم بالأرقام.</p>
  </section>
  <section class="card tool">
    <h2>١. اختار ٣ منتجات</h2>
    <p class="small">محدش يقدر يختار أكتر من ٣، عشان المقارنة تفضل واضحة.</p>
    <div id="pick" class="picks"></div>
    <p class="err" id="pickErr" hidden>اختار ٣ منتجات بالظبط.</p>
    <div class="pay-actions"><button class="btn" id="go" type="button">قارن</button></div>
  </section>
  <section class="card tool" id="outCard" hidden>
    <h2>النتيجة</h2>
    <div class="table-scroll"><table class="cmp" id="cmpTable"></table></div>
    <p class="small" id="cmpSum"></p>
  </section>
  <p class="note">بيانات تجريبية — بدّلها ببياناتك. الكتالوج جوه كود الصفحة في متغير <code>CATALOG</code>، عدّل الأسعار والمواصفات من هناك.</p>
<script>
// بيانات تجريبية — بدّلها ببياناتك
var CATALOG = [
  {id:'a1', name:'سماعة لاسلكية أساسية', price:850,  warranty:12, weight:210, battery:8,  rating:4.1, use:['سفر','رياضة']},
  {id:'a2', name:'سماعة لاسلكية متقدمة', price:1450, warranty:24, weight:180, battery:12, rating:4.6, use:['سفر','مكتب']},
  {id:'a3', name:'سماعة بعزل ضجيج',     price:2600, warranty:24, weight:250, battery:20, rating:4.8, use:['سفر','مكتب']},
  {id:'a4', name:'ساعة ذكية رياضية',    price:1900, warranty:12, weight:45,  battery:7,  rating:4.3, use:['رياضة']},
  {id:'a5', name:'سبيكر بلوتوث محمول',  price:700,  warranty:6,  weight:520, battery:10, rating:4.0, use:['سفر']},
  {id:'a6', name:'ميكروفون بودكاست',    price:2200, warranty:18, weight:340, battery:0,  rating:4.5, use:['مكتب']}
];
var picked = [];
var el = document.getElementById('pick');
CATALOG.forEach(function(p){
  var b = document.createElement('button');
  b.type='button'; b.className='pick'; b.setAttribute('data-id', p.id);
  b.innerHTML = '<b>'+p.name+'</b><span>'+p.price+' جنيه</span>';
  b.addEventListener('click', function(){
    var i = picked.indexOf(p.id);
    if (i > -1) { picked.splice(i,1); b.classList.remove('on'); }
    else if (picked.length < 3) { picked.push(p.id); b.classList.add('on'); }
    else { document.getElementById('pickErr').hidden = false; return; }
    document.getElementById('pickErr').hidden = true;
  });
  el.appendChild(b);
});
document.getElementById('go').addEventListener('click', function(){
  if (picked.length !== 3) { document.getElementById('pickErr').hidden = false; return; }
  var ps = picked.map(function(id){ return CATALOG.filter(function(x){ return x.id===id; })[0]; });
  var cheapest = ps.slice().sort(function(a,b){ return a.price-b.price; })[0];
  var best = ps.slice().sort(function(a,b){ return b.rating-a.rating; })[0];
  var rows = [
    ['السعر (جنيه)', function(p){ return p.price.toLocaleString('en-US'); }, cheapest.id],
    ['الضمان (شهور)', function(p){ return p.warranty; }, null],
    ['الوزن (جم)', function(p){ return p.weight; }, ps.slice().sort(function(a,b){ return a.weight-b.weight; })[0].id],
    ['البطارية (ساعة)', function(p){ return p.battery || '—'; }, ps.slice().sort(function(a,b){ return b.battery-a.battery; })[0].id],
    ['التقييم', function(p){ return p.rating.toFixed(1); }, best.id]
  ];
  var h = '<tr><th>المواصفة</th>' + ps.map(function(p){ return '<th>'+p.name+'</th>'; }).join('') + '</tr>';
  rows.forEach(function(r){
    h += '<tr><td>'+r[0]+'</td>' + ps.map(function(p){
      var v = r[1](p);
      return '<td'+(r[2]===p.id?' class="win"':'')+'>'+v+(r[2]===p.id?' <span class="badge">الأفضل</span>':'')+'</td>';
    }).join('') + '</tr>';
  });
  document.getElementById('cmpTable').innerHTML = h;
  var diff = Math.max.apply(null, ps.map(function(p){return p.price;})) - Math.min.apply(null, ps.map(function(p){return p.price;}));
  document.getElementById('cmpSum').textContent = 'فرق السعر بين أرخص وأغلى منتج في المقارنة ' + diff.toLocaleString('en-US') + ' جنيه. أرخص منتج: ' + cheapest.name + '، وأعلى تقييم: ' + best.name + '.';
  document.getElementById('outCard').hidden = false;
  document.getElementById('outCard').scrollIntoView({behavior:'smooth', block:'start'});
});
</script>
'''

# ---------------------------------------------------------------- 2) مرشّح المنتج
finder_body = '''  <section class="intro">
    <h1>مرشّح المنتج المناسب</h1>
    <p class="lede">جاوب ٣ أسئلة عن الاستخدام والميزانية والأولوية، والأداة ترشّح أنسب منتج من الكتالوج وبتقولك ليه، مع بديلين لو الميزانية ضيقة أو الأولوية اتغيرت.</p>
  </section>
  <section class="card tool">
    <div class="inputs-grid">
      <label class="field">الاستخدام الأساسي
        <select id="use"><option value="سفر">سفر وتنقل</option><option value="مكتب">مكتب وشغل</option><option value="رياضة">رياضة</option></select>
      </label>
      <label class="field">الميزانية القصوى (جنيه)
        <input id="budget" type="number" min="100" max="20000" step="50" value="1500" inputmode="numeric">
      </label>
      <label class="field">أهم حاجة عندك
        <select id="pri"><option value="price">أرخص سعر</option><option value="rating">أعلى تقييم</option><option value="warranty">أطول ضمان</option></select>
      </label>
    </div>
    <p class="err" id="err" hidden>اكتب ميزانية من 100 لـ20,000 جنيه.</p>
    <div class="pay-actions"><button class="btn" id="go" type="button">رشّح لي</button></div>
  </section>
  <section class="card tool" id="outCard" hidden>
    <h2>الترشيح</h2>
    <div id="out"></div>
  </section>
  <p class="note">بيانات تجريبية — بدّلها ببياناتك. الكتالوج جوه كود الصفحة في متغير <code>CATALOG</code> ومعايير الترشيح في دالة <code>score</code>.</p>
<script>
// بيانات تجريبية — بدّلها ببياناتك
var CATALOG = [
  {id:'a1', name:'سماعة لاسلكية أساسية', price:850,  warranty:12, rating:4.1, battery:8,  use:['سفر','رياضة']},
  {id:'a2', name:'سماعة لاسلكية متقدمة', price:1450, warranty:24, rating:4.6, battery:12, use:['سفر','مكتب']},
  {id:'a3', name:'سماعة بعزل ضجيج',     price:2600, warranty:24, rating:4.8, battery:20, use:['سفر','مكتب']},
  {id:'a4', name:'ساعة ذكية رياضية',    price:1900, warranty:12, rating:4.3, battery:7,  use:['رياضة']},
  {id:'a5', name:'سبيكر بلوتوث محمول',  price:700,  warranty:6,  rating:4.0, battery:10, use:['سفر']},
  {id:'a6', name:'ميكروفون بودكاست',    price:2200, warranty:18, rating:4.5, battery:0,  use:['مكتب']}
];
function score(p, use, pri){
  var s = 0;
  if (p.use.indexOf(use) > -1) s += 40;
  s += p.rating * 6;
  if (pri === 'price') s += (3000 - p.price) / 100;
  if (pri === 'rating') s += p.rating * 8;
  if (pri === 'warranty') s += p.warranty / 2;
  return s;
}
document.getElementById('go').addEventListener('click', function(){
  var b = parseFloat(document.getElementById('budget').value);
  var use = document.getElementById('use').value, pri = document.getElementById('pri').value;
  if (!(b >= 100 && b <= 20000)) { document.getElementById('err').hidden = false; return; }
  document.getElementById('err').hidden = true;
  var ok = CATALOG.filter(function(p){ return p.price <= b; });
  if (!ok.length) {
    document.getElementById('out').innerHTML = '<p class="warn">مفيش منتج في الكتالوج جوه الميزانية دي. أقل سعر موجود ' + Math.min.apply(null, CATALOG.map(function(p){return p.price;})) + ' جنيه.</p>';
    document.getElementById('outCard').hidden = false; return;
  }
  ok.sort(function(x,y){ return score(y,use,pri) - score(x,use,pri); });
  var top = ok[0], alt = ok.slice(1,3);
  var why = [];
  if (top.use.indexOf(use) > -1) why.push('مناسب للاستخدام اللي اخترته (' + use + ')');
  why.push('سعره ' + top.price.toLocaleString('en-US') + ' جنيه جوه الميزانية');
  why.push('تقييمه ' + top.rating.toFixed(1) + ' من 5 وضمانه ' + top.warranty + ' شهر');
  var h = '<div class="pick-main"><b>' + top.name + '</b><span>' + top.price.toLocaleString('en-US') + ' جنيه</span></div><ul class="why">' + why.map(function(w){return '<li>'+w+'</li>';}).join('') + '</ul>';
  if (alt.length) h += '<h3>بدائل قريبة</h3><ul class="why">' + alt.map(function(p){ return '<li>'+p.name+' — '+p.price.toLocaleString('en-US')+' جنيه، تقييم '+p.rating.toFixed(1)+'</li>'; }).join('') + '</ul>';
  document.getElementById('out').innerHTML = h;
  document.getElementById('outCard').hidden = false;
  document.getElementById('outCard').scrollIntoView({behavior:'smooth', block:'start'});
});
</script>
'''

# ---------------------------------------------------------------- 3) تكلفة الخدمات
service_body = '''  <section class="intro">
    <h1>حاسبة تكلفة الخدمات</h1>
    <p class="lede">اختار نوع الخدمة والكمية والإضافات، واعرف تقدير مبدئي للتكلفة قبل ما تطلب عرض سعر. الأرقام هنا لأسعار إرشادية بتتغير حسب الشغل.</p>
  </section>
  <section class="card tool">
    <div class="inputs-grid">
      <label class="field">نوع الخدمة
        <select id="svc"></select>
      </label>
      <label class="field">الكمية
        <input id="qty" type="number" min="1" max="500" step="1" value="1" inputmode="numeric">
      </label>
      <label class="field">مستوى التنفيذ
        <select id="level">
          <option value="1">أساسي</option>
          <option value="1.35">متوسط (+35٪)</option>
          <option value="1.8">متقدم (+80٪)</option>
        </select>
      </label>
    </div>
    <h3>إضافات</h3>
    <div class="checks" id="addons"></div>
    <p class="err" id="err" hidden>الكمية لازم تكون رقم من 1 لـ500.</p>
    <div class="pay-actions"><button class="btn" id="go" type="button">احسب التقدير</button></div>
  </section>
  <section class="card tool" id="outCard" hidden>
    <h2>التقدير</h2>
    <div id="out"></div>
  </section>
  <p class="note">بيانات تجريبية — بدّلها ببياناتك. أسعار الخدمات والإضافات في <code>SERVICES</code> و<code>ADDONS</code> جوه كود الصفحة.</p>
<script>
// بيانات تجريبية — بدّلها ببياناتك
var SERVICES = {
  logo:   {name:'تصميم لوجو', base:1200, unit:'لوجو'},
  photo:  {name:'تصوير منتجات', base:250, unit:'منتج'},
  video:  {name:'مونتاج فيديو', base:900, unit:'فيديو'},
  ac:     {name:'صيانة تكييف', base:400, unit:'وحدة'},
  clean:  {name:'تنظيف شامل', base:35, unit:'متر مربع'}
};
var ADDONS = [
  {id:'speed', name:'تسليم سريع (48 ساعة)', price:300},
  {id:'rev',   name:'مراجعات إضافية (٢)', price:200},
  {id:'src',   name:'ملفات المصدر', price:400}
];
var svc = document.getElementById('svc');
Object.keys(SERVICES).forEach(function(k){
  var o = document.createElement('option'); o.value = k; o.textContent = SERVICES[k].name; svc.appendChild(o);
});
var ad = document.getElementById('addons');
ADDONS.forEach(function(a){
  var l = document.createElement('label');
  l.innerHTML = '<input type="checkbox" value="'+a.id+'"> '+a.name+' <span class="small">(+'+a.price+' جنيه)</span>';
  ad.appendChild(l);
});
document.getElementById('go').addEventListener('click', function(){
  var q = parseFloat(document.getElementById('qty').value);
  if (!(q >= 1 && q <= 500)) { document.getElementById('err').hidden = false; return; }
  document.getElementById('err').hidden = true;
  var s = SERVICES[svc.value], lvl = parseFloat(document.getElementById('level').value);
  var base = s.base * q * lvl;
  var pickedAdd = [];
  document.querySelectorAll('#addons input:checked').forEach(function(i){
    var a = ADDONS.filter(function(x){return x.id===i.value;})[0]; pickedAdd.push(a);
  });
  var addSum = pickedAdd.reduce(function(t,a){ return t + a.price; }, 0);
  var total = base + addSum;
  var low = Math.round(total * 0.9), high = Math.round(total * 1.15);
  var h = '<table class="cmp"><tr><td>' + s.name + ' × ' + q + ' ' + s.unit + '</td><td>' + Math.round(s.base*q).toLocaleString('en-US') + ' جنيه</td></tr>';
  if (lvl > 1) h += '<tr><td>مستوى التنفيذ (+' + Math.round((lvl-1)*100) + '٪)</td><td>+' + Math.round(s.base*q*(lvl-1)).toLocaleString('en-US') + ' جنيه</td></tr>';
  pickedAdd.forEach(function(a){ h += '<tr><td>' + a.name + '</td><td>+' + a.price.toLocaleString('en-US') + ' جنيه</td></tr>'; });
  h += '<tr class="tot"><td>الإجمالي التقديري</td><td>' + Math.round(total).toLocaleString('en-US') + ' جنيه</td></tr></table>';
  h += '<p class="small">النطاق المتوقع للتسعير: من ' + low.toLocaleString('en-US') + ' لـ' + high.toLocaleString('en-US') + ' جنيه حسب تفاصيل الشغل.</p>';
  document.getElementById('out').innerHTML = h;
  document.getElementById('outCard').hidden = false;
  document.getElementById('outCard').scrollIntoView({behavior:'smooth', block:'start'});
});
</script>
'''

# ---------------------------------------------------------------- 4) كمية الخامات
materials_body = '''  <section class="intro">
    <h1>حاسبة كمية الخامات</h1>
    <p class="lede">اكتب أبعاد المساحة ونسبة الهدر وتغطية العبوة، واعرف عدد العبوات اللي محتاجها والتكلفة. الحساب بيقرّب لأعلى عشان ما تخلصش في نص الشغل.</p>
  </section>
  <section class="card tool">
    <div class="inputs-grid">
      <label class="field">الطول (متر)
        <input id="len" type="number" min="0.1" max="200" step="0.1" value="5" inputmode="decimal">
      </label>
      <label class="field">العرض (متر)
        <input id="wid" type="number" min="0.1" max="200" step="0.1" value="4" inputmode="decimal">
      </label>
      <label class="field">تغطية العبوة (متر مربع)
        <input id="cov" type="number" min="0.5" max="200" step="0.5" value="8" inputmode="decimal">
      </label>
      <label class="field">نسبة الهدر (٪)
        <input id="waste" type="number" min="0" max="40" step="1" value="10" inputmode="numeric">
      </label>
      <label class="field">سعر العبوة (جنيه)
        <input id="price" type="number" min="1" max="100000" step="1" value="450" inputmode="numeric">
      </label>
    </div>
    <p class="err" id="err" hidden>كل الأرقام لازم تكون موجبة، والهدر من 0 لـ40٪.</p>
    <div class="pay-actions"><button class="btn" id="go" type="button">احسب</button></div>
  </section>
  <section class="card tool" id="outCard" hidden>
    <h2>النتيجة</h2>
    <div id="out"></div>
  </section>
  <p class="note">بيانات تجريبية — بدّلها ببياناتك. نسبة الهدر وتغطية العبوة بيختلفوا حسب الخامة (دهان، سيراميك، باركيه)، فغيّر الأرقام على حسب منتجك.</p>
<script>
document.getElementById('go').addEventListener('click', function(){
  var L = parseFloat(document.getElementById('len').value), W = parseFloat(document.getElementById('wid').value);
  var cov = parseFloat(document.getElementById('cov').value), w = parseFloat(document.getElementById('waste').value);
  var price = parseFloat(document.getElementById('price').value);
  var bad = !(L>0) || !(W>0) || !(cov>0) || !(w>=0 && w<=40) || !(price>0);
  if (bad) { document.getElementById('err').hidden = false; return; }
  document.getElementById('err').hidden = true;
  var area = L * W;
  var withWaste = area * (1 + w/100);
  var packs = Math.ceil(withWaste / cov);
  var total = packs * price;
  var h = '<table class="cmp">'
    + '<tr><td>المساحة</td><td>' + area.toFixed(2) + ' م²</td></tr>'
    + '<tr><td>المساحة بعد الهدر ' + w + '٪</td><td>' + withWaste.toFixed(2) + ' م²</td></tr>'
    + '<tr><td>عدد العبوات</td><td>' + packs + ' ' + (packs>=3 && packs<=10 ? 'عبوات' : 'عبوة') + '</td></tr>'
    + '<tr class="tot"><td>التكلفة</td><td>' + total.toLocaleString('en-US') + ' جنيه</td></tr>'
    + '</table>';
  var packsMore = Math.ceil((area*(1+(w+5)/100))/cov);
  h += '<p class="small">كل عبوة بتغطي ' + cov + ' م². لو الهدر بقى ' + (w+5) + '٪ بدل ' + w + '٪ يبقى عدد العبوات ' + packsMore + ' ' + (packsMore>=3 && packsMore<=10 ? 'عبوات' : 'عبوة') + '، والتكلفة ' + (packsMore*price).toLocaleString('en-US') + ' جنيه. المساحات المفتوحة بتاخد هدر أقل، والزوايا والقطاعات بتاخد أكتر.</p>';
  document.getElementById('out').innerHTML = h;
  document.getElementById('outCard').hidden = false;
  document.getElementById('outCard').scrollIntoView({behavior:'smooth', block:'start'});
});
</script>
'''

# ---------------------------------------------------------------- 5) تكلفة الاشتراك
sub_body = '''  <section class="intro">
    <h1>حاسبة تكلفة الاشتراك</h1>
    <p class="lede">حدّد عدد المستخدمين ومدة الاشتراك والمميزات الإضافية، واعرف الإجمالي ومتوسط تكلفة المستخدم في الشهر، عشان تقارن الخطط بسهولة.</p>
  </section>
  <section class="card tool">
    <div class="inputs-grid">
      <label class="field">عدد المستخدمين
        <input id="users" type="number" min="1" max="5000" step="1" value="10" inputmode="numeric">
      </label>
      <label class="field">مدة الاشتراك (شهور)
        <input id="months" type="number" min="1" max="36" step="1" value="12" inputmode="numeric">
      </label>
      <label class="field">سعر المستخدم في الشهر (جنيه)
        <input id="price" type="number" min="1" max="5000" step="1" value="150" inputmode="numeric">
      </label>
      <label class="field">خصم سنوي (٪)
        <input id="disc" type="number" min="0" max="50" step="1" value="15" inputmode="numeric">
      </label>
    </div>
    <h3>مميزات إضافية (سعر لكل مستخدم في الشهر)</h3>
    <div class="checks" id="feats"></div>
    <p class="err" id="err" hidden>راجع الأرقام: المستخدمين من 1 لـ5,000، المدة من 1 لـ36 شهر، والخصم من 0 لـ50٪.</p>
    <div class="pay-actions"><button class="btn" id="go" type="button">احسب</button></div>
  </section>
  <section class="card tool" id="outCard" hidden>
    <h2>النتيجة</h2>
    <div id="out"></div>
  </section>
  <p class="note">بيانات تجريبية — بدّلها ببياناتك. أسعار المميزات في <code>FEATURES</code> جوه كود الصفحة، والخصم بيتطبق على المدة كلها.</p>
<script>
// بيانات تجريبية — بدّلها ببياناتك
var FEATURES = [
  {id:'reports', name:'تقارير متقدمة', price:25},
  {id:'api',     name:'ربط API', price:40},
  {id:'support', name:'دعم أولوية', price:30}
];
var fbox = document.getElementById('feats');
FEATURES.forEach(function(f){
  var l = document.createElement('label');
  l.innerHTML = '<input type="checkbox" value="'+f.id+'"> '+f.name+' <span class="small">(+'+f.price+' جنيه/مستخدم)</span>';
  fbox.appendChild(l);
});
document.getElementById('go').addEventListener('click', function(){
  var u = parseFloat(document.getElementById('users').value), m = parseFloat(document.getElementById('months').value);
  var p = parseFloat(document.getElementById('price').value), d = parseFloat(document.getElementById('disc').value);
  if (!(u>=1 && u<=5000) || !(m>=1 && m<=36) || !(p>0) || !(d>=0 && d<=50)) { document.getElementById('err').hidden = false; return; }
  document.getElementById('err').hidden = true;
  var perUser = p, picked = [];
  document.querySelectorAll('#feats input:checked').forEach(function(i){
    var f = FEATURES.filter(function(x){return x.id===i.value;})[0]; picked.push(f); perUser += f.price;
  });
  var monthly = perUser * u;
  var gross = monthly * m;
  var discAmt = gross * (d/100);
  var net = gross - discAmt;
  var h = '<table class="cmp">'
    + '<tr><td>سعر المستخدم في الشهر</td><td>' + p.toLocaleString('en-US') + ' جنيه</td></tr>';
  picked.forEach(function(f){ h += '<tr><td>' + f.name + '</td><td>+' + f.price.toLocaleString('en-US') + ' جنيه/مستخدم</td></tr>'; });
  h += '<tr><td>إجمالي شهري (' + u + ' مستخدم)</td><td>' + Math.round(monthly).toLocaleString('en-US') + ' جنيه</td></tr>'
    + '<tr><td>الإجمالي قبل الخصم (' + m + ' شهر)</td><td>' + Math.round(gross).toLocaleString('en-US') + ' جنيه</td></tr>'
    + (d>0 ? '<tr><td>الخصم ' + d + '٪</td><td>−' + Math.round(discAmt).toLocaleString('en-US') + ' جنيه</td></tr>' : '')
    + '<tr class="tot"><td>الإجمالي بعد الخصم</td><td>' + Math.round(net).toLocaleString('en-US') + ' جنيه</td></tr>'
    + '</table>';
  h += '<p class="small">متوسط تكلفة المستخدم في الشهر على المدة كلها: ' + (net/(u*m)).toFixed(0) + ' جنيه. لو المدة 12 شهر أو أكتر، الخصم السنوي بيوفر ' + Math.round(discAmt).toLocaleString('en-US') + ' جنيه.</p>';
  document.getElementById('out').innerHTML = h;
  document.getElementById('outCard').hidden = false;
  document.getElementById('outCard').scrollIntoView({behavior:'smooth', block:'start'});
});
</script>
'''

# ---------------------------------------------------------------- 6) دليل مقاسات
sizing_body = '''  <section class="intro">
    <h1>دليل مقاسات تفاعلي</h1>
    <p class="lede">اكتب مقاس صدرك وطولك، والأداة تقولك المقاس المناسب من جدول المقاسات. الجدول هنا لتيشيرتات رجالية، وبيتغيّر بسهولة من كود الصفحة.</p>
  </section>
  <section class="card tool">
    <div class="inputs-grid">
      <label class="field">مقاس الصدر (سم)
        <input id="chest" type="number" min="60" max="160" step="1" value="100" inputmode="numeric">
      </label>
      <label class="field">الطول (سم)
        <input id="height" type="number" min="120" max="220" step="1" value="175" inputmode="numeric">
      </label>
    </div>
    <p class="err" id="err" hidden>اكتب مقاس صدر من 60 لـ160 سم وطول من 120 لـ220 سم.</p>
    <div class="pay-actions"><button class="btn" id="go" type="button">اعرف مقاسي</button></div>
  </section>
  <section class="card tool" id="outCard" hidden>
    <h2>المقاس المناسب</h2>
    <div id="out"></div>
  </section>
  <p class="note">بيانات تجريبية — بدّلها ببياناتك. جدول المقاسات في <code>SIZES</code> جوه كود الصفحة؛ بدّله بجدول منتجك الحقيقي.</p>
<script>
// بيانات تجريبية — بدّلها ببياناتك
var SIZES = [
  {name:'S',  chest:[86,92],  height:[160,172]},
  {name:'M',  chest:[92,98],  height:[168,178]},
  {name:'L',  chest:[98,106], height:[174,182]},
  {name:'XL', chest:[106,114],height:[178,188]},
  {name:'XXL',chest:[114,124],height:[182,195]}
];
document.getElementById('go').addEventListener('click', function(){
  var c = parseFloat(document.getElementById('chest').value), h = parseFloat(document.getElementById('height').value);
  if (!(c>=60 && c<=160) || !(h>=120 && h<=220)) { document.getElementById('err').hidden = false; return; }
  document.getElementById('err').hidden = true;
  var byChest = SIZES.filter(function(x){ return c >= x.chest[0] && c < x.chest[1]; })[0];
  var byHeight = SIZES.filter(function(x){ return h >= x.height[0] && h < x.height[1]; })[0];
  var pick = byChest || SIZES[SIZES.length-1];
  var note = '';
  if (byChest && byHeight && byChest.name !== byHeight.name) note = 'صدرك يميل لمقاس ' + byChest.name + ' وطولك يميل لمقاس ' + byHeight.name + '. لو بتحب مقاس واسع خد ' + (SIZES[SIZES.indexOf(byChest)+1] || byChest).name + '.';
  var h2 = '<div class="pick-main"><b>مقاس ' + pick.name + '</b><span>صدر ' + pick.chest[0] + '–' + pick.chest[1] + ' سم</span></div>';
  if (note) h2 += '<p class="small">' + note + '</p>';
  h2 += '<div class="table-scroll"><table class="cmp"><tr><th>المقاس</th><th>الصدر (سم)</th><th>الطول المناسب (سم)</th></tr>' +
    SIZES.map(function(x){ return '<tr' + (x.name===pick.name?' class="win"':'') + '><td>' + x.name + '</td><td>' + x.chest[0] + '–' + x.chest[1] + '</td><td>' + x.height[0] + '–' + x.height[1] + '</td></tr>'; }).join('') +
    '</table></div>';
  h2 += '<p class="small">قِس الصدر تحت الإبط مباشرة من غير ما تشد الشريط، ولفّه على أوسع نقطة. لو بين مقاسين، خد الأكبر للراحة.</p>';
  document.getElementById('out').innerHTML = h2;
  document.getElementById('outCard').hidden = false;
  document.getElementById('outCard').scrollIntoView({behavior:'smooth', block:'start'});
});
</script>
'''

# ---------------------------------------------------------------- 7) تكلفة الشحن
shipping_body = '''  <section class="intro">
    <h1>حاسبة تكلفة الشحن</h1>
    <p class="lede">اختار المحافظة ووزن الشحنة وقيمة الطلب، واعرف تكلفة الشحن وقيمة الطلب النهائية. الشحن مجاني فوق حد معيّن، والوزن الزيادة بيتحسب بكيلو.</p>
  </section>
  <section class="card tool">
    <div class="inputs-grid">
      <label class="field">المحافظة
        <select id="gov"></select>
      </label>
      <label class="field">وزن الشحنة (كجم)
        <input id="w" type="number" min="0.1" max="50" step="0.1" value="1" inputmode="decimal">
      </label>
      <label class="field">قيمة الطلب (جنيه)
        <input id="total" type="number" min="0" max="100000" step="1" value="900" inputmode="numeric">
      </label>
    </div>
    <p class="err" id="err" hidden>راجع الوزن (من 0.1 لـ50 كجم) وقيمة الطلب.</p>
    <div class="pay-actions"><button class="btn" id="go" type="button">احسب الشحن</button></div>
  </section>
  <section class="card tool" id="outCard" hidden>
    <h2>النتيجة</h2>
    <div id="out"></div>
  </section>
  <p class="note">بيانات تجريبية — بدّلها ببياناتك. أسعار المناطق وحد الشحن المجاني في <code>ZONES</code> و<code>FREE_OVER</code> جوه كود الصفحة.</p>
<script>
// بيانات تجريبية — بدّلها ببياناتك
var ZONES = [
  {name:'القاهرة والجيزة', base:40},
  {name:'الإسكندرية والدلتا', base:50},
  {name:'الوجه القبلي', base:60},
  {name:'الصعيد', base:70},
  {name:'سيناء والبحر الأحمر', base:85}
];
var FREE_OVER = 1500, PER_KG = 15, INCLUDED_KG = 1;
var g = document.getElementById('gov');
ZONES.forEach(function(z,i){ var o=document.createElement('option'); o.value=i; o.textContent=z.name+' — '+z.base+' جنيه'; g.appendChild(o); });
document.getElementById('go').addEventListener('click', function(){
  var w = parseFloat(document.getElementById('w').value), t = parseFloat(document.getElementById('total').value);
  if (!(w>=0.1 && w<=50) || !(t>=0)) { document.getElementById('err').hidden = false; return; }
  document.getElementById('err').hidden = true;
  var z = ZONES[parseInt(g.value,10)];
  var extra = Math.max(0, Math.ceil(w - INCLUDED_KG));
  var ship = z.base + extra * PER_KG;
  var free = t >= FREE_OVER;
  if (free) ship = 0;
  var h = '<table class="cmp">'
    + '<tr><td>المنطقة</td><td>' + z.name + '</td></tr>'
    + '<tr><td>سعر المنطقة (لأول ' + INCLUDED_KG + ' كجم)</td><td>' + z.base + ' جنيه</td></tr>'
    + '<tr><td>كيلو زيادة</td><td>' + extra + ' × ' + PER_KG + ' = ' + (extra*PER_KG) + ' جنيه</td></tr>'
    + '<tr' + (free?'':' class="tot"') + '><td>تكلفة الشحن</td><td>' + (free ? 'مجاني (الطلب فوق ' + FREE_OVER + ' جنيه)' : ship + ' جنيه') + '</td></tr>'
    + '<tr class="tot"><td>الإجمالي اللي يدفعه العميل</td><td>' + (t + ship).toLocaleString('en-US') + ' جنيه</td></tr>'
    + '</table>';
  h += '<p class="small">' + (free ? 'الطلب عدّى حد الشحن المجاني، فالشحن عليك.' : 'فاضل ' + Math.ceil(FREE_OVER - t) + ' جنيه عشان الشحن يبقى مجاني.') + ' الوزن بيقرّب لأعلى كيلو كامل.</p>';
  document.getElementById('out').innerHTML = h;
  document.getElementById('outCard').hidden = false;
  document.getElementById('outCard').scrollIntoView({behavior:'smooth', block:'start'});
});
</script>
'''

# ---------------------------------------------------------------- 8) تتبع طلبات
tracking_body = '''  <section class="intro">
    <h1>تتبع الطلبات</h1>
    <p class="lede">اكتب رقم الطلب واعرف حالته وآخر تحديث. الصفحة دي نموذج شغال ببيانات تجريبية محلية، وتنفع تتوصل بعدين ببيانات متجرك الحقيقية.</p>
  </section>
  <section class="card tool">
    <label class="field">رقم الطلب
      <input id="oid" type="text" inputmode="numeric" placeholder="مثال: 10245" value="10245">
    </label>
    <p class="err" id="err" hidden>مفيش طلب بالرقم ده. جرّب 10245 أو 10246 أو 10247.</p>
    <div class="pay-actions"><button class="btn" id="go" type="button">اعرف حالة الطلب</button></div>
  </section>
  <section class="card tool" id="outCard" hidden>
    <h2>حالة الطلب</h2>
    <div id="out"></div>
  </section>
  <p class="note">بيانات تجريبية — بدّلها ببياناتك. الطلبات في <code>ORDERS</code> جوه كود الصفحة؛ في المتجر الحقيقي بتيجي من نظام الطلبات.</p>
<script>
// بيانات تجريبية — بدّلها ببياناتك
var ORDERS = {
  '10245': {status:'اتشحن', date:'2 يناير 2027', eta:'4 يناير', steps:['تم استلام الطلب','تم التجهيز','اتسلم للشركة','في الطريق إليك'], done:3},
  '10246': {status:'اتسلم', date:'29 ديسمبر 2026', eta:'—', steps:['تم استلام الطلب','تم التجهيز','اتسلم للشركة','اتسلم'], done:4},
  '10247': {status:'قيد التجهيز', date:'2 يناير 2027', eta:'5 يناير', steps:['تم استلام الطلب','تم التجهيز','اتسلم للشركة','في الطريق إليك'], done:2}
};
document.getElementById('go').addEventListener('click', function(){
  var id = (document.getElementById('oid').value || '').trim();
  var o = ORDERS[id];
  if (!o) { document.getElementById('err').hidden = false; document.getElementById('outCard').hidden = true; return; }
  document.getElementById('err').hidden = true;
  var h = '<div class="pick-main"><b>طلب ' + id + '</b><span>' + o.status + '</span></div>';
  h += '<p class="small">آخر تحديث: ' + o.date + (o.eta !== '—' ? ' · التسليم المتوقع: ' + o.eta : '') + '</p>';
  h += '<ol class="why">' + o.steps.map(function(st, i){
    return '<li>' + (i < o.done ? '✔ ' : '○ ') + st + '</li>';
  }).join('') + '</ol>';
  document.getElementById('out').innerHTML = h;
  document.getElementById('outCard').hidden = false;
});
</script>
'''

# ---------------------------------------------------------------- 9) رضا العملاء
satisfaction_body = '''  <section class="intro">
    <h1>قياس رضا العملاء</h1>
    <p class="lede">تقييم من 1 لـ5 مع ملاحظة اختيارية، ولوحة بتوريك المتوسط وعدد التقييمات وتوزيعها. كل حاجة بتتخزن في متصفحك انت بس، ومفيش بيانات بتطلع لأي سيرفر.</p>
  </section>
  <section class="card tool">
    <h2>قيّم تجربتك</h2>
    <div class="chips" id="stars" role="group" aria-label="التقييم"></div>
    <label class="field" style="margin-top:12px">ملاحظة (اختياري)
      <input id="note" type="text" maxlength="140" placeholder="إيه اللي عجبك أو إيه اللي ناقص؟">
    </label>
    <p class="err" id="err" hidden>اختار تقييم من 1 لـ5 الأول.</p>
    <div class="pay-actions"><button class="btn" id="go" type="button">أرسل التقييم</button></div>
  </section>
  <section class="card tool">
    <h2>النتائج</h2>
    <div id="stats"></div>
    <div id="dist"></div>
    <div class="pay-actions"><button class="btn-ghost" id="clear" type="button">مسح كل التقييمات</button></div>
  </section>
  <p class="note">بيانات تجريبية — بدّلها ببياناتك. التقييمات محفوظة في <code>localStorage</code> على الجهاز ده، وتنفع تتوصل بعدين بـGoogle Sheets أو أي API عندك.</p>
<script>
var KEY = 'tools_feedback_v1', rating = 0;
var stars = document.getElementById('stars');
for (var i = 1; i <= 5; i++) {
  (function(v){
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'chip'; b.textContent = v + ' ★';
    b.addEventListener('click', function(){
      rating = v;
      Array.prototype.forEach.call(stars.children, function(c, idx){ c.classList.toggle('on', idx < v); });
    });
    stars.appendChild(b);
  })(i);
}
function load(){ try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch(e) { return []; } }
function save(a){ try { localStorage.setItem(KEY, JSON.stringify(a)); } catch(e) {} }
function render(){
  var a = load();
  if (!a.length) { document.getElementById('stats').innerHTML = '<p class="small">مفيش تقييمات لسه.</p>'; document.getElementById('dist').innerHTML = ''; return; }
  var sum = a.reduce(function(t,x){ return t + x.r; }, 0);
  var avg = sum / a.length;
  var h = '<div class="pick-main"><b>' + avg.toFixed(1) + ' من 5</b><span>' + a.length + ' تقييم</span></div>';
  document.getElementById('stats').innerHTML = h;
  var d = '';
  for (var s = 5; s >= 1; s--) {
    var c = a.filter(function(x){ return x.r === s; }).length;
    var pct = Math.round(c / a.length * 100);
    d += '<div class="small" style="display:flex;align-items:center;gap:8px;margin:4px 0"><span style="width:34px">' + s + ' ★</span><span style="flex:1;background:var(--line);border-radius:6px;height:10px;overflow:hidden"><span style="display:block;height:10px;width:' + pct + '%;background:var(--brand)"></span></span><span style="width:44px;text-align:left">' + c + '</span></div>';
  }
  document.getElementById('dist').innerHTML = d;
}
document.getElementById('go').addEventListener('click', function(){
  if (!rating) { document.getElementById('err').hidden = false; return; }
  document.getElementById('err').hidden = true;
  var a = load();
  a.push({r: rating, note: document.getElementById('note').value.slice(0,140), at: new Date().toISOString().slice(0,16)});
  save(a); rating = 0;
  Array.prototype.forEach.call(stars.children, function(c){ c.classList.remove('on'); });
  document.getElementById('note').value = '';
  render();
});
document.getElementById('clear').addEventListener('click', function(){ save([]); render(); });
render();
</script>
'''

PAGES = {
 'compare': ('مقارنة منتجات — قارن ٣ منتجات في جدول واحد | حاسبات', 'اختر ٣ منتجات من الكتالوج وقارن السعر والمواصفات والضمان والتقييم في جدول واحد. أداة مجانية بالعربي تشتغل في المتصفح بدون تسجيل.', compare_body),
 'finder': ('مرشّح المنتج المناسب — اقتراح من الكتالوج | حاسبات', 'جاوب ٣ أسئلة عن الاستخدام والميزانية والأولوية، والأداة ترشّح أنسب منتج من الكتالوج مع سبب الاختيار وبدائل قريبة.', finder_body),
 'service-cost': ('حاسبة تكلفة الخدمات — تقدير قبل عرض السعر | حاسبات', 'اختار نوع الخدمة والكمية ومستوى التنفيذ والإضافات، واعرف تقدير مبدئي للتكلفة مع النطاق المتوقع قبل ما تطلب عرض سعر.', service_body),
 'materials': ('حاسبة كمية الخامات — عدد العبوات والتكلفة | حاسبات', 'اكتب أبعاد المساحة ونسبة الهدر وتغطية العبوة وسعرها، واعرف عدد العبوات المطلوبة والتكلفة الإجمالية بالتقريب لأعلى.', materials_body),
 'subscription-cost': ('حاسبة تكلفة الاشتراك — إجمالي ومتوسط المستخدم | حاسبات', 'حدّد عدد المستخدمين والمدة وسعر المستخدم والمميزات الإضافية والخصم، واعرف إجمالي الاشتراك ومتوسط تكلفة المستخدم في الشهر.', sub_body),
 'sizing': ('دليل مقاسات تفاعلي — مقاسك من جدول المقاسات | حاسبات', 'اكتب مقاس صدرك وطولك، والأداة تقولك المقاس المناسب من جدول مقاسات واضح، مع نصيحة لو بين مقاسين.', sizing_body),
 'shipping': ('حاسبة تكلفة الشحن — سعر المنطقة والوزن | حاسبات', 'اختار المحافظة ووزن الشحنة وقيمة الطلب، واعرف تكلفة الشحن والإجمالي، والشحن المجاني فوق حد معيّن.', shipping_body),
 'tracking': ('تتبع الطلبات — حالة الطلب خطوة بخطوة | حاسبات', 'اكتب رقم الطلب واعرف حالته وآخر تحديث والتسليم المتوقع في خط زمني واضح. نموذج شغال ببيانات تجريبية.', tracking_body),
 'satisfaction': ('قياس رضا العملاء — تقييم 1-5 ولوحة نتائج | حاسبات', 'قيّم تجربتك من 1 لـ5 مع ملاحظة اختيارية، وشوف المتوسط وعدد التقييمات والتوزيع. البيانات تفضل في متصفحك.', satisfaction_body),
}

for slug, (t, d, body) in PAGES.items():
    open(os.path.join(OUT, slug + '.html'), 'w', encoding='utf-8').write(page(slug, t, d, body))

# ---------------------------------------------------------------- فهرس
SECTIONS = [
 ('بيع وتجربة المنتج', [
   ('compare','مقارنة منتجات','مقارنة ٣ منتجات في جدول', True),
   ('finder','مرشّح المنتج المناسب','٣ أسئلة واقتراح', True),
   ('sizing','دليل مقاسات تفاعلي','قياسات الزائر ← المقاس', True),
   ('customize','تخصيص منتج','اسم ولون ومعاينة وسعر', False),
   ('realestate','بحث عقارات','ميزانية ومساحة وغرف', False),
 ]),
 ('الطلبات والشحن والخدمة', [
   ('shipping','حاسبة تكلفة الشحن','محافظة ووزن ← سعر', True),
   ('tracking','تتبع طلبات','رقم طلب ← حالة', True),
   ('service-cost','حاسبة تكلفة الخدمات','خدمة وإضافات ← تقدير', True),
   ('booking','حجز مواعيد','أوقات متاحة بدون تعارض', False),
   ('quote','طلب عرض سعر متعدد الخطوات','يوصل واتساب جاهز', False),
   ('branches','أقرب فرع','قائمة الفروع بالمسافة', False),
 ]),
 ('التسعير والعمليات والفريق', [
   ('materials','حاسبة كمية الخامات','مساحة ← عبوات وتكلفة', True),
   ('subscription-cost','حاسبة تكلفة الاشتراك','مستخدمين ومدة ← إجمالي', True),
   ('satisfaction','قياس رضا العملاء','١-٥ ولوحة متوسطات', True),
   ('leveltest','اختبار تحديد مستوى','أسئلة متدرجة ← مستوى', False),
 ]),
]
idx = ['  <section class="intro"><h1>أدوات أصحاب المتاجر والشركات</h1>',
       '  <p class="lede">أدوات مجانية تشتغل في المتصفح بدون تسجيل ولا سيرفر. بياناتك تفضل على جهازك، وكل أداة صفحة مستقلة تنفع تحطها في موقعك.</p></section>']
for name, items in SECTIONS:
    idx.append('  <section class="card"><h2>%s</h2><div class="tools-grid">' % name)
    for slug, title, blurb, ready in items:
        if ready:
            idx.append('    <a class="tool-card" href="%s.html"><b>%s</b><span>%s</span><em>افتح الأداة</em></a>' % (slug, title, blurb))
        else:
            idx.append('    <div class="tool-card soon"><b>%s</b><span>%s</span><em>قيد التنفيذ</em></div>' % (title, blurb))
    idx.append('  </div></section>')
idx.append('  <p class="note">الأدوات الشغالة دلوقتي %d من 15. الباقي بيتنفّذ على مراحل، وكل أداة بتتنشر لوحدها أول ما تخلص.</p>' % sum(1 for _, it in SECTIONS for x in it if x[3]))
idx.append('  <section class="related"><h2>الحاسبات المالية</h2><p class="small"><a href="../index.html">كل حاسبات الموقع</a> — قرض، مرتب، ضرائب، تأمينات، ومخزون.</p></section>')

idx_html = HEAD.format(title='أدوات أصحاب المتاجر — ١٥ أداة مجانية | حاسبات',
                       desc='أدوات مجانية لأصحاب المتاجر والشركات: مقارنة منتجات، مرشّح منتج، تكلفة خدمات، كمية خامات، تكلفة اشتراك. تشتغل في المتصفح بدون تسجيل.',
                       url=BASE) + '\n'.join(idx) + '''
</main>
<footer class="site-foot"><div class="wrap">
<p class="small">كل الأدوات ستاتيك بالكامل وتشتغل أوفلاين بعد أول زيارة.</p>
<p class="small"><a href="../index.html">حاسبات مالية</a></p>
</div></footer>
<script>
if ('serviceWorker' in navigator) { window.addEventListener('load', function(){ navigator.serviceWorker.register('sw.js').catch(function(){}); }); }
</script>
</body>
</html>
'''
open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(idx_html)

# ---------------------------------------------------------------- CSS
CSS = '''/* أدوات المتاجر — إضافات فوق assets/style.css */
.picks{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px;margin:12px 0}
.pick{display:flex;flex-direction:column;gap:4px;align-items:flex-start;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px;cursor:pointer;font:inherit;text-align:right;color:inherit}
.pick span{color:var(--muted);font-size:14px}
.pick.on{border-color:var(--brand);box-shadow:0 0 0 2px var(--brand-soft);background:var(--brand-soft)}
table.cmp{width:100%;border-collapse:collapse;font-size:15px}
table.cmp th,table.cmp td{border-bottom:1px solid var(--line);padding:10px 8px;text-align:right;vertical-align:top}
table.cmp th{background:var(--brand-soft);font-weight:700}
table.cmp td.win{background:#f2fbf6;font-weight:700}
table.cmp tr.tot td{font-weight:800;font-size:17px;border-bottom:0}
.badge{display:inline-block;font-size:11px;background:var(--brand);color:#fff;border-radius:999px;padding:2px 8px;margin-inline-start:6px;font-weight:700}
.err{color:#b42318;font-size:14px;margin:8px 0 0}
.warn{background:var(--warn-bg);border:1px solid var(--warn-line);border-radius:12px;padding:12px}
.pick-main{display:flex;justify-content:space-between;align-items:center;gap:10px;background:var(--brand-soft);border-radius:12px;padding:14px;margin-bottom:10px;flex-wrap:wrap}
.pick-main b{font-size:18px}
ul.why{margin:8px 0 16px;padding-inline-start:20px}
ul.why li{margin:6px 0;line-height:1.7}
.tools-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px;margin-top:10px}
.tool-card{display:flex;flex-direction:column;gap:6px;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px;text-decoration:none;color:inherit}
.tool-card b{font-size:16px}
.tool-card span{color:var(--muted);font-size:14px}
.tool-card em{font-style:normal;font-size:13px;color:var(--brand);font-weight:700;margin-top:4px}
.tool-card.soon{opacity:.6}
.tool-card.soon em{color:var(--muted)}
@media(max-width:520px){
  .inputs-grid{grid-template-columns:1fr}
  table.cmp{font-size:14px}
  table.cmp th,table.cmp td{padding:8px 6px}
}
'''
open(os.path.join(OUT, 'tools.css'), 'w', encoding='utf-8').write(CSS)

# ---------------------------------------------------------------- service worker
SW = '''/* كاش بسيط لأدوات المتاجر: أول زيارة تخزّن الصفحات، وبعدها تشتغل أوفلاين */
var CACHE = 'tools-v2';
var FILES = ['./', './index.html', './tools.css', '../assets/style.css',
  './compare.html', './finder.html', './service-cost.html', './materials.html', './subscription-cost.html', './sizing.html', './shipping.html', './tracking.html', './satisfaction.html'];
self.addEventListener('install', function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){ return c.addAll(FILES); }).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){ return k !== CACHE; }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener('fetch', function(e){
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then(function(hit){
    return hit || fetch(e.request).then(function(res){
      var copy = res.clone();
      caches.open(CACHE).then(function(c){ c.put(e.request, copy); });
      return res;
    }).catch(function(){ return caches.match('./index.html'); });
  }));
});
'''
open(os.path.join(OUT, 'sw.js'), 'w', encoding='utf-8').write(SW)
print('wrote tools:', sorted(os.listdir(OUT)))
