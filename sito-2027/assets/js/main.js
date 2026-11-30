/* =====================================================================
   PARTNER SOLUTION · microinterazioni (vanilla JS, nessuna dipendenza)
   Ogni modulo si attiva solo se la pagina contiene il suo elemento.
   Tutto si spegne con prefers-reduced-motion; senza JS i contenuti restano visibili.
   ===================================================================== */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const wide = () => matchMedia('(min-width: 961px)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const SVG = 'http://www.w3.org/2000/svg';
  const scrollers = [];

  /* ---------- Reveal allo scroll (sfalsato tra fratelli) ---------- */
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  $$('[data-reveal]').forEach((el) => {
    const sibs = [...el.parentElement.children].filter((c) => c.hasAttribute('data-reveal'));
    el.style.setProperty('--i', Math.min(sibs.indexOf(el), 8));
    io.observe(el);
  });

  /* ---------- Header: sfondo, nascondi in discesa, barra di avanzamento ---------- */
  const hd = $('[data-hd]'), bar = $('[data-progress]');
  let lastY = scrollY;
  const onScroll = () => {
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    hd.classList.toggle('is-scrolled', y > 20);
    hd.classList.toggle('is-compact', y > 80); // sempre visibile: si assottiglia scorrendo
    lastY = y;
    bar.style.setProperty('--p', max > 0 ? y / max : 0);
    scrollers.forEach((f) => f());
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => scrollers.forEach((f) => f()));

  /* ---------- Menu mobile ---------- */
  const burger = $('[data-burger]');
  burger.addEventListener('click', () => {
    const open = hd.classList.toggle('is-open');
    burger.setAttribute('aria-expanded', open);
    burger.querySelector('use').setAttribute('href', open ? '#i-close' : '#i-menu');
  });
  $$('.hd__nav a').forEach((a) => a.addEventListener('click', () => { if (hd.classList.contains('is-open')) burger.click(); }));

  /* ---------- Contatori ---------- */
  const fmt = (n) => n.toLocaleString('it-IT', { useGrouping: 'always' });
  const countIo = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    countIo.unobserve(e.target);
    const el = e.target, end = +el.dataset.count, pre = el.dataset.prefix || '';
    if (reduce) { el.textContent = pre + fmt(end); return; }
    const t0 = performance.now(), dur = 1400 + Math.min(end, 3000) / 3;
    const tick = (t) => {
      const k = clamp((t - t0) / dur, 0, 1);
      el.textContent = pre + fmt(Math.round(end * (1 - Math.pow(1 - k, 4))));
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }), { threshold: 0.6 });
  $$('[data-count]').forEach((el) => countIo.observe(el));

  /* ---------- Pannelli "app": righe che compaiono quando entrano in vista ---------- */
  const liveIo = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { setTimeout(() => e.target.classList.add('is-live'), 300); liveIo.unobserve(e.target); }
  }), { threshold: 0.3 });
  $$('.pane--hub, .pane--app').forEach((p) => liveIo.observe(p));

  /* ---------- Hero home: dati che scorrono sui fili ---------- */
  if (!reduce) $$('.hero__wires path').forEach((p, i) => {
    const c = document.createElementNS(SVG, 'circle');
    c.setAttribute('r', 3.5);
    const m = document.createElementNS(SVG, 'animateMotion');
    m.setAttribute('dur', (2.6 + i * 0.5) + 's');
    m.setAttribute('repeatCount', 'indefinite');
    m.setAttribute('path', p.getAttribute('d'));
    if (i % 2) { m.setAttribute('keyPoints', '1;0'); m.setAttribute('keyTimes', '0;1'); m.setAttribute('calcMode', 'linear'); }
    c.appendChild(m);
    p.parentNode.appendChild(c);
  });

  /* ---------- Parallasse dei pannelli e dell'alone nelle intestazioni ---------- */
  if (fine && !reduce) $$('.hero, .phero').forEach((sec) => {
    const panes = $$('.pane', sec), glow = $('.hero__glow', sec);
    const depth = [10, 26, 34, 22, 30];
    sec.addEventListener('pointermove', (e) => {
      const r = sec.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
      panes.forEach((p, i) => {
        p.style.setProperty('--px', (-nx * depth[i % 5]).toFixed(1) + 'px');
        p.style.setProperty('--py', (-ny * depth[i % 5]).toFixed(1) + 'px');
      });
      if (glow) { glow.style.setProperty('--gx', (nx * 80).toFixed(0) + 'px'); glow.style.setProperty('--gy', (ny * 60).toFixed(0) + 'px'); }
    });
    sec.addEventListener('pointerleave', () => panes.forEach((p) => { p.style.setProperty('--px', '0px'); p.style.setProperty('--py', '0px'); }));
  });

  /* ---------- Luce che segue il mouse ---------- */
  $$('.kit, .big, .voice, .card-d, .pane, .steps li, .feat, .pillar, .pcard, .ccard, .ncard, .office, .dept, .acc__item, .tl__item').forEach((el) => {
    el.classList.add('spot');
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--sx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--sy', (e.clientY - r.top) + 'px');
    });
  });

  /* ---------- Inclinazione 3D ---------- */
  if (fine && !reduce) $$('.kit, .pcard, [data-tilt]').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
      el.style.setProperty('--ry', (nx * 8).toFixed(2) + 'deg');
      el.style.setProperty('--rx', (-ny * 8).toFixed(2) + 'deg');
    });
    el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', 0); el.style.setProperty('--ry', 0); });
  });

  /* ---------- Bottoni magnetici ---------- */
  if (fine && !reduce) $$('.btn--y, .btn--lg').forEach((b) => {
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      b.style.setProperty('--mx', ((e.clientX - r.left - r.width / 2) * 0.18).toFixed(1) + 'px');
      b.style.setProperty('--my', ((e.clientY - r.top - r.height / 2) * 0.28).toFixed(1) + 'px');
    });
    b.addEventListener('pointerleave', () => { b.style.setProperty('--mx', '0px'); b.style.setProperty('--my', '0px'); });
  });

  /* ---------- Cursore morbido ---------- */
  const cur = $('[data-cursor]');
  if (fine && !reduce && cur) {
    let tx = -100, ty = -100, x = -100, y = -100;
    addEventListener('pointermove', (e) => { tx = e.clientX; ty = e.clientY; cur.classList.add('is-on'); }, { passive: true });
    document.addEventListener('pointerleave', () => cur.classList.remove('is-on'));
    const loop = () => { x += (tx - x) * 0.2; y += (ty - y) * 0.2; cur.style.transform = `translate(${x}px, ${y}px)`; requestAnimationFrame(loop); };
    loop();
    document.addEventListener('pointerover', (e) => cur.classList.toggle('is-hot', !!e.target.closest('a, button, label, input[type=range], .node, .pane')));
  }

  /* ---------- Orbite dell'ecosistema ---------- */
  $$('[data-orbit]').forEach((orbit) => {
    const mode = orbit.dataset.orbit;
    const spokes = $('[data-spokes]', orbit);
    const nodeEls = $$('.node', orbit);
    const lines = new Map();
    nodeEls.forEach((n) => {
      const a = parseFloat(n.style.getPropertyValue('--a')) * Math.PI / 180;
      const l = document.createElementNS(SVG, 'line');
      l.setAttribute('x1', 300 + Math.cos(a) * 95); l.setAttribute('y1', 300 + Math.sin(a) * 95);
      l.setAttribute('x2', 300 + Math.cos(a) * 188); l.setAttribute('y2', 300 + Math.sin(a) * 188);
      spokes.appendChild(l);
      lines.set(n.dataset.node, l);
    });
    const packet = document.createElementNS(SVG, 'circle');
    packet.setAttribute('r', 4); packet.style.opacity = 0; spokes.appendChild(packet);
    let anim;
    const light = (key) => {
      lines.forEach((l, k) => l.classList.toggle('is-on', k === key));
      if (anim) anim.cancel();
      const l = lines.get(key);
      if (!l || reduce) { packet.style.opacity = 0; return; }
      const [x1, y1, x2, y2] = ['x1', 'y1', 'x2', 'y2'].map((k) => +l.getAttribute(k));
      packet.style.opacity = 1;
      anim = packet.animate([{ transform: `translate(${x1}px, ${y1}px)` }, { transform: `translate(${x2}px, ${y2}px)` }],
        { duration: 1300, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
    };

    if (mode === 'links') { // pagina prodotto: i nodi portano alle schede, hover/focus accende il raggio
      lines.forEach((l) => l.classList.add('is-soft'));
      nodeEls.forEach((n) => { n.addEventListener('pointerenter', () => light(n.dataset.node)); n.addEventListener('focus', () => light(n.dataset.node)); });
      if (nodeEls[0]) light(nodeEls[0].dataset.node);
      return;
    }

    const sec = orbit.closest('section');
    const nodes = $$('[data-node]', orbit);
    const panels = $$('[data-panel]', sec);
    let auto, idx = 0;
    const select = (key, user) => {
      nodes.forEach((n) => { const on = n.dataset.node === key; n.classList.toggle('is-on', on); n.setAttribute('aria-pressed', on); });
      panels.forEach((p) => { const on = p.dataset.panel === key; p.hidden = !on; p.classList.toggle('is-on', on); });
      light(key);
      if (user) { clearInterval(auto); auto = false; }
    };
    nodes.forEach((n) => n.addEventListener('click', () => select(n.dataset.node, true)));
    orbit.addEventListener('keydown', (e) => {
      if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
      const live = nodes.filter((n) => !n.classList.contains('is-dim'));
      const i = live.indexOf(document.activeElement); if (i < 0) return;
      e.preventDefault();
      const nx = live[(i + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1) + live.length) % live.length];
      nx.focus(); select(nx.dataset.node, true);
    });
    const startAuto = () => {
      if (reduce || auto === false || !wide()) return;
      clearInterval(auto);
      auto = setInterval(() => {
        const live = nodes.filter((n) => !n.classList.contains('is-dim'));
        idx = (idx + 1) % live.length; select(live[idx].dataset.node);
      }, 4200);
    };
    new IntersectionObserver(([e]) => { if (e.isIntersecting) startAuto(); else if (auto !== false) clearInterval(auto); }, { threshold: 0.4 }).observe(orbit);
    // pausa mentre l'utente guarda o usa la mappa o la scheda (WCAG 2.2.2)
    const area = orbit.closest('.eco__grid') || orbit;
    const pause = () => { if (auto !== false) clearInterval(auto); };
    const resume = () => { if (auto !== false && !area.matches(':hover') && !area.contains(document.activeElement)) startAuto(); };
    area.addEventListener('pointerenter', pause); area.addEventListener('focusin', pause);
    area.addEventListener('pointerleave', resume); area.addEventListener('focusout', () => setTimeout(resume, 0));
    orbit.stopAuto = () => { clearInterval(auto); auto = false; };
    orbit.select = select;
    select(nodes[0].dataset.node);
  });

  /* ---------- Filtri (chip) ---------- */
  $$('[data-filter]').forEach((group) => {
    const sec = group.closest('section');
    let items = $$('[data-filter-target] > *', sec);
    if (!items.length) items = $$('[data-filter-target] > *'); // Ecosistema: le schede sono nella sezione successiva
    const nodes = $$('.orbit .node', sec);
    const shown = $('[data-shown]', sec);
    const orbit = $('[data-orbit="panels"]', sec);
    const chips = $$('.fchip', group);
    const sep = group.dataset.mode === 'cat' ? '|' : ' ';
    chips.forEach((chip) => chip.addEventListener('click', () => {
      const f = chip.dataset.f;
      chips.forEach((c) => { c.classList.toggle('is-on', c === chip); c.setAttribute('aria-pressed', c === chip); });
      const match = (el) => f === '*' || (el.dataset.aud || '').split(sep).includes(f);
      let n = 0;
      items.forEach((el) => {
        if (match(el)) { n++; el.hidden = false; el.style.setProperty('--d', Math.min(n, 12) * 35 + 'ms'); el.classList.remove('is-pop'); void el.offsetWidth; el.classList.add('is-pop'); }
        else el.hidden = true;
      });
      nodes.forEach((nd) => nd.classList.toggle('is-dim', !match(nd)));
      if (shown) shown.textContent = n;
      if (orbit && f !== '*') {
        const first = nodes.find((nd) => match(nd));
        orbit.stopAuto(); orbit.select(first ? first.dataset.node : $('.orbit__hub', orbit).dataset.node);
      }
    }));
  });

  /* ---------- Schede (versioni) con indicatore che scorre ---------- */
  $$('[data-tabs]').forEach((t) => {
    const tabs = $$('[role=tab]', t), ink = $('.tabs__ink', t);
    const show = (tab, focus, anim = true) => {
      tabs.forEach((x) => {
        const on = x === tab;
        x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1;
        const pn = document.getElementById(x.getAttribute('aria-controls'));
        pn.hidden = !on;
        if (on && anim) { pn.classList.remove('is-pop'); void pn.offsetWidth; pn.classList.add('is-pop'); }
      });
      ink.style.width = tab.offsetWidth + 'px'; ink.style.transform = `translateX(${tab.offsetLeft}px)`;
      if (focus) tab.focus();
    };
    tabs.forEach((x, i) => {
      x.addEventListener('click', () => show(x));
      x.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') show(tabs[(i + 1) % tabs.length], true);
        if (e.key === 'ArrowLeft') show(tabs[(i - 1 + tabs.length) % tabs.length], true);
      });
    });
    const init = () => show(tabs.find((x) => x.getAttribute('aria-selected') === 'true') || tabs[0], false, false);
    init(); addEventListener('resize', init); if (document.fonts) document.fonts.ready.then(init);
  });

  /* ---------- Fisarmonica (servizi Exacta) ---------- */
  $$('[data-acc] .acc__item').forEach((item) => {
    const b = $('button', item), pn = $('.acc__panel', item);
    const set = (open) => { item.classList.toggle('is-open', open); b.setAttribute('aria-expanded', open); pn.inert = !open; };
    set(item.classList.contains('is-open'));
    b.addEventListener('click', () => set(!item.classList.contains('is-open')));
  });

  /* ---------- Cursore costi (Exacta, illustrativo) ---------- */
  const cost = $('[data-cost]');
  if (cost) {
    const inp = $('[data-cost-in]', cost), out = $('[data-cost-out]', cost), barV = $('[data-cost-bar]', cost);
    const upd = () => {
      const v = +inp.value, k = (v - 20) / 380;
      out.textContent = v;
      barV.style.setProperty('--h', (0.12 + k * 0.66).toFixed(3));
      inp.style.setProperty('--v', (k * 100).toFixed(1) + '%');
    };
    inp.addEventListener('input', upd); upd();
  }

  /* ---------- Binari guidati dallo scroll (flusso pratica, metodo Exacta) ---------- */
  $$('[data-steps]').forEach((wrap) => {
    const items = $$('.steps li', wrap);
    scrollers.push(() => {
      const r = wrap.getBoundingClientRect();
      const p = clamp((innerHeight * 0.82 - r.top) / (innerHeight * 0.55), 0, 1);
      wrap.style.setProperty('--p', p.toFixed(3));
      items.forEach((li, i) => li.classList.toggle('is-lit', p >= i / items.length + 0.02 || (reduce && r.top < innerHeight)));
    });
  });

  /* ---------- Storia orizzontale guidata dallo scroll (Chi siamo) ---------- */
  const tl = $('[data-tl]');
  if (tl) {
    const track = $('[data-tl-track]', tl);
    const items = $$('.tl__item', tl);
    let extra = 0;
    const sizes = () => {
      if (!wide() || reduce) { tl.style.height = ''; tl.classList.remove('is-pinned'); track.style.transform = ''; extra = 0; return; }
      tl.classList.add('is-pinned');
      extra = Math.max(0, track.scrollWidth - track.clientWidth);
      tl.style.height = (innerHeight + extra) + 'px';
    };
    const upd = () => {
      if (!tl.classList.contains('is-pinned')) { items.forEach((it) => it.classList.add('is-lit')); return; }
      const r = tl.getBoundingClientRect();
      const p = clamp(-r.top / Math.max(1, tl.offsetHeight - innerHeight), 0, 1);
      track.style.transform = `translateX(${(-extra * p).toFixed(1)}px)`;
      tl.style.setProperty('--p', p.toFixed(3));
      items.forEach((it, i) => it.classList.toggle('is-lit', p >= i / Math.max(1, items.length - 1) - 0.08));
    };
    sizes();
    addEventListener('resize', () => { sizes(); upd(); });
    if (document.fonts) document.fonts.ready.then(() => { sizes(); upd(); });
    scrollers.push(upd);
  }

  /* ---------- Conto alla rovescia del prossimo corso ---------- */
  $$('[data-countdown]').forEach((el) => {
    const [y, m, d] = el.dataset.countdown.split('-').map(Number);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const days = Math.max(0, Math.round((new Date(y, m - 1, d) - today) / 864e5));
    const out = $('[data-days]', el), lbl = $('[data-days-lbl]', el);
    if (lbl) lbl.textContent = days === 0 ? 'oggi' : days === 1 ? 'giorno' : 'giorni';
    if (reduce) { out.textContent = days; return; }
    let n = 0;
    const tick = () => { out.textContent = n; if (n++ < days) setTimeout(tick, 45); };
    tick();
  });

  /* ---------- Contatti: scelta del reparto ---------- */
  const depts = $('[data-depts]');
  if (depts) {
    const btns = $$('.dept', depts);
    const msg = { commerciale: 'Vorrei una demo di SferaNET per la mia agenzia…', assistenza: 'Ho bisogno di aiuto con…', exacta: 'Vorrei informazioni sui servizi di consulenza contabile…', academy: 'Vorrei iscrivere il mio team al corso…' };
    const pick = (b, focus) => {
      btns.forEach((x) => { const on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-checked', on); x.tabIndex = on ? 0 : -1; });
      const to = $('.form__to'); to.classList.remove('is-pop'); void to.offsetWidth; to.classList.add('is-pop');
      $('[data-dept-name]').textContent = b.dataset.name;
      $('[data-dept-email]').textContent = b.dataset.email;
      $('[data-dept-msg]').placeholder = msg[b.dataset.dept] || '';
      if (focus) b.focus();
    };
    btns.forEach((b, i) => {
      b.tabIndex = i ? -1 : 0;
      b.addEventListener('click', () => pick(b));
      b.addEventListener('keydown', (e) => {
        if (['ArrowDown', 'ArrowRight'].includes(e.key)) { e.preventDefault(); pick(btns[(i + 1) % btns.length], true); }
        if (['ArrowUp', 'ArrowLeft'].includes(e.key)) { e.preventDefault(); pick(btns[(i - 1 + btns.length) % btns.length], true); }
      });
    });
  }

  /* ---------- Help Center: ricerca istantanea + argomenti ---------- */
  const search = $('[data-search]');
  if (search) {
    const items = $$('[data-faq]');
    const chips = $$('[data-topics] .fchip');
    const count = $('[data-faq-count]'), lbl = $('[data-faq-lbl]'), empty = $('[data-faq-empty]'), list = $('[data-faqs]');
    let topic = '*';
    const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const run = () => {
      const q = search.value.trim().toLowerCase();
      const words = q.split(/\s+/).filter(Boolean);
      let n = 0;
      items.forEach((li) => {
        const ok = (topic === '*' || li.dataset.topic === topic) && words.every((w) => li.dataset.text.includes(w));
        const b = $('[data-q]', li);
        b.innerHTML = b.textContent.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
        if (ok && words.length) b.innerHTML = b.innerHTML.replace(new RegExp(`(${words.map(escRe).join('|')})`, 'gi'), '<mark>$1</mark>');
        if (ok) { n++; if (li.hidden) { li.hidden = false; li.classList.remove('is-pop'); void li.offsetWidth; li.classList.add('is-pop'); } }
        else li.hidden = true;
      });
      count.textContent = n; lbl.textContent = n === 1 ? 'guida' : 'guide';
      count.classList.remove('is-pop'); void count.offsetWidth; count.classList.add('is-pop');
      empty.hidden = n > 0; list.hidden = n === 0;
    };
    search.addEventListener('input', run);
    chips.forEach((c) => c.addEventListener('click', () => {
      topic = c.dataset.topic;
      chips.forEach((x) => { x.classList.toggle('is-on', x === c); x.setAttribute('aria-pressed', x === c); });
      run();
    }));
    // "/" porta il cursore nella ricerca
    document.addEventListener('keydown', (e) => {
      if (e.key === '/' && !/input|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); search.focus(); }
    });
  }
  // download (prototipo): conferma visiva
  $$('[data-dl]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    const code = $('code', a), old = code.textContent;
    a.classList.add('is-done'); code.textContent = 'Prototipo ✓';
    setTimeout(() => { a.classList.remove('is-done'); code.textContent = old; }, 1800);
  }));

  /* ---------- My PS: accesso (prototipo, nessuna autenticazione) ---------- */
  const login = $('[data-login]');
  if (login) {
    const pw = $('[data-login-pw]'), email = $('[data-login-email]'), eye = $('[data-pw-toggle]'), caps = $('[data-caps]'), msg = $('[data-login-msg]');
    eye.addEventListener('click', () => {
      const show = pw.type === 'password';
      pw.type = show ? 'text' : 'password';
      eye.setAttribute('aria-pressed', show);
      eye.setAttribute('aria-label', show ? 'Nascondi la password' : 'Mostra la password');
      $('use', eye).setAttribute('href', show ? '#i-eye-off' : '#i-eye');
      pw.focus();
    });
    const capsCheck = (e) => { if (e.getModifierState) caps.hidden = !e.getModifierState('CapsLock'); };
    pw.addEventListener('keydown', capsCheck); pw.addEventListener('keyup', capsCheck);
    pw.addEventListener('blur', () => { caps.hidden = true; });
    [email, pw].forEach((i) => i.addEventListener('input', () => i.closest('.fld').classList.remove('is-bad')));
    login.addEventListener('submit', (e) => {
      e.preventDefault();
      const bad = [email, pw].filter((i) => !i.checkValidity());
      bad.forEach((i) => i.closest('.fld').classList.add('is-bad'));
      msg.classList.toggle('is-ok', !bad.length);
      if (bad.length) {
        msg.textContent = 'Controlla e-mail e password.';
        login.classList.remove('is-shake'); void login.offsetWidth; login.classList.add('is-shake');
        bad[0].focus();
      } else msg.textContent = 'Prototipo: qui si entrerebbe in My PS. Nessun dato è stato inviato.';
    });
  }

  /* ---------- Moduli (prototipo: nessun invio) ---------- */
  $$('[data-form]').forEach((f) => f.addEventListener('submit', (e) => { e.preventDefault(); f.classList.add('is-sent'); }));

  /* ---------- Fornitori: nastro continuo ---------- */
  if (!reduce) $$('[data-marquee]').forEach((track) => { const copy = $('ul', track).cloneNode(true); copy.setAttribute('aria-hidden', 'true'); track.appendChild(copy); });

  onScroll();
})();
