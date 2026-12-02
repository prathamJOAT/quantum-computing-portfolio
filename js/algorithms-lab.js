/**
 * Interactive Quantum Algorithm Laboratory
 * Modules: A. Deutsch-Jozsa, B. Grover, C. QFT, D. QPE, E. Teleportation (Live)
 *          F. VQE, G. QAOA (Planned / Future Extensions)
 */
import {
  GATES,
  ryMatrix,
  rzMatrix,
  createBasisState,
  applySingleQubitGate,
  applyCNOT,
  applyCZ,
  applySWAP,
  applyCCX,
  applyControlledPhase,
  measureProbabilities,
  measureSingleQubit,
  sampleShots,
  formatDirac,
  fmtComplex,
  cAbs2,
  cAdd,
  cMul,
  cConj,
} from './quantum-core.js';

function renderProbBars(probs, nQubits, fillClass = '') {
  return probs.map((p, i) => {
    const lbl = i.toString(2).padStart(nQubits, '0');
    return `
      <div class="prob-row">
        <span>|${lbl}⟩</span>
        <div class="prob-track"><div class="prob-fill ${fillClass}" style="width:${(p * 100).toFixed(1)}%"></div></div>
        <span>${(p * 100).toFixed(1)}%</span>
      </div>
    `;
  }).join('');
}

function renderEvolution(steps, nQubits) {
  return steps.map((s) => `
    <div style="padding:0.42rem 0;border-bottom:1px solid var(--border);">
      <div class="mono" style="font-size:0.75rem;color:var(--accent);">${s.label}</div>
      <div class="mono" style="font-size:0.76rem;color:var(--text-muted);">${formatDirac(s.state, nQubits)}</div>
    </div>
  `).join('');
}

function svgBox(lines) {
  return `<pre class="mono" style="font-size:0.78rem;line-height:1.45;margin:0.5rem 0;">${lines}</pre>`;
}

export function mountAlgorithmsLab(containerId) {
  const root = document.getElementById(containerId);
  if (!root) return;

  const MODULES = [
    { id: 'dj', label: 'A. Deutsch-Jozsa', status: 'Implemented' },
    { id: 'grover', label: 'B. Grover Search', status: 'Implemented' },
    { id: 'qft', label: 'C. Quantum Fourier Transform', status: 'Implemented' },
    { id: 'qpe', label: 'D. Quantum Phase Estimation', status: 'Implemented' },
    { id: 'teleport', label: 'E. Quantum Teleportation', status: 'Implemented' },
    { id: 'vqe', label: 'F. VQE', status: 'Planned' },
    { id: 'qaoa', label: 'G. QAOA', status: 'Planned' },
  ];

  let activeId = 'dj';

  function renderTabs() {
    root.innerHTML = `
      <div class="notice">
        <strong>Exact Browser Simulation:</strong> Modules A–E execute step-by-step complex statevector evolution in real time.
        Modules F–G (VQE, QAOA) are explicitly marked as <em>Planned / Future Extensions</em>.
      </div>
      <div class="tab-bar" role="tablist">
        ${MODULES.map((m) => `
          <button type="button" class="tab-btn ${m.id === activeId ? 'active' : ''}" data-mod="${m.id}">
            ${m.label} <span class="badge ${m.status === 'Implemented' ? 'badge-ok' : 'badge-warn'}" style="margin-left:4px;">${m.status}</span>
          </button>
        `).join('')}
      </div>
      <div id="algo-body"></div>
    `;
    root.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeId = btn.dataset.mod;
        renderTabs();
      });
    });
    renderModule(document.getElementById('algo-body'));
  }

  function renderModule(el) {
    if (activeId === 'dj') renderDJ(el);
    else if (activeId === 'grover') renderGrover(el);
    else if (activeId === 'qft') renderQFT(el);
    else if (activeId === 'qpe') renderQPE(el);
    else if (activeId === 'teleport') renderTeleport(el);
    else if (activeId === 'vqe') renderVQE(el);
    else if (activeId === 'qaoa') renderQAOA(el);

    if (typeof window.renderMathInElement === 'function') {
      window.renderMathInElement(el, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false },
        ],
        throwOnError: false,
      });
    }
  }

  /* ── A. DEUTSCH-JOZSA ── */
  function renderDJ(el) {
    el.innerHTML = `
      <div class="card">
        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:0.5rem;align-items:center;">
          <h2 style="margin:0;">A. Deutsch-Jozsa Algorithm ($n=2$ input qubits + $1$ ancilla)</h2>
          <a class="btn btn-sm" href="https://github.com/prathamJOAT/quantum-computing-portfolio/blob/main/Quantum.ipynb" target="_blank" rel="noopener noreferrer">GitHub Source (Quantum.ipynb)</a>
        </div>
        <div class="grid-2" style="margin-top:1rem;">
          <div class="card-subtle">
            <h4 style="margin-top:0;">1. Problem Statement &amp; Classical vs. Quantum</h4>
            <p style="font-size:0.88rem;">Given oracle $f:\\{0,1\\}^n \\to \\{0,1\\}$ promised to be either <strong>constant</strong> (all 0 or all 1) or <strong>balanced</strong> (0 on half the inputs, 1 on the other half), decide which it is.</p>
            <p style="font-size:0.88rem;margin:0;"><strong>Classical:</strong> Up to $2^{n-1}+1$ deterministic queries. <strong>Quantum:</strong> Exactly $1$ phase-kickback query.</p>
          </div>
          <div class="card-subtle">
            <h4 style="margin-top:0;">2. Mathematical Foundation &amp; Complexity</h4>
            <p style="font-size:0.88rem;">Preparing ancilla in $|1\\rangle \\xrightarrow{H} |-\\rangle$ causes the oracle $U_f|x, y\\rangle = |x, y \\oplus f(x)\\rangle$ to kick back $(-1)^{f(x)}$ onto $|x\\rangle$. Final $H^{\\otimes n}$ produces amplitude $\\frac{1}{2^n}\\sum_x (-1)^{f(x)}$ on $|0\\dots 0\\rangle$, which is $\\pm 1$ if constant and $0$ if balanced. Complexity: $O(1)$ oracle calls (exponential speedup over deterministic $O(2^n)$, assuming coherent black-box oracle access).</p>
          </div>
        </div>

        <h3 style="margin-top:1.1rem;">3. Interactive Simulation &amp; Circuit Diagram</h3>
        ${svgBox(
`q0 (x0): ─[H]─────■─────[H]─[M]─
                  │
q1 (x1): ─[H]─────┼─────[H]─[M]─   (for balanced f(x)=x0: CNOT q0→q2)
                  │
q2 (anc):─[X]─[H]─⊕─────────────`)}

        <div class="controls-row">
          <div class="control-group">
            <label for="dj-oracle">ORACLE TYPE f(x0, x1)</label>
            <select id="dj-oracle">
              <option value="const0">Constant: f(x) = 0 (Identity)</option>
              <option value="const1">Constant: f(x) = 1 (X on ancilla)</option>
              <option value="bal0">Balanced: f(x) = x0 (CNOT q0→q2)</option>
              <option value="bal01">Balanced: f(x) = x0 ⊕ x1 (CNOT q0→q2, q1→q2)</option>
            </select>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="dj-run" style="margin-top:1.1rem;">Run 1,024 Shots</button>
        </div>

        <div class="grid-2">
          <div>
            <h4>Step-by-Step Statevector Evolution</h4>
            <div id="dj-steps"></div>
          </div>
          <div>
            <h4>Measurement Outcomes (First 2 Qubits: q0 q1)</h4>
            <div id="dj-probs"></div>
            <div id="dj-verdict" class="notice" style="margin-top:0.75rem;"></div>
          </div>
        </div>
      </div>
    `;

    function runDJ() {
      const oracle = document.getElementById('dj-oracle').value;
      const steps = [];
      let s = createBasisState(3, '001'); // q2 ancilla = |1>
      steps.push({ label: '1. Initialize |00⟩|1⟩', state: s });
      s = applySingleQubitGate(s, 3, 0, GATES.H);
      s = applySingleQubitGate(s, 3, 1, GATES.H);
      s = applySingleQubitGate(s, 3, 2, GATES.H);
      steps.push({ label: '2. Apply H⊗H⊗H', state: s });

      if (oracle === 'const1') s = applySingleQubitGate(s, 3, 2, GATES.X);
      else if (oracle === 'bal0') s = applyCNOT(s, 3, 0, 2);
      else if (oracle === 'bal01') {
        s = applyCNOT(s, 3, 0, 2);
        s = applyCNOT(s, 3, 1, 2);
      }
      steps.push({ label: `3. Apply Oracle U_f (${oracle})`, state: s });

      s = applySingleQubitGate(s, 3, 0, GATES.H);
      s = applySingleQubitGate(s, 3, 1, GATES.H);
      steps.push({ label: '4. Apply H⊗H⊗I (Interference)', state: s });

      const fullProbs = measureProbabilities(s);
      // Marginalize over ancilla q2
      const regProbs = [0, 1, 2, 3].map((idx) => fullProbs[idx * 2] + fullProbs[idx * 2 + 1]);
      const shots = sampleShots(s, 1024);
      const regCounts = [0, 1, 2, 3].map((idx) => shots[idx * 2] + shots[idx * 2 + 1]);

      document.getElementById('dj-steps').innerHTML = renderEvolution(steps, 3);
      document.getElementById('dj-probs').innerHTML = `
        <div class="mono" style="font-size:0.74rem;color:var(--text-muted);margin-bottom:0.35rem;">EXACT REGISTER PROBABILITIES</div>
        ${renderProbBars(regProbs, 2)}
        <div class="mono" style="font-size:0.74rem;color:var(--text-muted);margin:0.65rem 0 0.35rem;">1,024-SHOT SAMPLE</div>
        ${renderProbBars(regCounts.map((c) => c / 1024), 2, 'prob-fill-2')}
      `;
      const isConst = regProbs[0] > 0.99;
      document.getElementById('dj-verdict').innerHTML = isConst
        ? '<strong>Outcome:</strong> Register collapses to <code>|00⟩</code> with probability 100% &rarr; Function is <strong>CONSTANT</strong>.'
        : '<strong>Outcome:</strong> Non-zero outcome observed (<code>P(00) = 0%</code>) &rarr; Function is <strong>BALANCED</strong>.';
    }

    document.getElementById('dj-oracle').addEventListener('change', runDJ);
    document.getElementById('dj-run').addEventListener('click', runDJ);
    runDJ();
  }

  /* ── B. GROVER'S SEARCH ── */
  function renderGrover(el) {
    el.innerHTML = `
      <div class="card">
        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:0.5rem;align-items:center;">
          <h2 style="margin:0;">B. Grover's Search Algorithm ($n=3$ qubits, $N=8$ items)</h2>
          <a class="btn btn-sm" href="https://github.com/prathamJOAT" target="_blank" rel="noopener noreferrer">GitHub Source (Grover-teleportation-bb84)</a>
        </div>
        <div class="grid-2" style="margin-top:1rem;">
          <div class="card-subtle">
            <h4 style="margin-top:0;">1. Problem &amp; Classical vs. Quantum</h4>
            <p style="font-size:0.88rem;">Find a unique marked bitstring $w \\in \\{0,1\\}^n$ among $N = 2^n$ unstructured items. Classical unstructured search averages $N/2$ queries ($O(N)$); Grover's search requires $\\lfloor \\frac{\\pi}{4}\\sqrt{N} \\rfloor$ queries ($O(\\sqrt{N})$ quadratic speedup).</p>
          </div>
          <div class="card-subtle">
            <h4 style="margin-top:0;">2. Mathematical Foundation</h4>
            <p style="font-size:0.88rem;">Each iteration applies phase oracle $O|x\\rangle = (-1)^{[x=w]}|x\\rangle$ followed by diffusion $D = 2|s\\rangle\\langle s| - I$, rotating the state by $2\\theta$ ($\sin\\theta = 1/\\sqrt{N}$) in the $\\{|w\\rangle, |s'\\rangle\\}$ plane. For $N=8$, optimal iterations $= \\text{round}(\\frac{\\pi}{4}\\sqrt{8}) = 2$, yielding $P(w) \\approx 94.5\\%$.</p>
          </div>
        </div>

        <h3 style="margin-top:1.1rem;">3. Interactive Simulation &amp; Circuit Diagram</h3>
        ${svgBox(
`q0: ─[H]─┤ Oracle |w⟩ ├─[H]─[X]───■───[X]─[H]─[M]─   (repeat k iterations)
q1: ─[H]─┤   (phase   ├─[H]─[X]───■───[X]─[H]─[M]─
q2: ─[H]─┤   flip)    ├─[H]─[X]─[H]─⊕─[H]─[X]─[H]─[M]─`)}

        <div class="controls-row">
          <div class="control-group">
            <label for="gr-target">MARKED TARGET |w⟩</label>
            <select id="gr-target">
              <option value="101" selected>|101⟩</option>
              <option value="110">|110⟩</option>
              <option value="011">|011⟩</option>
              <option value="111">|111⟩</option>
              <option value="000">|000⟩</option>
            </select>
          </div>
          <div class="control-group">
            <label for="gr-iters">GROVER ITERATIONS (optimal = 2)</label>
            <select id="gr-iters">
              <option value="0">0 (Uniform superposition)</option>
              <option value="1">1 iteration (~78.1%)</option>
              <option value="2" selected>2 iterations (~94.5%)</option>
              <option value="3">3 iterations (over-rotation ~33.0%)</option>
            </select>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="gr-run" style="margin-top:1.1rem;">Resample 1,024 Shots</button>
        </div>

        <div class="grid-2">
          <div>
            <h4>Statevector Evolution</h4>
            <div id="gr-steps"></div>
          </div>
          <div>
            <h4>Target Amplification &amp; 1,024-Shot Histogram</h4>
            <div id="gr-probs"></div>
          </div>
        </div>
      </div>
    `;

    function applyTargetPhaseOracle(state, targetStr) {
      const out = state.map((z) => ({ ...z }));
      const idx = parseInt(targetStr, 2);
      out[idx] = { re: -out[idx].re, im: -out[idx].im };
      return out;
    }

    function applyDiffusion3(state) {
      let s = applySingleQubitGate(state, 3, 0, GATES.H);
      s = applySingleQubitGate(s, 3, 1, GATES.H);
      s = applySingleQubitGate(s, 3, 2, GATES.H);
      s = applySingleQubitGate(s, 3, 0, GATES.X);
      s = applySingleQubitGate(s, 3, 1, GATES.X);
      s = applySingleQubitGate(s, 3, 2, GATES.X);
      s = applySingleQubitGate(s, 3, 2, GATES.H);
      s = applyCCX(s, 3, 0, 1, 2);
      s = applySingleQubitGate(s, 3, 2, GATES.H);
      s = applySingleQubitGate(s, 3, 0, GATES.X);
      s = applySingleQubitGate(s, 3, 1, GATES.X);
      s = applySingleQubitGate(s, 3, 2, GATES.X);
      s = applySingleQubitGate(s, 3, 0, GATES.H);
      s = applySingleQubitGate(s, 3, 1, GATES.H);
      s = applySingleQubitGate(s, 3, 2, GATES.H);
      return s;
    }

    function runGrover() {
      const target = document.getElementById('gr-target').value;
      const iters = Number(document.getElementById('gr-iters').value);
      const steps = [];
      let s = createBasisState(3, '000');
      s = applySingleQubitGate(s, 3, 0, GATES.H);
      s = applySingleQubitGate(s, 3, 1, GATES.H);
      s = applySingleQubitGate(s, 3, 2, GATES.H);
      steps.push({ label: 'Initial uniform |s⟩ = H⊗3|000⟩', state: s });

      for (let k = 1; k <= iters; k++) {
        s = applyTargetPhaseOracle(s, target);
        steps.push({ label: `Iteration ${k}a: Oracle flips |${target}⟩`, state: s });
        s = applyDiffusion3(s);
        steps.push({ label: `Iteration ${k}b: Diffusion D`, state: s });
      }

      const probs = measureProbabilities(s);
      const shots = sampleShots(s, 1024);
      document.getElementById('gr-steps').innerHTML = renderEvolution(steps, 3);
      document.getElementById('gr-probs').innerHTML = `
        <div class="mono" style="font-size:0.74rem;color:var(--text-muted);margin-bottom:0.35rem;">EXACT PROBABILITIES (Target |${target}⟩: ${(probs[parseInt(target, 2)] * 100).toFixed(1)}%)</div>
        ${renderProbBars(probs, 3)}
        <div class="mono" style="font-size:0.74rem;color:var(--text-muted);margin:0.65rem 0 0.35rem;">1,024-SHOT SAMPLE</div>
        ${renderProbBars(shots.map((c) => c / 1024), 3, 'prob-fill-2')}
      `;
    }

    document.getElementById('gr-target').addEventListener('change', runGrover);
    document.getElementById('gr-iters').addEventListener('change', runGrover);
    document.getElementById('gr-run').addEventListener('click', runGrover);
    runGrover();
  }

  /* ── C. QUANTUM FOURIER TRANSFORM ── */
  function renderQFT(el) {
    el.innerHTML = `
      <div class="card">
        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:0.5rem;align-items:center;">
          <h2 style="margin:0;">C. Quantum Fourier Transform (3-Qubit QFT)</h2>
          <a class="btn btn-sm" href="./foundations.html">Related Math Foundations</a>
        </div>
        <div class="grid-2" style="margin-top:1rem;">
          <div class="card-subtle">
            <h4 style="margin-top:0;">1. Problem &amp; Classical vs. Quantum</h4>
            <p style="font-size:0.88rem;">Maps computational basis amplitudes into the frequency-phase basis. Classical FFT requires $O(N \\log N) = O(n 2^n)$ operations; the QFT circuit uses only $O(n^2)$ gates ($n$ Hadamards + $n(n-1)/2$ controlled rotations), though extracting all $2^n$ amplitudes directly still requires exponential measurements.</p>
          </div>
          <div class="card-subtle">
            <h4 style="margin-top:0;">2. Mathematical Definition</h4>
            <p style="font-size:0.88rem;">$$\\mathrm{QFT}|x\\rangle = \\frac{1}{\\sqrt{2^n}} \\sum_{k=0}^{2^n-1} e^{2\\pi i x k / 2^n} |k\\rangle$$Notice all output basis probabilities are uniform ($1/8 = 12.5\\%$) for any computational basis input $|x\\rangle$, while the information sits in the relative complex phases.</p>
          </div>
        </div>

        <h3 style="margin-top:1.1rem;">3. Interactive Circuit &amp; Complex Phase Evolution</h3>
        ${svgBox(
`q0: ─[H]─[R2]─[R3]──────────────────×─
          │    │                    │
q1: ──────●────┼────[H]─[R2]────────┼─
               │         │          │
q2: ───────────●─────────●────[H]───×─`)}

        <div class="controls-row">
          <div class="control-group">
            <label for="qft-input">INPUT BASIS STATE |x⟩</label>
            <select id="qft-input">
              ${[0,1,2,3,4,5,6,7].map((v) => `<option value="${v.toString(2).padStart(3,'0')}">|${v.toString(2).padStart(3,'0')}⟩ (x=${v})</option>`).join('')}
            </select>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="qft-run" style="margin-top:1.1rem;">Verify Inverse QFT Recovery</button>
        </div>

        <div class="grid-2">
          <div>
            <h4>Step-by-Step Statevector &amp; Complex Phases</h4>
            <div id="qft-steps"></div>
          </div>
          <div>
            <h4>QFT Output Magnitudes &amp; Complex Amplitudes</h4>
            <div id="qft-probs"></div>
          </div>
        </div>
      </div>
    `;

    function runQFT(verifyInverse = false) {
      const bitStr = document.getElementById('qft-input').value;
      const steps = [];
      let s = createBasisState(3, bitStr);
      steps.push({ label: `Initial |${bitStr}⟩`, state: s });

      s = applySingleQubitGate(s, 3, 0, GATES.H);
      s = applyControlledPhase(s, 3, 1, 0, Math.PI / 2);
      s = applyControlledPhase(s, 3, 2, 0, Math.PI / 4);
      steps.push({ label: 'After q0 block (H, CR2, CR3)', state: s });

      s = applySingleQubitGate(s, 3, 1, GATES.H);
      s = applyControlledPhase(s, 3, 2, 1, Math.PI / 2);
      steps.push({ label: 'After q1 block (H, CR2)', state: s });

      s = applySingleQubitGate(s, 3, 2, GATES.H);
      s = applySWAP(s, 3, 0, 2);
      steps.push({ label: 'After H(q2) + bit-reversal SWAP(q0,q2)', state: s });

      if (verifyInverse) {
        s = applySWAP(s, 3, 0, 2);
        s = applySingleQubitGate(s, 3, 2, GATES.H);
        s = applyControlledPhase(s, 3, 2, 1, -Math.PI / 2);
        s = applySingleQubitGate(s, 3, 1, GATES.H);
        s = applyControlledPhase(s, 3, 2, 0, -Math.PI / 4);
        s = applyControlledPhase(s, 3, 1, 0, -Math.PI / 2);
        s = applySingleQubitGate(s, 3, 0, GATES.H);
        steps.push({ label: `Inverse QFT† applied → recovered |${bitStr}⟩`, state: s });
      }

      const probs = measureProbabilities(s);
      document.getElementById('qft-steps').innerHTML = renderEvolution(steps, 3);
      document.getElementById('qft-probs').innerHTML = `
        ${renderProbBars(probs, 3)}
        <div class="card-subtle mono" style="font-size:0.74rem;margin-top:0.65rem;">
          ${s.map((amp, i) => `|${i.toString(2).padStart(3,'0')}⟩: ${fmtComplex(amp, 3)}`).join(' &nbsp;|&nbsp; ')}
        </div>
      `;
    }

    document.getElementById('qft-input').addEventListener('change', () => runQFT(false));
    document.getElementById('qft-run').addEventListener('click', () => runQFT(true));
    runQFT(false);
  }

  /* ── D. QUANTUM PHASE ESTIMATION ── */
  function renderQPE(el) {
    el.innerHTML = `
      <div class="card">
        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:0.5rem;align-items:center;">
          <h2 style="margin:0;">D. Quantum Phase Estimation ($t=2$ counting qubits + $1$ eigenstate)</h2>
          <a class="btn btn-sm" href="./foundations.html">Eigenvalues &amp; Eigenvectors</a>
        </div>
        <div class="grid-2" style="margin-top:1rem;">
          <div class="card-subtle">
            <h4 style="margin-top:0;">1. Problem &amp; Mathematical Foundation</h4>
            <p style="font-size:0.88rem;">Given unitary $U$ and eigenstate $|u\\rangle$ with $U|u\\rangle = e^{2\\pi i \\varphi}|u\\rangle$, estimate $\\varphi \\in [0, 1)$. Applying $H^{\\otimes t}$, controlled-$U^{2^j}$ phase kickbacks, and $\\mathrm{QFT}^{-1}$ concentrates probability onto the $t$-bit binary expansion of $\\varphi$.</p>
          </div>
          <div class="card-subtle">
            <h4 style="margin-top:0;">2. Complexity &amp; Assumptions</h4>
            <p style="font-size:0.88rem;">Requires $O(t^2)$ QFT gates and controlled powers $U^{2^j}$. Assumes efficient state preparation of $|u\\rangle$ and black-box/decomposed access to controlled-$U^{2^j}$.</p>
          </div>
        </div>

        <h3 style="margin-top:1.1rem;">3. Interactive QPE Circuit ($U|1\\rangle = e^{2\\pi i \\varphi}|1\\rangle$)</h3>
        ${svgBox(
`q0 (MSB): ─[H]────────■──────────×───────[CR2†]─[H]─[M]─
                      │          │         │
q1 (LSB): ─[H]───■────┼──────────×─[H]─────●────────[M]─
                 │    │
q2 (|1⟩): ─[X]──[U]──[U^2]──────────────────────────────`)}

        <div class="controls-row">
          <div class="control-group">
            <label for="qpe-phi">EIGENPHASE φ</label>
            <select id="qpe-phi">
              <option value="0.00">φ = 0.00 (0.00₂ → |00⟩)</option>
              <option value="0.25" selected>φ = 0.25 (0.01₂ → |01⟩, S gate)</option>
              <option value="0.50">φ = 0.50 (0.10₂ → |10⟩, Z gate)</option>
              <option value="0.75">φ = 0.75 (0.11₂ → |11⟩, S† gate)</option>
              <option value="0.33">φ = 0.33 (non-dyadic approximation)</option>
            </select>
          </div>
        </div>

        <div class="grid-2">
          <div>
            <h4>Statevector Evolution</h4>
            <div id="qpe-steps"></div>
          </div>
          <div>
            <h4>Phase Register Outcome (q0 q1)</h4>
            <div id="qpe-probs"></div>
          </div>
        </div>
      </div>
    `;

    function runQPE() {
      const phi = Number(document.getElementById('qpe-phi').value);
      const angle = 2 * Math.PI * phi;
      const steps = [];
      let s = createBasisState(3, '001'); // eigenstate |u> = |1> on q2
      steps.push({ label: '1. Initialize |00⟩|1⟩', state: s });

      s = applySingleQubitGate(s, 3, 0, GATES.H);
      s = applySingleQubitGate(s, 3, 1, GATES.H);
      steps.push({ label: '2. Hadamard on counting register (q0, q1)', state: s });

      // q1 controls U^(2^0) = U^1; q0 controls U^(2^1) = U^2
      s = applyControlledPhase(s, 3, 1, 2, angle);
      s = applyControlledPhase(s, 3, 0, 2, 2 * angle);
      steps.push({ label: `3. Controlled-U^1 & U^2 phase kickback (φ=${phi})`, state: s });

      // 2-qubit inverse QFT on (q0, q1): SWAP -> H(q1) -> CR2†(ctrl=q1, tgt=q0) -> H(q0)
      s = applySWAP(s, 3, 0, 1);
      s = applySingleQubitGate(s, 3, 1, GATES.H);
      s = applyControlledPhase(s, 3, 1, 0, -Math.PI / 2);
      s = applySingleQubitGate(s, 3, 0, GATES.H);
      steps.push({ label: '4. Inverse 2-qubit QFT on (q0, q1)', state: s });

      const fullProbs = measureProbabilities(s);
      const regProbs = [0, 1, 2, 3].map((idx) => fullProbs[idx * 2] + fullProbs[idx * 2 + 1]);
      document.getElementById('qpe-steps').innerHTML = renderEvolution(steps, 3);
      document.getElementById('qpe-probs').innerHTML = `
        <div class="mono" style="font-size:0.74rem;color:var(--text-muted);margin-bottom:0.35rem;">ESTIMATED BINARY PHASE (k/4)</div>
        ${regProbs.map((p, k) => `
          <div class="prob-row">
            <span>|${k.toString(2).padStart(2,'0')}⟩ (${(k/4).toFixed(2)})</span>
            <div class="prob-track"><div class="prob-fill" style="width:${(p*100).toFixed(1)}%"></div></div>
            <span>${(p*100).toFixed(1)}%</span>
          </div>
        `).join('')}
      `;
    }

    document.getElementById('qpe-phi').addEventListener('change', runQPE);
    runQPE();
  }

  /* ── E. QUANTUM TELEPORTATION ── */
  function renderTeleport(el) {
    el.innerHTML = `
      <div class="card">
        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:0.5rem;align-items:center;">
          <h2 style="margin:0;">E. Quantum Teleportation Protocol ($3$ qubits)</h2>
          <a class="btn btn-sm" href="https://github.com/prathamJOAT" target="_blank" rel="noopener noreferrer">GitHub Source (Grover-teleportation-bb84)</a>
        </div>
        <div class="grid-2" style="margin-top:1rem;">
          <div class="card-subtle">
            <h4 style="margin-top:0;">1. Problem &amp; Protocol</h4>
            <p style="font-size:0.88rem;">Transfer an unknown single-qubit state $|\\psi\\rangle = \\alpha|0\\rangle + \\beta|1\\rangle$ from Alice (q0) to Bob (q2) using a shared Bell pair $(|00\\rangle+|11\\rangle)/\\sqrt{2}$ on (q1, q2) and 2 classical bits—respecting no-cloning and no-faster-than-light communication.</p>
          </div>
          <div class="card-subtle">
            <h4 style="margin-top:0;">2. Classical Corrections</h4>
            <p style="font-size:0.88rem;">Alice performs Bell measurement ($\\mathrm{CNOT}_{0\\to 1}$, $H_0$, measure $m_0, m_1$). Bob applies $Z^{m_0} X^{m_1}$ on q2 to recover $|\\psi\\rangle$ with unit fidelity $F = |\\langle \\psi | \\psi_{\\text{Bob}} \\rangle|^2 = 1$.</p>
          </div>
        </div>

        <h3 style="margin-top:1.1rem;">3. Interactive Teleportation Run</h3>
        ${svgBox(
`q0 (|ψ⟩): ──────■─[H]─[M0]──────────────────  (classical m0)
                │          ║
q1 (Alice):─[H]─┼──■──[M1]─╫───────────────   (classical m1)
            │   │  │       ║    ║
q2 (Bob): ──⊕───┴──┼───────╨─[X^m1]─[Z^m0]─  (recovers |ψ⟩)`)}

        <div class="controls-row">
          <div class="control-group">
            <label for="tp-theta">MESSAGE POLAR ANGLE θ: <span id="tp-theta-v">60°</span></label>
            <input id="tp-theta" type="range" min="0" max="180" step="15" value="60" />
          </div>
          <div class="control-group">
            <label for="tp-phi">RELATIVE PHASE φ: <span id="tp-phi-v">45°</span></label>
            <input id="tp-phi" type="range" min="0" max="360" step="45" value="45" />
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="tp-run">Run Random Bell Collapse</button>
        </div>

        <div id="tp-output"></div>
      </div>
    `;

    function runTeleport() {
      const thDeg = Number(document.getElementById('tp-theta').value);
      const phDeg = Number(document.getElementById('tp-phi').value);
      document.getElementById('tp-theta-v').textContent = `${thDeg}°`;
      document.getElementById('tp-phi-v').textContent = `${phDeg}°`;

      const th = (thDeg * Math.PI) / 180;
      const ph = (phDeg * Math.PI) / 180;

      // Target 1-qubit state for fidelity check
      let target1 = createBasisState(1, '0');
      target1 = applySingleQubitGate(target1, 1, 0, ryMatrix(th));
      target1 = applySingleQubitGate(target1, 1, 0, rzMatrix(ph));

      const steps = [];
      let s = createBasisState(3, '000');
      s = applySingleQubitGate(s, 3, 0, ryMatrix(th));
      s = applySingleQubitGate(s, 3, 0, rzMatrix(ph));
      steps.push({ label: '1. Prepare Alice message |ψ⟩ on q0', state: s });

      s = applySingleQubitGate(s, 3, 1, GATES.H);
      s = applyCNOT(s, 3, 1, 2);
      steps.push({ label: '2. Entangle Bell pair (q1, q2)', state: s });

      s = applyCNOT(s, 3, 0, 1);
      s = applySingleQubitGate(s, 3, 0, GATES.H);
      steps.push({ label: '3. Alice Bell-basis rotation', state: s });

      const m0 = measureSingleQubit(s, 3, 0);
      const m1 = measureSingleQubit(m0.state, 3, 1);
      s = m1.state;
      steps.push({ label: `4. Alice measured (m0=${m0.outcome}, m1=${m1.outcome})`, state: s });

      if (m1.outcome === 1) s = applySingleQubitGate(s, 3, 2, GATES.X);
      if (m0.outcome === 1) s = applySingleQubitGate(s, 3, 2, GATES.Z);
      steps.push({ label: `5. Bob applied X^${m1.outcome} Z^${m0.outcome} on q2`, state: s });

      // Extract Bob's 1-qubit amplitudes from non-zero slice |m0 m1 q2>
      const prefix = (m0.outcome << 2) | (m1.outcome << 1);
      const bob0 = s[prefix];
      const bob1 = s[prefix | 1];
      const overlap = cAdd(cMul(cConj(target1[0]), bob0), cMul(cConj(target1[1]), bob1));
      const fidelity = cAbs2(overlap);

      document.getElementById('tp-output').innerHTML = `
        <div class="grid-2">
          <div>
            <h4>Protocol State Evolution</h4>
            ${renderEvolution(steps, 3)}
          </div>
          <div>
            <h4>Teleportation Verification</h4>
            <div class="card-subtle mono" style="font-size:0.82rem;line-height:1.7;">
              <div><strong>Target |ψ⟩:</strong> (${fmtComplex(target1[0])})|0⟩ + (${fmtComplex(target1[1])})|1⟩</div>
              <div><strong>Alice outcome:</strong> m0=${m0.outcome}, m1=${m1.outcome}</div>
              <div><strong>Bob correction:</strong> ${m1.outcome ? 'X ' : ''}${m0.outcome ? 'Z' : (m1.outcome ? '' : 'Identity')}</div>
              <div><strong>Bob q2 state:</strong> (${fmtComplex(bob0)})|0⟩ + (${fmtComplex(bob1)})|1⟩</div>
              <div style="color:var(--accent-2);margin-top:0.4rem;"><strong>State Fidelity |⟨ψ|ψ_Bob⟩|² = ${fidelity.toFixed(6)}</strong></div>
            </div>
          </div>
        </div>
      `;
    }

    document.getElementById('tp-theta').addEventListener('input', runTeleport);
    document.getElementById('tp-phi').addEventListener('input', runTeleport);
    document.getElementById('tp-run').addEventListener('click', runTeleport);
    runTeleport();
  }

  /* ── F. VQE (PLANNED) ── */
  function renderVQE(el) {
    el.innerHTML = `
      <div class="card">
        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:0.5rem;align-items:center;">
          <h2 style="margin:0;">F. Variational Quantum Eigensolver (VQE)</h2>
          <span class="badge badge-warn">Planned / Future Extension</span>
        </div>
        <div class="notice notice-warn">
          <strong>Status:</strong> Planned module—not yet executed as an interactive optimizer here. Below is the mathematical design and simulation roadmap.
        </div>
        <div class="grid-2">
          <div class="card-subtle">
            <h4 style="margin-top:0;">Problem Statement &amp; Classical vs. Quantum</h4>
            <p style="font-size:0.88rem;">Approximate the ground-state energy $E_0$ of a molecular or spin Hamiltonian $H = \\sum_i c_i P_i$. Exact classical diagonalization scales exponentially ($O(2^{3n})$); VQE uses a shallow parameterized circuit $U(\\boldsymbol{\\theta})$ with classical feedback.</p>
          </div>
          <div class="card-subtle">
            <h4 style="margin-top:0;">Variational Principle &amp; Limitations</h4>
            <p style="font-size:0.88rem;">$$E(\\boldsymbol{\\theta}) = \\langle 0^{\\otimes n} | U^\\dagger(\\boldsymbol{\\theta}) H U(\\boldsymbol{\\theta}) | 0^{\\otimes n} \\rangle \\ge E_0$$Subject to shot-noise overhead in Pauli grouping and barren-plateau gradient vanishing as circuit depth or non-locality grows.</p>
          </div>
        </div>
      </div>
    `;
  }

  /* ── G. QAOA (PLANNED) ── */
  function renderQAOA(el) {
    el.innerHTML = `
      <div class="card">
        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:0.5rem;align-items:center;">
          <h2 style="margin:0;">G. Quantum Approximate Optimization Algorithm (QAOA)</h2>
          <span class="badge badge-warn">Planned / Future Extension</span>
        </div>
        <div class="notice notice-warn">
          <strong>Status:</strong> Planned module—outlined below as a future hybrid optimization extension.
        </div>
        <div class="grid-2">
          <div class="card-subtle">
            <h4 style="margin-top:0;">Problem Statement &amp; Ansatz</h4>
            <p style="font-size:0.88rem;">Approximate combinatorial optimization (e.g., Max-Cut) by alternating problem cost unitaries $U(C, \\gamma_l) = e^{-i\\gamma_l H_C}$ and transverse-field mixers $U(B, \\beta_l) = e^{-i\\beta_l \\sum_j X_j}$ over $p$ layers starting from $|+\\rangle^{\\otimes n}$.</p>
          </div>
          <div class="card-subtle">
            <h4 style="margin-top:0;">Complexity &amp; Research Considerations</h4>
            <p style="font-size:0.88rem;">Depth-$p$ QAOA exhibits $O(p|E|)$ entangling gates per evaluation and relies on outer-loop classical optimization of $2p$ parameters $(\\boldsymbol{\\gamma}, \\boldsymbol{\\beta})$, motivating empirical depth-trainability studies.</p>
          </div>
        </div>
      </div>
    `;
  }

  renderTabs();
}
