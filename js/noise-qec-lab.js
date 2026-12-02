/**
 * Quantum Noise Channels (Density Matrix Kraus Evolution) & 3-Qubit Bit-Flip QEC Lab
 */
import {
  GATES,
  createBasisState,
  applySingleQubitGate,
  applyCNOT,
  applyCCX,
  stateToDensity,
  applyKrausChannel,
  bitFlipKraus,
  phaseFlipKraus,
  depolarizingKraus,
  densityDiagonalProbs,
  fmtComplex,
} from './quantum-core.js';

function purity(rho) {
  let tr = 0;
  const n = rho.length;
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < n; k++) {
      // Tr(rho^2) = sum_{i,k} |rho_{ik}|^2 for Hermitian rho
      tr += rho[i][k].re * rho[i][k].re + rho[i][k].im * rho[i][k].im;
    }
  }
  return tr;
}

function sampleFromProbs(probs, shots = 1024) {
  const counts = new Array(probs.length).fill(0);
  const cdf = [];
  let acc = 0;
  for (const p of probs) {
    acc += p;
    cdf.push(acc);
  }
  for (let s = 0; s < shots; s++) {
    const r = Math.random() * acc;
    let lo = 0;
    let hi = cdf.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (r <= cdf[mid]) hi = mid;
      else lo = mid + 1;
    }
    counts[lo]++;
  }
  return counts;
}

export function mountNoiseAndQecLab(containerId) {
  const root = document.getElementById(containerId);
  if (!root) return;

  root.innerHTML = `
    <div class="notice">
      <strong>Exact Density-Matrix Kraus Simulation:</strong> Noise channels evolve the density operator
      $\\rho \\mapsto \\sum_k E_k \\rho E_k^\\dagger$ exactly, allowing direct comparison between ideal pure states ($\\mathrm{Tr}(\\rho^2)=1$)
      and noisy mixed states ($\\mathrm{Tr}(\\rho^2) &lt; 1$). Assumes Markovian, single-qubit independent errors.
    </div>

    <section class="card" style="margin-bottom:2rem;">
      <h2 style="margin-top:0;">1. Single- &amp; Two-Qubit Noise Channel Simulator</h2>
      <div class="controls-row">
        <div class="control-group">
          <label for="noise-state">PREPARED IDEAL STATE</label>
          <select id="noise-state">
            <option value="zero">|0⟩ (Computational Z-basis)</option>
            <option value="plus">|+⟩ = H|0⟩ (Superposition X-basis)</option>
            <option value="bell">Bell |Φ+⟩ = (|00⟩+|11⟩)/√2 (2 qubits)</option>
          </select>
        </div>
        <div class="control-group">
          <label for="noise-type">NOISE CHANNEL</label>
          <select id="noise-type">
            <option value="bitflip">Bit-Flip Channel (X error with prob p)</option>
            <option value="phaseflip">Phase-Flip Channel (Z error with prob p)</option>
            <option value="depol">Depolarizing Channel (X/Y/Z with prob p/4 each)</option>
          </select>
        </div>
        <div class="control-group">
          <label for="noise-p">ERROR RATE p: <span id="noise-p-val">0.20</span></label>
          <input id="noise-p" type="range" min="0" max="0.50" step="0.02" value="0.20" />
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="noise-resample" style="margin-top:1.1rem;">Resample 1,024 Shots</button>
      </div>

      <div id="noise-kraus-doc" class="card-subtle mono" style="font-size:0.8rem;margin-bottom:1rem;"></div>

      <div class="grid-2">
        <div>
          <h4>Ideal State Distribution &amp; Histogram (1,024 shots)</h4>
          <div id="noise-ideal-bars"></div>
        </div>
        <div>
          <h4>Noisy State Distribution &amp; Histogram (1,024 shots)</h4>
          <div id="noise-noisy-bars"></div>
        </div>
      </div>

      <div id="noise-analysis" style="margin-top:1rem;font-size:0.9rem;"></div>
    </section>

    <section class="card">
      <h2 style="margin-top:0;">2. Three-Qubit Bit-Flip Repetition Code (QEC)</h2>
      <p style="font-size:0.9rem;color:var(--text-muted);">
        Protects a single logical qubit $|\\psi\\rangle = \\alpha|0\\rangle + \\beta|1\\rangle$ against any single-qubit bit-flip ($X$) error
        by encoding $|0_L\\rangle = |000\\rangle,\\ |1_L\\rangle = |111\\rangle$, extracting parity syndromes $Z_0Z_1$ and $Z_1Z_2$, and applying recovery $X$.
      </p>

      <div class="controls-row">
        <div class="control-group">
          <label for="qec-theta">LOGICAL STATE |ψ⟩ = cos(θ/2)|0⟩ + sin(θ/2)|1⟩: <span id="qec-theta-v">60°</span></label>
          <input id="qec-theta" type="range" min="0" max="180" step="15" value="60" />
        </div>
        <div class="control-group">
          <label for="qec-err">INJECTED BIT-FLIP CHANNEL ERROR</label>
          <select id="qec-err">
            <option value="none">No error (I ⊗ I ⊗ I)</option>
            <option value="q0" selected>Single bit-flip on q0 (X ⊗ I ⊗ I)</option>
            <option value="q1">Single bit-flip on q1 (I ⊗ X ⊗ I)</option>
            <option value="q2">Single bit-flip on q2 (I ⊗ I ⊗ X)</option>
            <option value="q0q1">Two bit-flips q0 &amp; q1 (exceeds code distance!)</option>
          </select>
        </div>
      </div>

      <div id="qec-pipeline"></div>
    </section>
  `;

  function updateNoise() {
    const stateSel = document.getElementById('noise-state').value;
    const typeSel = document.getElementById('noise-type').value;
    const p = Number(document.getElementById('noise-p').value);
    document.getElementById('noise-p-val').textContent = p.toFixed(2);

    let nQ = 1;
    let psi;
    if (stateSel === 'zero') {
      psi = createBasisState(1, '0');
    } else if (stateSel === 'plus') {
      psi = applySingleQubitGate(createBasisState(1, '0'), 1, 0, GATES.H);
    } else {
      nQ = 2;
      psi = applySingleQubitGate(createBasisState(2, '00'), 2, 0, GATES.H);
      psi = applyCNOT(psi, 2, 0, 1);
    }

    const rhoIdeal = stateToDensity(psi);
    const kraus = typeSel === 'bitflip' ? bitFlipKraus(p) : typeSel === 'phaseflip' ? phaseFlipKraus(p) : depolarizingKraus(p);

    let rhoNoisy = rhoIdeal;
    for (let q = 0; q < nQ; q++) {
      rhoNoisy = applyKrausChannel(rhoNoisy, nQ, q, kraus);
    }

    // For |+> state, measure in X-basis (apply H before Z-measurement) to reveal phase-flip impact cleanly
    const measureInX = stateSel === 'plus' && typeSel === 'phaseflip';
    let rhoMeasureIdeal = rhoIdeal;
    let rhoMeasureNoisy = rhoNoisy;
    if (measureInX) {
      const hUnit = [GATES.H];
      rhoMeasureIdeal = applyKrausChannel(rhoIdeal, 1, 0, hUnit);
      rhoMeasureNoisy = applyKrausChannel(rhoNoisy, 1, 0, hUnit);
    }

    const pIdeal = densityDiagonalProbs(rhoMeasureIdeal);
    const pNoisy = densityDiagonalProbs(rhoMeasureNoisy);
    const sIdeal = sampleFromProbs(pIdeal, 1024);
    const sNoisy = sampleFromProbs(pNoisy, 1024);

    const basisLabel = (i) => (measureInX ? (i === 0 ? '|+⟩' : '|−⟩') : `|${i.toString(2).padStart(nQ, '0')}⟩`);

    document.getElementById('noise-kraus-doc').innerHTML =
      typeSel === 'bitflip'
        ? `Kraus operators: E₀ = √(1−p) I, E₁ = √p X  |  Ideal Tr(ρ²)=${purity(rhoIdeal).toFixed(3)}, Noisy Tr(ρ²)=${purity(rhoNoisy).toFixed(3)}`
        : typeSel === 'phaseflip'
        ? `Kraus operators: E₀ = √(1−p) I, E₁ = √p Z  |  Ideal Tr(ρ²)=${purity(rhoIdeal).toFixed(3)}, Noisy Tr(ρ²)=${purity(rhoNoisy).toFixed(3)}`
        : `Depolarizing Kraus: √(1−3p/4) I, √(p/4) X, √(p/4) Y, √(p/4) Z  |  Ideal Tr(ρ²)=${purity(rhoIdeal).toFixed(3)}, Noisy Tr(ρ²)=${purity(rhoNoisy).toFixed(3)}`;

    const renderSide = (probs, shots, cls) => probs.map((pr, i) => `
      <div class="prob-row">
        <span>${basisLabel(i)}</span>
        <div class="prob-track"><div class="prob-fill ${cls}" style="width:${(pr * 100).toFixed(1)}%"></div></div>
        <span>${(pr * 100).toFixed(1)}% (${shots[i]}/1024)</span>
      </div>
    `).join('');

    document.getElementById('noise-ideal-bars').innerHTML = renderSide(pIdeal, sIdeal, '');
    document.getElementById('noise-noisy-bars').innerHTML = renderSide(pNoisy, sNoisy, 'prob-fill-2');

    let note = '';
    if (typeSel === 'phaseflip' && stateSel === 'zero') {
      note = 'Notice: A pure phase-flip ($Z$) error leaves $|0\\rangle$ computational-basis probabilities unchanged ($Z|0\\rangle = |0\\rangle$), because $|0\\rangle$ is an eigenstate of $Z$—switch state to $|+\\rangle$ to observe coherence decay in the X-basis.';
    } else if (measureInX) {
      note = `Measured in the X-basis ($|+\\rangle / |-\\rangle$): phase-flip probability $p=${p.toFixed(2)}$ flips $|+\\rangle$ into $|-\\rangle$ with probability ${(pNoisy[1] * 100).toFixed(1)}\\%$, reducing purity to $\\mathrm{Tr}(\\rho^2) = ${purity(rhoNoisy).toFixed(3)}$.`;
    } else if (stateSel === 'bell') {
      note = `Bell state $|\\Phi^+\\rangle$ suffers leakage into corrupted $|01\\rangle / |10\\rangle$ parities (${((pNoisy[1] + pNoisy[2]) * 100).toFixed(1)}\\% total error weight), degrading entanglement correlation.`;
    } else {
      note = `Error probability $p=${p.toFixed(2)}$ mixes orthogonal outcomes and reduces state purity from $1.000$ to $${purity(rhoNoisy).toFixed(3)}$.`;
    }
    document.getElementById('noise-analysis').innerHTML = `<p style="margin:0;">${note}</p>`;

    if (typeof window.renderMathInElement === 'function') {
      window.renderMathInElement(document.getElementById('noise-analysis'), {
        delimiters: [{ left: '$', right: '$', display: false }],
        throwOnError: false,
      });
    }
  }

  function updateQEC() {
    const thDeg = Number(document.getElementById('qec-theta').value);
    const errSel = document.getElementById('qec-err').value;
    document.getElementById('qec-theta-v').textContent = `${thDeg}°`;

    const th = (thDeg * Math.PI) / 180;
    const alpha = Math.cos(th / 2);
    const beta = Math.sin(th / 2);

    // 1. Encode |psi>|00> -> alpha|000> + beta|111>
    let s = createBasisState(3, '000');
    s = applySingleQubitGate(s, 3, 0, { 0: [{ re: alpha, im: 0 }, { re: -beta, im: 0 }], 1: [{ re: beta, im: 0 }, { re: alpha, im: 0 }] });
    // cleaner: use exact cos/sin state directly
    s = createBasisState(3, '000');
    s[0] = { re: alpha, im: 0 };
    s[4] = { re: beta, im: 0 }; // |100> = index 4
    const encoded = applyCNOT(applyCNOT(s, 3, 0, 1), 3, 0, 2);

    // 2. Inject bit-flip error
    let noisy = encoded;
    if (errSel === 'q0') noisy = applySingleQubitGate(noisy, 3, 0, GATES.X);
    else if (errSel === 'q1') noisy = applySingleQubitGate(noisy, 3, 1, GATES.X);
    else if (errSel === 'q2') noisy = applySingleQubitGate(noisy, 3, 2, GATES.X);
    else if (errSel === 'q0q1') {
      noisy = applySingleQubitGate(noisy, 3, 0, GATES.X);
      noisy = applySingleQubitGate(noisy, 3, 1, GATES.X);
    }

    // 3. Syndrome detection: (s0 = Z0 Z1 parity, s1 = Z1 Z2 parity)
    // Inspect non-zero basis state to determine deterministic parity syndrome
    let s0 = 0;
    let s1 = 0;
    for (let idx = 0; idx < 8; idx++) {
      if (noisy[idx].re * noisy[idx].re + noisy[idx].im * noisy[idx].im > 1e-8) {
        const b0 = (idx >> 2) & 1;
        const b1 = (idx >> 1) & 1;
        const b2 = idx & 1;
        s0 = b0 ^ b1;
        s1 = b1 ^ b2;
        break;
      }
    }

    // 4. Recovery X based on syndrome lookup table
    let recovered = noisy;
    let recoveryAction = 'None (syndrome 00 → no bit-flip detected)';
    if (s0 === 1 && s1 === 0) {
      recovered = applySingleQubitGate(noisy, 3, 0, GATES.X);
      recoveryAction = 'Syndrome (1, 0) → Apply X on q0';
    } else if (s0 === 1 && s1 === 1) {
      recovered = applySingleQubitGate(noisy, 3, 1, GATES.X);
      recoveryAction = 'Syndrome (1, 1) → Apply X on q1';
    } else if (s0 === 0 && s1 === 1) {
      recovered = applySingleQubitGate(noisy, 3, 2, GATES.X);
      recoveryAction = 'Syndrome (0, 1) → Apply X on q2';
    }

    // 5. Decode back to logical qubit (CNOT 0->2, CNOT 0->1)
    const decoded = applyCNOT(applyCNOT(recovered, 3, 0, 2), 3, 0, 1);
    const decodedOverlap = Math.pow(alpha * decoded[0].re + beta * decoded[4].re, 2);

    document.getElementById('qec-pipeline').innerHTML = `
      <div class="grid-2">
        <div class="card-subtle mono" style="font-size:0.78rem;line-height:1.7;">
          <div><strong>1. Logical State:</strong> ${alpha.toFixed(3)}|0⟩ + ${beta.toFixed(3)}|1⟩</div>
          <div><strong>2. Encoded |ψ_L⟩:</strong> ${alpha.toFixed(3)}|000⟩ + ${beta.toFixed(3)}|111⟩</div>
          <div><strong>3. After Error (${errSel}):</strong> ${noisy.map((z,i)=> (z.re*z.re>1e-6 ? `${fmtComplex(z,3)}|${i.toString(2).padStart(3,'0')}⟩` : '')).filter(Boolean).join(' + ')}</div>
          <div><strong>4. Parity Syndrome (Z₀Z₁, Z₁Z₂):</strong> (${s0}, ${s1})</div>
          <div><strong>5. Recovery:</strong> ${recoveryAction}</div>
        </div>
        <div class="card-subtle mono" style="font-size:0.78rem;line-height:1.7;">
          <div><strong>6. Recovered Code State:</strong> ${recovered.map((z,i)=> (z.re*z.re>1e-6 ? `${fmtComplex(z,3)}|${i.toString(2).padStart(3,'0')}⟩` : '')).filter(Boolean).join(' + ')}</div>
          <div><strong>7. Decoded q0 State:</strong> ${decoded[0].re.toFixed(3)}|0⟩ + ${decoded[4].re.toFixed(3)}|1⟩</div>
          <div style="margin-top:0.5rem;font-size:0.86rem;color:${decodedOverlap > 0.99 ? 'var(--accent-2)' : 'var(--danger)'};">
            <strong>Logical State Fidelity = ${decodedOverlap.toFixed(6)}</strong>
            ${decodedOverlap > 0.99 ? ' (Exact recovery!)' : ' (Logical X-flip error: 2 bit-flips exceed code distance d=3)'}
          </div>
        </div>
      </div>
    `;
  }

  ['noise-state', 'noise-type', 'noise-p'].forEach((id) => {
    document.getElementById(id).addEventListener('input', updateNoise);
    document.getElementById(id).addEventListener('change', updateNoise);
  });
  document.getElementById('noise-resample').addEventListener('click', updateNoise);

  document.getElementById('qec-theta').addEventListener('input', updateQEC);
  document.getElementById('qec-err').addEventListener('change', updateQEC);

  updateNoise();
  updateQEC();
}

