/* ============================================================
   kit.js — موتور سه‌بعدی و ابزارهای ساخت صحنه
   ============================================================ */
(function () {
  'use strict';
  const { THREE, OrbitControls, CSS2DRenderer, CSS2DObject } = window.__three;
  const V3 = THREE.Vector3;

  // ---------- رنگ‌ها ----------
  const C = {
    cyan: 0x22d3ee, sky: 0x38bdf8, violet: 0xa78bfa, pink: 0xf472b6, amber: 0xfbbf24,
    green: 0x34d399, red: 0xf87171, rose: 0xfb7185, blue: 0x60a5fa, white: 0xe2e8f0,
    slate: 0x94a3b8, grid: 0x334155, orange: 0xfb923c, lime: 0xa3e635,
  };
  const hex = c => '#' + new THREE.Color(c).getHexString();

  // ---------- قالب‌بندی اعداد ----------
  const fa = (n, d = 0, opt = {}) => {
    if (!isFinite(n)) return n > 0 ? '∞' : '−∞';
    return Number(n).toLocaleString('fa-IR', { maximumFractionDigits: d, minimumFractionDigits: opt.fixed ? d : 0 });
  };
  const en = (n, d = 0, opt = {}) => {
    if (!isFinite(n)) return n > 0 ? '∞' : '−∞';
    return Number(n).toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: opt.fixed ? d : 0 });
  };
  const sci = (n, d = 3) => {
    if (n === 0) return '0';
    const e = Math.floor(Math.log10(Math.abs(n)));
    return (n / 10 ** e).toFixed(d) + '×10^' + e;
  };

  // ---------- رندرر و صحنه ----------
  const stageEl = document.getElementById('stage');
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.localClippingEnabled = true;
  stageEl.prepend(renderer.domElement);

  const labelRenderer = new CSS2DRenderer();
  labelRenderer.domElement.className = 'label-layer';
  stageEl.insertBefore(labelRenderer.domElement, renderer.domElement.nextSibling);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x060a1c, 0.016);

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400);
  camera.position.set(9, 7, 12);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.rotateSpeed = 0.8;
  controls.minDistance = 3;
  controls.maxDistance = 45;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.autoRotateSpeed = 1.1;

  // نورها
  scene.add(new THREE.HemisphereLight(0xc7d2fe, 0x0b1020, 0.95));
  scene.add(new THREE.AmbientLight(0xffffff, 0.18));
  const sun = new THREE.DirectionalLight(0xffffff, 1.7);
  sun.position.set(6, 14, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -10; sun.shadow.camera.right = 10;
  sun.shadow.camera.top = 10; sun.shadow.camera.bottom = -10;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 40;
  sun.shadow.radius = 4;
  sun.shadow.bias = -0.0005;
  scene.add(sun);
  const rim = new THREE.PointLight(0x22d3ee, 18, 40, 1.6);
  rim.position.set(-8, 6, -6);
  scene.add(rim);
  const rim2 = new THREE.PointLight(0xf472b6, 12, 40, 1.6);
  rim2.position.set(8, 4, -8);
  scene.add(rim2);

  // میدان ستاره‌ها (ثابت در همه‌ی اسلایدها)
  const stars = (() => {
    const n = 1800, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    const pal = [new THREE.Color(0x93c5fd), new THREE.Color(0xc4b5fd), new THREE.Color(0xf9a8d4), new THREE.Color(0xffffff)];
    for (let i = 0; i < n; i++) {
      const r = 40 + Math.random() * 80, t = Math.random() * Math.PI * 2, p = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(p) * Math.cos(t); pos[i * 3 + 1] = r * Math.cos(p); pos[i * 3 + 2] = r * Math.sin(p) * Math.sin(t);
      const c = pal[i % pal.length]; col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.PointsMaterial({ size: 0.35, vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false, fog: false, sizeAttenuation: true });
    const p = new THREE.Points(g, m);
    scene.add(p);
    return p;
  })();

  // ---------- اندازه ----------
  function resize() {
    const w = stageEl.clientWidth, h = stageEl.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    labelRenderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(stageEl);
  resize();

  // ---------- انیمیشن‌ها ----------
  const ease = {
    linear: t => t,
    out: t => 1 - Math.pow(1 - t, 3),
    inOut: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    back: t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
    elastic: t => (t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI) / 3) + 1),
  };
  let anims = [], gen = 0;
  function anim(dur, fn, e = ease.inOut, delay = 0) {
    const g0 = gen;
    return new Promise(res => {
      // اگر اسلاید عوض شده باشد، ادامه‌ی زنجیره اجرا نمی‌شود
      anims.push({ dur, fn, e, t: -delay, res: () => { if (g0 === gen) res(); } });
    });
  }
  // اجرای یک تابع بعد از چند ثانیه (فقط اگر هنوز همان اسلاید باشد)
  function after(sec, fn) {
    anims.push({ dur: 0.001, fn: (e, s) => { if (s >= 1) fn(); }, e: ease.linear, t: -sec, res: () => { } });
  }
  function stepAnims(dt) {
    if (!anims.length) return;
    const cur = anims, g0 = gen;
    anims = [];
    const keep = [];
    for (const a of cur) {
      if (gen !== g0) return; // اسلاید وسط کار عوض شد
      a.t += dt;
      if (a.t < 0) { keep.push(a); continue; }
      const s = Math.min(1, a.t / a.dur);
      a.fn(a.e(s), s);
      if (s < 1) keep.push(a); else a.res();
    }
    if (gen === g0) anims = keep.concat(anims);
  }

  // ---------- حرکت دوربین ----------
  let camTween = null;
  let homeView = { p: [9, 7, 12], t: [0, 1, 0] };
  function flyTo(p, t, dur = 1.4) {
    camTween = {
      p0: camera.position.clone(), t0: controls.target.clone(),
      p1: new V3(...p), t1: new V3(...t), s: 0, dur,
    };
  }
  controls.addEventListener('start', () => { camTween = null; });
  function setHome(p, t, fly = true) {
    // کمی عقب‌تر، تا کل صحنه در قاب جا شود (در صفحه‌های باریک بیشتر)
    const asp = camera.aspect || 1.4;
    const k = 1.12 * (asp < 1.1 ? 1.25 : 1);
    p = p.map((v, i) => t[i] + (v - t[i]) * k);
    homeView = { p, t };
    if (fly) flyTo(p, t);
  }
  function topView() {
    const t = homeView.t;
    flyTo([t[0], 15, t[2] + 0.001], [t[0], 0, t[2]], 1.2);
  }

  // ---------- برچسب‌ها ----------
  function label(html, cls = '', pos = null, opts = {}) {
    const d = document.createElement('div');
    d.className = 'lbl ' + cls;
    d.innerHTML = html;
    if (opts.color) { d.style.color = opts.color; d.style.borderColor = opts.color; }
    if (opts.onClick) { d.classList.add('click'); d.addEventListener('click', opts.onClick); }
    const o = new CSS2DObject(d);
    if (pos) o.position.copy(pos instanceof V3 ? pos : new V3(...pos));
    if (opts.center) o.center.set(...opts.center);
    return o;
  }

  // نگاشت خطی داده ← دنیای سه‌بعدی
  function lin(d0, d1, w0, w1) {
    const f = v => w0 + ((v - d0) / (d1 - d0)) * (w1 - w0);
    f.inv = w => d0 + ((w - w0) / (w1 - w0)) * (d1 - d0);
    f.d0 = d0; f.d1 = d1; f.w0 = w0; f.w1 = w1;
    return f;
  }

  // ---------- هندسه‌های مشترک ----------
  const SPHERE = new THREE.SphereGeometry(1, 40, 24); SPHERE.userData.shared = true;
  const BOX = new THREE.BoxGeometry(1, 1, 1); BOX.userData.shared = true;
  const CYL = new THREE.CylinderGeometry(1, 1, 1, 24); CYL.userData.shared = true;
  const OCTA = new THREE.OctahedronGeometry(1, 0); OCTA.userData.shared = true;
  const RING = new THREE.RingGeometry(0.75, 1, 48); RING.userData.shared = true;

  const glowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.25, 'rgba(255,255,255,0.55)');
    gr.addColorStop(0.6, 'rgba(255,255,255,0.12)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.userData.shared = true;
    return t;
  })();

  function mat(color, o = {}) {
    return new THREE.MeshStandardMaterial(Object.assign({
      color, emissive: color, emissiveIntensity: 0.28, roughness: 0.32, metalness: 0.15,
    }, o));
  }
  function ball(color, r = 0.14, o = {}) {
    const m = new THREE.Mesh(SPHERE, mat(color, o));
    m.scale.setScalar(r);
    m.castShadow = true;
    m.userData.baseScale = r;
    return m;
  }
  function glow(color, size = 1, opacity = 0.9) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    s.scale.setScalar(size);
    return s;
  }
  // پاره‌خط‌ها
  function segs(arr, color = C.grid, opacity = 1, o = {}) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    const m = o.dashed
      ? new THREE.LineDashedMaterial({ color, transparent: true, opacity, dashSize: o.dash || 0.12, gapSize: o.gap || 0.08, clippingPlanes: o.clip || null, depthWrite: o.depthWrite !== false })
      : new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity, clippingPlanes: o.clip || null, depthWrite: o.depthWrite !== false });
    const l = new THREE.LineSegments(g, m);
    if (o.dashed) l.computeLineDistances();
    return l;
  }
  function setSegs(line, arr) {
    const attr = line.geometry.getAttribute('position');
    if (attr && attr.array.length === arr.length) { attr.array.set(arr); attr.needsUpdate = true; }
    else line.geometry.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    line.geometry.computeBoundingSphere();
    if (line.material.isLineDashedMaterial) line.computeLineDistances();
  }
  // استوانه بین دو نقطه
  function rod(color, r = 0.03, o = {}) {
    const { shadow, material, ...mo } = o;
    const m = new THREE.Mesh(CYL, material || mat(color, Object.assign({ emissiveIntensity: 0.4 }, mo)));
    m.userData.r = r;
    m.castShadow = !!shadow;
    return m;
  }
  const _up = new V3(0, 1, 0);
  function setRod(m, a, b) {
    const A = a instanceof V3 ? a : new V3(...a), B = b instanceof V3 ? b : new V3(...b);
    const d = new V3().subVectors(B, A), L = d.length();
    m.visible = L > 1e-5;
    if (!m.visible) return;
    m.position.copy(A).addScaledVector(d, 0.5);
    m.scale.set(m.userData.r, L, m.userData.r);
    m.quaternion.setFromUnitVectors(_up, d.normalize());
  }
  function arrow(color, r = 0.04, head = 0.16) {
    const g = new THREE.Group();
    const shaft = rod(color, r);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(head * 0.55, head * 1.4, 24), mat(color, { emissiveIntensity: 0.5 }));
    g.add(shaft, cone);
    g.userData.set = (a, b) => {
      const A = a instanceof V3 ? a : new V3(...a), B = b instanceof V3 ? b : new V3(...b);
      const d = new V3().subVectors(B, A), L = d.length(), n = d.clone().normalize();
      const hb = Math.min(head * 1.4, L * 0.5);
      setRod(shaft, A, A.clone().addScaledVector(n, L - hb));
      cone.position.copy(A).addScaledVector(n, L - hb / 2);
      cone.scale.set(1, hb / (head * 1.4), 1);
      cone.quaternion.setFromUnitVectors(_up, n);
    };
    return g;
  }

  // صفحه‌های برش
  const clipY = (min, max) => [new THREE.Plane(new V3(0, 1, 0), -min), new THREE.Plane(new V3(0, -1, 0), max)];
  const clipBox = (X0, X1, Z0, Z1) => [
    new THREE.Plane(new V3(1, 0, 0), -X0), new THREE.Plane(new V3(-1, 0, 0), X1),
    new THREE.Plane(new V3(0, 0, 1), -Z0), new THREE.Plane(new V3(0, 0, -1), Z1),
  ];

  // ---------- محورهای سه‌بعدی ----------
  function axes(o) {
    const g = new THREE.Group();
    const xa = o.x, za = o.z, ya = o.y;
    const X0 = Math.min(xa.map(xa.min), xa.map(xa.max)), X1 = Math.max(xa.map(xa.min), xa.map(xa.max));
    const Z0 = Math.min(za.map(za.min), za.map(za.max)), Z1 = Math.max(za.map(za.min), za.map(za.max));
    const Y0 = ya ? ya.map(ya.min) : 0, Y1 = ya ? ya.map(ya.max) : 0;
    const pad = o.pad ?? 0.25;

    // کف
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(X1 - X0 + pad * 2, Z1 - Z0 + pad * 2),
      new THREE.MeshStandardMaterial({ color: 0x0c1430, roughness: 0.95, metalness: 0, transparent: true, opacity: o.floorOpacity ?? 0.72 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set((X0 + X1) / 2, Y0 - 0.012, (Z0 + Z1) / 2);
    floor.receiveShadow = true;
    floor.renderOrder = -2;
    g.add(floor);
    g.userData.floor = floor;

    // شبکه‌ی کف
    const gp = [];
    xa.ticks.forEach(v => { const w = xa.map(v); gp.push(w, Y0, Z0 - pad, w, Y0, Z1 + pad); });
    za.ticks.forEach(v => { const w = za.map(v); gp.push(X0 - pad, Y0, w, X1 + pad, Y0, w); });
    g.add(segs(gp, 0x3b4a6b, 0.55));
    // قاب کف
    const fr = [X0 - pad, Y0, Z0 - pad, X1 + pad, Y0, Z0 - pad, X1 + pad, Y0, Z0 - pad, X1 + pad, Y0, Z1 + pad,
      X1 + pad, Y0, Z1 + pad, X0 - pad, Y0, Z1 + pad, X0 - pad, Y0, Z1 + pad, X0 - pad, Y0, Z0 - pad];
    g.add(segs(fr, 0x64748b, 0.8));

    // دیوارهای پشتی
    if (ya) {
      const wp = [];
      ya.ticks.forEach(v => {
        const w = ya.map(v);
        wp.push(X0 - pad, w, Z0 - pad, X1 + pad, w, Z0 - pad);
        wp.push(X0 - pad, w, Z0 - pad, X0 - pad, w, Z1 + pad);
      });
      wp.push(X0 - pad, Y0, Z0 - pad, X0 - pad, Y1, Z0 - pad);
      g.add(segs(wp, 0x334155, 0.45));
      // پرده‌ی نیمه‌شفاف دیوار
      const wallM = new THREE.MeshBasicMaterial({ color: 0x1e293b, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false });
      const w1 = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0 + pad * 2, Y1 - Y0), wallM);
      w1.position.set((X0 + X1) / 2, (Y0 + Y1) / 2, Z0 - pad);
      const w2 = new THREE.Mesh(new THREE.PlaneGeometry(Z1 - Z0 + pad * 2, Y1 - Y0), wallM.clone());
      w2.rotation.y = Math.PI / 2;
      w2.position.set(X0 - pad, (Y0 + Y1) / 2, (Z0 + Z1) / 2);
      g.add(w1, w2);
    }

    // پیکان محورها
    const axCol = 0xcbd5e1;
    const ax = arrow(axCol, 0.018, 0.2); ax.userData.set([X0 - pad, Y0, Z1 + pad], [X1 + pad + 0.5, Y0, Z1 + pad]); g.add(ax);
    const az = arrow(axCol, 0.018, 0.2);
    const zDir = za.map(za.max) < za.map(za.min) ? -1 : 1; // جهت افزایش مقدار روی محور z
    if (zDir < 0) az.userData.set([X0 - pad, Y0, Z1 + pad], [X0 - pad, Y0, Z0 - pad - 0.5]);
    else az.userData.set([X0 - pad, Y0, Z0 - pad], [X0 - pad, Y0, Z1 + pad + 0.5]);
    g.add(az);
    if (ya) { const ay = arrow(axCol, 0.018, 0.2); ay.userData.set([X0 - pad, Y0, Z0 - pad], [X0 - pad, Y1 + 0.5, Z0 - pad]); g.add(ay); }

    // اعداد محورها
    const fx = xa.fmt || (v => fa(v)), fz = za.fmt || (v => fa(v));
    xa.ticks.forEach(v => g.add(label(fx(v), 'tick', [xa.map(v), Y0, Z1 + pad + 0.32])));
    za.ticks.forEach(v => g.add(label(fz(v), 'tick', [X0 - pad - 0.38, Y0, za.map(v)])));
    if (ya) {
      const fy = ya.fmt || (v => fa(v));
      ya.ticks.forEach(v => g.add(label(fy(v), 'tick', [X0 - pad - 0.12, ya.map(v), Z0 - pad - 0.3])));
    }
    // عنوان محورها
    if (xa.title) g.add(label(xa.title, 'axis', [(X0 + X1) / 2, Y0, Z1 + pad + 0.95], { color: xa.color }));
    if (za.title) g.add(label(za.title, 'axis', [X0 - pad - 1.25, Y0, (Z0 + Z1) / 2], { color: za.color }));
    if (ya && ya.title) g.add(label(ya.title, 'axis', [X0 - pad, Y1 + 0.85, Z0 - pad], { color: ya.color }));

    g.userData.box = { X0, X1, Y0, Y1, Z0, Z1 };
    return g;
  }

  // ---------- سطح تابع z=f(x,y) ----------
  function surface(o) {
    const nx = o.nx || 24, nz = o.nz || 24;
    const [X0, X1] = o.x, [Z0, Z1] = o.z;
    const n = (nx + 1) * (nz + 1);
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const k = j * (nx + 1) + i;
      pos[k * 3] = X0 + (i / nx) * (X1 - X0);
      pos[k * 3 + 2] = Z0 + (j / nz) * (Z1 - Z0);
    }
    const idx = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    if (o.colorFn) geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setIndex(idx);
    const material = new THREE.MeshStandardMaterial({
      color: o.colorFn ? 0xffffff : o.color, transparent: true, opacity: o.opacity ?? 0.45,
      side: THREE.DoubleSide, depthWrite: false, roughness: 0.45, metalness: 0.1,
      emissive: o.colorFn ? 0x000000 : o.color, emissiveIntensity: o.colorFn ? 0 : 0.18,
      vertexColors: !!o.colorFn, clippingPlanes: o.clip || null,
    });
    const mesh = new THREE.Mesh(geo, material);
    mesh.renderOrder = 1;
    const every = o.gridEvery || Math.max(1, Math.round(nx / 8));
    const lines = segs([], o.lineColor ?? o.color ?? 0xffffff, o.lineOpacity ?? 0.6, { clip: o.clip });
    lines.renderOrder = 2;
    const group = new THREE.Group();
    group.add(mesh, lines);
    const tmpC = new THREE.Color();
    function update(fn) {
      fn = fn || o.fn;
      for (let k = 0; k < n; k++) {
        const y = fn(pos[k * 3], pos[k * 3 + 2]);
        pos[k * 3 + 1] = y;
        if (o.colorFn) { o.colorFn(y, pos[k * 3], pos[k * 3 + 2], tmpC); col[k * 3] = tmpC.r; col[k * 3 + 1] = tmpC.g; col[k * 3 + 2] = tmpC.b; }
      }
      geo.attributes.position.needsUpdate = true;
      if (o.colorFn) geo.attributes.color.needsUpdate = true;
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
      const lp = [];
      const P = k => [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]];
      for (let j = 0; j <= nz; j += every) for (let i = 0; i < nx; i++) {
        const a = j * (nx + 1) + i; lp.push(...P(a), ...P(a + 1));
      }
      for (let i = 0; i <= nx; i += every) for (let j = 0; j < nz; j++) {
        const a = j * (nx + 1) + i; lp.push(...P(a), ...P(a + nx + 1));
      }
      setSegs(lines, lp);
    }
    update();
    return { group, mesh, lines, update, material };
  }

  // ---------- بافت رنگی روی کف ----------
  function floorField(X0, X1, Z0, Z1, res, fn, y = 0.004) {
    const W = res, Hh = Math.max(2, Math.round(res * (Z1 - Z0) / (X1 - X0)));
    const c = document.createElement('canvas'); c.width = W; c.height = Hh;
    const ctx = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(X1 - X0, Z1 - Z0),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set((X0 + X1) / 2, y, (Z0 + Z1) / 2);
    m.renderOrder = -1;
    function paint(f) {
      f = f || fn;
      const img = ctx.createImageData(W, Hh);
      for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) {
        const wx = X0 + ((i + 0.5) / W) * (X1 - X0), wz = Z0 + ((j + 0.5) / Hh) * (Z1 - Z0);
        const [r, g, b, a] = f(wx, wz);
        const k = (j * W + i) * 4;
        img.data[k] = r; img.data[k + 1] = g; img.data[k + 2] = b; img.data[k + 3] = a;
      }
      ctx.putImageData(img, 0, 0);
      tex.needsUpdate = true;
    }
    paint();
    m.userData.paint = paint;
    return m;
  }

  // ---------- نمودار دوبعدی در پنل ----------
  function chart(canvas, o) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const ctx = canvas.getContext('2d');
    let W = 0, Hh = 0;
    const pad = Object.assign({ l: 54, r: 14, t: 14, b: 32 }, o.pad || {});
    function size() {
      const w = canvas.clientWidth || 360, h = o.height || 170;
      canvas.style.height = h + 'px';
      canvas.width = w * dpr; canvas.height = h * dpr;
      W = w; Hh = h;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    size();
    const api = {
      o,
      X: v => pad.l + ((v - o.xr[0]) / (o.xr[1] - o.xr[0])) * (W - pad.l - pad.r),
      Y: v => Hh - pad.b - ((v - o.yr[0]) / (o.yr[1] - o.yr[0])) * (Hh - pad.t - pad.b),
      invX: px => o.xr[0] + ((px - pad.l) / (W - pad.l - pad.r)) * (o.xr[1] - o.xr[0]),
      ctx, get W() { return W; }, get H() { return Hh; }, size,
      clear() {
        ctx.clearRect(0, 0, W, Hh);
        ctx.font = '11px Vazirmatn, sans-serif';
        ctx.strokeStyle = 'rgba(148,163,184,.14)'; ctx.fillStyle = '#64748b'; ctx.lineWidth = 1;
        (o.xticks || []).forEach(v => {
          const x = api.X(v); ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, Hh - pad.b); ctx.stroke();
          ctx.textAlign = 'center'; ctx.fillText((o.xfmt || String)(v), x, Hh - pad.b + 14);
        });
        (o.yticks || []).forEach(v => {
          const y = api.Y(v); ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke();
          ctx.textAlign = 'right'; ctx.fillText((o.yfmt || String)(v), pad.l - 6, y + 4);
        });
        ctx.strokeStyle = 'rgba(203,213,225,.5)';
        ctx.beginPath(); ctx.moveTo(pad.l, pad.t); ctx.lineTo(pad.l, Hh - pad.b); ctx.lineTo(W - pad.r, Hh - pad.b); ctx.stroke();
        ctx.fillStyle = '#94a3b8';
        if (o.xlabel) { ctx.textAlign = 'center'; ctx.fillText(o.xlabel, (pad.l + W - pad.r) / 2, Hh - 4); }
        if (o.ylabel) { ctx.save(); ctx.translate(12, (pad.t + Hh - pad.b) / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.fillText(o.ylabel, 0, 0); ctx.restore(); }
      },
      line(pts, color, w = 2, glowOn = true) {
        if (!pts.length) return;
        ctx.save();
        ctx.beginPath();
        pts.forEach(([x, y], i) => { const px = api.X(x), py = api.Y(y); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
        ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineJoin = 'round';
        if (glowOn) { ctx.shadowColor = color; ctx.shadowBlur = 10; }
        ctx.stroke();
        ctx.restore();
      },
      dot(x, y, color, r = 4, ring = false) {
        ctx.save();
        ctx.beginPath(); ctx.arc(api.X(x), api.Y(y), r, 0, Math.PI * 2);
        if (ring) { ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke(); }
        else { ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 10; ctx.fill(); }
        ctx.restore();
      },
      vline(x, color, dash = [4, 4]) {
        ctx.save(); ctx.setLineDash(dash); ctx.strokeStyle = color; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(api.X(x), pad.t); ctx.lineTo(api.X(x), Hh - pad.b); ctx.stroke(); ctx.restore();
      },
      hline(y, color, dash = [4, 4]) {
        ctx.save(); ctx.setLineDash(dash); ctx.strokeStyle = color; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(pad.l, api.Y(y)); ctx.lineTo(W - pad.r, api.Y(y)); ctx.stroke(); ctx.restore();
      },
      text(s, x, y, color = '#e2e8f0', align = 'center', font = '12px Vazirmatn, sans-serif') {
        ctx.save(); ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(s, api.X(x), api.Y(y)); ctx.restore();
      },
    };
    return api;
  }

  // ---------- راهنمای رنگ‌ها ----------
  const legendEl = document.getElementById('legend');
  function legend(items) {
    if (!items || !items.length) { legendEl.classList.remove('show'); legendEl.innerHTML = ''; return; }
    legendEl.innerHTML = items.map(it =>
      `<div class="row"><span class="sw ${it.line ? 'ln' : ''}" style="background:${typeof it.c === 'number' ? hex(it.c) : it.c};box-shadow:0 0 8px ${typeof it.c === 'number' ? hex(it.c) : it.c}"></span>${it.t}</div>`
    ).join('');
    legendEl.classList.add('show');
  }

  // ---------- راهنمای شناور (tooltip) ----------
  const tipEl = document.getElementById('tooltip');
  let hoverables = [];
  const ray = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  let hovered = null, mouseEvt = null;
  renderer.domElement.addEventListener('pointermove', e => { mouseEvt = e; });
  renderer.domElement.addEventListener('pointerleave', () => { mouseEvt = null; setHover(null); });
  function tip(obj, html) { obj.userData.tip = html; hoverables.push(obj); }
  function setHover(obj, e) {
    if (hovered && hovered !== obj) {
      if (hovered.userData.baseScale) hovered.scale.setScalar(hovered.userData.baseScale);
      if (hovered.userData.onHover) hovered.userData.onHover(false);
    }
    hovered = obj;
    if (!obj) { tipEl.classList.remove('show'); return; }
    if (obj.userData.baseScale) obj.scale.setScalar(obj.userData.baseScale * 1.45);
    if (obj.userData.onHover) obj.userData.onHover(true);
    const h = typeof obj.userData.tip === 'function' ? obj.userData.tip() : obj.userData.tip;
    tipEl.innerHTML = h;
    tipEl.classList.add('show');
    let x = e.clientX + 16, y = e.clientY + 14;
    const r = tipEl.getBoundingClientRect();
    if (x + r.width > innerWidth - 8) x = e.clientX - r.width - 16;
    if (y + r.height > innerHeight - 8) y = e.clientY - r.height - 14;
    tipEl.style.left = x + 'px'; tipEl.style.top = y + 'px';
  }
  function checkHover() {
    if (!mouseEvt || !hoverables.length) return;
    const rect = renderer.domElement.getBoundingClientRect();
    mouse.x = ((mouseEvt.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((mouseEvt.clientY - rect.top) / rect.height) * 2 + 1;
    ray.setFromCamera(mouse, camera);
    const vis = hoverables.filter(o => { let v = true; o.traverseAncestors(a => { if (!a.visible) v = false; }); return v && o.visible; });
    const hit = ray.intersectObjects(vis, false)[0];
    setHover(hit ? hit.object : null, mouseEvt);
  }

  // ---------- مدیریت دنیای هر اسلاید ----------
  let world = null;
  function disposeObj(root) {
    root.traverse(o => {
      if (o.isCSS2DObject && o.element && o.element.parentNode) o.element.parentNode.removeChild(o.element);
      if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose();
      if (o.material) {
        const ms = Array.isArray(o.material) ? o.material : [o.material];
        ms.forEach(m => { if (m.map && !m.map.userData.shared) m.map.dispose(); m.dispose(); });
      }
    });
  }
  // پیش از ساختن دنیای جدید صدا زده می‌شود
  function clearWorld() {
    if (world) {
      world.dispose && world.dispose();
      scene.remove(world.group);
      disposeObj(world.group);
    }
    world = null;
    anims = [];
    gen++;
    hoverables = [];
    setHover(null);
  }
  function setWorld(w) {
    world = w;
    if (!w) return;
    scene.add(w.group);
    // ورود: رشد از کف
    w.group.scale.set(1, 0.001, 1);
    anim(0.9, t => w.group.scale.set(1, Math.max(0.001, t), 1), ease.out);
    if (w.cam) setHome(w.cam.p, w.cam.t);
  }

  // ---------- حلقه‌ی رندر ----------
  const clock = new THREE.Clock();
  let time = 0, frame = 0;
  function loop() {
    requestAnimationFrame(loop);
    frameStep(Math.min(clock.getDelta(), 0.05));
  }
  function frameStep(dt) {
    time += dt;
    stepAnims(dt);
    if (camTween) {
      camTween.s += dt / camTween.dur;
      const s = ease.inOut(Math.min(1, camTween.s));
      camera.position.lerpVectors(camTween.p0, camTween.p1, s);
      controls.target.lerpVectors(camTween.t0, camTween.t1, s);
      if (camTween.s >= 1) camTween = null;
    }
    controls.update();
    stars.rotation.y += dt * 0.006;
    if (world && world.update) world.update(dt, time);
    if ((frame++ & 1) === 0) checkHover();
    renderer.render(scene, camera);
    labelRenderer.render(scene, camera);
  }
  loop();

  window.K = {
    THREE, V3, C, hex, fa, en, sci, ease, anim, after, flyTo, setHome, topView, home: () => flyTo(homeView.p, homeView.t),
    label, lin, ball, glow, segs, setSegs, rod, setRod, arrow, axes, surface, floorField, chart, legend, tip,
    clipY, clipBox, mat, SPHERE, BOX, CYL, OCTA, RING, setWorld, clearWorld, controls, camera, scene, renderer,
    get world() { return world; },
    // برای آزمایش: جلو بردن دستی زمان
    advance(sec, step = 1 / 30) { for (let t = 0; t < sec; t += step) frameStep(step); },
  };
})();
