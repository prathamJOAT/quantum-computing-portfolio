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

function reducedBlochVector(rho, nQubits) {
  let r00 = { re: 0, im: 0 };
  let r01 = { re: 0, im: 0 };
  let r11 = { re: 0, im: 0 };
  if (nQubits === 1) {
    r00 = rho[0][0];
    r01 = rho[0][1];
    r11 = rho[1][1];
  } else {
    // Partial trace over q1 (second qubit) for 2-qubit density matrix
    for (let c = 0; c < 2; c++) {
      r00 = { re: r00.re + rho[c][c].re, im: r00.im + rho[c][c].im };
      r01 = { re: r01.re + rho[c][2 + c].re, im: r01.im + rho[c][2 + c].im };
      r11 = { re: r11.re + rho[2 + c][2 + c].re, im: r11.im + rho[2 + c][2 + c].im };
    }
  }
  const rx = 2 * r01.re;
  const ry = -2 * r01.im;
  const rz = r00.re - r11.re;
  return { rx, ry, rz, norm: Math.hypot(rx, ry, rz) };
}

function drawMixedBlochCanvas(canvas, idealVec, noisyVec, channelType, p) {
  if (!canvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = 250;
  const h = 230;
  if (canvas.width !== w * dpr) {
    canvas.width = w * dpr;
    canvas.height = h * dpr;
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const isLight = document.documentElement.getAttribute('data-theme') === 'light';
  const cx = w / 2;
  const cy = h / 2 + 4;
  const R = 78;

  const project = (vx, vy, vz) => {
    // Oblique isometric-like 3D projection: x forward-right, y right-back, z up
    const px = cx + vx * -0.52 * R + vy * 0.85 * R;
    const py = cy - vz * R + vx * 0.34 * R + vy * 0.14 * R;
    return [px, py];
  };

  // Outer pure sphere boundary
  ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.22)' : 'rgba(241,245,252,0.22)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.stroke();

  // Equator ellipse
  ctx.save();
  ctx.setLineDash([3, 3]);
  ctx.strokeStyle = isLight ? 'rgba(14,116,144,0.24)' : 'rgba(81,214,246,0.24)';
  ctx.beginPath();
  ctx.ellipse(cx, cy, R, R * 0.3, 0.12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Contracted channel ellipsoid preview (radial shrink scales)
  const sx = channelType === 'bitflip' ? 1 : 1 - 2 * p;
  const sy = channelType === 'depol' ? 1 - p : 1 - 2 * p;
  const sz = channelType === 'phaseflip' ? 1 : channelType === 'bitflip' ? 1 - 2 * p : 1 - p;
  ctx.save();
  ctx.fillStyle = isLight ? 'rgba(109,40,217,0.08)' : 'rgba(155,140,255,0.09)';
  ctx.strokeStyle = isLight ? 'rgba(109,40,217,0.35)' : 'rgba(155,140,255,0.42)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.ellipse(cx, cy, Math.max(4, Math.abs(sy) * R), Math.max(4, Math.abs(sz) * R), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Axes labels
  const [xPx, xPy] = project(1.18, 0, 0);
  const [yPx, yPy] = project(0, 1.16, 0);
  const [zPx, zPy] = project(0, 0, 1.15);
  const [x0, y0] = [cx, cy];
  ctx.strokeStyle = isLight ? 'rgba(71,85,105,0.35)' : 'rgba(154,173,196,0.32)';
  ctx.lineWidth = 1;
  [[xPx, xPy], [yPx, yPy], [zPx, zPy]].forEach(([ax, ay]) => {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(ax, ay);
    ctx.stroke();
  });
  ctx.font = '600 10px "JetBrains Mono", monospace';
  ctx.fillStyle = isLight ? '#475569' : '#9aadc4';
  ctx.fillText('|+⟩ X', xPx - 14, xPy + 10);
  ctx.fillText('Y', yPx + 3, yPy + 3);
  ctx.fillText('|0⟩ Z', zPx - 14, zPy - 4);

  // Ideal vector (ghost)
  if (idealVec.norm > 0.05) {
    const [ix, iy] = project(idealVec.rx, idealVec.ry, idealVec.rz);
    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.45)' : 'rgba(241,245,252,0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(ix, iy);
    ctx.stroke();
    ctx.restore();
  }

  // Noisy vector (cyan arrow + dot)
  const [nx, ny] = project(noisyVec.rx, noisyVec.ry, noisyVec.rz);
  const accent = isLight ? '#0369a1' : '#51d6f6';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(nx, ny);
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(nx, ny, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Origin center dot (maximally mixed I/2)
  ctx.fillStyle = isLight ? '#6d28d9' : '#9b8cff';
  ctx.beginPath();
  ctx.arc(cx, cy, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '500 9px "JetBrains Mono", monospace';
  ctx.fillText(`|r|=${noisyVec.norm.toFixed(2)}`, 10, 18);
  ctx.fillText(`shrink:(${sx.toFixed(2)}, ${sy.toFixed(2)}, ${sz.toFixed(2)})`, 10, h - 10);
}

function renderQecCircuitSvg(errSel, s0, s1, recoveredSuccess) {
  const y0 = 24, y1 = 60, y2 = 96, ys0 = 132, ys1 = 166;
  const errQ0 = errSel === 'q0' || errSel === 'q0q1';
  const errQ1 = errSel === 'q1' || errSel === 'q0q1';
  const errQ2 = errSel === 'q2';
  const recQ0 = s0 === 1 && s1 === 0;
  const recQ1 = s0 === 1 && s1 === 1;
  const recQ2 = s0 === 0 && s1 === 1;

  const wire = (y, label, cls = false) => `
    <text x="6" y="${y + 4}" fill="var(--text-muted)" font-size="10.5">${label}</text>
    <line x1="68" y1="${y}" x2="625" y2="${y}" stroke="${cls ? 'var(--accent-2)' : 'var(--border-strong)'}" stroke-width="${cls ? '1.3' : '1.4'}" ${cls ? 'stroke-dasharray="4 3"' : ''} />
  `;
  const cnot = (cx, yc, yt, col = 'var(--accent)') => `
    <line x1="${cx}" y1="${yc}" x2="${cx}" y2="${yt}" stroke="${col}" stroke-width="1.5" />
    <circle cx="${cx}" cy="${yc}" r="4.2" fill="${col}" />
    <circle cx="${cx}" cy="${yt}" r="8" fill="var(--bg-2)" stroke="${col}" stroke-width="1.5" />
    <line x1="${cx - 5}" y1="${yt}" x2="${cx + 5}" y2="${yt}" stroke="${col}" stroke-width="1.4" />
    <line x1="${cx}" y1="${yt - 5}" x2="${cx}" y2="${yt + 5}" stroke="${col}" stroke-width="1.4" />
  `;
  const faultGate = (cx, y, active) => active
    ? `<rect x="${cx - 14}" y="${y - 12}" width="28" height="24" rx="5" fill="rgba(248,113,113,0.18)" stroke="var(--danger)" stroke-width="1.8" />
       <text x="${cx}" y="${y + 4}" text-anchor="middle" fill="var(--danger)" font-size="11" font-weight="700">X!</text>`
    : '';
  const recGate = (cx, y, active, ok) => active
    ? `<rect x="${cx - 14}" y="${y - 12}" width="28" height="24" rx="5" fill="${ok ? 'rgba(52,211,153,0.18)' : 'rgba(248,113,113,0.18)'}" stroke="${ok ? 'var(--ok)' : 'var(--danger)'}" stroke-width="1.8" />
       <text x="${cx}" y="${y + 4}" text-anchor="middle" fill="${ok ? 'var(--ok)' : 'var(--danger)'}" font-size="11" font-weight="700">X</text>`
    : '';

  return `
    <div style="background:var(--bg-subtle);border:1px solid var(--border-strong);border-radius:10px;padding:0.85rem 1rem;margin:0.85rem 0 1rem;overflow-x:auto;">
      <svg viewBox="0 0 640 192" style="width:100%;min-width:520px;max-width:640px;height:auto;display:block;font-family:var(--font-mono);" role="img" aria-label="3-Qubit Bit-Flip QEC Circuit">
        ${wire(y0, 'q0 |ψ⟩')}
        ${wire(y1, 'q1 |0⟩')}
        ${wire(y2, 'q2 |0⟩')}
        ${wire(ys0, 's0 (Z0Z1)', true)}
        ${wire(ys1, 's1 (Z1Z2)', true)}

        <rect x="84" y="8" width="90" height="104" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" stroke-dasharray="3 2" />
        <text x="129" y="122" text-anchor="middle" fill="var(--accent)" font-size="9">1. Encode</text>
        ${cnot(108, y0, y1)}
        ${cnot(148, y0, y2)}

        <rect x="196" y="8" width="76" height="104" rx="7" fill="rgba(248,113,113,0.06)" stroke="rgba(248,113,113,0.35)" stroke-dasharray="3 2" />
        <text x="234" y="122" text-anchor="middle" fill="var(--danger)" font-size="9">2. Fault</text>
        ${faultGate(234, y0, errQ0)}
        ${faultGate(234, y1, errQ1)}
        ${faultGate(234, y2, errQ2)}
        ${errSel === 'none' ? `<text x="234" y="64" text-anchor="middle" fill="var(--text-muted)" font-size="9.5">I ⊗ I ⊗ I</text>` : ''}

        <rect x="294" y="8" width="136" height="174" rx="7" fill="rgba(155,140,255,0.06)" stroke="rgba(155,140,255,0.35)" stroke-dasharray="3 2" />
        <text x="362" y="189" text-anchor="middle" fill="var(--accent-2)" font-size="9">3. Parity Syndrome (${s0}, ${s1})</text>
        ${cnot(318, y0, ys0, 'var(--accent-2)')}
        ${cnot(348, y1, ys0, 'var(--accent-2)')}
        ${cnot(378, y1, ys1, 'var(--accent-2)')}
        ${cnot(408, y2, ys1, 'var(--accent-2)')}
        <rect x="444" y="${ys0 - 11}" width="32" height="22" rx="4" fill="var(--bg-2)" stroke="var(--accent-2)" />
        <text x="460" y="${ys0 + 4}" text-anchor="middle" fill="var(--accent-2)" font-size="10.5" font-weight="700">s0=${s0}</text>
        <rect x="444" y="${ys1 - 11}" width="32" height="22" rx="4" fill="var(--bg-2)" stroke="var(--accent-2)" />
        <text x="460" y="${ys1 + 4}" text-anchor="middle" fill="var(--accent-2)" font-size="10.5" font-weight="700">s1=${s1}</text>

        <rect x="494" y="8" width="70" height="104" rx="7" fill="${recoveredSuccess ? 'rgba(52,211,153,0.07)' : 'rgba(248,113,113,0.07)'}" stroke="${recoveredSuccess ? 'var(--ok)' : 'var(--danger)'}" stroke-dasharray="3 2" />
        <text x="529" y="122" text-anchor="middle" fill="${recoveredSuccess ? 'var(--ok)' : 'var(--danger)'}" font-size="9">4. Recover</text>
        ${recGate(529, y0, recQ0, recoveredSuccess)}
        ${recGate(529, y1, recQ1, recoveredSuccess)}
        ${recGate(529, y2, recQ2, recoveredSuccess)}
        ${!recQ0 && !recQ1 && !recQ2 ? `<text x="529" y="64" text-anchor="middle" fill="var(--ok)" font-size="9.5">No X needed</text>` : ''}

        <text x="580" y="64" fill="${recoveredSuccess ? 'var(--ok)' : 'var(--danger)'}" font-size="10.5" font-weight="700">${recoveredSuccess ? 'F = 1.0' : 'Logical X!'}</text>
      </svg>
    </div>
  `;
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

      <div class="grid-3" style="align-items:start;">
        <div>
          <h4>Ideal Distribution (1,024 shots)</h4>
          <div id="noise-ideal-bars"></div>
        </div>
        <div>
          <h4>Noisy Distribution (1,024 shots)</h4>
          <div id="noise-noisy-bars"></div>
        </div>
        <div class="card-subtle" style="text-align:center;">
          <h4 style="margin-top:0;">Reduced Qubit Bloch Contraction</h4>
          <canvas id="noise-bloch-canvas" style="width:250px;height:230px;max-width:100%;display:block;margin:0 auto;" aria-label="Bloch sphere contraction under Kraus channel"></canvas>
          <div id="noise-bloch-readout" class="mono" style="font-size:0.74rem;color:var(--text-muted);margin-top:0.35rem;"></div>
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

    const idealVec = reducedBlochVector(rhoIdeal, nQ);
    const noisyVec = reducedBlochVector(rhoNoisy, nQ);
    drawMixedBlochCanvas(document.getElementById('noise-bloch-canvas'), idealVec, noisyVec, typeSel, p);
    const readout = document.getElementById('noise-bloch-readout');
    if (readout) {
      readout.textContent = `r = (${noisyVec.rx.toFixed(2)}, ${noisyVec.ry.toFixed(2)}, ${noisyVec.rz.toFixed(2)}) | |r| = ${noisyVec.norm.toFixed(3)}`;
    }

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
    const recoveredSuccess = decodedOverlap > 0.99;

    document.getElementById('qec-pipeline').innerHTML = `
      ${renderQecCircuitSvg(errSel, s0, s1, recoveredSuccess)}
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
          <div style="margin-top:0.5rem;font-size:0.86rem;color:${decodedOverlap > 0.99 ? 'var(--ok)' : 'var(--danger)'};">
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

