/* يبني صفحات الموقع من src/*.html + src/meta.json
   التشغيل: node build.mjs  */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const meta = JSON.parse(readFileSync(join(root, 'src/meta.json'), 'utf8'));
const site = meta.site;
const pages = meta.pages;
const assetV = 'v' + new Date().toISOString().slice(0, 10).replace(/-/g, '');
let CONTENT = {};
try { CONTENT = JSON.parse(readFileSync(join(root, 'src/content.json'), 'utf8')); } catch (e) { CONTENT = {}; }

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function head(p) {
  const url = site.url ? site.url.replace(/\/$/, '') + '/' + p.slug + '.html' : '';
  const schema = {
    '@context': 'https://schema.org',
    '@type': p.category,
    name: p.title,
    description: p.description,
    inLanguage: 'ar',
    applicationCategory: p.category === 'FinanceApplication' ? 'FinanceApplication' : undefined,
    operatingSystem: p.category === 'FinanceApplication' ? 'Any' : undefined,
    offers: p.category === 'FinanceApplication' ? { '@type': 'Offer', price: '0', priceCurrency: 'EGP' } : undefined,
    isAccessibleForFree: true,
    publisher: { '@type': 'Organization', name: site.name },
    url: url || undefined
  };
  const crumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'حاسبات', item: site.url || undefined },
      { '@type': 'ListItem', position: 2, name: p.nav, item: url || undefined }
    ]
  };
  const clean = (o) => JSON.parse(JSON.stringify(o, (k, v) => (v === undefined ? undefined : v)));
  const c = CONTENT[p.slug] || {};
  const faqSchema = (c.faqs && c.faqs.length) ? {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: c.faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a }
    }))
  } : null;
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.description)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.description)}">
<meta property="og:locale" content="ar_EG">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;700;800&display=swap" rel="stylesheet" media="print" onload="this.media='all'">
<noscript><link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;700;800&display=swap" rel="stylesheet"></noscript>
<link rel="stylesheet" href="assets/style.css?v=${assetV}">
<script data-goatcounter="https://elbaz.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>
<script type="application/ld+json">${JSON.stringify(clean(schema))}</script>
<script type="application/ld+json">${JSON.stringify(clean(crumbs))}</script>
${faqSchema ? `<script type="application/ld+json">${JSON.stringify(clean(faqSchema))}</script>` : ''}
</head>
<body data-page="${p.slug}">
`;
}

function header() {
  return `<header class="site-head">
  <div class="wrap">
    <a class="brand" href="index.html"><i></i>حاسبات</a>
    <nav class="head-nav">
      <a href="loan.html">القرض</a>
      <a href="salary.html">المرتب</a>
      <a href="electricity.html">الكهربا</a>
      <a href="all.html">كل الحاسبات</a>
    </nav>
  </div>
</header>
`;
}

function related(current) {
  const items = pages.filter((x) => x.slug !== current && !x.noChip);
  return `<section class="card related">
    <h2>حاسبات تانية</h2>
    <div class="chips">
      ${items.map((x) => `<a class="chip" href="${x.slug}.html">${x.nav}</a>`).join('\n      ')}
    </div>
  </section>
`;
}

function footer() {
  return `<footer>
    <p>كل الحساب بيحصل في متصفحك، ومفيش أرقام بتتبعت لأي مكان، ومفيش تسجيل ولا كوكيز.</p>
    <p><a href="all.html">كل الحاسبات</a> · <a href="package.html">باكج شيتات الباز (7 ملفات إكسل)</a> · <a href="${subUrl(site.channel)}">قناة احسبها صح</a> · آخر مراجعة: <span class="reviewed"></span></p>
    <p class="foot-sites">مواقع تانية: <a href="https://mohamed-elbaz-accountant.netlify.app/">محمد الباز · محاسب</a> · <a href="https://mouhmmed-elbaz.github.io/hesabat/">حاسبات مالية</a> · <a href="https://mouhmmed-elbaz.github.io/tools/">أدوات مجانية</a> · <a href="https://mouhmmed-elbaz.github.io/library/">مكتبة الباز</a> · <a href="https://mouhmmed-elbaz.github.io/cinema/">سينما الباز</a></p>
  </footer>
`;
}

function subUrl(ch) {
  if (!ch || !/youtube\.com/.test(ch)) return ch;
  if (/[?&]sub_confirmation=/.test(ch)) return ch;
  return ch + (ch.indexOf('?') === -1 ? '?sub_confirmation=1' : '&sub_confirmation=1');
}

function cta(p) {
  const ch = subUrl((p && p.channel) || site.channel);
  const title = (p && p.ctaTitle) || 'الحلقة الكاملة على قناة احسبها صح';
  const sub = (p && p.ctaSub) || 'شرح بالأرقام: القروض، المرتب، الكهربا، والأسعار';
  return `<a class="cta" href="${ch}">
    <span>
      <span class="t">${title}</span><br>
      <span class="s">${sub}</span>
    </span>
    <span class="sub-btn">اشترك في القناة</span>
  </a>
`;
}

function introBlock(slug) {
  const c = CONTENT[slug];
  if (!c || !c.intro) return '';
  return `<section class="card intro-card"><p class="intro">${c.intro}</p></section>\n`;
}

function mistakesBlock(slug) {
  const c = CONTENT[slug];
  if (!c || !c.mistakes || !c.mistakes.length) return '';
  return `<section class="card">
    <h2>أخطاء شائعة في الحساب</h2>
    <ul class="mistakes">
${c.mistakes.map((m) => '      <li>' + m + '</li>').join('\n')}
    </ul>
  </section>
`;
}

function faqBlock(slug) {
  const c = CONTENT[slug];
  if (!c || !c.faqs || !c.faqs.length) return '';
  return `<section class="card faq">
    <h2>أسئلة شائعة</h2>
${c.faqs.map((f) => `    <details class="qa">
      <summary>${f.q}</summary>
      <div class="a">${f.a}</div>
    </details>`).join('\n')}
  </section>
`;
}

function relatedLinks(slug) {
  const c = CONTENT[slug];
  if (!c || !c.related || !c.related.length) return '';
  const byslug = {};
  pages.forEach((x) => { byslug[x.slug] = x; });
  const items = c.related.map((sl) => byslug[sl]).filter(Boolean);
  if (!items.length) return '';
  return `<section class="card related-links">
    <h2>حاسبات قريبة من دي</h2>
    <ul class="near">
${items.map((x) => `      <li><a href="${x.slug}.html">${x.homeTitle}</a> — ${x.homeBlurb}</li>`).join('\n')}
    </ul>
    <p class="tiny" style="margin:10px 0 0"><a href="index.html">ارجع لصفحة البداية</a> تشوف كل الحاسبات.</p>
  </section>
`;
}

for (const p of pages) {
  const src = join(root, 'src', p.slug + '.html');
  if (!existsSync(src)) { console.log('skip (no source):', p.slug); continue; }
  let body = readFileSync(src, 'utf8');
  const intro = introBlock(p.slug);
  if (intro) {
    const m = body.match(/<section class="card">/);
    if (m) body = body.slice(0, m.index) + intro + body.slice(m.index);
  }
  const html = head(p) + header() + '<main class="wrap">\n' + body + mistakesBlock(p.slug) + faqBlock(p.slug) + relatedLinks(p.slug) + related(p.slug) + cta(p) + footer() +
    `</main>
<script src="assets/data.js?v=${assetV}"></script>
<script src="assets/calc.js?v=${assetV}"></script>
<script src="assets/ui.js?v=${assetV}"></script>
<script src="assets/pages.js?v=${assetV}"></script>
</body>
</html>
`;
  writeFileSync(join(root, p.slug + '.html'), html, 'utf8');
  console.log('built:', p.slug + '.html');
}

// صفحة البداية
const home = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>حاسبات مالية بالعربي — قرض، مرتب، كهربا، غاز، زكاة وميراث</title>
<meta name="description" content="حاسبات مجانية بالعربي: قسط القرض، صافي المرتب، فاتورة الكهربا والغاز، التقسيط، الزكاة والميراث. أرقام رسمية بمصادرها، وكل الحساب في متصفحك.">
<meta property="og:title" content="حاسبات مالية بالعربي">
<meta property="og:description" content="حاسبات مجانية بالعربي لأرقامك المهمة: القرض، المرتب، الكهربا، الغاز، التقسيط، الزكاة والميراث.">
<meta property="og:locale" content="ar_EG">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;700;800&display=swap" rel="stylesheet" media="print" onload="this.media='all'">
<noscript><link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;700;800&display=swap" rel="stylesheet"></noscript>
<link rel="stylesheet" href="assets/style.css?v=${assetV}">
<script data-goatcounter="https://elbaz.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>
<script type="application/ld+json">${JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'حاسبات',
  inLanguage: 'ar',
  description: 'حاسبات مالية مجانية بالعربي'
})}</script>
</head>
<body data-page="home">
${header()}
<main class="wrap">

  <h1>احسبها بنفسك</h1>
  <p class="lede">حاسبات مالية بالعربي تحسب لك القرض والمرتب والكهربا والغاز والتقسيط والزكاة والميراث، بأرقام رسمية مكتوب تحت كل واحدة مصدرها وتاريخها.</p>

  <h2 style="margin:22px 0 10px">الأكتر استخدامًا</h2>
  <div class="grid">
${['salary','electricity','loan','eos','installment','vat','zakat','property-tax-annual']
  .map((slug) => pages.find((p) => p.slug === slug))
  .filter(Boolean)
  .map((p) => `    <a class="tool" href="${p.href || p.slug + '.html'}">
      <div class="ico">${p.icon}</div>
      <h3>${p.homeTitle}</h3>
      <p>${p.homeBlurb}</p>
    </a>`).join('\n')}
  </div>

  <div class="grid">
${pages.map((p) => `    <a class="tool" href="${p.href || p.slug + '.html'}">
      <div class="ico">${p.icon}</div>
      <h3>${p.homeTitle}</h3>
      <p>${p.homeBlurb}</p>
    </a>`).join('\n')}
  </div>

  <div class="card" style="margin-top:16px">
    <h2>أدوات لأصحاب المتاجر</h2>
    <p class="small" style="margin:0 0 8px">مقارنة منتجات، مرشّح المنتج المناسب، تكلفة الخدمات، كميات الخامات، وتكلفة الاشتراك. أدوات مجانية تشتغل في المتصفح بدون تسجيل.</p>
    <p class="small" style="margin:0"><a href="tools/index.html">افتح أدوات المتاجر</a></p>
  </div>

  <div class="card" style="margin-top:16px">
    <h2>شيتات إكسل جاهزة</h2>
    <p class="small" style="margin:0">لو بتدير حسابات شركة صغيرة: <a href="package.html">باكج شيتات الباز</a> — 7 ملفات إكسل و37 ورقة جاهزة، بمرتبات وميزانية وأقساط وأرباح متجر.</p>
  </div>

  <div class="card" style="margin-top:16px">
    <h2>الأرقام منين؟</h2>
    <p class="small" style="margin-bottom:8px">كل رقم رسمي في الموقع مكتوب تحته مصدره وتاريخ آخر مراجعة: الضريبة والتأمينات من قانون الضريبة على الدخل والقانون 7 لسنة 2024 وحدود أجر الاشتراك من الهيئة القومية للتأمين الاجتماعي، وأسعار الكهربا من بيان وزارة الكهرباء في أغسطس 2026، والغاز من قرار تسعير المنتجات البترولية في مارس 2026، والنصاب من دار الإفتاء المصرية.</p>
    <p class="tiny" style="margin:0">آخر مراجعة لكل الصفحات: <span class="reviewed"></span></p>
  </div>

  <div class="card">
    <h2>بياناتك</h2>
    <p class="small" style="margin:0">مفيش تسجيل، والأرقام اللي بتكتبها مش بتتبعت لأي سيرفر. بنعدّ الزيارات بعدّاد بسيط من غير كوكيز ومن غير أي بيانات شخصية. اللي بتكتبه بيفضل في متصفحك.</p>
  </div>

${cta()}${footer()}
</main>
<script src="assets/data.js?v=${assetV}"></script>
<script src="assets/ui.js"></script>
<script>document.querySelectorAll('.reviewed').forEach(function (el) { el.textContent = DATA.reviewedAr; });</script>
</body>
</html>
`;
writeFileSync(join(root, 'index.html'), home, 'utf8');
console.log('built: index.html');

// صفحة كل الحاسبات
const all = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>كل الحاسبات — حاسبات مالية بالعربي</title>
<meta name="description" content="قايمة كل الحاسبات المالية في الموقع: القرض، المرتب، الكهربا، الغاز، التقسيط، الزكاة، الميراث، وإيجار مقابل تمليك.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;700;800&display=swap" rel="stylesheet" media="print" onload="this.media='all'">
<noscript><link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;700;800&display=swap" rel="stylesheet"></noscript>
<link rel="stylesheet" href="assets/style.css?v=${assetV}">
<script data-goatcounter="https://elbaz.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>
</head>
<body data-page="all">
${header()}
<main class="wrap">
  <h1>كل الحاسبات</h1>
  <p class="lede">${pages.length} حاسبة + جدول الشرائح. كلها مجانية وبتشتغل في متصفحك.</p>
  <div class="grid">
${pages.map((p) => `    <a class="tool" href="${p.href || p.slug + '.html'}">
      <div class="ico">${p.icon}</div>
      <h3>${p.homeTitle}</h3>
      <p>${p.homeBlurb}</p>
    </a>`).join('\n')}
  </div>
${cta()}${footer()}
</main>
<script src="assets/data.js?v=${assetV}"></script>
<script>document.querySelectorAll('.reviewed').forEach(function (el) { el.textContent = DATA.reviewedAr; });</script>
</body>
</html>
`;
writeFileSync(join(root, 'all.html'), all, 'utf8');
console.log('built: all.html');

// sitemap + robots + .nojekyll
const base = site.url.replace(/\/$/, '');
const today = new Date().toISOString().slice(0, 10);
const TOOL_SLUGS = ['compare','finder','service-cost','materials','subscription-cost','sizing','shipping','tracking','satisfaction'];
const toolUrls = [base + '/tools/'].concat(TOOL_SLUGS.map((t) => base + '/tools/' + t + '.html'));
const urls = [base + '/', base + '/all.html'].concat(pages.map((p) => base + '/' + (p.href || p.slug + '.html'))).concat(toolUrls);
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u}</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>${u === base + '/' ? '1.0' : '0.8'}</priority></url>`).join('\n')}
</urlset>
`;
writeFileSync(join(root, 'sitemap.xml'), sitemap, 'utf8');
writeFileSync(join(root, 'sitemap1.xml'), sitemap, 'utf8');
const sitemapIndex = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap><loc>${base}/sitemap.xml</loc><lastmod>${today}</lastmod></sitemap>
</sitemapindex>
`;
writeFileSync(join(root, 'sitemap-index.xml'), sitemapIndex, 'utf8');
writeFileSync(join(root, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${base}/sitemap.xml\n`, 'utf8');
writeFileSync(join(root, '.nojekyll'), '', 'utf8');
console.log('built: sitemap.xml, robots.txt, .nojekyll');
