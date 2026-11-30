import { rng } from './geometry.js';

/* ------------------------------------------------------------------ *
 * Hand-drawn jacaranda sprigs, generated as inline SVG so the painting
 * can break out of its frame at the top-right and bottom-left corners.
 * ------------------------------------------------------------------ */

function cubicAt(p, t) {
  const u = 1 - t;
  const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return [a * p[0][0] + b * p[1][0] + c * p[2][0] + d * p[3][0], a * p[0][1] + b * p[1][1] + c * p[2][1] + d * p[3][1]];
}

function blossom(x, y, s, rot, r, alt) {
  const petals = [];
  for (let i = 0; i < 5; i++) {
    const a = rot + i * 72 + (r() - 0.5) * 10;
    petals.push(
      `<ellipse cx="${(8.6 * s).toFixed(2)}" cy="0" rx="${(9.4 * s).toFixed(2)}" ry="${(4.7 * s).toFixed(2)}" transform="rotate(${a.toFixed(1)})" fill="url(#${alt ? 'pg2' : 'pg1'})" opacity="${(0.82 + r() * 0.18).toFixed(2)}"/>`,
    );
  }
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${petals.join('')}<circle r="${(2.2 * s).toFixed(2)}" fill="#f4e2b4" opacity=".95"/></g>`;
}

function leaf(x, y, ang, len, r) {
  return `<path d="M0 0 Q ${(len * 0.45).toFixed(1)} ${(-len * 0.3).toFixed(1)} ${len.toFixed(1)} 0 Q ${(len * 0.45).toFixed(1)} ${(len * 0.3).toFixed(1)} 0 0Z" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang.toFixed(1)})" fill="${r() > 0.5 ? '#63735f' : '#7a8a6d'}" opacity=".82"/>`;
}

export function sprigSVG(seed = 7) {
  const r = rng(seed);
  const main = [[318, -14], [268, 54], [160, 120], [40, 204]];
  const branches = [
    [[main[0][0] - 60, main[0][1] + 74], [214, 58], [166, 52], [118, 34]],
    [[214, 86], [154, 92], [104, 104], [58, 92]],
    [[128, 142], [104, 188], [78, 232], [40, 268]],
  ];

  let stems = `<path d="M${main[0]} C ${main[1]} ${main[2]} ${main[3]}" fill="none" stroke="#5d4668" stroke-width="2.6" stroke-linecap="round" opacity=".92"/>`;
  const parts = [];

  branches.forEach((b, bi) => {
    stems += `<path d="M${b[0]} C ${b[1]} ${b[2]} ${b[3]}" fill="none" stroke="#5d4668" stroke-width="${bi === 2 ? 1.7 : 2.1}" stroke-linecap="round" opacity=".88"/>`;
    const end = b[3];
    parts.push(blossom(end[0], end[1], 1.05 + r() * 0.5, r() * 60, r, bi % 2 === 0));
    parts.push(blossom(end[0] + 16 - r() * 26, end[1] + -8 + r() * 22, 0.7 + r() * 0.32, r() * 60, r, bi % 2 === 1));
    for (let t = 0.2; t < 0.92; t += 0.16) {
      const p = cubicAt(b, t);
      const q = cubicAt(b, Math.min(0.99, t + 0.03));
      const ang = (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI;
      parts.push(leaf(p[0], p[1], ang + 64 + r() * 18, 15 + r() * 10, r));
      parts.push(leaf(p[0], p[1], ang - 64 - r() * 18, 15 + r() * 10, r));
      if (t > 0.34 && t < 0.8) {
        parts.push(blossom(p[0] + 10 - r() * 20, p[1] - 4 + r() * 12, 0.78 + r() * 0.34, r() * 60, r, r() > 0.5));
        parts.push(blossom(p[0] - 12 + r() * 20, p[1] + 8 - r() * 14, 0.6 + r() * 0.28, r() * 60, r, r() > 0.5));
      }
    }
  });

  for (let t = 0.1; t < 1.0; t += 0.13) {
    const p = cubicAt(main, t);
    const q = cubicAt(main, Math.min(0.99, t + 0.02));
    const ang = (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI;
    parts.push(leaf(p[0], p[1], ang + 58 + r() * 22, 17 + r() * 12, r));
    parts.push(leaf(p[0], p[1], ang - 58 - r() * 22, 17 + r() * 12, r));
    if (r() > 0.55) parts.push(blossom(p[0] + (r() - 0.5) * 22, p[1] + (r() - 0.5) * 22, 0.55 + r() * 0.35, r() * 60, r, r() > 0.5));
  }

  const end = main[3];
  parts.push(blossom(end[0], end[1], 1.15, r() * 60, r, false));
  parts.push(blossom(end[0] - 26, end[1] - 16, 0.86, r() * 60, r, true));
  parts.push(blossom(end[0] + 8, end[1] + 24, 0.72, r() * 60, r, false));

  return `<svg viewBox="0 0 340 300" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="pg1" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#6b4d9d"/><stop offset=".55" stop-color="#a487cc"/><stop offset="1" stop-color="#e2d0f3"/>
      </linearGradient>
      <linearGradient id="pg2" x1="1" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#8d6fb9"/><stop offset=".6" stop-color="#c3a8e2"/><stop offset="1" stop-color="#f0e2fa"/>
      </linearGradient>
    </defs>
    ${stems}
    ${parts.join('')}
  </svg>`;
}

/* ------------------------------------------------------------------ */

const pageData = [
  {
    plate: 'PLATE 01 / 02',
    place: 'LONDON, 1893',
    title: 'The Studio',
    deck: 'An illustrated magazine of fine and applied art.',
    body:
      'Founded in 1893 by Charles Holme, The Studio gave the Aesthetic and Arts and Crafts movements a printed home. Its peacock cover — all sweeping line and negative space — became one of the most imitated images of the decade, and copies reached Sydney booksellers within the year.',
    note:
      'ARCHIVE No. 1893-A · Cover illustration, The Studio, Vol. I. Ink on paper, 25 × 31 cm. On loan from a private collection for the spring window.',
    alt: 'The Studio, 1893 — black and white art nouveau peacock cover',
    src: 'studio',
    caption: 'THE PEACOCK COVER · 1893',
  },
  {
    plate: 'PLATE 02 / 02',
    place: 'NEW YORK, 1912',
    title: 'Vogue',
    deck: 'The watercolour cover, and the fashion plate as art.',
    body:
      'By 1912 Vogue had turned its cover over to painters. This spring number — a woman in lilac, a jacaranda branch at her shoulder — sits between the fashion plate and the gallery wall, printed in five colours on heavy coated stock.',
    note:
      'ARCHIVE No. 1912-C · Cover, Vogue, 1 April 1912. Watercolour and gouache, 22 × 29 cm. A reader’s pencil mark survives at the lower right.',
    alt: 'Vogue, 1912 — vintage watercolour cover',
    src: 'vogue',
    caption: 'THE SPRING NUMBER · 1912',
  },
];

export function createOverlays({ T, onOpen, onClose }) {
  const root = document.createElement('div');
  root.className = 'overlays';

  const sprigs = `
    <div class="sprig-wrap back tr"><div class="sprig rot-tr">${sprigSVG(21)}</div></div>
    <div class="sprig-wrap back bl"><div class="sprig rot-bl">${sprigSVG(34)}</div></div>
    <div class="sprig-wrap front tr"><div class="sprig rot-tr">${sprigSVG(7)}</div></div>
    <div class="sprig-wrap front bl"><div class="sprig rot-bl">${sprigSVG(12)}</div></div>`;

  const petals = Array.from({ length: 14 }, (_, i) => {
    const r = rng(100 + i * 13);
    return `<i class="falling-petal" style="--x:${(r() * 100).toFixed(1)}%;--d:${(9 + r() * 9).toFixed(1)}s;--delay:${(-r() * 14).toFixed(1)}s;--s:${(0.5 + r() * 0.8).toFixed(2)};--rot:${(r() * 360).toFixed(0)}deg"></i>`;
  }).join('');

  root.innerHTML = `
  <section class="overlay overlay-harbour" aria-hidden="true" aria-label="Under the jacaranda">
    <div class="overlay-scrim"></div>
    <div class="harbour-stage">
      <div class="painting-stage">
        <div class="painting-meta">PLATE III <span>·</span> SYDNEY HARBOUR, FROM THE CORNER <span>·</span> OIL ON LINEN</div>
        <div class="painting-tilt">
          ${sprigs}
          <div class="painting-frame">
            <div class="painting-window">
              <img class="painting-img" src="${T.paintingData}" alt="A sunset oil painting of Sydney Harbour, the Opera House and the Harbour Bridge" draggable="false"/>
              <div class="painting-glaze"></div>
            </div>
            <div class="painting-plaque">SYDNEY HARBOUR, AT DUSK · 1913</div>
          </div>
        </div>
        <div class="painting-caption">
          <p class="cap-line">A moment by the water.</p>
          <p class="cap-hint">MOVE GENTLY TO LOOK AROUND</p>
        </div>
      </div>
      <button class="close-x" type="button" aria-label="Close painting">×</button>
      <div class="harbour-petals" aria-hidden="true">${petals}</div>
    </div>
  </section>

  <section class="overlay overlay-edit" aria-hidden="true" aria-label="The Corner Edit">
    <div class="overlay-scrim"></div>
    <button class="back-capsule" type="button" data-close>← Back to the street</button>
    <aside class="edit-card" aria-label="The Corner Edit — two covers">
      <header class="card-top">
        <div class="card-kicker">THE CORNER EDIT</div>
        <div class="card-issue">VOL. 01 · TWO PLATES</div>
      </header>
      <div class="card-rule"></div>
      <div class="pages">
        ${pageData
          .map(
            (p, i) => `
        <article class="page${i === 0 ? ' active' : ''}" data-page="${i}" aria-hidden="${i !== 0}">
          <div class="page-meta"><span>${p.plate}</span><span>${p.place}</span></div>
          <figure class="cover-figure">
            <img src="${T.coverData[p.src]}" alt="${p.alt}" draggable="false"/>
            <figcaption>${p.caption}</figcaption>
          </figure>
          <div class="page-text">
            <h3>${p.title}</h3>
            <p class="deck">${p.deck}</p>
            <p class="body">${p.body}</p>
            <div class="archive-note"><span>ARCHIVE NOTE</span><p>${p.note}</p></div>
          </div>
        </article>`,
          )
          .join('')}
      </div>
      <footer class="card-foot">
        <button class="page-arrow prev" type="button" aria-label="Previous cover">←</button>
        <div class="page-count"><b class="cur">01</b><span>/</span><span>02</span><em>TURN THE PAGE</em></div>
        <button class="page-arrow next" type="button" aria-label="Next cover">→</button>
      </footer>
    </aside>
  </section>`;

  const harbour = root.querySelector('.overlay-harbour');
  const edit = root.querySelector('.overlay-edit');
  // Both panels are present but closed at boot; inert keeps their buttons out
  // of the tab order until they are opened.
  harbour.inert = true;
  edit.inert = true;
  const editCard = root.querySelector('.edit-card');
  const pages = [...root.querySelectorAll('.page')];
  const curEl = root.querySelector('.page-count .cur');
  const stage = root.querySelector('.painting-stage');

  let openKind = null;
  let page = 0;
  let lastFocus = null;
  let raf = 0;

  function setPage(i) {
    page = (i + pages.length) % pages.length;
    pages.forEach((p, idx) => {
      p.classList.toggle('active', idx === page);
      p.setAttribute('aria-hidden', String(idx !== page));
    });
    curEl.textContent = String(page + 1).padStart(2, '0');
    editCard.classList.remove('turning');
    void editCard.offsetWidth;
    editCard.classList.add('turning');
  }

  function show(kind) {
    openKind = kind;
    lastFocus = document.activeElement;
    document.body.classList.add('overlay-open');
    document.body.dataset.overlay = kind;
    harbour.inert = kind !== 'harbour';
    edit.inert = kind !== 'edit';
    (kind === 'harbour' ? harbour : edit).classList.add('open');
    (kind === 'harbour' ? harbour : edit).setAttribute('aria-hidden', 'false');
    if (kind === 'edit') setPage(page);
    const closeBtn = kind === 'harbour' ? harbour.querySelector('.close-x') : edit.querySelector('.back-capsule');
    window.setTimeout(() => closeBtn?.focus({ preventScroll: true }), 60);
    onOpen?.(kind);
  }

  function close() {
    if (!openKind) return;
    const kind = openKind;
    openKind = null;
    harbour.classList.remove('open');
    edit.classList.remove('open');
    // Blur before hiding: a focused button inside an aria-hidden subtree makes
    // Chrome log an accessibility warning.
    const active = document.activeElement;
    if (active && (harbour.contains(active) || edit.contains(active))) active.blur();
    harbour.inert = true;
    edit.inert = true;
    harbour.setAttribute('aria-hidden', 'true');
    edit.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('overlay-open');
    delete document.body.dataset.overlay;
    stage.style.setProperty('--mx', '0');
    stage.style.setProperty('--my', '0');
    onClose?.(kind);
    lastFocus?.focus?.({ preventScroll: true });
  }

  function openHarbour() {
    if (openKind) close();
    show('harbour');
  }

  function openEdit(index = 0) {
    if (openKind === 'edit') {
      setPage(index);
      return;
    }
    if (openKind) close();
    page = index;
    show('edit');
    setPage(index);
  }

  /* gentle 2.5D parallax */
  function onMove(e) {
    if (openKind !== 'harbour') return;
    const x = e.clientX / window.innerWidth - 0.5;
    const y = e.clientY / window.innerHeight - 0.5;
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      stage.style.setProperty('--mx', x.toFixed(4));
      stage.style.setProperty('--my', y.toFixed(4));
    });
  }

  root.querySelectorAll('.overlay-scrim').forEach((s) => s.addEventListener('click', close));
  root.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
  root.querySelector('.close-x').addEventListener('click', close);
  root.querySelector('.prev').addEventListener('click', () => setPage(page - 1));
  root.querySelector('.next').addEventListener('click', () => setPage(page + 1));
  window.addEventListener('pointermove', onMove, { passive: true });

  window.addEventListener('keydown', (e) => {
    if (!openKind) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (openKind === 'edit' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault();
      setPage(page + (e.key === 'ArrowRight' ? 1 : -1));
    }
  });

  return { root, openHarbour, openEdit, close, current: () => openKind, page: () => page };
}
