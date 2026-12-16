/* Dr. Govind Gourh — site interactions (no dependencies) */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const body = document.body;
  const PREVIEW = body.hasAttribute('data-preview');

  /* toast */
  const toastEl = $('.toast');
  let toastT;
  const toast = (msg) => { if (!toastEl) return; toastEl.textContent = msg; toastEl.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 2600); };

  /* header shadow */
  const hdr = $('.hdr');
  const onScroll = () => hdr && hdr.classList.toggle('scrolled', window.scrollY > 40);
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* drawer */
  const drawer = $('#drawer'); const burger = $('.burger');
  const setDrawer = (open) => {
    if (!drawer) return;
    drawer.classList.toggle('open', open); drawer.setAttribute('aria-hidden', String(!open));
    burger && burger.setAttribute('aria-expanded', String(open));
    body.style.overflow = open ? 'hidden' : '';
    if (open) setTimeout(() => $('.drawer-x', drawer)?.focus(), 50);
  };
  burger?.addEventListener('click', () => setDrawer(true));
  drawer?.addEventListener('click', (e) => { if (e.target === drawer || e.target.closest('.drawer-x') || e.target.closest('a')) setDrawer(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setDrawer(false); });

  /* reveal on scroll */
  const reveal = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); reveal.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }) : null;
  const armReveal = (root = document) => {
    $$('.reveal:not(.in)', root).forEach((el, i) => {
      if (!reveal) { el.classList.add('in'); return; }
      const sib = el.parentElement ? [...el.parentElement.children].indexOf(el) : 0;
      if (!el.style.getPropertyValue('--d')) el.style.transitionDelay = `${Math.min(sib, 6) * 70}ms`;
      reveal.observe(el);
    });
  };
  armReveal();

  /* filter tabs (treatments / blog) */
  $$('.cat-tabs').forEach((tabs) => {
    const grid = tabs.parentElement.querySelector('[data-filter-grid]');
    if (!grid) return;
    tabs.addEventListener('click', (e) => {
      const b = e.target.closest('.cat-tab'); if (!b) return;
      $$('.cat-tab', tabs).forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', String(x === b)); });
      const f = b.dataset.filter;
      [...grid.children].forEach((card) => {
        const show = f === 'all' || card.dataset.cat === f;
        card.classList.toggle('is-hidden', !show);
        if (show) { card.classList.remove('in'); requestAnimationFrame(() => requestAnimationFrame(() => card.classList.add('in'))); }
      });
    });
  });

  /* in-page jumps (TOC, category bar) */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-jump]'); if (!a) return;
    const scope = a.closest('.route') || document;
    const t = scope.querySelector('#' + CSS.escape(a.dataset.jump));
    if (!t) return;
    e.preventDefault();
    t.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  });

  /* TOC active section */
  let tocObs;
  const armToc = (root = document) => {
    tocObs?.disconnect();
    const links = $$('.toc a[data-jump]', root); if (!links.length || !('IntersectionObserver' in window)) return;
    const map = new Map(links.map((l) => [l.dataset.jump, l]));
    tocObs = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { links.forEach((l) => l.classList.remove('on')); map.get(en.target.id)?.classList.add('on'); } });
    }, { rootMargin: '-20% 0px -70% 0px' });
    map.forEach((_, id) => { const s = root.querySelector('#' + CSS.escape(id)); s && tocObs.observe(s); });
  };
  armToc();

  /* WhatsApp forms (home quick form + appointment page) */
  $$('form[data-wa]').forEach((form) => {
    const err = $('.f-err', form); const done = $('.wa-done', form);
    const dateIn = form.elements.date; if (dateIn) dateIn.min = new Date().toISOString().slice(0, 10);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = (n) => (form.elements[n]?.value || '').trim();
      const name = v('name'); const digits = v('phone').replace(/\D/g, '');
      form.elements.name.classList.toggle('bad', !name);
      form.elements.phone.classList.toggle('bad', digits.length < 10);
      if (!name || digits.length < 10) { err.hidden = false; err.textContent = 'Please enter the patient name and a valid 10-digit mobile number.'; (name ? form.elements.phone : form.elements.name).focus(); return; }
      err.hidden = true;
      const slot = form.querySelector('input[name="slot"]:checked')?.value || '';
      const date = v('date') ? new Date(v('date')).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
      const lines = ['*ENT appointment / query*', `Patient: ${name}`, `Mobile: ${v('phone')}`, v('age') && `Age: ${v('age')}`, v('concern') && `Concern: ${v('concern')}`, date && `Preferred date: ${date}`, slot && `Preferred time: ${slot}`, v('msg') && `Details: ${v('msg')}`, '', 'Sent from the website of Dr. Govind Gourh.'].filter((x, i, a) => typeof x === 'string' && (x !== '' || i === a.length - 2));
      const url = `https://wa.me/${form.dataset.wa}?text=${encodeURIComponent(lines.join('\n'))}`;
      $('.wa-open', form).href = url;
      done.hidden = false;
      try { window.open(url, '_blank', 'noopener'); } catch (_) { /* button fallback */ }
    });
    done?.addEventListener('click', (e) => { if (!e.target.closest('a')) done.hidden = true; });
  });

  /* share */
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-share]'); if (!b) return;
    const data = { title: document.title, url: location.href };
    try {
      if (navigator.share && !PREVIEW) { await navigator.share(data); return; }
      await navigator.clipboard.writeText(location.href); toast('Link copied');
    } catch (_) { toast('Copy the link from the address bar'); }
  });

  /* QR landing (/connect/): star rating → review suggestions → copy → open Google → then "Follow" step */
  const rvData = $('#rv-data');
  if (rvData) {
    const D = JSON.parse(rvData.textContent);
    const builder = $('.rv-builder'); const ta = $('.rv-text textarea'); const label = $('.rate-label');
    const S = { stars: 0, lang: 'en', topics: new Set(), good: new Set(), improve: new Set(), seed: 0 };
    const pick = (arr, k = 0) => arr[(S.seed + k) % arr.length];
    const fill = (t) => t.replace(/\{doc\}/g, D.doc).replace(/\{hosp\}/g, D.hosp);
    const shuffle = (arr) => arr.map((v, i) => [((S.seed + 1) * 9301 + i * 49297) % 233280, v]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    const end = () => (S.lang === 'hi' ? '।' : '.');
    const listJoin = (items) => items.length < 2 ? items.join('') : items.slice(0, -1).join(', ') + (S.lang === 'hi' ? ' और ' : ' and ') + items[items.length - 1];

    const compose = () => {
      const L = D[S.lang]; const n = S.stars; const out = [fill(pick(L.open[n]))];
      const topics = D.topics.filter((t) => S.topics.has(t[0])).map((t) => (S.lang === 'hi' ? t[2] : t[1]));
      if (topics.length) out.push(pick(L.topic, 1).replace('{t}', listJoin(topics)));
      if (n >= 3) shuffle(L.good.filter((g) => S.good.has(g[0]))).forEach((g) => out.push(g[1] + end()));
      const imp = L.improve.filter((g) => S.improve.has(g[0])).map((g) => g[1]);
      if (n <= 4 && imp.length) out.push(`${L.improveLead[n]} ${listJoin(imp)}${end()}`);
      out.push(pick(L.close[n], 2));
      ta.value = out.filter(Boolean).join(' ');
    };
    const chip = (key, value, on, text = value) => `<button type="button" class="chip-btn${on ? ' on' : ''}" data-k="${key}" data-v="${value.replace(/"/g, '&quot;')}" aria-pressed="${on}">${text}</button>`;
    const renderChips = () => {
      const L = D[S.lang]; const n = S.stars;
      $('[data-chips="topics"]').innerHTML = D.topics.map((t) => chip('topics', t[0], S.topics.has(t[0]), S.lang === 'hi' ? t[2] : t[0])).join('');
      $('[data-chips="good"]').innerHTML = L.good.map((g) => chip('good', g[0], S.good.has(g[0]))).join('');
      $('[data-chips="improve"]').innerHTML = L.improve.map((g) => chip('improve', g[0], S.improve.has(g[0]))).join('');
      $$('[data-show="good"], [data-chips="good"]').forEach((el) => { el.hidden = n < 3; });
      $$('[data-show="improve"], [data-chips="improve"]').forEach((el) => { el.hidden = n > 4; });
    };
    const setLang = (lang) => {
      // chips are language-specific: map selections across by position
      const map = (key) => { const from = D[S.lang][key], to = D[lang][key]; S[key] = new Set([...S[key]].map((v) => to[from.findIndex((x) => x[0] === v)]?.[0]).filter(Boolean)); };
      if (lang !== S.lang) { map('good'); map('improve'); }
      S.lang = lang;
      $$('[data-lang]').forEach((b) => b.classList.toggle('on', b.dataset.lang === lang));
      $$('[data-t]').forEach((el) => { const [en, hi] = el.dataset.t.split('|'); el.textContent = lang === 'hi' ? hi : en; });
      if (S.stars) { label.textContent = (lang === 'hi' ? D.labelsHi : D.labels)[S.stars]; renderChips(); compose(); }
    };
    $$('[data-star]').forEach((b) => b.addEventListener('click', () => {
      const n = Number(b.dataset.star); const L = D[S.lang];
      S.stars = n; S.seed = Math.floor(Math.random() * 97);
      $$('[data-star]').forEach((x) => { const on = Number(x.dataset.star) <= n; x.classList.toggle('on', on); x.setAttribute('aria-checked', String(Number(x.dataset.star) === n)); });
      label.textContent = (S.lang === 'hi' ? D.labelsHi : D.labels)[n];
      // sensible starting chips: 5★ two highlights · 4★ two highlights · 3★ one + one improvement · 1–2★ none
      const goods = shuffle(L.good.map((g) => g[0]));
      S.good = new Set(n >= 4 ? goods.slice(0, 2) : n === 3 ? goods.slice(0, 1) : []);
      S.improve = new Set(n === 3 ? [L.improve[0][0]] : []);
      renderChips(); compose(); builder.hidden = false;
      if (n <= 2) ta.focus();
    }));
    builder.addEventListener('click', (e) => {
      const c = e.target.closest('.chip-btn'); if (!c) return;
      const set = S[c.dataset.k]; set.has(c.dataset.v) ? set.delete(c.dataset.v) : set.add(c.dataset.v);
      renderChips(); compose();
    });
    $('.rv-shuffle').addEventListener('click', () => { S.seed += 1; compose(); });
    $$('[data-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));

    // copy → open Google
    let opened = false;
    const done = (scroll) => {
      body.classList.add('reviewed');
      try { localStorage.setItem('gg-reviewed', '1'); } catch (_) { /* private mode */ }
      if (scroll) { $('#cx-follow')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); toast(S.lang === 'hi' ? 'धन्यवाद! हेल्थ टिप्स के लिए फ़ॉलो करें।' : 'Thank you! Please follow for health tips.'); }
    };
    try { if (localStorage.getItem('gg-reviewed')) body.classList.add('reviewed'); } catch (_) { /* ignore */ }
    const copyText = async (text) => {
      try { await navigator.clipboard.writeText(text); return true; } catch (_) {
        ta.focus(); ta.select(); try { return document.execCommand('copy'); } catch (__) { return false; }
      }
    };
    $('[data-copy-review]').addEventListener('click', async () => {
      const ok = await copyText(ta.value.trim());
      toast(ok ? (S.lang === 'hi' ? 'रिव्यू कॉपी हो गया — Google पर Paste करें' : 'Review copied — paste it on Google') : (S.lang === 'hi' ? 'टेक्स्ट चुनकर कॉपी करें' : 'Select the text and copy it'));
      opened = true;
      setTimeout(() => { const w = window.open(D.url, '_blank'); if (w) { try { w.opener = null; } catch (_) { /* ignore */ } } else { location.href = D.url; } }, 450);
    });
    $$('a[data-review]').forEach((a) => a.addEventListener('click', () => { opened = true; }));
    const back = () => { if (opened && document.visibilityState === 'visible') { opened = false; done(true); } };
    document.addEventListener('visibilitychange', back);
    window.addEventListener('focus', back);
  }

  /* year */
  $$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

  /* ── single-file preview router (#route) ── */
  if (PREVIEW) {
    const routes = new Map($$('.route').map((r) => [r.dataset.route, r]));
    const navLinks = $$('.nav-a');
    const show = (first) => {
      const key = (location.hash || '#home').slice(1);
      const target = routes.get(key);
      if (!target) return; // plain in-page anchor — ignore
      routes.forEach((r) => { r.hidden = r !== target; });
      document.title = target.dataset.title || document.title;
      body.dataset.route = key;
      navLinks.forEach((a) => {
        const k = a.getAttribute('href').slice(1);
        a.classList.toggle('on', k === key || (k === 'blog' && key.startsWith('blog')) || (k === 'ent-treatments' && /indore$/.test(key)));
      });
      if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
      if (!first) window.scrollTo({ top: 0, behavior: 'auto' });
      armReveal(target); armToc(target);
    };
    window.addEventListener('hashchange', () => show(false));
    show(true);
  }
})();
