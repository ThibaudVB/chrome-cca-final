// Acte VII : la Terre répond. Le message du visiteur est encodé en bits et part en impulsions
// lumineuses vers la structure du secteur 7, au rythme de 4,7 s divisé.
export function initEarth({ ScrollTrigger, audio, hud, field }) {
  const cv = document.getElementById('emit-canvas');
  const ctx = cv.getContext('2d');
  const form = document.getElementById('emit-form');
  const input = document.getElementById('emit-input');
  const code = document.getElementById('emit-code');
  let d = 1, active = false, pulses = [], sending = false;

  const size = () => { d = Math.min(devicePixelRatio, 2); cv.width = cv.clientWidth * d; cv.height = cv.clientHeight * d; };
  size(); addEventListener('resize', size);

  const frame = (now) => {
    if (!active) return;
    requestAnimationFrame(frame);
    const w = cv.width, h = cv.height, x0 = w * 0.5;
    ctx.clearRect(0, 0, w, h);
    // la Terre : un arc bleu glacé en bas
    const g = ctx.createRadialGradient(x0, h * 1.9, h * 0.1, x0, h * 1.9, h * 1.12);
    g.addColorStop(0.9, 'rgba(232,250,255,.0)'); g.addColorStop(0.985, 'rgba(232,250,255,.55)'); g.addColorStop(1, 'rgba(232,250,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // ligne de visée
    const lg = ctx.createLinearGradient(0, h, 0, 0);
    lg.addColorStop(0, 'rgba(201,207,216,.25)'); lg.addColorStop(1, 'rgba(201,207,216,0)');
    ctx.strokeStyle = lg; ctx.lineWidth = d; ctx.setLineDash([2 * d, 8 * d]);
    ctx.beginPath(); ctx.moveTo(x0, h * 0.8); ctx.lineTo(x0, 0); ctx.stroke(); ctx.setLineDash([]);

    pulses = pulses.filter((p) => {
      const age = (now - p.t0) / 1000;
      if (age < 0) return true;
      const y = h * 0.8 - age * h * 0.55;
      if (y < 0) { if (!p.hit) { p.hit = true; field.pulse(p.bit ? 0.45 : 0.15); audio.blip(p.bit ? 0.9 : 0.3); hud.pulse(); } return false; }
      const len = (p.bit ? 46 : 14) * d, a = Math.min(1, age * 3) * (y / h + 0.2);
      const pg = ctx.createLinearGradient(0, y, 0, y + len);
      pg.addColorStop(0, `rgba(248,248,248,${a})`); pg.addColorStop(1, 'rgba(248,248,248,0)');
      ctx.strokeStyle = pg; ctx.lineWidth = (p.bit ? 3 : 1.5) * d;
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0, y + len); ctx.stroke();
      if (p.bit) { ctx.fillStyle = `rgba(232,250,255,${a})`; ctx.beginPath(); ctx.arc(x0, y, 3 * d, 0, Math.PI * 2); ctx.fill(); }
      return true;
    });
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (sending) return;
    const msg = (input.value.trim() || input.placeholder).slice(0, 48);
    const bytes = [...new TextEncoder().encode(msg)];
    const bits = bytes.flatMap((b) => b.toString(2).padStart(8, '0').split('').map(Number)).slice(0, 96);
    code.textContent = bytes.slice(0, 12).map((b) => b.toString(2).padStart(8, '0')).join(' ') + (bytes.length > 12 ? ' …' : '');
    const now = performance.now();
    const step = 4700 / 47; // 47 temps par cycle de 4,7 s
    bits.forEach((bit, i) => pulses.push({ bit, t0: now + i * step, hit: false }));
    sending = true;
    audio.ping();
    const total = bits.length * step + 1800;
    setTimeout(() => {
      sending = false;
      field.pulse(1.6); audio.beat(1.3); audio.swell(); hud.pulse();
      code.textContent = 'Émis. 4,7 secondes plus tard, la structure a pulsé. Coïncidence ? Protocole NOVA : aucune conclusion à ce stade.';
    }, total);
  });

  ScrollTrigger.create({
    trigger: '#emit', start: 'top 90%', end: 'bottom 10%',
    onToggle: (s) => { active = s.isActive; if (active) requestAnimationFrame(frame); },
  });
}
