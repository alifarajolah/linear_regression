/* ============================================================
   ml.js — داده‌های اسلایدها و همه‌ی محاسبات (به‌صورت زنده)
   ============================================================ */
(function () {
  'use strict';

  // ---------- ابزار جبر خطی ساده ----------
  const mean = a => a.reduce((s, v) => s + v, 0) / a.length;
  const std = a => { const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1)); };
  const T = A => A[0].map((_, j) => A.map(r => r[j]));
  const mul = (A, B) => A.map(r => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0)));
  // حل دستگاه A·X = B (B می‌تواند ماتریس باشد) با حذف گاوسی
  function solve(A, B) {
    const n = A.length;
    const bm = Array.isArray(B[0]) ? B.map(r => r.slice()) : B.map(v => [v]);
    const M = A.map((r, i) => r.slice().concat(bm[i]));
    const w = M[0].length;
    for (let c = 0; c < n; c++) {
      let p = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      [M[c], M[p]] = [M[p], M[c]];
      for (let r = 0; r < n; r++) {
        if (r === c) continue;
        const f = M[r][c] / M[c][c];
        for (let k = c; k < w; k++) M[r][k] -= f * M[c][k];
      }
    }
    const X = M.map((r, i) => r.slice(n).map(v => v / M[i][i]));
    return Array.isArray(B[0]) ? X : X.map(r => r[0]);
  }
  const inv = A => solve(A, A.map((_, i) => A.map((__, j) => (i === j ? 1 : 0))));

  // =====================================================
  // ۱) رگرسیون خطی — تخمین قیمت خانه
  // =====================================================
  const H = {
    area: [200, 60, 100, 80, 150, 120, 90, 300, 180, 220],
    age: [2, 10, 20, 1, 5, 15, 8, 10, 20, 12],
    price: [800000, 60000, 100000, 240000, 450000, 120000, 180000, 900000, 360000, 440000],
  };
  H.m = H.area.length;
  H.mu1 = mean(H.area); H.s1 = std(H.area);
  H.mu2 = mean(H.age); H.s2 = std(H.age);
  H.n1 = H.area.map(v => (v - H.mu1) / H.s1);
  H.n2 = H.age.map(v => (v - H.mu2) / H.s2);
  H.h = (th, a, b) => th[0] + th[1] * a + th[2] * b;
  H.J = th => {
    let s = 0;
    for (let i = 0; i < H.m; i++) s += (H.h(th, H.n1[i], H.n2[i]) - H.price[i]) ** 2;
    return s / (2 * H.m);
  };
  H.grad = th => {
    const g = [0, 0, 0];
    for (let i = 0; i < H.m; i++) {
      const e = H.h(th, H.n1[i], H.n2[i]) - H.price[i];
      g[0] += e; g[1] += e * H.n1[i]; g[2] += e * H.n2[i];
    }
    return g.map(v => v / H.m);
  };
  H.gd = (alpha, iters) => {
    let th = [0, 0, 0];
    const hist = [{ th: th.slice(), J: H.J(th) }];
    for (let k = 0; k < iters; k++) {
      const g = H.grad(th);
      th = th.map((v, j) => v - alpha * g[j]);
      hist.push({ th: th.slice(), J: H.J(th) });
    }
    return hist;
  };
  // جواب دقیق (معادله‌ی نرمال) برای مقایسه
  H.fit = feats => {
    const A = H.n1.map((a, i) => feats.map(f => f(a, H.n2[i])));
    const At = T(A);
    const th = solve(mul(At, A), At.map(r => r.reduce((s, v, i) => s + v * H.price[i], 0)));
    let J = 0;
    for (let i = 0; i < H.m; i++) J += (feats.reduce((s, f, k) => s + th[k] * f(H.n1[i], H.n2[i]), 0) - H.price[i]) ** 2;
    return { th, J: J / (2 * H.m) };
  };
  H.normal = H.fit([() => 1, a => a, (a, b) => b]).th;
  // مقادیر اسلاید ۱۵ (برای مقایسه)
  H.slideCheckpoints = [
    { k: 1, J: 86023388392 }, { k: 2, J: 70777809060 }, { k: 3, J: 58321000000 },
    { k: 10, J: 16148000000 }, { k: 30, J: 2659200000 }, { k: 40, J: 2434200000 },
    { k: 50, J: 2402300000 }, { k: 60, J: 2397700000 },
  ];
  H.final = [364344.1, 261247.49, -110374.97]; // اسلاید ۱۶
  H.newHouse = { area: 170, age: 9 };

  // =====================================================
  // ۲) رده‌بندی کمترین مربعات — رتبه‌ی رستوران
  // (ردیف سوم مطابق ماتریس X و نمودار اسلایدها: 0.9، 0.5، رتبه ۳)
  // =====================================================
  const R = {
    x1: [0.1, 0.5, 0.9, 0.7, 0.3, 0.8, 0.2],
    x2: [0.8, 0.7, 0.5, 0.7, 0.9, 0.9, 0.2],
    y: [1, 2, 3, 3, 2, 3, 1],
    names: ['ضعیف', 'متوسط', 'عالی'],
  };
  R.m = R.x1.length;
  R.X = R.x1.map((a, i) => [1, a, R.x2[i]]);
  R.Y = R.y.map(c => [0, 1, 2].map(k => (k === c - 1 ? 1 : 0)));
  R.XtX = mul(T(R.X), R.X);
  R.XtY = mul(T(R.X), R.Y);
  R.theta = solve(R.XtX, R.XtY); // 3×3 : سطر = ضریب (x0,x1,x2) ، ستون = کلاس
  R.predict = (a, b) => [0, 1, 2].map(k => R.theta[0][k] + R.theta[1][k] * a + R.theta[2][k] * b);
  R.argmax = v => v.indexOf(Math.max(...v));
  R.XTheta = mul(R.X, R.theta);
  R.resid = R.XTheta.map((r, i) => r.map((v, k) => v - R.Y[i][k]));
  R.RtR = mul(T(R.resid), R.resid);
  R.E = 0.5 * (R.RtR[0][0] + R.RtR[1][1] + R.RtR[2][2]);
  R.pred = R.XTheta.map(r => R.argmax(r) + 1);
  R.test = { x1: 0.3, x2: 0.5 };

  // =====================================================
  // ۳) فیشر — تشخیص تومور
  // =====================================================
  const F = {
    age: [15, 65, 30, 90, 44, 20, 50, 36],
    size: [20, 30, 50, 20, 35, 70, 40, 25],
    y: [0, 0, 1, 1, 0, 1, 1, 0],
  };
  F.m = F.age.length;
  F.idx0 = F.y.map((v, i) => (v === 0 ? i : -1)).filter(i => i >= 0);
  F.idx1 = F.y.map((v, i) => (v === 1 ? i : -1)).filter(i => i >= 0);
  const cm = idx => [mean(idx.map(i => F.age[i])), mean(idx.map(i => F.size[i]))];
  F.m1 = cm(F.idx0); F.m2 = cm(F.idx1);
  const scat = (idx, mu) => {
    const S = [[0, 0], [0, 0]];
    idx.forEach(i => {
      const d = [F.age[i] - mu[0], F.size[i] - mu[1]];
      S[0][0] += d[0] * d[0]; S[0][1] += d[0] * d[1]; S[1][0] += d[1] * d[0]; S[1][1] += d[1] * d[1];
    });
    return S;
  };
  F.S1 = scat(F.idx0, F.m1);
  F.S2 = scat(F.idx1, F.m2);
  F.Sw = [[F.S1[0][0] + F.S2[0][0], F.S1[0][1] + F.S2[0][1]], [F.S1[1][0] + F.S2[1][0], F.S1[1][1] + F.S2[1][1]]];
  F.SwInv = inv(F.Sw);
  F.d = [F.m2[0] - F.m1[0], F.m2[1] - F.m1[1]];
  F.w = [F.SwInv[0][0] * F.d[0] + F.SwInv[0][1] * F.d[1], F.SwInv[1][0] * F.d[0] + F.SwInv[1][1] * F.d[1]];
  const nw = Math.hypot(F.w[0], F.w[1]);
  F.u = [F.w[0] / nw, F.w[1] / nw];
  F.optAngle = Math.atan2(F.u[1], F.u[0]) * 180 / Math.PI;
  F.ratio = deg => {
    const a = deg * Math.PI / 180, u = [Math.cos(a), Math.sin(a)];
    const sb = (u[0] * F.d[0] + u[1] * F.d[1]) ** 2;
    const sw = u[0] * (F.Sw[0][0] * u[0] + F.Sw[0][1] * u[1]) + u[1] * (F.Sw[1][0] * u[0] + F.Sw[1][1] * u[1]);
    return sb / sw;
  };
  F.slideTheta = [0.45, 0.9];
  F.mid = [(F.m1[0] + F.m2[0]) / 2, (F.m1[1] + F.m2[1]) / 2];
  F.slideC = F.slideTheta[0] * F.mid[0] + F.slideTheta[1] * F.mid[1]; // 52.31
  F.newP = [50, 30];
  F.slideNewH = F.slideTheta[0] * F.newP[0] + F.slideTheta[1] * F.newP[1]; // 49.5
  F.exactC = F.u[0] * F.mid[0] + F.u[1] * F.mid[1];
  F.exactNewH = F.u[0] * F.newP[0] + F.u[1] * F.newP[1];

  // =====================================================
  // ۴) رگرسیون لجستیک — همان داده‌ی تومور
  // =====================================================
  const L = { theta: [-136.95, 1.1, 2.2] };
  L.sig = z => 1 / (1 + Math.exp(-z));
  L.h = (th, a, s) => L.sig(th[0] + th[1] * a + th[2] * s);
  L.J = th => {
    let s = 0;
    for (let i = 0; i < F.m; i++) {
      const h = Math.min(1 - 1e-15, Math.max(1e-15, L.h(th, F.age[i], F.size[i])));
      s += F.y[i] * Math.log(h) + (1 - F.y[i]) * Math.log(1 - h);
    }
    return s;
  };

  window.ML = { mean, std, T, mul, solve, inv, H, R, F, L };
})();
