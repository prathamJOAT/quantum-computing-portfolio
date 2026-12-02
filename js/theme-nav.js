/**
 * Shared Navigation, Light/Dark Theme Persistence, and KaTeX Auto-Render Init
 */

const NAV_ITEMS = [
  { href: './index.html', label: 'Home' },
  { href: './research.html', label: 'Research' },
  { href: './lab.html', label: 'Quantum Lab' },
  { href: './algorithms.html', label: 'Algorithms' },
  { href: './noise.html', label: 'Noise & QEC' },
  { href: './foundations.html', label: 'Foundations' },
  { href: './implementations.html', label: 'Implementations' },
  { href: './about.html', label: 'About' },
];

export function initLayout() {
  initTheme();
  renderHeader();
  renderFooter();
  initKatexWhenReady();
}

function initTheme() {
  const saved = localStorage.getItem('qc_portfolio_theme');
  const preferred = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  const theme = saved || preferred;
  document.documentElement.setAttribute('data-theme', theme);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('qc_portfolio_theme', next);
  const btn = document.getElementById('theme-toggle-btn');
  if (btn) btn.textContent = next === 'dark' ? 'Theme: Dark' : 'Theme: Light';
  window.dispatchEvent(new CustomEvent('themechange', { detail: { theme: next } }));
}

function renderHeader() {
  const mount = document.getElementById('site-header');
  if (!mount) return;
  const currentFile = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
  const currentTheme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'Dark' : 'Light';

  mount.className = 'site-header';
  mount.innerHTML = `
    <a class="skip-link" href="#main-content">Skip to content</a>
    <div class="container nav-bar">
      <a class="brand" href="./index.html">
        <span class="brand-title">Pratham Bhandari</span>
        <span class="brand-sub">Quantum Computing &amp; Engineering</span>
      </a>
      <ul class="nav-links" id="primary-nav">
        ${NAV_ITEMS.map((item) => {
          const itemFile = item.href.replace('./', '').toLowerCase();
          const isActive = currentFile === itemFile || (currentFile === '' && itemFile === 'index.html');
          return `<li><a href="${item.href}" class="${isActive ? 'active' : ''}">${item.label}</a></li>`;
        }).join('')}
      </ul>
      <div class="nav-actions">
        <button id="theme-toggle-btn" class="icon-btn" type="button" aria-label="Toggle color theme">Theme: ${currentTheme}</button>
        <button id="menu-toggle-btn" class="icon-btn menu-toggle" type="button" aria-expanded="false" aria-controls="primary-nav">Menu</button>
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
        <strong>Pratham Bhandari</strong> &middot; B.E. EXTC, Thadomal Shahani Engineering College
      </div>
      <div class="mono">
        <a href="mailto:prathambhandari108@gmail.com">Email</a> &middot;
        <a href="https://github.com/prathamJOAT" target="_blank" rel="noopener noreferrer">GitHub (QC)</a> &middot;
        <a href="https://github.com/PrathamB001" target="_blank" rel="noopener noreferrer">GitHub (Eng)</a> &middot;
        <a href="https://www.linkedin.com/in/pratham-bhandari-b9b003263/" target="_blank" rel="noopener noreferrer">LinkedIn</a> &middot;
        <a href="./research.html">Research</a> &middot;
        <a href="./lab.html">Quantum Lab</a>
      </div>
    </div>
  `;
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

