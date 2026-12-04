// Couche de mouvement transversale : curseur contextuel, boutons magnétiques, documents en 3D,
// titres révélés mot à mot, parallaxe, inertie au défilement, lettres du titre repoussées par la souris.
// Tout passe par des propriétés indépendantes (translate, variables CSS) pour ne jamais
// entrer en conflit avec les tweens GSAP qui animent `transform`.
export function initMotion({ gsap, ScrollTrigger, audio, lenis, reduced, mobile }) {
  const fine = matchMedia('(pointer: fine)').matches && !mobile;
  const root = document.documentElement;
  const mouse = { x: innerWidth / 2, y: innerHeight / 2 };
  addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });

  // ─── titres : révélation mot à mot dans un masque ───
  const titles = [...document.querySelectorAll('main h2, .orbit__head h3, .verdict__head h3, .sixsix__copy h3, .contact__copy h3, .ripley__line--big, .ripley__line--cmd, .final__big')]
    .filter((h) => !h.closest('.hero'));
  titles.forEach((h) => {
    const label = h.textContent.replace(/\s+/g, ' ').trim();
    const nodes = [...h.childNodes];
    h.textContent = '';
    const wrap = (node) => {
      const m = document.createElement('span'); m.className = 'wm';
      const i = document.createElement('span'); i.className = 'wi';
      i.append(node); m.append(i); h.append(m);
    };
    nodes.forEach((n) => {
      if (n.nodeType === 3) {
        n.textContent.split(/(\s+)/).forEach((w) => {
          if (!w) return;
          if (!w.trim()) h.append(document.createTextNode(' '));
          else wrap(document.createTextNode(w));
        });
      } else wrap(n);
    });
    h.setAttribute('aria-label', label);
    [...h.querySelectorAll('.wm')].forEach((m) => m.setAttribute('aria-hidden', 'true'));
    if (reduced) return;
    const words = h.querySelectorAll('.wi');
    gsap.set(words, { yPercent: 115, rotate: 6, transformOrigin: '0% 100%' });
    ScrollTrigger.create({
      trigger: h, start: 'top 88%', once: true,
      onEnter: () => gsap.to(words, { yPercent: 0, rotate: 0, duration: 1.25, ease: 'expo.out', stagger: 0.06 }),
    });
  });

  // ─── inertie : les grands titres se penchent avec la vitesse de défilement ───
  let skew = 0;
  lenis.on('scroll', (e) => { skew = Math.max(-1, Math.min(1, e.velocity / 40)); });
  let lastWhoosh = 0;

  // ─── parallaxe des documents (propriété translate, indépendante de GSAP) ───
  const docs = [...document.querySelectorAll('.doc')].map((el, i) => ({ el, k: [0.05, 0.12, -0.04, 0.09][i % 4] }));

  // ─── lettres du titre AURORA repoussées par la souris ───
  const chars = [...document.querySelectorAll('.hero__title .split-char')];

  gsap.ticker.add(() => {
    skew *= 0.9;
    root.style.setProperty('--skew', `${(skew * 3).toFixed(2)}deg`);
    if (Math.abs(skew) > 0.75 && performance.now() - lastWhoosh > 1600) { lastWhoosh = performance.now(); audio.whoosh?.(); }
    if (reduced) return;
    const vh = innerHeight;
    docs.forEach((d) => {
      const r = d.el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      const off = (r.top + r.height / 2 - vh / 2) * d.k;
      d.el.style.translate = `0 ${(-off).toFixed(1)}px`;
    });
    if (scrollY < vh && fine) chars.forEach((c) => {
      const r = c.getBoundingClientRect();
      const dx = r.left + r.width / 2 - mouse.x, dy = r.top + r.height / 2 - mouse.y;
      const d = Math.hypot(dx, dy), f = Math.max(0, 1 - d / 420);
      const tx = (dx / (d || 1)) * f * 38, ty = (dy / (d || 1)) * f * 26;
      const cur = c._t || [0, 0];
      cur[0] += (tx - cur[0]) * 0.12; cur[1] += (ty - cur[1]) * 0.12;
      c._t = cur;
      c.style.translate = `${cur[0].toFixed(1)}px ${cur[1].toFixed(1)}px`;
    });
  });

  if (!fine) return;

  // ─── documents : inclinaison 3D et reflet qui suivent la souris ───
  document.querySelectorAll('.doc').forEach((d) => {
    d.addEventListener('pointermove', (e) => {
      const r = d.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      d.style.setProperty('--ry', `${(x * 14).toFixed(2)}deg`);
      d.style.setProperty('--rx', `${(-y * 12).toFixed(2)}deg`);
      d.style.setProperty('--gx', `${((x + 0.5) * 100).toFixed(1)}%`);
      d.style.setProperty('--gy', `${((y + 0.5) * 100).toFixed(1)}%`);
    });
    d.addEventListener('pointerleave', () => { d.style.setProperty('--rx', '0deg'); d.style.setProperty('--ry', '0deg'); });
  });

  // ─── boutons magnétiques ───
  document.querySelectorAll('.btn-chrome, .hold, .vbtn, .hud__btn, .frise__list button').forEach((b) => {
    const strength = b.classList.contains('hold') ? 0.35 : 0.25;
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) * strength, y = (e.clientY - r.top - r.height / 2) * strength;
      b.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
    });
    b.addEventListener('pointerleave', () => { b.style.translate = '0 0'; });
  });

  // ─── curseur contextuel ───
  const labels = [
    ['.doc', 'Ouvrir'], ['#btn-hold', 'Maintenir'], ['#deck', 'Glisser'], ['#dark', 'Explorer'],
    ['#radar-canvas', 'Balayer'], ['.orbit__member', 'Fiche'], ['#orbit', 'Tourner'], ['#tuner', 'Accorder'],
    ['video', 'Regarder'], ['#emit-input', 'Écrire'],
  ];
  labels.forEach(([sel, txt]) => document.querySelectorAll(sel).forEach((el) => { if (!el.dataset.cursor) el.dataset.cursor = txt; }));
  const cur = document.createElement('div');
  cur.className = 'cursor';
  cur.setAttribute('aria-hidden', 'true');
  cur.innerHTML = '<i></i><span></span>';
  document.body.append(cur);
  document.body.classList.add('has-cursor');
  const txt = cur.querySelector('span');
  const pos = { x: mouse.x, y: mouse.y };
  let state = '';
  addEventListener('pointerover', (e) => {
    const t = e.target.closest?.('[data-cursor], a, button, input, [role="button"]');
    const label = t?.closest('[data-cursor]')?.dataset.cursor || '';
    const next = t ? (label ? 'label' : 'link') : '';
    cur.classList.toggle('is-link', next === 'link');
    cur.classList.toggle('is-label', next === 'label');
    if (label && label !== txt.textContent) txt.textContent = label;
    state = next;
  });
  addEventListener('pointerdown', () => cur.classList.add('is-down'));
  addEventListener('pointerup', () => cur.classList.remove('is-down'));
  document.addEventListener('pointerleave', () => cur.classList.add('is-out'));
  document.addEventListener('pointerenter', () => cur.classList.remove('is-out'));
  gsap.ticker.add(() => {
    pos.x += (mouse.x - pos.x) * 0.22;
    pos.y += (mouse.y - pos.y) * 0.22;
    cur.style.translate = `${pos.x.toFixed(1)}px ${pos.y.toFixed(1)}px`;
  });
  void state;
}
