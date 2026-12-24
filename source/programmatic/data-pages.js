// Interactions for the /auto-loans, /mortgage-rates and /mortgage-lenders pages.
// Every page works without this file (all content and links are in the HTML); this only adds
// sorting, "show all", search, the state map, tier switching and the "where does your rate fall" check.
(function () {
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var num = function (v) { return parseFloat(String(v).replace(/[^0-9.\-]/g, '')); };
  var usd = function (v) { return '$' + Math.round(v).toLocaleString('en-US'); };
  var pmt = function (r, n, p) { var i = r / 1200; return i ? p * i / (1 - Math.pow(1 + i, -n)) : p / n; };

  // Show the first N rows or items, with a button for the rest.
  function collapse(box) {
    var n = +box.getAttribute('data-collapse');
    var items = box.tagName === 'TABLE' ? $$('tbody tr', box) : $$(':scope > *', box);
    if (items.length <= n + 2) return;
    var open = false, btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'more';
    var set = function () {
      items.forEach(function (el, i) { if (!el.hasAttribute('data-hidden-by-filter')) el.style.display = open || i < n ? '' : 'none'; });
      btn.textContent = open ? 'Show fewer' : 'Show all ' + items.length;
    };
    btn.addEventListener('click', function () { open = !open; set(); });
    box._collapse = { open: function () { open = true; set(); }, reset: function () { open = false; set(); } };
    (box.closest('.card') || box).appendChild(btn); set();
  }
  // Sort a table by clicking its headers. Cells may carry data-v with the raw number.
  function sortable(t) {
    $$('thead th', t).forEach(function (th, ci) {
      if (th.hasAttribute('data-nosort')) return;
      th.setAttribute('role', 'button'); th.tabIndex = 0; th.classList.add('sort');
      var go = function () {
        var dir = th.getAttribute('aria-sort') === 'ascending' ? -1 : 1;
        $$('thead th', t).forEach(function (x) { x.removeAttribute('aria-sort'); });
        th.setAttribute('aria-sort', dir === 1 ? 'ascending' : 'descending');
        var body = t.tBodies[0], rows = $$('tr', body);
        rows.sort(function (a, b) {
          var x = a.cells[ci], y = b.cells[ci];
          var vx = x.getAttribute('data-v'), vy = y.getAttribute('data-v');
          if (vx != null && vy != null) return (num(vx) - num(vy)) * dir;
          return x.textContent.localeCompare(y.textContent) * dir;
        }).forEach(function (r) { body.appendChild(r); });
        if (t._collapse) t._collapse.reset();
      };
      th.addEventListener('click', go);
      th.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
  }
  // Filter rows or items of a target by typed text.
  function filter(inp) {
    var box = document.getElementById(inp.getAttribute('data-filter'));
    if (!box) return;
    var items = box.tagName === 'TABLE' ? $$('tbody tr', box) : $$(':scope > *', box);
    inp.addEventListener('input', function () {
      var q = inp.value.trim().toLowerCase();
      if (box._collapse) { q ? box._collapse.open() : box._collapse.reset(); }
      items.forEach(function (el) {
        var hit = !q || el.textContent.toLowerCase().indexOf(q) >= 0;
        if (hit) { el.removeAttribute('data-hidden-by-filter'); if (q) el.style.display = ''; }
        else { el.setAttribute('data-hidden-by-filter', ''); el.style.display = 'none'; }
      });
      if (!q && box._collapse) box._collapse.reset();
      var more = (box.closest('.card') || box).querySelector('.more'); if (more) more.style.display = q ? 'none' : '';
    });
  }
  // Tile map: tabs recolour by a measure; a tap selects a state and shows its card.
  function tileMap(root) {
    var shades = ['#F3EBD6', '#E5D5AE', '#C8AB64', '#6B7A95', '#26334B'], ink = ['#26334B', '#26334B', '#26334B', '#fff', '#fff'];
    var tiles = $$('.tile', root), tabs = $$('[data-m]', root), card = root.querySelector('.mapcard');
    var meas = JSON.parse(root.getAttribute('data-meas')), cur = 0, sel = null;
    function paint() {
      var m = meas[cur], vals = tiles.map(function (t) { return num(t.getAttribute('data-' + m.k)); }).filter(function (v) { return !isNaN(v); }).sort(function (a, b) { return a - b; });
      var q = [0.2, 0.4, 0.6, 0.8].map(function (p) { return vals[Math.floor(vals.length * p)]; });
      tiles.forEach(function (t) {
        var v = num(t.getAttribute('data-' + m.k)), b = 0; while (b < 4 && v >= q[b]) b++;
        if (m.rev) b = 4 - b;
        t.style.background = isNaN(v) ? '#F4F2EC' : shades[b]; t.style.color = isNaN(v) ? '#B5AFA3' : ink[b];
        t.querySelector('small').textContent = isNaN(v) ? '' : t.getAttribute('data-' + m.k + 's');
      });
      tabs.forEach(function (b, i) { b.setAttribute('aria-pressed', i === cur); });
      var lg = root.querySelector('.legend'); if (lg) lg.innerHTML = '<span>' + (m.rev ? m.hi : m.lo) + '</span>' + shades.map(function (s) { return '<i style="background:' + s + '"></i>'; }).join('') + '<span>' + (m.rev ? m.lo : m.hi) + '</span>';
    }
    function pick(t) {
      sel = t; tiles.forEach(function (x) { x.setAttribute('aria-pressed', x === t); });
      var d = JSON.parse(t.getAttribute('data-card'));
      card.innerHTML = '<div class="eyebrow">' + d.k + '</div><h3 class="serif">' + d.name + '</h3>' + d.rows.map(function (r) { return '<div class="kv"><span>' + r[0] + '</span><b>' + r[1] + '</b></div>'; }).join('') + '<a class="btn-gold" href="' + t.getAttribute('href') + '">' + d.cta + '</a>';
      card.hidden = false;
    }
    tabs.forEach(function (b, i) { b.addEventListener('click', function () { cur = i; paint(); }); });
    tiles.forEach(function (t) { t.addEventListener('click', function (e) { if (sel !== t) { e.preventDefault(); pick(t); } }); });
    paint();
    var first = root.querySelector('.tile[data-start]'); if (first) pick(first);
  }
  // State search: type a name, pick from the matches.
  function stateSearch(box) {
    var inp = box.querySelector('input'), list = box.querySelector('.sugg');
    var all = JSON.parse(box.getAttribute('data-states'));
    function show() {
      var q = inp.value.trim().toLowerCase();
      if (!q) { list.hidden = true; return; }
      var hits = all.filter(function (s) { return s[0].toLowerCase().indexOf(q) === 0 || s[1].toLowerCase() === q; }).concat(all.filter(function (s) { return s[0].toLowerCase().indexOf(q) > 0; })).slice(0, 6);
      list.innerHTML = hits.length ? hits.map(function (s) { return '<a href="' + s[2] + '">' + s[0] + '</a>'; }).join('') : '<span>No match</span>';
      list.hidden = false;
    }
    inp.addEventListener('input', show);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var a = list.querySelector('a'); if (a) location.href = a.href; } });
  }
  // "Where does your rate fall?": percentile from published quantiles, by straight-line interpolation.
  function rateCheck(root) {
    var q = JSON.parse(root.getAttribute('data-q')), lo = +root.getAttribute('data-lo'), hi = +root.getAttribute('data-hi');
    var where = root.getAttribute('data-where'), inp = root.querySelector('input'), out = root.querySelector('.rc-out'), mk = root.querySelector('.rc-you');
    var pts = q.filter(function (p) { return p[1] != null; });
    function pctile(r) {
      if (r <= pts[0][1]) return [0, pts[0][0]];
      if (r >= pts[pts.length - 1][1]) return [pts[pts.length - 1][0], 100];
      for (var i = 1; i < pts.length; i++) if (r <= pts[i][1]) { var a = pts[i - 1], b = pts[i]; var p = a[0] + (r - a[1]) / (b[1] - a[1] || 1) * (b[0] - a[0]); return [p, p]; }
    }
    function upd() {
      var r = num(inp.value);
      if (isNaN(r) || r <= 0 || r > 20) { out.innerHTML = out.getAttribute('data-empty'); mk.hidden = true; return; }
      mk.hidden = false; mk.style.left = Math.max(0, Math.min(100, (r - lo) / (hi - lo) * 100)) + '%';
      var p = pctile(r), cheaper;
      if (p[0] === p[1]) cheaper = Math.round(p[0]);
      var text;
      if (p[1] <= pts[0][0] && p[0] === 0) text = 'Lower than about ' + (100 - pts[0][0]) + '% of ' + where + '. That is a very good rate.';
      else if (p[0] >= pts[pts.length - 1][0] && p[1] === 100) text = 'Higher than about ' + pts[pts.length - 1][0] + '% of ' + where + '. You may be overpaying.';
      else text = cheaper <= 50 ? 'Lower than about ' + (100 - cheaper) + '% of ' + where + '.' : 'Higher than about ' + cheaper + '% of ' + where + '.' + (cheaper >= 70 ? ' You may be overpaying.' : '');
      out.innerHTML = text;
    }
    inp.addEventListener('input', upd); upd();
  }
  // Auto: credit-tier chips switch the numbers in place.
  function tierSwitch(root) {
    var tiers = JSON.parse(root.getAttribute('data-tiers')), chips = $$('[data-t]', root);
    function set(i) {
      var t = tiers[i];
      chips.forEach(function (c, j) { c.setAttribute('aria-pressed', i === j); });
      $$('[data-f]', root).forEach(function (el) { el.innerHTML = t[el.getAttribute('data-f')]; });
      var a = root.querySelector('[data-link]'); if (a) a.href = t.href;
    }
    chips.forEach(function (c, i) { c.addEventListener('click', function (e) { e.preventDefault(); set(i); }); });
  }
  // Auto: your APR vs the tier average.
  function aprCheck(root) {
    var avg = +root.getAttribute('data-avg'), n = +root.getAttribute('data-n');
    var f = function (k) { return root.querySelector('[name=' + k + ']'); }, out = root.querySelector('.ac-out');
    function upd() {
      var r = num(f('apr').value), p = num(f('amt').value), m = num(f('n').value) || n;
      if (isNaN(r) || isNaN(p) || p <= 0) { out.innerHTML = ''; return; }
      var mine = pmt(r, m, p), theirs = pmt(avg, m, p), d = (mine - theirs) * m;
      out.innerHTML = '<div><b>' + usd(mine) + '</b>Your payment</div><div><b>' + usd(mine * m - p) + '</b>Total interest</div><div><b class="' + (d > 0 ? 'bad' : 'good') + '">' + (Math.abs(d) < 1 ? 'Same' : (d > 0 ? '+' : '−') + usd(Math.abs(d))) + '</b>' + (d > 0 ? 'More than' : 'Less than') + ' the tier average over the loan</div>';
    }
    $$('input', root).forEach(function (i) { i.addEventListener('input', upd); }); upd();
  }
  // Card groups switched by tabs.
  function tabGroup(root) {
    var btns = $$('[data-tab]', root), panes = $$('[data-pane]', root);
    btns.forEach(function (b, i) { b.addEventListener('click', function () { btns.forEach(function (x, j) { x.setAttribute('aria-pressed', i === j); }); panes.forEach(function (p, j) { p.hidden = i !== j; }); }); });
  }

  $$('table[data-sort]').forEach(sortable);
  $$('[data-collapse]').forEach(collapse);
  $$('input[data-filter]').forEach(filter);
  $$('[data-map]').forEach(tileMap);
  $$('[data-states]').forEach(stateSearch);
  $$('[data-q]').forEach(rateCheck);
  $$('[data-tiers]').forEach(tierSwitch);
  $$('[data-avg]').forEach(aprCheck);
  $$('[data-tabs]').forEach(tabGroup);

  // Credit union rates: refresh from /api/rates, hide rows the feed has dropped.
  if (document.querySelector('[data-rk]')) {
    fetch('/api/rates').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (!d || !d.rows || !d.rows.some(function (r) { return r[0] === 'Auto'; })) return;
      var by = {}; $$('[data-rk]').forEach(function (e) { (by[e.getAttribute('data-rk')] = by[e.getAttribute('data-rk')] || []).push(e); });
      d.rows.forEach(function (r) {
        if (r[0] !== 'Auto' || !/^\d+(\.\d+)?%$/.test(r[6])) return;
        (by[r[1] + '|' + r[3]] || []).forEach(function (e) { e.querySelector('.r').textContent = r[6]; var c = e.querySelector('.d'); if (c && r[11]) c.textContent = r[11]; e.setAttribute('data-ok', '1'); });
      });
      $$('[data-rk]:not([data-ok])').forEach(function (e) { e.style.display = 'none'; });
    }).catch(function () {});
  }

  // "Mortgage rates today" boxes and a lender's own published mortgage rates: refresh from /api/rates.
  // The page already holds the numbers from the last build, so nothing changes if this fails.
  if (document.querySelector('[data-now],[data-mk]')) {
    fetch('/api/rates').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (!d) return;
      var isPct = function (v) { return /^\d+(\.\d+)?%$/.test(v || ''); }, bench = {};
      (d.bench || []).forEach(function (b) { bench[b[0]] = b; });
      var m30 = bench.m30, m15 = bench.m15;
      if (m30 && m15 && isPct(m30[2]) && isPct(m15[2])) $$('[data-now]').forEach(function (box) {
        var set = function (k, v) { var e = box.querySelector('[data-f="' + k + '"]'); if (e) e.textContent = v; }, amt = num(box.getAttribute('data-amt'));
        set('m30', m30[2]); set('m15', m15[2]);
        set('wk', String(m30[3]).replace('Freddie Mac PMMS, ', ''));
        if (amt > 0) set('pay', usd(pmt(num(m30[2]), 360, amt)));
      });
      (d.rows || []).forEach(function (r) {
        if (r[0] !== 'Mortgage' || !isPct(r[5]) || !isPct(r[6])) return;
        $$('[data-mk]').forEach(function (e) {
          if (e.getAttribute('data-mk') !== r[1] + '|' + r[3]) return;
          e.querySelector('.r').textContent = r[5]; e.querySelector('.a').textContent = r[6]; if (r[11]) e.querySelector('.d').textContent = r[11];
        });
      });
    }).catch(function () {});
  }
})();
