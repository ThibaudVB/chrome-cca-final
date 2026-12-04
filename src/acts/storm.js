// Acte II : tempête solaire. Le site passe en COM-DEGRAD (bruit, déchirures, 10 % de débit)
// jusqu'à ce que le visiteur maintienne le bouton pour rétablir l'antenne.
export function initStorm({ gsap, ScrollTrigger, audio, hud, reduced }) {
  const body = document.body;
  const fx = document.getElementById('fx-degrade');
  const ctx = fx.getContext('2d');
  const title = document.querySelector('.storm__title');
  const rate = document.getElementById('storm-rate');
  const btn = document.getElementById('btn-hold');
  const ring = btn.querySelector('.hold__ring');
  const C = 339.3;
  let restored = false, inStorm = false, holding = false, progress = 0, raf = 0;

  const size = () => { fx.width = Math.ceil(innerWidth / 3); fx.height = Math.ceil(innerHeight / 3); };
  size(); addEventListener('resize', size);

  const draw = () => {
    if (!body.classList.contains('degraded')) { raf = 0; return; }
    const w = fx.width, h = fx.height, img = ctx.createImageData(w, h), d = img.data;
    const strength = 1 - progress;
    for (let i = 0; i < d.length; i += 4) {
      const v = Math.random() < 0.5 * strength ? Math.random() * 120 : 0;
      d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = v ? 140 : 0;
    }
    ctx.putImageData(img, 0, 0);
    // bandes de balayage et déchirures horizontales
    ctx.fillStyle = `rgba(232,250,255,${0.05 * strength})`;
    for (let y = (performance.now() / 20) % 6; y < h; y += 6) ctx.fillRect(0, y, w, 1);
    for (let k = 0; k < 3; k++) if (Math.random() < 0.3 * strength) {
      ctx.fillStyle = `rgba(248,248,248,${Math.random() * 0.25})`;
      ctx.fillRect(0, Math.random() * h, w, Math.random() * 6);
    }
    if (!reduced) {
      title.style.setProperty('--gx', `${(Math.random() - 0.5) * 14 * strength}px`);
      title.style.setProperty('--g1', `${Math.random() * 80}%`);
      title.style.setProperty('--g2', `${Math.random() * 80}%`);
    }
    raf = requestAnimationFrame(draw);
  };

  const degrade = (on) => {
    body.classList.toggle('degraded', on);
    audio.storm(on ? 1 - progress : 0);
    if (on && !raf) raf = requestAnimationFrame(draw);
  };

  ScrollTrigger.create({
    trigger: '#storm', start: 'top 60%', end: 'bottom 30%',
    onToggle: (self) => { inStorm = self.isActive; hud.setMode(self.isActive && !restored ? 'storm' : 'idle'); if (!restored) degrade(self.isActive); },
  });

  const loop = () => {
    if (restored) return;
    progress += holding ? 0.011 : -0.02;
    progress = Math.max(0, Math.min(1, progress));
    ring.style.strokeDashoffset = C * (1 - progress);
    rate.textContent = `${Math.round(10 + progress * 90)} %`;
    if (inStorm) audio.storm(1 - progress);
    if (holding && Math.random() < 0.3) audio.tick();
    if (progress >= 1) return restore();
    if (holding || progress > 0) requestAnimationFrame(loop);
  };

  const restore = () => {
    restored = true; holding = false;
    btn.classList.add('is-done'); btn.querySelector('span').textContent = 'Signal rétabli';
    rate.textContent = '100 %';
    degrade(false); hud.setMode('idle'); hud.pulse(); audio.ping(); audio.whoosh();
    gsap.fromTo('.storm__bg img', { filter: 'saturate(.25) brightness(1.4) contrast(1.2)' }, { filter: 'saturate(.6) brightness(.55) contrast(1.2)', duration: 2 });
  };

  const start = (e) => { if (restored) return; e?.preventDefault(); holding = true; requestAnimationFrame(loop); };
  const stop = () => { holding = false; };
  btn.addEventListener('pointerdown', start);
  addEventListener('pointerup', stop); btn.addEventListener('pointerleave', stop);
  addEventListener('keydown', (e) => { if (e.code === 'Space' && inStorm && !holding && !restored) start(e); });
  addEventListener('keyup', (e) => { if (e.code === 'Space') stop(); });

  // parallaxe de l'éruption
  gsap.fromTo('.storm__bg img', { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: '#storm', scrub: true } });

  // carrousel en bande défilante
  const track = document.querySelector('.filmstrip__track');
  if (innerWidth > 900) {
    gsap.to(track, {
      x: () => -(track.scrollWidth - innerWidth),
      ease: 'none',
      scrollTrigger: { trigger: '#filmstrip', start: 'center center', end: () => `+=${track.scrollWidth - innerWidth * 0.5}`, pin: true, scrub: 0.6, invalidateOnRefresh: true },
    });
  }
}
