// Acte VI : le signal retour. Accord de la période d'écoute sur 4,7 s, appel de Ripley, premier contact.
export function initRetour({ gsap, ScrollTrigger, audio, hud, field, reduced }) {
  const tuner = document.getElementById('tuner');
  const cv = document.getElementById('tuner-canvas');
  const ctx = cv.getContext('2d');
  const range = document.getElementById('tuner-range');
  const val = document.getElementById('tuner-val');
  const hint = document.getElementById('tuner-hint');
  const TRUE = 4.7;
  let tuned = false, active = false, d = 1;

  // séquence de 47 temps : motif pseudo-aléatoire mais fixe
  const seq = Array.from({ length: 47 }, (_, i) => ((i * 7919) % 13) > 5 ? 1 : 0.35);

  const size = () => { d = Math.min(devicePixelRatio, 2); cv.width = cv.clientWidth * d; cv.height = cv.clientHeight * d; };
  size(); addEventListener('resize', size);

  const sharp = () => Math.max(0, 1 - Math.abs(parseFloat(range.value) - TRUE) / 6);

  const frame = (now) => {
    if (!active) return;
    requestAnimationFrame(frame);
    const w = cv.width, h = cv.height, mid = h * 0.42, s = tuned ? 1 : sharp();
    const period = parseFloat(range.value);
    ctx.clearRect(0, 0, w, h);
    // grille
    ctx.strokeStyle = 'rgba(201,207,216,.07)'; ctx.lineWidth = d;
    for (let x = 0; x < w; x += 60 * d) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h * 0.8); ctx.stroke(); }
    // trace : le motif émerge du bruit quand la période approche 4,7 s
    ctx.beginPath();
    const t = now / 1000;
    for (let x = 0; x <= w; x += 2 * d) {
      const u = x / w;
      const time = u * period * 3 + t;
      const ph = (time % TRUE) / TRUE;
      const idx = Math.floor((time / TRUE) * 47) % 47;
      const pulse = Math.exp(-Math.pow((ph - 0.5) * 14, 2)) * seq[idx];
      const noise = (Math.random() - 0.5) * (1 - s) * 1.3 + Math.sin(u * 300 + t * 20) * 0.1 * (1 - s);
      const y = pulse * s * 1.4 + noise;
      const py = mid - y * h * 0.28;
      x ? ctx.lineTo(x, py) : ctx.moveTo(x, py);
    }
    ctx.strokeStyle = tuned ? 'rgba(127,246,255,.95)' : `rgba(248,248,248,${0.35 + s * 0.5})`;
    ctx.lineWidth = (tuned ? 2 : 1.2) * d;
    if (tuned) { ctx.shadowColor = 'rgba(93,255,176,.8)'; ctx.shadowBlur = 14 * d; }
    ctx.stroke();
    ctx.shadowBlur = 0;
  };

  range.addEventListener('input', () => {
    const v = parseFloat(range.value);
    val.textContent = `${v.toFixed(1).replace('.', ',')} s`;
    if (Math.random() < 0.4) audio.tick();
    if (!tuned && Math.abs(v - TRUE) < 0.25) {
      tuned = true;
      range.value = TRUE; val.textContent = '4,7 s';
      tuner.classList.add('is-tuned');
      hint.textContent = 'Séquence isolée : 47 temps qui se répètent. Elle ne correspond à rien de naturel connu.';
      audio.beat(1); audio.swell(); hud.pulse(); hud.setMode('fast');
      field.set({ cycle: 4.7, glow: 1.6 }); field.pulse(1.5);
    }
  });

  ScrollTrigger.create({
    trigger: tuner, start: 'top 85%', end: 'bottom 15%',
    onToggle: (s) => { active = s.isActive; if (active) requestAnimationFrame(frame); },
  });

  // Ripley : chaque ligne s'allume au défilement, secousse sur « Quelque chose a répondu »
  const lines = [...document.querySelectorAll('.ripley__line')];
  ScrollTrigger.create({
    trigger: '#ripley', start: 'top 75%', end: 'bottom 45%', scrub: true,
    onUpdate: (s) => {
      const n = Math.ceil(s.progress * lines.length);
      lines.forEach((l, i) => {
        const on = i < n;
        if (on && !l.classList.contains('on')) {
          if (l.classList.contains('ripley__line--big') && !reduced) {
            document.body.classList.add('shake'); setTimeout(() => document.body.classList.remove('shake'), 700);
            audio.beat(1.2); field.pulse(2);
          } else audio.tone(l.classList.contains('ripley__line--cmd') ? 220 : 520, { peak: 0.05, d: 0.6 });
        }
        l.classList.toggle('on', on);
      });
    },
  });

  // premier contact : la caméra descend des anneaux de la planète jusqu'aux deux astronautes
  const contactImg = document.querySelector('.contact__img img');
  const travel = () => {
    const h = contactImg.offsetHeight, vh = innerHeight;
    return Math.max(0, Math.min(h - vh, h * 0.505 - vh * 0.5));
  };
  gsap.fromTo(contactImg, { y: 0, scale: 1.12 }, {
    y: () => -travel(), scale: 1, ease: 'none',
    scrollTrigger: { trigger: '#contact', start: 'top top', end: 'bottom bottom', scrub: 1, invalidateOnRefresh: true },
  });
  gsap.from('.contact__copy', { opacity: 0, y: 40, scrollTrigger: { trigger: '#contact', start: '78% bottom', toggleActions: 'play none none reverse' } });
}
