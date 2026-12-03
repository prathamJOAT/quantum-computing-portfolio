/**
 * Interactive Quantum Circuit Playground (Drag-and-Drop + Click-to-Place + Step Execution)
 */
import {
  getGateMatrix,
  createBasisState,
  applySingleQubitGate,
  applyCNOT,
  applyCZ,
  applySWAP,
  measureProbabilities,
  sampleShots,
  formatDirac,
  fmtComplex,
  cAbs2,
} from './quantum-core.js';

const SINGLE_GATES = ['X', 'Y', 'Z', 'H', 'S', 'T', 'Rx', 'Ry', 'Rz'];
const TWO_QUBIT_GATES = ['CNOT', 'CZ', 'SWAP'];

export function mountCircuitPlayground(containerId) {
  const root = document.getElementById(containerId);
  if (!root) return;

  let nQubits = 2;
  const nCols = 8;
  let initialBits = ['0', '0', '0', '0'];
  let grid = createEmptyGrid(nQubits, nCols); // cell = null | { gate, angle?, pairWith?, role: 'target'|'control'|'swap' }
  let selectedGate = 'H';
  let currentAngleDeg = 90;
  let stepIndex = nCols; // nCols = run full circuit; 0..nCols-1 = partial up to column
  let pendingControl = null; // { col, qubit } for 2-qubit gate wiring
  let lastShots = null;
  let lastPlaced = null; // { q, col } for micro-pop feedback

  // Start with a clean H|0> demonstration on qubit 0 so user sees live math immediately
  grid[0][0] = { gate: 'H' };

  function createEmptyGrid(rows, cols) {
    return Array.from({ length: rows }, () => Array.from({ length: cols }, () => null));
  }

  function clearColumnConflict(col, q) {
    const existing = grid[q][col];
    if (!existing) return;
    if (existing.pairWith !== undefined) {
      grid[existing.pairWith][col] = null;
    }
    grid[q][col] = null;
  }

  function evaluateSteps() {
    const initStr = initialBits.slice(0, nQubits).join('');
    let state = createBasisState(nQubits, initStr);
    const history = [{ col: -1, desc: `Initial computational basis |${initStr}⟩`, state }];

    const maxCol = Math.min(stepIndex, nCols);
    for (let col = 0; col < maxCol; col++) {
      const ops = [];
      for (let q = 0; q < nQubits; q++) {
        const cell = grid[q][col];
        if (!cell) continue;
        if (SINGLE_GATES.includes(cell.gate)) {
          const rad = ((cell.angle ?? 90) * Math.PI) / 180;
          state = applySingleQubitGate(state, nQubits, q, getGateMatrix(cell.gate, rad));
          ops.push(cell.gate.startsWith('R') ? `${cell.gate}(${cell.angle ?? 90}°) on q${q}` : `${cell.gate} on q${q}`);
        } else if (cell.role === 'control') {
          if (cell.gate === 'CNOT') {
            state = applyCNOT(state, nQubits, q, cell.pairWith);
            ops.push(`CNOT(q${q}→q${cell.pairWith})`);
          } else if (cell.gate === 'CZ') {
            state = applyCZ(state, nQubits, q, cell.pairWith);
            ops.push(`CZ(q${q},q${cell.pairWith})`);
          } else if (cell.gate === 'SWAP') {
            state = applySWAP(state, nQubits, q, cell.pairWith);
            ops.push(`SWAP(q${q},q${cell.pairWith})`);
          }
        }
      }
      history.push({
        col,
        desc: ops.length ? `Step ${col + 1}: ${ops.join(', ')}` : `Step ${col + 1}: Identity (no gates)`,
        state,
      });
    }
    return { finalState: state, history };
  }

  function buildMarkup() {
    root.innerHTML = `
      <div class="notice">
        <strong>Classical Statevector Simulation Notice:</strong> This playground computes exact complex amplitudes
        $(\\mathbb{C}^{2^n})$ in your browser. It is mathematically exact for ideal gates and does not connect to physical quantum hardware.
      </div>

      <div class="instrument-panel" style="margin-bottom:1.4rem;">
        <div class="controls-row" style="justify-content:space-between;border-bottom:1px solid var(--border);padding-bottom:0.85rem;">
          <div style="display:flex;flex-wrap:wrap;gap:0.85rem;align-items:flex-end;">
            <div class="control-group">
              <label for="pg-qubits">REGISTER</label>
              <select id="pg-qubits">
                <option value="1">1 Qubit</option>
                <option value="2" selected>2 Qubits</option>
                <option value="3">3 Qubits</option>
                <option value="4">4 Qubits</option>
              </select>
            </div>
            <div class="control-group">
              <label for="pg-angle">ROTATION θ°</label>
              <input id="pg-angle" type="number" min="-360" max="360" step="15" value="${currentAngleDeg}" style="width:88px;" />
            </div>
          </div>
          <div class="control-group">
            <label>PRESETS</label>
            <div class="btn-row" style="margin-top:0;">
              <button class="btn btn-sm pg-preset" data-preset="hadamard">H|0⟩</button>
              <button class="btn btn-sm pg-preset" data-preset="bell">Bell |Φ+⟩</button>
              <button class="btn btn-sm pg-preset" data-preset="ghz">3Q GHZ</button>
              <button class="btn btn-sm" id="pg-clear">Clear</button>
            </div>
          </div>
        </div>

        <div class="lab-ide">
          <aside class="gate-sidebar" aria-label="Gate palette">
            <div class="mono" style="font-size:0.68rem;color:var(--accent);letter-spacing:0.08em;">GATE PALETTE</div>
            <p style="font-size:0.75rem;color:var(--text-muted);margin:0.25rem 0 0.55rem;line-height:1.4;">
              Drag onto a wire slot or click gate &rarr; slot (click filled slot to remove).
            </p>
            <div class="gate-palette" id="pg-palette">
              ${[...SINGLE_GATES, ...TWO_QUBIT_GATES].map((g) => `
                <button type="button" draggable="true" data-gate="${g}" class="gate-chip ${selectedGate === g ? 'selected' : ''}">${g}</button>
              `).join('')}
            </div>
          </aside>

          <div>
            <div id="pg-wire-hint" class="mono" style="font-size:0.75rem;color:var(--warn);min-height:1.15rem;margin-bottom:0.45rem;"></div>
            <div class="circuit-grid" id="pg-grid"></div>
            <div class="btn-row" style="align-items:center;justify-content:space-between;margin-top:0.9rem;">
              <div class="btn-row" style="margin-top:0;">
                <button class="btn btn-sm" id="pg-step-reset">Step 0</button>
                <button class="btn btn-sm" id="pg-step-next">Next Step &rarr;</button>
                <button class="btn btn-sm btn-primary" id="pg-run-all">Run Full Circuit</button>
              </div>
              <button class="btn btn-sm" id="pg-sample-shots">Simulate 1,024 Shots</button>
            </div>
          </div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <h3 style="margin-top:0;">Statevector &amp; Intermediate Evolution</h3>
          <div id="pg-dirac" class="card-subtle mono" style="font-size:0.84rem;margin-bottom:0.85rem;word-break:break-word;border-left:2px solid var(--accent);"></div>
          <div id="pg-math-note" style="font-size:0.86rem;color:var(--text-muted);margin-bottom:0.85rem;"></div>
          <div id="pg-history" style="font-size:0.8rem;max-height:220px;overflow-y:auto;"></div>
        </div>

        <div class="card">
          <h3 style="margin-top:0;">Measurement Probabilities &amp; Shot Histogram</h3>
          <div id="pg-probs"></div>
          <div id="pg-shots-wrap" style="margin-top:1rem;"></div>
        </div>
      </div>
    `;

    attachStaticEvents();
    renderDynamic();
  }

  function renderGrid() {
    const gridEl = document.getElementById('pg-grid');
    let html = '';
    for (let q = 0; q < nQubits; q++) {
      html += `<div class="wire-row">`;
      html += `<button type="button" class="btn btn-sm wire-label pg-basis" data-q="${q}" title="Toggle initial state |0⟩ / |1⟩">q${q}: |${initialBits[q]}⟩</button>`;
      for (let col = 0; col < nCols; col++) {
        const cell = grid[q][col];
        const isActive = stepIndex > col;
        let cls = 'circuit-slot';
        if (isActive) cls += ' active-step';
        if (lastPlaced && lastPlaced.q === q && lastPlaced.col === col) cls += ' just-placed';
        let label = '';
        if (cell) {
          if (cell.role === 'control') {
            cls += ' ctrl-dot';
            label = cell.gate === 'SWAP' ? '×' : '●';
          } else {
            cls += ' filled';
            if (cell.gate === 'CNOT') label = '⊕';
            else if (cell.gate === 'CZ') label = 'Z';
            else if (cell.gate === 'SWAP') label = '×';
            else if (cell.gate.startsWith('R')) label = `${cell.gate}(${cell.angle}°)`;
            else label = cell.gate;
          }
        }
        html += `<div class="${cls}" data-q="${q}" data-col="${col}" tabindex="0" role="button" aria-label="Qubit ${q} step ${col + 1}">${label}</div>`;
      }
      html += `</div>`;
    }
    gridEl.innerHTML = html;

    // Bind basis toggles
    gridEl.querySelectorAll('.pg-basis').forEach((btn) => {
      btn.addEventListener('click', () => {
        const q = Number(btn.dataset.q);
        initialBits[q] = initialBits[q] === '0' ? '1' : '0';
        lastShots = null;
        renderDynamic();
      });
    });

    // Bind slot clicks + drag/drop
    gridEl.querySelectorAll('.circuit-slot').forEach((slot) => {
      const q = Number(slot.dataset.q);
      const col = Number(slot.dataset.col);

      slot.addEventListener('click', () => handleSlotAction(q, col));
      slot.addEventListener('dragover', (e) => e.preventDefault());
      slot.addEventListener('drop', (e) => {
        e.preventDefault();
        const droppedGate = e.dataTransfer.getData('text/plain');
        if (droppedGate) {
          selectedGate = droppedGate;
          updatePaletteSelection();
          handleSlotAction(q, col);
        }
      });
    });
  }

  function handleSlotAction(q, col) {
    lastShots = null;
    const hintEl = document.getElementById('pg-wire-hint');

    if (pendingControl) {
      if (pendingControl.col !== col || pendingControl.qubit === q) {
        pendingControl = null;
        hintEl.textContent = 'Cancelled two-qubit gate placement (select a different qubit in the same step column).';
        renderDynamic();
        return;
      }
      clearColumnConflict(col, pendingControl.qubit);
      clearColumnConflict(col, q);
      grid[pendingControl.qubit][col] = { gate: pendingControl.gate, role: 'control', pairWith: q };
      grid[q][col] = { gate: pendingControl.gate, role: 'target', pairWith: pendingControl.qubit };
      pendingControl = null;
      lastPlaced = { q, col };
      hintEl.textContent = '';
      renderDynamic();
      lastPlaced = null;
      return;
    }

    if (grid[q][col]) {
      clearColumnConflict(col, q);
      hintEl.textContent = '';
      renderDynamic();
      return;
    }

    if (TWO_QUBIT_GATES.includes(selectedGate)) {
      if (nQubits < 2) {
        hintEl.textContent = 'Select at least 2 qubits to place a multi-qubit gate.';
        return;
      }
      pendingControl = { gate: selectedGate, qubit: q, col };
      hintEl.textContent = `Select target qubit in column ${col + 1} for ${selectedGate} (control/first qubit: q${q}).`;
      return;
    }

    clearColumnConflict(col, q);
    grid[q][col] = SINGLE_GATES.includes(selectedGate) && selectedGate.startsWith('R')
      ? { gate: selectedGate, angle: currentAngleDeg }
      : { gate: selectedGate };
    lastPlaced = { q, col };
    hintEl.textContent = '';
    renderDynamic();
    lastPlaced = null;
  }

  function renderDynamic() {
    renderGrid();
    const { finalState, history } = evaluateSteps();
    const probs = measureProbabilities(finalState);

    // Algebraic expression
    const diracEl = document.getElementById('pg-dirac');
    diracEl.innerHTML = `<strong>|ψ⟩</strong> = ${formatDirac(finalState, nQubits)}`;

    // Contextual algebraic note (including explicit H|0> demonstration)
    const noteEl = document.getElementById('pg-math-note');
    if (nQubits === 1 && grid[0][0]?.gate === 'H' && initialBits[0] === '0') {
      noteEl.innerHTML = `<strong>Worked transformation:</strong> $H|0\\rangle = \\frac{1}{\\sqrt{2}}(|0\\rangle + |1\\rangle) \\approx 0.707|0\\rangle + 0.707|1\\rangle$, giving $P(0)=P(1)=0.50$.`;
    } else if (nQubits === 2 && grid[0][0]?.gate === 'H' && grid[0][1]?.gate === 'CNOT') {
      noteEl.innerHTML = `<strong>Entangled Bell State:</strong> $\\mathrm{CNOT}(H \\otimes I)|00\\rangle = \\frac{1}{\\sqrt{2}}(|00\\rangle + |11\\rangle)$.`;
    } else {
      noteEl.textContent = `Showing state after ${Math.min(stepIndex, nCols)} of ${nCols} circuit columns (big-endian |q0…q${nQubits - 1}⟩).`;
    }

    // Intermediate step list
    const histEl = document.getElementById('pg-history');
    histEl.innerHTML = history.map((h) => `
      <div style="padding:0.35rem 0;border-bottom:1px solid var(--border);">
        <div class="mono" style="font-size:0.74rem;color:var(--accent);">${h.desc}</div>
        <div class="mono" style="font-size:0.74rem;color:var(--text-muted);">${formatDirac(h.state, nQubits)}</div>
      </div>
    `).join('');

    // Exact probabilities + amplitude breakdown
    const probsEl = document.getElementById('pg-probs');
    probsEl.innerHTML = probs.map((p, i) => {
      const lbl = i.toString(2).padStart(nQubits, '0');
      return `
        <div class="prob-row">
          <span>|${lbl}⟩</span>
          <div class="prob-track"><div class="prob-fill" style="width:${(p * 100).toFixed(1)}%"></div></div>
          <span>${(p * 100).toFixed(1)}% (${fmtComplex(finalState[i], 2)})</span>
        </div>
      `;
    }).join('');

    // Shot histogram if sampled
    const shotsWrap = document.getElementById('pg-shots-wrap');
    if (lastShots) {
      const total = lastShots.reduce((a, b) => a + b, 0);
      shotsWrap.innerHTML = `
        <div class="mono" style="font-size:0.74rem;color:var(--text-muted);margin-bottom:0.4rem;">SIMULATED MEASUREMENT HISTOGRAM (${total} SHOTS)</div>
        ${lastShots.map((cnt, i) => {
          const lbl = i.toString(2).padStart(nQubits, '0');
          return `
            <div class="prob-row">
              <span>|${lbl}⟩</span>
              <div class="prob-track"><div class="prob-fill prob-fill-2" style="width:${((cnt / total) * 100).toFixed(1)}%"></div></div>
              <span>${cnt} (${((cnt / total) * 100).toFixed(1)}%)</span>
            </div>
          `;
        }).join('')}
      `;
    } else {
      shotsWrap.innerHTML = `<p style="font-size:0.82rem;color:var(--text-muted);margin:0;">Click <strong>Simulate 1,024 Shots</strong> to sample measurement outcomes from the Born probabilities.</p>`;
    }

    if (typeof window.renderMathInElement === 'function') {
      window.renderMathInElement(noteEl, {
        delimiters: [{ left: '$', right: '$', display: false }],
        throwOnError: false,
      });
    }
  }

  function updatePaletteSelection() {
    root.querySelectorAll('.gate-chip').forEach((chip) => {
      chip.classList.toggle('selected', chip.dataset.gate === selectedGate);
    });
  }

  function attachStaticEvents() {
    document.getElementById('pg-qubits').addEventListener('change', (e) => {
      nQubits = Number(e.target.value);
      grid = createEmptyGrid(nQubits, nCols);
      pendingControl = null;
      lastShots = null;
      renderDynamic();
    });

    document.getElementById('pg-angle').addEventListener('input', (e) => {
      currentAngleDeg = Number(e.target.value) || 0;
    });

    root.querySelectorAll('.gate-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        selectedGate = chip.dataset.gate;
        pendingControl = null;
        document.getElementById('pg-wire-hint').textContent = '';
        updatePaletteSelection();
      });
      chip.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', chip.dataset.gate);
      });
    });

    root.querySelectorAll('.pg-preset').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = btn.dataset.preset;
        pendingControl = null;
        lastShots = null;
        if (p === 'hadamard') {
          nQubits = 1;
          document.getElementById('pg-qubits').value = '1';
          initialBits = ['0', '0', '0', '0'];
          grid = createEmptyGrid(1, nCols);
          grid[0][0] = { gate: 'H' };
        } else if (p === 'bell') {
          nQubits = 2;
          document.getElementById('pg-qubits').value = '2';
          initialBits = ['0', '0', '0', '0'];
          grid = createEmptyGrid(2, nCols);
          grid[0][0] = { gate: 'H' };
          grid[0][1] = { gate: 'CNOT', role: 'control', pairWith: 1 };
          grid[1][1] = { gate: 'CNOT', role: 'target', pairWith: 0 };
        } else if (p === 'ghz') {
          nQubits = 3;
          document.getElementById('pg-qubits').value = '3';
          initialBits = ['0', '0', '0', '0'];
          grid = createEmptyGrid(3, nCols);
          grid[0][0] = { gate: 'H' };
          grid[0][1] = { gate: 'CNOT', role: 'control', pairWith: 1 };
          grid[1][1] = { gate: 'CNOT', role: 'target', pairWith: 0 };
          grid[1][2] = { gate: 'CNOT', role: 'control', pairWith: 2 };
          grid[2][2] = { gate: 'CNOT', role: 'target', pairWith: 1 };
        }
        stepIndex = nCols;
        renderDynamic();
      });
    });

    document.getElementById('pg-clear').addEventListener('click', () => {
      grid = createEmptyGrid(nQubits, nCols);
      pendingControl = null;
      lastShots = null;
      stepIndex = nCols;
      renderDynamic();
    });

    document.getElementById('pg-step-reset').addEventListener('click', () => {
      stepIndex = 0;
      lastShots = null;
      renderDynamic();
    });
    document.getElementById('pg-step-next').addEventListener('click', () => {
      if (stepIndex < nCols) stepIndex++;
      lastShots = null;
      renderDynamic();
    });
    document.getElementById('pg-run-all').addEventListener('click', () => {
      stepIndex = nCols;
      renderDynamic();
    });
    document.getElementById('pg-sample-shots').addEventListener('click', () => {
      const { finalState } = evaluateSteps();
      lastShots = sampleShots(finalState, 1024);
      renderDynamic();
    });
  }

  buildMarkup();
}

