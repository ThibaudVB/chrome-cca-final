// HUD : horloge UTC de la mission (03/12 09:40 → 04/12 14:05), frise des 14 transmissions,
// onde du signal en bas d'écran, carton plein écran à chaque nouvelle transmission.
const pad = (n) => String(n).padStart(2, '0');
const m = (d, hh, mm) => (d - 3) * 1440 + hh * 60 + mm; // minutes depuis le 03/12 00:00 UTC

// chaque transmission EVT est ancrée sur l'élément du récit qui la raconte
export const EVTS = [
  { id: 'EVT-01', titre: 'Premier contact visuel', t: m(3, 9, 45), sel: '#arrivee' },
  { id: 'EVT-02', titre: 'Incident technique mineur', t: m(3, 11, 1), sel: '.minor' },
  { id: 'EVT-03', titre: 'Message personnel viral', t: m(3, 13, 1), sel: '#silva' },
  { id: 'EVT-04', titre: 'Tempête solaire', t: m(3, 15, 1), sel: '#tempete' },
  { id: 'EVT-05', titre: 'Rapport de fin de journée', t: m(3, 16, 31), sel: '.eod' },
  { id: 'EVT-06', titre: 'Signal anormal', t: m(3, 18, 31), sel: '#signal' },
  { id: 'EVT-07', titre: 'Briefing confidentiel', t: m(3, 19, 46), sel: '#radar' },
  { id: 'EVT-08', titre: 'EVA en direct, secteur 7', t: m(3, 22, 1), sel: '#eva' },
  { id: 'EVT-09', titre: 'Découverte confirmée', t: m(4, 0, 1), sel: '#decouverte' },
  { id: 'EVT-10', titre: 'Manipulation et désinformation', t: m(4, 2, 1), sel: '#crise' },
  { id: 'EVT-11', titre: 'Crise médiatique totale', t: m(4, 3, 31), sel: '#feed' },
  { id: 'EVT-12', titre: 'Accalmie', t: m(4, 5, 31), sel: '#calm' },
  { id: 'EVT-13', titre: 'Le signal retour', t: m(4, 10, 31), sel: '#retour' },
  { id: 'EVT-14', titre: 'Message final de l\'équipage', t: m(4, 14, 1), sel: '#final' },
];
const fmt = (mins) => {
  const tot = Math.max(0, Math.round(mins * 60));
  const d = 3 + Math.floor(tot / 86400), r = tot % 86400;
  return { date: `${pad(d)}/12`, time: `${pad(Math.floor(r / 3600))}:${pad(Math.floor(r / 60) % 60)}:${pad(r % 60)}` };
};

export class Hud {
  constructor() {
    this.dateEl = document.getElementById('hud-date');
    this.timeEl = document.getElementById('hud-time');
    this.evtEl = document.getElementById('hud-evt');
    this.evtName = document.getElementById('hud-evt-name');
    this.canvas = document.getElementById('hud-wave');
    this.ctx = this.canvas.getContext('2d');
    this.label = document.getElementById('wave-label');
    this.cut = document.getElementById('cut');
    this.mode = 'idle';
    this.amp = 0.15; this.ampT = 0.15;
    this.pulseAt = 0;
    this.active = -1;
    this.anchors = [];
    // horloge : huit chiffres qui roulent indépendamment
    this.timeEl.innerHTML = [...'09:40:00'].map((c) => (c === ':' ? '<i>:</i>' : `<b><span>${c}</span></b>`)).join('');
    this.digits = [...this.timeEl.querySelectorAll('b')];
    this.shown = '';
    this.buildFrise();
    this.resize = this.resize.bind(this);
    addEventListener('resize', this.resize);
    this.resize();
  }

  buildFrise() {
    const list = document.getElementById('frise-list');
    this.bubble = document.getElementById('frise-bubble');
    this.fill = document.getElementById('frise-fill');
    this.ticks = EVTS.map((e, i) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      const f = fmt(e.t);
      b.type = 'button';
      b.innerHTML = `<span>${e.id.slice(4)}</span>`;
      b.setAttribute('aria-label', `${e.id}, ${e.titre}, ${f.date} ${f.time} UTC`);
      const show = () => { this.bubble.innerHTML = `<b>${e.id}</b> ${e.titre} · ${f.date} ${f.time} UTC`; this.bubble.style.setProperty('--x', `${(i + 0.5) / EVTS.length * 100}%`); this.bubble.classList.add('on'); };
      const hide = () => this.bubble.classList.remove('on');
      b.addEventListener('pointerenter', show); b.addEventListener('focus', show);
      b.addEventListener('pointerleave', hide); b.addEventListener('blur', hide);
      b.addEventListener('click', () => this.go?.(e.sel));
      li.append(b); list.append(li);
      return li;
    });
  }

  // positions de défilement des ancres, recalculées après chaque refresh de ScrollTrigger
  setAnchors(list) { this.anchors = list; this.updateClock(true); }

  // mode : idle | storm | signal | crystal | fast | flat | final
  setMode(mode) {
    this.mode = mode;
    const labels = { idle: 'liaison stable', storm: 'débit 10 %', signal: 'signal · fréquence inconnue', crystal: 'cycle · 47 s', fast: 'cycle · 4,7 s', flat: 'protocole Éclipse', final: 'fin de transmission' };
    this.label.textContent = labels[mode] || '';
    this.ampT = { idle: .18, storm: .9, signal: .55, crystal: .5, fast: .9, flat: 0, final: .3 }[mode] ?? .2;
  }

  updateClock(silent) {
    const a = this.anchors;
    if (!a.length) return;
    const y = scrollY;
    let i = 0;
    while (i < a.length - 1 && a[i + 1].y <= y) i++;
    const A = a[i], B = a[i + 1];
    const p = B ? Math.min(1, Math.max(0, (y - A.y) / Math.max(1, B.y - A.y))) : 0;
    const mins = y < A.y ? A.t : A.t + (B ? (B.t - A.t) * p : 0);
    const f = fmt(mins);
    this.dateEl.textContent = f.date;
    if (f.time !== this.shown) {
      const prev = this.shown;
      this.shown = f.time;
      const ds = f.time.replace(/:/g, '');
      this.digits.forEach((el, k) => {
        if (prev && prev.replace(/:/g, '')[k] === ds[k]) return;
        el.innerHTML = `<span>${ds[k]}</span>`;
        if (prev) el.firstChild.animate([{ transform: 'translateY(-60%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
      });
    }
    // transmission en cours
    let e = -1;
    for (let k = 0; k < a.length; k++) if (a[k].evt != null && a[k].y <= y + innerHeight * 0.1) e = a[k].evt;
    if (e !== this.active) {
      const forward = e > this.active;
      this.active = e;
      const ev = EVTS[e];
      this.evtEl.textContent = ev ? ev.id : 'Liaison';
      this.evtName.textContent = ev ? ev.titre : 'Centre de Contrôle Aurora';
      this.ticks.forEach((li, k) => { li.classList.toggle('is-on', k === e); li.classList.toggle('is-past', k < e); });
      if (ev && forward && !silent) this.flash(ev);
    }
    // remplissage de la frise entre deux transmissions
    const evA = a.filter((x) => x.evt != null);
    let fill = 0;
    for (let k = 0; k < evA.length; k++) {
      const n = evA[k + 1];
      if (evA[k].y <= y) fill = n ? k + Math.min(1, (y - evA[k].y) / Math.max(1, n.y - evA[k].y)) : k;
    }
    this.fill.style.transform = `scaleX(${Math.min(1, (fill + 0.5) / EVTS.length)})`;
  }

  // carton : l'heure de la transmission traverse l'écran, derrière le contenu
  flash(ev) {
    if (!this.cut || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const f = fmt(ev.t);
    this.cut.innerHTML = `<strong>${f.time}</strong><span>${ev.id} · ${ev.titre} · ${f.date} UTC</span>`;
    this.cut.classList.remove('on'); void this.cut.offsetWidth; this.cut.classList.add('on');
    this.pulse();
  }

  resize() {
    const d = Math.min(devicePixelRatio, 2);
    this.canvas.width = this.canvas.clientWidth * d;
    this.canvas.height = this.canvas.clientHeight * d;
    this.d = d;
  }

  pulse() { this.pulseAt = performance.now(); }

  frame(now) {
    const { ctx, canvas: c, d } = this;
    this.amp += (this.ampT - this.amp) * 0.05;
    ctx.clearRect(0, 0, c.width, c.height);
    const w = c.width, h = c.height, mid = h * 0.55, t = now / 1000;
    const kick = Math.max(0, 1 - (now - this.pulseAt) / 900);
    ctx.lineWidth = 1 * d;
    ctx.strokeStyle = this.mode === 'crystal' || this.mode === 'fast' ? 'rgba(127,246,255,.7)' : 'rgba(201,207,216,.55)';
    ctx.beginPath();
    for (let x = 0; x <= w; x += 2 * d) {
      const u = x / w;
      let y = 0;
      switch (this.mode) {
        case 'storm': y = (Math.random() - 0.5) * 1.4 + Math.sin(u * 40 + t * 9) * 0.3; break;
        case 'signal': y = Math.sin(u * 90 - t * 6) * (u > 0.62 && u < 0.8 ? Math.random() * 1.4 : 0.6); break;
        case 'crystal': { const ph = ((u * 3 + t / 47) % 1); y = Math.exp(-Math.pow((ph - 0.5) * 30, 2)) * 1.6 + Math.sin(u * 200) * 0.05; break; }
        case 'fast': { const ph = ((u * 10 - t / 4.7) % 1 + 1) % 1; y = Math.exp(-Math.pow((ph - 0.5) * 18, 2)) * 1.6 * Math.sign(Math.sin(u * 900)); break; }
        case 'flat': y = 0; break;
        default: y = Math.sin(u * 22 + t * 1.3) * 0.4 + Math.sin(u * 61 - t * 2.1) * 0.2;
      }
      y = y * this.amp + kick * Math.exp(-Math.pow((u - 0.5) * 8, 2)) * Math.sin(u * 120) * 1.2;
      const py = mid - y * h * 0.3;
      x === 0 ? ctx.moveTo(x, py) : ctx.lineTo(x, py);
    }
    ctx.stroke();
  }
}
