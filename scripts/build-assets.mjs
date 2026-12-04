// Optimise les rendus de la cellule (exports Figma, Drive, site) en WebP pour le web.
// Usage : npm run assets
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';

const SRC = 'assets-src';
const OUT = 'public/img';
await mkdir(OUT, { recursive: true });

const jobs = [];
const add = (src, out, { width, height, fit = 'inside', extract, quality = 80 } = {}) =>
  jobs.push(async () => {
    let img = sharp(`${SRC}/${src}`);
    if (extract) img = img.extract(extract);
    if (width || height) img = img.resize({ width, height, fit, withoutEnlargement: true });
    await img.webp({ quality, effort: 6 }).toFile(`${OUT}/${out}.webp`);
    return out;
  });

// Équipage : on recadre le portrait des fiches (noms corrigés en HTML : Wong, Silva).
const crew = ['ripley', 'patel', 'laurent', 'wong', 'silva', 'davis'];
crew.forEach((name, i) =>
  add(`fx/fiche-0${i + 1}.png`, `crew-${name}`, { extract: { left: 275, top: 150, width: 580, height: 400 }, width: 580, quality: 82 })
);

// Matières chrome & identité
add('fx/chrome-liquid-4k.jpg', 'chrome-env', { width: 2048, quality: 78 });
add('figma/da/raw9.jpg', 'chrome-liquid-v', { width: 1200, quality: 78 });
add('figma/da/raw8.png', 'etoile-chrome', { width: 600, quality: 85 });
jobs.push(async () => { await sharp(`${SRC}/figma/da/raw2.png`).trim({ threshold: 30 }).resize({ width: 1400 }).webp({ quality: 90 }).toFile(`${OUT}/logo-chrome.webp`); return 'logo'; });
add('figma/da/export.png', 'planche-da', { width: 1190 });
add('fx/kit-reseaux.png', 'kit-reseaux', { width: 1400 });

// Planète Kepler-452c (photothèque Blender)
add('photo/p8.jpg', 'kepler-surface', { width: 1024, quality: 82 });
add('photo/p4.jpg', 'kepler-fractures', { width: 1024, quality: 82 });
add('photo/p3.jpg', 'kepler-globe', { width: 1013, quality: 82 });
add('photo/p11.jpg', 'kepler-lumineux', { width: 1289, quality: 82 });
add('site/kepler-roche.jpg', 'kepler-roche', { width: 1600 });
add('site/kepler-cristal.jpg', 'kepler-cristal', { width: 1600 });
add('fx/poster-odyssey.png', 'poster-odyssey', { width: 1240 });
add('fx/schema-odyssey.png', 'schema-odyssey', { width: 1200, quality: 88 });

// Documents A4 (communiqués, notes)
for (const d of ['arrivee-orbite', 'alerte-tempete', 'message-silva', 'rapport-anomalie', 'decouverte', 'dementi'])
  add(`fx/doc-${d}.png`, `doc-${d}`, { width: 1190, quality: 80 });

// Tempête solaire
for (let i = 1; i <= 5; i++) add(`fx/tempete-0${i}.png`, `tempete-0${i}`, { width: 1080 });
add('fx/tempete-raw.jpg', 'eruption', { width: 1920, quality: 76 });

// Silva, signal, découverte, crise, premier contact
add('fx/citation-silva.png', 'citation-silva', { width: 1080 });
add('fx/cartographie.png', 'cartographie', { width: 1920, quality: 84 });
add('fx/cartographie-v2.png', 'cartographie-v2', { width: 1920, quality: 84 });
add('fx/visualisation-signal.png', 'visualisation-signal', { width: 1920, quality: 84 });
add('site/secteur7-focus.webp', 'secteur7', { width: 1200 });
add('fx/structure-cristal.png', 'structure-cristal', { width: 1600, quality: 80 });
add('fx/thread-dementi.png', 'thread-dementi', { width: 1080 });
add('fx/kit-reponse.png', 'kit-reponse', { width: 1191 });
add('fx/premier-contact-hd.png', 'premier-contact', { width: 1920, quality: 84 });
add('fx/premier-contact-vertical.png', 'premier-contact-v', { width: 1080, quality: 82 });

const done = await Promise.all(jobs.map((j) => j()));
console.log(`${done.length} images optimisées dans ${OUT}`);
