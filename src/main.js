import '@fontsource/poppins/latin-400.css';
import '@fontsource/poppins/latin-500.css';
import '@fontsource/poppins/latin-600.css';
import '@fontsource/poppins/latin-700.css';
import './styles.css';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

import { Field } from './gl/field.js';
import { Planet } from './gl/planet.js';
import { Audio } from './core/audio.js';
import { Hud, EVTS } from './core/hud.js';
import { initArrival } from './acts/arrival.js';
import { initMotion } from './core/motion.js';
import { initStorm } from './acts/storm.js';
import { initRadar } from './acts/radar.js';
import { initDiscovery } from './acts/discovery.js';
import { initCrisis } from './acts/crisis.js';
import { initRetour } from './acts/retour.js';
import { initEarth } from './acts/earth.js';

gsap.registerPlugin(ScrollTrigger);
history.scrollRestoration = 'manual';
scrollTo(0, 0);

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = innerWidth < 900;
const body = document.body;

// ─── Moteurs ───────────────────────────────────────────────────
const audio = new Audio();
const hud = new Hud();
const field = new Field($('#gl-field'), { envSrc: '/img/chrome-env.webp', scale: mobile ? 0.5 : 0.62 });
const planet = new Planet($('#gl-planet'), { surface: '/img/kepler-surface.webp', fractures: '/img/kepler-fractures.webp' });
if (!field.ok) $('#gl-field').style.display = 'none';

const lenis = new Lenis({ duration: reduced ? 0 : 1.25, smoothWheel: !reduced, wheelMultiplier: 0.9 });
lenis.stop();
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

const ctx = { gsap, ScrollTrigger, audio, hud, field, planet, reduced, mobile, lenis };
window.__aurora = ctx; // inspection depuis la console

// boucle de rendu commune
let last = 0;
gsap.ticker.add(() => {
  const now = performance.now();
  if (reduced && now - last < 120) return;
  last = now;
  field.frame(now);
  planet.frame(now);
  hud.frame(now);
});
lenis.on('scroll', (e) => { hud.updateClock(); field.velocity(e.velocity); planet.velocity(e.velocity); });

// ─── Préchargement ─────────────────────────────────────────────
const critical = ['/img/chrome-env.webp', '/img/kepler-surface.webp', '/img/kepler-fractures.webp', '/img/logo-chrome.webp', '/img/etoile-chrome.webp',
  '/img/schema-odyssey.webp', '/img/crew-ripley.webp', '/img/crew-patel.webp', '/img/crew-laurent.webp', '/img/crew-wong.webp', '/img/crew-silva.webp', '/img/crew-davis.webp', '/img/eruption.webp'];
let loaded = 0;
const pct = $('#boot-pct'), bar = $('#boot-bar');
const progress = () => {
  loaded++;
  const p = Math.round((loaded / (critical.length + 1)) * 100);
  gsap.to({ v: +pct.textContent }, { v: p, duration: 0.4, onUpdate() { pct.textContent = Math.round(this.targets()[0].v); } });
  bar.style.width = `${p}%`;
};
Promise.all([
  ...critical.map((src) => new Promise((r) => { const i = new Image(); i.onload = i.onerror = () => { progress(); r(); }; i.src = src; })),
  document.fonts.ready.then(progress),
]).then(() => {
  pct.textContent = '100';
  $('#btn-liaison').disabled = false;
  $('#btn-silent').disabled = false;
  bar.style.width = '100%';
  $('.boot__label').textContent = 'Signal acquis';
  if (new URLSearchParams(location.search).has('direct')) start(false);
});

const start = (withSound) => {
  if (withSound) { audio.toggle(true); $('#btn-sound').setAttribute('aria-pressed', 'true'); audio.ping(); audio.mood('hero'); }
  $('#boot').classList.add('is-gone');
  body.classList.remove('is-loading');
  body.classList.add('is-live');
  lenis.start();
  hud.setMode('idle');
  hud.updateClock();
  intro();
};
$('#btn-liaison').addEventListener('click', () => start(true));
$('#btn-silent').addEventListener('click', () => start(false));

// ─── Intro ─────────────────────────────────────────────────────
const title = $('.hero__title');
title.setAttribute('aria-label', title.textContent);
title.innerHTML = [...title.textContent].map((c) => `<span class="split-char" aria-hidden="true">${c}</span>`).join('');
gsap.set('.split-char', { yPercent: 110, rotateX: -80, opacity: 0 });
function intro() {
  field.set({ morph: 0, alpha: 1, shiftX: mobile ? 0 : 0.95, shiftY: 0 });
  gsap.timeline()
    .to('.split-char', { yPercent: 0, rotateX: 0, opacity: 1, duration: 1.6, ease: 'expo.out', stagger: 0.07 })
    .to('.act--hero [data-reveal]', { opacity: 1, y: 0, duration: 1.2, ease: 'power3.out', stagger: 0.12 }, '-=1.1');
}

// ─── Révélations génériques ────────────────────────────────────
$$('[data-reveal]').forEach((el) => {
  if (el.closest('.act--hero')) return;
  gsap.to(el, { opacity: 1, y: 0, duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 85%' } });
});
$$('.chapter-title').forEach((el) => {
  gsap.from(el.children, { opacity: 0, y: 60, duration: 1.4, ease: 'expo.out', stagger: 0.12, scrollTrigger: { trigger: el, start: 'top 60%' } });
});
$$('.doc').forEach((el) => {
  gsap.from(el, { opacity: 0, y: 80, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 92%' } });
});

// machine à écrire
$$('[data-type]').forEach((el) => {
  const target = el.querySelector('blockquote, p:not(.transmission__from)') || el;
  const full = target.textContent.trim();
  target.setAttribute('aria-label', full);
  target.textContent = '';
  const caret = document.createElement('span');
  caret.className = 'caret'; caret.textContent = '▍'; caret.setAttribute('aria-hidden', 'true');
  ScrollTrigger.create({
    trigger: el, start: 'top 75%', once: true,
    onEnter: () => {
      if (reduced) { target.textContent = full; return; }
      let i = 0;
      target.append(caret);
      const step = () => {
        i += full[i] === ' ' ? 1 : 2;
        target.textContent = full.slice(0, i);
        target.append(caret);
        if (i % 6 === 0) audio.tick();
        if (i < full.length) setTimeout(step, 22); else setTimeout(() => caret.remove(), 1500);
      };
      audio.ping(); hud.pulse(); step();
    },
  });
});

// mots qui s'allument au défilement
$$('[data-words]').forEach((el) => {
  el.innerHTML = el.textContent.split(/(\s+)/).map((w) => (w.trim() ? `<span class="w">${w}</span>` : w)).join('');
  const ws = $$('.w', el);
  ScrollTrigger.create({
    trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: true,
    onUpdate: (s) => ws.forEach((w, i) => w.classList.toggle('on', i / ws.length < s.progress * 1.05)),
  });
});

// lignes (lettre, message final)
const lineReveal = (sel, items) => ScrollTrigger.create({
  trigger: sel, start: 'top 70%', end: 'bottom 55%', scrub: true,
  onUpdate: (s) => items.forEach((p, i) => p.classList.toggle('on', i / items.length < s.progress * 1.08)),
});
lineReveal('.letter', $$('.letter p'));
lineReveal('#final-msg', $$('#final-msg p'));

// compteurs
$$('[data-count]').forEach((el) => {
  const to = +el.dataset.count, o = { v: 0 };
  const fmt = (v) => (el.hasAttribute('data-sep') ? Math.round(v).toLocaleString('fr-FR') : Math.round(v));
  if (to === 0) { el.textContent = '0'; return; }
  gsap.to(o, { v: to, duration: 2.2, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 85%' }, onUpdate: () => { el.textContent = fmt(o.v); } });
});

// ─── Ambiances par acte ────────────────────────────────────────
// Les scènes 3D forment une machine à états : la scène active est toujours la dernière
// dont le début est franchi. Robuste aux sauts (rail des chapitres, retour arrière rapide).
const scenes = [];
let activeScene = null;
const scene = (trigger, enter, opts = {}) => {
  scenes.push({ st: ScrollTrigger.create({ trigger, start: opts.start || 'top 55%' }), enter });
};
const syncScene = () => {
  const y = scrollY;
  const passed = scenes.filter((sc) => sc.st.start <= y + 1).sort((a, b) => a.st.start - b.st.start);
  const cur = passed.at(-1) || scenes[0];
  if (cur === activeScene) return;
  activeScene = cur;
  // état cumulatif : chaque scène n'écrit que ce qui change, on rejoue donc toutes celles déjà franchies
  (passed.length ? passed : [cur]).forEach((sc) => sc.enter());
};

scene('#liaison', () => { field.set({ morph: 0, alpha: 1, zoom: mobile ? 0.55 : 1, shiftX: mobile ? 0 : 0.95, shiftY: mobile ? 1.2 : 0 }); planetOn(false); audio.mood('hero'); hud.setMode('idle'); }, { start: 'top top' });
scene('#arrivee', () => { field.set({ alpha: 0 }); planetOn(true); planet.set({ x: 1.35, y: 0, z: -34, marker: 0 }); audio.mood('calm'); }, { start: 'top 40%' });
scene('.docs-strip', () => { planet.set({ x: 2.6, y: -0.2, z: -3 }); });
scene('.minor', () => { planetOn(false); field.set({ alpha: 0 }); });
scene('#silva', () => { planetOn(false); field.set({ alpha: 0 }); hud.setMode('idle'); });
scene('#signal .chapter-title', () => { field.set({ alpha: 0 }); planetOn(true); planet.set({ x: 0, y: 0, z: -2, marker: 1 }); audio.mood('signal'); });
scene('#radar', () => { planetOn(false); });
scene('#nova', () => { field.set({ morph: 1, alpha: mobile ? 0.45 : 0.95, zoom: mobile ? 0.7 : 1, shiftX: mobile ? 0 : -1.25, shiftY: -0.2, cycle: 47, glow: 1 }); audio.mood('crystal'); hud.setMode('crystal'); });
scene('#dark', () => { field.set({ alpha: 0 }); });
scene('#crise', () => { field.set({ alpha: 0 }); audio.mood('eclipse'); hud.setMode('flat'); });
scene('#calm', () => { audio.mood('calm'); hud.setMode('idle'); }, { start: 'top 40%' });
scene('#retour-stage', () => { field.set({ morph: 1, alpha: mobile ? 0.5 : 0.9, zoom: mobile ? 0.7 : 1, shiftX: mobile ? 0 : 1.8, shiftY: 0.1, cycle: 4.7, glow: 1.4 }); audio.mood('crystal'); hud.setMode('fast'); planetOn(false); });
scene('#ripley', () => { field.set({ alpha: 0 }); });
scene('#contact', () => { field.set({ alpha: 0 }); });
scene('.earth', () => { field.set({ morph: 1, alpha: mobile ? 0.35 : 1, shiftX: mobile ? 0 : 1.55, shiftY: mobile ? 1.1 : 0.85, zoom: mobile ? 0.5 : 0.62, cycle: 4.7, glow: 1.3 }); audio.mood('crystal'); hud.setMode('fast'); });
scene('#final-stage', () => { field.set({ morph: 0, alpha: mobile ? 0.4 : 0.9, zoom: mobile ? 0.6 : 0.8, shiftX: mobile ? 0 : 1.75, shiftY: 0.15 }); audio.mood('final'); hud.setMode('final'); });
scene('.final__faces', () => { field.set({ alpha: 0 }); }, { start: 'top 75%' });

function planetOn(on) {
  planet.running = on || planet.running;
  $('#gl-planet').style.opacity = on ? 1 : 0;
  clearTimeout(planetOn.t);
  if (!on) planetOn.t = setTimeout(() => { planet.running = false; }, 1500);
  else planet.running = true;
}
planet.bindDrag($('#orbit'));


// ─── Vidéos : chargement paresseux, lecture à l'écran ──────────
const vids = $$('video[data-src]');
const io = new IntersectionObserver((entries) => entries.forEach((e) => {
  const v = e.target;
  if (e.isIntersecting) {
    if (!v.src) { v.src = v.dataset.src; v.load(); }
    if (v.muted && !reduced) v.play().catch(() => {});
  } else if (!v.paused) v.pause();
}), { rootMargin: '200px 0px', threshold: 0.15 });
vids.forEach((v) => io.observe(v));

// ─── Visionneuse de documents ──────────────────────────────────
const viewer = $('#viewer');
$$('.doc').forEach((d) => {
  d.tabIndex = 0;
  d.setAttribute('role', 'button');
  const open = () => {
    $('#viewer-img').src = d.dataset.doc;
    $('#viewer-img').alt = d.dataset.title;
    $('#viewer-title').textContent = d.dataset.title;
    viewer.showModal(); lenis.stop(); audio.tone(990, { peak: 0.04, d: 0.2 });
  };
  d.addEventListener('click', open);
  d.addEventListener('keydown', (e) => { if (e.key === 'Enter') open(); });
});
const close = () => { viewer.close(); };
$('#viewer-close').addEventListener('click', close);
viewer.addEventListener('click', (e) => { if (e.target === viewer) close(); });
viewer.addEventListener('close', () => lenis.start());

// ─── Outils du HUD ─────────────────────────────────────────────
$('#btn-notes').addEventListener('click', (e) => {
  const on = body.classList.toggle('notes-on');
  e.currentTarget.setAttribute('aria-pressed', on);
  audio.tone(on ? 1175 : 587, { peak: 0.05, d: 0.25 });
});
$('#btn-sound').addEventListener('click', (e) => {
  const on = audio.toggle();
  e.currentTarget.setAttribute('aria-pressed', on);
});
$('.hud__logo').addEventListener('click', (e) => { e.preventDefault(); lenis.scrollTo(0, { duration: 2.2 }); });
hud.go = (sel) => { audio.tone(1320, { peak: 0.03, d: 0.15 }); lenis.scrollTo(sel, { duration: 2.4, offset: 2 }); };

// ancres de l'horloge : l'heure UTC avance d'une transmission à l'autre au rythme du défilement
const anchorST = [
  { st: ScrollTrigger.create({ trigger: '#liaison', start: 'top top' }), t: 9 * 60 + 40 },
  ...EVTS.map((e, i) => ({ st: ScrollTrigger.create({ trigger: e.sel, start: 'top 50%' }), t: e.t, evt: i })),
  { st: ScrollTrigger.create({ trigger: '#credits', start: 'top 50%' }), t: EVTS.at(-1).t + 4 },
];
const syncAnchors = () => hud.setAnchors(anchorST.map((a) => ({ y: Math.max(0, a.st.start), t: a.t, evt: a.evt })).sort((a, b) => a.y - b.y));
$('#btn-replay').addEventListener('click', () => lenis.scrollTo(0, { duration: 5, easing: (t) => 1 - Math.pow(1 - t, 4) }));

// ─── Actes interactifs ─────────────────────────────────────────
initArrival(ctx);
initMotion(ctx);
initStorm(ctx);
initRadar(ctx);
initDiscovery(ctx);
initCrisis(ctx);
initRetour(ctx);
initEarth(ctx);

// les sections épinglées (équipage, carrousel) décalent tout ce qui suit : on recalcule dans l'ordre du document
ScrollTrigger.sort();
ScrollTrigger.addEventListener('refresh', () => { lenis.resize(); activeScene = null; syncScene(); syncAnchors(); });
lenis.on('scroll', syncScene);
ScrollTrigger.refresh();
addEventListener('load', () => ScrollTrigger.refresh());
// images paresseuses, polices, vidéos : dès que la hauteur du document bouge, on recale les déclencheurs
{
  let lastH = 0, t;
  new ResizeObserver(() => {
    const h = document.querySelector('main')?.scrollHeight || document.body.scrollHeight;
    if (Math.abs(h - lastH) < 2) return;
    lastH = h; lenis.resize(); clearTimeout(t); t = setTimeout(() => ScrollTrigger.refresh(), 200);
  }).observe(document.querySelector('main') || document.body);
}
document.fonts.ready.then(() => ScrollTrigger.refresh());
