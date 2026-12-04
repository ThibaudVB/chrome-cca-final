// Acte IV : lampe torche de l'EVA sur la représentation artistique, révélation, puis filtre NOVA.
export function initDiscovery({ ScrollTrigger, audio, hud, reduced }) {
  const dark = document.getElementById('dark');
  const veil = document.getElementById('dark-veil');
  const count = document.getElementById('cycle-count');
  const COLS = 10, ROWS = 6;
  const seen = new Set();
  let revealed = false, timer = 0, cycleT = 0, lr = 0, lrT = 170;

  const reveal = () => {
    if (revealed) return;
    revealed = true;
    dark.classList.add('is-revealed');
    audio.swell(); audio.beat(1); hud.pulse(); hud.setMode('crystal');
    let s = 47;
    clearInterval(cycleT);
    cycleT = setInterval(() => {
      s = s <= 1 ? 47 : s - 1;
      count.textContent = s;
      if (s === 47) { audio.beat(0.8); hud.pulse(); }
    }, 1000);
  };

  const move = (e) => {
    if (revealed) return;
    const r = dark.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    veil.style.setProperty('--lx', `${x}px`);
    veil.style.setProperty('--ly', `${y}px`);
    dark.classList.add('is-searching');
    seen.add(`${Math.floor((x / r.width) * COLS)}:${Math.floor((y / r.height) * ROWS)}`);
    // le cristal est au centre bas de l'image
    const nearCrystal = Math.hypot(x / r.width - 0.5, y / r.height - 0.55) < 0.12;
    if (nearCrystal) { lrT = 260; audio.tick(); }
    if (seen.size > COLS * ROWS * 0.28 || (nearCrystal && seen.size > 8)) reveal();
  };
  dark.addEventListener('pointermove', move);
  dark.addEventListener('pointerdown', move);

  // halo de lampe qui respire légèrement
  const breathe = () => {
    if (revealed) return;
    lr += (lrT - lr) * 0.08; lrT += (170 - lrT) * 0.02;
    veil.style.setProperty('--lr', `${lr + Math.sin(performance.now() / 300) * 4}px`);
    requestAnimationFrame(breathe);
  };

  ScrollTrigger.create({
    trigger: dark, start: 'top 40%', end: 'bottom 40%',
    onEnter: () => {
      requestAnimationFrame(breathe);
      clearTimeout(timer);
      // sur écran tactile ou si le visiteur ne bouge pas : révélation automatique
      timer = setTimeout(reveal, matchMedia('(hover: none)').matches || reduced ? 2500 : 12000);
    },
    onLeave: () => clearTimeout(timer),
  });

  // ─── Protocole NOVA ───
  const btn = document.getElementById('btn-nova');
  const words = [...document.querySelectorAll('#nova-text .nv')];
  words.forEach((w) => { w.dataset.bad = w.textContent; });
  const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ·◆✦';
  const scramble = (el, to) => {
    const from = el.textContent, len = Math.max(from.length, to.length);
    let f = 0;
    const tick = () => {
      f++;
      const k = Math.floor((f / 18) * len);
      el.textContent = to.slice(0, k) + Array.from({ length: Math.max(0, Math.round(len - k - (to.length < from.length ? (from.length - to.length) * f / 18 : 0))) }, () => glyphs[Math.floor(Math.random() * glyphs.length)]).join('');
      if (f < 18) requestAnimationFrame(tick); else el.textContent = to;
    };
    tick();
  };
  btn.addEventListener('click', () => {
    const on = btn.getAttribute('aria-pressed') !== 'true';
    btn.setAttribute('aria-pressed', on);
    btn.textContent = on ? 'Revenir au brouillon' : 'Appliquer le protocole NOVA';
    words.forEach((w, i) => setTimeout(() => {
      w.classList.toggle('is-ok', on);
      scramble(w, on ? w.dataset.ok : w.dataset.bad);
      audio.tone(on ? 880 + i * 110 : 330, { peak: 0.04, d: 0.25 });
    }, i * 180));
  });
}
