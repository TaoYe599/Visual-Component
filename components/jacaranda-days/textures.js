import * as THREE from 'three';
import {canvasTex, normalFromHeight, grain, canvasRoundRect, rng, rand, clamp, TAU} from './geometry.js';

/* ------------------------------------------------------------------ helpers */

const ink = (a) => `rgba(28,24,22,${a})`;

function paper(g, w, h, base = '#efe8da', seed = 3) {
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);
  grain(g, w, h, 0.055, seed);
}

function spacedText(g, text, x, y, spacing) {
  let cx = x;
  for (const ch of text) {
    g.fillText(ch, cx, y);
    cx += g.measureText(ch).width + spacing;
  }
  return cx - spacing;
}

/* --------------------------------------------------------------- surfaces */

function plasterTexture() {
  return canvasTex(512, 512, (g, w, h) => {
    paper(g, w, h, '#f2e9d8', 11);
    const r = rng(21);
    for (let i = 0; i < 2600; i++) {
      const a = r() * 0.07;
      g.fillStyle = r() > 0.45 ? `rgba(120,100,78,${a})` : `rgba(255,252,240,${a})`;
      const s = 0.6 + r() * 1.8;
      g.fillRect(r() * w, r() * h, s, s);
    }
    // trowel arcs, very faint
    g.strokeStyle = 'rgba(150,132,108,0.05)';
    for (let i = 0; i < 14; i++) {
      g.lineWidth = 1;
      g.beginPath();
      const cx = r() * w;
      const cy = r() * h;
      g.arc(cx, cy, 20 + r() * 90, r() * TAU, r() * TAU + 0.8);
      g.stroke();
    }
  }, {repeat: [2, 2]});
}

function plasterHeight() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#808080';
  g.fillRect(0, 0, 256, 256);
  const r = rng(33);
  for (let i = 0; i < 9000; i++) {
    const v = 100 + r() * 60;
    g.fillStyle = `rgba(${v},${v},${v},0.35)`;
    g.fillRect(r() * 256, r() * 256, 1.4, 1.4);
  }
  return c;
}

function pavingTexture() {
  return canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#8c8272';
    g.fillRect(0, 0, w, h);
    const r = rng(1862);
    const cols = 4;
    const rows = 4;
    const cw = w / cols;
    const ch = h / rows;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const pad = 5 + r() * 2;
        const shade = 203 + r() * 24;
        const warm = 7 + r() * 11;
        g.fillStyle = `rgb(${shade + warm},${shade + warm * 0.55},${shade - 10})`;
        canvasRoundRect(g, x * cw + pad, y * ch + pad, cw - pad * 2, ch - pad * 2, 7);
        g.fill();
        // soft mottling per slab
        for (let i = 0; i < 26; i++) {
          const a = r() * 0.06;
          g.fillStyle = r() > 0.5 ? `rgba(120,108,90,${a})` : `rgba(255,250,236,${a})`;
          g.beginPath();
          g.ellipse(x * cw + r() * cw, y * ch + r() * ch, 8 + r() * 40, 5 + r() * 22, r() * 3, 0, TAU);
          g.fill();
        }
        // chipped corner shadow
        g.strokeStyle = 'rgba(120,108,92,0.16)';
        g.lineWidth = 1;
        canvasRoundRect(g, x * cw + pad + 1.5, y * ch + pad + 1.5, cw - pad * 2 - 3, ch - pad * 2 - 3, 6);
        g.stroke();
      }
    }
    // joint sand + a few stained joints
    for (let i = 0; i < 40; i++) {
      const a = 0.05 + r() * 0.08;
      g.fillStyle = `rgba(96,84,66,${a})`;
      g.beginPath();
      g.ellipse(r() * w, r() * h, 6 + r() * 30, 3 + r() * 10, r() * 3, 0, TAU);
      g.fill();
    }
    grain(g, w, h, 0.05, 5);
  }, {repeat: [1, 1]});
}

function pavingHeight() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#3a3a3a';
  g.fillRect(0, 0, 512, 512);
  const cols = 4;
  const cw = 512 / cols;
  for (let y = 0; y < cols; y++) {
    for (let x = 0; x < cols; x++) {
      g.fillStyle = '#d6d6d6';
      canvasRoundRect(g, x * cw + 4, y * cw + 4, cw - 8, cw - 8, 7);
      g.fill();
    }
  }
  const r = rng(4);
  for (let i = 0; i < 5000; i++) {
    const v = 170 + r() * 70;
    g.fillStyle = `rgba(${v},${v},${v},0.25)`;
    g.fillRect(r() * 512, r() * 512, 1.5, 1.5);
  }
  return c;
}

function asphaltTexture() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#2c2e33';
    g.fillRect(0, 0, w, h);
    const r = rng(77);
    for (let i = 0; i < 14000; i++) {
      const v = r();
      g.fillStyle = v > 0.82 ? `rgba(150,150,148,${0.12 + r() * 0.25})` : v > 0.5 ? `rgba(20,21,24,${0.2 + r() * 0.3})` : `rgba(74,76,82,${0.1 + r() * 0.25})`;
      g.fillRect(r() * w, r() * h, 0.8 + r() * 1.6, 0.8 + r() * 1.6);
    }
    // patch seam
    g.strokeStyle = 'rgba(16,17,20,0.5)';
    g.lineWidth = 4.4;
    g.beginPath();
    g.moveTo(0, 118 + r() * 20);
    for (let x = 0; x < w; x += 24) g.lineTo(x, 118 + Math.sin(x * 0.02) * 5 + r() * 4);
    g.stroke();
    g.strokeStyle = 'rgba(120,120,124,0.06)';
    g.lineWidth = 1;
    g.stroke();
  }, {repeat: [3, 3]});
}

function asphaltHeight() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#777';
  g.fillRect(0, 0, 256, 256);
  const r = rng(8);
  for (let i = 0; i < 9000; i++) {
    const v = 60 + r() * 140;
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.fillRect(r() * 256, r() * 256, 1 + r() * 2.4, 1 + r() * 2.4);
  }
  return c;
}

function earthTexture() {
  return canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = '#5d4231';
    g.fillRect(0, 0, w, h);
    const r = rng(1862 * 7);
    // strata
    let y = 0;
    while (y < h) {
      const band = 12 + r() * 46;
      const tone = r();
      const base = tone > 0.7 ? '#78543c' : tone > 0.42 ? '#513a2c' : '#6a4a36';
      g.fillStyle = base;
      g.beginPath();
      g.moveTo(0, y);
      for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.012 + y) * 7 + (r() - 0.5) * 6);
      g.lineTo(w, y + band);
      for (let x = w; x >= 0; x -= 32) g.lineTo(x, y + band + Math.sin(x * 0.014 + y) * 8);
      g.closePath();
      g.fill();
      // embedded pebbles per stratum
      const n = Math.floor(8 + r() * 26);
      for (let i = 0; i < n; i++) {
        const v = 92 + r() * 66;
        g.fillStyle = `rgba(${v},${v * 0.86},${v * 0.68},${0.25 + r() * 0.45})`;
        g.beginPath();
        g.ellipse(r() * w, y + r() * band, 2 + r() * 11, 1.6 + r() * 6, r() * 3, 0, TAU);
        g.fill();
      }
      y += band;
    }
    // roots reaching down
    g.strokeStyle = 'rgba(38,26,18,0.5)';
    for (let i = 0; i < 26; i++) {
      const x = r() * w;
      let yy = r() * h * 0.4;
      g.lineWidth = 1 + r() * 3.4;
      g.beginPath();
      g.moveTo(x, yy);
      for (let k = 0; k < 5; k++) {
        yy += 10 + r() * 30;
        g.lineTo(x + (r() - 0.5) * 40, yy);
      }
      g.stroke();
    }
    // loose soil speckle
    for (let i = 0; i < 9000; i++) {
      const v = 40 + r() * 110;
      g.fillStyle = `rgba(${v},${v * 0.78},${v * 0.6},${0.06 + r() * 0.2})`;
      g.fillRect(r() * w, r() * h, 1 + r() * 2.2, 1 + r() * 2.2);
    }
    grain(g, w, h, 0.06, 33);
  }, {repeat: [1, 1]});
}

function interiorTexture() {
  return canvasTex(512, 512, (g, w, h) => {
    // warm bookshop interior, softly out of focus
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#f7c98d');
    grd.addColorStop(0.45, '#e8a865');
    grd.addColorStop(1, '#8c5a35');
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
    g.save();
    g.filter = 'blur(7px)';
    // shelves
    for (let i = 0; i < 4; i++) {
      g.fillStyle = 'rgba(86,52,30,0.55)';
      g.fillRect(0, 150 + i * 82, w, 10);
      for (let b = 0; b < 12; b++) {
        const bw = 10 + Math.random() * 16;
        g.fillStyle = `hsla(${18 + Math.random() * 40},45%,${36 + Math.random() * 32}%,0.85)`;
        g.fillRect(12 + b * 40 + Math.random() * 6, 150 + i * 82 - 52, bw, 52);
      }
    }
    // hanging lamp glows
    for (const [x, y, r] of [[130, 105, 34], [360, 88, 30], [255, 130, 46]]) {
      const rg = g.createRadialGradient(x, y, 2, x, y, r * 3);
      rg.addColorStop(0, 'rgba(255,244,214,1)');
      rg.addColorStop(0.25, 'rgba(255,214,150,0.85)');
      rg.addColorStop(1, 'rgba(255,180,110,0)');
      g.fillStyle = rg;
      g.beginPath();
      g.arc(x, y, r * 3, 0, TAU);
      g.fill();
    }
    // counter silhouette
    g.fillStyle = 'rgba(62,38,24,0.7)';
    g.fillRect(0, 400, w, 112);
    g.restore();
    // vignette
    const rg = g.createRadialGradient(w / 2, h * 0.42, 40, w / 2, h * 0.5, w * 0.75);
    rg.addColorStop(0, 'rgba(0,0,0,0)');
    rg.addColorStop(1, 'rgba(38,22,14,0.55)');
    g.fillStyle = rg;
    g.fillRect(0, 0, w, h);
    grain(g, w, h, 0.05, 9);
  });
}

function filigreeTexture() {
  return canvasTex(512, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = '#ffffff';
    g.fillStyle = '#ffffff';
    g.lineCap = 'round';
    g.lineJoin = 'round';
    const bar = (x0, x1, y, lw) => {
      g.lineWidth = lw;
      g.beginPath();
      g.moveTo(x0, y);
      g.lineTo(x1, y);
      g.stroke();
    };
    // top and bottom rails
    bar(0, w, 7, 7);
    bar(0, w, h - 7, 7);
    bar(0, w, 24, 3.6);
    bar(0, w, h - 24, 3.6);
    // verticals
    for (let x = 26; x < w; x += 58) bar(x, x, 24, 3.6);
    // repeating scroll motifs
    for (let i = 0; i < 4; i++) {
      const cx = 64 + i * 128;
      g.lineWidth = 6.4;
      g.beginPath();
      g.moveTo(cx, 26);
      g.bezierCurveTo(cx - 34, 48, cx - 40, 96, cx - 14, 116);
      g.bezierCurveTo(cx + 4, 130, cx + 22, 114, cx + 16, 96);
      g.stroke();
      g.beginPath();
      g.moveTo(cx, h - 26);
      g.bezierCurveTo(cx - 34, h - 48, cx - 40, h - 96, cx - 14, h - 116);
      g.bezierCurveTo(cx + 4, h - 130, cx + 22, h - 114, cx + 16, h - 96);
      g.stroke();
      // fan
      g.lineWidth = 4.4;
      for (let a = -1; a <= 1; a += 0.25) {
        g.beginPath();
        g.moveTo(cx, h / 2);
        g.lineTo(cx + Math.sin(a) * 42, h / 2 - Math.cos(a) * 48);
        g.stroke();
      }
      g.beginPath();
      g.arc(cx, h / 2, 13, 0, TAU);
      g.fill();
      g.beginPath();
      g.arc(cx, h / 2, 22, 0, TAU);
      g.lineWidth = 4.4;
      g.stroke();
      // little leaves
      for (const s of [-1, 1]) {
        g.beginPath();
        g.ellipse(cx + s * 31, 72, 6, 13, s * 0.7, 0, TAU);
        g.fill();
        g.beginPath();
        g.ellipse(cx + s * 31, h - 72, 6, 13, -s * 0.7, 0, TAU);
        g.fill();
      }
    }
    // corner rosettes
    for (const [x, y] of [[13, 13], [w - 13, 13], [13, h - 13], [w - 13, h - 13]]) {
      g.beginPath();
      g.arc(x, y, 9, 0, TAU);
      g.fill();
    }
    // central hanging drop
    g.beginPath();
    g.ellipse(w / 2, h / 2 + 30, 5, 16, 0, 0, TAU);
    g.fill();
  }, {colorSpace: THREE.SRGBColorSpace, wrap: THREE.ClampToEdgeWrapping});
}

function corrugatedTexture() {
  return canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#3b4046';
    g.fillRect(0, 0, w, h);
    const period = 16;
    for (let x = 0; x < w; x += period) {
      const grd = g.createLinearGradient(x, 0, x + period, 0);
      grd.addColorStop(0, 'rgba(18,21,25,0.55)');
      grd.addColorStop(0.35, 'rgba(96,104,112,0.42)');
      grd.addColorStop(0.55, 'rgba(120,128,136,0.3)');
      grd.addColorStop(1, 'rgba(18,21,25,0.55)');
      g.fillStyle = grd;
      g.fillRect(x, 0, period, h);
    }
    // rust weeps
    const r = rng(12);
    for (let i = 0; i < 26; i++) {
      g.fillStyle = `rgba(122,72,44,${0.04 + r() * 0.08})`;
      g.fillRect(r() * w, r() * h * 0.5, 2 + r() * 4, 30 + r() * 90);
    }
    grain(g, w, h, 0.05, 14);
  }, {repeat: [4, 1]});
}

function corrugatedHeight() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const g = c.getContext('2d');
  for (let x = 0; x < 256; x++) {
    const v = 128 + Math.cos((x / 16) * TAU) * 100;
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.fillRect(x, 0, 1, 64);
  }
  return c;
}

/* ------------------------------------------------------------------ covers */

function studioCover() {
  return canvasTex(720, 980, (g, w, h) => {
    paper(g, w, h, '#ece4d2', 31);
    // border
    g.strokeStyle = '#1d1a17';
    g.lineWidth = 2;
    g.strokeRect(26, 26, w - 52, h - 52);
    g.lineWidth = 0.8;
    g.strokeRect(38, 38, w - 76, h - 76);
    g.fillStyle = '#1d1a17';
    g.textAlign = 'center';
    g.font = '500 11px "Cormorant Garamond", serif';
    const top = 'AN ILLUSTRATED MAGAZINE OF FINE & APPLIED ART';
    spacedText(g, top, w / 2 - 152, 74, 2.2);
    g.font = '600 74px "Playfair Display", serif';
    g.fillText('THE STUDIO', w / 2, 150);
    g.font = 'italic 500 19px "Cormorant Garamond", serif';
    g.fillText('An Illustrated Magazine of Fine and Applied Art', w / 2, 180);

    // ornament rules
    for (const y of [198, 208]) {
      g.strokeStyle = 'rgba(29,26,23,0.85)';
      g.lineWidth = y === 198 ? 2 : 0.8;
      g.beginPath();
      g.moveTo(64, y);
      g.lineTo(w - 64, y);
      g.stroke();
    }
    g.beginPath();
    g.arc(w / 2, 198, 4, 0, TAU);
    g.fill();

    // central medallion
    const cx = w / 2;
    const cy = 430;
    g.strokeStyle = '#1d1a17';
    g.lineWidth = 1.4;
    g.beginPath();
    g.arc(cx, cy, 172, 0, TAU);
    g.stroke();
    g.beginPath();
    g.arc(cx, cy, 166, 0, TAU);
    g.stroke();

    // radiating sun lines
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * TAU;
      g.lineWidth = i % 4 === 0 ? 1.6 : 0.6;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * 176, cy + Math.sin(a) * 176);
      g.lineTo(cx + Math.cos(a) * 196, cy + Math.sin(a) * 196);
      g.stroke();
    }

    // peacock — art nouveau whirl
    g.save();
    g.translate(cx, cy + 18);
    g.strokeStyle = '#17140f';
    g.lineWidth = 2.2;
    // body
    g.beginPath();
    g.moveTo(-8, -32);
    g.bezierCurveTo(26, -18, 34, 26, 6, 58);
    g.bezierCurveTo(-16, 82, -54, 72, -66, 48);
    g.bezierCurveTo(-78, 22, -60, -8, -36, -18);
    g.bezierCurveTo(-24, -24, -16, -30, -8, -32);
    g.closePath();
    g.stroke();
    g.fillStyle = 'rgba(23,20,15,0.9)';
    g.fill();
    // neck + head
    g.beginPath();
    g.moveTo(-2, -34);
    g.bezierCurveTo(6, -78, 30, -108, 44, -116);
    g.bezierCurveTo(58, -124, 66, -112, 58, -102);
    g.bezierCurveTo(46, -88, 28, -76, 20, -46);
    g.closePath();
    g.stroke();
    g.fill();
    g.beginPath();
    g.arc(58, -118, 9, 0, TAU);
    g.fill();
    // beak
    g.beginPath();
    g.moveTo(66, -120);
    g.lineTo(84, -114);
    g.lineTo(66, -111);
    g.closePath();
    g.fill();
    // crest — three plumes
    for (const a of [-2.3, -1.9, -1.5]) {
      g.beginPath();
      g.moveTo(54, -126);
      g.quadraticCurveTo(54 + Math.cos(a) * 22, -126 + Math.sin(a) * 22, 54 + Math.cos(a) * 34, -126 + Math.sin(a) * 34);
      g.lineWidth = 1;
      g.stroke();
      g.beginPath();
      g.arc(54 + Math.cos(a) * 35, -126 + Math.sin(a) * 35, 2.6, 0, TAU);
      g.fill();
    }
    // tail feather fans, sweeping left and down
    for (let i = 0; i < 7; i++) {
      const a0 = 2.3 + i * 0.16;
      const r0 = 34;
      const r1 = 118 + (i % 3) * 14;
      const ex = -Math.cos(a0) * r1;
      const ey = Math.sin(a0) * r1 * 0.75 + 30;
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(-14, 10);
      g.bezierCurveTo(-40 - i * 4, -20 + i * 14, ex * 0.6 - 20, ey * 0.7, ex, ey);
      g.stroke();
      // eye feather
      g.save();
      g.translate(ex, ey);
      g.rotate(a0 * 0.6);
      g.beginPath();
      g.ellipse(0, 0, 11, 17, 0, 0, TAU);
      g.fillStyle = '#ece4d2';
      g.fill();
      g.strokeStyle = '#17140f';
      g.lineWidth = 1.6;
      g.stroke();
      g.beginPath();
      g.ellipse(0, 0, 5, 8, 0, 0, TAU);
      g.fillStyle = '#17140f';
      g.fill();
      g.restore();
    }
    g.restore();

    // whiplash corners
    g.strokeStyle = '#1d1a17';
    g.lineWidth = 1.8;
    const curl = (x, y, sx, sy) => {
      g.beginPath();
      g.moveTo(x, y);
      g.bezierCurveTo(x + 26 * sx, y + 6 * sy, x + 46 * sx, y + 34 * sy, x + 26 * sx, y + 52 * sy);
      g.bezierCurveTo(x + 14 * sx, y + 62 * sy, x + 4 * sx, y + 48 * sy, x + 12 * sx, y + 40 * sy);
      g.stroke();
    };
    curl(56, 246, 1, 1);
    curl(w - 56, 246, -1, 1);
    curl(56, h - 246, 1, -1);
    curl(w - 56, h - 246, -1, -1);

    // caption
    g.fillStyle = '#1d1a17';
    g.textAlign = 'center';
    g.font = 'italic 400 20px "Cormorant Garamond", serif';
    g.fillText('The Peacock in Decoration', w / 2, 660);
    g.font = '400 11px "Cormorant Garamond", serif';
    g.fillText('A STUDY IN LINE, AFTER THE JAPANESE', w / 2, 682);
    g.strokeStyle = 'rgba(29,26,23,0.6)';
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(196, 706);
    g.lineTo(w - 196, 706);
    g.stroke();

    // footer
    g.font = '600 16px "Playfair Display", serif';
    g.fillText('LONDON', w / 2, h - 116);
    g.font = '400 12px "Cormorant Garamond", serif';
    g.fillText('SEELEY & CO. · 1893', w / 2, h - 94);
    g.font = '400 10px "Cormorant Garamond", serif';
    g.fillText('No. 12 · ONE SHILLING NET · MONTHLY', w / 2, h - 68);
    g.strokeStyle = 'rgba(29,26,23,0.5)';
    g.beginPath();
    g.moveTo(88, h - 56);
    g.lineTo(w - 88, h - 56);
    g.stroke();
    grain(g, w, h, 0.045, 12);
  });
}

function vogueCover() {
  return canvasTex(720, 980, (g, w, h) => {
    paper(g, w, h, '#f4ece0', 47);
    // mauve wash
    const r = rng(1912);
    g.globalCompositeOperation = 'multiply';
    for (let i = 0; i < 12; i++) {
      const x = r() * w;
      const y = r() * h;
      const rg = g.createRadialGradient(x, y, 0, x, y, 160 + r() * 240);
      rg.addColorStop(0, `hsla(${272 + r() * 26},38%,${62 + r() * 14}%,0.20)`);
      rg.addColorStop(1, 'hsla(280,30%,70%,0)');
      g.fillStyle = rg;
      g.beginPath();
      g.arc(x, y, 400, 0, TAU);
      g.fill();
    }
    // sage foliage at the edges
    g.save();
    g.filter = 'blur(0.6px)';
    for (let i = 0; i < 70; i++) {
      const side = r() > 0.5;
      const x = side ? r() * 120 : w - r() * 120;
      const y = h * 0.35 + r() * h * 0.6;
      g.fillStyle = `hsla(${96 + r() * 30},26%,${38 + r() * 18}%,${0.35 + r() * 0.3})`;
      g.beginPath();
      g.ellipse(x, y, 10 + r() * 26, 4 + r() * 12, r() * TAU, 0, TAU);
      g.fill();
    }
    g.restore();
    g.globalCompositeOperation = 'source-over';

    // masthead
    g.fillStyle = '#2c2430';
    g.textAlign = 'center';
    g.font = '600 128px "Playfair Display", serif';
    g.fillText('Vogue', w / 2, 168);
    g.font = '400 12px "Cormorant Garamond", serif';
    spacedText(g, 'PARIS · LONDON · NEW YORK', w / 2 - 96, 206, 2.6);
    g.fillStyle = 'rgba(44,36,48,0.75)';
    g.fillRect(w / 2 - 44, 222, 88, 1);

    // figure — 1912 silhouette
    g.save();
    g.translate(w / 2 + 6, 232);
    const gown = g.createLinearGradient(0, 0, 40, 600);
    gown.addColorStop(0, 'rgba(198,174,214,0.95)');
    gown.addColorStop(0.5, 'rgba(168,142,190,0.9)');
    gown.addColorStop(1, 'rgba(126,101,152,0.85)');
    g.fillStyle = gown;
    g.beginPath();
    g.moveTo(-44, 118);
    g.bezierCurveTo(-18, 108, 20, 108, 42, 120);
    g.bezierCurveTo(52, 210, 34, 300, 66, 420);
    g.bezierCurveTo(86, 520, 118, 600, 130, 640);
    g.bezierCurveTo(80, 658, 20, 662, -30, 654);
    g.bezierCurveTo(-52, 560, -70, 470, -64, 380);
    g.bezierCurveTo(-58, 290, -58, 200, -44, 118);
    g.closePath();
    g.fill();
    // train
    g.fillStyle = 'rgba(158,132,182,0.7)';
    g.beginPath();
    g.moveTo(-30, 654);
    g.bezierCurveTo(-90, 690, -170, 700, -196, 742);
    g.bezierCurveTo(-120, 742, -30, 724, 30, 700);
    g.closePath();
    g.fill();
    // bodice shading
    g.fillStyle = 'rgba(96,74,122,0.35)';
    g.beginPath();
    g.moveTo(-40, 126);
    g.bezierCurveTo(-58, 210, -58, 300, -64, 380);
    g.bezierCurveTo(-40, 390, -20, 380, -6, 360);
    g.bezierCurveTo(-14, 280, -16, 200, -18, 128);
    g.closePath();
    g.fill();
    // neck + head
    g.fillStyle = '#e9c6ac';
    g.fillRect(-10, 78, 26, 46);
    g.beginPath();
    g.ellipse(8, 52, 27, 34, 0, 0, TAU);
    g.fill();
    // hair
    g.fillStyle = '#3a2b2c';
    g.beginPath();
    g.ellipse(6, 34, 31, 26, 0, 0, TAU);
    g.fill();
    g.beginPath();
    g.ellipse(-12, 58, 12, 22, -0.3, 0, TAU);
    g.fill();
    // hat
    g.fillStyle = 'rgba(214,190,214,0.92)';
    g.beginPath();
    g.ellipse(2, 6, 76, 24, -0.06, 0, TAU);
    g.fill();
    g.fillStyle = 'rgba(232,214,228,0.9)';
    g.beginPath();
    g.ellipse(2, -10, 30, 20, 0, 0, TAU);
    g.fill();
    g.fillStyle = 'rgba(146,116,146,0.55)';
    g.beginPath();
    g.ellipse(2, 8, 76, 7, -0.06, 0, TAU);
    g.fill();
    // tulle bow at waist
    g.fillStyle = 'rgba(238,224,234,0.95)';
    g.beginPath();
    g.ellipse(-2, 330, 22, 12, -0.2, 0, TAU);
    g.fill();
    // arms
    g.strokeStyle = '#e2bda4';
    g.lineWidth = 13;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-34, 142);
    g.bezierCurveTo(-62, 210, -66, 280, -52, 330);
    g.stroke();
    g.beginPath();
    g.moveTo(38, 142);
    g.bezierCurveTo(68, 200, 78, 250, 62, 300);
    g.stroke();
    // gloves
    g.strokeStyle = '#efe4e8';
    g.lineWidth = 11;
    g.beginPath();
    g.moveTo(-54, 318);
    g.lineTo(-40, 350);
    g.stroke();
    g.beginPath();
    g.moveTo(60, 290);
    g.lineTo(72, 318);
    g.stroke();
    // face hints
    g.fillStyle = 'rgba(120,72,66,0.55)';
    g.beginPath();
    g.arc(4, 52, 1.8, 0, TAU);
    g.arc(19, 52, 1.6, 0, TAU);
    g.fill();
    g.fillStyle = 'rgba(168,86,84,0.5)';
    g.beginPath();
    g.ellipse(11, 64, 5, 2.4, 0, 0, TAU);
    g.fill();
    g.restore();

    // scattering petals over the cover
    for (let i = 0; i < 26; i++) {
      const x = r() * w;
      const y = 240 + r() * 620;
      g.fillStyle = `hsla(${266 + r() * 20},42%,${72 + r() * 12}%,${0.25 + r() * 0.4})`;
      g.beginPath();
      g.ellipse(x, y, 4 + r() * 7, 2 + r() * 4, r() * TAU, 0, TAU);
      g.fill();
    }

    // footer type
    g.fillStyle = '#2c2430';
    g.textAlign = 'center';
    g.font = '400 12px "Cormorant Garamond", serif';
    spacedText(g, 'NOVEMBER 15, 1912', w / 2 - 86, h - 96, 2.4);
    g.font = '600 13px "Cormorant Garamond", serif';
    g.fillText('THE FASHION NUMBER · PRICE 25 CENTS', w / 2, h - 68);
    g.fillStyle = 'rgba(44,36,48,0.5)';
    g.fillRect(150, h - 54, w - 300, 1);
    grain(g, w, h, 0.05, 23);
  });
}

/* --------------------------------------------------------------- painting */

function harbourPainting() {
  return canvasTex(1600, 1000, (g, w, h) => {
    // sky
    const sky = g.createLinearGradient(0, 0, 0, h * 0.62);
    sky.addColorStop(0, '#5b4d72');
    sky.addColorStop(0.22, '#8b6f8e');
    sky.addColorStop(0.45, '#d29a94');
    sky.addColorStop(0.66, '#f0b48c');
    sky.addColorStop(0.84, '#fbd9a9');
    sky.addColorStop(1, '#fbe7c6');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);

    // sun glow low right of centre
    const sx = w * 0.665;
    const sy = h * 0.545;
    const sun = g.createRadialGradient(sx, sy, 4, sx, sy, 360);
    sun.addColorStop(0, 'rgba(255,250,226,1)');
    sun.addColorStop(0.12, 'rgba(255,236,186,0.95)');
    sun.addColorStop(0.4, 'rgba(255,196,128,0.35)');
    sun.addColorStop(1, 'rgba(255,170,110,0)');
    g.fillStyle = sun;
    g.beginPath();
    g.arc(sx, sy, 360, 0, TAU);
    g.fill();
    g.fillStyle = 'rgba(255,248,222,0.95)';
    g.beginPath();
    g.arc(sx, sy, 42, 0, TAU);
    g.fill();

    // long painterly clouds
    g.save();
    g.filter = 'blur(6px)';
    const cl = rng(2);
    for (let i = 0; i < 16; i++) {
      const y = h * (0.1 + cl() * 0.4);
      const x = cl() * w;
      const cw = 180 + cl() * 460;
      g.fillStyle = `rgba(${252 - cl() * 30},${196 + cl() * 40},${168 + cl() * 40},${0.10 + cl() * 0.16})`;
      g.beginPath();
      g.ellipse(x, y, cw, 8 + cl() * 18, (cl() - 0.5) * 0.06, 0, TAU);
      g.fill();
    }
    g.restore();

    // distant headland silhouettes
    g.fillStyle = 'rgba(86,70,96,0.55)';
    g.beginPath();
    g.moveTo(0, h * 0.575);
    g.bezierCurveTo(w * 0.12, h * 0.53, w * 0.24, h * 0.56, w * 0.35, h * 0.575);
    g.bezierCurveTo(w * 0.44, h * 0.59, w * 0.5, h * 0.575, w * 0.55, h * 0.575);
    g.lineTo(w * 0.55, h * 0.62);
    g.lineTo(0, h * 0.62);
    g.closePath();
    g.fill();
    g.fillStyle = 'rgba(72,58,84,0.45)';
    g.beginPath();
    g.moveTo(w, h * 0.58);
    g.bezierCurveTo(w * 0.9, h * 0.545, w * 0.82, h * 0.565, w * 0.76, h * 0.578);
    g.lineTo(w, h * 0.62);
    g.closePath();
    g.fill();

    // water
    const water = g.createLinearGradient(0, h * 0.575, 0, h);
    water.addColorStop(0, '#d9a68f');
    water.addColorStop(0.08, '#9d7f8e');
    water.addColorStop(0.35, '#6b6479');
    water.addColorStop(0.72, '#4d4a60');
    water.addColorStop(1, '#3b3a4e');
    g.fillStyle = water;
    g.fillRect(0, h * 0.575, w, h * 0.425);

    // sun path on the water
    const path = g.createLinearGradient(0, h * 0.575, 0, h);
    path.addColorStop(0, 'rgba(255,214,150,0.85)');
    path.addColorStop(0.35, 'rgba(246,178,126,0.4)');
    path.addColorStop(1, 'rgba(232,150,110,0.05)');
    g.fillStyle = path;
    g.beginPath();
    g.moveTo(sx - 30, h * 0.575);
    g.lineTo(sx + 30, h * 0.575);
    g.lineTo(sx + 190, h);
    g.lineTo(sx - 230, h);
    g.closePath();
    g.fill();

    // horizontal ripple strokes
    const rr = rng(99);
    for (let i = 0; i < 380; i++) {
      const y = h * (0.58 + Math.pow(rr(), 1.5) * 0.41);
      const t = (y - h * 0.575) / (h * 0.425);
      const len = 20 + rr() * 160 * (0.4 + t);
      const x = rr() * w;
      const light = rr() > 0.45;
      g.strokeStyle = light
        ? `rgba(${248 - t * 40},${190 - t * 30},${150 - t * 20},${0.10 + rr() * 0.25})`
        : `rgba(${60 + t * 20},${56 + t * 10},${74 + t * 10},${0.12 + rr() * 0.2})`;
      g.lineWidth = 1 + rr() * 2.4;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + len * 0.5, y - 1.5, x + len, y);
      g.stroke();
    }

    // Opera House — left of centre, on Bennelong Point
    g.save();
    g.translate(w * 0.225, h * 0.66);
    // podium
    g.fillStyle = '#5c4a5c';
    g.beginPath();
    g.moveTo(-230, 24);
    g.lineTo(240, 24);
    g.lineTo(252, 66);
    g.lineTo(-242, 66);
    g.closePath();
    g.fill();
    g.fillStyle = 'rgba(38,30,44,0.6)';
    g.fillRect(-242, 58, 494, 8);
    // shells (three groups, sail-like)
    const shell = (x, y, s, rot, tone) => {
      g.save();
      g.translate(x, y);
      g.rotate(rot);
      g.scale(s, s);
      const grd = g.createLinearGradient(-40, -90, 40, 30);
      grd.addColorStop(0, tone[0]);
      grd.addColorStop(0.55, tone[1]);
      grd.addColorStop(1, tone[2]);
      g.fillStyle = grd;
      g.beginPath();
      g.moveTo(-44, 12);
      g.bezierCurveTo(-38, -54, -16, -86, 10, -96);
      g.bezierCurveTo(8, -52, 16, -22, 34, 12);
      g.closePath();
      g.fill();
      // rim light
      g.strokeStyle = 'rgba(255,232,206,0.85)';
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(-38, -36);
      g.bezierCurveTo(-28, -70, -12, -88, 10, -96);
      g.stroke();
      g.restore();
    };
    const tones = [
      ['#f3e3d4', '#d9c3c4', '#a78fa2'],
      ['#efdccd', '#cdb7bc', '#9b8499'],
      ['#e8d3c6', '#c3adb5', '#8f7a90'],
    ];
    shell(-160, 24, 0.9, 0.06, tones[0]);
    shell(-92, 24, 1.05, -0.02, tones[1]);
    shell(-22, 24, 0.95, 0.02, tones[2]);
    shell(46, 24, 1.12, -0.04, tones[0]);
    shell(120, 24, 0.92, 0.05, tones[1]);
    shell(188, 24, 0.78, 0.08, tones[2]);
    // foreground shell pair, larger
    g.globalAlpha = 0.98;
    shell(-120, 70, 1.5, 0.04, ['#f6e8da', '#dcc6c8', '#a992a4']);
    shell(-6, 74, 1.7, -0.02, ['#f2e0d2', '#d3bcc0', '#9d879b']);
    shell(96, 78, 1.42, 0.03, ['#eed9cb', '#cbb4ba', '#947f92']);
    g.restore();

    // Harbour Bridge — right side
    g.save();
    const bx = w * 0.78;
    const by = h * 0.6;
    const half = 360;
    const rise = 196;
    // arch
    g.strokeStyle = 'rgba(48,40,54,0.92)';
    g.lineWidth = 15;
    g.beginPath();
    g.moveTo(bx - half, by);
    g.quadraticCurveTo(bx, by - rise * 2, bx + half, by);
    g.stroke();
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(bx - half, by + 8);
    g.quadraticCurveTo(bx, by - rise * 1.82 + 8, bx + half, by + 8);
    g.stroke();
    // hangers
    g.lineWidth = 2.2;
    for (let i = -half + 30; i <= half - 30; i += 26) {
      const t = i / half;
      const ay = by - rise * 2 * (1 - t * t) * 0.5 * 2 * 0.5 + 0; // arch y
      const yTop = by - (1 - t * t) * rise;
      g.beginPath();
      g.moveTo(bx + i, yTop);
      g.lineTo(bx + i, by + 4);
      g.stroke();
    }
    // deck
    g.fillStyle = 'rgba(42,35,48,0.98)';
    g.fillRect(bx - half - 40, by + 4, half * 2 + 80, 16);
    // pylons
    const pylon = (x, hh, ww) => {
      g.fillStyle = '#3f3547';
      g.beginPath();
      g.moveTo(x - ww, by + 20);
      g.lineTo(x - ww * 0.72, by - hh);
      g.lineTo(x + ww * 0.72, by - hh);
      g.lineTo(x + ww, by + 20);
      g.closePath();
      g.fill();
      g.fillStyle = 'rgba(214,160,130,0.25)';
      g.fillRect(x - ww * 0.55, by - hh + 8, ww * 0.35, hh - 8);
      g.fillStyle = 'rgba(30,24,36,0.5)';
      g.fillRect(x - ww * 0.28, by - hh + 20, ww * 0.56, 6);
    };
    pylon(bx - half - 4, 172, 34);
    pylon(bx + half + 4, 172, 34);
    // little lights on the deck
    for (let i = -half; i < half; i += 34) {
      g.fillStyle = 'rgba(255,214,160,0.9)';
      g.fillRect(bx + i, by + 7, 3, 2);
    }
    g.restore();

    // ferries
    const ferry = (x, y, s) => {
      g.save();
      g.translate(x, y);
      g.scale(s, s);
      g.fillStyle = 'rgba(46,38,52,0.9)';
      g.beginPath();
      g.moveTo(-34, 0);
      g.lineTo(34, 0);
      g.lineTo(26, 12);
      g.lineTo(-28, 12);
      g.closePath();
      g.fill();
      g.fillRect(-18, -18, 36, 18);
      g.fillRect(-10, -30, 20, 12);
      g.fillStyle = 'rgba(255,206,150,0.85)';
      for (let i = 0; i < 4; i++) g.fillRect(-15 + i * 9, -14, 4, 5);
      g.restore();
    };
    ferry(w * 0.46, h * 0.735, 0.9);
    ferry(w * 0.56, h * 0.79, 0.55);

    // reflections of bridge + opera house
    g.save();
    g.globalAlpha = 0.28;
    g.filter = 'blur(3px)';
    g.scale(1, -1);
    g.translate(0, -h * 1.12);
    g.fillStyle = 'rgba(255,206,170,0.8)';
    g.fillRect(w * 0.7, h * 0.6, w * 0.16, 16);
    g.restore();

    // jacaranda masses at the painting's bottom corners (soft, painterly)
    const jac = (cx, cy, s, seed) => {
      const r = rng(seed);
      g.save();
      g.filter = 'blur(2.5px)';
      for (let i = 0; i < 170; i++) {
        const a = r() * TAU;
        const rad = Math.pow(r(), 0.6) * 180 * s;
        const x = cx + Math.cos(a) * rad;
        const y = cy + Math.sin(a) * rad * 0.5;
        g.fillStyle = `hsla(${268 + r() * 22},${38 + r() * 20}%,${52 + r() * 26}%,${0.06 + r() * 0.12})`;
        g.beginPath();
        g.ellipse(x, y, 10 + r() * 26, 4 + r() * 10, r() * TAU, 0, TAU);
        g.fill();
      }
      g.restore();
    };
    jac(w * 0.08, h * 0.96, 1.5, 5);
    jac(w * 0.94, h * 0.93, 1.2, 8);

    // brushwork overlay + canvas weave + vignette
    const br = rng(1862);
    g.save();
    g.globalCompositeOperation = 'overlay';
    for (let i = 0; i < 1400; i++) {
      const x = br() * w;
      const y = br() * h;
      const len = 8 + br() * 42;
      g.strokeStyle = `rgba(${220 + br() * 30},${180 + br() * 40},${150 + br() * 50},${0.02 + br() * 0.05})`;
      g.lineWidth = 1 + br() * 2;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + len, y + (br() - 0.5) * 3);
      g.stroke();
    }
    g.restore();
    grain(g, w, h, 0.05, 61);
    const vg = g.createRadialGradient(w / 2, h * 0.5, w * 0.25, w / 2, h * 0.5, w * 0.78);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(54,36,40,0.35)');
    g.fillStyle = vg;
    g.fillRect(0, 0, w, h);
  });
}

/* -------------------------------------------------------------- street art */

function chalkboardTexture() {
  return canvasTex(512, 640, (g, w, h) => {
    g.fillStyle = '#232b28';
    g.fillRect(0, 0, w, h);
    grain(g, w, h, 0.10, 17);
    // chalk smudges
    const r = rng(6);
    for (let i = 0; i < 22; i++) {
      g.fillStyle = `rgba(230,236,228,${0.01 + r() * 0.02})`;
      g.beginPath();
      g.ellipse(r() * w, r() * h, 20 + r() * 60, 8 + r() * 20, r() * 3, 0, TAU);
      g.fill();
    }
    g.fillStyle = 'rgba(240,242,232,0.92)';
    g.textAlign = 'center';
    g.font = '400 92px "Ephesis", cursive';
    g.fillText('Jacaranda', w / 2, 150);
    g.font = '400 22px "Cormorant Garamond", serif';
    spacedText(g, 'COFFEE & CAKE', w / 2 - 78, 200, 2.4);
    g.strokeStyle = 'rgba(240,242,232,0.75)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(104, 224);
    g.lineTo(w - 104, 224);
    g.stroke();
    g.font = '400 44px "Ephesis", cursive';
    g.fillText('open 7 — 3', w / 2, 296);
    g.font = '400 18px "Cormorant Garamond", serif';
    g.fillText('TODAY’S BREW', w / 2, 356);
    g.font = 'italic 400 24px "Cormorant Garamond", serif';
    g.fillText('single origin · filter', w / 2, 392);
    // chalk flower sketch
    g.save();
    g.translate(w / 2, 500);
    g.strokeStyle = 'rgba(237,240,230,0.8)';
    g.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU - Math.PI / 2;
      g.beginPath();
      g.ellipse(Math.cos(a) * 24, Math.sin(a) * 24, 16, 26, a + Math.PI / 2, 0, TAU);
      g.stroke();
    }
    g.beginPath();
    g.arc(0, 0, 8, 0, TAU);
    g.stroke();
    g.beginPath();
    g.moveTo(0, 36);
    g.bezierCurveTo(-6, 76, 18, 100, 6, 132);
    g.stroke();
    g.beginPath();
    g.ellipse(18, 100, 16, 7, 0.8, 0, TAU);
    g.stroke();
    g.restore();
    g.font = '400 14px "Cormorant Garamond", serif';
    g.fillStyle = 'rgba(240,242,232,0.6)';
    g.fillText('EST. 1862', w / 2, h - 26);
  });
}

function numerals() {
  return canvasTex(512, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '600 150px "Playfair Display", serif';
    // soft drop shadow / chiselled edge
    g.fillStyle = 'rgba(255,250,236,0.55)';
    g.fillText('1862', w / 2 + 3, h / 2 + 4);
    g.fillStyle = 'rgba(46,38,30,0.95)';
    g.fillText('1862', w / 2, h / 2);
    g.fillStyle = 'rgba(20,16,12,0.35)';
    g.fillText('1862', w / 2 - 1, h / 2 - 1);
  }, {wrap: THREE.ClampToEdgeWrapping});
}

function moonTexture() {
  return canvasTex(1024, 1024, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const cx = w / 2;
    const cy = h / 2;
    // halo
    const halo = g.createRadialGradient(cx, cy, 40, cx, cy, 500);
    halo.addColorStop(0, 'rgba(255,248,226,0.85)');
    halo.addColorStop(0.16, 'rgba(255,244,216,0.42)');
    halo.addColorStop(0.38, 'rgba(238,232,214,0.14)');
    halo.addColorStop(0.72, 'rgba(224,222,210,0.04)');
    halo.addColorStop(1, 'rgba(220,220,210,0)');
    g.fillStyle = halo;
    g.fillRect(0, 0, w, h);
    // disc
    const disc = g.createRadialGradient(cx - 24, cy - 26, 10, cx, cy, 150);
    disc.addColorStop(0, '#fffdf2');
    disc.addColorStop(0.62, '#f6eed8');
    disc.addColorStop(1, '#e4d9c2');
    g.fillStyle = disc;
    g.beginPath();
    g.arc(cx, cy, 148, 0, TAU);
    g.fill();
    // maria
    const r = rng(31);
    g.save();
    g.beginPath();
    g.arc(cx, cy, 148, 0, TAU);
    g.clip();
    for (let i = 0; i < 26; i++) {
      const a = r() * TAU;
      const rad = r() * 130;
      g.fillStyle = `rgba(198,186,166,${0.05 + r() * 0.10})`;
      g.beginPath();
      g.ellipse(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, 8 + r() * 44, 6 + r() * 30, r() * TAU, 0, TAU);
      g.fill();
    }
    for (let i = 0; i < 9; i++) {
      const a = r() * TAU;
      const rad = r() * 126;
      g.fillStyle = 'rgba(214,204,184,0.28)';
      g.beginPath();
      g.arc(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, 2 + r() * 6, 0, TAU);
      g.fill();
    }
    g.restore();
    // limb darkening
    const limb = g.createRadialGradient(cx, cy, 120, cx, cy, 150);
    limb.addColorStop(0, 'rgba(120,110,96,0)');
    limb.addColorStop(1, 'rgba(120,110,96,0.30)');
    g.fillStyle = limb;
    g.beginPath();
    g.arc(cx, cy, 148, 0, TAU);
    g.fill();
  }, {wrap: THREE.ClampToEdgeWrapping});
}

function starTexture() {
  return canvasTex(64, 64, (g, w, h) => {
    const rg = g.createRadialGradient(32, 32, 0, 32, 32, 30);
    rg.addColorStop(0, 'rgba(255,255,255,1)');
    rg.addColorStop(0.3, 'rgba(255,255,255,0.55)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, w, h);
  }, {wrap: THREE.ClampToEdgeWrapping});
}

function flowerClusterTexture() {
  return canvasTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const r = rng(1862 * 3);
    const blossom = (x, y, s, rot, shade) => {
      g.save();
      g.translate(x, y);
      g.rotate(rot);
      g.scale(s, s);
      // five soft petals
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU - Math.PI / 2;
        const px = Math.cos(a) * 9;
        const py = Math.sin(a) * 9;
        const grd = g.createRadialGradient(px, py, 1, px, py, 12);
        grd.addColorStop(0, `rgba(255,250,255,${shade})`);
        grd.addColorStop(0.65, `rgba(240,232,250,${shade * 0.96})`);
        grd.addColorStop(1, `rgba(206,190,232,${shade * 0.25})`);
        g.fillStyle = grd;
        g.beginPath();
        g.ellipse(px, py, 7.4, 9.6, a + Math.PI / 2, 0, TAU);
        g.fill();
      }
      // throat
      const th = g.createRadialGradient(0, 0, 0, 0, 0, 6);
      th.addColorStop(0, 'rgba(120,92,164,0.55)');
      th.addColorStop(1, 'rgba(190,170,220,0)');
      g.fillStyle = th;
      g.beginPath();
      g.arc(0, 0, 6, 0, TAU);
      g.fill();
      g.restore();
    };
    // loose spherical pom-pom of ~20 blossoms
    for (let i = 0; i < 22; i++) {
      const a = r() * TAU;
      const rad = Math.pow(r(), 0.55) * 78;
      const x = w / 2 + Math.cos(a) * rad;
      const y = h / 2 + Math.sin(a) * rad;
      blossom(x, y, 0.72 + r() * 0.6, r() * TAU, 0.65 + r() * 0.35);
    }
    // buds / stem hints
    for (let i = 0; i < 7; i++) {
      const a = r() * TAU;
      const rad = 70 + r() * 26;
      g.fillStyle = 'rgba(214,198,236,0.5)';
      g.beginPath();
      g.ellipse(w / 2 + Math.cos(a) * rad, h / 2 + Math.sin(a) * rad, 4, 6, a, 0, TAU);
      g.fill();
    }
  }, {wrap: THREE.ClampToEdgeWrapping});
}

function petalTexture() {
  return canvasTex(128, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const grd = g.createLinearGradient(64, 10, 64, 118);
    grd.addColorStop(0, 'rgba(255,253,255,1)');
    grd.addColorStop(0.5, 'rgba(244,236,252,0.98)');
    grd.addColorStop(1, 'rgba(214,196,236,0.92)');
    g.fillStyle = grd;
    g.beginPath();
    g.moveTo(64, 8);
    g.bezierCurveTo(104, 30, 116, 78, 64, 120);
    g.bezierCurveTo(12, 78, 24, 30, 64, 8);
    g.closePath();
    g.fill();
    // veins
    g.strokeStyle = 'rgba(170,140,205,0.35)';
    g.lineWidth = 1.2;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(64, 26);
      g.quadraticCurveTo(64 + s * 26, 62, 64 + s * 10, 106);
      g.stroke();
    }
    g.beginPath();
    g.moveTo(64, 20);
    g.lineTo(64, 104);
    g.stroke();
    // slight crinkle shading at the base
    g.fillStyle = 'rgba(150,120,190,0.20)';
    g.beginPath();
    g.ellipse(64, 112, 9, 5, 0, 0, TAU);
    g.fill();
  }, {wrap: THREE.ClampToEdgeWrapping});
}

function leafTexture() {
  return canvasTex(128, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const grd = g.createLinearGradient(20, 20, 100, 108);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(1, 'rgba(206,220,196,1)');
    g.fillStyle = grd;
    g.beginPath();
    g.moveTo(64, 10);
    g.bezierCurveTo(104, 34, 110, 82, 64, 118);
    g.bezierCurveTo(18, 82, 24, 34, 64, 10);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(150,168,138,0.7)';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(64, 16);
    g.lineTo(64, 110);
    g.stroke();
  }, {wrap: THREE.ClampToEdgeWrapping});
}

/* ------------------------------------------------------------------ export */

export function buildTextures(renderer) {
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const withAniso = (t, a = aniso) => {
    t.anisotropy = a;
    t.needsUpdate = true;
    return t;
  };
  const plaster = withAniso(plasterTexture());
  const plasterN = normalFromHeight(plasterHeight(), 1.5);
  const paving = withAniso(pavingTexture(), aniso);
  const pavingN = normalFromHeight(pavingHeight(), 2.2);
  const asphalt = withAniso(asphaltTexture(), aniso);
  const asphaltN = normalFromHeight(asphaltHeight(), 1.8);
  const filigree = withAniso(filigreeTexture(), aniso);
  const corrugated = withAniso(corrugatedTexture(), aniso);
  const corrugatedN = normalFromHeight(corrugatedHeight(), 3.2);
  const earth = withAniso(earthTexture(), aniso);
  const interior = withAniso(interiorTexture());
  const studio = withAniso(studioCover(), aniso);
  const vogue = withAniso(vogueCover(), aniso);
  const painting = withAniso(harbourPainting(), aniso);
  const chalk = withAniso(chalkboardTexture(), aniso);
  const numbers = withAniso(numerals(), aniso);
  const moon = withAniso(moonTexture(), 4);
  const star = starTexture();
  const flower = withAniso(flowerClusterTexture(), aniso);
  const petal = withAniso(petalTexture(), aniso);
  const leaf = withAniso(leafTexture(), aniso);

  return {
    plaster, plasterN, paving, pavingN, asphalt, asphaltN, filigree, corrugated, corrugatedN,
    interior, studio, vogue, painting, chalk, numbers, moon, star, flower, petal, leaf, earth,
    coverData: {studio: studio.image.toDataURL('image/jpeg', 0.9), vogue: vogue.image.toDataURL('image/jpeg', 0.9)},
    paintingData: painting.image.toDataURL('image/jpeg', 0.92),
  };
}

