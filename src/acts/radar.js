// Acte III : radar de la vallée d'Aurélia. Le visiteur balaie la vallée et localise la source (secteur 07).
export function initRadar({ ScrollTrigger, audio, hud, field }) {
  const wrap = document.getElementById('radar');
  const cv = document.getElementById('radar-canvas');
  const ctx = cv.getContext('2d');
  const outSector = document.getElementById('radar-sector');
  const outInt = document.getElementById('radar-int');
  cv.tabIndex = 0;

  const TAU = Math.PI * 2;
  const TARGET = { a: ((292.5 - 90) * Math.PI) / 180, r: 0.52 };
  let W = 0, H = 0, R = 0, cx = 0, cy = 0, d = 1;
  let beam = { a: -Math.PI / 2, r: 0.4 }, aim = { ...beam };
  let inten = 0, lockT = 0, locked = false, lastBlip = 0, active = false, touched = false;
  const topo = document.createElement('canvas');

  const hash = (x) => { const s = Math.sin(x * 127.1) * 43758.5453; return s - Math.floor(s); };
  const n1 = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i) * (1 - u) + hash(i + 1) * u; };

  const build = () => {
    d = Math.min(devicePixelRatio, 2);
    W = cv.clientWidth * d; H = cv.clientHeight * d;
    cv.width = W; cv.height = H; topo.width = W; topo.height = H;
    R = Math.min(W, H) * 0.46; cx = W / 2; cy = H / 2;
    const t = topo.getContext('2d');
    t.clearRect(0, 0, W, H);
    // relief : courbes de niveau déformées, la vallée creuse un sillon nord-ouest / sud-est
    for (let k = 1; k <= 22; k++) {
      t.beginPath();
      for (let s = 0; s <= 240; s++) {
        const a = (s / 240) * TAU;
        const valley = Math.pow(Math.abs(Math.cos(a - TARGET.a)), 6) * 0.22;
        const rr = R * (k / 22) * (1 + 0.1 * (n1(a * 3 + k * 0.7) - 0.5) - valley * (1 - k / 22));
        const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
        s ? t.lineTo(x, y) : t.moveTo(x, y);
      }
      t.strokeStyle = `rgba(201,207,216,${0.06 + (k % 5 === 0 ? 0.1 : 0)})`;
      t.lineWidth = d; t.stroke();
    }
    // secteurs
    t.font = `${600} ${11 * d}px Poppins, sans-serif`; t.textAlign = 'center'; t.textBaseline = 'middle';
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI / 2 + (i * TAU) / 8;
      t.beginPath(); t.moveTo(cx, cy); t.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
      t.strokeStyle = 'rgba(201,207,216,.14)'; t.stroke();
      const am = a + TAU / 16;
      t.fillStyle = 'rgba(201,207,216,.55)';
      t.fillText(`0${i + 1}`, cx + Math.cos(am) * (R + 18 * d), cy + Math.sin(am) * (R + 18 * d));
    }
    t.beginPath(); t.arc(cx, cy, R, 0, TAU); t.strokeStyle = 'rgba(201,207,216,.35)'; t.stroke();
  };

  const sectorOf = (a) => Math.floor((((a + Math.PI / 2) % TAU) + TAU) % TAU / (TAU / 8)) + 1;
  const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

  const point = (e) => {
    const r = cv.getBoundingClientRect();
    const x = (e.clientX - r.left) * d - cx, y = (e.clientY - r.top) * d - cy;
    aim = { a: Math.atan2(y, x), r: Math.min(1, Math.hypot(x, y) / R) };
    touched = true;
  };
  cv.addEventListener('pointermove', point);
  cv.addEventListener('pointerdown', point);
  cv.addEventListener('keydown', (e) => {
    const k = { ArrowLeft: [-0.08, 0], ArrowRight: [0.08, 0], ArrowUp: [0, 0.04], ArrowDown: [0, -0.04] }[e.key];
    if (!k) return;
    e.preventDefault(); touched = true;
    aim = { a: aim.a + k[0], r: Math.max(0.05, Math.min(1, aim.r + k[1])) };
  });

  const frame = (now) => {
    if (!active) return;
    requestAnimationFrame(frame);
    if (!touched) aim = { a: -Math.PI / 2 + Math.sin(now / 2400) * 1.4, r: 0.45 + Math.sin(now / 1700) * 0.2 };
    beam.a += angDiff(aim.a, beam.a) * 0.15; beam.r += (aim.r - beam.r) * 0.15;
    const da = angDiff(beam.a, TARGET.a);
    const target = touched ? Math.exp(-Math.pow(da / 0.3, 2)) * Math.exp(-Math.pow((beam.r - TARGET.r) / 0.28, 2)) : 0;
    inten += (target - inten) * 0.2;

    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(topo, 0, 0);
    // balayage automatique
    const sw = (now / 1000) * 1.6;
    const g = ctx.createConicGradient ? ctx.createConicGradient(sw - 0.6, cx, cy) : null;
    if (g) {
      g.addColorStop(0, 'rgba(201,207,216,0)'); g.addColorStop(0.09, 'rgba(201,207,216,.12)'); g.addColorStop(0.1, 'rgba(201,207,216,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill();
    }
    // faisceau du visiteur
    ctx.save();
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, beam.a - 0.14, beam.a + 0.14); ctx.closePath();
    const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
    bg.addColorStop(0, 'rgba(248,248,248,.02)'); bg.addColorStop(1, `rgba(248,248,248,${0.12 + inten * 0.25})`);
    ctx.fillStyle = bg; ctx.fill();
    ctx.restore();
    const bx = cx + Math.cos(beam.a) * beam.r * R, by = cy + Math.sin(beam.a) * beam.r * R;
    ctx.strokeStyle = 'rgba(248,248,248,.9)'; ctx.lineWidth = 1.5 * d;
    ctx.beginPath(); ctx.arc(bx, by, 14 * d, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx - 22 * d, by); ctx.lineTo(bx - 8 * d, by); ctx.moveTo(bx + 8 * d, by); ctx.lineTo(bx + 22 * d, by);
    ctx.moveTo(bx, by - 22 * d); ctx.lineTo(bx, by - 8 * d); ctx.moveTo(bx, by + 8 * d); ctx.lineTo(bx, by + 22 * d); ctx.stroke();

    // la source
    const tx = cx + Math.cos(TARGET.a) * TARGET.r * R, ty = cy + Math.sin(TARGET.a) * TARGET.r * R;
    const vis = locked ? 1 : inten;
    if (vis > 0.05) {
      const p = (now / 1000) % 1.2 / 1.2;
      ctx.strokeStyle = `rgba(93,255,176,${vis * (1 - p)})`;
      ctx.beginPath(); ctx.arc(tx, ty, (6 + p * 60) * d, 0, TAU); ctx.stroke();
      ctx.fillStyle = `rgba(93,255,176,${vis})`;
      ctx.beginPath(); ctx.arc(tx, ty, 4 * d, 0, TAU); ctx.fill();
    }
    if (locked) {
      ctx.fillStyle = 'rgba(232,250,255,.9)'; ctx.font = `600 ${12 * d}px Poppins, sans-serif`; ctx.textAlign = 'left';
      ctx.fillText('SOURCE · SECTEUR 07', tx + 20 * d, ty - 14 * d);
      ctx.fillStyle = 'rgba(201,207,216,.7)'; ctx.font = `${11 * d}px Poppins, sans-serif`;
      ctx.fillText('08:47:22 UTC · 3 min 42 s', tx + 20 * d, ty + 4 * d);
    }

    outSector.textContent = `0${sectorOf(beam.a)}`;
    outInt.textContent = `${Math.round(locked ? 100 : inten * 100)} %`;
    const interval = 700 - inten * 600;
    if (touched && now - lastBlip > interval) { lastBlip = now; audio.blip(inten); if (inten > 0.5) hud.pulse(); }
    if (!locked && inten > 0.86) { lockT += 16; if (lockT > 650) lock(); } else lockT = 0;
  };

  const lock = () => {
    locked = true; wrap.classList.add('is-locked');
    audio.ping(); audio.beat(0.6); hud.pulse(); field?.pulse(1);
  };

  build(); addEventListener('resize', build);
  ScrollTrigger.create({
    trigger: wrap, start: 'top 80%', end: 'bottom 20%',
    onToggle: (s) => { active = s.isActive; if (active) requestAnimationFrame(frame); hud.setMode(active ? 'signal' : hud.mode); },
  });
}
