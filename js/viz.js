/* ============================================================
   viz.js — المان‌های تصویری پنل (نمودارک‌ها به‌جای متن)
   ============================================================ */
(function () {
  'use strict';
  const { fa } = K;
  const S = window.S;

  const svg = (w, h, body, cls = '') =>
    `<svg class="viz-svg ${cls}" viewBox="0 0 ${w} ${h}" direction="ltr" role="img">${body}</svg>`;
  const txt = (x, y, s, o = {}) =>
    `<text x="${x}" y="${y}" fill="${o.c || '#cbd5e1'}" font-size="${o.s || 11}" font-weight="${o.b ? 700 : 400}" text-anchor="${o.a || 'middle'}"${/[ء-يپچژگک]/.test(s) ? ' direction="rtl"' : ''}>${s}</text>`;
  const dot = (x, y, c, r = 3.5, o = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${o}/>`;
  const line = (x1, y1, x2, y2, c, w = 1.5, dash = '') =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${dash ? `stroke-dasharray="${dash}"` : ''}/>`;
  const path = (d, c, w = 2, fill = 'none') =>
    `<path d="${d}" fill="${fill}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

  const G = '#34d399', R = '#fb7185', A = '#fbbf24', CY = '#22d3ee', VI = '#a78bfa', PK = '#f472b6';

  // ---------- نمودارک هر روش ----------
  S.mini = kind => {
    let b = '';
    if (kind === 'linear') {
      b = line(8, 48, 92, 10, CY, 2.5);
      [[16, 40, 47], [30, 44, 38], [44, 24, 32], [58, 34, 26], [72, 12, 19], [84, 22, 14]].forEach(([x, y, yl]) => {
        b += line(x, y, x, yl, R, 1.2) + dot(x, y, '#67e8f9');
      });
    } else if (kind === 'lsq') {
      b = `<polygon points="0,0 46,0 38,34 0,48" fill="#f8717133"/><polygon points="46,0 100,0 100,26 38,34" fill="#fbbf2433"/><polygon points="0,48 38,34 100,26 100,56 0,56" fill="#34d39933"/>`;
      [[14, 14], [22, 27], [10, 33]].forEach(p => (b += dot(p[0], p[1], '#f87171')));
      [[62, 10], [76, 17], [86, 8]].forEach(p => (b += dot(p[0], p[1], A)));
      [[30, 47], [56, 43], [80, 40]].forEach(p => (b += dot(p[0], p[1], G)));
    } else if (kind === 'fisher') {
      b = line(10, 50, 92, 14, '#e2e8f0', 2);
      [[20, 18, 29, 42, G], [34, 14, 42, 36, G], [30, 28, 34, 39, G], [62, 44, 57, 29, R], [76, 40, 70, 24, R], [82, 48, 74, 22, R]].forEach(([x, y, px, py, c]) => {
        b += line(x, y, px, py, '#64748b', 1, '2 2') + dot(x, y, c) + dot(px, py, c, 2.2);
      });
    } else {
      b = line(6, 48, 94, 48, '#475569', 1) + line(6, 8, 94, 8, '#475569', 1, '3 3') + path('M6 47 C40 47 44 45 50 28 S60 9 94 9', PK, 2.5);
      [14, 24, 34].forEach(x => (b += dot(x, 48, G)));
      [66, 76, 86].forEach(x => (b += dot(x, 8, R)));
    }
    return svg(100, 56, b, 'mini');
  };

  // ---------- اندازه‌ی قدم روی کاسه ----------
  S.lr = kind => {
    const bowl = x => 46 - ((x - 40) ** 2) / 36;
    let b = path('M4 10 Q40 82 76 10', '#64748b', 1.5);
    const seq = { slow: [8, 12, 16, 20], good: [8, 22, 31, 37, 40], mid: [8, 36, 40], bounce: [10, 66, 18, 58, 26], diverge: [30, 52, 22, 62, 8, 76] }[kind];
    const c = { slow: '#94a3b8', good: G, mid: CY, bounce: A, diverge: R }[kind];
    b += path('M' + seq.map(x => `${x} ${bowl(x)}`).join(' L'), c, 1.4);
    seq.forEach((x, i) => (b += dot(x, bowl(x), c, i === seq.length - 1 ? 3.6 : 2.2)));
    return svg(80, 52, b, 'lr');
  };

  // ---------- معادله‌ی رنگی ----------
  // parts: رشته = عملگر ، {v, l, c} = بلوک
  S.eq = parts => `<div class="eq">${parts.map(p =>
    typeof p === 'string' ? `<span class="op">${p}</span>`
      : `<span class="blk" style="--bc:${p.c || 'var(--accent)'}"><b ${p.id ? `id="${p.id}"` : ''}>${p.v}</b>${p.l ? `<small>${p.l}</small>` : ''}</span>`).join('')}</div>`;

  // ---------- محور عددی ----------
  S.numline = o => {
    const W = 360, H = o.height || 78, y = H - 30, x = v => 14 + ((v - o.min) / (o.max - o.min)) * (W - 28);
    let b = '';
    (o.zones || []).forEach(z => (b += `<rect x="${x(z.from)}" y="${y - 12}" width="${x(z.to) - x(z.from)}" height="24" rx="6" fill="${z.c}" opacity=".18"/>` + (z.t ? txt((x(z.from) + x(z.to)) / 2, H - 4, z.t, { c: z.c, b: true }) : '')));
    b += line(14, y, W - 14, y, '#64748b');
    (o.ticks || []).forEach(v => (b += line(x(v), y - 3, x(v), y + 3, '#64748b') + txt(x(v), y + 17, fa(v), { c: '#64748b', s: 10 })));
    (o.marks || []).forEach(m => {
      if (m.bar) b += line(x(m.v), y - 18, x(m.v), y + 12, m.c, 2.5);
      else b += dot(x(m.v), y, m.c, m.r || 4.5, m.ring ? `stroke="#fff" stroke-width="2"` : '');
      if (m.t) b += txt(x(m.v), y - (m.up || 22), m.t, { c: m.c, b: true });
    });
    return svg(W, H, b);
  };

  // ---------- ستون‌های مثبت/منفی (خطای هر نمونه) ----------
  S.signedBars = (vals, max) => {
    const W = 360, H = 96, step = (W - 16) / vals.length, mid = 42;
    let b = line(8, mid, W - 8, mid, '#64748b');
    vals.forEach((v, i) => {
      const h = Math.min(38, (Math.abs(v) / max) * 38), x = 8 + i * step + step * 0.18;
      b += `<rect x="${x}" y="${v >= 0 ? mid - h : mid}" width="${step * 0.64}" height="${Math.max(1, h)}" rx="3" fill="${v >= 0 ? A : R}"/>` + txt(x + step * 0.32, H - 4, fa(i + 1), { c: '#64748b', s: 10 });
    });
    return svg(W, H, b);
  };

  // ---------- احتمال هر نمونه (۰ تا ۱) ----------
  S.probBars = (probs, truth) => {
    const W = 360, H = 128, step = (W - 40) / probs.length, top = 14, base = 100;
    let b = line(32, base, W - 8, base, '#64748b') + line(32, (top + base) / 2, W - 8, (top + base) / 2, A, 1, '4 4')
      + txt(16, base + 4, fa(0) + '٪', { s: 10 }) + txt(16, (top + base) / 2 + 4, fa(50) + '٪', { c: A, s: 10 }) + txt(16, top + 4, fa(100) + '٪', { s: 10 });
    probs.forEach((p, i) => {
      const x = 32 + i * step + step * 0.22, w = step * 0.56, h = Math.max(1.5, p * (base - top));
      const c = truth[i] ? R : G, ok = (p >= 0.5 ? 1 : 0) === truth[i];
      b += `<rect x="${x}" y="${base - h}" width="${w}" height="${h}" rx="3" fill="${c}" opacity=".85"/>`
        + dot(x + w / 2, truth[i] ? top : base, 'none', 5, `stroke="${c}" stroke-width="2"`)
        + txt(x + w / 2, H - 14, fa(i + 1), { c: '#94a3b8', s: 10 })
        + txt(x + w / 2, H - 1, ok ? '✓' : '✗', { c: ok ? G : A, s: 12, b: true });
    });
    return svg(W, H, b);
  };

  // ---------- نوار احتمال ----------
  S.gauge = (p, label = '') => `<div class="gauge"><div class="track"><i style="left:${p * 100}%"></i></div>
    <div class="ends"><span>${fa(0)}٪</span><b>${label}</b><span>${fa(100)}٪</span></div></div>`;

  // ---------- ردیف نمونه‌ها ----------
  S.people = items => `<div class="people">${items.map(it =>
    `<span class="p ${it.bad ? 'bad' : ''}" style="--pc:${it.c}" title="${it.title || ''}">${it.t}${it.mark ? `<i>${it.mark}</i>` : ''}</span>`).join('')}</div>`;

  // ---------- جدول رنگی کوچک ----------
  S.grid = (M, color, o = {}) =>
    `<div class="mx" ${o.data ? `data-f="${o.data}"` : ''}><div class="cells" style="grid-template-columns:repeat(${M[0].length},1fr)">${M.map((r, i) => r.map((v, j) =>
      `<span style="background:${color(v, i, j)}">${o.fmt ? o.fmt(v) : ''}</span>`).join('')).join('')}</div>${o.name ? `<b>${o.name}</b>` : ''}</div>`;

  // ---------- پراکندگی دوبعدی ----------
  S.scatter = o => {
    const W = 360, H = o.height || 190;
    const x = v => 36 + (v / o.xmax) * (W - 50), y = v => H - 28 - (v / o.ymax) * (H - 42);
    let b = line(36, H - 28, W - 10, H - 28, '#64748b') + line(36, H - 28, 36, 10, '#64748b')
      + txt((36 + W) / 2, H - 4, o.xl, { c: '#94a3b8' })
      + `<text transform="translate(13 ${(H - 28) / 2}) rotate(-90)" fill="#94a3b8" font-size="11" text-anchor="middle">${o.yl}</text>`
      + txt(x(o.xmax), H - 16, fa(o.xmax), { c: '#64748b', s: 10 }) + txt(28, y(o.ymax) + 4, fa(o.ymax), { c: '#64748b', s: 10 });
    o.pts.forEach((p, i) => (b += dot(x(p[0]), y(p[1]), p[2], 8) + txt(x(p[0]), y(p[1]) + 3.5, fa(i + 1), { c: '#020617', s: 10, b: true })));
    return svg(W, H, b);
  };

  // ---------- مربع خطا ----------
  S.errorSketch = () => {
    let b = line(20, 112, 250, 40, CY, 3) + txt(268, 40, 'h(x)', { c: CY, b: true });
    const x = 116, yh = 82, y = 30, s = yh - y;
    b += `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="${R}" opacity=".18" stroke="${R}"/>`
      + line(x, yh, x, y, R, 3) + dot(x, y, '#67e8f9', 6) + dot(x, yh, CY, 4)
      + txt(x - 12, y + 4, 'y', { c: '#67e8f9', b: true, s: 13 }) + txt(x - 12, yh - 2, 'h', { c: CY, b: true, s: 13 })
      + txt(x - 26, (y + yh) / 2 + 4, 'خطا', { c: R, b: true })
      + txt(x + s / 2, y + s / 2 + 4, '(h−y)²', { c: '#fecdd3', b: true, s: 12 });
    return svg(300, 122, b);
  };

  // ---------- تعمیم در برابر بیش‌برازش ----------
  S.fitSketch = () => {
    const pts = [[14, 52], [34, 34], [54, 44], [74, 22], [94, 30], [114, 12]];
    const dots = pts.map(p => dot(p[0], p[1], '#67e8f9')).join('');
    const smooth = svg(128, 76, line(8, 54, 122, 13, G, 2.5) + dots + dot(84, 26, 'none', 6, `stroke="#fff" stroke-width="2"`));
    const wiggle = svg(128, 76, path('M8 66 C12 56 12 52 14 52 C20 52 24 34 34 34 S46 62 54 44 S66 6 74 22 S86 56 94 30 S108 -6 114 12 L122 34', R, 2) + dots + dot(84, 46, 'none', 6, `stroke="#fff" stroke-width="2"`));
    return `<div class="duo"><figure style="--fc:${G}">${smooth}<figcaption>تعمیم ✓</figcaption></figure><figure style="--fc:${R}">${wiggle}<figcaption>بیش‌برازش ✗</figcaption></figure></div>`;
  };

  // ---------- معیار فیشر: خوب و بد ----------
  S.fisherSketch = () => {
    const cloud = (cx, cy, rx, ry, c) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${c}" opacity=".16" stroke="${c}"/>`
      + [[-0.5, -0.3], [0.4, -0.5], [0.1, 0.1], [-0.3, 0.5], [0.55, 0.35]].map(p => dot(cx + p[0] * rx, cy + p[1] * ry, c, 2.6)).join('') + dot(cx, cy, A, 4);
    const good = svg(128, 76, cloud(30, 40, 20, 18, G) + cloud(98, 40, 20, 18, R) + line(30, 40, 98, 40, '#fff', 1.5, '3 3'));
    const bad = svg(128, 76, cloud(48, 40, 38, 28, G) + cloud(80, 40, 38, 28, R) + line(48, 40, 80, 40, '#fff', 1.5, '3 3'));
    return `<div class="duo"><figure style="--fc:${G}">${good}<figcaption>J بزرگ ✓</figcaption></figure><figure style="--fc:${R}">${bad}<figcaption>J کوچک ✗</figcaption></figure></div>`;
  };

  // ---------- کارت روش ----------
  S.method = (k, kind, inp, out, result = '') => {
    const c = window.CHAPTERS[k];
    return `<button class="method" style="--cc:${c.color}" data-go="${S.first(k)}">
      <span class="ttl">${fa(k)} · ${c.short}</span>
      ${S.mini(kind)}
      <span class="io"><span>${inp}</span><em>←</em><span>${out}</span></span>
      ${result ? `<b>${result}</b>` : ''}
    </button>`;
  };

  S.VIZ = { G, R, A, CY, VI, PK };
})();
