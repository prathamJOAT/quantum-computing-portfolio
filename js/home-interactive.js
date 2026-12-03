/**
 * Interactive Homepage Scientific Modules (Grounded in quantum-core.js)
 * 1. Hero Interactive Bloch Sandbox (Drag Orbit + |0>,|1>,|+>,|-> + X,Y,Z,H gates + Animated Vector)
 * 2. Interactive 4-Domain Research Explorer (Circuits, Grover Amplification, Bell Collapse, QML Gradient)
 * 3. Explorable EXTC <-> Quantum Mathematical Bridge Workbench
 * 4. Interactive Project Preview Switcher (QuantumBattleships 1-shot Bell / Grover 3-qubit probe)
 */

import {
  GATES,
  createBasisState,
  applySingleQubitGate,
  applyCNOT,
  applyCCX,
  applyKrausChannel,
  depolarizingKraus,
  stateToDensity,
  densityDiagonalProbs,
  measureProbabilities,
  measureSingleQubit,
  sampleShots,
  stateToBloch,
  formatDirac,
  fmtComplex,
} from './quantum-core.js';

import { renderMath } from './theme-nav.js';

const reduceMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ══════════════════════════════════════════════════════════════════════════
   1. HERO INTERACTIVE BLOCH SPHERE + ORBITAL WAVE SANDBOX
   ══════════════════════════════════════════════════════════════════════════ */
export function initHeroBlochSandbox() {
  const canvas = document.getElementById('hero-quantum-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const exprEl = document.getElementById('hero-state-expr');
  const probsEl = document.getElementById('hero-state-probs');
  const badgeEl = document.getElementById('hero-state-badge');
  const traceEl = document.getElementById('hero-gate-trace');
  const bar0 = document.getElementById('hero-bar-0');
  const bar1 = document.getElementById('hero-bar-1');

  let state = applySingleQubitGate(createBasisState(1, '0'), 1, 0, GATES.H); // Start in |+>
  let targetBloch = stateToBloch(state[0], state[1]);
  let dispVec = { x: targetBloch.x, y: targetBloch.y, z: targetBloch.z };
  let startVec = { ...dispVec };
  let animProgress = 1;
  let camYaw = 0.62;
  let camPitch = 0.28;
  let scrollYawOffset = 0;
  let phaseDrift = 0;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let gateTrace = ['|0⟩', 'H'];

  function updateReadouts(label) {
    const b = stateToBloch(state[0], state[1]);
    const thetaDeg = ((b.theta * 180) / Math.PI).toFixed(0);
    const phiDeg = ((b.phi * 180) / Math.PI).toFixed(0);
    if (exprEl) exprEl.textContent = `|ψ⟩ = (${fmtComplex(b.alpha, 2)})|0⟩ + (${fmtComplex(b.beta, 2)})|1⟩`;
    if (probsEl) probsEl.textContent = `P(0)=${(b.p0 * 100).toFixed(1)}% · P(1)=${(b.p1 * 100).toFixed(1)}%`;
    if (badgeEl) badgeEl.textContent = label || `θ=${thetaDeg}° φ=${phiDeg}°`;
    if (traceEl) traceEl.textContent = gateTrace.slice(-6).join(' → ');
    if (bar0) bar0.style.width = `${(b.p0 * 100).toFixed(1)}%`;
    if (bar1) bar1.style.width = `${(b.p1 * 100).toFixed(1)}%`;
  }

  function transitionToNewState(nextState, label) {
    state = nextState;
    startVec = { ...dispVec };
    targetBloch = stateToBloch(state[0], state[1]);
    animProgress = reduceMotion() ? 1 : 0;
    if (reduceMotion()) {
      dispVec = { x: targetBloch.x, y: targetBloch.y, z: targetBloch.z };
    }
    updateReadouts(label);
    if (typeof kickFrame === 'function') kickFrame();
  }

  // Preset state buttons: |0>, |1>, |+>, |->
  document.querySelectorAll('.hero-state-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.hero-state-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const p = btn.dataset.preset;
      let next = createBasisState(1, '0');
      if (p === '1') {
        next = applySingleQubitGate(next, 1, 0, GATES.X);
        gateTrace = ['|1⟩'];
      } else if (p === 'plus') {
        next = applySingleQubitGate(next, 1, 0, GATES.H);
        gateTrace = ['|0⟩', 'H'];
      } else if (p === 'minus') {
        next = applySingleQubitGate(applySingleQubitGate(next, 1, 0, GATES.X), 1, 0, GATES.H);
        gateTrace = ['|1⟩', 'H'];
      } else {
        gateTrace = ['|0⟩'];
      }
      transitionToNewState(next, `Preset ${btn.textContent.trim()}`);
    });
  });

  // Unitary gate buttons: X, Y, Z, H
  document.querySelectorAll('.hero-gate-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.hero-state-btn').forEach((b) => b.classList.remove('active'));
      const g = btn.dataset.gate;
      if (!GATES[g]) return;
      gateTrace.push(g);
      const next = applySingleQubitGate(state, 1, 0, GATES[g]);
      transitionToNewState(next, `Applied ${g}`);
    });
  });

  // Drag-to-orbit camera
  canvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture?.(e.pointerId);
    canvas.style.cursor = 'grabbing';
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    camYaw += (e.clientX - lastX) * 0.012;
    camPitch = Math.max(-1.15, Math.min(1.15, camPitch + (e.clientY - lastY) * 0.012));
    lastX = e.clientX;
    lastY = e.clientY;
    if (reduceMotion() && typeof kickFrame === 'function') kickFrame();
  });
  const endDrag = () => {
    dragging = false;
    canvas.style.cursor = 'grab';
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  function project(x, y, z, cx, cy, R) {
    const yaw = camYaw + scrollYawOffset;
    const cyaw = Math.cos(yaw);
    const syaw = Math.sin(yaw);
    const x1 = x * cyaw - y * syaw;
    const y1 = x * syaw + y * cyaw;
    const cp = Math.cos(camPitch);
    const sp = Math.sin(camPitch);
    const z2 = y1 * sp + z * cp;
    return { sx: cx + x1 * R, sy: cy - z2 * R };
  }

  // Subtle scroll-linked rotation + smooth hero depth transition (GPU rAF only)
  const heroStage = document.querySelector('.hero-scroll-stage');
  let hRaf = 0;
  function updateHeroScroll() {
    hRaf = 0;
    if (reduceMotion()) return;
    const sy = Math.min(window.scrollY, 620);
    const ratio = sy / 620;
    scrollYawOffset = ratio * 1.45;
    if (heroStage) {
      heroStage.style.transform = `translate3d(0, ${(ratio * 14).toFixed(1)}px, 0) scale(${(1 - ratio * 0.045).toFixed(4)})`;
      heroStage.style.opacity = `${Math.max(0.45, 1 - ratio * 0.45).toFixed(3)}`;
    }
  }
  window.addEventListener('scroll', () => {
    if (!hRaf) hRaf = requestAnimationFrame(updateHeroScroll);
  }, { passive: true });

  function drawCircle(pts, color, dashed, cx, cy, R) {
    ctx.save();
    ctx.beginPath();
    if (dashed) ctx.setLineDash([3, 4]);
    pts.forEach((p, idx) => {
      const pr = project(p[0], p[1], p[2], cx, cy, R);
      if (idx === 0) ctx.moveTo(pr.sx, pr.sy);
      else ctx.lineTo(pr.sx, pr.sy);
    });
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  const SPHERE_EQ = [];
  const SPHERE_MX = [];
  const SPHERE_MY = [];
  for (let i = 0; i <= 52; i++) {
    const a = (i / 52) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    SPHERE_EQ.push([c, s, 0]);
    SPHERE_MX.push([c, 0, s]);
    SPHERE_MY.push([0, c, s]);
  }

  let cachedW = canvas.clientWidth || 440;
  const cachedH = 315;
  let canvasVisible = true;
  let rafId = 0;

  function syncCanvasSize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    cachedW = canvas.clientWidth || 440;
    canvas.width = cachedW * dpr;
    canvas.height = cachedH * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  syncCanvasSize();

  function frame() {
    rafId = 0;
    if (!canvasVisible && animProgress >= 1) return;

    if (animProgress < 1) {
      animProgress = Math.min(1, animProgress + 0.06);
      const t = 1 - Math.pow(1 - animProgress, 3);
      let vx = startVec.x + (targetBloch.x - startVec.x) * t;
      let vy = startVec.y + (targetBloch.y - startVec.y) * t;
      let vz = startVec.z + (targetBloch.z - startVec.z) * t;
      const len = Math.hypot(vx, vy, vz);
      if (len > 1e-4) {
        vx /= len;
        vy /= len;
        vz /= len;
      }
      dispVec = { x: vx, y: vy, z: vz };
    }
    if (!reduceMotion()) phaseDrift += 0.015;

    const cssW = cachedW;
    const cssH = cachedH;
    ctx.clearRect(0, 0, cssW, cssH);

    const dark = document.documentElement.getAttribute('data-theme') !== 'light';
    const cyan = dark ? '81, 214, 246' : '2, 132, 199';
    const violet = dark ? '155, 140, 255' : '109, 40, 217';
    const txt = dark ? '#9AADC4' : '#4B5D75';
    const cx = cssW * 0.5;
    const cy = cssH * 0.5;
    const R = Math.min(102, cssW * 0.25);

    // Subtle concentric orbital wave rings coupled to current vector phase
    for (let i = 0; i < 6; i++) {
      const rx = R * 0.78 + i * 14;
      const ry = R * 0.34 + i * 5.6;
      const wobble = Math.sin(phaseDrift * 0.65 + i * 0.45) * 4 + (dispVec.x * 8);
      ctx.beginPath();
      ctx.ellipse(cx + wobble, cy + dispVec.y * 4, rx, ry, -0.2 + dispVec.y * 0.12, 0, Math.PI * 2);
      ctx.strokeStyle = i % 2 === 0
        ? `rgba(${cyan}, ${(0.19 - i * 0.022).toFixed(3)})`
        : `rgba(${violet}, ${(0.17 - i * 0.02).toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Sphere silhouette + subtle radial shading
    const sphereGrad = ctx.createRadialGradient(cx - R * 0.25, cy - R * 0.25, R * 0.1, cx, cy, R);
    sphereGrad.addColorStop(0, `rgba(${cyan}, 0.08)`);
    sphereGrad.addColorStop(1, 'transparent');
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fillStyle = sphereGrad;
    ctx.fill();
    ctx.strokeStyle = `rgba(${cyan}, 0.35)`;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Precomputed Meridians + Equator
    drawCircle(SPHERE_EQ, `rgba(${cyan}, 0.28)`, false, cx, cy, R);
    drawCircle(SPHERE_MX, `rgba(${cyan}, 0.14)`, true, cx, cy, R);
    drawCircle(SPHERE_MY, `rgba(${violet}, 0.14)`, true, cx, cy, R);

    // Axis Labels
    const axes = [
      { p: [0, 0, 1.24], lbl: '|0⟩' },
      { p: [0, 0, -1.24], lbl: '|1⟩' },
      { p: [1.24, 0, 0], lbl: '|+⟩' },
      { p: [-1.24, 0, 0], lbl: '|−⟩' },
    ];
    ctx.font = '10.5px JetBrains Mono, monospace';
    ctx.fillStyle = txt;
    ctx.textAlign = 'center';
    axes.forEach((ax) => {
      const pr = project(ax.p[0], ax.p[1], ax.p[2], cx, cy, R);
      ctx.fillText(ax.lbl, pr.sx, pr.sy + 3);
    });

    // Animated State Vector Arrow
    const origin = project(0, 0, 0, cx, cy, R);
    const tip = project(dispVec.x, dispVec.y, dispVec.z, cx, cy, R);
    const xy = project(dispVec.x, dispVec.y, 0, cx, cy, R);

    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(origin.sx, origin.sy);
    ctx.lineTo(xy.sx, xy.sy);
    ctx.lineTo(tip.sx, tip.sy);
    ctx.strokeStyle = `rgba(${cyan}, 0.35)`;
    ctx.stroke();
    ctx.restore();

    const vGrad = ctx.createLinearGradient(origin.sx, origin.sy, tip.sx, tip.sy);
    vGrad.addColorStop(0, `rgb(${violet})`);
    vGrad.addColorStop(1, `rgb(${cyan})`);
    ctx.beginPath();
    ctx.moveTo(origin.sx, origin.sy);
    ctx.lineTo(tip.sx, tip.sy);
    ctx.strokeStyle = vGrad;
    ctx.lineWidth = 2.8;
    ctx.stroke();

    // Zero-shadowBlur soft halo + crisp tip
    ctx.beginPath();
    ctx.arc(tip.sx, tip.sy, 10.5, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${cyan}, 0.22)`;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(tip.sx, tip.sy, 5.2, 0, Math.PI * 2);
    ctx.fillStyle = `rgb(${cyan})`;
    ctx.fill();

    if ((!reduceMotion() && canvasVisible) || animProgress < 1) {
      rafId = requestAnimationFrame(frame);
    }
  }

  function kickFrame() {
    if (!rafId) rafId = requestAnimationFrame(frame);
  }

  if (typeof IntersectionObserver === 'function') {
    const visObs = new IntersectionObserver((entries) => {
      canvasVisible = entries[0]?.isIntersecting ?? true;
      if (canvasVisible && !reduceMotion()) kickFrame();
    }, { threshold: 0.05 });
    visObs.observe(canvas);
  }

  updateReadouts('Preset |+⟩ = H|0⟩');
  frame();
  window.addEventListener('resize', () => {
    syncCanvasSize();
    frame();
  }, { passive: true });
  window.addEventListener('themechange', () => {
    if (reduceMotion()) frame();
  });
}

/* ══════════════════════════════════════════════════════════════════════════
   2. INTERACTIVE 4-DOMAIN RESEARCH EXPLORER
   ══════════════════════════════════════════════════════════════════════════ */
export function initResearchExplorer() {
  const stage = document.getElementById('explorer-stage');
  const tabs = Array.from(document.querySelectorAll('.explorer-tab'));
  if (!stage || !tabs.length) return;

  let qcH = true;
  let qcCNOT = true;
  let groverK = 1;
  let bellState = applyCNOT(applySingleQubitGate(createBasisState(2, '00'), 2, 0, GATES.H), 2, 0, 1);
  let bellOutcome = null;
  let qmlTheta = 60;

  function renderDomain(id) {
    if (id === 'qc') {
      let s = createBasisState(2, '00');
      if (qcH) s = applySingleQubitGate(s, 2, 0, GATES.H);
      if (qcCNOT) s = applyCNOT(s, 2, 0, 1);
      const probs = measureProbabilities(s);
      stage.innerHTML = `
        <div>
          <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:0.5rem;align-items:center;margin-bottom:0.5rem;">
            <span class="badge badge-accent">Live 2-Qubit Circuit Synthesis</span>
            <span class="mono" style="font-size:0.74rem;color:var(--text-muted);">quantum-core.js exact evolution</span>
          </div>
          <h3 style="margin-top:0;">Quantum Computing</h3>
          <p style="font-size:0.9rem;color:var(--text-muted);">
            Unitary gate composition, multi-qubit tensor spaces, and exact statevector &amp; density-matrix simulation across hardware-aware ansätze.
          </p>
        </div>

        <div class="explorer-canvas-box">
          <div class="mono" style="font-size:0.72rem;color:var(--accent);margin-bottom:0.55rem;">TOGGLE GATES ON THE LIVE 2-QUBIT BUS:</div>
          <div style="display:flex;flex-wrap:wrap;gap:0.5rem;margin-bottom:0.85rem;">
            <button type="button" class="btn btn-sm ${qcH ? 'btn-primary' : ''}" id="exp-qc-h">Hadamard H(q0): ${qcH ? 'ON' : 'OFF'}</button>
            <button type="button" class="btn btn-sm ${qcCNOT ? 'btn-primary' : ''}" id="exp-qc-cx">CNOT(q0 → q1): ${qcCNOT ? 'ON' : 'OFF'}</button>
          </div>
          <svg viewBox="0 0 360 88" width="100%" height="auto" style="max-width:360px;display:block;margin-bottom:0.65rem;">
            <line x1="28" y1="26" x2="340" y2="26" stroke="#51D6F6" stroke-opacity="0.45" stroke-width="1.5"/>
            <line x1="28" y1="62" x2="340" y2="62" stroke="#9B8CFF" stroke-opacity="0.45" stroke-width="1.5"/>
            <text x="6" y="30" fill="#9AADC4" font-family="JetBrains Mono" font-size="11">q0</text>
            <text x="6" y="66" fill="#9AADC4" font-family="JetBrains Mono" font-size="11">q1</text>
            <rect x="76" y="13" width="28" height="26" rx="4" fill="${qcH ? 'rgba(81,214,246,0.22)' : '#101B2B'}" stroke="${qcH ? '#51D6F6' : '#324455'}" stroke-width="1.5"/>
            <text x="90" y="30" text-anchor="middle" fill="${qcH ? '#51D6F6' : '#64748b'}" font-family="JetBrains Mono" font-size="11" font-weight="600">${qcH ? 'H' : 'I'}</text>
            ${qcCNOT ? `
              <line x1="200" y1="26" x2="200" y2="62" stroke="#9B8CFF" stroke-width="1.8"/>
              <circle cx="200" cy="26" r="5" fill="#51D6F6"/>
              <circle cx="200" cy="62" r="9" fill="#101B2B" stroke="#9B8CFF" stroke-width="1.8"/>
              <line x1="194" y1="62" x2="206" y2="62" stroke="#9B8CFF" stroke-width="1.6"/>
              <line x1="200" y1="56" x2="200" y2="68" stroke="#9B8CFF" stroke-width="1.6"/>
            ` : `
              <rect x="186" y="49" width="28" height="26" rx="4" fill="#101B2B" stroke="#324455" stroke-dasharray="3 3"/>
              <text x="200" y="66" text-anchor="middle" fill="#64748b" font-family="JetBrains Mono" font-size="10">I</text>
            `}
          </svg>
          <div class="mono" style="font-size:0.8rem;color:var(--text-strong);">Output |ψ⟩ = ${formatDirac(s, 2)}</div>
          <div class="mono" style="font-size:0.74rem;color:var(--accent);margin-top:0.25rem;">
            P(00)=${(probs[0] * 100).toFixed(0)}% · P(01)=${(probs[1] * 100).toFixed(0)}% · P(10)=${(probs[2] * 100).toFixed(0)}% · P(11)=${(probs[3] * 100).toFixed(0)}%
          </div>
        </div>

        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:0.65rem;align-items:center;">
          <div class="keyword-row" style="margin-top:0;">
            <span class="kw-chip">Unitary Gates</span>
            <span class="kw-chip">Qiskit / PennyLane</span>
            <span class="kw-chip">QuantumExperiments</span>
          </div>
          <a class="btn btn-sm btn-primary" href="./lab.html">Open Full Circuit IDE &rarr;</a>
        </div>
      `;
      document.getElementById('exp-qc-h').addEventListener('click', () => { qcH = !qcH; renderDomain('qc'); });
      document.getElementById('exp-qc-cx').addEventListener('click', () => { qcCNOT = !qcCNOT; renderDomain('qc'); });
    } else if (id === 'algo') {
      // Real 3-qubit Grover amplitude amplification on |101>
      let s = createBasisState(3, '000');
      s = applySingleQubitGate(applySingleQubitGate(applySingleQubitGate(s, 3, 0, GATES.H), 3, 1, GATES.H), 3, 2, GATES.H);
      for (let step = 0; step < groverK; step++) {
        // Phase flip |101> (index 5)
        s[5] = { re: -s[5].re, im: -s[5].im };
        // Diffusion
        for (let q = 0; q < 3; q++) s = applySingleQubitGate(s, 3, q, GATES.H);
        for (let q = 0; q < 3; q++) s = applySingleQubitGate(s, 3, q, GATES.X);
        s = applySingleQubitGate(s, 3, 2, GATES.H);
        s = applyCCX(s, 3, 0, 1, 2);
        s = applySingleQubitGate(s, 3, 2, GATES.H);
        for (let q = 0; q < 3; q++) s = applySingleQubitGate(s, 3, q, GATES.X);
        for (let q = 0; q < 3; q++) s = applySingleQubitGate(s, 3, q, GATES.H);
      }
      const probs = measureProbabilities(s);
      stage.innerHTML = `
        <div>
          <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:0.5rem;align-items:center;margin-bottom:0.5rem;">
            <span class="badge badge-violet">Interactive Amplitude Amplification ($N=8$)</span>
            <span class="mono" style="font-size:0.74rem;color:var(--text-muted);">Marked target: |101⟩</span>
          </div>
          <h3 style="margin-top:0;">Quantum Algorithms</h3>
          <p style="font-size:0.9rem;color:var(--text-muted);">
            Step through Grover's $O(\\sqrt{N})$ reflection operator $D O$ rotating amplitudes toward marked state $|101\\rangle$, plus phase kickback in Deutsch-Jozsa &amp; QPE.
          </p>
        </div>

        <div class="explorer-canvas-box">
          <div style="display:flex;flex-wrap:wrap;gap:0.45rem;align-items:center;margin-bottom:0.8rem;">
            <span class="mono" style="font-size:0.72rem;color:var(--accent);">ITERATIONS (k):</span>
            ${[0, 1, 2, 3].map((k) => `<button type="button" class="btn btn-sm exp-grover-k ${groverK === k ? 'btn-primary' : ''}" data-k="${k}">${k}${k === 2 ? ' (Optimal)' : ''}</button>`).join('')}
          </div>
          ${probs.map((p, idx) => {
            const lbl = idx.toString(2).padStart(3, '0');
            const isTarget = idx === 5;
            return `
              <div class="prob-row" style="margin-bottom:0.32rem;">
                <span style="color:${isTarget ? 'var(--accent)' : 'var(--text-muted)'};">|${lbl}⟩${isTarget ? '★' : ''}</span>
                <div class="prob-track"><div class="prob-fill ${isTarget ? '' : 'prob-fill-2'}" style="width:${(p * 100).toFixed(1)}%"></div></div>
                <span>${(p * 100).toFixed(1)}%</span>
              </div>
            `;
          }).join('')}
        </div>

        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:0.65rem;align-items:center;">
          <div class="keyword-row" style="margin-top:0;">
            <span class="kw-chip">Grover O(√N)</span>
            <span class="kw-chip">QFT &amp; QPE</span>
            <span class="kw-chip">Deutsch-Jozsa</span>
          </div>
          <a class="btn btn-sm btn-primary" href="./algorithms.html">Open Algorithm Lab &rarr;</a>
        </div>
      `;
      stage.querySelectorAll('.exp-grover-k').forEach((b) => {
        b.addEventListener('click', () => { groverK = Number(b.dataset.k); renderDomain('algo'); });
      });
    } else if (id === 'qis') {
      const probs = measureProbabilities(bellState);
      stage.innerHTML = `
        <div>
          <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:0.5rem;align-items:center;margin-bottom:0.5rem;">
            <span class="badge badge-accent">Live Entanglement &amp; Collapse</span>
            <span class="mono" style="font-size:0.74rem;color:var(--text-muted);">Bell pair |Φ+⟩ = (|00⟩+|11⟩)/√2</span>
          </div>
          <h3 style="margin-top:0;">Quantum Information Science</h3>
          <p style="font-size:0.9rem;color:var(--text-muted);">
            Projective measurement, Bell correlations, BB84 conjugate-basis security, open-system Kraus noise channels, and 3-qubit repetition error correction.
          </p>
        </div>

        <div class="explorer-canvas-box">
          <div style="display:flex;flex-wrap:wrap;gap:0.5rem;margin-bottom:0.75rem;">
            <button type="button" class="btn btn-sm btn-primary" id="exp-bell-meas">Measure Alice (q0)</button>
            <button type="button" class="btn btn-sm" id="exp-bell-reset">Re-prepare |Φ+⟩</button>
          </div>
          <div class="mono" style="font-size:0.82rem;color:var(--text-strong);margin-bottom:0.45rem;">
            Joint State: ${formatDirac(bellState, 2)}
          </div>
          <div class="mono" style="font-size:0.78rem;color:${bellOutcome === null ? 'var(--text-muted)' : 'var(--ok)'};">
            ${bellOutcome === null
              ? 'Status: Maximally entangled (P(00)=50%, P(11)=50%). Click Measure Alice (q0) to observe collapse.'
              : `Measured q0 = ${bellOutcome} → Bob's q1 instantaneously collapsed to |${bellOutcome}⟩!`}
          </div>
          <div style="margin-top:0.65rem;">
            <div class="prob-row"><span>|00⟩</span><div class="prob-track"><div class="prob-fill" style="width:${(probs[0] * 100).toFixed(0)}%"></div></div><span>${(probs[0] * 100).toFixed(0)}%</span></div>
            <div class="prob-row"><span>|11⟩</span><div class="prob-track"><div class="prob-fill" style="width:${(probs[3] * 100).toFixed(0)}%"></div></div><span>${(probs[3] * 100).toFixed(0)}%</span></div>
          </div>
        </div>

        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:0.65rem;align-items:center;">
          <div class="keyword-row" style="margin-top:0;">
            <span class="kw-chip">Teleportation</span>
            <span class="kw-chip">BB84 QKD</span>
            <span class="kw-chip">Kraus Noise &amp; QEC</span>
          </div>
          <a class="btn btn-sm btn-primary" href="./noise.html">Open Noise &amp; QEC Lab &rarr;</a>
        </div>
      `;
      document.getElementById('exp-bell-meas').addEventListener('click', () => {
        const res = measureSingleQubit(bellState, 2, 0);
        bellOutcome = res.outcome;
        bellState = res.collapsedState;
        renderDomain('qis');
      });
      document.getElementById('exp-bell-reset').addEventListener('click', () => {
        bellOutcome = null;
        bellState = applyCNOT(applySingleQubitGate(createBasisState(2, '00'), 2, 0, GATES.H), 2, 0, 1);
        renderDomain('qis');
      });
    } else {
      const rad = (qmlTheta * Math.PI) / 180;
      const expZ = Math.cos(rad);
      const gradZ = -Math.sin(rad);
      stage.innerHTML = `
        <div>
          <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:0.5rem;align-items:center;margin-bottom:0.5rem;">
            <span class="badge badge-violet">Parameterized Ansatz $R_y(\\theta)|0\\rangle$</span>
            <span class="mono" style="font-size:0.74rem;color:var(--text-muted);">Cost &amp; parameter-shift gradient</span>
          </div>
          <h3 style="margin-top:0;">Quantum Machine Learning</h3>
          <p style="font-size:0.9rem;color:var(--text-muted);">
            Variational quantum circuits evaluate $C(\\theta) = \\langle Z(\\theta)\\rangle$ and train parameters via $\\partial_\\theta C$ — motivating empirical study of gradient concentration (barren plateaus).
          </p>
        </div>

        <div class="explorer-canvas-box">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.4rem;">
            <label class="mono" for="exp-qml-th" style="font-size:0.74rem;color:var(--accent);">PARAMETER θ = ${qmlTheta}°</label>
            <span class="mono" style="font-size:0.74rem;color:var(--text-strong);">⟨Z⟩ = ${expZ.toFixed(3)} · ∂⟨Z⟩/∂θ = ${gradZ.toFixed(3)}</span>
          </div>
          <input id="exp-qml-th" type="range" min="-180" max="180" step="5" value="${qmlTheta}" style="width:100%;margin-bottom:0.65rem;" />
          <svg viewBox="0 0 360 92" width="100%" height="auto" style="display:block;">
            <line x1="20" y1="46" x2="340" y2="46" stroke="#9AADC4" stroke-opacity="0.3" stroke-dasharray="3 3"/>
            ${(() => {
              let pts = '';
              for (let d = -180; d <= 180; d += 10) {
                const x = 20 + ((d + 180) / 360) * 320;
                const y = 46 - Math.cos((d * Math.PI) / 180) * 34;
                pts += `${x.toFixed(1)},${y.toFixed(1)} `;
              }
              const cx = 20 + ((qmlTheta + 180) / 360) * 320;
              const cy = 46 - expZ * 34;
              return `
                <polyline fill="none" stroke="#51D6F6" stroke-width="2" points="${pts.trim()}" />
                <line x1="${cx}" y1="12" x2="${cx}" y2="80" stroke="#9B8CFF" stroke-opacity="0.4" stroke-dasharray="2 2"/>
                <circle cx="${cx}" cy="${cy}" r="5.5" fill="#9B8CFF" stroke="#F1F5FC" stroke-width="1.5"/>
              `;
            })()}
          </svg>
        </div>

        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:0.65rem;align-items:center;">
          <div class="keyword-row" style="margin-top:0;">
            <span class="kw-chip">Barren Plateaus</span>
            <span class="kw-chip">Parameter-Shift</span>
            <span class="kw-chip">Variational Circuits</span>
          </div>
          <a class="btn btn-sm btn-primary" href="./research.html">Explore Research Dossier &rarr;</a>
        </div>
      `;
      document.getElementById('exp-qml-th').addEventListener('input', (e) => {
        qmlTheta = Number(e.target.value);
        renderDomain('qml');
      });
    }
    renderMath(stage);
  }

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      tabs.forEach((t) => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');
      renderDomain(tab.dataset.domain);
    });
  });

  renderDomain('qc');
}

/* ══════════════════════════════════════════════════════════════════════════
   3. INTERACTIVE EXTC <-> QUANTUM BRIDGE WORKBENCH
   ══════════════════════════════════════════════════════════════════════════ */
export function initMathBridge() {
  const mount = document.getElementById('bridge-workbench-body');
  const modeBtns = Array.from(document.querySelectorAll('.bridge-mode-btn'));
  if (!mount || !modeBtns.length) return;

  let activeMode = 'phasor';
  let thetaDeg = 90;
  let phiDeg = 45;
  let dftK = 1;
  let deltaDeg = 0;
  let noiseP = 0.2;

  function renderMode(mode) {
    activeMode = mode;
    if (mode === 'phasor') {
      const th = (thetaDeg * Math.PI) / 180;
      const ph = (phiDeg * Math.PI) / 180;
      const alpha = Math.cos(th / 2);
      const betaRe = Math.sin(th / 2) * Math.cos(ph);
      const betaIm = Math.sin(th / 2) * Math.sin(ph);
      const p0 = alpha * alpha;
      const p1 = 1 - p0;
      const px = 60 + Math.cos(ph) * 34;
      const py = 54 - Math.sin(ph) * 34;

      mount.innerHTML = `
        <div class="controls-row">
          <div class="control-group" style="flex:1;min-width:170px;">
            <label for="br-theta">SUPERPOSITION ANGLE θ: ${thetaDeg}°</label>
            <input id="br-theta" type="range" min="0" max="180" step="5" value="${thetaDeg}" />
          </div>
          <div class="control-group" style="flex:1;min-width:170px;">
            <label for="br-phi">RELATIVE PHASE φ: ${phiDeg}°</label>
            <input id="br-phi" type="range" min="0" max="360" step="15" value="${phiDeg}" />
          </div>
        </div>
        <div class="bridge-stage">
          <div class="bridge-pane">
            <div class="mono" style="font-size:0.7rem;color:var(--text-muted);margin-bottom:0.35rem;">CLASSICAL EXTC ANALOGUE</div>
            <h4 style="margin-top:0;">AC Phasor $V(t) = A e^{i\\phi}$</h4>
            <svg viewBox="0 0 120 108" width="120" height="108" style="display:block;margin:0.5rem 0;">
              <circle cx="60" cy="54" r="36" fill="none" stroke="rgba(154,173,196,0.28)"/>
              <line x1="20" y1="54" x2="100" y2="54" stroke="rgba(154,173,196,0.2)"/>
              <line x1="60" y1="14" x2="60" y2="94" stroke="rgba(154,173,196,0.2)"/>
              <line x1="60" y1="54" x2="${px.toFixed(1)}" y2="${py.toFixed(1)}" stroke="#9AADC4" stroke-width="2.2"/>
              <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4" fill="#9AADC4"/>
            </svg>
            <p style="font-size:0.84rem;color:var(--text-muted);margin:0;">
              Classical phasor angle $\\phi = ${phiDeg}^\\circ$ sets physical voltage timing relative to an external reference.
            </p>
          </div>
          <div class="bridge-connector">↔</div>
          <div class="bridge-pane bridge-pane--quantum">
            <div class="mono" style="font-size:0.7rem;color:var(--accent);margin-bottom:0.35rem;">QUANTUM INFORMATION</div>
            <h4 style="margin-top:0;">Qubit State $\\alpha|0\\rangle + \\beta|1\\rangle$</h4>
            <div class="mono" style="font-size:0.82rem;color:var(--text-strong);margin:0.45rem 0;">
              |ψ⟩ = ${alpha.toFixed(3)}|0⟩ + (${betaRe.toFixed(3)}${betaIm >= 0 ? '+' : ''}${betaIm.toFixed(3)}i)|1⟩
            </div>
            <div class="prob-row"><span>P(0)</span><div class="prob-track"><div class="prob-fill" style="width:${(p0 * 100).toFixed(0)}%"></div></div><span>${(p0 * 100).toFixed(1)}%</span></div>
            <div class="prob-row"><span>P(1)</span><div class="prob-track"><div class="prob-fill" style="width:${(p1 * 100).toFixed(0)}%"></div></div><span>${(p1 * 100).toFixed(1)}%</span></div>
            <p style="font-size:0.82rem;color:var(--text-muted);margin:0.5rem 0 0;">
              <strong>Key distinction:</strong> Changing $\\phi$ alone leaves Z-probabilities unchanged ($|\\beta|^2$), whereas relative phase alters interference ($H|\\psi\\rangle$).
            </p>
          </div>
        </div>
      `;
      document.getElementById('br-theta').addEventListener('input', (e) => { thetaDeg = Number(e.target.value); renderMode('phasor'); });
      document.getElementById('br-phi').addEventListener('input', (e) => { phiDeg = Number(e.target.value); renderMode('phasor'); });
    } else if (mode === 'dft') {
      const N = 8;
      const samples = Array.from({ length: N }, (_, j) => {
        const ang = (2 * Math.PI * dftK * j) / N;
        return { re: Math.cos(ang), im: Math.sin(ang), ang };
      });
      mount.innerHTML = `
        <div class="controls-row">
          <div class="control-group" style="flex:1;">
            <label for="br-dftk">BASIS FREQUENCY / STATE INDEX k = ${dftK} (N = 8, n = 3 qubits)</label>
            <input id="br-dftk" type="range" min="0" max="7" step="1" value="${dftK}" />
          </div>
        </div>
        <div class="bridge-stage">
          <div class="bridge-pane">
            <div class="mono" style="font-size:0.7rem;color:var(--text-muted);margin-bottom:0.35rem;">CLASSICAL SIGNAL PROCESSING</div>
            <h4 style="margin-top:0;">Discrete Fourier Basis $\\mathrm{Re}(e^{2\\pi i jk/8})$</h4>
            <svg viewBox="0 0 240 80" width="100%" height="80" style="margin:0.4rem 0;">
              <line x1="10" y1="40" x2="230" y2="40" stroke="rgba(154,173,196,0.28)"/>
              ${samples.map((v, j) => {
                const x = 22 + j * 28;
                const y = 40 - v.re * 28;
                return `<line x1="${x}" y1="40" x2="${x}" y2="${y}" stroke="#9AADC4" stroke-width="2"/><circle cx="${x}" cy="${y}" r="3.5" fill="#51D6F6"/>`;
              }).join('')}
            </svg>
            <p style="font-size:0.83rem;color:var(--text-muted);margin:0;">
              Classical FFT evaluates all $N = 2^n$ spectrum bins explicitly in $O(N \\log N)$ arithmetic steps.
            </p>
          </div>
          <div class="bridge-connector">↔</div>
          <div class="bridge-pane bridge-pane--quantum">
            <div class="mono" style="font-size:0.7rem;color:var(--accent);margin-bottom:0.35rem;">QUANTUM FOURIER TRANSFORM</div>
            <h4 style="margin-top:0;">$QFT|${dftK.toString(2).padStart(3, '0')}\\rangle$ Amplitude Phases</h4>
            <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:0.4rem;margin:0.55rem 0;">
              ${samples.map((v, j) => {
                const px = 20 + Math.cos(v.ang) * 12;
                const py = 20 - Math.sin(v.ang) * 12;
                return `
                  <div style="text-align:center;background:var(--bg-subtle);border:1px solid var(--border);border-radius:4px;padding:0.25rem;">
                    <svg viewBox="0 0 40 40" width="32" height="32"><circle cx="20" cy="20" r="14" fill="none" stroke="rgba(155,140,255,0.3)"/><line x1="20" y1="20" x2="${px.toFixed(1)}" y2="${py.toFixed(1)}" stroke="#51D6F6" stroke-width="2"/></svg>
                    <div class="mono" style="font-size:0.64rem;color:var(--text-muted);">|${j.toString(2).padStart(3, '0')}⟩</div>
                  </div>
                `;
              }).join('')}
            </div>
            <p style="font-size:0.82rem;color:var(--text-muted);margin:0;">
              <strong>Key distinction:</strong> QFT maps amplitudes using $O(n^2)$ gates, but measurement collapses to one basis state—useful when embedded inside QPE or period finding.
            </p>
          </div>
        </div>
      `;
      document.getElementById('br-dftk').addEventListener('input', (e) => { dftK = Number(e.target.value); renderMode('dft'); });
    } else if (mode === 'interference') {
      const ph = (deltaDeg * Math.PI) / 180;
      const clsIntensity = Math.pow(Math.cos(ph / 2), 2);
      // 2-qubit Hadamard -> Phase -> Hadamard interference analog on single qubit
      const p0q = Math.pow(Math.cos(ph / 2), 2);
      const p1q = 1 - p0q;
      mount.innerHTML = `
        <div class="controls-row">
          <div class="control-group" style="flex:1;">
            <label for="br-delta">RELATIVE PATH PHASE SHIFT δ = ${deltaDeg}° (${deltaDeg === 180 ? 'Destructive on |0⟩' : deltaDeg === 0 ? 'Constructive on |0⟩' : 'Partial'})</label>
            <input id="br-delta" type="range" min="0" max="360" step="15" value="${deltaDeg}" />
          </div>
        </div>
        <div class="bridge-stage">
          <div class="bridge-pane">
            <div class="mono" style="font-size:0.7rem;color:var(--text-muted);margin-bottom:0.35rem;">CLASSICAL WAVE OPTICS / RF</div>
            <h4 style="margin-top:0;">Two-Beam Intensity $I = |1 + e^{i\\delta}|^2 / 4$</h4>
            <div class="prob-row" style="margin-top:0.8rem;"><span>Intensity</span><div class="prob-track"><div class="prob-fill prob-fill-2" style="width:${(clsIntensity * 100).toFixed(0)}%"></div></div><span>${(clsIntensity * 100).toFixed(1)}%</span></div>
            <p style="font-size:0.83rem;color:var(--text-muted);margin:0.65rem 0 0;">
              Classical electromagnetic fields interfere across physical space/channels by adding complex wave amplitudes prior to squaring power.
            </p>
          </div>
          <div class="bridge-connector">↔</div>
          <div class="bridge-pane bridge-pane--quantum">
            <div class="mono" style="font-size:0.7rem;color:var(--accent);margin-bottom:0.35rem;">RAMSEY / HADAMARD INTERFERENCE</div>
            <h4 style="margin-top:0;">$H \\cdot P(\\delta) \\cdot H |0\\rangle$</h4>
            <div class="prob-row" style="margin-top:0.6rem;"><span>P(|0⟩)</span><div class="prob-track"><div class="prob-fill" style="width:${(p0q * 100).toFixed(0)}%"></div></div><span>${(p0q * 100).toFixed(1)}%</span></div>
            <div class="prob-row"><span>P(|1⟩)</span><div class="prob-track"><div class="prob-fill" style="width:${(p1q * 100).toFixed(0)}%"></div></div><span>${(p1q * 100).toFixed(1)}%</span></div>
            <p style="font-size:0.82rem;color:var(--text-muted);margin:0.5rem 0 0;">
              <strong>Key distinction:</strong> Quantum interference occurs in exponentially large $2^n$-dimensional configuration space, allowing algorithms like Grover to cancel wrong bitstrings.
            </p>
          </div>
        </div>
      `;
      document.getElementById('br-delta').addEventListener('input', (e) => { deltaDeg = Number(e.target.value); renderMode('interference'); });
    } else {
      // Unitary vs Open-system Kraus Depolarizing Purity
      const psiPlus = applySingleQubitGate(createBasisState(1, '0'), 1, 0, GATES.H);
      const rhoNoisy = applyKrausChannel(stateToDensity(psiPlus), 1, 0, depolarizingKraus(noiseP));
      const probs = densityDiagonalProbs(rhoNoisy);
      let purity = 0;
      for (let i = 0; i < 2; i++) {
        for (let k = 0; k < 2; k++) {
          purity += rhoNoisy[i][k].re ** 2 + rhoNoisy[i][k].im ** 2;
        }
      }
      mount.innerHTML = `
        <div class="controls-row">
          <div class="control-group" style="flex:1;">
            <label for="br-noisep">DEPOLARIZING NOISE PROBABILITY p = ${noiseP.toFixed(2)}</label>
            <input id="br-noisep" type="range" min="0" max="0.50" step="0.02" value="${noiseP}" />
          </div>
        </div>
        <div class="bridge-stage">
          <div class="bridge-pane">
            <div class="mono" style="font-size:0.7rem;color:var(--text-muted);margin-bottom:0.35rem;">IDEAL UNITARY VS. CLASSICAL SNR</div>
            <h4 style="margin-top:0;">Linear Unitary Evolution ($U^\\dagger U = I$)</h4>
            <p style="font-size:0.84rem;color:var(--text-muted);">
              Isolated quantum logic preserves state norm and purity ($\\mathrm{Tr}(\\rho^2) = 1.000$) analogously to lossless orthogonal transforms—completely reversible via $U^\\dagger$.
            </p>
            <div class="mono" style="font-size:0.8rem;color:var(--ok);">Ideal |+⟩ Purity Tr(ρ²) = 1.000</div>
          </div>
          <div class="bridge-connector">↔</div>
          <div class="bridge-pane bridge-pane--quantum">
            <div class="mono" style="font-size:0.7rem;color:var(--accent);margin-bottom:0.35rem;">OPEN QUANTUM CHANNEL (KRAUS)</div>
            <h4 style="margin-top:0;">Noisy Mixed State $\\rho' = \\sum_k E_k \\rho E_k^\\dagger$</h4>
            <div class="mono" style="font-size:0.82rem;color:${purity > 0.85 ? 'var(--accent)' : 'var(--warn)'};margin-bottom:0.45rem;">
              Noisy Purity Tr(ρ'²) = ${purity.toFixed(3)} · P(0)=${(probs[0] * 100).toFixed(0)}% P(1)=${(probs[1] * 100).toFixed(0)}%
            </div>
            <p style="font-size:0.82rem;color:var(--text-muted);margin:0;">
              <strong>Key distinction:</strong> Decoherence erases off-diagonal quantum coherences ($\\rho_{01} \\to (1-p)\\rho_{01}$), not merely additive classical thermal noise.
            </p>
          </div>
        </div>
      `;
      document.getElementById('br-noisep').addEventListener('input', (e) => { noiseP = Number(e.target.value); renderMode('unitary'); });
    }
    renderMath(mount);
  }

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      modeBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderMode(btn.dataset.mode);
    });
  });

  renderMode(activeMode);
}

/* ══════════════════════════════════════════════════════════════════════════
   4. INTERACTIVE SHOWCASE LIVE PREVIEW (Bell Torpedo / 3-Qubit Grover Sample)
   ══════════════════════════════════════════════════════════════════════════ */
export function initShowcasePreview() {
  const bellBtn = document.getElementById('sc-run-bell');
  const bellOut = document.getElementById('sc-bell-out');
  if (bellBtn && bellOut) {
    bellBtn.addEventListener('click', () => {
      const s = applyCNOT(applySingleQubitGate(createBasisState(2, '00'), 2, 0, GATES.H), 2, 0, 1);
      const counts = sampleShots(s, 1000);
      bellOut.textContent = `Simulated 1,000 Bell shots → |00⟩: ${counts[0]}, |01⟩: ${counts[1]}, |10⟩: ${counts[2]}, |11⟩: ${counts[3]}`;
    });
  }

  const torpedoBtn = document.getElementById('sc-run-torpedo');
  const torpedoOut = document.getElementById('sc-torpedo-out');
  if (torpedoBtn && torpedoOut) {
    torpedoBtn.addEventListener('click', () => {
      const s = applyCNOT(applySingleQubitGate(createBasisState(2, '00'), 2, 0, GATES.H), 2, 0, 1);
      const shot = sampleShots(s, 1);
      const idx = shot.findIndex((c) => c === 1);
      const bits = idx.toString(2).padStart(2, '0');
      torpedoOut.textContent = `1-shot Bell torpedo collapse: |${bits}⟩ (${bits === '11' ? 'Entangled pair fired → HIT candidate!' : 'Collapsed to |00⟩'})`;
    });
  }
}

/* ══════════════════════════════════════════════════════════════════════════
   5. EVOLVING JOURNEY STICKY VISUAL STAGE (Responds to storystepchange)
   ══════════════════════════════════════════════════════════════════════════ */
export function initStoryVisualStage() {
  const stage = document.getElementById('journey-stage-visual');
  if (!stage) return;

  const STAGES = [
    {
      eq: 'ψ(x) = A sin(kx)  ·  Classical Wave & Mechanics',
      svg: `
        <svg viewBox="0 0 280 90" width="100%" height="auto">
          <line x1="12" y1="45" x2="268" y2="45" stroke="#9AADC4" stroke-opacity="0.3" stroke-dasharray="3 3"/>
          <path d="M 14 45 Q 46 8 78 45 T 142 45 T 206 45 T 268 45" fill="none" stroke="#51D6F6" stroke-width="2.2"/>
          <text x="14" y="82" fill="#9AADC4" font-family="JetBrains Mono" font-size="8.5">Stage 01 · Physics Fundamentals (98/100 Board Exam)</text>
        </svg>
      `,
    },
    {
      eq: 'X[k] = Σ x[n] e^{-i 2πkn/N}  ·  Linear Systems & DFT',
      svg: `
        <svg viewBox="0 0 280 90" width="100%" height="auto">
          <line x1="12" y1="62" x2="268" y2="62" stroke="#9AADC4" stroke-opacity="0.35"/>
          ${[26, 54, 82, 110, 138, 166, 194, 222, 250].map((x, idx) => {
            const h = [12, 42, 24, 48, 18, 36, 14, 28, 10][idx];
            return `<line x1="${x}" y1="62" x2="${x}" y2="${62 - h}" stroke="#51D6F6" stroke-width="2.2"/><circle cx="${x}" cy="${62 - h}" r="3.5" fill="#9B8CFF"/>`;
          }).join('')}
          <text x="14" y="82" fill="#9AADC4" font-family="JetBrains Mono" font-size="8.5">Stage 02 · Signal Processing &amp; EXTC Hardware (8.20/10)</text>
        </svg>
      `,
    },
    {
      eq: 'θ_{t+1} = θ_t − η ∇L(θ)  ·  ML & Production Systems',
      svg: `
        <svg viewBox="0 0 280 90" width="100%" height="auto">
          <path d="M 20 18 Q 140 88 260 22" fill="none" stroke="#9B8CFF" stroke-width="2"/>
          <circle cx="88" cy="49" r="3.5" fill="#9AADC4"/>
          <circle cx="122" cy="56" r="4" fill="#51D6F6"/>
          <circle cx="144" cy="57" r="4.5" fill="#34D399"/>
          <text x="14" y="82" fill="#9AADC4" font-family="JetBrains Mono" font-size="8.5">Stage 03 · Computational ML, Leap India &amp; SHAASTRA</text>
        </svg>
      `,
    },
    {
      eq: 'τ_BP = 1166.08 (nk)^{-1.354}  ·  Barren Plateau Scaling',
      svg: `
        <svg viewBox="0 0 280 90" width="100%" height="auto">
          <line x1="16" y1="48" x2="264" y2="48" stroke="#F87171" stroke-dasharray="4 3" stroke-opacity="0.7"/>
          <path d="M 22 18 Q 92 34 150 48 T 260 68" fill="none" stroke="#51D6F6" stroke-width="2.2"/>
          <circle cx="150" cy="48" r="5" fill="#51D6F6"/>
          <text x="158" y="42" fill="#51D6F6" font-family="JetBrains Mono" font-size="8.5">τ_BP Onset</text>
          <text x="14" y="82" fill="#9AADC4" font-family="JetBrains Mono" font-size="8.5">Stage 04 · NPTEL IITM · Research · QBronze (Upcoming)</text>
        </svg>
      `,
    },
  ];

  function renderStage(idx) {
    const s = STAGES[idx] || STAGES[0];
    stage.innerHTML = `
      <div class="mono" style="font-size:0.72rem;color:var(--accent);margin-bottom:0.35rem;">${s.eq}</div>
      ${s.svg}
    `;
  }

  window.addEventListener('storystepchange', (e) => {
    renderStage(e.detail?.index ?? 0);
  });
  renderStage(0);
}

