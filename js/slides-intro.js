/* ============================================================
   slides-intro.js — فصل‌ها، ابزارهای پنل و اسلاید شروع
   ============================================================ */
(function () {
  'use strict';
  const { THREE, C } = K;

  window.CHAPTERS = [
    { short: 'شروع', full: '', color: '#38bdf8' },
    { short: 'رگرسیون خطی', full: 'قیمت خانه', color: '#22d3ee' },
    { short: 'کمترین مربعات', full: 'رتبه‌ی رستوران', color: '#fbbf24' },
    { short: 'فیشر', full: 'تشخیص تومور', color: '#a78bfa' },
    { short: 'لجستیک', full: 'تشخیص تومور', color: '#f472b6' },
  ];
  window.SLIDES = [];

  // ---------- ابزارهای ساخت HTML پنل ----------
  const cell = c => (c && typeof c === 'object' ? `<td class="${c.cls || ''}"${c.span ? ` colspan="${c.span}"` : ''}>${c.t}</td>` : `<td>${c}</td>`);
  const S = {
    tbl(head, rows, o = {}) {
      return `<div class="tbl-wrap"${o.maxh ? ` style="max-height:${o.maxh}px;overflow:auto"` : ''}><table class="tbl" ${o.id ? `id="${o.id}"` : ''}>
        <thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead>
        <tbody>${rows.map((r, i) => `<tr ${o.hl !== false ? `data-hl="${i}"` : ''} ${o.rowAttr ? o.rowAttr(i) : ''}>${r.map(cell).join('')}</tr>`).join('')}</tbody>
        ${o.foot ? `<tfoot><tr>${o.foot.map(cell).join('')}</tr></tfoot>` : ''}
      </table></div>`;
    },
    kpi(k, v, o = {}) {
      return `<div class="kpi ${o.big ? 'big' : ''}"><div class="k">${k}</div><div class="v ${o.ac ? 'ac' : ''}" ${o.id ? `id="${o.id}"` : ''} ${o.style ? `style="${o.style}"` : ''}>${v}</div></div>`;
    },
    idea(e, html) { return `<div class="idea"><span class="e">${e}</span><div>${html}</div></div>`; },
    flow(steps) {
      return `<div class="flow">${steps.map(s => `<div class="st"><span class="e">${s.e}</span>${s.b ? `<b>${s.b}</b>` : ''}${s.t || ''}</div>`).join('<span class="ar">←</span>')}</div>`;
    },
    tiles(items) {
      return `<div class="tiles">${items.map(s => `<div class="tile" ${s.c ? `style="--tc:${s.c}"` : ''}><span class="e">${s.e}</span>${s.b ? `<b>${s.b}</b>` : ''}${s.t ? `<small>${s.t}</small>` : ''}</div>`).join('')}</div>`;
    },
    hint(html) { return `<div class="hint-line">${html}</div>`; },
    simple(html) { return `<div class="simple">${html}</div>`; },
    analogy(ic, html) { return `<div class="analogy"><span class="ic">${ic}</span><div>${html}</div></div>`; },
    more(html, title = 'جزئیات ریاضی (اختیاری)') {
      return `<details class="more"><summary>🔢 ${title}</summary><div class="in">${html}</div></details>`;
    },
    note(html, type = '', ic = '💡') { return `<div class="note ${type}"><span class="ic">${ic}</span><div>${html}</div></div>`; },
    first: ch => window.SLIDES.findIndex(s => s.ch === ch),
    $: (root, sel) => root.querySelector(sel),
    $$: (root, sel) => [...root.querySelectorAll(sel)],
    seg(id, items, on) {
      return `<div class="seg" id="${id}">${items.map(it => `<button data-v="${it.v}" class="${String(it.v) === String(on) ? 'on' : ''}">${it.t}</button>`).join('')}</div>`;
    },
    bindSeg(root, id, fn) {
      const el = root.querySelector('#' + id);
      el.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
        el.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
        fn(b.dataset.v);
      }));
      return v => el.querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.v === String(v)));
    },
    slider(id, label, min, max, step, val) {
      return `<div class="slider"><label for="${id}">${label}</label><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"><output id="${id}-o"></output></div>`;
    },
  };
  window.S = S;

  // =====================================================
  // اسلاید ۰ — شروع
  // =====================================================
  SLIDES.push({
    ch: 0,
    title: 'یادگیری ماشین، این بار سه‌بعدی!',
    sub: 'ببین، بچرخان، بازی کن!',
    panel: () => `
      ${S.idea('🚀', '<b>۴ مسئله</b>، <b>۴ روش</b> — همه زنده و سه‌بعدی.')}
      <div class="chap-cards">
        ${[1, 2, 3, 4].map(k => {
          const c = CHAPTERS[k];
          const desc = ['', '🏠 قیمت خانه چند است؟', '🍽️ رستوران ضعیف، متوسط یا عالی؟', '🔦 تومور خوش‌خیم یا بدخیم؟', '🎚️ چند درصد احتمال بدخیمی؟'][k];
          return `<div class="chap-card" style="--cc:${c.color}" data-go="${S.first(k)}">
            <div class="num">${K.fa(k)}</div>
            <div><b>${c.short} — ${c.full}</b><span>${desc}</span></div>
          </div>`;
        }).join('')}
      </div>
      <h3>🎮 راهنما</h3>
      ${S.tiles([
        { e: '🖱️', b: 'کشیدن', t: 'چرخش' },
        { e: '🔍', b: 'اسکرول', t: 'بزرگ‌نمایی' },
        { e: '👆', b: 'روی نقطه', t: 'جزئیات' },
        { e: '⌨️', b: '← →', t: 'اسلاید بعد/قبل' },
        { e: '🗺️', b: 'T', t: 'نمای بالا' },
        { e: '🪐', b: 'گوی‌ها', t: 'پرش به فصل' },
      ])}
    `,
    scene() {
      const g = new THREE.Group();
      // موج نقطه‌ای
      const N = 90, pos = new Float32Array(N * N * 3), col = new Float32Array(N * N * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.07, vertexColors: true, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
      g.add(pts);
      const cA = new THREE.Color(C.cyan), cB = new THREE.Color(C.violet), cC = new THREE.Color(C.pink), tc = new THREE.Color();
      // صفحه‌ی «مدل»
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshStandardMaterial({ color: C.cyan, emissive: C.cyan, emissiveIntensity: 0.4, transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false }));
      plane.rotation.x = -Math.PI / 2;
      const pg = [];
      for (let i = -4.5; i <= 4.5; i += 1.5) pg.push(i, 0, -4.5, i, 0, 4.5, -4.5, 0, i, 4.5, 0, i);
      const pl = K.segs(pg, C.cyan, 0.35); pl.rotation.x = -Math.PI / 2; pl.rotation.x = 0;
      const planeG = new THREE.Group(); planeG.add(plane, pl); planeG.position.y = 0.4;
      g.add(planeG);
      // چهار گوی فصل‌ها
      const orbs = [1, 2, 3, 4].map(k => {
        const c = new THREE.Color(CHAPTERS[k].color).getHex();
        const o = new THREE.Group();
        const b = K.ball(c, 0.34); b.castShadow = false;
        const gl = K.glow(c, 2.4, 0.85);
        const lb = K.label(`${K.fa(k)} · ${CHAPTERS[k].short}`, 'big click', [0, 0.75, 0], { color: CHAPTERS[k].color, onClick: () => goSlide(S.first(k)) });
        o.add(b, gl, lb);
        K.tip(b, `<b>فصل ${K.fa(k)}</b><br>${CHAPTERS[k].short} — ${CHAPTERS[k].full}<br><span style="color:#94a3b8">کلیک روی برچسب برای رفتن به فصل</span>`);
        g.add(o);
        return o;
      });
      return {
        group: g,
        cam: { p: [0, 5.2, 13], t: [0, 1.2, 0] },
        update(dt, t) {
          let k = 0;
          for (let j = 0; j < N; j++) for (let i = 0; i < N; i++, k++) {
            const x = (i / (N - 1) - 0.5) * 16, z = (j / (N - 1) - 0.5) * 16;
            const y = 0.55 * Math.sin(0.55 * x + t * 0.9) * Math.cos(0.45 * z + t * 0.7) + 0.25 * Math.sin(0.25 * (x + z) - t * 0.6);
            pos[k * 3] = x; pos[k * 3 + 1] = y - 0.6; pos[k * 3 + 2] = z;
            const s = (y + 0.8) / 1.6;
            if (s < 0.5) tc.copy(cA).lerp(cB, s * 2); else tc.copy(cB).lerp(cC, (s - 0.5) * 2);
            const fade = Math.max(0, 1 - Math.hypot(x, z) / 9);
            col[k * 3] = tc.r * fade; col[k * 3 + 1] = tc.g * fade; col[k * 3 + 2] = tc.b * fade;
          }
          geo.attributes.position.needsUpdate = true;
          geo.attributes.color.needsUpdate = true;
          planeG.rotation.z = Math.sin(t * 0.3) * 0.12;
          planeG.rotation.x = Math.cos(t * 0.25) * 0.1;
          orbs.forEach((o, i) => {
            const a = t * 0.22 + (i * Math.PI) / 2;
            o.position.set(Math.cos(a) * 5, 2.4 + Math.sin(t * 1.3 + i) * 0.3, Math.sin(a) * 5);
          });
        },
      };
    },
  });
})();
