/* أدوات مشتركة للصفحات */
(function (root) {
  var UI = {};

  UI.$ = function (id) { return document.getElementById(id); };
  UI.val = function (id) { var e = document.getElementById(id); return e ? e.value : ''; };
  UI.chk = function (id) { var e = document.getElementById(id); return !!(e && e.checked); };
  UI.money = function (v, dp) { return Calc.fmt(v, dp == null ? 2 : dp) + ' ج.م'; };

  UI.setRows = function (el, rows) {
    if (!el) return;
    el.innerHTML = rows.map(function (r) {
      return '<li' + (r.total ? ' class="total"' : '') + '><span class="k">' + r.k +
        '</span><span class="v">' + r.v + '</span></li>';
    }).join('');
  };

  UI.setHTML = function (id, html) {
    var e = UI.$(id);
    if (e) e.innerHTML = html;
  };

  UI.show = function (id, show) {
    var e = UI.$(id);
    if (e) e.hidden = !show;
  };

  UI.wire = function (ids, fn) {
    ids.forEach(function (id) {
      var e = UI.$(id);
      if (!e) return;
      e.addEventListener('input', fn);
      e.addEventListener('change', fn);
    });
  };

  UI.share = function (text) {
    var url = 'https://wa.me/?text=' + encodeURIComponent(text);
    window.open(url, '_blank', 'noopener');
  };

  UI.bindShare = function (build) {
    var b = UI.$('share');
    if (!b) return;
    b.addEventListener('click', function () {
      var t = build();
      if (t) UI.share(t);
    });
  };

  UI.siteUrl = function () {
    return (root.DATA && DATA.siteUrl) ? DATA.siteUrl : '';
  };

  root.UI = UI;
})(typeof window !== 'undefined' ? window : globalThis);
