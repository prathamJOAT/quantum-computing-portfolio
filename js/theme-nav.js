/**
 * Shared Single-Row Navigation, Dark-First Theme Switcher,
 * Reading Progress Bar, Ambient Particle Backdrop, and KaTeX Auto-Render Init
 */

const NAV_ITEMS = [
  { href: './index.html', label: 'Home' },
  { href: './about.html', label: 'About' },
  { href: './research.html', label: 'Research' },
  { href: './lab.html', label: 'Quantum Lab' },
  { href: './algorithms.html', label: 'Algorithms' },
  { href: './noise.html', label: 'Noise & QEC' },
  { href: './foundations.html', label: 'Foundations' },
  { href: './implementations.html', label: 'Implementations' },
];

const SUN_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`;
const MOON_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
const MENU_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>`;

export function initLayout() {
  initTheme();
  injectBackdrop();
  renderHeader();
  renderFooter();
  initProgressAndParticles();
  initCursorSpotlight();
  initMagneticButtons();
  initScrollStorytelling();
  initSectionSpy();
  initCounters();
  initReveals();
  initKatexWhenReady();
}

function initTheme() {
  const saved = localStorage.getItem('qc_portfolio_theme');
  const theme = saved === 'light' || saved === 'dark' ? saved : 'dark';
  document.documentElement.setAttribute('data-theme', theme);
}

function getTheme() {
  return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
}

function toggleTheme() {
  const next = getTheme() === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('qc_portfolio_theme', next);
  const btn = document.getElementById('theme-toggle-btn');
  if (btn) {
    btn.innerHTML = next === 'dark' ? SUN_SVG : MOON_SVG;
    btn.setAttribute('title', next === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode');
  }
  window.dispatchEvent(new CustomEvent('themechange', { detail: { theme: next } }));
}

function injectBackdrop() {
  if (document.querySelector('.qc-backdrop')) return;
  const grid = document.createElement('div');
  grid.className = 'qc-backdrop';
  grid.setAttribute('aria-hidden', 'true');
  document.body.prepend(grid);

  const canvas = document.createElement('canvas');
  canvas.id = 'qc-particles-bg';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);

  const bar = document.createElement('div');
  bar.className = 'reading-progress';
  bar.id = 'reading-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.prepend(bar);
}

function renderHeader() {
  const mount = document.getElementById('site-header');
  if (!mount) return;
  const currentFile = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
  const dark = getTheme() === 'dark';

  mount.className = 'site-header';
  mount.innerHTML = `
    <a class="skip-link" href="#main-content">Skip to content</a>
    <div class="container nav-bar">
      <a class="brand" href="./index.html">
        <span class="brand-mark">|ψ⟩</span>
        <span class="brand-text">
          <span class="brand-title">Pratham Bhandari</span>
          <span class="brand-sub">Quantum Computing Research</span>
        </span>
      </a>
      <ul class="nav-links" id="primary-nav">
        ${NAV_ITEMS.map((item) => {
          const itemFile = item.href.replace('./', '').toLowerCase();
          const isActive = currentFile === itemFile || (currentFile === '' && itemFile === 'index.html');
          return `<li><a href="${item.href}" class="${isActive ? 'active' : ''}">${item.label}</a></li>`;
        }).join('')}
      </ul>
      <div class="nav-actions">
        <button id="theme-toggle-btn" class="icon-btn" type="button" aria-label="Toggle color theme" title="${dark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}">
          ${dark ? SUN_SVG : MOON_SVG}
        </button>
        <button id="menu-toggle-btn" class="icon-btn menu-toggle" type="button" aria-expanded="false" aria-controls="primary-nav" aria-label="Toggle navigation menu">
          ${MENU_SVG}
        </button>
      </div>
    </div>
  `;

  document.getElementById('theme-toggle-btn')?.addEventListener('click', toggleTheme);
  const menuBtn = document.getElementById('menu-toggle-btn');
  const navList = document.getElementById('primary-nav');
  menuBtn?.addEventListener('click', () => {
    const open = navList.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', String(open));
  });
}

function renderFooter() {
  const mount = document.getElementById('site-footer');
  if (!mount) return;
  mount.className = 'site-footer';
  mount.innerHTML = `
    <div class="container footer-inner">
      <div>
        <strong style="color:var(--text-strong);">Pratham Bhandari</strong> &middot; B.E. EXTC, Thadomal Shahani Engineering College
      </div>
      <div class="mono" style="display:flex;flex-wrap:wrap;gap:0.75rem 1.15rem;font-size:0.76rem;">
        <a href="mailto:prathambhandari108@gmail.com">Email</a>
        <a href="https://github.com/prathamJOAT" target="_blank" rel="noopener noreferrer">GitHub (QC)</a>
        <a href="https://github.com/PrathamB001" target="_blank" rel="noopener noreferrer">GitHub (Eng)</a>
        <a href="https://www.linkedin.com/in/pratham-bhandari-b9b003263/" target="_blank" rel="noopener noreferrer">LinkedIn</a>
        <a href="./research.html">Research</a>
        <a href="./lab.html">Quantum Lab</a>
      </div>
    </div>
  `;
}

function initProgressAndParticles() {
  const bar = document.getElementById('reading-progress');
  let maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  let barRaf = 0;

  const updateProgress = () => {
    barRaf = 0;
    const pct = Math.max(0, Math.min(1, window.scrollY / maxScroll));
    if (bar) bar.style.transform = `scaleX(${pct.toFixed(4)})`;
    const backdropEl = document.querySelector('.qc-backdrop');
    if (backdropEl) backdropEl.style.setProperty('--scroll-p', pct.toFixed(4));
  };

  window.addEventListener('scroll', () => {
    if (!barRaf) barRaf = requestAnimationFrame(updateProgress);
  }, { passive: true });
  window.addEventListener('resize', () => {
    maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    if (!barRaf) barRaf = requestAnimationFrame(updateProgress);
  }, { passive: true });
  updateProgress();

  const canvas = document.getElementById('qc-particles-bg');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w = 0;
  let h = 0;
  let particles = [];
  let rafId = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.min(24, Math.max(12, Math.floor((w * h) / 68000)));
    particles = Array.from({ length: count }, (_, i) => ({
      x: ((i * 197) % 997) / 997 * w,
      y: ((i * 313) % 991) / 991 * h,
      r: 1 + (i % 3) * 0.4,
      vx: (((i % 5) - 2) * 0.06) || 0.04,
      vy: ((((i + 2) % 5) - 2) * 0.05) || -0.03,
      violet: i % 4 === 0,
    }));
  }

  function drawFrame() {
    rafId = 0;
    if (document.hidden) return;
    ctx.clearRect(0, 0, w, h);
    const dark = getTheme() === 'dark';

    // Two batched fill passes (cyan group + violet group) instead of 24 separate draw calls
    ctx.fillStyle = dark ? 'rgba(81, 214, 246, 0.22)' : 'rgba(2, 132, 199, 0.14)';
    ctx.beginPath();
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (!reduceMotion) {
        p.x = (p.x + p.vx + w) % w;
        p.y = (p.y + p.vy + h) % h;
      }
      if (!p.violet) {
        ctx.moveTo(p.x + p.r, p.y);
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      }
    }
    ctx.fill();

    ctx.fillStyle = dark ? 'rgba(155, 140, 255, 0.24)' : 'rgba(109, 40, 217, 0.14)';
    ctx.beginPath();
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (p.violet) {
        ctx.moveTo(p.x + p.r, p.y);
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      }
    }
    ctx.fill();

    if (!reduceMotion) rafId = requestAnimationFrame(drawFrame);
  }

  resize();
  drawFrame();
  window.addEventListener('resize', () => {
    resize();
    if (reduceMotion) drawFrame();
  }, { passive: true });
  window.addEventListener('themechange', () => {
    if (reduceMotion) drawFrame();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !reduceMotion && !rafId) drawFrame();
  });
}

function initReveals() {
  const els = document.querySelectorAll('.reveal, .reveal-scale');
  if (!els.length) return;
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion || typeof IntersectionObserver !== 'function') {
    els.forEach((el) => el.classList.add('visible'));
    return;
  }

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.02, rootMargin: '0px 0px 40px 0px' });

  els.forEach((el) => {
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight) {
      el.classList.add('visible');
    } else {
      io.observe(el);
    }
  });
}

function initCursorSpotlight() {
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion) return;

  const backdrop = document.querySelector('.qc-backdrop');
  let pRaf = 0;
  let lastNx = 0;
  let lastNy = 0;

  if (backdrop) {
    window.addEventListener('pointermove', (e) => {
      lastNx = (e.clientX / (window.innerWidth || 1)) * 2 - 1;
      lastNy = (e.clientY / (window.innerHeight || 1)) * 2 - 1;
      if (!pRaf) {
        pRaf = requestAnimationFrame(() => {
          pRaf = 0;
          backdrop.style.setProperty('--mx', lastNx.toFixed(3));
          backdrop.style.setProperty('--my', lastNy.toFixed(3));
        });
      }
    }, { passive: true });
  }

  document.querySelectorAll('.spotlight-surface').forEach((el) => {
    let sRaf = 0;
    let sx = 0;
    let sy = 0;
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      sx = e.clientX - r.left;
      sy = e.clientY - r.top;
      if (!sRaf) {
        sRaf = requestAnimationFrame(() => {
          sRaf = 0;
          el.style.setProperty('--spot-x', `${sx}px`);
          el.style.setProperty('--spot-y', `${sy}px`);
        });
      }
    }, { passive: true });
  });
}

function initScrollStorytelling() {
  const rail = document.getElementById('story-rail');
  const fill = document.getElementById('journey-line-fill');
  if (!rail || !fill) return;

  const steps = Array.from(rail.querySelectorAll('.story-step'));
  const activeNumEl = document.getElementById('story-active-num');
  const activeTitleEl = document.getElementById('story-active-title');
  const activeMetricEl = document.getElementById('story-active-metric');
  let sRaf = 0;
  let lastActiveIdx = -1;

  function updateStory() {
    sRaf = 0;
    const rect = rail.getBoundingClientRect();
    const viewMid = window.innerHeight * 0.45;
    const raw = (viewMid - rect.top) / Math.max(1, rect.height);
    const scaleY = Math.max(0, Math.min(1, raw));

    let bestIdx = 0;
    let bestDist = Infinity;
    for (let idx = 0; idx < steps.length; idx++) {
      const sr = steps[idx].getBoundingClientRect();
      const center = sr.top + sr.height * 0.35;
      const dist = Math.abs(center - viewMid);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = idx;
      }
    }

    // Write phase after all DOM reads (pure GPU transform + rare active-step swap)
    fill.style.transform = `scaleY(${scaleY.toFixed(4)})`;

    if (bestIdx !== lastActiveIdx) {
      lastActiveIdx = bestIdx;
      steps.forEach((s, i) => s.classList.toggle('is-active', i === bestIdx));
      const cur = steps[bestIdx];
      if (cur && activeNumEl && activeTitleEl && activeMetricEl) {
        activeNumEl.textContent = cur.dataset.stepNum || `0${bestIdx + 1}`;
        activeTitleEl.textContent = cur.dataset.stepTitle || '';
        activeMetricEl.textContent = cur.dataset.stepMetric || '';
      }
      window.dispatchEvent(new CustomEvent('storystepchange', { detail: { index: bestIdx } }));
    }
  }

  const scheduleStory = () => {
    if (!sRaf) sRaf = requestAnimationFrame(updateStory);
  };

  window.addEventListener('scroll', scheduleStory, { passive: true });
  window.addEventListener('resize', scheduleStory, { passive: true });
  updateStory();
}

function initCounters() {
  const els = document.querySelectorAll('[data-count-to]');
  if (!els.length) return;
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function animateCounter(el) {
    const target = Number(el.dataset.countTo);
    const decimals = Number(el.dataset.decimals || 0);
    const suffix = el.dataset.suffix || '';
    if (reduceMotion) {
      el.textContent = `${target.toFixed(decimals)}${suffix}`;
      return;
    }
    const start = performance.now();
    const dur = 750;
    function frame(now) {
      const p = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = `${(target * eased).toFixed(decimals)}${suffix}`;
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  if (typeof IntersectionObserver !== 'function') {
    els.forEach(animateCounter);
    return;
  }

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        animateCounter(entry.target);
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.25 });

  els.forEach((el) => io.observe(el));
}

function initMagneticButtons() {
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
  if (reduceMotion || !finePointer) return;

  document.querySelectorAll('.btn-magnetic').forEach((btn) => {
    let mRaf = 0;
    let dx = 0;
    let dy = 0;
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      dx = ((e.clientX - r.left) / r.width - 0.5) * 8;
      dy = ((e.clientY - r.top) / r.height - 0.5) * 6;
      if (!mRaf) {
        mRaf = requestAnimationFrame(() => {
          mRaf = 0;
          btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
        });
      }
    }, { passive: true });
    btn.addEventListener('pointerleave', () => {
      if (mRaf) { cancelAnimationFrame(mRaf); mRaf = 0; }
      btn.style.transform = '';
    });
  });
}

function initSectionSpy() {
  const railLinks = Array.from(document.querySelectorAll('.research-nav-links a[href^="#"]'));
  if (!railLinks.length) return;
  const targets = railLinks.map((a) => ({ link: a, el: document.querySelector(a.getAttribute('href')) })).filter((t) => t.el);
  if (!targets.length) return;

  let spyRaf = 0;
  function checkSpy() {
    spyRaf = 0;
    const mid = window.innerHeight * 0.35;
    let best = targets[0];
    let bestDist = Infinity;
    for (const t of targets) {
      const top = Math.abs(t.el.getBoundingClientRect().top - mid);
      if (top < bestDist) { bestDist = top; best = t; }
    }
    railLinks.forEach((l) => l.classList.toggle('active', l === best.link));
  }
  window.addEventListener('scroll', () => {
    if (!spyRaf) spyRaf = requestAnimationFrame(checkSpy);
  }, { passive: true });
  checkSpy();
}

export function renderMath(el = document.body) {
  if (typeof window.renderMathInElement === 'function') {
    window.renderMathInElement(el, {
      delimiters: [
        { left: '$$', right: '$$', display: true },
        { left: '\\[', right: '\\]', display: true },
        { left: '$', right: '$', display: false },
        { left: '\\(', right: '\\)', display: false },
      ],
      throwOnError: false,
    });
  }
}

function initKatexWhenReady() {
  const run = () => renderMath(document.body);
  if (document.readyState === 'complete') {
    run();
  } else {
    window.addEventListener('load', run, { once: true });
  }
}
