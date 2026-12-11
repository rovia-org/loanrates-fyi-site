/* Channel attribution for loanrates.fyi. Inlined into the <head> of every page by tools/build.mjs (gtmHead),
   before Google Analytics, so blog, data, report, static and app pages all share it.

   Rules
   - A visitor who lands with utm_source / utm_medium / utm_campaign (and utm_content / utm_term if present)
     keeps exactly those values on every page they move to in this tab.
   - A visitor who lands with none gets utm_source=org, utm_medium=org, utm_campaign=org.
   - A later visit in a new tab or session starts again: tagged link = its tags, otherwise org.
     The first channel a browser ever came from is kept too (localStorage) and sent with the form.
   - Arriving mid-visit on a link with different tags switches to the new tags (last touch wins).
   - Links to other sites are never changed.

   SEO: the links in the HTML stay clean. Tags are added only to the address bar and at the moment a
   visitor clicks a link, and never for crawlers, so Google only ever sees and indexes clean URLs.
   Canonical tags and the sitemap keep the clean URL.

   Analytics: GA4 is told the clean page address, except on a real tagged landing (so GA records the
   campaign once, from the true landing). Visitors tagged org keep their real source in GA (Google,
   Reddit, direct...). Form submissions get the channel added to the email and a generate_lead event. */
(function (w, d) {
  try {
    var K = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
    var L = w.location, nav = w.navigator || {};
    var bot = !!nav.webdriver || /bot|crawl|spider|slurp|lighthouse|headless|preview|facebookexternalhit|embedly|whatsapp|telegram|skype|pinterest|vkshare|quora link|ia_archiver/i.test(nav.userAgent || '');
    var u = new URL(L.href), got = {}, n = 0, S = null, F = null, cur = null;
    K.forEach(function (k) { var v = (u.searchParams.get(k) || '').trim().slice(0, 100); if (v) { got[k] = v; n++; } });
    try { S = w.sessionStorage; F = w.localStorage; cur = JSON.parse(S.getItem('lr_attr') || 'null'); } catch (e) {}
    var ref = '';
    try { var r = d.referrer ? new URL(d.referrer) : null; if (r && r.host !== L.host) ref = r.host.replace(/^www\./, ''); } catch (e) {}
    var same = cur && cur.p && n && K.every(function (k) { return (got[k] || '') === (cur.p[k] || ''); });
    var fresh = false, now = new Date().toISOString();
    if (n && !same) { cur = { p: got, ref: ref, land: L.pathname, at: now }; fresh = true; }
    else if (!cur || !cur.p) { cur = { p: { utm_source: 'org', utm_medium: 'org', utm_campaign: 'org' }, ref: ref, land: L.pathname, at: now }; fresh = true; }
    var isOrg = cur.p.utm_source === 'org';
    try { S.setItem('lr_attr', JSON.stringify(cur)); if (!F.getItem('lr_first')) F.setItem('lr_first', JSON.stringify(cur)); } catch (e) {}

    var SKIP = /^\/(api|og|ds|js|css|_vercel)\/|\.(pdf|png|jpe?g|gif|svg|webp|avif|ico|xml|txt|json|js|css|webmanifest|zip|mp4|woff2?)$/i;
    function clean(href) { try { var x = new URL(href, L.href); K.forEach(function (k) { x.searchParams.delete(k); }); return x.href; } catch (e) { return href; } }
    function decorate(href) {
      try {
        if (href == null || href === '' || /^(#|mailto:|tel:|sms:|javascript:)/i.test(String(href))) return href;
        var x = new URL(href, L.href);
        if (x.origin !== L.origin || SKIP.test(x.pathname)) return href;
        K.forEach(function (k) { x.searchParams.delete(k); });
        K.forEach(function (k) { if (cur.p[k]) x.searchParams.set(k, cur.p[k]); });
        return x.href;
      } catch (e) { return href; }
    }
    function first() { try { return JSON.parse(F.getItem('lr_first') || 'null'); } catch (e) { return null; } }
    function label(a) { var p = a && a.p || {}; return p.utm_source === 'org' ? 'org (came on their own)' : [p.utm_source || '(no source)', p.utm_medium || '(no medium)', p.utm_campaign || '(no campaign)'].concat(p.utm_content ? [p.utm_content] : [], p.utm_term ? [p.utm_term] : []).join(' / '); }
    function lines() {
      var f = first(), out = ['', '--- Where this person came from ---',
        'Channel (this visit): ' + label(cur),
        'Came from website: ' + (cur.ref || 'none (typed, app or bookmark)'),
        'First page this visit: ' + cur.land + ' at ' + cur.at];
      if (f && f.at !== cur.at) out.push('First ever visit: ' + label(f) + ', from ' + (f.ref || 'no website') + ' on ' + String(f.at).slice(0, 10));
      return out.join('\n');
    }
    function params() { return { lr_source: cur.p.utm_source || '', lr_medium: cur.p.utm_medium || '', lr_campaign: cur.p.utm_campaign || '', lr_referrer: cur.ref || '' }; }
    w.lrAttr = { get: function () { return cur; }, first: first, decorate: decorate, clean: clean, lines: lines, params: params,
      // GA4 sees tags only on a real tagged landing; every other page view gets the clean address.
      gaLoc: (fresh && !isOrg) ? L.href : clean(L.href) };

    if (!bot) {
      // Address bar: show this visit's tags on every page (keeps st, fico and any other query values).
      var want = decorate(L.href);
      if (want !== L.href) try { history.replaceState(history.state, '', want); } catch (e) {}
      // App pages change the address with pushState: carry the tags there too.
      ['pushState', 'replaceState'].forEach(function (m) {
        var o = history[m];
        if (o) history[m] = function (s, t, url) { return o.call(this, s, t, url == null ? url : decorate(String(url))); };
      });
      // Links: add the tags at the moment of the click (normal, middle and ctrl/cmd click), never in the HTML.
      var onClick = function (e) {
        var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
        if (!a || a.hasAttribute('download')) return;
        var raw = a.getAttribute('href') || '', nv = decorate(a.href);
        if (raw.charAt(0) !== '#' && nv !== a.href) a.href = nv;
      };
      d.addEventListener('click', onClick, true);
      d.addEventListener('auxclick', onClick, true);
    }

    // Form submissions: add the channel to the email and record a GA4 lead event.
    var of = w.fetch;
    if (of) w.fetch = function (input, init) {
      try {
        var url = typeof input === 'string' ? input : (input && input.url) || '';
        if (/api\.emailjs\.com\/api\/v1\.0\/email\/send/.test(url) && init && typeof init.body === 'string') {
          var b = JSON.parse(init.body), tp = b.template_params || {};
          if (typeof tp.message === 'string' && /loanrates\.fyi/.test(tp.message) && tp.message.indexOf('Where this person came from') < 0) {
            tp.message += '\n' + lines();
            init = Object.assign({}, init, { body: JSON.stringify(b) });
            var kind = /follow-up/i.test(tp.from_name || '') ? 'follow_up' : 'rate_check';
            var loan = String(tp.from_name || '').replace(/^.*?:\s*/, '');
            var p = of.call(w, input, init);
            p.then(function (res) { if (res && res.ok && typeof w.gtag === 'function') w.gtag('event', 'generate_lead', Object.assign({ form: kind, loan_type: loan }, params())); }, function () {});
            return p;
          }
        }
        if (/script\.google(usercontent)?\.com\/macros\//.test(url) && init && typeof init.body === 'string' && init.body.charAt(0) === '{') {
          var j = JSON.parse(init.body); j.channel = label(cur); j.referrer = cur.ref || '';
          init = Object.assign({}, init, { body: JSON.stringify(j) });
        }
      } catch (e) {}
      return of.call(w, input, init);
    };
  } catch (e) {}
})(window, document);
