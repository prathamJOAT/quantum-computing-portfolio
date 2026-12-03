/**
 * Interactive Research Exhibition Module
 * Manuscript: "An Empirical Scaling Relationship Model for Barren Plateau Onset Characterization"
 * Authors: Pratham Bhandari & Razeen Saiyed · Mentors: Dr. Sanober Shaikh, Dr. Sanjay Pandey
 *
 * Uses verified CSV datasets from RESEARCH_DATA (./research-data.js) + exact quantum-core.js demo.
 */

import { RESEARCH_DATA } from './research-data.js';
import { renderMath } from './theme-nav.js';
import {
  GATES,
  ryMatrix,
  createBasisState,
  applySingleQubitGate,
  applyCNOT,
} from './quantum-core.js';

const ARCH_META = {
  brickwall_1d: { label: '1D Brick-Wall', color: '#51D6F6', badge: 'badge-accent' },
  grid_2d: { label: '2D Grid', color: '#34D399', badge: 'badge-ok' },
  all_to_all: { label: 'All-to-All', color: '#9B8CFF', badge: 'badge-violet' },
};

/* ══════════════════════════════════════════════════════════════════════════
   PART B: HORIZONTAL 7-SCENE RESEARCH WALKTHROUGH
   ══════════════════════════════════════════════════════════════════════════ */
export function initHorizontalSlideshow(mountId) {
  const mount = document.getElementById(mountId);
  if (!mount) return;

  const SCENES = [
    {
      num: '01',
      title: 'The Research Problem',
      kicker: 'SCENE 01 · RESEARCH GAP',
      body: 'Asymptotic barren-plateau theorems ($\\mathcal{O}(2^{-\\alpha n})$) prove variance vanishes in large-$n$, large-$L$ limits, yet practitioners lack a finite-depth predictor telling them the exact layer count $L$ where a local-$k$ hardware-efficient ansatz loses shot-noise trainability.',
      eq: '$$\\mathrm{Var}_{\\boldsymbol{\\theta}}[\\partial_{\\theta_j} C] \\in \\mathcal{O}(2^{-\\alpha n}) \\quad \\text{vs.} \\quad \\tau_{\\mathrm{BP}} = \\text{finite onset } L$$',
      visual: `
        <svg viewBox="0 0 320 150" width="100%" height="auto" role="img" aria-label="Trainable shallow regime versus flat barren plateau regime">
          <line x1="24" y1="125" x2="300" y2="125" stroke="#9AADC4" stroke-opacity="0.35"/>
          <line x1="24" y1="20" x2="24" y2="125" stroke="#9AADC4" stroke-opacity="0.35"/>
          <path d="M 28 32 Q 95 45 145 86 T 295 116" fill="none" stroke="#51D6F6" stroke-width="2.4"/>
          <line x1="24" y1="86" x2="300" y2="86" stroke="#F87171" stroke-dasharray="4 4" stroke-width="1.3"/>
          <line x1="145" y1="20" x2="145" y2="125" stroke="#9B8CFF" stroke-dasharray="3 3"/>
          <circle cx="145" cy="86" r="5" fill="#51D6F6" stroke="#080E18" stroke-width="1.5"/>
          <text x="152" y="79" fill="#F1F5FC" font-family="JetBrains Mono" font-size="9.5">τ_BP (10⁻² crossing)</text>
          <text x="72" y="32" fill="#34D399" font-family="JetBrains Mono" font-size="8.5">Trainable Window</text>
          <text x="200" y="106" fill="#F87171" font-family="JetBrains Mono" font-size="8.5">Shot-Noise Plateau</text>
        </svg>
      `,
    },
    {
      num: '02',
      title: 'Mathematical Formulation',
      kicker: 'SCENE 02 · OBJECTIVE & LOCALITY',
      body: 'We initialize $|0\\rangle^{\\otimes n}$, apply $L$ hardware-efficient layers of $R_Y(\\theta_{l,j}) = \\exp(-i\\theta_{l,j}Y/2)$ plus fixed CNOT entanglers, and sweep contiguous Pauli-$Z$ observable support $k \\in \\{2,\\dots,n\\}$ from local to global.',
      eq: '$$C(\\boldsymbol{\\theta}) = \\langle 0^{\\otimes n} | U^\\dagger(\\boldsymbol{\\theta})\\, O_k\\, U(\\boldsymbol{\\theta}) | 0^{\\otimes n}\\rangle, \\quad O_k = Z^{\\otimes k} \\otimes I^{\\otimes(n-k)}$$',
      visual: `
        <svg viewBox="0 0 320 150" width="100%" height="auto" role="img" aria-label="Observable support across first k qubits">
          ${[0,1,2,3,4,5].map((q) => {
            const y = 24 + q * 20;
            const act = q < 4;
            return `
              <line x1="32" y1="${y}" x2="290" y2="${y}" stroke="${act ? '#51D6F6' : '#9AADC4'}" stroke-opacity="${act ? 0.55 : 0.25}"/>
              <text x="8" y="${y + 3}" fill="#9AADC4" font-family="JetBrains Mono" font-size="9">q${q}</text>
              <rect x="65" y="${y - 8}" width="44" height="16" rx="3" fill="#101B2B" stroke="#9B8CFF" stroke-width="1"/>
              <text x="87" y="${y + 3}" text-anchor="middle" fill="#F1F5FC" font-family="JetBrains Mono" font-size="8">Ry(θ)</text>
              <rect x="235" y="${y - 8}" width="22" height="16" rx="3" fill="${act ? 'rgba(81,214,246,0.2)' : '#101B2B'}" stroke="${act ? '#51D6F6' : '#324455'}"/>
              <text x="246" y="${y + 3}" text-anchor="middle" fill="${act ? '#51D6F6' : '#64748b'}" font-family="JetBrains Mono" font-size="9">${act ? 'Z' : 'I'}</text>
            `;
          }).join('')}
          <text x="246" y="144" text-anchor="middle" fill="#51D6F6" font-family="JetBrains Mono" font-size="8.5">Active Support k = 4</text>
        </svg>
      `,
    },
    {
      num: '03',
      title: 'Circuit Topologies',
      kicker: 'SCENE 03 · INTERCONNECTIVITY',
      body: 'We isolate how entanglement geometry dictates gradient concentration across three distinct CNOT coupling architectures: alternating nearest-neighbor 1D Brick-Wall (baseline), 2D lattice Grid, and dense All-to-All connectivity ($n(n-1)/2$ edges/layer).',
      eq: '$$c_{\\text{1D Brick-Wall}} = 1.448 \\quad > \\quad c_{\\text{2D Grid}} = 0.817 \\quad > \\quad c_{\\text{All-to-All}} = 0.499$$',
      visual: `
        <svg viewBox="0 0 320 140" width="100%" height="auto" role="img" aria-label="1D, 2D Grid, and All-to-All coupling schematics">
          <text x="52" y="18" text-anchor="middle" fill="#51D6F6" font-family="JetBrains Mono" font-size="8.5">1D Brick-Wall</text>
          <line x1="16" y1="68" x2="88" y2="68" stroke="#51D6F6" stroke-opacity="0.6" stroke-width="1.6"/>
          ${[0,1,2,3].map(i=>`<circle cx="${16+i*24}" cy="68" r="6" fill="#101B2B" stroke="#51D6F6" stroke-width="1.4"/>`).join('')}

          <text x="160" y="18" text-anchor="middle" fill="#34D399" font-family="JetBrains Mono" font-size="8.5">2D Grid</text>
          <rect x="136" y="46" width="48" height="44" fill="none" stroke="#34D399" stroke-opacity="0.55" stroke-width="1.5"/>
          <line x1="160" y1="46" x2="160" y2="90" stroke="#34D399" stroke-opacity="0.55"/>
          ${[136,160,184].flatMap(x=>[46,90].map(y=>`<circle cx="${x}" cy="${y}" r="5.5" fill="#101B2B" stroke="#34D399" stroke-width="1.4"/>`)).join('')}

          <text x="268" y="18" text-anchor="middle" fill="#9B8CFF" font-family="JetBrains Mono" font-size="8.5">All-to-All</text>
          ${(() => {
            const p = [[268,40],[292,56],[284,86],[252,86],[244,56]];
            let s = '';
            for (let i=0;i<5;i++) for (let j=i+1;j<5;j++) s += `<line x1="${p[i][0]}" y1="${p[i][1]}" x2="${p[j][0]}" y2="${p[j][1]}" stroke="#9B8CFF" stroke-opacity="0.35"/>`;
            s += p.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="5" fill="#101B2B" stroke="#9B8CFF" stroke-width="1.4"/>`).join('');
            return s;
          })()}
        </svg>
      `,
    },
    {
      num: '04',
      title: 'Gradient Diagnostics',
      kicker: 'SCENE 04 · OPERATIONAL ONSET τ_BP',
      body: 'Across $S = 50$ independent uniform draws $\\theta_{l,j} \\sim U[0, 2\\pi)$, gradients $\\nabla_{\\boldsymbol{\\theta}} C$ are pooled over all $N_{\\mathrm{tot}} = S \\times n \\times L$ parameters. Onset depth $\\tau_{\\mathrm{BP}}$ records the discrete depth where $\\mathrm{Var}_{\\mathrm{pooled}}(L) < 10^{-2}$.',
      eq: '$$\\mathrm{Var}_{\\mathrm{pooled}}(L) = \\frac{1}{N_{\\mathrm{tot}} - \\mathrm{ddof}} \\sum_{s,l,j} \\left(\\frac{\\partial C^{(s)}}{\\partial \\theta_{l,j}}\\right)^2, \\qquad \\tau_{\\mathrm{BP}} = \\min\\{L \\in \\mathbb{N} : \\mathrm{Var}_{\\mathrm{pooled}}(L) < 10^{-2}\\}$$',
      visual: `
        <svg viewBox="0 0 320 140" width="100%" height="auto" role="img" aria-label="Measured n=8 to 16 trajectories crossing 10^-2 threshold">
          <line x1="28" y1="22" x2="28" y2="118" stroke="#9AADC4" stroke-opacity="0.35"/>
          <line x1="28" y1="118" x2="300" y2="118" stroke="#9AADC4" stroke-opacity="0.35"/>
          <line x1="28" y1="68" x2="300" y2="68" stroke="#F87171" stroke-dasharray="4 3" stroke-width="1.2"/>
          <text x="32" y="62" fill="#F87171" font-family="JetBrains Mono" font-size="8">ε = 10⁻²</text>
          <path d="M 32 30 Q 100 50 185 68 T 292 104" fill="none" stroke="#51D6F6" stroke-width="1.8"/>
          <path d="M 32 34 Q 80 54 128 68 T 292 110" fill="none" stroke="#9B8CFF" stroke-width="1.8"/>
          <circle cx="185" cy="68" r="4.5" fill="#51D6F6"/>
          <circle cx="128" cy="68" r="4.5" fill="#9B8CFF"/>
          <text x="185" y="84" fill="#51D6F6" font-family="JetBrains Mono" font-size="8">n=8: τ=19</text>
          <text x="112" y="84" fill="#9B8CFF" font-family="JetBrains Mono" font-size="8">n=16: τ=12</text>
        </svg>
      `,
    },
    {
      num: '05',
      title: 'Experimental Framework',
      kicker: 'SCENE 05 · PENNYLANE + QISKIT PARITY',
      body: 'Primary sweeps executed on PennyLane\'s adjoint `lightning.qubit` simulator ($n \\le 20$). Cross-framework parity against Qiskit Aer statevector ($N = 39$ points, 5 circuits) confirms machine-precision agreement and zero discrepancy in identified onset depths.',
      eq: '$$r = 1.000000, \\quad R^2 = 1.000000, \\quad \\max|\\Delta\\mathrm{Var}| = 2.39 \\times 10^{-16}, \\quad \\Delta\\tau_{\\mathrm{BP}} = 0$$',
      visual: `
        <svg viewBox="0 0 320 140" width="100%" height="auto" role="img" aria-label="PennyLane vs Qiskit identity parity line">
          <line x1="36" y1="115" x2="290" y2="115" stroke="#9AADC4" stroke-opacity="0.35"/>
          <line x1="36" y1="20" x2="36" y2="115" stroke="#9AADC4" stroke-opacity="0.35"/>
          <line x1="50" y1="106" x2="265" y2="26" stroke="#9AADC4" stroke-dasharray="4 3" stroke-opacity="0.6"/>
          ${[65, 95, 130, 165, 200, 240].map((x, idx) => {
            const y = 106 - ((x - 50) / 215) * 80;
            return `<circle cx="${x}" cy="${y.toFixed(1)}" r="4.5" fill="${idx%2===0?'#51D6F6':'#34D399'}" stroke="#080E18" stroke-width="1"/>`;
          }).join('')}
          <text x="165" y="132" text-anchor="middle" fill="#9AADC4" font-family="JetBrains Mono" font-size="8">Var_PL (Adjoint) vs Var_QK (Statevector)</text>
        </svg>
      `,
    },
    {
      num: '06',
      title: 'Findings & Interpretation',
      kicker: 'SCENE 06 · FROZEN SCALING & SUB-PAGE ONSET',
      body: 'Calibrating only on $n \\le 12$ ($N=21$) yields $\\tau_{\\mathrm{BP}} = 1166.08(nk)^{-1.354}$. Tested out-of-sample on $N=31$ larger circuits ($n \\in \\{14,16,18,20\\}$), $71.0\\%$ of predictions lie within $\\pm 1$ layer ($\\mathrm{MAE} = 0.95 / 1.025$). Secondary metrics prove onset occurs below Page entropy ($\\le 0.74$) and before 2-design Haar convergence.',
      eq: '$$\\tau_{\\mathrm{BP}} = 1166.08\\,(nk)^{-1.354} \\qquad (\\log R^2 = 0.875,\\ \\text{Held-Out MAE} = 0.95\\text{–}1.025)$$',
      visual: `
        <svg viewBox="0 0 320 140" width="100%" height="auto" role="img" aria-label="Power-law fit summary metrics">
          <rect x="20" y="20" width="132" height="44" rx="6" fill="#101B2B" stroke="#51D6F6" stroke-opacity="0.45"/>
          <text x="32" y="38" fill="#9AADC4" font-family="JetBrains Mono" font-size="8">FROZEN CALIBRATION</text>
          <text x="32" y="54" fill="#51D6F6" font-family="JetBrains Mono" font-size="11" font-weight="700">1166.08·(nk)^-1.354</text>
          <rect x="168" y="20" width="132" height="44" rx="6" fill="#101B2B" stroke="#34D399" stroke-opacity="0.45"/>
          <text x="180" y="38" fill="#9AADC4" font-family="JetBrains Mono" font-size="8">HELD-OUT ACCURACY</text>
          <text x="180" y="54" fill="#34D399" font-family="JetBrains Mono" font-size="11" font-weight="700">71.0% within ±1 L</text>
          <rect x="20" y="76" width="132" height="44" rx="6" fill="#101B2B" stroke="#9B8CFF" stroke-opacity="0.45"/>
          <text x="32" y="94" fill="#9AADC4" font-family="JetBrains Mono" font-size="8">ENTROPY AT ONSET</text>
          <text x="32" y="110" fill="#9B8CFF" font-family="JetBrains Mono" font-size="11" font-weight="700">Sub-Page (≤ 0.74)</text>
          <rect x="168" y="76" width="132" height="44" rx="6" fill="#101B2B" stroke="#FBBF24" stroke-opacity="0.45"/>
          <text x="180" y="94" fill="#9AADC4" font-family="JetBrains Mono" font-size="8">DE-BIASED SHOTS</text>
          <text x="180" y="110" fill="#FBBF24" font-family="JetBrains Mono" font-size="11" font-weight="700">M*=100 (98–100%)</text>
        </svg>
      `,
    },
    {
      num: '07',
      title: 'Limitations & Future Work',
      kicker: 'SCENE 07 · SCOPE & OPEN QUESTIONS',
      body: 'Results come from ideal noiseless statevector simulation; real NISQ hardware decoherence introduces noise-induced barren plateaus (NIBPs) that may compress usable depth. Moreover, while dense topologies show faster causal-cone spread, causal mechanism beyond empirical correlation remains an active avenue for investigation.',
      eq: '$$\\text{Ideal Statevector (}n \\le 20\\text{)} \\;\\longrightarrow\\; \\text{Future: Real Noisy Hardware \\& Mechanistic Bounds}$$',
      visual: `
        <svg viewBox="0 0 320 140" width="100%" height="auto" role="img" aria-label="Scope conditions and future directions">
          <rect x="18" y="22" width="284" height="32" rx="5" fill="#101B2B" stroke="#FBBF24" stroke-opacity="0.4"/>
          <text x="30" y="42" fill="#FBBF24" font-family="JetBrains Mono" font-size="9">Scope 1: Noiseless ideal simulation (NIBPs separate)</text>
          <rect x="18" y="62" width="284" height="32" rx="5" fill="#101B2B" stroke="#51D6F6" stroke-opacity="0.4"/>
          <text x="30" y="82" fill="#51D6F6" font-family="JetBrains Mono" font-size="9">Scope 2: Causal cone correlation ≠ proven mechanism</text>
          <rect x="18" y="102" width="284" height="32" rx="5" fill="#101B2B" stroke="#9B8CFF" stroke-opacity="0.4"/>
          <text x="30" y="122" fill="#9B8CFF" font-family="JetBrains Mono" font-size="9">Next: Experimental noise sweeps &amp; real backend tests</text>
        </svg>
      `,
    },
  ];

  let idx = 0;

  mount.innerHTML = `
    <div class="slideshow-shell" tabindex="0" aria-label="7-Scene Interactive Research Walkthrough (use Left and Right arrow keys)">
      <div class="slideshow-topbar">
        <div class="slideshow-pills" role="tablist" aria-label="Walkthrough scenes">
          ${SCENES.map((s, i) => `
            <button type="button" class="slide-pill ${i === 0 ? 'active' : ''}" data-slide="${i}" role="tab" aria-selected="${i === 0}">${s.num} · ${s.title}</button>
          `).join('')}
        </div>
        <div style="display:flex;align-items:center;gap:0.45rem;">
          <span class="mono" id="ss-counter" style="font-size:0.74rem;color:var(--accent);margin-right:0.35rem;">01 / 07</span>
          <button type="button" class="btn btn-sm" id="ss-prev" aria-label="Previous scene">&larr;</button>
          <button type="button" class="btn btn-sm btn-primary" id="ss-next" aria-label="Next scene">&rarr;</button>
        </div>
      </div>
      <div class="slideshow-progress-track"><div class="slideshow-progress-fill" id="ss-progress"></div></div>
      <div class="slideshow-viewport" id="ss-viewport">
        <div class="slideshow-track" id="ss-track">
          ${SCENES.map((s) => `
            <section class="research-slide">
              <div>
                <div class="mono" style="font-size:0.72rem;color:var(--accent);letter-spacing:0.1em;margin-bottom:0.45rem;">${s.kicker}</div>
                <h3 style="margin-top:0;font-size:1.55rem;">${s.title}</h3>
                <p style="font-size:0.94rem;color:var(--text-muted);margin-bottom:0.95rem;">${s.body}</p>
                <div style="padding:0.65rem 0.9rem;background:var(--bg-subtle);border:1px solid var(--border);border-radius:6px;overflow-x:auto;font-size:0.9rem;">
                  ${s.eq}
                </div>
              </div>
              <div class="slide-visual-bay">
                ${s.visual}
              </div>
            </section>
          `).join('')}
        </div>
      </div>
    </div>
  `;

  const track = document.getElementById('ss-track');
  const progress = document.getElementById('ss-progress');
  const counter = document.getElementById('ss-counter');
  const pills = Array.from(mount.querySelectorAll('.slide-pill'));
  const shell = mount.querySelector('.slideshow-shell');

  function goTo(nextIdx) {
    idx = (nextIdx + SCENES.length) % SCENES.length;
    track.style.transform = `translateX(-${idx * 100}%)`;
    progress.style.transform = `scaleX(${((idx + 1) / SCENES.length).toFixed(3)})`;
    counter.textContent = `${SCENES[idx].num} / 0${SCENES.length}`;
    pills.forEach((p, i) => {
      p.classList.toggle('active', i === idx);
      p.setAttribute('aria-selected', String(i === idx));
    });
  }

  pills.forEach((p) => p.addEventListener('click', () => goTo(Number(p.dataset.slide))));
  document.getElementById('ss-prev').addEventListener('click', () => goTo(idx - 1));
  document.getElementById('ss-next').addEventListener('click', () => goTo(idx + 1));

  shell.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') goTo(idx + 1);
    else if (e.key === 'ArrowLeft') goTo(idx - 1);
  });

  // Touch swipe support without blocking vertical scroll
  let touchStartX = 0;
  const vp = document.getElementById('ss-viewport');
  vp.addEventListener('touchstart', (e) => { touchStartX = e.touches[0].clientX; }, { passive: true });
  vp.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 48) goTo(dx < 0 ? idx + 1 : idx - 1);
  }, { passive: true });

  goTo(0);
  renderMath(mount);
}

/* ══════════════════════════════════════════════════════════════════════════
   PART A.1: INTERACTIVE RESEARCH EQUATION EXPLORER
   ══════════════════════════════════════════════════════════════════════════ */
export function initEquationExplorer(mountId) {
  const mount = document.getElementById(mountId);
  if (!mount) return;

  const TOKENS = {
    cost: {
      sym: 'C(θ)',
      title: 'Cost Function C(θ)',
      math: '$$C(\\boldsymbol{\\theta}) = \\langle 0^{\\otimes n} | U^\\dagger(\\boldsymbol{\\theta})\\, O_k\\, U(\\boldsymbol{\\theta}) | 0^{\\otimes n}\\rangle$$',
      role: 'Expectation value of the $k$-local Pauli-$Z$ observable minimized during variational optimization.',
      vqc: 'Evaluated at every circuit depth $L$ over $S = 50$ independent parameter draws to measure landscape flatness.',
      measured: 'Measured cleanly on PennyLane `lightning.qubit` (adjoint) and verified on Qiskit Aer `statevector`.',
      assump: 'Noiseless closed-system unitary evolution starting strictly from computational basis $|0\\rangle^{\\otimes n}$.',
    },
    ket0: {
      sym: '|0⊗ⁿ⟩',
      title: 'Initial Product Register |0⊗ⁿ⟩',
      math: '$$|\\psi_0\\rangle = |0\\rangle^{\\otimes n} \\in (\\mathbb{C}^2)^{\\otimes n}$$',
      role: 'Zero-entanglement computational ground state entering the $n$-qubit variational register ($n \\in [8, 20]$).',
      vqc: 'Standard starting state prior to applying the $L$ parameterized hardware-efficient layers.',
      measured: 'Deterministic initial state before random uniform rotations $R_Y(\\theta_{l,j})$.',
      assump: 'No state-preparation overhead or thermal excited-state initialization error.',
    },
    udagger: {
      sym: 'U†(θ)',
      title: 'Adjoint Ansatz Operator U†(θ)',
      math: '$$U^\\dagger(\\boldsymbol{\\theta}) = (U_L \\cdots U_1)^\\dagger = U_1^\\dagger \\cdots U_L^\\dagger$$',
      role: 'Reverses unitary evolution on the bra vector, forming the Heisenberg-picture observable $U^\\dagger O_k U$.',
      vqc: 'Determines how the observable $O_k$ spreads backwards across qubits—generating the **backward causal cone**!',
      measured: 'Each CNOT layer expands the backward cone fastest in All-to-All ($c=0.499$) and slowest in 1D Brick-Wall ($c=1.448$).',
      assump: 'Strictly unitary ($U^\\dagger U = I$); open-system decoherence breaks unitary reversibility.',
    },
    obs: {
      sym: 'O_k',
      title: 'k-Local Pauli-Z Observable O_k',
      math: '$$O_k = Z^{\\otimes k} \\otimes I^{\\otimes(n-k)}, \\qquad k = 2, \\dots, n$$',
      role: 'Bridges local cost functions ($k = 2$) smoothly into global cost functions ($k = n$) via support width $k$.',
      vqc: 'Acts non-trivially on contiguous qubits $q_0 \\dots q_{k-1}$ while leaving remaining $n-k$ qubits as Identity $I$.',
      measured: 'Shows $n$ and $k$ govern plateau onset symmetrically through their product $nk$ ($\\tau_{\\mathrm{BP}} = 1166.08(nk)^{-1.354}$).',
      assump: 'Tested on contiguous block $0\\dots k-1$; non-contiguous qubit subsets are outside current scope.',
    },
    u: {
      sym: 'U(θ)',
      title: 'Parameterized Ansatz U(θ)',
      math: '$$U(\\boldsymbol{\\theta}) = \\prod_{l=1}^{L} W_{\\text{ent}} \\left( \\bigotimes_{j=0}^{n-1} R_Y(\\theta_{l,j}) \\right), \\quad \\theta_{l,j} \\sim U[0, 2\\pi)$$',
      role: 'Hardware-efficient $L$-layer circuit with per-qubit $R_Y$ rotations and fixed CNOT entanglers ($S=50$ i.i.d. seeds).',
      vqc: 'Entangler pattern $W_{\\text{ent}}$ switches between 1D Brick-Wall (alternating even/odd), 2D Grid, and All-to-All.',
      measured: 'Total trainable parameter count per random circuit instance scales as $n \\times L$.',
      assump: 'Unconstrained uniform initialization $\\theta_{l,j} \\sim U[0, 2\\pi)$ without warm-start pretraining.',
    },
    grad: {
      sym: '∂C / ∂θ_{l,j}',
      title: 'Single-Parameter Cost Gradient',
      math: '$$g_{l,j}^{(s)} = \\frac{\\partial C^{(s)}}{\\partial \\theta_{l,j}}, \\qquad \\mathbb{E}_{\\boldsymbol{\\theta}}[\\partial_{\\theta_{l,j}} C] = 0$$',
      role: 'First-order gradient signal driving classical optimizers during VQA parameter updates.',
      vqc: 'Computed analytically via PennyLane `lightning.qubit` adjoint differentiation and cross-checked against Qiskit Aer.',
      measured: 'Under $M \\in [10^2, 10^4]$ finite shots, raw parameter-shift estimates suffer additive noise variance $\\approx \\frac{2-\\mathcal{O}_+^2-\\mathcal{O}_-^2}{4M}$.',
      assump: 'Zero analytical expectation value $\\mu = 0$ enables variance quantification around $0$.',
    },
    varpool: {
      sym: 'Var_pooled(L)',
      title: 'Pooled Ensemble Gradient Variance',
      math: '$$\\mathrm{Var}_{\\mathrm{pooled}}(L) = \\frac{1}{N_{\\mathrm{tot}} - \\mathrm{ddof}} \\sum_{s,l,j} \\left(\\frac{\\partial C^{(s)}}{\\partial \\theta_{l,j}} - \\mu\\right)^2$$',
      role: 'Empirical trainability diagnostic aggregated over $N_{\\mathrm{tot}} = S \\times n \\times L$ gradient components at depth $L$.',
      vqc: 'Decays log-linearly or sub-exponentially across depth $L$ until dropping below practical gradient resolution.',
      measured: 'Used identically across Figs 2, 5, and 7 (DDof = 1; cross-framework agreement $\\max|\\Delta\\mathrm{Var}| = 2.39 \\times 10^{-16}$).',
      assump: 'Pools across parameters $(l,j)$ and ensembles $s$ using raw gradients (without $|\\cdot|$ distortion).',
    },
    taubp: {
      sym: 'τ_BP',
      title: 'Operational Barren Plateau Onset Depth (τ_BP)',
      math: '$$\\tau_{\\mathrm{BP}} = \\min\\{ L \\in \\mathbb{N} : \\mathrm{Var}_{\\mathrm{pooled}}(L) < 10^{-2} \\}$$',
      role: 'First discrete circuit depth $L$ where pooled gradient variance falls below the $\\epsilon = 10^{-2}$ shot-noise threshold.',
      vqc: 'Turns asymptotic concentration theory into an actionable hardware layer budget $\\tau_{\\mathrm{BP}} = A(nk)^{-c}$.',
      measured: 'Repeatable within $\\pm 1$ layer across repeated seeds and recovered $98\\text{–}100\\%$ cleanly with $M^*=100$ de-biased shots.',
      assump: 'Fixes operational shot-noise bound at $10^{-2}$; smaller thresholds shift $\\tau_{\\mathrm{BP}}$ proportionally deeper.',
    },
  };

  let activeKey = 'varpool';

  mount.innerHTML = `
    <div class="eq-stage spotlight-surface">
      <div class="mono" style="font-size:0.72rem;color:var(--accent);letter-spacing:0.08em;margin-bottom:0.65rem;">
        CLICK OR HOVER ANY MATHEMATICAL COMPONENT TO INSPECT ITS ROLE IN THE MANUSCRIPT
      </div>

      <div class="eq-formula-bar" aria-label="Interactive objective equation">
        <button type="button" class="eq-token" data-tok="cost">C(θ)</button>
        <span class="eq-op">=</span>
        <button type="button" class="eq-token" data-tok="ket0">⟨0<sup>&otimes;n</sup>|</button>
        <button type="button" class="eq-token eq-token--violet" data-tok="udagger">U†(θ)</button>
        <button type="button" class="eq-token" data-tok="obs">O<sub>k</sub></button>
        <button type="button" class="eq-token eq-token--violet" data-tok="u">U(θ)</button>
        <button type="button" class="eq-token" data-tok="ket0">|0<sup>&otimes;n</sup>⟩</button>
        <span class="eq-op" style="margin:0 0.55rem;">|</span>
        <button type="button" class="eq-token eq-token--violet" data-tok="grad">∂C / ∂θ<sub>l,j</sub></button>
        <span class="eq-op">&rarr;</span>
        <button type="button" class="eq-token active" data-tok="varpool">Var<sub>pooled</sub>(L)</button>
        <span class="eq-op">&lt; 10⁻² &rArr;</span>
        <button type="button" class="eq-token" data-tok="taubp">τ<sub>BP</sub></button>
      </div>

      <div class="bento-asym" id="eq-detail-panel"></div>
    </div>
  `;

  const panel = document.getElementById('eq-detail-panel');
  const tokenBtns = Array.from(mount.querySelectorAll('.eq-token'));

  function selectToken(key) {
    activeKey = key;
    const t = TOKENS[key];
    tokenBtns.forEach((b) => b.classList.toggle('active', b.dataset.tok === key));
    panel.innerHTML = `
      <div class="card-subtle">
        <div class="mono" style="font-size:0.7rem;color:var(--accent);letter-spacing:0.08em;">FORMAL DEFINITION &amp; PHYSICAL ROLE</div>
        <h3 style="margin-top:0.3rem;">${t.title}</h3>
        <div style="padding:0.55rem 0.75rem;background:var(--bg-subtle);border:1px solid var(--border);border-radius:6px;margin-bottom:0.75rem;overflow-x:auto;">
          ${t.math}
        </div>
        <p style="font-size:0.89rem;color:var(--text);margin-bottom:0.45rem;"><strong>Role:</strong> ${t.role}</p>
        <p style="font-size:0.86rem;color:var(--text-muted);margin:0;"><strong>VQC Connection:</strong> ${t.vqc}</p>
      </div>
      <div class="card-subtle" style="display:flex;flex-direction:column;justify-content:space-between;">
        <div>
          <div class="mono" style="font-size:0.7rem;color:var(--accent-2);letter-spacing:0.08em;">MEASUREMENT &amp; SCOPE CONDITIONS</div>
          <p style="font-size:0.88rem;color:var(--text);margin:0.55rem 0;"><strong>What Is Measured:</strong> ${t.measured}</p>
          <p style="font-size:0.86rem;color:var(--text-muted);margin:0;"><strong>Scope / Assumptions:</strong> ${t.assump}</p>
        </div>
        <div class="mono" style="font-size:0.72rem;color:var(--text-muted);margin-top:0.85rem;padding-top:0.55rem;border-top:1px solid var(--border);">
          Ref: Manuscript Sections 3.1 – 3.4 &amp; Equations (1)–(3)
        </div>
      </div>
    `;
    renderMath(panel);
  }

  tokenBtns.forEach((btn) => {
    btn.addEventListener('click', () => selectToken(btn.dataset.tok));
    btn.addEventListener('mouseenter', () => selectToken(btn.dataset.tok));
    btn.addEventListener('focus', () => selectToken(btn.dataset.tok));
  });

  selectToken(activeKey);
}

/* ══════════════════════════════════════════════════════════════════════════
   PART A.2 & A.4: ANIMATED VARIATIONAL CIRCUIT & TOPOLOGY VISUALIZER
   ══════════════════════════════════════════════════════════════════════════ */
export function initCircuitTopologyExplorer(mountId) {
  const mount = document.getElementById(mountId);
  if (!mount) return;

  let topo = 'brickwall_1d'; // 'brickwall_1d' | 'grid_2d' | 'all_to_all'
  let nQubits = 6;
  let depth = 3;
  let kLocal = 4;
  let activeLayer = 0; // 0 = show initial |0>, 1..depth = highlighted progression
  let playing = false;
  let playTimer = null;
  let thetaOffset = 0.75; // visual sample seed shift

  function getLayerEdges(arch, n, lIdx) {
    const edges = [];
    if (arch === 'brickwall_1d') {
      // Exact BrickWall even (lIdx%2===0) vs odd (lIdx%2===1) matching from Manuscript Section 3.1 / Fig 1a
      const start = lIdx % 2 === 0 ? 0 : 1;
      for (let q = start; q < n - 1; q += 2) edges.push([q, q + 1]);
    } else if (arch === 'grid_2d') {
      const cols = n <= 4 ? 2 : n <= 6 ? 3 : 4;
      const rows = Math.ceil(n / cols);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const id = r * cols + c;
          if (id >= n) continue;
          if (c + 1 < cols && id + 1 < n) edges.push([id, id + 1]);
          if (r + 1 < rows && id + cols < n) edges.push([id, id + cols]);
        }
      }
    } else {
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) edges.push([i, j]);
      }
    }
    return edges;
  }

  // Compute exact backward causal cone reachability of O_k through L down to activeLayer
  function computeCausalConeSet(arch, n, k, upToLayer) {
    const reached = new Set(Array.from({ length: k }, (_, i) => i));
    for (let l = depth - 1; l >= Math.max(0, depth - upToLayer); l--) {
      const edges = getLayerEdges(arch, n, l);
      const next = new Set(reached);
      edges.forEach(([a, b]) => {
        if (reached.has(a) || reached.has(b)) {
          next.add(a);
          next.add(b);
        }
      });
      next.forEach((x) => reached.add(x));
    }
    return reached;
  }

  mount.innerHTML = `
    <div class="instrument-panel spotlight-surface">
      <div class="controls-row" style="justify-content:space-between;border-bottom:1px solid var(--border);padding-bottom:0.95rem;">
        <div style="display:flex;flex-wrap:wrap;gap:0.75rem;align-items:flex-end;">
          <div class="control-group">
            <label>TOPOLOGY</label>
            <div class="btn-row" style="margin-top:0;">
              <button type="button" class="btn btn-sm res-arch-btn btn-primary" data-arch="brickwall_1d">1D Brick-Wall</button>
              <button type="button" class="btn btn-sm res-arch-btn" data-arch="grid_2d">2D Grid</button>
              <button type="button" class="btn btn-sm res-arch-btn" data-arch="all_to_all">All-to-All</button>
            </div>
          </div>
          <div class="control-group">
            <label for="vc-n">QUBITS n</label>
            <select id="vc-n">
              <option value="4">n = 4</option>
              <option value="6" selected>n = 6 (Fig 1a / Fig 4)</option>
              <option value="8">n = 8</option>
              <option value="12">n = 12</option>
            </select>
          </div>
          <div class="control-group">
            <label for="vc-l">DEPTH L: <span id="vc-l-val">3</span></label>
            <input id="vc-l" type="range" min="1" max="6" step="1" value="3" style="width:105px;" />
          </div>
          <div class="control-group">
            <label for="vc-k">LOCALITY k: <span id="vc-k-val">4</span></label>
            <input id="vc-k" type="range" min="2" max="6" step="1" value="4" style="width:105px;" />
          </div>
        </div>

        <div class="btn-row" style="margin-top:0;">
          <button type="button" class="btn btn-sm btn-primary" id="vc-play">Animate Layers &#9654;</button>
          <button type="button" class="btn btn-sm" id="vc-step">Step Layer</button>
          <button type="button" class="btn btn-sm" id="vc-reseed">Sample θ ~ U[0,2π)</button>
        </div>
      </div>

      <div class="topo-dual-grid">
        <div class="card-subtle">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.45rem;">
            <span class="mono" style="font-size:0.7rem;color:var(--accent);letter-spacing:0.08em;">COUPLING GRAPH &amp; BACKWARD CAUSAL CONE</span>
            <span class="badge" id="vc-cone-badge">Cone: 4 / 6 qubits</span>
          </div>
          <svg id="vc-graph-svg" viewBox="0 0 320 215" width="100%" height="auto" style="display:block;"></svg>
          <p id="vc-graph-note" class="mono" style="font-size:0.73rem;color:var(--text-muted);margin:0.45rem 0 0;"></p>
        </div>

        <div class="card-subtle" style="overflow-x:auto;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.45rem;">
            <span class="mono" style="font-size:0.7rem;color:var(--accent-2);letter-spacing:0.08em;">ANSATZ CIRCUIT LAYERS (R_Y(θ) + CNOT + O_k)</span>
            <span class="badge badge-violet" id="vc-layer-badge">Full L = 3 Layers</span>
          </div>
          <svg id="vc-circuit-svg" viewBox="0 0 560 220" width="100%" height="auto" style="min-width:440px;display:block;"></svg>
        </div>
      </div>
    </div>
  `;

  function renderVisuals() {
    const layerLimit = activeLayer === 0 ? depth : activeLayer;
    const cone = computeCausalConeSet(topo, nQubits, kLocal, layerLimit);
    const activeLayerEdges = getLayerEdges(topo, nQubits, Math.max(0, layerLimit - 1));
    const fullEdges = topo === 'brickwall_1d'
      ? Array.from({ length: nQubits - 1 }, (_, i) => [i, i + 1])
      : getLayerEdges(topo, nQubits, 0);

    document.getElementById('vc-cone-badge').textContent = `Backward Cone: ${cone.size} / ${nQubits} qubits`;
    document.getElementById('vc-layer-badge').textContent = activeLayer === 0 ? `All ${depth} Layers Ready` : `Tracing Step ${activeLayer} / ${depth}`;

    // 1. Render Coupling Graph SVG
    const gSvg = document.getElementById('vc-graph-svg');
    const nodes = [];
    if (topo === 'brickwall_1d') {
      const y = 108;
      for (let i = 0; i < nQubits; i++) {
        nodes.push({ x: 32 + (i / (nQubits - 1)) * 256, y, q: i });
      }
    } else if (topo === 'grid_2d') {
      const cols = nQubits <= 4 ? 2 : nQubits <= 6 ? 3 : 4;
      const rows = Math.ceil(nQubits / cols);
      for (let i = 0; i < nQubits; i++) {
        const r = Math.floor(i / cols);
        const c = i % cols;
        nodes.push({
          x: 56 + (cols > 1 ? (c / (cols - 1)) * 208 : 104),
          y: 52 + (rows > 1 ? (r / (rows - 1)) * 110 : 55),
          q: i,
        });
      }
    } else {
      for (let i = 0; i < nQubits; i++) {
        const ang = (i / nQubits) * Math.PI * 2 - Math.PI / 2;
        nodes.push({ x: 160 + Math.cos(ang) * 78, y: 108 + Math.sin(ang) * 74, q: i });
      }
    }

    const edgeKey = (a, b) => `${Math.min(a, b)}-${Math.max(a, b)}`;
    const activeSet = new Set(activeLayerEdges.map(([a, b]) => edgeKey(a, b)));

    let graphHtml = '';
    fullEdges.forEach(([a, b]) => {
      const isAct = activeSet.has(edgeKey(a, b));
      graphHtml += `<line x1="${nodes[a].x.toFixed(1)}" y1="${nodes[a].y.toFixed(1)}" x2="${nodes[b].x.toFixed(1)}" y2="${nodes[b].y.toFixed(1)}" stroke="${isAct ? '#51D6F6' : '#9AADC4'}" stroke-opacity="${isAct ? 0.92 : 0.24}" stroke-width="${isAct ? 2.4 : 1.1}" />`;
    });

    nodes.forEach((nd) => {
      const inObs = nd.q < kLocal;
      const inCone = cone.has(nd.q);
      const strokeCol = inObs ? '#51D6F6' : inCone ? '#9B8CFF' : '#324455';
      const fillCol = inObs ? 'rgba(81,214,246,0.18)' : inCone ? 'rgba(155,140,255,0.18)' : '#101B2B';
      graphHtml += `
        <circle cx="${nd.x.toFixed(1)}" cy="${nd.y.toFixed(1)}" r="${nQubits > 8 ? 11 : 14}" fill="${fillCol}" stroke="${strokeCol}" stroke-width="${inCone ? 2 : 1.3}"/>
        <text x="${nd.x.toFixed(1)}" y="${(nd.y + 3.5).toFixed(1)}" text-anchor="middle" fill="#F1F5FC" font-family="JetBrains Mono" font-size="${nQubits > 8 ? 8 : 9.5}">q${nd.q}</text>
      `;
    });

    graphHtml += `
      <text x="12" y="204" fill="#51D6F6" font-family="JetBrains Mono" font-size="8.5">■ O_k support (q0..q${kLocal - 1})</text>
      <text x="166" y="204" fill="#9B8CFF" font-family="JetBrains Mono" font-size="8.5">■ Backward causal cone</text>
    `;
    gSvg.innerHTML = graphHtml;

    const noteEl = document.getElementById('vc-graph-note');
    if (topo === 'brickwall_1d') {
      noteEl.textContent = `1D Brick-Wall alternates Even (2j,2j+1) and Odd (2j+1,2j+2) pairs. ${activeLayer > 0 ? (layerLimit % 2 === 1 ? 'Active layer: EVEN matching.' : 'Active layer: ODD matching.') : `Cone grows gradually (~2 qubits/layer).`}`;
    } else if (topo === 'grid_2d') {
      noteEl.textContent = `2D Grid (${nQubits} qubits) couples horizontal + vertical lattice neighbors (${activeLayerEdges.length} CNOTs/layer), accelerating cone spread.`;
    } else {
      noteEl.textContent = `All-to-All couples every qubit pair (${(nQubits * (nQubits - 1)) / 2} CNOTs/layer): backward causal cone spans all ${nQubits} qubits in Layer 1.`;
    }

    // 2. Render Layer-by-Layer Ansatz Circuit SVG
    const cSvg = document.getElementById('vc-circuit-svg');
    const cH = Math.max(150, 42 + nQubits * 26);
    const layerW = 80;
    const startX = 56;
    const totalW = Math.max(560, startX + depth * layerW + 90);
    cSvg.setAttribute('viewBox', `0 0 ${totalW} ${cH}`);

    let cHtml = '';
    for (let q = 0; q < nQubits; q++) {
      const y = 32 + q * 24;
      const inObs = q < kLocal;
      cHtml += `<line x1="28" y1="${y}" x2="${totalW - 22}" y2="${y}" stroke="${inObs ? '#51D6F6' : '#9AADC4'}" stroke-opacity="${inObs ? 0.52 : 0.25}" stroke-width="1.3"/>`;
      cHtml += `<text x="6" y="${y + 3.5}" fill="#9AADC4" font-family="JetBrains Mono" font-size="9.5">q${q}</text>`;
      cHtml += `<rect x="${totalW - 44}" y="${y - 9}" width="22" height="18" rx="3" fill="${inObs ? 'rgba(81,214,246,0.2)' : '#101B2B'}" stroke="${inObs ? '#51D6F6' : '#324455'}"/>`;
      cHtml += `<text x="${totalW - 33}" y="${y + 3.5}" text-anchor="middle" fill="${inObs ? '#51D6F6' : '#64748b'}" font-family="JetBrains Mono" font-size="9">${inObs ? 'Z' : 'I'}</text>`;
    }

    for (let l = 0; l < depth; l++) {
      const lx = startX + l * layerW;
      const isHighlighted = activeLayer === l + 1;
      const isIncluded = activeLayer === 0 || l < activeLayer;
      const op = isIncluded ? 1.0 : 0.28;
      const subLbl = topo === 'brickwall_1d' ? (l % 2 === 0 ? 'Even' : 'Odd') : topo === 'grid_2d' ? '2D' : 'Full';

      cHtml += `<g opacity="${op}">`;
      cHtml += `<text x="${lx + 34}" y="14" text-anchor="middle" fill="${isHighlighted ? '#51D6F6' : '#9AADC4'}" font-family="JetBrains Mono" font-size="8">L${l + 1} (${subLbl})</text>`;
      if (isHighlighted) {
        cHtml += `<rect x="${lx - 6}" y="18" width="${layerW - 6}" height="${nQubits * 24 + 4}" rx="5" fill="rgba(81,214,246,0.06)" stroke="#51D6F6" stroke-opacity="0.45" stroke-dasharray="3 2"/>`;
      }

      for (let q = 0; q < nQubits; q++) {
        const y = 32 + q * 24;
        const ang = (((l * 1.3 + q * 0.9 + thetaOffset) % 6.28) / Math.PI).toFixed(1);
        cHtml += `<rect x="${lx}" y="${y - 9}" width="32" height="18" rx="3" fill="#101B2B" stroke="${isHighlighted ? '#51D6F6' : '#9B8CFF'}" stroke-width="1.2"/>`;
        cHtml += `<text x="${lx + 16}" y="${y + 3}" text-anchor="middle" fill="#F1F5FC" font-family="JetBrains Mono" font-size="7.2">${ang}π</text>`;
      }

      const edges = getLayerEdges(topo, nQubits, l);
      const maxDraw = topo === 'all_to_all' ? edges.slice(0, 14) : edges;
      maxDraw.forEach(([a, b], idx) => {
        const xC = lx + 44 + (topo === 'all_to_all' ? (idx % 3) * 8 : topo === 'grid_2d' ? (idx % 2) * 10 : 4);
        const ya = 32 + a * 24;
        const yb = 32 + b * 24;
        cHtml += `<line x1="${xC}" y1="${ya}" x2="${xC}" y2="${yb}" stroke="#51D6F6" stroke-opacity="0.72" stroke-width="1.3"/>`;
        cHtml += `<circle cx="${xC}" cy="${ya}" r="3.2" fill="#51D6F6"/>`;
        cHtml += `<circle cx="${xC}" cy="${yb}" r="5.5" fill="#101B2B" stroke="#51D6F6" stroke-width="1.2"/>`;
        cHtml += `<line x1="${xC - 3}" y1="${yb}" x2="${xC + 3}" y2="${yb}" stroke="#51D6F6" stroke-width="1"/>`;
        cHtml += `<line x1="${xC}" y1="${yb - 3}" x2="${xC}" y2="${yb + 3}" stroke="#51D6F6" stroke-width="1"/>`;
      });
      cHtml += `</g>`;
    }
    cSvg.innerHTML = cHtml;
  }

  mount.querySelectorAll('.res-arch-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      mount.querySelectorAll('.res-arch-btn').forEach((b) => b.classList.remove('btn-primary'));
      btn.classList.add('btn-primary');
      topo = btn.dataset.arch;
      renderVisuals();
    });
  });

  const nSel = document.getElementById('vc-n');
  const lInp = document.getElementById('vc-l');
  const kInp = document.getElementById('vc-k');
  nSel.addEventListener('change', () => {
    nQubits = Number(nSel.value);
    kInp.max = String(nQubits);
    if (kLocal > nQubits) {
      kLocal = nQubits;
      kInp.value = String(kLocal);
      document.getElementById('vc-k-val').textContent = String(kLocal);
    }
    renderVisuals();
  });
  lInp.addEventListener('input', () => {
    depth = Number(lInp.value);
    document.getElementById('vc-l-val').textContent = String(depth);
    if (activeLayer > depth) activeLayer = depth;
    renderVisuals();
  });
  kInp.addEventListener('input', () => {
    kLocal = Number(kInp.value);
    document.getElementById('vc-k-val').textContent = String(kLocal);
    renderVisuals();
  });

  document.getElementById('vc-step').addEventListener('click', () => {
    activeLayer = activeLayer >= depth ? 0 : activeLayer + 1;
    renderVisuals();
  });
  document.getElementById('vc-reseed').addEventListener('click', () => {
    thetaOffset = Math.random() * 6.28;
    renderVisuals();
  });

  const playBtn = document.getElementById('vc-play');
  playBtn.addEventListener('click', () => {
    playing = !playing;
    if (playTimer) clearInterval(playTimer);
    playBtn.textContent = playing ? 'Pause Animation' : 'Animate Layers ▶';
    if (playing) {
      if (activeLayer === 0) activeLayer = 1;
      renderVisuals();
      playTimer = setInterval(() => {
        activeLayer = activeLayer >= depth ? 1 : activeLayer + 1;
        renderVisuals();
      }, 900);
    }
  });

  renderVisuals();
}

/* ══════════════════════════════════════════════════════════════════════════
   PART A.3 & A.6: MANUSCRIPT FINDINGS & GRADIENT VARIANCE WORKBENCH
   ══════════════════════════════════════════════════════════════════════════ */
export function initFindingsWorkbench(mountId) {
  const mount = document.getElementById(mountId);
  if (!mount) return;

  let activeTab = 'fig2';
  let fig2Mode = 'n'; // 'n' (fixed k=2) | 'k' (fixed n=12)
  let fig6Sub = 'entropy'; // 'entropy' | 'fp' | 'parity' | 'shots'
  let simStatsText = '';

  mount.innerHTML = `
    <div class="instrument-panel spotlight-surface">
      <div class="tab-bar" role="tablist" aria-label="Manuscript findings datasets">
        <button type="button" class="tab-btn fw-tab active" data-tab="fig2">1. Gradient Variance Decay (Fig 2)</button>
        <button type="button" class="tab-btn fw-tab" data-tab="fig3">2. Frozen Power-Law &amp; Residuals (Fig 3)</button>
        <button type="button" class="tab-btn fw-tab" data-tab="fig5">3. Topologies &amp; Causal Cone (Fig 5)</button>
        <button type="button" class="tab-btn fw-tab" data-tab="fig67">4. Secondary Diagnostics &amp; Shots (Figs 6–7)</button>
      </div>
      <div id="fw-body"></div>
    </div>
  `;

  const body = document.getElementById('fw-body');

  // Helper: Draw responsive chart axis + hover tooltip cleanly
  function setupHiDPICanvas(id, cssH) {
    const c = document.getElementById(id);
    if (!c) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const w = c.parentElement?.clientWidth || 760;
    c.width = w * dpr;
    c.height = cssH * dpr;
    const ctx = c.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { canvas: c, ctx, w, h: cssH };
  }

  function themePalette() {
    const dark = document.documentElement.getAttribute('data-theme') !== 'light';
    return {
      grid: dark ? 'rgba(154,173,196,0.14)' : 'rgba(71,85,105,0.14)',
      axis: dark ? 'rgba(154,173,196,0.42)' : 'rgba(71,85,105,0.42)',
      txt: dark ? '#9AADC4' : '#4B5D75',
      txtBright: dark ? '#F1F5FC' : '#0B1324',
      red: dark ? '#F87171' : '#DC2626',
    };
  }

  function attachPointHover(canvas, tooltipId, points) {
    const tip = document.getElementById(tooltipId);
    if (!canvas || !tip) return;
    canvas.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      const mx = e.clientX - r.left;
      const my = e.clientY - r.top;
      let best = null;
      let bestD = 18;
      for (const pt of points) {
        const d = Math.hypot(mx - pt.px, my - pt.py);
        if (d < bestD) { bestD = d; best = pt; }
      }
      if (best) {
        tip.textContent = best.label;
        tip.style.left = `${best.px}px`;
        tip.style.top = `${Math.max(26, best.py - 8)}px`;
        tip.style.opacity = '1';
      } else {
        tip.style.opacity = '0';
      }
    });
    canvas.addEventListener('pointerleave', () => { tip.style.opacity = '0'; });
  }

  function renderFig2() {
    body.innerHTML = `
      <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:0.65rem;align-items:center;margin-bottom:0.85rem;">
        <div>
          <span class="badge badge-ok">Measured Manuscript Dataset (data/variance_curves.csv)</span>
          <span class="mono" style="font-size:0.74rem;color:var(--text-muted);margin-left:0.5rem;">1D Brick-Wall · PennyLane lightning.qubit · S = 50</span>
        </div>
        <div class="btn-row" style="margin-top:0;">
          <button type="button" class="btn btn-sm f2-mode ${fig2Mode === 'n' ? 'btn-primary' : ''}" data-m="n">Vary n (k = 2 fixed)</button>
          <button type="button" class="btn btn-sm f2-mode ${fig2Mode === 'k' ? 'btn-primary' : ''}" data-m="k">Vary k (n = 12 fixed)</button>
        </div>
      </div>

      <div class="chart-wrap">
        <canvas id="fw-fig2-canvas" style="width:100%;height:310px;display:block;cursor:crosshair;"></canvas>
        <div id="fw-fig2-tip" class="chart-tooltip"></div>
      </div>

      <!-- Clearly Separated Live Small-Register Browser Simulation -->
      <div class="card-subtle" style="margin-top:1.15rem;border-left:3px solid var(--accent-2);">
        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:0.5rem;align-items:center;">
          <div>
            <span class="badge badge-violet">Supplementary Live Browser Demo (quantum-core.js)</span>
            <h4 style="margin:0.35rem 0 0.2rem;">Run a Small-Register Gradient Variance Check In-Browser ($n \\in \\{2, 3\\}$)</h4>
            <p style="font-size:0.82rem;color:var(--text-muted);margin:0;">
              Distinguished from $n=8..20$ manuscript curves above: executes $S=12$ live random Brick-Wall circuits right in browser JS ($R_Y$ parameter-shift).
            </p>
          </div>
          <div style="display:flex;gap:0.5rem;align-items:center;">
            <select id="live-sim-n">
              <option value="2">n = 2, k = 2</option>
              <option value="3" selected>n = 3, k = 2</option>
            </select>
            <button type="button" class="btn btn-sm btn-primary" id="live-sim-run">Run Live Sample</button>
          </div>
        </div>
        <div id="live-sim-out" class="mono" style="font-size:0.78rem;color:var(--accent);margin-top:0.55rem;">${simStatsText || 'Click "Run Live Sample" to compute exact small-register pooled gradient variance live in your browser.'}</div>
      </div>
    `;

    body.querySelectorAll('.f2-mode').forEach((b) => b.addEventListener('click', () => {
      fig2Mode = b.dataset.m;
      renderFig2();
    }));

    document.getElementById('live-sim-run').addEventListener('click', () => {
      const nLive = Number(document.getElementById('live-sim-n').value);
      const S = 12;
      const results = [];
      for (let L = 1; L <= 4; L++) {
        const grads = [];
        for (let sIdx = 0; sIdx < S; sIdx++) {
          const thetas = Array.from({ length: L }, () => Array.from({ length: nLive }, () => Math.random() * Math.PI * 2));
          const evalCost = (th) => {
            let st = createBasisState(nLive, '0'.repeat(nLive));
            for (let l = 0; l < L; l++) {
              for (let q = 0; q < nLive; q++) st = applySingleQubitGate(st, nLive, q, ryMatrix(th[l][q]));
              const start = l % 2 === 0 ? 0 : 1;
              for (let q = start; q < nLive - 1; q += 2) st = applyCNOT(st, nLive, q, q + 1);
            }
            // <Z_0 Z_1> expectation (parity eigenvalue +1/-1)
            let exp = 0;
            for (let idx = 0; idx < st.length; idx++) {
              const p = st[idx].re * st[idx].re + st[idx].im * st[idx].im;
              const z0 = (idx >> (nLive - 1)) & 1 ? -1 : 1;
              const z1 = (idx >> (nLive - 2)) & 1 ? -1 : 1;
              exp += p * z0 * z1;
            }
            return exp;
          };
          for (let l = 0; l < L; l++) {
            for (let q = 0; q < nLive; q++) {
              const orig = thetas[l][q];
              thetas[l][q] = orig + Math.PI / 2;
              const fp = evalCost(thetas);
              thetas[l][q] = orig - Math.PI / 2;
              const fm = evalCost(thetas);
              thetas[l][q] = orig;
              grads.push(0.5 * (fp - fm));
            }
          }
        }
        const mean = grads.reduce((a, b) => a + b, 0) / grads.length;
        const v = grads.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, grads.length - 1);
        results.push(`L=${L}: ${v.toExponential(2)}`);
      }
      simStatsText = `Live Browser Parameter-Shift (n=${nLive}, k=2, S=${S}): ${results.join(' | ')}`;
      document.getElementById('live-sim-out').textContent = simStatsText;
    });

    const cv = setupHiDPICanvas('fw-fig2-canvas', 310);
    if (!cv) return;
    const { canvas, ctx, w, h } = cv;
    const pal = themePalette();
    const padL = 62, padR = 88, padT = 22, padB = 42;
    const pw = w - padL - padR;
    const ph = h - padT - padB;
    const minLog = Math.log10(8.5e-4), maxLog = Math.log10(1.5e-1);
    const mapX = (d) => padL + ((d - 1) / 29) * pw;
    const mapY = (v) => padT + ph - ((Math.log10(Math.max(v, 8.5e-4)) - minLog) / (maxLog - minLog)) * ph;

    ctx.font = '11px JetBrains Mono, monospace';
    [1e-3, 1e-2, 1e-1].forEach((val) => {
      const y = mapY(val);
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(padL + pw, y);
      ctx.strokeStyle = val === 1e-2 ? pal.red : pal.grid;
      if (val === 1e-2) ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = val === 1e-2 ? pal.red : pal.txt;
      ctx.textAlign = 'right';
      ctx.fillText(val === 1e-2 ? '10⁻² (ε)' : val === 1e-3 ? '10⁻³' : '10⁻¹', padL - 8, y + 4);
    });

    [1, 5, 10, 15, 20, 25, 30].forEach((d) => {
      const x = mapX(d);
      ctx.beginPath();
      ctx.moveTo(x, padT);
      ctx.lineTo(x, padT + ph);
      ctx.strokeStyle = pal.grid;
      ctx.stroke();
      ctx.fillStyle = pal.txt;
      ctx.textAlign = 'center';
      ctx.fillText(String(d), x, padT + ph + 18);
    });
    ctx.fillText('Circuit Depth (L)', padL + pw / 2, padT + ph + 35);

    const seriesColors = ['#51D6F6', '#34D399', '#FBBF24', '#F87171', '#9B8CFF', '#60A5FA', '#E879F9', '#9AADC4'];
    const dataMap = fig2Mode === 'n' ? RESEARCH_DATA.fig2_n : RESEARCH_DATA.fig2_k;
    const keys = Object.keys(dataMap);
    const hoverPts = [];

    keys.forEach((key, idx) => {
      const col = seriesColors[idx % seriesColors.length];
      const pts = dataMap[key];
      ctx.beginPath();
      pts.forEach(([d, v], i) => {
        const px = mapX(d), py = mapY(v);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.stroke();

      let crossed = false;
      pts.forEach(([d, v]) => {
        const px = mapX(d), py = mapY(v);
        const isTau = !crossed && v < 1e-2;
        if (isTau) crossed = true;
        ctx.beginPath();
        ctx.arc(px, py, isTau ? 5 : 2.3, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
        if (isTau) {
          ctx.strokeStyle = pal.txtBright;
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
        hoverPts.push({
          px, py,
          label: `${fig2Mode === 'n' ? `n=${key}, k=2` : `n=12, k=${key}`} · L=${d}, Var=${v.toExponential(3)}${isTau ? ' ★ Onset τ_BP' : ''}`,
        });
      });

      // Clean right-margin legend (never collides with curves)
      const lx = padL + pw + 12;
      const ly = padT + 14 + idx * 20;
      ctx.fillStyle = col;
      ctx.fillRect(lx, ly - 7, 10, 3);
      ctx.fillStyle = pal.txtBright;
      ctx.textAlign = 'left';
      ctx.fillText(fig2Mode === 'n' ? `n=${key}` : `k=${key}`, lx + 14, ly - 3);
    });

    attachPointHover(canvas, 'fw-fig2-tip', hoverPts);
  }

  function renderFig3() {
    body.innerHTML = `
      <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:0.5rem;align-items:center;margin-bottom:0.85rem;">
        <div>
          <span class="badge badge-ok">Frozen Calibration (N=21) &amp; Held-Out Validation (N=31)</span>
          <span class="mono" style="font-size:0.75rem;color:var(--accent);margin-left:0.5rem;">τ_BP = 1166.08 · (nk)⁻¹·³⁵⁴</span>
        </div>
        <span class="mono" style="font-size:0.74rem;color:var(--text-muted);">71.0% within ±1 layer · Bias +0.81 layers</span>
      </div>

      <div class="grid-2">
        <div class="chart-wrap">
          <div class="mono" style="font-size:0.72rem;color:var(--accent);margin-bottom:0.35rem;">(a) LOG-LOG SCALING ACROSS REGISTER SIZES (n=8..20)</div>
          <canvas id="fw-fig3a-canvas" style="width:100%;height:265px;display:block;cursor:crosshair;"></canvas>
          <div id="fw-fig3a-tip" class="chart-tooltip"></div>
        </div>
        <div class="chart-wrap">
          <div class="mono" style="font-size:0.72rem;color:var(--accent-2);margin-bottom:0.35rem;">(b) GENERALIZATION RESIDUALS (τ_obs − τ_pred)</div>
          <canvas id="fw-fig3b-canvas" style="width:100%;height:265px;display:block;cursor:crosshair;"></canvas>
          <div id="fw-fig3b-tip" class="chart-tooltip"></div>
        </div>
      </div>

      <div class="grid-3" style="margin-top:1rem;">
        <div class="card-subtle"><div class="mono" style="font-size:0.68rem;color:var(--text-muted);">TRAINING (n ≤ 12, N=21)</div><div class="mono" style="font-size:0.88rem;color:var(--accent);">log R² = 0.875 · MAE = 1.83 L</div></div>
        <div class="card-subtle"><div class="mono" style="font-size:0.68rem;color:var(--text-muted);">HELD-OUT 1 (n=14,16, N=19)</div><div class="mono" style="font-size:0.88rem;color:var(--ok);">R² = 0.874 · MAE = 0.95 L (68.4% ±1L)</div></div>
        <div class="card-subtle"><div class="mono" style="font-size:0.68rem;color:var(--text-muted);">HELD-OUT 2 (n=18,20, N=12)</div><div class="mono" style="font-size:0.88rem;color:var(--warn);">R² = 0.834 · MAE = 1.025 L (75.0% ±1L)</div></div>
      </div>
    `;

    const pal = themePalette();
    const { A, c, train, held1, held2 } = RESEARCH_DATA.fig3;

    // Panel A: Log-Log
    const cvA = setupHiDPICanvas('fw-fig3a-canvas', 265);
    if (cvA) {
      const { canvas, ctx, w, h } = cvA;
      const padL = 44, padR = 16, padT = 16, padB = 34;
      const pw = w - padL - padR, ph = h - padT - padB;
      const minX = Math.log10(13), maxX = Math.log10(250);
      const minY = Math.log10(0.8), maxY = Math.log10(28);
      const mx = (v) => padL + ((Math.log10(v) - minX) / (maxX - minX)) * pw;
      const my = (v) => padT + ph - ((Math.log10(Math.max(0.8, v)) - minY) / (maxY - minY)) * ph;

      ctx.font = '10.5px JetBrains Mono, monospace';
      [20, 50, 100, 200].forEach((val) => {
        const x = mx(val);
        ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, padT + ph); ctx.strokeStyle = pal.grid; ctx.stroke();
        ctx.fillStyle = pal.txt; ctx.textAlign = 'center'; ctx.fillText(String(val), x, padT + ph + 15);
      });
      [1, 2, 5, 10, 20].forEach((val) => {
        const y = my(val);
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + pw, y); ctx.strokeStyle = pal.grid; ctx.stroke();
        ctx.fillStyle = pal.txt; ctx.textAlign = 'right'; ctx.fillText(String(val), padL - 6, y + 3.5);
      });
      ctx.textAlign = 'center'; ctx.fillText('Composite Product (nk)', padL + pw / 2, padT + ph + 30);

      // Frozen line
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const nk = 15 * Math.pow(235 / 15, i / 40);
        const yPred = A * Math.pow(nk, -c);
        if (i === 0) ctx.moveTo(mx(nk), my(yPred));
        else ctx.lineTo(mx(nk), my(yPred));
      }
      ctx.strokeStyle = pal.red; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.restore();

      const pts = [];
      const plotSet = (arr, col, lbl) => arr.forEach(([n, k, nk, tau, res]) => {
        const px = mx(nk), py = my(tau);
        ctx.beginPath(); ctx.arc(px, py, 4.2, 0, Math.PI * 2);
        ctx.fillStyle = col; ctx.fill();
        pts.push({ px, py, label: `${lbl} (n=${n}, k=${k}, nk=${nk}) → τ_BP = ${tau}` });
      });
      plotSet(train, '#51D6F6', 'Train');
      plotSet(held1, '#34D399', 'Held-Out 1');
      plotSet(held2, '#FBBF24', 'Held-Out 2');
      attachPointHover(canvas, 'fw-fig3a-tip', pts);
    }

    // Panel B: Residuals
    const cvB = setupHiDPICanvas('fw-fig3b-canvas', 265);
    if (cvB) {
      const { canvas, ctx, w, h } = cvB;
      const padL = 40, padR = 16, padT = 16, padB = 34;
      const pw = w - padL - padR, ph = h - padT - padB;
      const minX = Math.log10(22), maxX = Math.log10(250);
      const mx = (v) => padL + ((Math.log10(v) - minX) / (maxX - minX)) * pw;
      const my = (v) => padT + ph - ((v + 4.2) / 8.4) * ph;

      // +-1 layer band
      ctx.fillStyle = 'rgba(81,214,246,0.08)';
      ctx.fillRect(padL, my(1), pw, my(-1) - my(1));
      ctx.font = '10.5px JetBrains Mono, monospace';
      [-3, -1, 0, 1, 3].forEach((val) => {
        const y = my(val);
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + pw, y);
        ctx.strokeStyle = val === 0 ? pal.axis : pal.grid; ctx.stroke();
        ctx.fillStyle = pal.txt; ctx.textAlign = 'right'; ctx.fillText(String(val), padL - 6, y + 3.5);
      });
      [30, 50, 100, 200].forEach((val) => {
        const x = mx(val);
        ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, padT + ph); ctx.strokeStyle = pal.grid; ctx.stroke();
        ctx.fillStyle = pal.txt; ctx.textAlign = 'center'; ctx.fillText(String(val), x, padT + ph + 15);
      });
      ctx.textAlign = 'center'; ctx.fillText('Composite Product (nk)', padL + pw / 2, padT + ph + 30);

      const pts = [];
      const drawRes = (arr, col, lbl) => arr.forEach(([n, k, nk, tau, res]) => {
        const px = mx(nk), py = my(res);
        ctx.beginPath(); ctx.arc(px, py, 4.2, 0, Math.PI * 2);
        ctx.fillStyle = col; ctx.fill();
        pts.push({ px, py, label: `${lbl} (n=${n}, k=${k}, nk=${nk}) → τ_obs=${tau}, err=${res > 0 ? '+' : ''}${res}` });
      });
      drawRes(held1, '#34D399', 'Held-Out 1');
      drawRes(held2, '#FBBF24', 'Held-Out 2');
      attachPointHover(canvas, 'fw-fig3b-tip', pts);
    }
  }

  function renderFig5() {
    const fits = RESEARCH_DATA.arch_fits;
    body.innerHTML = `
      <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:0.5rem;align-items:center;margin-bottom:0.85rem;">
        <span class="badge badge-accent">Table 1 &amp; Fig 5: Topology Scaling ($n \\le 12$) vs. Causal Cone Saturation</span>
        <span class="mono" style="font-size:0.74rem;color:var(--text-muted);">Association with causal-cone speed (observation != causation)</span>
      </div>

      <div class="grid-2">
        <div class="chart-wrap">
          <div class="mono" style="font-size:0.72rem;color:var(--accent);margin-bottom:0.35rem;">(a) LOG-LOG ARCHITECTURE SCALING (τ_BP vs nk)</div>
          <canvas id="fw-fig5a-canvas" style="width:100%;height:265px;display:block;cursor:crosshair;"></canvas>
          <div id="fw-fig5a-tip" class="chart-tooltip"></div>
        </div>
        <div class="chart-wrap">
          <div class="mono" style="font-size:0.72rem;color:var(--accent-2);margin-bottom:0.35rem;">(b) τ_BP VS BACKWARD CAUSAL CONE SATURATION DEPTH</div>
          <canvas id="fw-fig5b-canvas" style="width:100%;height:265px;display:block;cursor:crosshair;"></canvas>
          <div id="fw-fig5b-tip" class="chart-tooltip"></div>
        </div>
      </div>

      <div class="table-wrap" style="margin-top:1rem;">
        <table>
          <thead><tr><th>Architecture</th><th>Prefactor A</th><th>Exponent c [95% CI]</th><th>Log R²</th><th>Held-Out MAE</th></tr></thead>
          <tbody>
            <tr><td><strong>1D Brick-Wall (Baseline)</strong></td><td>1166.08</td><td>1.354 (Frozen n ≤ 12)</td><td>0.875</td><td>0.95 / 1.025</td></tr>
            ${['brickwall_1d', 'grid_2d', 'all_to_all'].map((k) => {
              const f = fits[k];
              return `<tr><td><strong>${ARCH_META[k].label} (Indep.)</strong></td><td>${f.A}</td><td>${f.c.toFixed(3)} [${f.c_low.toFixed(2)}, ${f.c_high.toFixed(2)}]</td><td>${f.r2_log.toFixed(3)}</td><td>${f.mae_heldout.toFixed(3)}</td></tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;

    const pal = themePalette();
    const cvA = setupHiDPICanvas('fw-fig5a-canvas', 265);
    if (cvA) {
      const { canvas, ctx, w, h } = cvA;
      const padL = 44, padR = 16, padT = 16, padB = 34;
      const pw = w - padL - padR, ph = h - padT - padB;
      const minX = Math.log10(13), maxX = Math.log10(160);
      const minY = Math.log10(0.85), maxY = Math.log10(26);
      const mx = (v) => padL + ((Math.log10(v) - minX) / (maxX - minX)) * pw;
      const my = (v) => padT + ph - ((Math.log10(Math.max(0.85, v)) - minY) / (maxY - minY)) * ph;

      ctx.font = '10.5px JetBrains Mono, monospace';
      [20, 50, 100].forEach((val) => {
        const x = mx(val); ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, padT + ph); ctx.strokeStyle = pal.grid; ctx.stroke();
        ctx.fillStyle = pal.txt; ctx.textAlign = 'center'; ctx.fillText(String(val), x, padT + ph + 15);
      });
      [1, 2, 5, 10, 20].forEach((val) => {
        const y = my(val); ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + pw, y); ctx.strokeStyle = pal.grid; ctx.stroke();
        ctx.fillStyle = pal.txt; ctx.textAlign = 'right'; ctx.fillText(String(val), padL - 6, y + 3.5);
      });

      const pts = [];
      ['brickwall_1d', 'grid_2d', 'all_to_all'].forEach((arch, idx) => {
        const f = fits[arch];
        const col = ARCH_META[arch].color;
        ctx.beginPath();
        for (let i = 0; i <= 30; i++) {
          const nk = 16 * Math.pow(144 / 16, i / 30);
          const y = f.A * Math.pow(nk, -f.c);
          if (i === 0) ctx.moveTo(mx(nk), my(y)); else ctx.lineTo(mx(nk), my(y));
        }
        ctx.strokeStyle = col; ctx.lineWidth = 1.9; ctx.stroke();
        RESEARCH_DATA.arch_pts[arch].forEach(([n, k, nk, tau]) => {
          const px = mx(nk), py = my(tau);
          ctx.beginPath(); ctx.arc(px, py, 3.6, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
          pts.push({ px, py, label: `${ARCH_META[arch].label} (n=${n}, k=${k}, nk=${nk}) → τ=${tau}` });
        });
        ctx.fillStyle = col; ctx.textAlign = 'left';
        ctx.fillText(`${ARCH_META[arch].label} (c=${f.c.toFixed(2)})`, padL + pw - 165, padT + 14 + idx * 15);
      });
      attachPointHover(canvas, 'fw-fig5a-tip', pts);
    }

    const cvB = setupHiDPICanvas('fw-fig5b-canvas', 265);
    if (cvB) {
      const { canvas, ctx, w, h } = cvB;
      const padL = 42, padR = 16, padT = 16, padB = 34;
      const pw = w - padL - padR, ph = h - padT - padB;
      const mx = (v) => padL + ((v + 0.5) / 16) * pw;
      const my = (v) => padT + ph - (v / 27) * ph;

      ctx.font = '10.5px JetBrains Mono, monospace';
      [0, 5, 10, 15].forEach((val) => {
        const x = mx(val); ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, padT + ph); ctx.strokeStyle = pal.grid; ctx.stroke();
        ctx.fillStyle = pal.txt; ctx.textAlign = 'center'; ctx.fillText(String(val), x, padT + ph + 15);
      });
      [0, 5, 10, 15, 20, 25].forEach((val) => {
        const y = my(val); ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + pw, y); ctx.strokeStyle = pal.grid; ctx.stroke();
        ctx.fillStyle = pal.txt; ctx.textAlign = 'right'; ctx.fillText(String(val), padL - 6, y + 3.5);
      });
      ctx.save(); ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(mx(0), my(0)); ctx.lineTo(mx(15), my(15));
      ctx.strokeStyle = pal.axis; ctx.stroke(); ctx.restore();

      const pts = [];
      ['brickwall_1d', 'grid_2d', 'all_to_all'].forEach((arch) => {
        const col = ARCH_META[arch].color;
        RESEARCH_DATA.cone_pts[arch].forEach(([n, k, sat, tau]) => {
          const px = mx(sat), py = my(tau);
          ctx.beginPath(); ctx.arc(px, py, 3.6, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
          pts.push({ px, py, label: `${ARCH_META[arch].label} (n=${n}, k=${k}) → d_cone=${sat}, τ_BP=${tau}` });
        });
      });
      attachPointHover(canvas, 'fw-fig5b-tip', pts);
    }
    renderMath(body);
  }

  function renderFig67() {
    body.innerHTML = `
      <div class="btn-row" style="margin-top:0;margin-bottom:1rem;">
        <button type="button" class="btn btn-sm f67-sub ${fig6Sub === 'entropy' ? 'btn-primary' : ''}" data-s="entropy">Fig 6a · Entanglement Entropy</button>
        <button type="button" class="btn btn-sm f67-sub ${fig6Sub === 'fp' ? 'btn-primary' : ''}" data-s="fp">Fig 6b · Frame Potential (n=14)</button>
        <button type="button" class="btn btn-sm f67-sub ${fig6Sub === 'parity' ? 'btn-primary' : ''}" data-s="parity">Fig 7a · PennyLane vs Qiskit</button>
        <button type="button" class="btn btn-sm f67-sub ${fig6Sub === 'shots' ? 'btn-primary' : ''}" data-s="shots">Fig 7b · Finite-Shot De-Biasing</button>
      </div>
      <div class="chart-wrap">
        <canvas id="fw-fig67-canvas" style="width:100%;height:285px;display:block;cursor:crosshair;"></canvas>
        <div id="fw-fig67-tip" class="chart-tooltip"></div>
      </div>
      <div id="fw-fig67-note" class="notice" style="margin-top:0.85rem;margin-bottom:0;"></div>
    `;
    body.querySelectorAll('.f67-sub').forEach((b) => b.addEventListener('click', () => {
      fig6Sub = b.dataset.s;
      renderFig67();
    }));

    const pal = themePalette();
    const cv = setupHiDPICanvas('fw-fig67-canvas', 285);
    if (!cv) return;
    const { canvas, ctx, w, h } = cv;
    const noteEl = document.getElementById('fw-fig67-note');
    const padL = 54, padR = 22, padT = 20, padB = 38;
    const pw = w - padL - padR, ph = h - padT - padB;
    const pts = [];
    ctx.font = '10.5px JetBrains Mono, monospace';

    if (fig6Sub === 'entropy') {
      const mx = (v) => padL + (v / 22.5) * pw;
      const my = (v) => padT + ph - (v / 1.15) * ph;
      ctx.fillStyle = 'rgba(154,173,196,0.12)';
      ctx.fillRect(padL, my(0.90), pw, my(0.82) - my(0.90));
      [0, 0.25, 0.5, 0.75, 1.0].forEach((v) => {
        const y = my(v); ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + pw, y); ctx.strokeStyle = pal.grid; ctx.stroke();
        ctx.fillStyle = pal.txt; ctx.textAlign = 'right'; ctx.fillText(v.toFixed(2), padL - 6, y + 3.5);
      });
      [0, 5, 10, 15, 20].forEach((v) => {
        const x = mx(v); ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, padT + ph); ctx.strokeStyle = pal.grid; ctx.stroke();
        ctx.fillStyle = pal.txt; ctx.textAlign = 'center'; ctx.fillText(String(v), x, padT + ph + 16);
      });
      ['brickwall_1d', 'grid_2d', 'all_to_all'].forEach((arch) => {
        const col = ARCH_META[arch].color;
        RESEARCH_DATA.ent_pts[arch].forEach(([n, k, tau, sNorm]) => {
          const px = mx(tau), py = my(sNorm);
          ctx.beginPath(); ctx.arc(px, py, 3.8, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
          pts.push({ px, py, label: `${ARCH_META[arch].label} (n=${n}, k=${k}) · τ=${tau}, S/Smax=${sNorm}` });
        });
      });
      noteEl.innerHTML = '<strong>Sub-Page Onset:</strong> Entanglement tracks onset cleanly ($\\rho \\ge 0.900,\\ p < 10^{-11}$ across topologies), yet $S(\\tau_{\\mathrm{BP}})/S_{\\max} \\le 0.74$ everywhere—well below the Page value ($0.82\\text{–}0.90$).';
    } else if (fig6Sub === 'fp') {
      const mx = (L) => padL + ((L - 1) / 17) * pw;
      const my = (r) => padT + ph - ((Math.log10(Math.max(0.8, r)) - Math.log10(0.75)) / (Math.log10(2200) - Math.log10(0.75))) * ph;
      [1, 2, 10, 100, 1000].forEach((v) => {
        const y = my(v); ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + pw, y);
        ctx.strokeStyle = v <= 2 ? pal.axis : pal.grid; ctx.stroke();
        ctx.fillStyle = pal.txt; ctx.textAlign = 'right'; ctx.fillText(String(v), padL - 6, y + 3.5);
      });
      ['brickwall_1d', 'grid_2d', 'all_to_all'].forEach((arch) => {
        const col = ARCH_META[arch].color;
        const { tau_k2, curve } = RESEARCH_DATA.fp_curves[arch];
        ctx.beginPath();
        curve.forEach(([L, ratio], i) => {
          if (i === 0) ctx.moveTo(mx(L), my(ratio)); else ctx.lineTo(mx(L), my(ratio));
        });
        ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
        curve.forEach(([L, ratio]) => {
          const isStar = L === tau_k2;
          ctx.beginPath(); ctx.arc(mx(L), my(ratio), isStar ? 5.5 : 2.5, 0, Math.PI * 2);
          ctx.fillStyle = col; ctx.fill();
          if (isStar) { ctx.strokeStyle = pal.txtBright; ctx.lineWidth = 1.4; ctx.stroke(); }
          pts.push({ px: mx(L), py: my(ratio), label: `${ARCH_META[arch].label} n=14, L=${L}: F₂/F_Haar=${ratio}${isStar ? ' ★ τ_BP (k=2)' : ''}` });
        });
      });
      noteEl.innerHTML = '<strong>Pre-Haar Initiation:</strong> Stars denote $\\tau_{\\mathrm{BP}}$ ($k=2, n=14$). At onset, $\\mathcal{F}_2/\\mathcal{F}_{2,\\mathrm{Haar}} \\approx 2.2\\text{–}5.3$ ($2.3\\text{–}29.5$ across $k\\le 4$), preceding state 2-design convergence ($\\le 2.0$) in $78\\text{–}86\\%$ of all tested circuits.';
    } else if (fig6Sub === 'parity') {
      const minV = Math.log10(5e-3), maxV = Math.log10(8.5e-2);
      const mp = (v) => padL + ((Math.log10(v) - minV) / (maxV - minV)) * pw;
      const mpy = (v) => padT + ph - ((Math.log10(v) - minV) / (maxV - minV)) * ph;
      ctx.save(); ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(mp(5.2e-3), mpy(5.2e-3)); ctx.lineTo(mp(8e-2), mpy(8e-2)); ctx.strokeStyle = pal.axis; ctx.stroke(); ctx.restore();
      [0.01, 0.02, 0.05].forEach((v) => {
        ctx.fillStyle = pal.txt; ctx.textAlign = 'center'; ctx.fillText(String(v), mp(v), padT + ph + 16);
        ctx.textAlign = 'right'; ctx.fillText(String(v), padL - 6, mpy(v) + 3.5);
      });
      RESEARCH_DATA.parity_pts.forEach(([cfg, n, k, d, vpl, vqk, diff]) => {
        const px = mp(vpl), py = mpy(vqk);
        ctx.beginPath(); ctx.arc(px, py, 4, 0, Math.PI * 2); ctx.fillStyle = '#51D6F6'; ctx.fill();
        pts.push({ px, py, label: `${cfg} L=${d}: PL=${vpl.toExponential(3)}, QK=${vqk.toExponential(3)} (|Δ|=${diff})` });
      });
      noteEl.innerHTML = '<strong>Exact Implementation Invariance (N = 39):</strong> PennyLane adjoint vs. Qiskit Aer statevector yields $r = 1.000000,\\ R^2 = 1.000000,\\ \\max|\\Delta\\mathrm{Var}| = 2.39 \\times 10^{-16},\\ \\Delta\\tau_{\\mathrm{BP}} = 0$.';
    } else {
      const mx = (m) => padL + ((Math.log10(m) - Math.log10(70)) / (Math.log10(14000) - Math.log10(70))) * pw;
      const my = (p) => padT + ph - (p / 108) * ph;
      ctx.save(); ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(padL, my(95)); ctx.lineTo(padL + pw, my(95)); ctx.strokeStyle = pal.axis; ctx.stroke(); ctx.restore();
      [100, 1000, 10000].forEach((m) => { ctx.fillStyle = pal.txt; ctx.textAlign = 'center'; ctx.fillText(`M=${m}`, mx(m), padT + ph + 16); });
      [0, 50, 95, 100].forEach((p) => { ctx.fillStyle = pal.txt; ctx.textAlign = 'right'; ctx.fillText(`${p}%`, padL - 6, my(p) + 3.5); });
      const cols = ['#F87171', '#34D399', '#FBBF24', '#51D6F6'];
      RESEARCH_DATA.shots_pts.forEach((s, idx) => {
        const col = cols[idx];
        ctx.beginPath();
        s.pts.forEach(([m, pr], i) => { if (i === 0) ctx.moveTo(mx(m), my(pr)); else ctx.lineTo(mx(m), my(pr)); });
        ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
        s.pts.forEach(([m, pr]) => {
          const px = mx(m), py = my(pr);
          ctx.beginPath(); ctx.arc(px, py, 4.2, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
          pts.push({ px, py, label: `${s.config} (${s.estimator}, τ=${s.tau_exact}) · M=${m}: ${pr}% recovery` });
        });
      });
      noteEl.innerHTML = '<strong>Finite-Shot De-Biasing:</strong> Plug-in subtraction of the parameter-shift shot bias recovers exact $\\tau_{\\mathrm{BP}}$ in $98\\text{–}100\\%$ of trials at just $M^* = 100$ shots (vs. $M^*=1000\\text{–}10{,}000$ raw).';
    }
    attachPointHover(canvas, 'fw-fig67-tip', pts);
    renderMath(noteEl);
  }

  function renderActiveTab() {
    if (activeTab === 'fig2') renderFig2();
    else if (activeTab === 'fig3') renderFig3();
    else if (activeTab === 'fig5') renderFig5();
    else renderFig67();
  }

  mount.querySelectorAll('.fw-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      mount.querySelectorAll('.fw-tab').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeTab = btn.dataset.tab;
      renderActiveTab();
    });
  });

  renderActiveTab();
  window.addEventListener('resize', renderActiveTab, { passive: true });
  window.addEventListener('themechange', renderActiveTab);
}

/* ══════════════════════════════════════════════════════════════════════════
   PART A.5: INTERACTIVE 8-STEP EXPERIMENTAL & DUAL-BACKEND WORKFLOW
   ══════════════════════════════════════════════════════════════════════════ */
export function initPipelineExplorer(mountId) {
  const mount = document.getElementById(mountId);
  if (!mount) return;

  const STEPS = [
    { n: '01', name: 'Ansatz Construction', desc: 'Initialize |0⟩^⊗n and apply L layers of R_Y(θ_{l,j}) plus CNOT coupling in 1D Brick-Wall, 2D Grid, or All-to-All geometry.', impl: 'BrickWallAnsatz / LongRangeAnsatz in QuantumExperiments; exact connected 2D Grid & All-to-All in notebook7/8.' },
    { n: '02', name: 'θ Initialization', desc: 'Draw S = 50 independent i.i.d. parameter matrices θ_{l,j} ~ U[0, 2π) per (n, k, L) cell.', impl: 'Random seeded sweeps in barren-plateau-research generating 1,200 baseline variance rows.' },
    { n: '03', name: 'Circuit Execution', desc: 'Execute ideal noiseless unitary evolution up to n = 20 qubits via PennyLane lightning.qubit.', impl: 'PennyLane lightning.qubit (paper baseline) cross-checked against Qiskit Aer statevector (checkpoint12).' },
    { n: '04', name: 'Observable Expectation', desc: 'Measure Pauli-Z string O_k = Z^⊗k ⊗ I^⊗(n-k) acting on the first k contiguous qubits (k = 2..n).', impl: 'Maps smoothly from local k=2 cost to global k=n cost; Qiskit uses little-endian bit ordering.' },
    { n: '05', name: 'Gradient Extraction', desc: 'Compute exact partial derivatives ∂C/∂θ_{l,j} across all n × L trainable angles.', impl: 'PennyLane adjoint differentiation (paper sweeps); Qiskit parameter-shift rule tested in QuantumExperiments & checkpoint12.' },
    { n: '06', name: 'Pooled Variance', desc: 'Pool all N_tot = S × n × L gradient components to compute Var_pooled(L) with μ = 0.', impl: 'Identical raw-gradient variance definition enforced across paper Figs 2–7 (no np.abs distortion).' },
    { n: '07', name: 'Threshold Detection', desc: 'Find minimum depth τ_BP = min{L ∈ N : Var_pooled(L) < 10⁻²}. Repeatability ±1 layer.', impl: 'Replaces noisy 1/α exponential fits rejected in earlier notebook03/k-over-n collapse tests.' },
    { n: '08', name: 'Validation & Diagnostics', desc: 'Fit frozen power law (n≤12), evaluate N=31 held-out points (n≤20), and verify entropy, frame potential & shot de-biasing.', impl: 'Compiled directly from verified datasets in generate_paper_figures.py and manuscript Figs 2–7.' },
  ];

  let cur = 0;
  mount.innerHTML = `
    <div class="instrument-panel spotlight-surface">
      <div class="mono" style="font-size:0.72rem;color:var(--accent);letter-spacing:0.08em;margin-bottom:0.75rem;">
        EXPERIMENTAL METHODOLOGY PIPELINE (FIG 1c) — SELECT A STAGE TO INSPECT BACKENDS &amp; SCOPE
      </div>
      <div class="pipeline-steps">
        ${STEPS.map((s, i) => `
          <button type="button" class="pipeline-btn ${i === 0 ? 'active' : ''}" data-step="${i}">
            <div class="mono" style="font-size:0.68rem;color:var(--accent);">STEP ${s.n}</div>
            <div style="font-family:var(--font-display);font-weight:600;font-size:0.86rem;margin-top:0.15rem;">${s.name}</div>
          </button>
        `).join('')}
      </div>
      <div class="card-subtle" id="pipe-detail"></div>
    </div>
  `;

  const det = document.getElementById('pipe-detail');
  const btns = Array.from(mount.querySelectorAll('.pipeline-btn'));

  function showStep(i) {
    cur = i;
    btns.forEach((b, idx) => b.classList.toggle('active', idx === i));
    const s = STEPS[i];
    det.innerHTML = `
      <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:0.5rem;align-items:center;margin-bottom:0.45rem;">
        <h4 style="margin:0;">Stage ${s.n}: ${s.name}</h4>
        <span class="badge badge-accent">PennyLane &amp; Qiskit Workflow</span>
      </div>
      <p style="font-size:0.9rem;color:var(--text);margin-bottom:0.45rem;">${s.desc}</p>
      <p style="font-size:0.84rem;color:var(--text-muted);margin:0;"><strong>Code &amp; Repository Backing:</strong> ${s.impl}</p>
    `;
  }

  btns.forEach((b) => b.addEventListener('click', () => showStep(Number(b.dataset.step))));
  showStep(0);
}
