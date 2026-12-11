/* ============================================================
   main.js — ناوبری بین اسلایدها
   ============================================================ */
(function () {
  'use strict';
  const SL = window.SLIDES, CH = window.CHAPTERS;
  const panel = document.getElementById('panel');
  const dotsEl = document.getElementById('dots');
  const chapEl = document.getElementById('chapters');
  const counter = document.getElementById('counter');
  const prog = document.getElementById('progress');
  const prevBtn = document.getElementById('prevBtn'), nextBtn = document.getElementById('nextBtn');
  let cur = -1;

  // سربرگ فصل‌ها
  CH.forEach((c, ci) => {
    const b = document.createElement('button');
    b.className = 'chap';
    b.style.setProperty('--cc', c.color);
    b.innerHTML = `<i></i>${c.short}<span class="full">${c.full ? ' — ' + c.full : ''}</span>`;
    b.onclick = () => go(SL.findIndex(s => s.ch === ci));
    chapEl.appendChild(b);
  });
  // نقطه‌های پایین صفحه
  CH.forEach((c, ci) => {
    const g = document.createElement('div');
    g.className = 'dot-group';
    SL.forEach((s, i) => {
      if (s.ch !== ci) return;
      const d = document.createElement('button');
      d.className = 'ndot'; d.title = s.title; d.dataset.i = i;
      d.style.setProperty('--cc', c.color);
      d.onclick = () => go(i);
      g.appendChild(d);
    });
    dotsEl.appendChild(g);
  });

  function renderMath(el) {
    if (window.renderMathInElement) {
      try {
        window.renderMathInElement(el, {
          delimiters: [{ left: '\\[', right: '\\]', display: true }, { left: '\\(', right: '\\)', display: false }],
          throwOnError: false,
        });
      } catch (e) { console.warn(e); }
    }
  }
  window.renderMath = renderMath;

  function go(i) {
    i = Math.max(0, Math.min(SL.length - 1, i));
    if (i === cur) return;
    cur = i;
    const s = SL[i], c = CH[s.ch];
    document.documentElement.style.setProperty('--accent', c.color);

    K.clearWorld();
    panel.innerHTML = `<div class="slide-enter">
      <div class="s-head">
        <span class="badge">${c.short}${s.ref ? ` <span class="ref">· ${s.ref}</span>` : ''}</span>
        <h2>${s.title}</h2>
        ${s.sub ? `<p>${s.sub}</p>` : ''}
      </div>
      ${s.panel()}
    </div>`;
    panel.scrollTop = 0;
    renderMath(panel);

    let w;
    try { w = s.scene(); } catch (e) { console.error(e); w = { group: new K.THREE.Group() }; }
    K.setWorld(w);
    K.legend(s.legend || w.legend);
    try { w.bind && w.bind(panel); } catch (e) { console.error(e); }

    // هایلایت ردیف جدول ↔ نقطه‌ی سه‌بعدی
    panel.querySelectorAll('[data-hl]').forEach(el => {
      const k = +el.dataset.hl;
      el.addEventListener('mouseenter', () => w.highlight && w.highlight(k, true));
      el.addEventListener('mouseleave', () => w.highlight && w.highlight(k, false));
    });
    panel.querySelectorAll('[data-go]').forEach(el => el.addEventListener('click', () => go(+el.dataset.go)));

    // وضعیت ناوبری
    [...chapEl.children].forEach((b, ci) => b.classList.toggle('active', ci === s.ch));
    dotsEl.querySelectorAll('.ndot').forEach(d => {
      const k = +d.dataset.i;
      d.classList.toggle('active', k === i);
      d.classList.toggle('done', k < i);
    });
    counter.textContent = `${K.fa(i + 1)} / ${K.fa(SL.length)}`;
    prog.style.width = ((i + 1) / SL.length) * 100 + '%';
    prevBtn.disabled = i === 0;
    nextBtn.disabled = i === SL.length - 1;
    history.replaceState(null, '', '#' + (i + 1));
  }
  window.goSlide = go;

  prevBtn.onclick = () => go(cur - 1);
  nextBtn.onclick = () => go(cur + 1);

  // ابزارهای نما
  const rotBtn = document.getElementById('viewRotate');
  document.getElementById('viewReset').onclick = () => K.home();
  document.getElementById('viewTop').onclick = () => K.topView();
  rotBtn.onclick = () => { K.controls.autoRotate = !K.controls.autoRotate; rotBtn.classList.toggle('on', K.controls.autoRotate); };
  document.getElementById('fullBtn').onclick = toggleFull;
  function toggleFull() {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
    else document.exitFullscreen && document.exitFullscreen();
  }
  // اندازه‌ی متن
  let fs = 15.5;
  try { fs = parseFloat(localStorage.getItem('ml3d-fs')) || 15.5; } catch (e) { }
  const applyFs = () => { document.documentElement.style.setProperty('--fs', fs + 'px'); try { localStorage.setItem('ml3d-fs', fs); } catch (e) { } };
  applyFs();
  document.getElementById('fontUp').onclick = () => { fs = Math.min(22, fs + 1); applyFs(); };
  document.getElementById('fontDown').onclick = () => { fs = Math.max(12, fs - 1); applyFs(); };

  // صفحه‌کلید (در راست‌به‌چپ، «بعدی» به سمت چپ است)
  document.addEventListener('keydown', e => {
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'select' || tag === 'textarea') return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    if (k === 'ArrowLeft' || k === 'PageDown' || k === ' ') { e.preventDefault(); go(cur + 1); }
    else if (k === 'ArrowRight' || k === 'PageUp') { e.preventDefault(); go(cur - 1); }
    else if (k === 'Home') go(0);
    else if (k === 'End') go(SL.length - 1);
    else if (k === 'r' || k === 'R') K.home();
    else if (k === 't' || k === 'T') K.topView();
    else if (k === 'o' || k === 'O') rotBtn.click();
    else if (k === 'f' || k === 'F') toggleFull();
  });

  // موج کلیک روی دکمه‌ها
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest && e.target.closest('.btn, .nav-btn, .icon-btn, .seg button, .chap');
    if (!b || b.disabled) return;
    const r = b.getBoundingClientRect();
    const s = document.createElement('span');
    s.className = 'ripple';
    s.style.left = e.clientX - r.left + 'px';
    s.style.top = e.clientY - r.top + 'px';
    b.appendChild(s);
    setTimeout(() => s.remove(), 650);
  });

  // جهش عدد KPI هنگام تغییر
  const bumpObs = new MutationObserver(ms => {
    const seen = new Set();
    ms.forEach(m => {
      const n = m.target.nodeType === 3 ? m.target.parentElement : m.target;
      const v = n && n.closest && n.closest('.kpi .v');
      if (!v || seen.has(v)) return;
      seen.add(v);
      const now = performance.now();
      if (v._bt && now - v._bt < 500) return;
      v._bt = now;
      v.classList.remove('bump'); void v.offsetWidth; v.classList.add('bump');
    });
  });
  bumpObs.observe(panel, { subtree: true, childList: true, characterData: true });

  // پنهان کردن راهنما بعد از اولین تعامل
  const hint = document.getElementById('hint');
  K.controls.addEventListener('start', () => setTimeout(() => (hint.style.opacity = 0), 2500), { once: true });

  // شروع
  const start = parseInt((location.hash || '').slice(1), 10);
  const boot = () => {
    go(isFinite(start) && start > 0 ? start - 1 : 0);
    document.getElementById('loader').classList.add('hide');
  };
  if (window.renderMathInElement) boot();
  else {
    // منتظر KaTeX بمان (حداکثر ۴ ثانیه)
    let waited = 0;
    const iv = setInterval(() => {
      waited += 100;
      if (window.renderMathInElement || waited > 4000) { clearInterval(iv); boot(); }
    }, 100);
  }
})();
