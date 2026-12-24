/* loanrates.fyi static runtime.
   Renders the site's template (holes, <sc-if>, <sc-for>, events) with Preact.
   The build turns <sc-if>/<sc-for> into <template data-sc="if|for"> so the
   HTML parser keeps them inside <table> and <select>. */
(function () {
  var P = window.preact, h = P.h;
  var PAGES = { home: '/', rates: '/rates', tools: '/calculators', check: '/check', blog: '/learn', stories: '/stories' };
  var TITLES = { home: 'loanrates.fyi | Compare US loan rates', rates: 'Loan rates | loanrates.fyi', tools: 'Loan calculators | loanrates.fyi', check: 'Check my rate | loanrates.fyi', blog: 'Borrowing 101 | loanrates.fyi', stories: 'Borrower stories | loanrates.fyi' };
  function pageFromPath(p) {
    p = (p || '/').replace(/\/+$/, '') || '/';
    for (var k in PAGES) if (PAGES[k] === p) return k;
    return null;
  }

  var BOOL = { controls: 1, playsinline: 1, autoplay: 1, muted: 1, loop: 1, required: 1, readonly: 1, multiple: 1, hidden: 1, novalidate: 1, open: 1, autofocus: 1, disabled: 1, checked: 1, selected: 1, defer: 1, async: 1 };
  var WHOLE = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/, ANY = /\{\{\s*([^}]+?)\s*\}\}/g;
  function lit(e) {
    if (e === 'true') return { v: true }; if (e === 'false') return { v: false };
    if (e === 'null') return { v: null }; if (e === 'undefined') return { v: undefined };
    if (/^-?\d+(\.\d+)?$/.test(e)) return { v: Number(e) };
    if (/^(['"]).*\1$/.test(e)) return { v: e.slice(1, -1) };
    return null;
  }
  function look(expr, sc) {
    var l = lit(expr); if (l) return l.v;
    var parts = expr.split('.'), cur;
    for (var s = sc; s; s = s.up) if (s.v && Object.prototype.hasOwnProperty.call(s.v, parts[0])) { cur = s.v[parts[0]]; break; }
    for (var i = 1; i < parts.length && cur != null; i++) cur = cur[parts[i]];
    return cur;
  }
  function str(v) { return v == null || v === false ? '' : String(v); }
  function interp(t, sc) { return t.replace(ANY, function (_, e) { return str(look(e, sc)); }); }
  function attrVal(t, sc) { var m = WHOLE.exec(t); return m ? look(m[1], sc) : (t.indexOf('{{') < 0 ? t : interp(t, sc)); }

  function kids(nodes, sc, out) { for (var i = 0; i < nodes.length; i++) node(nodes[i], sc, out); return out; }
  function node(n, sc, out) {
    if (n.nodeType === 3) { var t = n.nodeValue; out.push(t.indexOf('{{') < 0 ? t : interp(t, sc)); return; }
    if (n.nodeType !== 1) return;
    var tag = n.localName;
    if (tag === 'template' && n.getAttribute('data-sc')) {
      var kind = n.getAttribute('data-sc'), body = n.content.childNodes;
      if (kind === 'if') { if (attrVal(n.getAttribute('value') || '', sc)) kids(body, sc, out); return; }
      var list = attrVal(n.getAttribute('list') || '', sc) || [], as = n.getAttribute('as') || 'item';
      for (var i = 0; i < list.length; i++) { var v = { $index: i }; v[as] = list[i]; kids(body, { v: v, up: sc }, out); }
      return;
    }
    var props = {}, a = n.attributes, type = (n.getAttribute('type') || '').toLowerCase();
    for (var j = 0; j < a.length; j++) {
      var name = a[j].name; if (name.indexOf('hint-') === 0) continue;
      var val = attrVal(a[j].value, sc);
      if (name.slice(0, 2) === 'on' && name.length > 2) {
        if (typeof val !== 'function') continue;
        var ev = name.slice(2).toLowerCase();
        // React's onChange fires on every keystroke for text fields.
        if (ev === 'change' && (tag === 'textarea' || (tag === 'input' && type !== 'checkbox' && type !== 'radio'))) ev = 'input';
        var hv = tag === 'a' ? str(attrVal(n.getAttribute('data-href') || n.getAttribute('href') || '', sc)) : '';
        if (tag === 'a' && ev === 'click' && /^\//.test(hv)) {
          // Real links keep their address for crawlers and new tabs; a plain click stays in the page.
          val = (function (fn) { return function (e) { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return; e.preventDefault(); return fn(e); }; })(val);
        }
        props['on' + ev] = val; continue;
      }
      if (name === 'data-href') { if (val) props.href = val; continue; }
      if (name === 'href' && n.getAttribute('data-href')) continue;
      if (a[j].value === '' && BOOL[name]) { props[name] = true; continue; }
      if (name === 'value' || name === 'checked' || name === 'selected' || name === 'disabled') { props[name] = name === 'value' ? str(val) : !!val; continue; }
      props[name] = val;
    }
    out.push(h.apply(null, [tag, props].concat(kids(n.childNodes, sc, []))));
  }

  // The page template ships once in /js/tpl.js (cached), not inside every page's HTML.
  var TPL = (function () { var t = document.createElement('template'); t.innerHTML = window.__dcTpl; return t.content; })();
  function DCLogic(props) { P.Component.call(this, props); }
  DCLogic.prototype = Object.create(P.Component.prototype);
  DCLogic.prototype.constructor = DCLogic;
  DCLogic.prototype.render = function () {
    var R = window.__lrRoutes;
    if (!this.__routed) {
      this.__routed = true; var self = this;
      var init = R ? R.fromPath(location.pathname) : (pageFromPath(location.pathname) ? { page: pageFromPath(location.pathname) } : null);
      if (init && this.state) Object.assign(this.state, init);
      // Hand-off from the /report calculator: /check/<type>?st=CA&fico=720%E2%80%93779 fills in state and credit score.
      if (this.state && /^\/check\//.test(location.pathname) && location.search) {
        try {
          var q = new URLSearchParams(location.search), pre = { 'mortgage': 'm', 'heloc': 'h', 'auto-loan': 'a', 'personal-loan': 'p', 'student-loan': 's', 'credit-card': 'cc' }[location.pathname.split('/')[2]];
          var v = Object.assign({}, this.state.ckV || {});
          if (/^[A-Z]{2}$/.test(q.get('st') || '')) v.st = q.get('st');
          if (pre && q.get('fico')) v[pre + '_fico'] = q.get('fico');
          this.state.ckV = v;
        } catch (e) {}
      }
      window.addEventListener('popstate', function () {
        var o = R ? R.fromPath(location.pathname) : { page: pageFromPath(location.pathname) || 'home' };
        self.__fromPop = true;
        self.setState(Object.assign({ menu: false, post: null, quiz: null, tool: '', storyOpen: null }, o || { page: 'home' }));
      });
      var tgt = R && R.scrollTarget && this.state ? R.scrollTarget(this.state) : null;
      if (tgt) setTimeout(function () { var el = document.getElementById(tgt); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'start' }); }, 60);
    }
    var st = this.state || {};
    if (R) {
      var want = R.toPath(st);
      if (want !== this.__lastPath) {
        var cur = (location.pathname.replace(/\/+$/, '') || '/');
        if (this.__lastPath !== undefined && !this.__fromPop && cur !== want) history.pushState(null, '', want);
        this.__lastPath = want;
      }
      this.__fromPop = false;
      // The first view keeps the title written in the page's HTML (tools/pages.mjs), which search engines read.
      if (this.__titled) document.title = R.title(st);
      this.__titled = true;
    } else {
      var page = st.page;
      if (page && PAGES[page] && page !== this.__lastPage) {
        if (this.__lastPage !== undefined && pageFromPath(location.pathname) !== page) history.pushState(null, '', PAGES[page]);
        document.title = TITLES[page] || document.title;
        this.__lastPage = page;
      }
    }
    return h(P.Fragment, null, kids(TPL.childNodes, { v: this.renderVals() || {} }, []));
  };
  // Light motion on the built site only (the canvas has no runtime): sections fade up as they scroll in,
  // and the rate figures in "What borrowing costs today" count up once. Skipped for reduced-motion users.
  var FX_OFF = !window.IntersectionObserver || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var fxObs = null;
  // Animates the text node Preact owns (nodeValue), never textContent: replacing the node
  // would leave Preact updating a detached copy, so old rates would linger on other pages.
  function countUp(box) {
    [].forEach.call(box.querySelectorAll('.bench .num.serif'), function (el) {
      var tn = el.firstChild; if (!tn || tn.nodeType !== 3 || el.childNodes.length !== 1) return;
      var m = /^(\d+)\.(\d+)%$/.exec((tn.nodeValue || '').trim()); if (!m) return;
      var end = parseFloat(m[1] + '.' + m[2]), dp = m[2].length, t0 = null, fin = tn.nodeValue, last = null;
      function step(t) { if (t0 === null) t0 = t;
        if (last !== null && tn.nodeValue !== last) return; // Preact changed it: stop
        var k = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - k, 3);
        last = tn.nodeValue = k < 1 ? (end * e).toFixed(dp) + '%' : fin; if (k < 1) requestAnimationFrame(step); }
      requestAnimationFrame(step);
    });
  }
  // Borrowing 101 lesson cards on phones: the deck scrolls sideways (CSS scroll-snap); this
  // keeps the counter, progress bar, arrows and the deck's height in step with the card shown.
  var PHONE = window.matchMedia ? window.matchMedia('(max-width: 760px)') : { matches: false };
  function decks() {
    [].forEach.call(document.querySelectorAll('.ldeck'), function (dk) {
      var ctl = dk.nextElementSibling; if (!ctl || !ctl.classList.contains('ldk-ctl')) return;
      var cards = function () { return [].filter.call(dk.children, function (c) { return c.classList.contains('lcard'); }); };
      var idx = function () { var cs = cards(); if (!cs.length) return 0; var x = dk.scrollLeft, best = 0, bd = 1e9;
        cs.forEach(function (c, i) { var d = Math.abs(c.offsetLeft - dk.offsetLeft - 16 - x); if (d < bd) { bd = d; best = i; } }); return best; };
      var sync = function () {
        if (!PHONE.matches) { dk.style.height = ''; return; }
        var cs = cards(), i = idx(), n = cs.length; if (!n) return;
        var bar = ctl.querySelector('.ldk-bar i'), lab = ctl.querySelector('.ldk-n');
        if (bar) bar.style.width = Math.round((i + 1) / n * 100) + '%';
        if (lab && lab.firstChild == null) lab.appendChild(document.createTextNode(''));
        if (lab) lab.firstChild.nodeValue = (i + 1) + ' / ' + n;
        ctl.querySelector('.ldk-prev').disabled = i === 0; ctl.querySelector('.ldk-next').disabled = i === n - 1;
        dk.style.height = (cs[i].offsetHeight + 18) + 'px';
      };
      var go = function (d) { var cs = cards(), i = Math.max(0, Math.min(cs.length - 1, idx() + d));
        dk.scrollTo({ left: cs[i].offsetLeft - dk.offsetLeft - 16, behavior: FX_OFF ? 'auto' : 'smooth' });
        var top = dk.getBoundingClientRect().top; if (top < 60) window.scrollBy({ top: top - 80, behavior: FX_OFF ? 'auto' : 'smooth' }); };
      if (!dk.__wired) { dk.__wired = true; var t = null;
        dk.addEventListener('scroll', function () { clearTimeout(t); t = setTimeout(function () { var was = dk.__i; sync(); dk.__i = idx(); if (was === dk.__i) return; var top = dk.getBoundingClientRect().top; if (top < 0) window.scrollBy({ top: top - 80, behavior: FX_OFF ? 'auto' : 'smooth' }); }, 90); }, { passive: true });
        if (PHONE.addEventListener) PHONE.addEventListener('change', sync); window.addEventListener('resize', sync); }
      if (!ctl.__wired) { ctl.__wired = true;
        ctl.querySelector('.ldk-prev').addEventListener('click', function () { go(-1); });
        ctl.querySelector('.ldk-next').addEventListener('click', function () { go(1); }); }
      var id = dk.getAttribute('data-lesson'); if (dk.__lesson !== id) { dk.__lesson = id; dk.scrollLeft = 0; }
      sync();
    });
  }
  // Hero: until the visitor touches the question form, its loan type follows the rotating word.
  var HQ_MAP = ['mortgage', 'heloc', 'auto', 'student', 'card'], hqTimer = null;
  function heroSync() {
    if (hqTimer || FX_OFF) return;
    hqTimer = setInterval(function () {
      var rot = document.querySelector('.rot'), form = document.querySelector('form.hq'), sel = document.getElementById('hq-prod');
      if (!rot || !form || !sel || form.__touched) return;
      if (!form.__wired) { form.__wired = true; ['pointerdown', 'focusin', 'keydown'].forEach(function (ev) { form.addEventListener(ev, function () { form.__touched = true; }); }); }
      var sp = rot.children, i = -1; for (var k = 0; k < sp.length; k++) if (parseFloat(getComputedStyle(sp[k]).opacity) > 0.5) i = k;
      if (i < 0 || !HQ_MAP[i] || sel.value === HQ_MAP[i]) return;
      sel.value = HQ_MAP[i]; sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true }));
    }, 400);
  }
  // Hero chat: steps through the questions on its own, like a slideshow. A tap on a question pauses it
  // for a while so the visitor can read, then it carries on. Scrolling past it never stops it.
  var hcTimer = null, hcNext = 0;
  function heroChat() {
    if (hcTimer) return;
    hcNext = Date.now() + 6500;
    hcTimer = setInterval(function () {
      var box = document.querySelector('.hc'); if (!box || document.hidden) return;
      if (!box.__wired) { box.__wired = true;
        box.addEventListener('click', function (e) { if (e.isTrusted) hcNext = Date.now() + 15000; });
        box.addEventListener('focusin', function (e) { if (e.target && e.target.tagName === 'A') hcNext = Date.now() + 15000; }); }
      if (Date.now() < hcNext) return;
      var r = box.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
      var cs = box.querySelectorAll('.hcchip'), i = 0;
      for (var k = 0; k < cs.length; k++) if (cs[k].getAttribute('aria-pressed') === 'true') i = k;
      var nx = cs[(i + 1) % cs.length]; if (!nx) return;
      hcNext = Date.now() + 6500;
      nx.click();
      var row = nx.parentElement; if (row && row.scrollWidth > row.clientWidth) row.scrollTo({ left: Math.max(0, nx.offsetLeft - (row.clientWidth - nx.offsetWidth) / 2), behavior: 'smooth' });
    }, 250);
  }
  var scrollOn = false;
  function fx() {
    if (!scrollOn) { scrollOn = true; var tick = function () { document.documentElement.classList.toggle('lr-down', (window.scrollY || 0) > 560); };
      window.addEventListener('scroll', tick, { passive: true }); tick(); }
    decks(); heroSync(); heroChat();
    if (FX_OFF) return;
    document.documentElement.classList.add('lr-anim');
    if (!fxObs) fxObs = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (!e.isIntersecting) return; e.target.classList.add('in'); fxObs.unobserve(e.target); if (e.target.id === 'map') countUp(e.target); });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    [].forEach.call(document.querySelectorAll('#root section'), function (sec) {
      if (sec.id === 'top' || sec.__fx) return; sec.__fx = true; sec.classList.add('rv'); fxObs.observe(sec);
    });
  }
  DCLogic.prototype.componentDidMount = function () { var self = this; setTimeout(fx, 0); };
  DCLogic.prototype.componentDidUpdate = function () { setTimeout(fx, 0); };
  window.DCLogic = DCLogic;
  window.__dcMount = function (C) { P.render(h(C, {}), document.getElementById('root')); };
})();
