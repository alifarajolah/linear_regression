/* ============================================================
   فصل ۴ — رگرسیون لجستیک: همان تومورها، این بار با احتمال
   + اسلاید جمع‌بندی
   ============================================================ */
(function () {
  'use strict';
  const { THREE, C, V3, fa } = K;
  const { F, L } = ML;
  const { X, Z, W, CC, CH, CN, pill, classLegend } = window.TUMOR;
  const Y = K.lin(0, 1, 0, 3);
  const n = (v, d = 2) => String(+v.toFixed(d));

  const cG = new THREE.Color(C.green), cA = new THREE.Color(C.amber), cR = new THREE.Color(C.rose);
  const probColor = (p, out) => (p < 0.5 ? out.copy(cG).lerp(cA, p * 2) : out.copy(cA).lerp(cR, (p - 0.5) * 2));

  // صحنه‌ی مشترک: سطح سیگموید + نقاط در ارتفاع برچسب
  function logiRig(o = {}) {
    const g = new THREE.Group();
    g.add(window.TUMOR.axes({ y: { map: Y, min: 0, max: 1, ticks: [0, 0.25, 0.5, 0.75, 1], fmt: v => fa(v, 2), title: 'احتمال بدخیم بودن', color: '#f9a8d4' }, floorOpacity: o.floorOpacity }));
    const rig = { group: g, th: [0, 0, 0] };
    const surf = K.surface({
      x: [-4, 4], z: [-3.2, 3.2], nx: 120, nz: 96, gridEvery: 12, opacity: 0.5, lineColor: 0xffffff, lineOpacity: 0.28,
      fn: () => Y(0.5), colorFn: (y, wx, wz, out) => probColor(Y.inv(y), out),
    });
    g.add(surf.group);
    rig.surf = surf;
    const stems = [];
    rig.pts = F.age.map((a, i) => {
      const P = W(a, F.size[i], F.y[i] ? Y(1) : 0.17);
      const b = K.ball(CC[F.y[i]], 0.17, { emissiveIntensity: 0.55 }); b.position.copy(P); g.add(b);
      if (F.y[i]) stems.push(P.x, 0, P.z, P.x, P.y, P.z);
      const lb = K.label(fa(i + 1), 'pt', [0, 1.9, 0]); b.add(lb);
      K.tip(b, () => {
        const h = L.h(rig.th, a, F.size[i]);
        return `<b>بیمار ${fa(i + 1)}</b><br>سن ${fa(a)} ، تومور ${fa(F.size[i])} mm<br>واقعی: <span style="color:${CH[F.y[i]]}">${CN[F.y[i]]} (y=${fa(F.y[i])})</span><br>h(x) = ${h < 1e-4 || h > 1 - 1e-4 ? h.toExponential(2) : h.toFixed(4)}<br>تشخیص: ${h >= 0.5 ? 'بدخیم' : 'خوش‌خیم'}`;
      });
      return b;
    });
    g.add(K.segs(stems, C.rose, 0.45, { dashed: true }));
    rig.err = F.age.map(() => { const r = K.rod(0xffffff, 0.018, { emissiveIntensity: 0.9 }); g.add(r); return r; });
    rig.set = th => {
      rig.th = th;
      surf.update((wx, wz) => Y(L.h(th, X.inv(wx), Z.inv(wz))));
      F.age.forEach((a, i) => {
        const h = L.h(th, a, F.size[i]);
        const P = rig.pts[i].position;
        K.setRod(rig.err[i], P, new V3(P.x, Y(h), P.z));
        rig.err[i].material.color.set((h >= 0.5 ? 1 : 0) === F.y[i] ? 0xffffff : C.amber);
      });
    };
    rig.highlight = (i, on) => rig.pts[i].scale.setScalar(on ? 0.3 : 0.17);
    rig.set([0, 0, 0]);
    return rig;
  }
  const logiLegend = [...classLegend, { c: '#fbbf24', t: 'سطح h(x) — رنگ = احتمال' }, { c: '#ffffff', t: 'فاصله‌ی h تا برچسب واقعی', line: true }];

  // =====================================================
  // ۴-۱ سیگموید و نقطه‌ی شروع
  // =====================================================
  SLIDES.push({
    ch: 4, ref: 'اسلاید ۳۷ و ۳۸',
    title: 'جواب به‌صورت احتمال: تابع سیگموید',
    sub: 'چند درصد احتمال بدخیمی؟',
    legend: logiLegend,
    panel: () => `
      ${S.idea('🎚️', 'به‌جای بله/خیر: <b>درصد احتمال</b>. سیگموید مثل دیمرِ چراغ است.')}
      ${S.tiles([{ e: '🌑', b: 'خیلی منفی', t: '۰٪', c: '#34d399' }, { e: '🌗', b: 'حوالی صفر', t: '۵۰٪', c: '#fbbf24' }, { e: '🌕', b: 'خیلی مثبت', t: '۱۰۰٪', c: '#f472b6' }])}
      ${S.hint('نشانگر را روی نمودار حرکت دهید')}
      <canvas class="chart" id="sgC"></canvas>
      <div class="kpis">${S.kpi('عدد ورودی', '0', { id: 'sgZ' })}${S.kpi('خروجی (احتمال)', '0.5', { id: 'sgG', ac: true })}</div>
      <h3>🪙 شروع: ۵۰٪ برای همه</h3>
      ${S.tiles([{ e: '🔴', b: 'بدخیم‌ها', t: 'بالا (۱)', c: '#f472b6' }, { e: '🟢', b: 'خوش‌خیم‌ها', t: 'پایین (۰)', c: '#34d399' }, { e: '🎯', b: 'هدف', t: 'سطح را خم کن' }])}
      ${S.more(`<div class="formula">\\[h_\\theta(x)=g(\\theta^Tx)=\\frac{1}{1+e^{-\\theta^Tx}}\\]</div>
        <p>تابع هزینه (این بار <b>بیشینه</b> می‌کنیم):</p>
        <div class="formula sm">\\[J(\\theta)=\\sum_{i=1}^{m}y^{(i)}\\log h_\\theta(x^{(i)})+(1-y^{(i)})\\log\\left(1-h_\\theta(x^{(i)})\\right)\\]</div>
        <div class="formula sm">\\(\\theta_j:=\\theta_j+\\alpha\\sum_{i=1}^{m}\\left(y^{(i)}-h_\\theta(x^{(i)})\\right)x_j^{(i)}\\)</div>
        <p>با θ = ۰ برای همه \\(h=0.5\\) است:</p>
        ${S.tbl(['بیمار', 'y', 'h(x)', 'y·log h', '(1−y)·log(1−h)'], F.age.map((a, i) => [fa(i + 1), fa(F.y[i]), '۰٫۵', F.y[i] ? '−۰٫۶۹۳' : '', F.y[i] ? '' : '−۰٫۶۹۳']),
          { foot: [{ t: 'J = ۸ × (−۰٫۶۹۳)', span: 3 }, { t: '≈ −۵٫۵۵', span: 2 }] })}
        <p style="font-size:.9em">J همیشه منفی است و بهترین مقدار ممکنش صفر است.</p>`)}
    `,
    scene() {
      const rig = logiRig();
      return {
        group: rig.group, cam: { p: [7, 6.2, 9.5], t: [0, 1.2, 0] }, highlight: rig.highlight,
        bind(p) {
          const cv = S.$(p, '#sgC');
          const ch = K.chart(cv, { xr: [-8, 8], yr: [-0.05, 1.05], height: 160, xticks: [-8, -4, 0, 4, 8], yticks: [0, 0.5, 1], xfmt: v => fa(v), yfmt: v => fa(v, 1), xlabel: 'z', pad: { l: 36 } });
          const curve = []; for (let z = -8; z <= 8; z += 0.1) curve.push([z, L.sig(z)]);
          let zc = 0;
          const draw = () => {
            ch.clear();
            ch.hline(0.5, 'rgba(148,163,184,.5)');
            ch.line(curve, '#f472b6', 2.6);
            ch.vline(zc, 'rgba(255,255,255,.35)');
            ch.dot(zc, L.sig(zc), '#ffffff', 6);
            ch.text(zc < 0 ? 'به سمت ۰ ← خوش‌خیم' : zc > 0 ? 'به سمت ۱ ← بدخیم' : 'مرز: ۰٫۵', zc, 0.9, '#cbd5e1');
            S.$(p, '#sgZ').textContent = zc.toFixed(2);
            S.$(p, '#sgG').textContent = L.sig(zc).toFixed(4);
          };
          const move = e => { const r = cv.getBoundingClientRect(); zc = Math.max(-8, Math.min(8, ch.invX(e.clientX - r.left))); draw(); };
          cv.addEventListener('pointermove', move);
          cv.addEventListener('pointerdown', move);
          cv.style.cursor = 'crosshair';
          draw();
        },
      };
    },
  });

  // =====================================================
  // ۴-۲ یادگیری — دست‌کاری θ
  // =====================================================
  SLIDES.push({
    ch: 4, ref: 'اسلاید ۳۹',
    title: 'صفحه‌ی S شکل را خودتان بسازید',
    sub: 'سه پیچ، یک سطح',
    legend: logiLegend,
    panel: () => `
      ${S.idea('🔧', 'با سه پیچ سطح را <b>کج و تیز</b> کنید: روی صورتی‌ها بالا، روی سبزها پایین.')}
      ${S.tiles([{ e: '⬜', b: 'خط سفید', t: 'فاصله تا جواب' }, { e: '🟨', b: 'خط زرد', t: 'تشخیص اشتباه', c: '#fbbf24' }])}
      ${S.slider('lgT0', 'θ₀ (بالا/پایین)', -200, 50, 0.05, 0)}
      ${S.slider('lgT1', 'θ₁ (وزن سن)', -1, 3, 0.01, 0)}
      ${S.slider('lgT2', 'θ₂ (وزن اندازه)', -1, 4, 0.01, 0)}
      <div class="controls">
        <button class="btn" id="lgZero">↺ شروع (همه صفر)</button>
        <button class="btn" id="lgSoft">نیمه‌راه (ملایم)</button>
        <button class="btn primary" id="lgSol">⭐ جواب نهایی اسلاید</button>
      </div>
      <div class="kpis">${S.kpi('امتیاز مدل J (هرچه به ۰ نزدیک‌تر، بهتر)', '', { id: 'lgJ', ac: true, big: true })}${S.kpi('تشخیص درست', '', { id: 'lgAcc', big: true })}</div>
      ${S.hint('سطح نهایی مثل یک <b>پله</b> است: گروه‌ها با یک خط جدا می‌شوند، پس مدل قاطع می‌شود.')}
      ${S.more(`<div id="lgTbl"></div>
        <div class="formula sm">\\(\\theta_0=-136.95,\\quad\\theta_1=1.1,\\quad\\theta_2=2.2\\)</div>
        <p style="font-size:.92em">در برنامه‌ی تمرین، \\(-J\\) با تابع آماده‌ی <span class="m">fminunc</span> کمینه شده است — که همان بیشینه کردن \\(J\\) است.</p>`, 'جدول احتمال هر بیمار و جواب اسلاید ۳۹ (اختیاری)')}
    `,
    scene() {
      const rig = logiRig();
      let P = null;
      const st = { th: [0, 0, 0] };
      function upd(fromSlider) {
        rig.set(st.th);
        if (!P) return;
        ['lgT0', 'lgT1', 'lgT2'].forEach((id, k) => {
          if (!fromSlider) S.$(P, '#' + id).value = st.th[k];
          S.$(P, '#' + id + '-o').textContent = st.th[k].toFixed(k ? 2 : 2);
        });
        const J = L.J(st.th);
        S.$(P, '#lgJ').innerHTML = `<span dir="ltr">${J.toFixed(3)}</span>`;
        const hs = F.age.map((a, i) => L.h(st.th, a, F.size[i]));
        const ok = hs.filter((h, i) => (h >= 0.5 ? 1 : 0) === F.y[i]).length;
        const acc = S.$(P, '#lgAcc');
        acc.textContent = `${fa(ok)} از ${fa(F.m)}`;
        acc.style.color = ok >= 7 ? 'var(--green)' : ok >= 5 ? 'var(--amber)' : 'var(--red)';
        S.$(P, '#lgTbl').innerHTML = S.tbl(['بیمار', 'θᵀx', 'h(x)', 'تشخیص', 'واقعی'], hs.map((h, i) => {
          const z = st.th[0] + st.th[1] * F.age[i] + st.th[2] * F.size[i];
          const wrong = (h >= 0.5 ? 1 : 0) !== F.y[i];
          return [fa(i + 1) + (wrong ? ' ❌' : ''), `<span class="m">${z.toFixed(2)}</span>`, `<span class="m">${h < 1e-3 || h > 0.999 ? h.toExponential(1) : h.toFixed(3)}</span>`, pill(h >= 0.5 ? 1 : 0), pill(F.y[i])];
        }), { hl: false });
      }
      const goTo = (to, dur = 2.2) => {
        const from = st.th.slice();
        return K.anim(dur, e => { st.th = from.map((v, k) => v + (to[k] - v) * e); upd(); });
      };
      upd();
      return {
        group: rig.group, cam: { p: [7.2, 6.4, 9.6], t: [0, 1.2, 0] }, highlight: rig.highlight,
        bind(p) {
          P = p;
          ['lgT0', 'lgT1', 'lgT2'].forEach((id, k) => (S.$(p, '#' + id).oninput = e => { st.th[k] = +e.target.value; upd(true); }));
          S.$(p, '#lgZero').onclick = () => goTo([0, 0, 0], 1.2);
          S.$(p, '#lgSoft').onclick = () => goTo(L.theta.map(v => v / 10));
          S.$(p, '#lgSol').onclick = () => goTo(L.theta);
          upd();
          K.after(1.4, () => goTo(L.theta.map(v => v / 10), 2.5));
        },
      };
    },
  });

  // =====================================================
  // ۴-۳ مرز جداساز و بیمار جدید
  // =====================================================
  SLIDES.push({
    ch: 4, ref: 'اسلاید ۴۰ و ۴۱',
    title: 'مرز جداساز و تشخیص بیمار جدید',
    sub: 'مرز = ۵۰-۵۰',
    legend: [...classLegend, { c: '#f472b6', t: 'مرز لجستیک θᵀx = 0', line: true }, { c: '#a78bfa', t: 'مرز فیشر (برای مقایسه)', line: true }, { c: C.amber, t: 'بیمار جدید' }],
    panel: () => `
      ${S.idea('⚖️', 'مرز = جایی که مدل می‌گوید <b>۵۰-۵۰</b>.')}
      ${S.tiles([{ e: '🟢', b: 'کف سبز', t: 'احتمال کم', c: '#34d399' }, { e: '🔴', b: 'کف صورتی', t: 'احتمال زیاد', c: '#f472b6' }])}
      ${S.flow([{ e: '🧑', b: '۵۰ ساله', t: 'تومور ۳۰' }, { e: '📍', t: 'عمق ناحیه‌ی سبز' }, { e: '🟢', b: '≈ ۰٪' }])}
      <div class="kpis">${S.kpi('احتمال بدخیم بودن', '≈ ۰٪', { big: true })}${S.kpi('نتیجه', 'خوش‌خیم ✓', { big: true, style: 'color:var(--green)' })}</div>
      ${S.more(`<div class="formula sm">\\(\\theta^Tx=0\\;\\Rightarrow\\;x_2=\\dfrac{136.95-1.1x_1}{2.2}\\)</div>
        <div class="formula sm">\\(\\theta^Tx=-136.95+1.1(50)+2.2(30)=-15.95\\)</div>
        <div class="formula sm">\\(h(x)=\\dfrac{1}{1+e^{15.95}}\\approx 1.2\\times10^{-7}\\approx 0\\)</div>`)}
      <div class="controls">
        <button class="btn on" id="lbFisher">مرز فیشر</button>
        <button class="btn" id="lbSurf">سطح احتمال</button>
      </div>
      <h3>مقایسه‌ی دو روش</h3>
      ${S.tbl(['', 'فیشر', 'لجستیک'], [
        ['خروجی', 'یک امتیاز + یک مرز', 'درصد احتمال'],
        ['بیمار جدید', pill(0), pill(0)],
        ['خطا روی آموزش', 'بیمار ۲', 'بیمار ۲'],
      ], { hl: false })}
      ${S.note('دو روش متفاوت ← مرزهای <b>تقریباً موازی</b> ← جواب یکسان.', 'ok', '🤝')}
    `,
    scene() {
      const rig = logiRig({ floorOpacity: 0.5 });
      const g = rig.group;
      rig.set(L.theta);
      rig.surf.group.visible = false;
      const tmp = new THREE.Color();
      g.add(K.floorField(-4, 4, -3.2, 3.2, 260, (wx, wz) => {
        const p = L.h(L.theta, X.inv(wx), Z.inv(wz));
        probColor(p, tmp);
        return [tmp.r * 255, tmp.g * 255, tmp.b * 255, 70];
      }));
      const clip = K.clipBox(-4, 4, -3.2, 3.2);
      const bl = (f, col, y = 0.06) => {
        const A = W(-20, f(-20), y), B = W(120, f(120), y);
        const l = K.rod(col, 0.035, { emissiveIntensity: 0.9 });
        l.material.clippingPlanes = clip;
        K.setRod(l, A, B);
        return l;
      };
      const logB = bl(a => (136.95 - 1.1 * a) / 2.2, C.pink);
      g.add(logB);
      g.add(K.label('مرز لجستیک', 'big', W(8, (136.95 - 8.8) / 2.2 + 4, 0.4), { color: '#f472b6' }));
      const fisB = new THREE.Group();
      fisB.add(bl(a => (F.slideC - F.slideTheta[0] * a) / F.slideTheta[1], C.violet, 0.07));
      fisB.add(K.label('مرز فیشر', 'big', W(92, (F.slideC - 0.45 * 92) / 0.9 - 4, 0.4), { color: '#a78bfa' }));
      g.add(fisB);
      const np = W(50, 30, 0.22);
      const nb = K.ball(C.amber, 0.22, { emissiveIntensity: 0.8 }); nb.position.copy(np); g.add(nb);
      const ngl = K.glow(C.amber, 1.6, 1); ngl.position.copy(np); g.add(ngl);
      g.add(K.label('بیمار جدید: احتمال بدخیمی ≈ ۰٪ ← خوش‌خیم', 'hero', [np.x, 1.1, np.z], { color: '#fbbf24' }));
      K.tip(nb, '<b>بیمار جدید</b><br>سن ۵۰ ، تومور ۳۰ mm<br>θᵀx = −۱۵٫۹۵<br>h ≈ ۱٫۲×۱۰⁻⁷<br><span style="color:#34d399">خوش‌خیم</span>');
      return {
        group: g, cam: { p: [0.5, 10, 7.5], t: [0, 0, 0] }, highlight: rig.highlight,
        update(dt, t) { ngl.material.opacity = 0.6 + 0.4 * Math.sin(t * 4); },
        bind(p) {
          const fb = S.$(p, '#lbFisher'), sb = S.$(p, '#lbSurf');
          fb.onclick = () => { fisB.visible = !fisB.visible; fb.classList.toggle('on', fisB.visible); };
          sb.onclick = () => {
            rig.surf.group.visible = !rig.surf.group.visible; sb.classList.toggle('on', rig.surf.group.visible);
            if (rig.surf.group.visible) K.flyTo([7, 6.4, 9.6], [0, 1.2, 0]); else K.home();
          };
        },
      };
    },
  });

  // =====================================================
  // جمع‌بندی
  // =====================================================
  SLIDES.push({
    ch: 4, ref: 'جمع‌بندی',
    title: 'چهار روش در یک نگاه',
    sub: 'یک ایده: یادگیری از مثال‌ها',
    panel: () => `
      ${S.tbl(['روش', 'مسئله', 'جواب نمونه‌ی جدید'], [
        [`<b style="color:${CHAPTERS[1].color}">رگرسیون خطی</b>`, '🏠 قیمت خانه', '≈ ۴۵۶ میلیون'],
        [`<b style="color:${CHAPTERS[2].color}">کمترین مربعات</b>`, '🍽️ رتبه‌ی رستوران', 'ضعیف'],
        [`<b style="color:${CHAPTERS[3].color}">فیشر</b>`, '🔦 نوع تومور', 'خوش‌خیم'],
        [`<b style="color:${CHAPTERS[4].color}">لجستیک</b>`, '🎚️ احتمال بدخیمی', '≈ ۰٪ ← خوش‌خیم'],
      ], { hl: false })}
      <h3>آنچه یاد گرفتیم</h3>
      ${S.tiles([
        { e: '🔧', b: 'تنظیم پیچ‌ها', t: 'کمترین اشتباه' },
        { e: '⚖️', b: 'هم‌مقیاس کن', t: 'قبل از شروع' },
        { e: '👣', b: 'اندازه‌ی قدم', t: 'نه کم، نه زیاد' },
        { e: '🗳️', b: 'چند دسته', t: 'بیشترین امتیاز' },
        { e: '🔦', b: 'فیشر', t: 'بهترین جهت' },
        { e: '🎚️', b: 'لجستیک', t: 'درصد احتمال' },
        { e: '📚', b: 'بیش‌برازش', t: 'حفظ ≠ یادگیری', c: '#fb7185' },
      ])}
      <div class="controls"><button class="btn primary" data-go="0">⟲ برگشت به شروع</button></div>
    `,
    scene() {
      const g = new THREE.Group();
      const xs = [-4.8, -1.6, 1.6, 4.8];
      const items = [];
      [1, 2, 3, 4].forEach((ch, k) => {
        const col = new THREE.Color(CHAPTERS[ch].color).getHex();
        const pg = new THREE.Group(); pg.position.set(xs[k], 0, 0); g.add(pg);
        const ped = new THREE.Mesh(K.CYL, new THREE.MeshStandardMaterial({ color: 0x111a36, roughness: 0.6, metalness: 0.3 }));
        ped.scale.set(1.25, 0.18, 1.25); ped.position.y = -0.09; ped.receiveShadow = true; pg.add(ped);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.025, 8, 64), K.mat(col, { emissiveIntensity: 1 }));
        rim.rotation.x = Math.PI / 2; pg.add(rim);
        const obj = new THREE.Group(); obj.position.y = 0.9; pg.add(obj);
        if (k === 0) {
          const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.3, transparent: true, opacity: 0.45, side: THREE.DoubleSide }));
          pl.rotation.set(-Math.PI / 2 + 0.45, 0, 0.2); obj.add(pl);
          for (let i = 0; i < 9; i++) { const b = K.ball(0x67e8f9, 0.07); const x = (i % 3 - 1) * 0.55, z = (Math.floor(i / 3) - 1) * 0.55; b.position.set(x, -z * 0.45 + x * 0.2 + (Math.sin(i * 7) * 0.18), z); obj.add(b); }
        } else if (k === 1) {
          [C.red, C.amber, C.green].forEach((c, j) => {
            const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.35, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false }));
            pl.rotation.set(-Math.PI / 2 + (j - 1) * 0.55, (j - 1) * 0.4, 0); obj.add(pl);
          });
        } else if (k === 2) {
          const r = K.rod(0xffffff, 0.025); K.setRod(r, [-0.9, -0.5, 0.4], [0.9, 0.6, -0.4]); obj.add(r);
          for (let i = 0; i < 6; i++) {
            const t = -0.8 + i * 0.32, cl = i < 3 ? C.green : C.rose;
            const on = new V3(-0.9, -0.5, 0.4).lerp(new V3(0.9, 0.6, -0.4), (t + 0.9) / 1.8);
            const off = on.clone().add(new V3(0.25 * Math.sin(i * 3), -0.35 + 0.15 * (i % 2), 0.3));
            const b = K.ball(cl, 0.08); b.position.copy(off); obj.add(b);
            const bd = K.ball(cl, 0.045); bd.position.copy(on); obj.add(bd);
            obj.add(K.segs([off.x, off.y, off.z, on.x, on.y, on.z], 0xcbd5e1, 0.5));
          }
        } else {
          const s = K.surface({ x: [-0.9, 0.9], z: [-0.9, 0.9], nx: 30, nz: 30, gridEvery: 5, opacity: 0.7, lineColor: 0xffffff, lineOpacity: 0.3,
            fn: (x, z) => 1.3 * L.sig(5 * (x - 0.3 * z)) - 0.6, colorFn: (y, x, z, out) => probColor((y + 0.6) / 1.3, out) });
          obj.add(s.group);
        }
        pg.add(K.label(`${fa(ch)} · ${CHAPTERS[ch].short}`, 'big click', [0, 2.2, 0], { color: CHAPTERS[ch].color, onClick: () => goSlide(S.first(ch)) }));
        const gl = K.glow(col, 3, 0.35); gl.position.y = 0.9; pg.add(gl);
        items.push(obj);
      });
      return {
        group: g, cam: { p: [0, 4.2, 11], t: [0, 0.9, 0] },
        update(dt, t) { items.forEach((o, k) => { o.rotation.y = t * 0.5 + k; o.position.y = 0.9 + Math.sin(t * 1.4 + k) * 0.12; }); },
      };
    },
  });
})();
