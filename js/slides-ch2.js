/* ============================================================
   فصل ۲ — رده‌بندی با کمترین مربعات: رتبه‌ی رستوران
   ============================================================ */
(function () {
  'use strict';
  const { THREE, C, V3, fa } = K;
  const { R } = ML;

  const X = K.lin(0, 1, -3, 3), Z = K.lin(0, 1, 3, -3), Y = K.lin(0, 1, 0, 2.2);
  const CC = [C.red, C.amber, C.green];
  const CH = ['#f87171', '#fbbf24', '#34d399'];
  const CN = ['ضعیف (۱)', 'متوسط (۲)', 'عالی (۳)'];
  const pill = c => `<span class="pill" style="color:${CH[c - 1]};background:${CH[c - 1]}1a">${CN[c - 1]}</span>`;
  const n = (v, d = 2) => String(+v.toFixed(d));
  const bm = (M, d = 2) => '\\begin{bmatrix}' + M.map(r => r.map(v => n(v, d)).join('&')).join('\\\\') + '\\end{bmatrix}';
  const classLegend = [{ c: C.red, t: 'رتبه‌ی ۱ — ضعیف' }, { c: C.amber, t: 'رتبه‌ی ۲ — متوسط' }, { c: C.green, t: 'رتبه‌ی ۳ — عالی' }];

  function restAxes(o = {}) {
    return K.axes({
      x: { map: X, min: 0, max: 1, ticks: [0, 0.25, 0.5, 0.75, 1], fmt: v => fa(v, 2), title: 'x₁ : کیفیت غذا', color: '#fda4af' },
      z: { map: Z, min: 0, max: 1, ticks: [0, 0.25, 0.5, 0.75, 1], fmt: v => fa(v, 2), title: 'x₂ : کیفیت سرویس', color: '#93c5fd' },
      y: o.y, floorOpacity: o.floorOpacity,
    });
  }
  const tipFor = i => `<b>رستوران ${fa(i + 1)}</b><br>کیفیت غذا x₁ = ${fa(R.x1[i], 1)}<br>کیفیت سرویس x₂ = ${fa(R.x2[i], 1)}<br>رتبه: ${CN[R.y[i] - 1]}`;

  // =====================================================
  // ۲-۱ داده‌ها
  // =====================================================
  SLIDES.push({
    ch: 2, ref: 'اسلاید ۲۱ و ۲۲',
    title: 'رستوران‌ها را رتبه‌بندی کنیم',
    sub: 'ضعیف، متوسط یا عالی؟',
    legend: classLegend,
    panel: () => `
      ${S.idea('🍽️', 'این بار جواب یک <b>دسته</b> است، نه یک عدد.')}
      ${S.flow([{ e: '🍲', b: 'غذا', t: '۰ تا ۱' }, { e: '🤵', b: 'سرویس', t: '۰ تا ۱' }, { e: '🤖', b: 'مدل' }, { e: '🏷️', b: 'رتبه' }])}
      ${S.tiles([{ e: '👎', b: 'ضعیف', t: 'رتبه ۱', c: CH[0] }, { e: '👌', b: 'متوسط', t: 'رتبه ۲', c: CH[1] }, { e: '⭐', b: 'عالی', t: 'رتبه ۳', c: CH[2] }])}
      ${S.tbl(['رستوران', 'کیفیت غذا', 'کیفیت سرویس', 'رتبه'],
        R.x1.map((a, i) => [fa(i + 1), fa(a, 1), fa(R.x2[i], 1), pill(R.y[i])]),
        { rowAttr: i => (i === 2 ? 'class="flag"' : '') })}
      ${S.hint('ارتفاع ستون = رتبه. عالی‌ها گوشه‌ی «هر دو بالا» هستند.')}
      ${S.more('در جدول اسلاید ۲۱ ردیف سوم (۰٫۹، ۰٫۲، رتبه ۲) نوشته شده، اما نمودار اسلاید ۲۲ و ماتریس‌های اسلاید ۲۴ و همه‌ی جواب‌ها با <b>(۰٫۹، ۰٫۵، رتبه ۳)</b> حساب شده‌اند. ما هم برای اینکه عددها با جواب‌های اسلاید بخوانند همین را به کار می‌بریم (ردیف زرد).', 'چرا ردیف سوم زرد است؟')}
    `,
    scene() {
      const g = new THREE.Group();
      const YR = K.lin(0, 3, 0, 3);
      g.add(restAxes({ y: { map: YR, min: 0, max: 3, ticks: [0, 1, 2, 3], fmt: v => fa(v), title: 'رتبه', color: '#fde68a' } }));
      const items = [];
      R.x1.forEach((a, i) => {
        const c = CC[R.y[i] - 1];
        const h = YR(R.y[i]);
        const col = K.rod(c, 0.13, { shadow: true, emissiveIntensity: 0.35, transparent: true, opacity: 0.88 });
        const top = K.ball(c, 0.2, { emissiveIntensity: 0.6 });
        const p = new V3(X(a), 0, Z(R.x2[i]));
        top.position.set(p.x, h, p.z);
        const lb = K.label('★'.repeat(R.y[i]), 'pt', [p.x, h + 0.45, p.z], { color: CH[R.y[i] - 1] });
        g.add(col, top, lb);
        K.tip(top, tipFor(i)); K.tip(col, tipFor(i));
        const setH = k => K.setRod(col, [p.x, 0, p.z], [p.x, Math.max(0.002, h * k), p.z]);
        setH(0.001);
        K.anim(0.9, e => { setH(e); top.position.y = Math.max(0.2, h * e); }, K.ease.back, 0.3 + i * 0.1);
        if (i === 2) {
          const ring = new THREE.Mesh(K.RING, new THREE.MeshBasicMaterial({ color: C.amber, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }));
          ring.rotation.x = -Math.PI / 2; ring.position.set(p.x, 0.01, p.z); ring.scale.setScalar(0.42); g.add(ring);
          g.add(K.label('داده‌ی اصلاح‌شده', 'pt', [p.x, 0.05, p.z + 0.7], { color: '#fbbf24' }));
          items.ring = ring;
        }
        items.push({ top, lb });
      });
      return {
        group: g, cam: { p: [6.5, 6.5, 9], t: [0, 1, 0] },
        update(dt, t) { if (items.ring) items.ring.scale.setScalar(0.42 + 0.06 * Math.sin(t * 4)); },
        highlight(i, on) { items[i].top.scale.setScalar(on ? 0.34 : 0.2); items[i].lb.element.classList.toggle('big', on); },
      };
    },
  });

  // =====================================================
  // ۲-۲ کدگذاری یک‌داغ و جواب ماتریسی
  // =====================================================
  SLIDES.push({
    ch: 2, ref: 'اسلاید ۲۳ تا ۲۵',
    title: 'سه دسته = سه مدل کوچک',
    sub: 'برای هر دسته یک تخته.',
    legend: [{ c: C.slate, t: 'x₀ = ۱ (ستون ثابت)' }, { c: C.blue, t: 'x₁ کیفیت غذا' }, { c: C.violet, t: 'x₂ کیفیت سرویس' }, ...classLegend],
    panel: () => `
      ${S.idea('🧩', 'به‌جای یک مدل، <b>سه مدل کوچک</b>؛ هر کدام یک سؤال بله/خیر.')}
      ${S.tiles([{ e: '👎', b: 'ضعیف است؟', c: CH[0] }, { e: '👌', b: 'متوسط است؟', c: CH[1] }, { e: '⭐', b: 'عالی است؟', c: CH[2] }])}
      <h3>🏷️ جواب درست: یک‌داغ</h3>
      ${S.flow([{ e: '⭐', b: 'عالی' }, { e: '🔢', b: '(۰، ۰، ۱)' }])}
      <h3>🧱 سه جدول سه‌بعدی</h3>
      ${S.tiles([{ e: '📋', b: 'X', t: 'نمره‌ها', c: '#93c5fd' }, { e: '✅', b: 'Y', t: 'جواب‌های درست', c: '#fde68a' }, { e: '🔧', b: 'θ', t: 'نتیجه‌ی یادگیری', c: '#f9a8d4' }])}
      <div class="controls">
        <button class="btn" data-f="x">نگاه به X</button><button class="btn" data-f="y">نگاه به Y</button><button class="btn" data-f="t">نگاه به θ</button><button class="btn primary" data-f="all">همه</button>
      </div>
      ${S.note('بدون تکرار: یک <b>فرمول آماده</b>، یک‌جا جواب می‌دهد.', 'ok', '⚡')}
      ${S.more(`<div class="formula">\\[h^{(k)}(x)=\\theta_{k0}+\\theta_{k1}x_1+\\theta_{k2}x_2,\\qquad k=1,2,3\\]</div>
        <div class="formula sm">\\(X=${bm(R.X, 1)}\\quad Y=${bm(R.Y, 0)}\\)</div>
        <div class="formula">\\[\\theta=(X^TX)^{-1}X^TY\\]</div>
        <div class="formula sm">\\(X^TX=${bm(R.XtX, 2)}\\)</div>
        <div class="formula sm">\\(\\theta=${bm(R.theta, 2)}\\)</div>
        <p style="font-size:.9em">ستون k ام θ ضرایب مدل کلاس k است؛ مثلاً ستون اول: \\(h^{(1)}=1.37-1.14x_1-0.76x_2\\). عددها با اسلاید ۲۵ یکی هستند.</p>`)}
    `,
    scene() {
      const g = new THREE.Group();
      const pitch = 0.56, w = 0.44;
      function barMatrix(M, o) {
        const mg = new THREE.Group();
        const rows = M.length, cols = M[0].length;
        const W = cols * pitch, D = rows * pitch;
        const base = new THREE.Mesh(K.BOX, new THREE.MeshStandardMaterial({ color: 0x111a36, transparent: true, opacity: 0.85, roughness: 0.9 }));
        base.scale.set(W + 0.2, 0.05, D + 0.2); base.position.set(o.x, -0.03, 0); base.receiveShadow = true;
        mg.add(base);
        const bars = [];
        M.forEach((r, i) => r.forEach((v, j) => {
          const h = Math.max(0.03, Math.abs(v) * o.scale);
          const col = o.color(i, j, v);
          const b = new THREE.Mesh(K.BOX, K.mat(col, { emissiveIntensity: Math.abs(v) > 0.01 ? 0.45 : 0.08, transparent: true, opacity: Math.abs(v) > 0.01 ? 0.95 : 0.35 }));
          const x = o.x + (j - (cols - 1) / 2) * pitch, z = (i - (rows - 1) / 2) * pitch;
          b.scale.set(w, h, w); b.position.set(x, v < 0 ? -h / 2 : h / 2, z); b.castShadow = true;
          b.userData.h = h; b.userData.neg = v < 0;
          K.tip(b, `<b>${o.name}</b> — سطر ${fa(i + 1)}، ستون ${fa(j + 1)}<br><span class="m">${n(v, 3)}</span>`);
          mg.add(b); bars.push(b);
        }));
        (o.colHeads || []).forEach((t, j) => mg.add(K.label(t, 'pt', [o.x + (j - (cols - 1) / 2) * pitch, 0.05, D / 2 + 0.45], { color: o.headColor ? o.headColor(j) : '' })));
        mg.add(K.label(o.title, 'hero', [o.x, o.titleY || 2.4, -D / 2], { color: o.tc }));
        mg.userData.bars = bars;
        return mg;
      }
      const colX = [C.slate, C.blue, C.violet];
      const mx = barMatrix(R.X, { x: -4.6, scale: 1.4, name: 'X', title: 'X — نمره‌ها', tc: '#93c5fd', color: (i, j) => colX[j], colHeads: ['x₀', 'x₁', 'x₂'] });
      const my = barMatrix(R.Y, { x: -0.6, scale: 1.4, name: 'Y', title: 'Y — جواب‌های درست', tc: '#fde68a', color: (i, j) => CC[j], colHeads: ['۱', '۲', '۳'], headColor: j => CH[j] });
      const mt = barMatrix(R.theta, { x: 3.6, scale: 1.1, name: 'θ', title: 'θ — نتیجه‌ی یادگیری', tc: '#f9a8d4', titleY: 2.6, color: (i, j) => CC[j], colHeads: ['h⁽¹⁾', 'h⁽²⁾', 'h⁽³⁾'], headColor: j => CH[j] });
      mt.add(K.label('x₀', 'tick', [3.6 - 1.25, 0, -pitch])); mt.add(K.label('x₁', 'tick', [3.6 - 1.25, 0, 0])); mt.add(K.label('x₂', 'tick', [3.6 - 1.25, 0, pitch]));
      g.add(mx, my, mt);
      // رشد میله‌ها
      [mx, my, mt].forEach((m, mi) => m.userData.bars.forEach((b, k) => {
        const h = b.userData.h, neg = b.userData.neg;
        b.scale.y = 0.001;
        K.anim(0.7, e => { b.scale.y = Math.max(0.001, h * e); b.position.y = (neg ? -1 : 1) * b.scale.y / 2; }, K.ease.back, 0.3 + mi * 0.6 + k * 0.025);
      }));
      // کف کم‌رنگ
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(14, 7), new THREE.MeshStandardMaterial({ color: 0x0c1430, transparent: true, opacity: 0.5 }));
      fl.rotation.x = -Math.PI / 2; fl.position.y = -0.06; fl.receiveShadow = true; g.add(fl);
      const views = { x: [[-4.6, 4, 5.5], [-4.6, 0.4, 0]], y: [[-0.6, 4, 5.5], [-0.6, 0.4, 0]], t: [[3.6, 3.5, 5], [3.6, 0.3, 0]], all: [[0, 6.5, 9.5], [-0.4, 0.4, 0]] };
      return {
        group: g, cam: { p: views.all[0], t: views.all[1] },
        bind(p) { S.$$(p, '[data-f]').forEach(b => (b.onclick = () => K.flyTo(...views[b.dataset.f]))); },
      };
    },
  });

  // =====================================================
  // ۲-۳ سه صفحه و رأی‌گیری + نمونه‌ی جدید
  // =====================================================
  SLIDES.push({
    ch: 2, ref: 'اسلاید ۲۶ و ۲۷',
    title: 'سه صفحه، یک رأی‌گیری',
    sub: 'تخته‌ی بالاتر برنده است.',
    legend: [...classLegend, { c: '#ffffff', t: 'رستوران جدید (قابل جابه‌جایی)' }],
    panel: () => `
      ${S.idea('🗳️', 'سه تخته = سه داور. <b>بالاترین تخته برنده است!</b>')}
      ${S.hint('رنگ کف = قلمرو هر دسته')}
      <h3>🎮 رستوران را جابه‌جا کنید</h3>
      ${S.slider('rsA', 'کیفیت غذا', 0, 1, 0.01, R.test.x1)}
      ${S.slider('rsB', 'کیفیت سرویس', 0, 1, 0.01, R.test.x2)}
      <div id="rsBars"></div>
      <div class="kpis">${S.kpi('نتیجه', '', { id: 'rsWin', big: true })}</div>
      <div class="controls">
        <button class="btn" id="rsReset">↺ نمونه‌ی اسلاید (۰٫۳ ، ۰٫۵)</button>
        <button class="btn on" data-pl="0" style="--accent:${CH[0]}">صفحه‌ی ۱</button>
        <button class="btn on" data-pl="1" style="--accent:${CH[1]}">صفحه‌ی ۲</button>
        <button class="btn on" data-pl="2" style="--accent:${CH[2]}">صفحه‌ی ۳</button>
      </div>
      ${S.note('نمونه‌ی اسلاید (۰٫۳ ، ۰٫۵) ← برنده: <b>ضعیف</b>', 'ok', '✅')}
      ${S.hint('دکمه‌ی ⊤ = نمای نقشه')}
      ${S.more(`<div class="formula sm">\\(h^{(1)}=1.37-1.14x_1-0.76x_2\\)</div>
        <div class="formula sm">\\(h^{(2)}=-0.01-0.41x_1+0.74x_2\\)</div>
        <div class="formula sm">\\(h^{(3)}=-0.36+1.55x_1+0.02x_2\\)</div>
        <div class="formula">\\[\\text{class}(x)=\\arg\\max_k\\; h^{(k)}(x)\\]</div>
        <p style="font-size:.9em">در اسلاید ۲۶ مقدار سوم ۰٫۱۶ نوشته شده که اشتباه کوچک محاسباتی است (\\(-0.36+1.55\\times0.3+0.02\\times0.5\\approx0.115\\))؛ نتیجه تغییری نمی‌کند.</p>`)}
    `,
    scene() {
      const g = new THREE.Group();
      g.add(restAxes({ y: { map: Y, min: 0, max: 1.5, ticks: [0, 0.5, 1, 1.5], fmt: v => fa(v, 1), title: 'h(x)', color: '#e2e8f0' }, floorOpacity: 0.5 }));
      const cols = CC.map(c => new THREE.Color(c));
      const region = K.floorField(-3, 3, -3, 3, 220, (wx, wz) => {
        const k = R.argmax(R.predict(X.inv(wx), Z.inv(wz)));
        return [cols[k].r * 255, cols[k].g * 255, cols[k].b * 255, 78];
      });
      g.add(region);
      const planes = [0, 1, 2].map(k => {
        const s = K.surface({ fn: (wx, wz) => Y(R.predict(X.inv(wx), Z.inv(wz))[k]), x: [-3, 3], z: [-3, 3], nx: 8, nz: 8, color: CC[k], opacity: 0.26, lineOpacity: 0.75, clip: K.clipY(-1.6, 3.6) });
        g.add(s.group);
        return s;
      });
      // نقاط آموزشی + هدف یک‌داغ
      const stems = [];
      const pts = R.x1.map((a, i) => {
        const c = CC[R.y[i] - 1];
        const b = K.ball(c, 0.15); b.position.set(X(a), 0.15, Z(R.x2[i])); g.add(b);
        K.tip(b, tipFor(i) + '<br><span style="color:#94a3b8">نقطه‌ی کوچک بالای آن، هدف «۱» برای صفحه‌ی همین کلاس است.</span>');
        const tgt = K.ball(c, 0.07, { transparent: true, opacity: 0.8 }); tgt.position.set(X(a), Y(1), Z(R.x2[i])); g.add(tgt);
        stems.push(X(a), 0.15, Z(R.x2[i]), X(a), Y(1), Z(R.x2[i]));
        return b;
      });
      g.add(K.segs(stems, 0xcbd5e1, 0.35, { dashed: true }));
      // رستوران جدید
      const tp = new THREE.Group(); g.add(tp);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.4, 24), K.mat(0xffffff, { emissiveIntensity: 0.6 }));
      cone.rotation.x = Math.PI; cone.position.y = 0.2; tp.add(cone);
      const vline = K.segs([0, 0, 0, 0, 3.6, 0], 0xffffff, 0.7, { dashed: true }); tp.add(vline);
      const hb = [0, 1, 2].map(k => { const b = K.ball(CC[k], 0.12, { emissiveIntensity: 0.7 }); tp.add(b); return b; });
      const hl = [0, 1, 2].map(k => { const l = K.label('', 'pt ltr', null, { color: CH[k] }); tp.add(l); return l; });
      const winGlow = K.glow(0xffffff, 1.3, 0.9); tp.add(winGlow);
      const nameL = K.label('رستوران جدید', 'big', [0, -0.35, 0.5]); tp.add(nameL);
      let P = null;
      const st = { a: R.test.x1, b: R.test.x2 };
      function upd() {
        const v = R.predict(st.a, st.b), w = R.argmax(v);
        tp.position.set(X(st.a), 0, Z(st.b));
        v.forEach((h, k) => {
          hb[k].position.set(0, Y(h), 0);
          hb[k].scale.setScalar(k === w ? 0.17 : 0.1);
          hl[k].position.set((k - 1) * 0.0 + 0.55, Y(h), 0);
          hl[k].element.textContent = `h${['₁', '₂', '₃'][k]} = ${h.toFixed(3)}`;
          hl[k].element.style.fontWeight = k === w ? '800' : '400';
        });
        winGlow.position.copy(hb[w].position);
        winGlow.material.color.set(CC[w]);
        if (P) {
          S.$(P, '#rsA-o').textContent = fa(st.a, 2);
          S.$(P, '#rsB-o').textContent = fa(st.b, 2);
          const mx = Math.max(1, ...v.map(Math.abs));
          S.$(P, '#rsBars').innerHTML = v.map((h, k) => `
            <div style="display:grid;grid-template-columns:96px 1fr 60px;gap:8px;align-items:center;margin:4px 0;font-size:.9em">
              <span style="color:${CH[k]}">امتیاز ${['ضعیف', 'متوسط', 'عالی'][k]}</span>
              <div style="height:12px;border-radius:6px;background:rgba(148,163,184,.12);position:relative;overflow:hidden">
                <div style="position:absolute;inset-block:0;inset-inline-start:0;width:${Math.max(0, h / mx) * 100}%;background:${CH[k]};border-radius:6px;box-shadow:0 0 10px ${CH[k]};opacity:${k === w ? 1 : 0.55}"></div>
              </div>
              <span class="m" style="font-weight:${k === w ? 800 : 400}">${h.toFixed(3)}</span>
            </div>`).join('');
          const wl = S.$(P, '#rsWin');
          wl.innerHTML = `کلاس ${fa(w + 1)} — ${['ضعیف', 'متوسط', 'عالی'][w]}`;
          wl.style.color = CH[w];
        }
      }
      upd();
      return {
        group: g, cam: { p: [7, 6, 8.5], t: [0, 0.9, 0] },
        update(dt, t) { winGlow.material.opacity = 0.6 + 0.35 * Math.sin(t * 5); cone.position.y = 0.25 + 0.06 * Math.sin(t * 3); },
        highlight(i, on) { pts[i].scale.setScalar(on ? 0.26 : 0.15); },
        bind(p) {
          P = p;
          S.$(p, '#rsA').oninput = e => { st.a = +e.target.value; upd(); };
          S.$(p, '#rsB').oninput = e => { st.b = +e.target.value; upd(); };
          S.$(p, '#rsReset').onclick = () => {
            const a0 = st.a, b0 = st.b;
            K.anim(0.8, e => { st.a = a0 + (R.test.x1 - a0) * e; st.b = b0 + (R.test.x2 - b0) * e; S.$(p, '#rsA').value = st.a; S.$(p, '#rsB').value = st.b; upd(); });
          };
          S.$$(p, '[data-pl]').forEach(b => (b.onclick = () => { const k = +b.dataset.pl; planes[k].group.visible = !planes[k].group.visible; b.classList.toggle('on', planes[k].group.visible); }));
          upd();
        },
      };
    },
  });

  // =====================================================
  // ۲-۴ تابع هزینه
  // =====================================================
  SLIDES.push({
    ch: 2, ref: 'اسلاید ۲۸',
    title: 'چقدر خطا کردیم؟',
    sub: 'میله‌های کوتاه یعنی مدل خوب کار کرده.',
    legend: [...classLegend, { c: '#ffffff', t: 'میله‌ها: خطای هر صفحه برای هر رستوران' }],
    panel: () => {
      const heat = v => {
        const a = Math.min(1, Math.abs(v) / 0.7);
        return `background:${v < 0 ? `rgba(96,165,250,${a * 0.45})` : `rgba(248,113,113,${a * 0.45})`}`;
      };
      return `
      ${S.idea('📏', 'هر میله = فاصله‌ی جواب مدل از جواب درست.')}
      ${S.tiles([{ e: '✅', b: 'میله‌ی کوتاه', t: 'جواب خوب', c: '#34d399' }, { e: '⚠️', b: 'میله‌ی بلند', t: 'اشتباه بزرگ', c: '#fb7185' }])}
      <div class="kpis">${S.kpi('درست روی داده‌ها', `${fa(R.pred.filter((p, i) => p === R.y[i]).length)} از ${fa(R.m)}`, { big: true, ac: true })}${S.kpi('میزان خطای کل E', R.E.toFixed(2), { big: true })}</div>
      ${S.flow([{ e: '🏪', b: 'رستوران ۲' }, { e: '👌', t: 'واقعی: متوسط' }, { e: '❌', t: 'مدل: عالی' }])}
      ${S.hint('مدل ساده بی‌نقص نیست ← روش‌های بعدی')}
      ${S.more(`<div class="formula">\\[E_D(\\theta)=\\tfrac12\\,\\mathrm{Tr}\\left\\{(X\\theta-Y)^T(X\\theta-Y)\\right\\}\\]</div>
      <p>ماتریس \\(X\\theta-Y\\) (قرمز = مثبت، آبی = منفی):</p>
      <div class="tbl-wrap"><table class="tbl">
        <thead><tr><th>رستوران</th><th style="color:${CH[0]}">کلاس ۱</th><th style="color:${CH[1]}">کلاس ۲</th><th style="color:${CH[2]}">کلاس ۳</th><th>پیش‌بینی</th></tr></thead>
        <tbody>${R.resid.map((r, i) => `<tr data-hl="${i}"><td>${fa(i + 1)} ${R.pred[i] !== R.y[i] ? '❌' : ''}</td>${r.map(v => `<td class="ltr" style="${heat(v)}">${v.toFixed(3)}</td>`).join('')}<td>${pill(R.pred[i])}</td></tr>`).join('')}</tbody>
      </table></div>
      <p>اثر (Trace) یعنی جمع قطر اصلی \\((X\\theta-Y)^T(X\\theta-Y)\\):</p>
      <div class="formula sm">\\(E=\\tfrac12\\,(${R.RtR[0][0].toFixed(3)}+${R.RtR[1][1].toFixed(3)}+${R.RtR[2][2].toFixed(3)})\\approx ${R.E.toFixed(2)}\\)</div>`, 'جدول خطاها و فرمول هزینه (اختیاری)')}
    `;
    },
    scene() {
      const g = new THREE.Group();
      g.add(restAxes({ floorOpacity: 0.55 }));
      const cols = CC.map(c => new THREE.Color(c));
      g.add(K.floorField(-3, 3, -3, 3, 200, (wx, wz) => {
        const k = R.argmax(R.predict(X.inv(wx), Z.inv(wz)));
        return [cols[k].r * 255, cols[k].g * 255, cols[k].b * 255, 55];
      }));
      const scale = 3;
      const groups = [];
      R.x1.forEach((a, i) => {
        const pg = new THREE.Group(); pg.position.set(X(a), 0, Z(R.x2[i])); g.add(pg);
        const base = new THREE.Mesh(K.CYL, K.mat(CC[R.y[i] - 1], { emissiveIntensity: 0.5 }));
        base.scale.set(0.42, 0.04, 0.42); base.position.y = 0.02; pg.add(base);
        R.resid[i].forEach((v, k) => {
          const h = Math.max(0.02, Math.abs(v) * scale);
          const b = new THREE.Mesh(K.BOX, K.mat(CC[k], { emissiveIntensity: 0.45, transparent: true, opacity: 0.92 }));
          b.scale.set(0.15, h, 0.15); b.position.set((k - 1) * 0.19, v < 0 ? -h / 2 : h / 2, 0); b.castShadow = true;
          K.tip(b, `<b>رستوران ${fa(i + 1)}</b> — صفحه‌ی کلاس ${fa(k + 1)}<br>h = ${R.XTheta[i][k].toFixed(3)} ، هدف = ${R.Y[i][k]}<br>خطا = <span class="m">${v.toFixed(3)}</span>`);
          pg.add(b);
          const hh = h; b.scale.y = 0.001;
          K.anim(0.8, e => { b.scale.y = Math.max(0.001, hh * e); b.position.y = (v < 0 ? -1 : 1) * b.scale.y / 2; }, K.ease.back, 0.4 + i * 0.08);
        });
        pg.add(K.label(fa(i + 1), 'pt', [0, 1.9, 0]));
        if (R.pred[i] !== R.y[i]) {
          const ring = new THREE.Mesh(K.RING, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }));
          ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; ring.scale.setScalar(0.5); pg.add(ring);
          pg.add(K.label('پیش‌بینی اشتباه!', 'big', [0, 2.35, 0], { color: '#f87171' }));
          pg.userData.ring = ring;
        }
        groups.push(pg);
      });
      return {
        group: g, cam: { p: [6, 5.5, 8.5], t: [0, 0.3, 0] },
        update(dt, t) { groups.forEach(pg => { if (pg.userData.ring) pg.userData.ring.scale.setScalar(0.5 + 0.08 * Math.sin(t * 5)); }); },
        highlight(i, on) { groups[i].scale.setScalar(on ? 1.35 : 1); },
      };
    },
  });
})();
