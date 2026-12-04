// Acte I en un seul plan : on arrive de l'espace profond sur Kepler-452c, l'Odyssey IV passe,
// puis les six membres d'équipage se placent en orbite autour de la planète. Un clic ouvre leur fiche.
// Biographies : fiches SOC-07 de la cellule (noms corrigés : Wong, Silva).
const CREW = [
  { id: 'ripley', mat: 'AUR-01-CDR', nom: 'Cdt. E. Ripley', fonction: 'Commandante de mission',
    specialite: 'Commandement opérationnel, pilotage de vaisseaux lourds et gestion de crise en milieu hostile.',
    bio: "Vétérane de l'Agence Spatiale Internationale, plus de vingt ans de carrière, trois missions orbitales de longue durée. Choisie parmi 12 000 candidats pour prendre la barre de l'Odyssey IV.",
    mot: 'C\'est elle qui dira « Répondez ».' },
  { id: 'patel', mat: 'AUR-02-SCI', nom: 'Dr. S. Patel', fonction: 'Chef scientifique',
    specialite: 'Astrophysique, spectroscopie atmosphérique et étude des exoplanètes.',
    bio: "A participé à l'analyse des premières signatures atmosphériques inhabituelles de Kepler-452c, détectées en 2047. Dirige le programme scientifique de la mission.",
    mot: 'Pleure devant les spectres. On le comprend.' },
  { id: 'laurent', mat: 'AUR-03-EVA', nom: 'Lt. A. Laurent', fonction: 'Pilote EVA',
    specialite: "Sorties extravéhiculaires, pilotage de modules d'atterrissage et exploration de terrain.",
    bio: "Ancien pilote d'essai, spécialiste des environnements extrêmes. Guide les sorties de l'équipage et ouvre la voie à travers des reliefs inexplorés comme la vallée d'Aurélia.",
    mot: 'Le premier à avoir vu le reflet à 200 mètres.' },
  { id: 'wong', mat: 'AUR-04-ENG', nom: 'Spc. T. Wong', fonction: 'Ingénieure de bord',
    specialite: 'Maintenance structurelle et systèmes de survie.',
    bio: "A participé à l'assemblage en orbite de l'Odyssey IV et connaît chacun de ses 340 mètres. Garante du bouclier anti-radiations et des modules à gravité artificielle.",
    mot: 'A réparé le capteur du module 3 en moins de quatre heures, puis est partie en EVA.' },
  { id: 'silva', mat: 'AUR-05-MED', nom: 'Dr. E. Silva', fonction: 'Médecin de bord',
    specialite: 'Médecine spatiale longue durée, physiologie humaine et suivi psychologique.',
    bio: "Pionnière de la médecine spatiale interstellaire. Veille sur la santé physique et mentale des six membres d'équipage depuis leur départ de la Terre.",
    mot: 'Partie de chez elle il y a deux ans, jour pour jour.' },
  { id: 'davis', mat: 'AUR-06-COM', nom: 'Spc. N. Davis', fonction: 'Officier communications',
    specialite: 'Télécommunications longue portée, télémétrie et gestion des flux de données.',
    bio: "Trait d'union entre l'Odyssey IV et les huit milliards d'habitants de la Terre. Gère toutes les liaisons avec le Centre de Contrôle Aurora.",
    mot: 'Notre homologue à bord. Il comprend ce qu\'on vit à chaque transmission.' },
];

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const range = (p, a, b) => clamp((p - a) / (b - a));
const ease = (t) => 1 - Math.pow(1 - t, 3);

export function initArrival({ gsap, ScrollTrigger, audio, planet, mobile, reduced, hud }) {
  const stage = document.getElementById('orbit');
  const ring = document.getElementById('orbit-ring');
  const fiche = document.getElementById('orbit-fiche');
  const copy = document.getElementById('orbit-copy');
  const head = document.getElementById('orbit-head');
  const ship = document.getElementById('orbit-ship');
  const label = document.getElementById('orbit-scroll');

  const items = CREW.map((m, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'orbit__member';
    b.setAttribute('role', 'listitem');
    b.setAttribute('aria-label', `${m.nom}, ${m.fonction} : ouvrir la fiche`);
    b.innerHTML = `<span class="orbit__face"><img src="/img/crew-${m.id}.webp" alt="" /></span><span class="orbit__name">${m.nom}<small>${m.fonction}</small></span>`;
    b.addEventListener('click', () => open(i));
    b.addEventListener('pointerenter', () => { hover = i; audio.tone(660 + i * 90, { peak: 0.025, d: 0.18 }); });
    b.addEventListener('pointerleave', () => { hover = -1; });
    ring.append(b);
    return { el: b, a: (i / CREW.length) * Math.PI * 2 };
  });

  let current = -1, hover = -1;
  function open(i) {
    const m = CREW[i];
    current = i;
    fiche.innerHTML = `
      <button type="button" class="orbit__close" aria-label="Fermer la fiche">Fermer</button>
      <div class="orbit__photo"><img src="/img/crew-${m.id}.webp" alt="Portrait : ${m.nom}" /></div>
      <p class="orbit__mat">${m.mat} · fiche 0${i + 1} sur 06</p>
      <h4>${m.nom}</h4>
      <p class="orbit__fn">${m.fonction}</p>
      <dl>
        <dt>Spécialité</dt><dd>${m.specialite}</dd>
        <dt>Biographie</dt><dd>${m.bio}</dd>
        <dt>En deux mots</dt><dd>${m.mot}</dd>
      </dl>`;
    fiche.hidden = false;
    stage.classList.add('has-fiche');
    fiche.classList.remove('is-in'); void fiche.offsetWidth; fiche.classList.add('is-in');
    items.forEach((it, k) => it.el.classList.toggle('is-current', k === i));
    fiche.querySelector('.orbit__close').addEventListener('click', close);
    audio.ping(); hud.pulse();
  }
  function close() {
    if (current < 0) return;
    const k = current; current = -1;
    fiche.hidden = true;
    stage.classList.remove('has-fiche');
    items.forEach((it) => it.el.classList.remove('is-current'));
    items[k].el.focus({ preventScroll: true });
  }
  addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });

  // ─── chorégraphie au défilement (scène épinglée) ───
  let prog = 0, spin = 0, crewIn = 0;
  ScrollTrigger.create({
    trigger: stage, start: 'top top', end: mobile ? '+=240%' : '+=300%', pin: true, scrub: true,
    onUpdate: (s) => { prog = s.progress; },
    onLeave: close,
    onLeaveBack: close,
  });

  let lastT = performance.now();
  gsap.ticker.add(() => {
    const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    const r = stage.getBoundingClientRect();
    const visible = r.bottom > 0 && r.top < innerHeight;
    if (!visible) return;
    const p = prog;

    // 1 · approche : la planète arrive du fond de l'espace
    const approach = ease(range(p, 0, 0.32));
    const settle = ease(range(p, 0.42, 0.6));
    planet.set({
      x: mobile ? 0 : 1.35 - 0.45 * settle,
      y: mobile ? 0.25 : 0,
      z: -34 + 34 * approach - 1.2 * settle,
      marker: 0,
    });
    label.style.opacity = String(1 - range(p, 0.12, 0.26));

    // 2 · l'Odyssey IV traverse le champ, au premier plan
    const sp = range(p, 0.2, 0.5);
    ship.style.opacity = String(Math.sin(sp * Math.PI));
    ship.style.transform = `translate3d(${-70 + 190 * sp}vw, ${-8 + 18 * sp}vh, 0) rotate(${-8 + 6 * sp}deg) scale(${0.7 + 0.6 * sp})`;

    // 3 · la transmission laisse la place à l'équipage
    const swap = range(p, 0.4, 0.52);
    copy.style.opacity = String(1 - swap);
    copy.style.transform = `translate3d(0, ${-60 * swap}px, 0)`;
    copy.style.visibility = swap >= 1 ? 'hidden' : 'visible';
    head.style.opacity = String(range(p, 0.5, 0.62));
    head.style.transform = `translate3d(0, ${30 * (1 - range(p, 0.5, 0.62))}px, 0)`;
    head.style.pointerEvents = p > 0.5 ? 'auto' : 'none';

    // 4 · six visages se placent en orbite, l'un après l'autre
    crewIn = range(p, 0.48, 0.78);
    const speed = hover >= 0 || current >= 0 ? 0.02 : 0.12;
    if (!reduced) spin += dt * speed;
    const R = mobile ? 2.1 : 2.75;
    const tilt = mobile ? 0.38 : 0.3;
    items.forEach((it, i) => {
      const local = ease(clamp(crewIn * 1.6 - i * 0.12));
      const ang = it.a + spin + p * 2.2;
      const rr = R * local;
      const x = Math.cos(ang) * rr, z = Math.sin(ang) * rr, y = Math.sin(ang) * rr * tilt - 0.05;
      const s = planet.project(x, y, z);
      const front = z > -0.2;
      const hidden = !front && Math.hypot(x, y) < 1.55;
      const depth = 0.72 + 0.28 * ((z / R) + 1) / 2;
      const el = it.el;
      el.style.transform = `translate3d(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${(depth * (0.4 + 0.6 * local)).toFixed(3)})`;
      el.style.opacity = String(local <= 0.01 ? 0 : hidden ? 0.08 : front ? 1 : 0.45);
      el.style.zIndex = front ? '3' : '1';
      el.tabIndex = local > 0.5 && !hidden ? 0 : -1;
      el.classList.toggle('is-back', !front);
    });
    ring.style.pointerEvents = crewIn > 0.3 ? 'auto' : 'none';
  });
}
