/* ============================================================
   فصل ۱ — رگرسیون خطی: تخمین قیمت خانه با گرادیان کاهشی
   ============================================================ */
(function () {
  'use strict';
  const { THREE, C, V3, fa } = K;
  const { H } = ML;

  // نگاشت‌ها (فضای نرمال‌شده)
  const X = K.lin(0, 1, 0, 1.6), Z = K.lin(0, 1, 0, -1.6), Y = K.lin(0, 1e6, 0, 5);
  const mil = v => fa(v / 1000, 1); // هزار تومان ← میلیون تومان
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const big = v => fa(Math.round(v));

  // ---------- صحنه‌ی مشترک: نقاط + صفحه‌ی فرضیه ----------
  function houseRig(o = {}) {
    const g = new THREE.Group();
    const ax = K.axes({
      x: { map: X, min: -2, max: 2.4, ticks: [-2, -1, 0, 1, 2], title: 'مساحت (هم‌مقیاس‌شده)', color: '#67e8f9' },
      z: { map: Z, min: -2, max: 2, ticks: [-2, -1, 0, 1, 2], title: 'عمر (هم‌مقیاس‌شده)', color: '#c4b5fd' },
      y: { map: Y, min: 0, max: 1e6, ticks: [0, 2e5, 4e5, 6e5, 8e5, 1e6], fmt: v => fa(v / 1000), title: 'قیمت (میلیون تومان)', color: '#f9a8d4' },
    });
    g.add(ax);

    const surf = K.surface({
      fn: () => 0, x: [X(-1.8), X(2.3)], z: [Z(1.8), Z(-1.8)], nx: o.nx || 8, nz: o.nx || 8,
      color: o.color || C.cyan, opacity: 0.3, lineOpacity: 0.6, clip: K.clipY(-0.004, 5.6),
    });
    g.add(surf.group);

    const rig = { group: g, surf, pts: [], rods: [], sqs: [], lbls: [], th: [0, 0, 0], squares: !!o.squares, pred: () => 0 };
    const stem = [];
    const sqGeo = new THREE.PlaneGeometry(1, 1);
    const sqEdge = new THREE.EdgesGeometry(sqGeo);
    for (let i = 0; i < H.m; i++) {
      const p = new V3(X(H.n1[i]), Y(H.price[i]), Z(H.n2[i]));
      const b = K.ball(0x67e8f9, 0.13); b.position.copy(p); g.add(b); rig.pts.push(b);
      stem.push(p.x, 0, p.z, p.x, p.y, p.z);
      const ring = new THREE.Mesh(K.RING, new THREE.MeshBasicMaterial({ color: C.cyan, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(p.x, 0.006, p.z); ring.scale.setScalar(0.13); g.add(ring);
      const r = K.rod(C.rose, 0.02); g.add(r); rig.rods.push(r);
      const sq = new THREE.Mesh(sqGeo, new THREE.MeshBasicMaterial({ color: C.rose, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false }));
      sq.add(new THREE.LineSegments(sqEdge, new THREE.LineBasicMaterial({ color: C.rose, transparent: true, opacity: 0.7 })));
      g.add(sq); rig.sqs.push(sq);
      const lb = K.label(fa(i + 1), 'pt', [p.x, p.y + 0.3, p.z]); g.add(lb); rig.lbls.push(lb);
      K.tip(b, () => {
        const h = rig.pred(H.n1[i], H.n2[i]), e = h - H.price[i];
        return `<b>خانه‌ی ${fa(i + 1)}</b><br>مساحت ${fa(H.area[i])} m² ← x₁ = ${fa(H.n1[i], 2)}<br>عمر ${fa(H.age[i])} سال ← x₂ = ${fa(H.n2[i], 2)}<br>قیمت واقعی y = ${mil(H.price[i])} میلیون<br>پیش‌بینی h(x) = ${mil(h)} میلیون<br><span style="color:#fb7185">خطا h−y = ${mil(e)} میلیون</span>`;
      });
    }
    g.add(K.segs(stem, C.cyan, 0.35, { dashed: true }));

    rig.setModel = pred => {
      rig.pred = pred;
      surf.update((wx, wz) => clamp(Y(pred(X.inv(wx), Z.inv(wz))), -2, 8));
      for (let i = 0; i < H.m; i++) {
        const p = rig.pts[i].position;
        const yh = clamp(Y(pred(H.n1[i], H.n2[i])), -0.5, 6.5);
        K.setRod(rig.rods[i], p, new V3(p.x, yh, p.z));
        const above = p.y > yh;
        rig.rods[i].material.color.set(above ? C.rose : C.amber);
        rig.rods[i].material.emissive.set(above ? C.rose : C.amber);
        const s = Math.abs(p.y - yh);
        const sq = rig.sqs[i];
        sq.visible = rig.squares && s > 0.02;
        sq.scale.set(s, s, 1);
        sq.position.set(p.x + s / 2, (p.y + yh) / 2, p.z);
        sq.material.color.set(above ? C.rose : C.amber);
        sq.children[0].material.color.set(above ? C.rose : C.amber);
      }
    };
    rig.setTheta = th => { rig.th = th; rig.setModel((a, b) => H.h(th, a, b)); };
    rig.setSquares = on => { rig.squares = on; rig.setModel(rig.pred); };
    rig.highlight = (i, on) => {
      rig.pts[i].scale.setScalar(on ? 0.24 : 0.13);
      rig.lbls[i].element.classList.toggle('big', on);
    };
    rig.setTheta([0, 0, 0]);
    return rig;
  }
  const residLegend = [
    { c: '#67e8f9', t: 'خانه‌ها (داده‌ی آموزشی)' },
    { c: C.cyan, t: 'صفحه‌ی فرضیه h(x)' },
    { c: C.rose, t: 'خطا: قیمت واقعی بالاتر از پیش‌بینی', line: true },
    { c: C.amber, t: 'خطا: قیمت واقعی پایین‌تر از پیش‌بینی', line: true },
  ];

  // =====================================================
  // ۱-۱ مسئله و داده‌ها
  // =====================================================
  SLIDES.push({
    ch: 1, ref: 'اسلاید ۴ و ۵',
    title: 'یک خانه چند می‌ارزد؟',
    sub: 'مساحت + عمر ← قیمت',
    legend: [{ c: '#22d3ee', t: 'ارزان‌تر' }, { c: '#a78bfa', t: 'متوسط' }, { c: '#f472b6', t: 'گران‌تر' }],
    panel: () => `
      ${S.idea('🏠', 'از روی <b>۱۰ خانه</b>، قیمت <b>هر خانه‌ی جدید</b> را حدس بزنیم.')}
      ${S.flow([{ e: '📐', b: 'مساحت' }, { e: '📅', b: 'عمر' }, { e: '🤖', b: 'مدل' }, { e: '💰', b: 'قیمت' }])}
      ${S.tiles([{ e: '🏙️', b: 'هر برج', t: 'یک خانه' }, { e: '📏', b: 'ارتفاع', t: 'قیمت' }, { e: '⬆️', b: 'بزرگ‌تر', t: 'گران‌تر', c: '#f472b6' }, { e: '⬇️', b: 'قدیمی‌تر', t: 'ارزان‌تر', c: '#22d3ee' }])}
      ${S.tbl(['خانه', 'مساحت (متر)', 'عمر (سال)', 'قیمت (میلیون)'],
        H.area.map((a, i) => [fa(i + 1), fa(a), fa(H.age[i]), mil(H.price[i])]))}
      ${S.note('سؤال فصل: خانه‌ی <b>۱۷۰ متری، ۹ ساله</b> چند؟', '', '🎯')}
      ${S.more(`<p>در زبان ریاضی به مساحت \\(x_1\\)، به عمر \\(x_2\\) و به قیمت \\(y\\) می‌گوییم. هر ردیف یک «نمونه‌ی آموزشی» است؛ مثلاً خانه‌ی اول:</p>
        <div class="formula sm">\\(x^{(1)}=(200,\\,2),\\quad y^{(1)}=800{,}000\\) <span style="font-size:.8em;color:#94a3b8">(هزار تومان)</span></div>`, 'نام‌گذاری ریاضی (اختیاری)')}
    `,
    scene() {
      const g = new THREE.Group();
      const XA = K.lin(0, 320, -4, 4), ZA = K.lin(0, 22, 2.75, -2.75);
      g.add(K.axes({
        x: { map: XA, min: 0, max: 320, ticks: [0, 50, 100, 150, 200, 250, 300], title: 'مساحت (متر مربع)', color: '#67e8f9' },
        z: { map: ZA, min: 0, max: 22, ticks: [0, 5, 10, 15, 20], title: 'عمر (سال)', color: '#c4b5fd' },
        y: { map: Y, min: 0, max: 1e6, ticks: [0, 2e5, 4e5, 6e5, 8e5, 1e6], fmt: v => fa(v / 1000), title: 'قیمت (میلیون تومان)', color: '#f9a8d4' },
      }));
      const cLow = new THREE.Color(C.cyan), cMid = new THREE.Color(C.violet), cHi = new THREE.Color(C.pink);
      const roofGeo = new THREE.ConeGeometry(0.3, 0.3, 4);
      const towers = [];
      H.area.forEach((a, i) => {
        const s = H.price[i] / 900000;
        const col = s < 0.5 ? cLow.clone().lerp(cMid, s * 2) : cMid.clone().lerp(cHi, (s - 0.5) * 2);
        const t = new THREE.Group();
        t.position.set(XA(a), 0, ZA(H.age[i]));
        const body = new THREE.Mesh(K.BOX, K.mat(col, { emissiveIntensity: 0.35, roughness: 0.25, metalness: 0.3, transparent: true, opacity: 0.92 }));
        body.castShadow = true;
        const roof = new THREE.Mesh(roofGeo, K.mat(0xffffff, { emissive: col, emissiveIntensity: 0.6 }));
        roof.rotation.y = Math.PI / 4; roof.castShadow = true;
        const h = Y(H.price[i]);
        const lb = K.label(`${fa(i + 1)}`, 'pt', [0, h + 0.55, 0]);
        t.add(body, roof, lb);
        g.add(t);
        K.tip(body, `<b>خانه‌ی ${fa(i + 1)}</b><br>مساحت: ${fa(a)} متر مربع<br>عمر: ${fa(H.age[i])} سال<br>قیمت: ${mil(H.price[i])} میلیون تومان`);
        towers.push({ body, roof, h, lb, t });
        const setH = k => { const hh = Math.max(0.001, h * k); body.scale.set(0.34, hh, 0.34); body.position.y = hh / 2; roof.position.y = hh + 0.15; };
        setH(0.001);
        K.anim(0.9, e => setH(e), K.ease.back, 0.3 + i * 0.09);
      });
      return {
        group: g, cam: { p: [7.5, 6.5, 10.5], t: [0, 1.6, 0] },
        highlight(i, on) {
          const tw = towers[i];
          tw.body.material.emissiveIntensity = on ? 1 : 0.35;
          tw.lb.element.classList.toggle('big', on);
        },
      };
    },
  });

  // =====================================================
  // ۱-۲ نرمال‌سازی
  // =====================================================
  SLIDES.push({
    ch: 1, ref: 'اسلاید ۷ و ۸',
    title: 'اول عددها را هم‌مقیاس کنیم (نرمال‌سازی)',
    sub: 'عدد بزرگ‌تر ≠ مهم‌تر',
    legend: [{ c: C.cyan, t: 'خانه‌ها روی صفحه‌ی (x₁ , x₂)' }, { c: C.amber, t: 'میانگین (μ₁ , μ₂)' }, { c: C.violet, t: 'بیضی/دایره‌ی یک انحراف معیار', line: true }],
    panel: () => `
      ${S.idea('⚖️', 'عدد بزرگ‌تر ≠ مهم‌تر. اول همه را <b>هم‌مقیاس</b> کن.')}
      ${S.tiles([{ e: '📐', b: 'مساحت', t: '۶۰ تا ۳۰۰', c: '#22d3ee' }, { e: '📅', b: 'عمر', t: '۱ تا ۲۰', c: '#a78bfa' }, { e: '✨', b: 'بعد از آن', t: 'هر دو حدود ۲− تا ۲+', c: '#34d399' }])}
      <div class="controls">
        <button class="btn" id="nmRaw">📏 عددهای خام</button>
        <button class="btn primary" id="nmNorm">✨ هم‌مقیاس کن</button>
      </div>
      ${S.hint('نوار باریکِ دراز ← ابر گرد و متعادل')}
      <h3>مثال: خانه‌ی ۲۰۰ متری</h3>
      ${S.flow([{ e: '🏠', b: '۲۰۰' }, { e: '➖', b: '۱۵۰', t: 'میانگین' }, { e: '➗', b: '۷۵', t: 'پراکندگی' }, { e: '✅', b: '۰٫۶۷', t: 'کمی بزرگ‌تر' }])}
      ${S.analogy('📝', 'مثل مقایسه‌ی ۱۸ از ۲۰ با ۸۵ از ۱۰۰.')}
      ${S.more(`<div class="formula">\\[x_j \\;\\longrightarrow\\; \\frac{x_j-\\mu_j}{\\text{stdev}_j},\\qquad \\text{stdev}_j=\\sqrt{\\frac{\\sum_{i=1}^{m}(x_j^{(i)}-\\mu_j)^2}{m-1}}\\]</div>
        <div class="kpis">
          ${S.kpi('μ₁ (مساحت)', fa(H.mu1))}${S.kpi('stdev₁', fa(H.s1, 2))}
          ${S.kpi('μ₂ (عمر)', fa(H.mu2, 1))}${S.kpi('stdev₂', fa(H.s2, 2))}
        </div>
        ${S.tbl(['خانه', 'مساحت', 'x₁ نرمال', 'عمر', 'x₂ نرمال'],
          H.area.map((a, i) => [fa(i + 1), fa(a), { t: fa(H.n1[i], 3), cls: H.n1[i] < 0 ? 'neg' : 'pos' }, fa(H.age[i]), { t: fa(H.n2[i], 3), cls: H.n2[i] < 0 ? 'neg' : 'pos' }]))}`, 'فرمول و جدول کامل (اختیاری)')}
    `,
    scene() {
      const g = new THREE.Group();
      const gx0 = -3.4, gx1 = 6.8, gz0 = -3.4, gz1 = 3.4;
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(gx1 - gx0, gz1 - gz0), new THREE.MeshStandardMaterial({ color: 0x0c1430, transparent: true, opacity: 0.75, roughness: 1 }));
      floor.rotation.x = -Math.PI / 2; floor.position.set((gx0 + gx1) / 2, -0.01, 0); floor.receiveShadow = true; g.add(floor);
      const gl = [];
      for (let x = Math.ceil(gx0); x <= gx1; x++) gl.push(x, 0, gz0, x, 0, gz1);
      for (let z = Math.ceil(gz0); z <= gz1; z++) gl.push(gx0, 0, z, gx1, 0, z);
      g.add(K.segs(gl, 0x3b4a6b, 0.45));
      const axX = K.arrow(0xcbd5e1, 0.02, 0.22); axX.userData.set([gx0, 0.01, 0], [gx1 + 0.3, 0.01, 0]); g.add(axX);
      const axZ = K.arrow(0xcbd5e1, 0.02, 0.22); axZ.userData.set([0, 0.01, gz1], [0, 0.01, gz0 - 0.3]); g.add(axZ);

      // دو دسته برچسب محور
      const rawL = new THREE.Group(), nrmL = new THREE.Group();
      [0, 100, 200, 300].forEach(v => rawL.add(K.label(fa(v), 'tick', [v / 50, 0, 0.35])));
      rawL.add(K.label('۲۰', 'tick', [-0.35, 0, -0.4]));
      rawL.add(K.label('مساحت (m²)', 'axis', [gx1 + 0.2, 0, 0.75], { color: '#67e8f9' }));
      rawL.add(K.label('عمر (سال)', 'axis', [-0.9, 0, gz0 - 0.2], { color: '#c4b5fd' }));
      [-1, 0, 1, 2, 3].forEach(v => nrmL.add(K.label(fa(v), 'tick', [v * 1.6, 0, 0.35])));
      [-2, -1, 1, 2].forEach(v => nrmL.add(K.label(fa(v), 'tick', [-0.35, 0, -v * 1.6])));
      nrmL.add(K.label('x₁ نرمال‌شده', 'axis', [gx1 + 0.2, 0, 0.75], { color: '#67e8f9' }));
      nrmL.add(K.label('x₂ نرمال‌شده', 'axis', [-1.1, 0, gz0 - 0.2], { color: '#c4b5fd' }));
      g.add(rawL, nrmL);

      const raw = i => new V3(H.area[i] / 50, 0.16, -H.age[i] / 50);
      const nrm = i => new V3(H.n1[i] * 1.6, 0.16, -H.n2[i] * 1.6);
      const balls = H.area.map((a, i) => {
        const b = K.ball(C.cyan, 0.14); g.add(b);
        const lb = K.label(fa(i + 1), 'pt'); b.add(lb); lb.position.set(0, 2.2, 0);
        K.tip(b, `<b>خانه‌ی ${fa(i + 1)}</b><br>مساحت ${fa(a)} ← ${fa(H.n1[i], 3)}<br>عمر ${fa(H.age[i])} ← ${fa(H.n2[i], 3)}`);
        return b;
      });
      const mu = new THREE.Mesh(K.OCTA, K.mat(C.amber, { emissiveIntensity: 0.6 })); mu.scale.setScalar(0.2); g.add(mu);
      const muL = K.label('میانگین', 'big', [0, 2, 0], { color: '#fbbf24' }); mu.add(muL);
      const ell = K.segs(new Array(64 * 6).fill(0), C.violet, 0.9); g.add(ell);
      const ellRaw = [], ellN = [];
      for (let k = 0; k < 64; k++) {
        const a = (k / 64) * Math.PI * 2;
        ellRaw.push([H.mu1 / 50 + (H.s1 / 50) * Math.cos(a), -H.mu2 / 50 - (H.s2 / 50) * Math.sin(a)]);
        ellN.push([1.6 * Math.cos(a), -1.6 * Math.sin(a)]);
      }
      let T = 0;
      function setT(t) {
        T = t;
        balls.forEach((b, i) => b.position.lerpVectors(raw(i), nrm(i), t));
        mu.position.lerpVectors(new V3(H.mu1 / 50, 0.3, -H.mu2 / 50), new V3(0, 0.3, 0), t);
        const arr = [];
        for (let k = 0; k < 64; k++) {
          const a = ellRaw[k], b = ellN[k], a2 = ellRaw[(k + 1) % 64], b2 = ellN[(k + 1) % 64];
          arr.push(a[0] + (b[0] - a[0]) * t, 0.03, a[1] + (b[1] - a[1]) * t, a2[0] + (b2[0] - a2[0]) * t, 0.03, a2[1] + (b2[1] - a2[1]) * t);
        }
        K.setSegs(ell, arr);
        rawL.children.forEach(l => (l.element.style.opacity = 1 - t));
        nrmL.children.forEach(l => (l.element.style.opacity = t));
      }
      setT(0);
      const go = to => { const from = T; return K.anim(1.8, e => setT(from + (to - from) * e)); };
      K.after(1.3, () => go(1));
      return {
        group: g, cam: { p: [1.8, 9.5, 7.2], t: [1.6, 0, 0] },
        bind(p) { S.$(p, '#nmRaw').onclick = () => go(0); S.$(p, '#nmNorm').onclick = () => go(1); },
        update(dt, t) { mu.rotation.y += dt * 1.5; },
        highlight(i, on) { balls[i].scale.setScalar(on ? 0.26 : 0.14); },
      };
    },
  });

  // =====================================================
  // ۱-۳ تابع فرضیه و هزینه‌ی اولیه
  // =====================================================
  SLIDES.push({
    ch: 1, ref: 'اسلاید ۶، ۹ و ۱۰',
    title: 'مدل ما: یک تخته‌ی صاف',
    sub: 'سه پیچ و یک معیار خطا',
    legend: residLegend,
    panel: () => {
      const sq = H.price.map(y => y * y), sum = sq.reduce((a, b) => a + b, 0);
      return `
      ${S.idea('🟦', 'مدل = یک <b>تخته‌ی صاف</b>. ارتفاعش بالای هر خانه = قیمت حدسی.')}
      <h3>🔧 سه پیچ تنظیم</h3>
      ${S.tiles([{ e: '↕️', b: 'θ₀', t: 'بالا / پایین' }, { e: '📐', b: 'θ₁', t: 'کج با مساحت', c: '#22d3ee' }, { e: '📅', b: 'θ₂', t: 'کج با عمر', c: '#a78bfa' }])}
      <h3>📏 خطا</h3>
      ${S.tiles([{ e: '📍', b: 'خط عمودی', t: 'اشتباه هر خانه', c: '#fb7185' }, { e: '🟥', b: 'مربع', t: 'بزرگی اشتباه', c: '#fb7185' }, { e: '🎯', b: 'هدف', t: 'مربع‌های کوچک', c: '#34d399' }])}
      <div class="controls"><button class="btn on" id="sqT">⬛ مربع‌های خطا</button></div>
      ${S.hint('شروع: پیچ‌ها صفر ← تخته روی زمین ← مربع‌ها بزرگ')}
      ${S.more(`<div class="formula">\\[h_\\theta(x)=\\theta_0+\\theta_1x_1+\\theta_2x_2\\]</div>
        <div class="formula">\\[J(\\theta)=\\frac{1}{2m}\\sum_{i=1}^{m}\\left(h_\\theta(x^{(i)})-y^{(i)}\\right)^2\\]</div>
        ${S.tbl(['خانه', 'h(x)', 'y', '(h − y)²'],
          H.price.map((y, i) => [fa(i + 1), '۰', fa(y), fa(sq[i])]),
          { foot: [{ t: 'مجموع', span: 3 }, fa(sum)] })}
        <p>J اولیه = مجموع ÷ ۲۰ = <b>${fa(H.J([0, 0, 0]))}</b> (عدد بزرگ است چون قیمت‌ها به هزار تومان‌اند و به توان ۲ رسیده‌اند).</p>`)}
    `;
    },
    scene() {
      const rig = houseRig({ squares: true });
      return {
        group: rig.group, cam: { p: [8.5, 6.2, 10], t: [0.3, 2, 0] }, highlight: rig.highlight,
        bind(p) {
          const b = S.$(p, '#sqT');
          b.onclick = () => { rig.setSquares(!rig.squares); b.classList.toggle('on', rig.squares); };
        },
      };
    },
  });

  // =====================================================
  // ۱-۴ گرادیان کاهشی قدم‌به‌قدم
  // =====================================================
  SLIDES.push({
    ch: 1, ref: 'اسلاید ۱۱ تا ۱۵',
    title: 'یادگیری قدم‌به‌قدم (گرادیان کاهشی)',
    sub: 'هر قدم، کمی خطای کمتر',
    legend: residLegend,
    panel: () => `
      ${S.idea('⛰️', 'مثل پایین آمدن از کوه با <b>چشم بسته</b>: هر بار یک قدم رو به سراشیبی.')}
      ${S.flow([{ e: '👣', t: 'شیب را حس کن' }, { e: '🔧', t: 'پیچ‌ها را کمی بچرخان' }, { e: '📉', t: 'خطا کمتر' }, { e: '🔁', t: 'تکرار' }])}
      <div class="controls">
        <button class="btn primary" id="gdPlay">▶ اجرا</button>
        <button class="btn" id="gdStep">⏭ یک تکرار</button>
        <button class="btn" id="gdReset">⟲ از اول</button>
        <button class="btn" id="gdSq">⬛ مربع‌ها</button>
      </div>
      <div class="controls"><span style="color:var(--muted);font-size:.9em">اندازه‌ی قدم α:</span>
        ${S.seg('gdAlpha', [{ v: 0.03, t: '۰٫۰۳' }, { v: 0.1, t: '۰٫۱ (اسلاید)' }, { v: 0.5, t: '۰٫۵' }, { v: 1.9, t: '۱٫۹' }, { v: 2.05, t: '۲٫۰۵' }], 0.1)}
      </div>
      ${S.slider('gdK', 'تکرار', 0, 100, 1, 0)}
      <div class="kpis">
        ${S.kpi('θ₀', '۰', { id: 'gdT0' })}${S.kpi('θ₁', '۰', { id: 'gdT1' })}${S.kpi('θ₂', '۰', { id: 'gdT2' })}
      </div>
      <div class="kpis">${S.kpi('میزان خطا (J)', '', { id: 'gdJ', ac: true, big: true })}</div>
      <canvas class="chart" id="gdChart"></canvas>
      <h3>🧪 اندازه‌ی قدم را امتحان کنید</h3>
      ${S.tiles([{ e: '🐢', b: '۰٫۰۳', t: 'کُند' }, { e: '👍', b: '۰٫۱', t: 'خوب', c: '#34d399' }, { e: '🦘', b: '۱٫۹', t: 'پرش', c: '#fbbf24' }, { e: '💥', b: '۲٫۰۵', t: 'انفجار', c: '#fb7185' }])}
      ${S.more(`<div class="formula">\\[\\theta_j := \\theta_j-\\alpha\\,\\frac{1}{m}\\sum_{i=1}^{m}\\left(h_\\theta(x^{(i)})-y^{(i)}\\right)x_j^{(i)}\\]</div>
        <p>هر سه پارامتر <b>هم‌زمان</b> به‌روز می‌شوند. قدم اول با α = ۰٫۱:</p>
        <div class="formula sm">\\(\\theta_0=0-0.1\\cdot\\tfrac{1}{10}\\,(-3{,}650{,}000)=36{,}500\\)</div>
        <div class="formula sm">\\(\\theta_1=0-0.01\\,\\big(-800{,}000\\times0.67+\\dots\\big)=23{,}293.1\\)</div>
        <div class="formula sm">\\(\\theta_2=0-0.01\\,\\big(-800{,}000\\times(-1.24)+\\dots\\big)=-9{,}253.2\\)</div>
        <p><b>مقایسه با جدول اسلاید ۱۵</b> (با α = ۰٫۱، هر ردیف وقتی به آن قدم برسید پر می‌شود):</p>
        ${S.tbl(['تکرار', 'J در اسلاید', 'J محاسبه‌شده'], H.slideCheckpoints.map(c => [fa(c.k), fa(c.J), `<span data-ck="${c.k}">—</span>`]), { hl: false, id: 'gdTbl' })}
        <p style="font-size:.9em;color:var(--muted)">نکته: در جدول اسلاید ۱۲ ستون‌های x₁ و x₂ با روش دیگری نوشته شده‌اند، ولی مقدارهای h(x) همان نرمال‌سازی اسلاید ۷ و ۸ را دارند؛ ما همه‌جا همان را به کار برده‌ایم.</p>`, 'فرمول، محاسبه‌ی قدم اول و مقایسه با اسلاید (اختیاری)')}
    `,
    scene() {
      const rig = houseRig();
      const st = { alpha: 0.1, hist: H.gd(0.1, 100), k: 0, playing: false, last: -1, kmax: 100 };
      let P = null, ch = null;
      const J0 = H.J([0, 0, 0]);
      function thAt(k) {
        const i = Math.floor(k), f = k - i, a = st.hist[i], b = st.hist[Math.min(st.kmax, i + 1)];
        return a.th.map((v, j) => v + (b.th[j] - v) * f);
      }
      function drawChart() {
        if (!ch) return;
        ch.clear();
        const all = st.hist.map((h, k) => [k, Math.min(h.J, J0 * 1.2)]);
        ch.line(all, 'rgba(34,211,238,.25)', 1.5, false);
        const ki = Math.floor(st.k);
        ch.line(all.slice(0, ki + 1), '#22d3ee', 2.5);
        if (st.alpha === 0.1) H.slideCheckpoints.forEach(c => ch.dot(c.k, c.J, '#fbbf24', 4, true));
        ch.dot(ki, Math.min(st.hist[ki].J, J0 * 1.2), '#f472b6', 5);
      }
      function refresh(force) {
        const ki = Math.floor(st.k);
        rig.setTheta(thAt(st.k));
        if (!P || (ki === st.last && !force)) return;
        st.last = ki;
        const h = st.hist[ki];
        S.$(P, '#gdT0').textContent = fa(h.th[0], 1);
        S.$(P, '#gdT1').textContent = fa(h.th[1], 1);
        S.$(P, '#gdT2').textContent = fa(h.th[2], 1);
        const jEl = S.$(P, '#gdJ');
        jEl.textContent = h.J > J0 * 1.0001 ? `${K.sci(h.J, 2)} ⚠️ واگرا!` : fa(Math.round(h.J));
        jEl.style.color = h.J > J0 * 1.0001 ? 'var(--red)' : '';
        const sl = S.$(P, '#gdK'); sl.value = ki; S.$(P, '#gdK-o').textContent = fa(ki);
        S.$$(P, '[data-ck]').forEach(el => {
          const k = +el.dataset.ck, reached = st.alpha === 0.1 && ki >= k;
          el.textContent = reached ? fa(Math.round(st.hist[k].J)) : '—';
          el.closest('tr').classList.toggle('reached', reached);
        });
        drawChart();
      }
      function setPlaying(on) {
        st.playing = on;
        if (P) S.$(P, '#gdPlay').innerHTML = on ? '⏸ توقف' : '▶ اجرا';
      }
      return {
        group: rig.group, cam: { p: [9, 6.5, 10.5], t: [0.3, 2, 0] }, highlight: rig.highlight,
        bind(p) {
          P = p;
          ch = K.chart(S.$(p, '#gdChart'), {
            xr: [0, 100], yr: [0, J0 * 1.2], height: 180, xticks: [0, 20, 40, 60, 80, 100], yticks: [0, 4e10, 8e10, 1.2e11],
            xfmt: v => fa(v), yfmt: v => fa(v / 1e9), xlabel: 'شماره‌ی تکرار', ylabel: 'J (میلیارد)',
          });
          S.$(p, '#gdPlay').onclick = () => { if (st.k >= st.kmax) st.k = 0; setPlaying(!st.playing); };
          S.$(p, '#gdStep').onclick = () => {
            setPlaying(false);
            const from = st.k, to = Math.min(st.kmax, Math.floor(st.k) + 1);
            K.anim(0.6, e => { st.k = from + (to - from) * e; refresh(); });
          };
          S.$(p, '#gdReset').onclick = () => { setPlaying(false); st.k = 0; refresh(true); };
          const sqB = S.$(p, '#gdSq');
          sqB.onclick = () => { rig.setSquares(!rig.squares); sqB.classList.toggle('on', rig.squares); };
          S.bindSeg(p, 'gdAlpha', v => { st.alpha = +v; st.hist = H.gd(st.alpha, 100); st.k = 0; setPlaying(false); refresh(true); });
          S.$(p, '#gdK').oninput = e => { setPlaying(false); st.k = +e.target.value; refresh(); };
          refresh(true);
        },
        update(dt) {
          if (st.playing) {
            st.k = Math.min(st.kmax, st.k + dt * (st.k < 10 ? 3 : 9));
            if (st.k >= st.kmax) setPlaying(false);
            refresh();
          }
        },
      };
    },
  });

  // =====================================================
  // ۱-۵ کاسه‌ی تابع هزینه
  // =====================================================
  SLIDES.push({
    ch: 1, ref: 'دید هندسی',
    title: 'تابع هزینه یک کاسه است',
    sub: 'توپ به ته کاسه می‌غلتد',
    legend: [{ c: '#1e40af', t: 'J کم (ته کاسه)' }, { c: '#fbbf24', t: 'J متوسط' }, { c: '#f472b6', t: 'J زیاد' }, { c: '#ffffff', t: 'مسیر گرادیان کاهشی', line: true }],
    panel: () => `
      ${S.idea('🥣', 'خطا برای همه‌ی تنظیم‌ها = یک <b>کاسه</b>. ته کاسه = بهترین تخته.')}
      ${S.flow([{ e: '⚪', t: 'توپ روی لبه' }, { e: '⬇️', t: 'غلتیدن' }, { e: '🏁', t: 'ته کاسه' }])}
      <div class="controls">
        <button class="btn primary" id="bwPlay">▶ رها کردن توپ</button>
        <button class="btn" id="bwReset">⟲ از اول</button>
      </div>
      <div class="controls"><span style="color:var(--muted);font-size:.9em">α:</span>
        ${S.seg('bwAlpha', [{ v: 0.1, t: '۰٫۱' }, { v: 0.5, t: '۰٫۵' }, { v: 1.0, t: '۱' }, { v: 1.9, t: '۱٫۹' }], 0.1)}
      </div>
      <div class="kpis">${S.kpi('تکرار', '۰', { id: 'bwK' })}${S.kpi('θ₁', '۰', { id: 'bwT1' })}${S.kpi('θ₂', '۰', { id: 'bwT2' })}</div>
      ${S.tiles([{ e: '⭕', b: 'کاسه‌ی گرد', t: 'مستقیم به ته (به لطف هم‌مقیاس‌سازی)', c: '#34d399' }, { e: '🦘', b: 'α بزرگ', t: 'توپ این‌ور و آن‌ور می‌پرد', c: '#fbbf24' }])}
      ${S.more(`<p>بعد از ۶۰ قدم تقریباً به جواب دقیق رسیده‌ایم:</p>
        ${S.tbl(['', 'θ₀', 'θ₁', 'θ₂'], [
          ['۶۰ قدم (اسلاید ۱۶)', fa(H.final[0], 1), fa(H.final[1], 1), fa(H.final[2], 1)],
          ['جواب دقیق', fa(H.normal[0], 1), fa(H.normal[1], 1), fa(H.normal[2], 1)],
        ], { hl: false })}
        <p style="font-size:.9em">برای رسم کاسه در سه بعد، θ₀ را روی بهترین مقدارش (۳۶۵٬۰۰۰ = میانگین قیمت‌ها) ثابت گرفته‌ایم؛ چون ورودی‌های هم‌مقیاس‌شده میانگین صفر دارند، θ₀ جدا از θ₁ و θ₂ یاد گرفته می‌شود.</p>`, 'عددهای دقیق (اختیاری)')}
    `,
    scene() {
      const g = new THREE.Group();
      const T0 = ML.mean(H.price);
      const XB = K.lin(-120000, 420000, -4.2, 4.2), ZB = K.lin(-300000, 160000, 3.58, -3.58);
      const Jc = H.J([T0, 0, 0]);
      const YB = K.lin(0, Jc, 0, 3.2);
      const Jf = (a, b) => H.J([T0, a, b]);
      g.add(K.axes({
        x: { map: XB, min: -120000, max: 420000, ticks: [-100000, 0, 100000, 200000, 300000, 400000], fmt: v => fa(v / 1000), title: 'θ₁ (هزار)', color: '#67e8f9' },
        z: { map: ZB, min: -300000, max: 160000, ticks: [-300000, -200000, -100000, 0, 100000], fmt: v => fa(v / 1000), title: 'θ₂ (هزار)', color: '#c4b5fd' },
        y: { map: YB, min: 0, max: Jc * 2, ticks: [0, Jc * 0.5, Jc, Jc * 1.5, Jc * 2], fmt: v => fa(v / 1e9), title: 'J (میلیارد)', color: '#f9a8d4' },
      }));
      const stops = [[0, new THREE.Color(0x1e3a8a)], [0.25, new THREE.Color(0x22d3ee)], [0.55, new THREE.Color(0xfbbf24)], [1, new THREE.Color(0xf472b6)]];
      const grad = (t, out) => {
        t = clamp(t, 0, 1);
        for (let k = 1; k < stops.length; k++) if (t <= stops[k][0]) {
          const [a, ca] = stops[k - 1], [b, cb] = stops[k];
          return out.copy(ca).lerp(cb, (t - a) / (b - a));
        }
        return out.copy(stops[stops.length - 1][1]);
      };
      const bowl = K.surface({
        x: [-4.2, 4.2], z: [-3.58, 3.58], nx: 60, nz: 52, opacity: 0.62, lineOpacity: 0.22, lineColor: 0xffffff, gridEvery: 4,
        fn: (wx, wz) => Math.min(YB(Jf(XB.inv(wx), ZB.inv(wz))), 7.5),
        colorFn: (y, wx, wz, out) => grad(y / 6.4, out),
        clip: K.clipY(-1, 6.4),
      });
      g.add(bowl.group);
      // خطوط تراز روی کف
      const fl = K.floorField(-4.2, 4.2, -3.58, 3.58, 300, (wx, wz) => {
        const v = YB(Jf(XB.inv(wx), ZB.inv(wz)));
        const r = Math.sqrt(Math.max(0, v - YB(H.J(H.normal)))) * 3.2;
        const d = Math.abs(r - Math.round(r));
        const c = grad(v / 6.4, new THREE.Color());
        return d < 0.06 ? [220, 230, 255, 170] : [c.r * 255, c.g * 255, c.b * 255, 60];
      }, 0.003);
      g.add(fl);
      // نقطه‌ی کمینه
      const mn = new V3(XB(H.normal[1]), YB(H.J(H.normal)), ZB(H.normal[2]));
      const star = new THREE.Mesh(K.OCTA, K.mat(C.green, { emissiveIntensity: 0.8 })); star.scale.setScalar(0.16); star.position.copy(mn).setY(mn.y + 0.12); g.add(star);
      g.add(K.glow(C.green, 1.2, 0.7)); g.children[g.children.length - 1].position.copy(star.position);
      g.add(K.label('کمینه (جواب دقیق)', 'big', [mn.x, mn.y + 0.75, mn.z], { color: '#34d399' }));
      // توپ و مسیر
      const ballM = K.ball(0xffffff, 0.17, { emissive: 0xffffff, emissiveIntensity: 0.5 }); g.add(ballM);
      const bGlow = K.glow(C.pink, 1.3, 0.9); g.add(bGlow);
      const trail = K.segs([], 0xffffff, 0.95); g.add(trail);
      const shadowTrail = K.segs([], C.amber, 0.8, { dashed: true }); g.add(shadowTrail);
      const startL = K.label('شروع: θ₁ = θ₂ = ۰', 'pt', [XB(0), YB(Jf(0, 0)) + 0.5, ZB(0)]); g.add(startL);
      const st = { alpha: 0.1, hist: H.gd(0.1, 60), k: 0, playing: false };
      let P = null;
      const posAt = k => {
        const i = Math.floor(k), f = k - i, a = st.hist[i].th, b = st.hist[Math.min(60, i + 1)].th;
        const t1 = a[1] + (b[1] - a[1]) * f, t2 = a[2] + (b[2] - a[2]) * f;
        return new V3(XB(t1), Math.min(YB(Jf(t1, t2)), 6.4) + 0.17, ZB(t2));
      };
      function refresh() {
        const p = posAt(st.k);
        ballM.position.copy(p); bGlow.position.copy(p);
        const arr = [], sh = [];
        const ki = Math.floor(st.k);
        let prev = posAt(0);
        for (let k = 1; k <= ki; k++) { const q = posAt(k); arr.push(prev.x, prev.y, prev.z, q.x, q.y, q.z); sh.push(prev.x, 0.02, prev.z, q.x, 0.02, q.z); prev = q; }
        arr.push(prev.x, prev.y, prev.z, p.x, p.y, p.z); sh.push(prev.x, 0.02, prev.z, p.x, 0.02, p.z);
        K.setSegs(trail, arr); K.setSegs(shadowTrail, sh);
        if (P) {
          const h = st.hist[ki];
          S.$(P, '#bwK').textContent = fa(ki);
          S.$(P, '#bwT1').textContent = fa(h.th[1], 0);
          S.$(P, '#bwT2').textContent = fa(h.th[2], 0);
        }
      }
      refresh();
      const setPlaying = on => { st.playing = on; if (P) S.$(P, '#bwPlay').innerHTML = on ? '⏸ توقف' : '▶ رها کردن توپ'; };
      return {
        group: g, cam: { p: [7.5, 8.5, 9.5], t: [0.2, 1.2, 0] },
        bind(p) {
          P = p;
          S.$(p, '#bwPlay').onclick = () => { if (st.k >= 60) st.k = 0; setPlaying(!st.playing); };
          S.$(p, '#bwReset').onclick = () => { setPlaying(false); st.k = 0; refresh(); };
          S.bindSeg(p, 'bwAlpha', v => { st.alpha = +v; st.hist = H.gd(st.alpha, 60); st.k = 0; setPlaying(true); refresh(); });
          refresh();
        },
        update(dt, t) {
          star.rotation.y += dt * 1.2;
          if (st.playing) {
            st.k = Math.min(60, st.k + dt * (st.k < 8 ? 2.5 : 7));
            if (st.k >= 60) setPlaying(false);
            refresh();
          }
        },
      };
    },
  });

  // =====================================================
  // ۱-۶ پیش‌بینی خانه‌ی جدید + خطا
  // =====================================================
  SLIDES.push({
    ch: 1, ref: 'اسلاید ۱۶ تا ۱۸',
    title: 'خانه‌ی جدید: ۱۷۰ متر، ۹ ساله',
    sub: 'ارتفاع تخته = قیمت',
    legend: [{ c: '#67e8f9', t: 'خانه‌های آموزشی' }, { c: C.pink, t: 'خانه‌ی جدید' }, { c: C.cyan, t: 'صفحه‌ی نهایی' }, { c: C.green, t: 'نوار ± خطای RMS' }],
    panel: () => {
      const n1 = (170 - H.mu1) / H.s1, n2 = (9 - H.mu2) / H.s2;
      return `
      ${S.flow([{ e: '🏠', b: '۱۷۰ م', t: '۹ ساله' }, { e: '⚖️', t: 'هم‌مقیاس' }, { e: '🟦', t: 'ارتفاع تخته' }, { e: '💰', b: '۴۵۶ م', t: 'میلیون تومان' }])}
      <div class="kpis">${S.kpi('قیمت حدس‌زده‌شده', '≈ ۴۵۶ میلیون تومان', { ac: true, big: true })}</div>
      <h3>چقدر قابل اعتماد؟</h3>
      ${S.tiles([{ e: '🎯', b: '± ۶۹ میلیون', t: 'خطای متوسط', c: '#34d399' }, { e: '📊', b: '≈ ۷٪', t: 'از گران‌ترین خانه', c: '#34d399' }])}
      <div class="controls"><button class="btn on" id="pdBand">🟩 نوار خطا</button></div>
      ${S.hint('نوار سبز = محدوده‌ی ± ۶۹ میلیون')}
      ${S.more(`<div class="formula">\\[h(x)=364344.1+261247.49\\,x_1-110374.97\\,x_2\\]</div>
        <div class="formula sm">\\(x_1=\\dfrac{170-150}{75.13}\\approx 0.27\\qquad x_2=\\dfrac{9-10.3}{6.68}\\approx -0.19\\)</div>
        <div class="formula sm">\\(h=364344.1+261247.49(0.27)-110374.97(-0.19)\\approx 455{,}852\\)</div>
        <p style="font-size:.88em;color:var(--muted)">(با عددهای گرد‌نشده \\(x_1=${n1.toFixed(4)},\\ x_2=${n2.toFixed(4)}\\) جواب ${fa(H.h(H.final, n1, n2))} هزار تومان است؛ تفاوت فقط از گرد کردن است.)</p>
        <div class="formula sm">\\(E_{RMS}=\\sqrt{2J(\\theta^*)}=\\sqrt{2\\times 2{,}397{,}700{,}000}\\approx 69{,}249\\)</div>
        <div class="formula sm">\\(\\dfrac{E_{RMS}}{y_{max}}=\\dfrac{69{,}249}{900{,}000}\\approx 0.077\\)</div>`)}
    `;
    },
    scene() {
      const rig = houseRig();
      rig.setTheta(H.final);
      const g = rig.group;
      const erms = Math.sqrt(2 * H.J(H.final));
      const band = [];
      [-1, 1].forEach(s => {
        const b = K.surface({
          fn: (wx, wz) => Y(H.h(H.final, X.inv(wx), Z.inv(wz)) + s * erms), x: [X(-1.8), X(2.3)], z: [Z(1.8), Z(-1.8)], nx: 4, nz: 4,
          color: C.green, opacity: 0.08, lineOpacity: 0.25, clip: K.clipY(-0.004, 5.6),
        });
        g.add(b.group); band.push(b.group);
      });
      const n1 = (170 - H.mu1) / H.s1, n2 = (9 - H.mu2) / H.s2;
      const yv = H.h(H.final, 0.27, -0.19);
      const p = new V3(X(n1), Y(yv), Z(n2));
      const nb = K.ball(C.pink, 0.2, { emissiveIntensity: 0.7 }); nb.position.copy(p); g.add(nb);
      const gl = K.glow(C.pink, 1.6, 1); gl.position.copy(p); g.add(gl);
      const beam = K.rod(C.pink, 0.025); K.setRod(beam, [p.x, 0, p.z], p); g.add(beam);
      g.add(K.segs([p.x, 0.01, p.z, X(-2), 0.01, p.z, p.x, 0.01, p.z, p.x, 0.01, Z(-2)], C.pink, 0.7, { dashed: true }));
      g.add(K.label('خانه‌ی جدید: ≈ ۴۵۶ میلیون تومان', 'hero', [p.x, p.y + 0.7, p.z], { color: '#f472b6' }));
      K.tip(nb, `<b>خانه‌ی جدید</b><br>۱۷۰ متر، ۹ ساله<br>x₁ ≈ ۰٫۲۷ ، x₂ ≈ −۰٫۱۹<br>قیمت ≈ ${mil(yv)} میلیون تومان`);
      // ورود خانه‌ی جدید از بالا
      K.anim(1.4, e => { const y = p.y + (1 - e) * 4; nb.position.y = y; gl.position.y = y; }, K.ease.out, 0.6);
      return {
        group: g, cam: { p: [7.8, 5.8, 9.6], t: [0.6, 2.1, 0] }, highlight: rig.highlight,
        update(dt, t) { gl.material.opacity = 0.65 + 0.35 * Math.sin(t * 4); },
        bind(P) {
          const b = S.$(P, '#pdBand');
          b.onclick = () => { const on = !band[0].visible; band.forEach(x => (x.visible = on)); b.classList.toggle('on', on); };
        },
      };
    },
  });

  // =====================================================
  // ۱-۷ فرضیه‌های دیگر
  // =====================================================
  const MODELS = [
    { id: 'lin', tex: '\\theta_0+\\theta_1x_1+\\theta_2x_2', f: [() => 1, a => a, (a, b) => b], c: C.cyan, name: 'صفحه (همین مثال)' },
    { id: 'q', tex: '\\theta_0+\\theta_1x_1^2+\\theta_2x_1x_2+\\theta_3x_2^2', f: [() => 1, a => a * a, (a, b) => a * b, (a, b) => b * b], c: C.violet, name: 'اسلاید ۱۹ — اول' },
    { id: 'x12', tex: '\\theta_0+\\theta_2x_1x_2', f: [() => 1, (a, b) => a * b], c: C.amber, name: 'اسلاید ۱۹ — دوم' },
    { id: 'x13', tex: '\\theta_0+\\theta_2x_1x_2+\\theta_1x_1^3', f: [() => 1, (a, b) => a * b, a => a ** 3], c: C.pink, name: 'اسلاید ۱۹ — سوم' },
    { id: 'full', tex: '\\theta_0+\\theta_1x_1+\\theta_2x_2+\\theta_3x_1^2+\\theta_4x_1x_2+\\theta_5x_2^2', f: [() => 1, a => a, (a, b) => b, a => a * a, (a, b) => a * b, (a, b) => b * b], c: C.green, name: 'درجه‌ی دو کامل (۶ پارامتر)' },
  ];
  MODELS.forEach(m => Object.assign(m, H.fit(m.f)));
  SLIDES.push({
    ch: 1, ref: 'اسلاید ۱۹',
    title: 'فقط صفحه؟ فرضیه‌های دیگر',
    sub: 'صاف یا خمیده؟',
    legend: residLegend,
    panel: () => {
      const maxJ = Math.max(...MODELS.map(m => m.J));
      return `
      ${S.idea('🧵', 'مدل می‌تواند <b>خمیده</b> هم باشد. روی هر کارت بزنید.')}
      ${S.hint('نوار رنگی = خطا (کوتاه‌تر = بهتر)')}
      <div id="hypList">
        ${MODELS.map((m, i) => `
          <div class="card hyp" data-m="${i}" style="cursor:pointer;--accent:${K.hex(m.c)}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
              <b style="font-size:.9em">${m.name}</b><span class="m" style="font-size:.85em;color:${K.hex(m.c)}">خطا ≈ ${fa(m.J / 1e9, 2)}</span>
            </div>
            <div class="formula sm" style="margin:6px 0">\\(h(x)=${m.tex}\\)</div>
            <div style="height:6px;border-radius:6px;background:rgba(148,163,184,.15)"><div style="height:100%;width:${(m.J / maxJ) * 100}%;border-radius:6px;background:${K.hex(m.c)};box-shadow:0 0 10px ${K.hex(m.c)}"></div></div>
          </div>`).join('')}
      </div>
      ${S.analogy('📚', '<b>خطای کمتر ≠ مدل بهتر.</b> مدل سبز جواب‌ها را <b>حفظ</b> کرده (بیش‌برازش).')}
      ${S.hint('هیچ‌کدام از سه پیشنهاد اسلاید ۱۹ از تخته‌ی ساده بهتر نیستند.')}
    `;
    },
    scene() {
      const rig = houseRig({ nx: 30 });
      const set = i => {
        const m = MODELS[i];
        rig.surf.material.color.set(m.c); rig.surf.material.emissive.set(m.c);
        rig.surf.lines.material.color.set(m.c);
        rig.setModel((a, b) => m.f.reduce((s, f, k) => s + m.th[k] * f(a, b), 0));
      };
      set(0);
      return {
        group: rig.group, cam: { p: [8.5, 6, 10], t: [0.3, 2, 0] }, highlight: rig.highlight,
        bind(p) {
          const cards = S.$$(p, '.hyp');
          const pick = i => { cards.forEach((c, k) => c.classList.toggle('glow', k === i)); set(i); };
          cards.forEach(c => c.addEventListener('click', () => pick(+c.dataset.m)));
          pick(0);
        },
      };
    },
  });
})();
