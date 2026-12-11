/* ============================================================
   فصل ۳ — روش فیشر: تشخیص تومور خوش‌خیم / بدخیم
   ============================================================ */
(function () {
  'use strict';
  const { THREE, C, V3, fa } = K;
  const { F } = ML;

  // مقیاس یکسان برای هر دو محور (۰٫۰۸ واحد به ازای هر واحد داده) تا زاویه‌ها درست دیده شوند
  const X = K.lin(0, 100, -4, 4), Z = K.lin(0, 80, 3.2, -3.2);
  const CC = [C.green, C.rose], CH = ['#34d399', '#fb7185'], CN = ['خوش‌خیم', 'بدخیم'];
  const W = (a, s, y = 0.16) => new V3(X(a), y, Z(s));
  const pill = y => `<span class="pill ${y ? 'r' : 'g'}">${CN[y]} (${fa(y)})</span>`;
  const n = (v, d = 2) => String(+v.toFixed(d));
  const bm = (M, d = 2) => '\\begin{bmatrix}' + M.map(r => r.map(v => n(v, d)).join('&')).join('\\\\') + '\\end{bmatrix}';
  const classLegend = [{ c: C.green, t: 'خوش‌خیم (۰)' }, { c: C.rose, t: 'بدخیم (۱)' }];

  function axes(o = {}) {
    return K.axes({
      x: { map: X, min: 0, max: 100, ticks: [0, 20, 40, 60, 80, 100], title: 'x₁ : سن بیمار (سال)', color: '#fde68a' },
      z: { map: Z, min: 0, max: 80, ticks: [0, 20, 40, 60, 80], title: 'x₂ : اندازه‌ی تومور (mm)', color: '#c4b5fd' },
      y: o.y, floorOpacity: o.floorOpacity,
    });
  }
  const tipFor = i => `<b>بیمار ${fa(i + 1)}</b><br>سن: ${fa(F.age[i])} سال<br>اندازه‌ی تومور: ${fa(F.size[i])} mm<br>وضعیت: <span style="color:${CH[F.y[i]]}">${CN[F.y[i]]}</span>`;
  function points(g, o = {}) {
    return F.age.map((a, i) => {
      const b = K.ball(CC[F.y[i]], 0.17, { emissiveIntensity: 0.5 });
      b.position.copy(W(a, F.size[i], o.y ?? 0.17));
      g.add(b);
      K.tip(b, o.tip ? () => o.tip(i) : tipFor(i));
      if (o.labels !== false) { const l = K.label(fa(i + 1), 'pt', [0, 1.9, 0]); b.add(l); }
      const ring = new THREE.Mesh(K.RING, new THREE.MeshBasicMaterial({ color: CC[F.y[i]], transparent: true, opacity: 0.5, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(b.position.x, 0.005, b.position.z); ring.scale.setScalar(0.2); g.add(ring);
      return b;
    });
  }
  window.TUMOR = { X, Z, W, CC, CH, CN, axes, points, tipFor, pill, classLegend };

  // تصویر کردن روی خطی که از وسط دو میانگین می‌گذرد
  function projRig(g) {
    const line = K.rod(0xffffff, 0.022, { emissiveIntensity: 0.6, transparent: true, opacity: 0.85 }); g.add(line);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 20), K.mat(0xffffff, { emissiveIntensity: 0.8 })); g.add(tip);
    const drops = K.segs([], 0xcbd5e1, 0.55, { dashed: true, dash: 0.08, gap: 0.06 }); g.add(drops);
    const beads = F.age.map((a, i) => { const b = K.ball(CC[F.y[i]], 0.09, { emissiveIntensity: 0.8 }); g.add(b); return b; });
    const mBeads = [0, 1].map(k => {
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 12, 40), K.mat(CC[k], { emissiveIntensity: 0.8 }));
      g.add(r); return r;
    });
    const thL = K.label('θ', 'big ltr', null, { color: '#ffffff' }); g.add(thL);
    const Lh = 62;
    function set(u) {
      const a = [F.mid[0] - u[0] * Lh, F.mid[1] - u[1] * Lh], b = [F.mid[0] + u[0] * Lh, F.mid[1] + u[1] * Lh];
      const A = W(a[0], a[1], 0.17), B = W(b[0], b[1], 0.17);
      K.setRod(line, A, B);
      tip.position.copy(B);
      tip.quaternion.setFromUnitVectors(new V3(0, 1, 0), B.clone().sub(A).normalize());
      thL.position.copy(B).add(new V3(0, 0.35, 0));
      const pr = p => { const t = u[0] * (p[0] - F.mid[0]) + u[1] * (p[1] - F.mid[1]); return [F.mid[0] + u[0] * t, F.mid[1] + u[1] * t]; };
      const arr = [];
      F.age.forEach((x, i) => {
        const q = pr([x, F.size[i]]);
        const Q = W(q[0], q[1], 0.17);
        beads[i].position.copy(Q);
        const P = W(x, F.size[i], 0.17);
        arr.push(P.x, P.y, P.z, Q.x, Q.y, Q.z);
      });
      K.setSegs(drops, arr);
      [F.m1, F.m2].forEach((m, k) => {
        const q = pr(m);
        mBeads[k].position.copy(W(q[0], q[1], 0.17));
        mBeads[k].rotation.x = Math.PI / 2;
      });
    }
    return { set, line, beads, drops };
  }
  function ellipse(S, Nk, m, col, k = 1.6) {
    const a = S[0][0] / Nk, b = S[0][1] / Nk, c = S[1][1] / Nk;
    const tr = (a + c) / 2, df = Math.sqrt(((a - c) / 2) ** 2 + b * b);
    const l1 = tr + df, l2 = Math.max(1e-6, tr - df), ang = 0.5 * Math.atan2(2 * b, a - c);
    const arr = [];
    const P = t => {
      const x = k * Math.sqrt(l1) * Math.cos(t), y = k * Math.sqrt(l2) * Math.sin(t);
      return W(m[0] + x * Math.cos(ang) - y * Math.sin(ang), m[1] + x * Math.sin(ang) + y * Math.cos(ang), 0.03);
    };
    for (let i = 0; i < 72; i++) { const p = P((i / 72) * Math.PI * 2), q = P(((i + 1) / 72) * Math.PI * 2); arr.push(p.x, p.y, p.z, q.x, q.y, q.z); }
    const l = K.segs(arr, col, 0.9);
    // سطح نیمه‌شفاف داخل بیضی
    const shape = new THREE.Shape();
    for (let i = 0; i <= 72; i++) { const p = P((i / 72) * Math.PI * 2); i ? shape.lineTo(p.x, -p.z) : shape.moveTo(p.x, -p.z); }
    const fill = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false }));
    fill.rotation.x = -Math.PI / 2; fill.position.y = 0.02;
    const g = new THREE.Group(); g.add(l, fill);
    return g;
  }

  // =====================================================
  // ۳-۱ داده‌ها
  // =====================================================
  SLIDES.push({
    ch: 3, ref: 'اسلاید ۳۰',
    title: 'تومور: خوش‌خیم یا بدخیم؟',
    sub: '۸ بیمار، ۲ ویژگی، ۱ مرز.',
    legend: classLegend,
    panel: () => `
      ${S.idea('✂️', 'یک <b>خط مرزی</b> بکشیم که دو گروه را جدا کند.')}
      ${S.flow([{ e: '🎂', b: 'سن' }, { e: '📏', b: 'اندازه‌ی تومور' }, { e: '🩺', b: 'تشخیص' }])}
      ${S.tiles([{ e: '🟢', b: 'خوش‌خیم', t: fa(F.y.filter(v => !v).length) + ' بیمار', c: '#34d399' }, { e: '🔴', b: 'بدخیم', t: fa(F.y.filter(v => v).length) + ' بیمار', c: '#f472b6' }])}
      ${S.tbl(['بیمار', 'سن', 'تومور (mm)', 'وضعیت'], F.age.map((a, i) => [fa(i + 1), fa(a), fa(F.size[i]), pill(F.y[i])]))}
      ${S.analogy('🔦', '<b>ایده‌ی فیشر:</b> سایه‌ی نقطه‌ها را روی یک خط بینداز؛ خط را بچرخان تا سایه‌ها <b>جدا</b> شوند.')}
      ${S.hint('داده‌ها آموزشی‌اند، نه پزشکی.')}
    `,
    scene() {
      const g = new THREE.Group();
      g.add(axes());
      const pts = points(g);
      pts.forEach((b, i) => { const y0 = b.position.y; b.position.y = 4; K.anim(1, e => (b.position.y = 4 + (y0 - 4) * e), K.ease.out, 0.3 + i * 0.1); });
      return {
        group: g, cam: { p: [0.5, 8.5, 8.8], t: [0, 0, 0] },
        highlight(i, on) { pts[i].scale.setScalar(on ? 0.3 : 0.17); },
      };
    },
  });

  // =====================================================
  // ۳-۲ میانگین‌ها و Sw
  // =====================================================
  const outer = i => {
    const m = F.y[i] ? F.m2 : F.m1, d = [F.age[i] - m[0], F.size[i] - m[1]];
    return { d, M: [[d[0] * d[0], d[0] * d[1]], [d[1] * d[0], d[1] * d[1]]] };
  };
  SLIDES.push({
    ch: 3, ref: 'اسلاید ۳۱ تا ۳۴',
    title: 'مرکز و پراکندگی هر گروه',
    sub: 'مرکزها دور، گروه‌ها جمع‌وجور.',
    legend: [...classLegend, { c: C.amber, t: 'میانگین هر دسته (m₁ ، m₂)' }, { c: '#ffffff', t: 'بردار m₂ − m₁', line: true }],
    panel: () => `
      ${S.idea('🎯', 'مرکزها <b>دور از هم</b> + هر گروه <b>جمع‌وجور</b>.')}
      ${S.tiles([{ e: '🔶', b: 'مرکز گروه', t: 'لوزی زرد', c: '#fbbf24' }, { e: '🫧', b: 'پخش بودن', t: 'بیضی رنگی', c: '#a78bfa' }, { e: '➡️', b: 'فلش سفید', t: 'فاصله‌ی مرکزها' }])}
      <div class="kpis">${S.kpi('مرکز خوش‌خیم‌ها', `سن ${fa(F.m1[0])} ، تومور ${fa(F.m1[1], 1)}`, { style: 'color:var(--green)' })}${S.kpi('مرکز بدخیم‌ها', `سن ${fa(F.m2[0], 1)} ، تومور ${fa(F.m2[1])}`, { style: 'color:var(--rose)' })}</div>
      ${S.hint('بدخیم‌ها: کمی مسن‌تر، تومور خیلی بزرگ‌تر')}
      ${S.more(`<div class="formula">\\[J(\\theta)=\\frac{\\theta^TS_B\\,\\theta}{\\theta^TS_W\\,\\theta}\\qquad \\theta\\;\\propto\\;S_W^{-1}(m_2-m_1)\\]</div>
      <p>صورت کسر = فاصله‌ی میانگین‌ها (می‌خواهیم <b>بزرگ</b> باشد) — مخرج = پراکندگی درون دسته‌ها (می‌خواهیم <b>کوچک</b> باشد).</p>
      <h3>۱) میانگین هر دسته</h3>
      <div class="formula sm">\\(m_1=\\tfrac14[(15,20)+(65,30)+(44,35)+(36,25)]=(${n(F.m1[0])},\\,${n(F.m1[1])})\\)</div>
      <div class="formula sm">\\(m_2=\\tfrac14[(30,50)+(90,20)+(20,70)+(50,40)]=(${n(F.m2[0])},\\,${n(F.m2[1])})\\)</div>
      <h3>۲) پراکندگی درون‌کلاسی \\(S_W\\)</h3>
      <div class="formula sm">\\(S_W=\\sum_{i\\in C_1}(x_i-m_1)(x_i-m_1)^T+\\sum_{i\\in C_2}(x_i-m_2)(x_i-m_2)^T\\)</div>
      <p style="font-size:.9em">جمله‌های دسته‌ی اول (هر بیمار یک ماتریس ۲×۲):</p>
      ${S.tbl(['بیمار', 'x − m₁', '(x − m₁)(x − m₁)ᵀ'], F.idx0.map(i => { const o = outer(i); return [fa(i + 1), `<span class="m">(${n(o.d[0])}, ${n(o.d[1])})</span>`, `<span class="m">[${n(o.M[0][0])}, ${n(o.M[0][1])}; ${n(o.M[1][0])}, ${n(o.M[1][1])}]</span>`]; }), { hl: false })}
      <div class="formula sm">\\(\\textstyle\\sum_{C_1}=${bm(F.S1, 1)}\\quad \\sum_{C_2}=${bm(F.S2, 1)}\\)</div>
      <div class="formula">\\(S_W=${bm(F.Sw, 0)}\\)</div>
      <p style="font-size:.9em">\\(S_W\\) در واقع همان بیضی‌های صحنه را به زبان عدد خلاصه می‌کند.</p>`, 'محاسبه‌ی میانگین‌ها و ماتریس پراکندگی (اختیاری)')}
      ${S.hint('خط‌چین کوتاه‌تر = گروه جمع‌وجورتر')}
    `,
    scene() {
      const g = new THREE.Group();
      g.add(axes());
      const pts = points(g);
      const means = [F.m1, F.m2].map((m, k) => {
        const o = new THREE.Mesh(K.OCTA, K.mat(C.amber, { emissiveIntensity: 0.7 }));
        o.scale.setScalar(0.26); o.position.copy(W(m[0], m[1], 0.35)); g.add(o);
        const gl = K.glow(CC[k], 1.4, 0.8); gl.position.copy(o.position); g.add(gl);
        g.add(K.label(`m${k ? '₂' : '₁'} = (${fa(m[0], 1)} ، ${fa(m[1], 1)})`, 'big', [o.position.x, 0.95, o.position.z], { color: '#fbbf24' }));
        K.tip(o, `<b>میانگین دسته‌ی ${CN[k]}</b><br>(${fa(m[0], 1)} ، ${fa(m[1], 1)})`);
        return o;
      });
      const sp = [];
      F.age.forEach((a, i) => { const m = F.y[i] ? F.m2 : F.m1; const P = W(a, F.size[i], 0.17), M = W(m[0], m[1], 0.35); sp.push(P.x, P.y, P.z, M.x, M.y, M.z); });
      const spokes = K.segs(sp, 0xfbbf24, 0.6, { dashed: true }); g.add(spokes);
      g.add(ellipse(F.S1, 4, F.m1, CC[0]), ellipse(F.S2, 4, F.m2, CC[1]));
      const ar = K.arrow(0xffffff, 0.03, 0.22); ar.userData.set(W(F.m1[0], F.m1[1], 0.35), W(F.m2[0], F.m2[1], 0.35)); g.add(ar);
      return {
        group: g, cam: { p: [0.5, 8.5, 8.5], t: [0, 0, 0] },
        update(dt) { means.forEach(o => (o.rotation.y += dt * 1.4)); },
        highlight(i, on) { pts[i].scale.setScalar(on ? 0.3 : 0.17); },
      };
    },
  });

  // =====================================================
  // ۳-۳ بهترین جهت تصویر — تعاملی
  // =====================================================
  SLIDES.push({
    ch: 3, ref: 'اسلاید ۳۴',
    title: 'بهترین جهت را پیدا کن!',
    sub: 'خط را بچرخانید.',
    legend: [...classLegend, { c: '#ffffff', t: 'خط تصویر θ', line: true }, { c: '#cbd5e1', t: 'سایه‌ی هر بیمار روی خط', line: true }],
    panel: () => `
      ${S.idea('🔄', 'خط را <b>بچرخانید</b> تا سایه‌های سبز و صورتی جدا شوند.')}
      ${S.slider('fsAng', 'زاویه‌ی خط', 0, 180, 0.5, 0)}
      <div class="controls">
        <button class="btn primary" id="fsOpt">⭐ جهت بهینه‌ی فیشر</button>
        <button class="btn" data-a="0">فقط سن (۰°)</button>
        <button class="btn" data-a="90">فقط اندازه (۹۰°)</button>
        <button class="btn" id="fsWorst">بدترین جهت</button>
      </div>
      <canvas class="chart" id="fsLine"></canvas>
      <div class="kpis">${S.kpi('امتیاز جدایی (فیشر)', '', { id: 'fsJ', ac: true, big: true })}${S.kpi('بیماران اشتباه‌دسته‌بندی‌شده', '', { id: 'fsErr', big: true })}</div>
      <canvas class="chart" id="fsCurve"></canvas>
      ${S.note('بهترین زاویه ≈ <b>' + fa(F.optAngle, 0) + '°</b> ← تومور ≈ <b>۲ برابر</b> سن اهمیت دارد.', 'ok', '⭐')}
      ${S.more(`<div class="formula">\\[J(\\theta)=\\frac{\\theta^TS_B\\,\\theta}{\\theta^TS_W\\,\\theta}\\]</div>
      <div class="formula sm">\\(\\theta\\propto S_W^{-1}(m_2-m_1)=${bm(F.SwInv.map(r => r.map(v => v * 1e4)), 2)}\\!\\times\\!10^{-4}\\begin{bmatrix}7.5\\\\17.5\\end{bmatrix}\\approx\\begin{bmatrix}${n(F.w[0], 4)}\\\\${n(F.w[1], 4)}\\end{bmatrix}\\)</div>
      <div class="formula sm">\\(\\hat\\theta=\\dfrac{\\theta}{\\lVert\\theta\\rVert}\\approx\\begin{bmatrix}${n(F.u[0], 2)}\\\\${n(F.u[1], 2)}\\end{bmatrix}\\quad\\)</div>
      <p style="font-size:.9em">در اسلاید ۳۴ با گرد کردن \\([0.45,\\ 0.9]\\) آمده است.</p>`, 'فرمول فیشر و محاسبه‌ی θ (اختیاری)')}
    `,
    scene() {
      const g = new THREE.Group();
      g.add(axes());
      const pts = points(g, { labels: false });
      g.add(ellipse(F.S1, 4, F.m1, CC[0]), ellipse(F.S2, 4, F.m2, CC[1]));
      const pr = projRig(g);
      let P = null, lineC = null, curveC = null;
      const st = { ang: 0 };
      let worst = 0, wv = Infinity, best = 0;
      for (let a = 0; a <= 180; a += 0.5) { const v = F.ratio(a); if (v < wv) { wv = v; worst = a; } }
      best = (F.optAngle + 180) % 180;
      const curve = []; let maxR = 0;
      for (let a = 0; a <= 180; a += 1) { const v = F.ratio(a); curve.push([a, v]); maxR = Math.max(maxR, v); }
      function upd() {
        const a = (st.ang * Math.PI) / 180, u = [Math.cos(a), Math.sin(a)];
        pr.set(u);
        if (!P) return;
        S.$(P, '#fsAng').value = st.ang;
        S.$(P, '#fsAng-o').textContent = fa(st.ang, 1) + '°';
        const s = F.age.map((x, i) => u[0] * x + u[1] * F.size[i]);
        const sm = [F.m1, F.m2].map(m => u[0] * m[0] + u[1] * m[1]);
        const lo = Math.min(...s) - 6, hi = Math.max(...s) + 6;
        lineC.o.xr = [lo, hi];
        lineC.clear();
        const thr = (sm[0] + sm[1]) / 2;
        lineC.vline(thr, 'rgba(255,255,255,.5)');
        lineC.text('آستانه', thr, 0.95, '#cbd5e1');
        s.forEach((v, i) => lineC.dot(v, F.y[i] ? 0.62 : 0.38, CH[F.y[i]], 6));
        sm.forEach((v, k) => lineC.dot(v, k ? 0.62 : 0.38, CH[k], 10, true));
        // تعداد خطا با آستانه‌ی وسط دو میانگین
        const sign = sm[1] > sm[0] ? 1 : -1;
        const err = s.filter((v, i) => ((v - thr) * sign > 0 ? 1 : 0) !== F.y[i]).length;
        const J = F.ratio(st.ang);
        S.$(P, '#fsJ').textContent = fa((J / maxR) * 100, 0) + ' از ۱۰۰';
        const eEl = S.$(P, '#fsErr');
        eEl.textContent = `${fa(err)} از ${fa(F.m)}`;
        eEl.style.color = err <= 1 ? 'var(--green)' : err <= 2 ? 'var(--amber)' : 'var(--red)';
        curveC.clear();
        curveC.line(curve, '#a78bfa', 2.2);
        curveC.vline(best, 'rgba(52,211,153,.7)');
        curveC.dot(st.ang, J, '#ffffff', 5);
      }
      const goA = to => { const from = st.ang; return K.anim(1.4, e => { st.ang = from + (to - from) * e; upd(); }); };
      return {
        group: g, cam: { p: [0.5, 9.5, 8], t: [0, 0, 0] },
        highlight(i, on) { pts[i].scale.setScalar(on ? 0.3 : 0.17); pr.beads[i].scale.setScalar(on ? 0.18 : 0.09); },
        bind(p) {
          P = p;
          lineC = K.chart(S.$(p, '#fsLine'), { xr: [0, 100], yr: [0, 1.1], height: 110, pad: { l: 14, r: 14, t: 10, b: 22 }, xticks: [] });
          curveC = K.chart(S.$(p, '#fsCurve'), { xr: [0, 180], yr: [0, maxR * 1.12], height: 150, xticks: [0, 45, 90, 135, 180], yticks: [0, maxR / 2, maxR], xfmt: v => fa(v) + '°', yfmt: v => fa((v / maxR) * 100, 0), xlabel: 'زاویه‌ی خط', ylabel: 'امتیاز' });
          S.$(p, '#fsAng').oninput = e => { st.ang = +e.target.value; upd(); };
          S.$(p, '#fsOpt').onclick = () => goA(best);
          S.$(p, '#fsWorst').onclick = () => goA(worst);
          S.$$(p, '[data-a]').forEach(b => (b.onclick = () => goA(+b.dataset.a)));
          upd();
          K.after(1.6, () => K.anim(3, e => { st.ang = best * e; upd(); }, K.ease.inOut));
        },
      };
    },
  });

  // =====================================================
  // ۳-۴ آستانه و بیمار جدید
  // =====================================================
  SLIDES.push({
    ch: 3, ref: 'اسلاید ۳۵',
    title: 'بیمار جدید: ۵۰ ساله، تومور ۳۰ میلی‌متری',
    sub: 'امتیاز را با مرز مقایسه می‌کنیم.',
    legend: [...classLegend, { c: '#ffffff', t: 'مرز تصمیم θᵀx = c', line: true }, { c: C.amber, t: 'بیمار جدید' }],
    panel: () => {
      const sl = F.age.map((a, i) => F.slideTheta[0] * a + F.slideTheta[1] * F.size[i]);
      return `
      ${S.idea('🧮', 'امتیاز = ۰٫۴۵ × سن + ۰٫۹ × تومور')}
      ${S.flow([{ e: '🧑', b: '۵۰ ساله', t: 'تومور ۳۰' }, { e: '🧮', b: '۴۹٫۵', t: 'امتیاز' }, { e: '⚖️', b: '< ۵۲٫۳', t: 'مرز' }, { e: '🟢', b: 'خوش‌خیم' }])}
      <div class="kpis">${S.kpi('امتیاز بیمار', '۴۹٫۵', { big: true })}${S.kpi('مرز', '۵۲٫۳۱', { big: true })}${S.kpi('نتیجه', 'خوش‌خیم ✓', { big: true, style: 'color:var(--green)' })}</div>
      ${S.tiles([{ e: '✅', b: '۷ از ۸', t: 'درست', c: '#34d399' }, { e: '❌', b: 'بیمار ۲', t: '۶۵ ساله، تومور ۳۰', c: '#fb7185' }])}
      ${S.more(`<div class="formula sm">\\(h(x)=\\theta^Tx=[0.45\\ \\ 0.9]\\begin{bmatrix}50\\\\30\\end{bmatrix}=22.5+27=49.5\\)</div>
      <div class="formula sm">\\(c=\\theta^T\\cdot\\tfrac12(m_1+m_2)=[0.45\\ \\ 0.9]\\begin{bmatrix}43.75\\\\36.25\\end{bmatrix}\\approx 52.31\\)</div>
      ${S.tbl(['', 'θ', 'h(x)', 'c', 'نتیجه'], [
        ['اسلاید (گرد‌شده)', '<span class="m">[0.45, 0.9]</span>', fa(F.slideNewH, 2), fa(F.slideC, 2), pill(0)],
        ['دقیق (بردار یکه)', `<span class="m">[${n(F.u[0], 3)}, ${n(F.u[1], 3)}]</span>`, fa(F.exactNewH, 2), fa(F.exactC, 2), pill(0)],
      ], { hl: false })}
      <p style="font-size:.9em">برای مرز قانون کلی وجود ندارد؛ وقتی دو گروه پراکندگی مشابهی دارند، وسطِ دو میانگین انتخاب خوبی است.</p>
      ${S.tbl(['بیمار', 'θᵀx', 'تشخیص', 'واقعی'], sl.map((v, i) => [fa(i + 1) + ((v > F.slideC ? 1 : 0) !== F.y[i] ? ' ❌' : ''), fa(v, 2), pill(v > F.slideC ? 1 : 0), pill(F.y[i])]))}`, 'فرمول‌ها، عدد دقیق و جدول بیماران (اختیاری)')}
    `;
    },
    scene() {
      const g = new THREE.Group();
      g.add(axes({ floorOpacity: 0.55 }));
      const th = F.slideTheta, c = F.slideC;
      const gC = new THREE.Color(C.green), rC = new THREE.Color(C.rose);
      g.add(K.floorField(-4, 4, -3.2, 3.2, 240, (wx, wz) => {
        const v = th[0] * X.inv(wx) + th[1] * Z.inv(wz) - c;
        const col = v < 0 ? gC : rC;
        return [col.r * 255, col.g * 255, col.b * 255, 50];
      }));
      const pts = points(g);
      // مرز تصمیم
      const nrm = Math.hypot(th[0], th[1]);
      const p0 = [th[0] * c / nrm ** 2, th[1] * c / nrm ** 2], d = [-th[1] / nrm, th[0] / nrm];
      const A = W(p0[0] - d[0] * 200, p0[1] - d[1] * 200, 0.05), B = W(p0[0] + d[0] * 200, p0[1] + d[1] * 200, 0.05);
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false, clippingPlanes: K.clipBox(-4, 4, -3.2, 3.2) }));
      const mid = A.clone().add(B).multiplyScalar(0.5), len = A.distanceTo(B);
      wall.scale.set(len, 1.2, 1); wall.position.set(mid.x, 0.6, mid.z);
      wall.rotation.y = -Math.atan2(B.z - A.z, B.x - A.x);
      g.add(wall);
      g.add(K.segs([A.x, 0.05, A.z, B.x, 0.05, B.z, A.x, 1.2, A.z, B.x, 1.2, B.z], 0xffffff, 0.9, { clip: K.clipBox(-4, 4, -3.2, 3.2) }));
      g.add(K.label('مرز تصمیم (امتیاز = ۵۲٫۳)', 'big', W(5, 52.31 / 0.9 - 0.5 * 5, 1.5)));
      g.add(K.label('ناحیه‌ی خوش‌خیم', 'big', W(15, 12, 0.3), { color: '#34d399' }));
      g.add(K.label('ناحیه‌ی بدخیم', 'big', W(85, 68, 0.3), { color: '#fb7185' }));
      // تصویر روی θ
      const pr = projRig(g);
      pr.set(F.u);
      // بیمار جدید
      const np = W(50, 30, 0.22);
      const nb = K.ball(C.amber, 0.22, { emissiveIntensity: 0.8 }); nb.position.copy(np); g.add(nb);
      const ngl = K.glow(C.amber, 1.6, 1); ngl.position.copy(np); g.add(ngl);
      g.add(K.label('بیمار جدید: امتیاز ۴۹٫۵ (کمتر از مرز) ← خوش‌خیم', 'hero', [np.x, 1.1, np.z], { color: '#fbbf24' }));
      K.tip(nb, '<b>بیمار جدید</b><br>سن ۵۰ ، تومور ۳۰ mm<br>θᵀx = ۴۹٫۵ < ۵۲٫۳۱<br><span style="color:#34d399">خوش‌خیم</span>');
      const ring = new THREE.Mesh(K.RING, new THREE.MeshBasicMaterial({ color: C.rose, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }));
      ring.rotation.x = -Math.PI / 2; ring.position.copy(W(65, 30, 0.01)); ring.scale.setScalar(0.38); g.add(ring);
      return {
        group: g, cam: { p: [0.5, 9.5, 8.2], t: [0, 0, 0] },
        update(dt, t) { ngl.material.opacity = 0.6 + 0.4 * Math.sin(t * 4); ring.scale.setScalar(0.38 + 0.05 * Math.sin(t * 5)); },
        highlight(i, on) { pts[i].scale.setScalar(on ? 0.3 : 0.17); },
      };
    },
  });
})();
