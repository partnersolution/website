/* =====================================================================
   PROVA · "Sfondo vivo" v2 — la costellazione dell'ecosistema.
   Nodi su tre piani di profondità che salgono in antigravità e si collegano con fili sottili
   quando si avvicinano. Pochi nodi "luminosi" (gialli, alone che pulsa) guidano l'occhio;
   ogni tanto un impulso di dati percorre una connessione. Dietro, aloni sfocati come un
   obiettivo fuori fuoco. Il cursore è un nodo della rete: si collega ai punti vicini.
   Canvas unico, nessuna dipendenza. Spento con prefers-reduced-motion; si ferma a scheda nascosta.
   Interruttore in basso a sinistra (ricorda la scelta); ?sfondo=off per partire spento.
   ===================================================================== */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const KEY = 'ps-ambient';
  const params = new URLSearchParams(location.search);
  let enabled = params.get('sfondo') !== 'off';
  try { const v = localStorage.getItem(KEY); if (v !== null && !params.has('sfondo')) enabled = v === '1'; } catch (e) { /* storage non disponibile */ }

  const cv = document.createElement('canvas');
  cv.className = 'ambient';
  cv.setAttribute('aria-hidden', 'true');
  document.body.prepend(cv);
  const ctx = cv.getContext('2d');

  const YEL = '254,202,22', WHT = '236,234,226';
  const rnd = (a, b) => a + Math.random() * (b - a);
  const TAU = Math.PI * 2;

  // Alone giallo pre-disegnato (costa meno di un gradiente per fotogramma)
  const GLOW = document.createElement('canvas');
  GLOW.width = GLOW.height = 128;
  { const g = GLOW.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(254,202,22,.55)'); gr.addColorStop(.25, 'rgba(254,202,22,.18)'); gr.addColorStop(1, 'rgba(254,202,22,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }

  // Piani: lontano (fermo nella rete) → vicino. link = distanza massima di connessione
  const LAYERS = [
    { r: [0.6, 1.1], a: [0.18, 0.32], vy: 0.07, par: 0.04, link: 0 },
    { r: [1.0, 1.8], a: [0.30, 0.50], vy: 0.14, par: 0.10, link: 150 },
    { r: [1.6, 2.6], a: [0.40, 0.65], vy: 0.24, par: 0.20, link: 190 },
  ];

  let W = 0, H = 0, dpr = 1, nodes = [], bokeh = [], pulses = [];
  const makeNode = (y) => {
    const li = Math.random() < 0.38 ? 0 : Math.random() < 0.68 ? 1 : 2;
    const L = LAYERS[li];
    return {
      li, L, x: Math.random() * W, y: y ?? Math.random() * H,
      r: rnd(...L.r), a: rnd(...L.a), vy: L.vy * rnd(0.7, 1.3),
      sway: rnd(0.15, 0.5), ph: Math.random() * TAU,
      bright: li > 0 && Math.random() < 0.11, glow: rnd(18, 34), pulse: rnd(0.008, 0.02),
      ox: 0, oy: 0, hot: 0,
    };
  };
  const makeBokeh = () => ({ x: Math.random() * W, y: Math.random() * H, r: rnd(70, 160), a: rnd(0.025, 0.05), yel: Math.random() < 0.5, vy: rnd(0.03, 0.08), par: 0.32, ph: Math.random() * TAU });
  const resize = () => {
    dpr = Math.min(2, devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(95, Math.max(30, (W * H) / 15000)));
    while (nodes.length < n) nodes.push(makeNode());
    nodes.length = n;
    const nb = W < 700 ? 2 : 4;
    while (bokeh.length < nb) bokeh.push(makeBokeh());
    bokeh.length = nb;
  };

  // Input: cursore e scroll
  const mouse = { x: -9999, y: -9999, on: false };
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true; } }, { passive: true });
  document.addEventListener('pointerleave', () => { mouse.on = false; });
  let lastScroll = scrollY, lift = 0, scrollOff = 0;
  addEventListener('scroll', () => { const d = scrollY - lastScroll; lastScroll = scrollY; lift = Math.min(8, lift + Math.abs(d) * 0.035); scrollOff += d; }, { passive: true });

  let raf = 0, t = 0;
  const frame = () => {
    raf = requestAnimationFrame(frame);
    t += 1;
    lift *= 0.94;
    const sc = scrollOff; scrollOff = 0;
    ctx.clearRect(0, 0, W, H);

    // 1. aloni sfocati sullo sfondo
    for (const b of bokeh) {
      b.y -= b.vy * (1 + lift * 0.3) + sc * b.par;
      if (b.y < -b.r) { b.y = H + b.r; b.x = Math.random() * W; }
      if (b.y > H + b.r) { b.y = -b.r; b.x = Math.random() * W; }
      const x = b.x + Math.sin(t * 0.002 + b.ph) * 30;
      const g = ctx.createRadialGradient(x, b.y, 0, x, b.y, b.r);
      g.addColorStop(0, `rgba(${b.yel ? YEL : WHT},${b.a})`); g.addColorStop(1, `rgba(${b.yel ? YEL : WHT},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, b.y, b.r, 0, TAU); ctx.fill();
    }

    // 2. movimento dei nodi: antigravità, ondeggio, parallasse con lo scroll, il cursore li scosta
    for (const p of nodes) {
      p.y -= p.vy * (1 + lift) + sc * p.L.par;
      p.x += Math.sin(t * 0.005 * p.sway + p.ph) * 0.12 * (p.li + 1) * 0.5;
      if (p.y < -20) Object.assign(p, makeNode(H + 20));
      if (p.y > H + 20) Object.assign(p, makeNode(-20));
      if (p.x < -20) p.x = W + 20; else if (p.x > W + 20) p.x = -20;
      let tx = 0, ty = 0, hot = 0;
      if (mouse.on) {
        const dx = p.x - mouse.x, dy = p.y - mouse.y, d = Math.hypot(dx, dy);
        if (d < 140 && d > 0.1) { const f = (1 - d / 140) ** 2 * 22 * (p.li * 0.5 + 0.3); tx = (dx / d) * f; ty = (dy / d) * f; }
        if (d < 200) hot = 1 - d / 200;
      }
      p.ox += (tx - p.ox) * 0.07; p.oy += (ty - p.oy) * 0.07;
      p.hot += (hot - p.hot) * 0.1;
      p.px = p.x + p.ox; p.py = p.y + p.oy;
    }

    // 3. connessioni tra nodi vicini dello stesso piano (o piani adiacenti), molto tenui
    const linked = [];
    ctx.lineWidth = 1;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i]; if (!a.L.link) continue;
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j]; if (!b.L.link || Math.abs(a.li - b.li) > 1) continue;
        const D = Math.min(a.L.link, b.L.link), dx = a.px - b.px, dy = a.py - b.py;
        if (Math.abs(dx) > D || Math.abs(dy) > D) continue;
        const d = Math.hypot(dx, dy); if (d > D) continue;
        const k = 1 - d / D, warm = a.bright || b.bright;
        const al = k * (a.li === 2 && b.li === 2 ? 0.24 : 0.15) * (1 + Math.max(a.hot, b.hot) * 1.4);
        ctx.strokeStyle = `rgba(${warm ? YEL : WHT},${al.toFixed(3)})`;
        ctx.beginPath(); ctx.moveTo(a.px, a.py); ctx.lineTo(b.px, b.py); ctx.stroke();
        if (warm && k > 0.35) linked.push([a, b]);
      }
    }

    // 4. impulsi di dati lungo le connessioni dei nodi luminosi
    if (t % 70 === 0 && linked.length && pulses.length < 4) { const [a, b] = linked[(Math.random() * linked.length) | 0]; pulses.push({ a, b, k: 0 }); }
    pulses = pulses.filter((q) => (q.k += 0.012) < 1);
    for (const q of pulses) {
      const x = q.a.px + (q.b.px - q.a.px) * q.k, y = q.a.py + (q.b.py - q.a.py) * q.k;
      const al = Math.sin(q.k * Math.PI);
      ctx.globalAlpha = al * 0.9; ctx.drawImage(GLOW, x - 9, y - 9, 18, 18); ctx.globalAlpha = 1;
      ctx.fillStyle = `rgba(${YEL},${al})`; ctx.beginPath(); ctx.arc(x, y, 1.4, 0, TAU); ctx.fill();
    }

    // 5. il cursore come nodo della rete
    if (mouse.on) {
      const near = nodes.filter((p) => p.li > 0 && p.hot > 0.05).sort((a, b) => b.hot - a.hot).slice(0, 5);
      for (const p of near) {
        ctx.strokeStyle = `rgba(${YEL},${(p.hot * 0.32).toFixed(3)})`;
        ctx.beginPath(); ctx.moveTo(mouse.x, mouse.y); ctx.lineTo(p.px, p.py); ctx.stroke();
      }
    }

    // 6. nodi (sopra le linee): i luminosi con alone che pulsa
    for (const p of nodes) {
      if (p.bright) {
        const pul = 0.65 + Math.sin(t * p.pulse + p.ph) * 0.35, s = p.glow * (0.85 + pul * 0.3 + p.hot * 0.4);
        ctx.globalAlpha = Math.min(1, pul * 0.75 + p.hot * 0.3);
        ctx.drawImage(GLOW, p.px - s / 2, p.py - s / 2, s, s);
        ctx.globalAlpha = 1;
        ctx.fillStyle = `rgba(255,236,170,${(0.75 + pul * 0.25).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(p.px, p.py, p.r * 0.9 + 0.4, 0, TAU); ctx.fill();
      } else {
        ctx.fillStyle = `rgba(${WHT},${Math.min(0.9, p.a + p.hot * 0.35).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(p.px, p.py, p.r, 0, TAU); ctx.fill();
      }
    }
  };

  const start = () => { if (!raf && enabled && !document.hidden) { cv.classList.add('is-on'); raf = requestAnimationFrame(frame); } };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  addEventListener('resize', resize);
  resize();

  // Interruttore per il confronto
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'amb-toggle';
  btn.innerHTML = '<i aria-hidden="true"></i>Sfondo vivo';
  const apply = () => {
    btn.setAttribute('aria-pressed', enabled);
    document.documentElement.classList.toggle('has-ambient', enabled);
    if (enabled) start(); else { stop(); cv.classList.remove('is-on'); ctx.clearRect(0, 0, W, H); }
  };
  btn.addEventListener('click', () => { enabled = !enabled; try { localStorage.setItem(KEY, enabled ? '1' : '0'); } catch (e) { /* ignora */ } apply(); });
  document.body.appendChild(btn);
  apply();
})();
