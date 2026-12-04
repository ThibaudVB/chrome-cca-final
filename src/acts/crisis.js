// Acte V : protocole Éclipse. Compteur d'appels, rumeurs caviardées, vrai ou faux à glisser.
export function initCrisis({ gsap, ScrollTrigger, audio, hud }) {
  const body = document.body;

  // bascule Éclipse sur toute la durée de la crise (jusqu'à l'accalmie incluse)
  ScrollTrigger.create({
    trigger: '#crise', start: 'top 55%', endTrigger: '#calm', end: 'top 40%',
    onToggle: (s) => {
      body.classList.toggle('eclipse', s.isActive);
      audio.mood(s.isActive ? 'eclipse' : 'calm');
      hud.setMode(s.isActive ? 'flat' : 'idle');
    },
  });

  // compteur +2000 %
  const calls = document.getElementById('calls');
  const o = { v: 0 };
  gsap.to(o, {
    v: 2000, ease: 'power2.in',
    scrollTrigger: { trigger: '#feed', start: 'top 80%', end: 'center center', scrub: 0.5 },
    onUpdate: () => { calls.textContent = `+${Math.round(o.v).toLocaleString('fr-FR')} %`; },
  });
  gsap.from('.feed__list li', { opacity: 0, x: 40, stagger: 0.12, scrollTrigger: { trigger: '#feed', start: 'top 60%' } });

  // vrai ou faux
  const deck = document.getElementById('deck');
  const cards = [...deck.querySelectorAll('.vcard')].reverse();
  const score = document.getElementById('verdict-score');
  let good = 0, done = 0, busy = false;
  cards.forEach((c, i) => { c.style.zIndex = i; c.style.transform = `translateY(${(cards.length - 1 - i) * -8}px) scale(${1 - (cards.length - 1 - i) * 0.03})`; });
  const top = () => cards.filter((c) => !c.dataset.done).at(-1);

  let pending = null;
  const judge = (card, vote) => {
    // un clic pendant l'explication passe directement à la carte suivante
    if (busy) { if (pending) { const p = pending; pending = null; p.kill(); p.vars.onComplete(); } return; }
    if (!card) return;
    busy = true;
    const ok = card.dataset.answer === vote;
    good += ok; done++;
    card.dataset.done = 1;
    const stamp = document.createElement('span');
    stamp.className = 'vcard__stamp';
    stamp.textContent = card.dataset.answer;
    card.append(stamp);
    const why = document.createElement('span');
    why.className = 'vcard__why';
    why.textContent = (ok ? 'Bien vu. ' : 'Raté. ') + card.dataset.why;
    card.firstChild.after(why);
    audio.tone(ok ? 1320 : 180, { type: ok ? 'sine' : 'square', peak: ok ? 0.06 : 0.03, d: 0.4 });
    score.textContent = `${good} / ${done} bonnes réponses`;
    const fly = () => gsap.to(card, {
      x: vote === 'vrai' ? innerWidth : -innerWidth, rotate: vote === 'vrai' ? 18 : -18, duration: 0.6, ease: 'power3.in',
      onComplete: () => { card.style.visibility = 'hidden'; },
    });
    pending = gsap.delayedCall(2.6, () => {
      pending = null; busy = false; fly();
      if (done === cards.length) score.textContent = good === cards.length ? 'Sans faute. Vous pouvez rejoindre la cellule.' : `${good} / ${done}. Vérifiez toujours avant de partager.`;
    });
  };

  document.querySelectorAll('.vbtn').forEach((b) => b.addEventListener('click', () => judge(top(), b.dataset.vote)));

  let sx = 0, cur = null;
  deck.addEventListener('pointerdown', (e) => {
    const c = top();
    if (!c || busy || !c.contains(e.target)) return;
    cur = c; sx = e.clientX; c.setPointerCapture(e.pointerId);
  });
  deck.addEventListener('pointermove', (e) => {
    if (!cur) return;
    const dx = e.clientX - sx;
    cur.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`;
  });
  const end = (e) => {
    if (!cur) return;
    const dx = e.clientX - sx, c = cur;
    cur = null;
    if (Math.abs(dx) > 110) judge(c, dx > 0 ? 'vrai' : 'faux');
    else gsap.to(c, { x: 0, rotate: 0, duration: 0.4, clearProps: 'transform' });
  };
  deck.addEventListener('pointerup', end); deck.addEventListener('pointercancel', end);

  // « Six sur six » avec le son
  const six = document.querySelector('#sixsix video');
  document.getElementById('btn-sixsix').addEventListener('click', () => {
    if (!six.src) six.src = six.dataset.src;
    six.muted = false; six.currentTime = 0; six.play();
    six.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
}
