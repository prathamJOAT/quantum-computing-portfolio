/**
 * Interactive 3D Bloch Sphere Visualizer (Pure HTML5 Canvas 3D projection)
 */
import {
  GATES,
  rxMatrix,
  ryMatrix,
  rzMatrix,
  createBasisState,
  applySingleQubitGate,
  stateToBloch,
  fmtComplex,
} from './quantum-core.js';

export function mountBlochVisualizer(containerId) {
  const root = document.getElementById(containerId);
  if (!root) return;

  root.innerHTML = `
    <div class="grid-2">
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.5rem;">
          <h3 style="margin:0;">3D Bloch Sphere</h3>
          <span class="badge badge-accent">Drag canvas to orbit</span>
        </div>
        <canvas id="bloch-canvas" width="440" height="380" style="width:100%;max-width:440px;height:auto;display:block;margin:0 auto;cursor:grab;"></canvas>
        <p style="font-size:0.82rem;color:var(--text-muted);margin:0.5rem 0 0;">
          Pure single-qubit state: $|\\psi\\rangle = \\cos(\\theta/2)|0\\rangle + e^{i\\phi}\\sin(\\theta/2)|1\\rangle$,
          mapped to $(x, y, z) = (\\sin\\theta\\cos\\phi,\\ \\sin\\theta\\sin\\phi,\\ \\cos\\theta)$.
        </p>
      </div>

      <div class="card">
        <h3 style="margin-top:0;">State &amp; Gate Controls</h3>
        <div style="margin-bottom:0.85rem;">
          <div class="mono" style="font-size:0.74rem;color:var(--text-muted);margin-bottom:0.35rem;">PRESET STATES</div>
          <div class="btn-row" style="margin-top:0;">
            <button class="btn btn-sm bloch-preset" data-preset="0">|0⟩</button>
            <button class="btn btn-sm bloch-preset" data-preset="1">|1⟩</button>
            <button class="btn btn-sm bloch-preset" data-preset="+">|+⟩</button>
            <button class="btn btn-sm bloch-preset" data-preset="-">|−⟩</button>
            <button class="btn btn-sm bloch-preset" data-preset="i">|i⟩</button>
            <button class="btn btn-sm bloch-preset" data-preset="-i">|−i⟩</button>
          </div>
        </div>

        <div style="margin-bottom:0.85rem;">
          <div class="mono" style="font-size:0.74rem;color:var(--text-muted);margin-bottom:0.35rem;">APPLY CLIFFORD / PAULI GATES</div>
          <div class="btn-row" style="margin-top:0;">
            <button class="btn btn-sm bloch-gate" data-gate="X">X</button>
            <button class="btn btn-sm bloch-gate" data-gate="Y">Y</button>
            <button class="btn btn-sm bloch-gate" data-gate="Z">Z</button>
            <button class="btn btn-sm bloch-gate" data-gate="H">H</button>
            <button class="btn btn-sm bloch-gate" data-gate="S">S</button>
            <button class="btn btn-sm bloch-gate" data-gate="T">T</button>
          </div>
        </div>

        <div style="margin-bottom:0.95rem;">
          <div class="mono" style="font-size:0.74rem;color:var(--text-muted);margin-bottom:0.35rem;">
            CONTINUOUS ROTATION ANGLE: <span id="bloch-angle-val">90° (π/2)</span>
          </div>
          <input id="bloch-angle" type="range" min="15" max="360" step="15" value="90" style="width:100%;" />
          <div class="btn-row">
            <button class="btn btn-sm bloch-rot" data-axis="Rx">Apply Rx(θ)</button>
            <button class="btn btn-sm bloch-rot" data-axis="Ry">Apply Ry(θ)</button>
            <button class="btn btn-sm bloch-rot" data-axis="Rz">Apply Rz(θ)</button>
          </div>
        </div>

        <div class="card-subtle" id="bloch-readout" style="font-size:0.86rem;"></div>
      </div>
    </div>
  `;

  let state = createBasisState(1, '0');
  let camYaw = 0.68;
  let camPitch = 0.32;
  let lastOp = 'Initialized to |0⟩';

  const canvas = document.getElementById('bloch-canvas');
  const ctx = canvas.getContext('2d');
  const angleSlider = document.getElementById('bloch-angle');
  const angleLabel = document.getElementById('bloch-angle-val');
  const readout = document.getElementById('bloch-readout');

  function getColors() {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    return {
      bg: dark ? '#111921' : '#ffffff',
      ring: dark ? 'rgba(143, 163, 184, 0.22)' : 'rgba(71, 85, 105, 0.2)',
      axis: dark ? 'rgba(143, 163, 184, 0.55)' : 'rgba(71, 85, 105, 0.55)',
      text: dark ? '#cbd5e1' : '#1e293b',
      vec: dark ? '#38bdf8' : '#0369a1',
      tip: dark ? '#34d399' : '#0f766e',
    };
  }

  function project(x, y, z) {
    // Rotate around Z (yaw) then X (pitch) for intuitive Z-up view
    const cy = Math.cos(camYaw);
    const sy = Math.sin(camYaw);
    const x1 = x * cy - y * sy;
    const y1 = x * sy + y * cy;
    const cp = Math.cos(camPitch);
    const sp = Math.sin(camPitch);
    const y2 = y1 * cp - z * sp;
    const z2 = y1 * sp + z * cp;
    const scale = 135;
    return {
      sx: canvas.width / 2 + x1 * scale,
      sy: canvas.height / 2 - z2 * scale,
      depth: y2,
    };
  }

  function drawCircle(pts, color, dashed = false) {
    ctx.save();
    ctx.beginPath();
    if (dashed) ctx.setLineDash([4, 4]);
    pts.forEach((p, idx) => {
      const pr = project(p[0], p[1], p[2]);
      if (idx === 0) ctx.moveTo(pr.sx, pr.sy);
      else ctx.lineTo(pr.sx, pr.sy);
    });
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  function render() {
    const colors = getColors();
    const bloch = stateToBloch(state[0], state[1]);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Outer sphere silhouette
    ctx.beginPath();
    ctx.arc(canvas.width / 2, canvas.height / 2, 135, 0, Math.PI * 2);
    ctx.strokeStyle = colors.ring;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Equator + meridians
    const steps = 64;
    const eq = [];
    const mx = [];
    const my = [];
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * Math.PI * 2;
      eq.push([Math.cos(t), Math.sin(t), 0]);
      mx.push([Math.cos(t), 0, Math.sin(t)]);
      my.push([0, Math.cos(t), Math.sin(t)]);
    }
    drawCircle(eq, colors.ring, false);
    drawCircle(mx, colors.ring, true);
    drawCircle(my, colors.ring, true);

    // Axes: X, Y, Z
    const axes = [
      { from: [-1.15, 0, 0], to: [1.15, 0, 0], posLbl: '|+⟩ (+x)', negLbl: '|−⟩' },
      { from: [0, -1.15, 0], to: [0, 1.15, 0], posLbl: '|i⟩ (+y)', negLbl: '|−i⟩' },
      { from: [0, 0, -1.15], to: [0, 0, 1.15], posLbl: '|0⟩ (+z)', negLbl: '|1⟩ (−z)' },
    ];
    ctx.font = '12px JetBrains Mono, monospace';
    axes.forEach((ax) => {
      const p1 = project(...ax.from);
      const p2 = project(...ax.to);
      ctx.beginPath();
      ctx.moveTo(p1.sx, p1.sy);
      ctx.lineTo(p2.sx, p2.sy);
      ctx.strokeStyle = colors.axis;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = colors.text;
      ctx.fillText(ax.posLbl, p2.sx + 4, p2.sy + 4);
      ctx.fillText(ax.negLbl, p1.sx - 18, p1.sy + 12);
    });

    // Bloch vector arrow
    const origin = project(0, 0, 0);
    const tip = project(bloch.x, bloch.y, bloch.z);
    const xyProj = project(bloch.x, bloch.y, 0);

    // Projection drop line onto equatorial plane
    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(origin.sx, origin.sy);
    ctx.lineTo(xyProj.sx, xyProj.sy);
    ctx.lineTo(tip.sx, tip.sy);
    ctx.strokeStyle = colors.axis;
    ctx.stroke();
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(origin.sx, origin.sy);
    ctx.lineTo(tip.sx, tip.sy);
    ctx.strokeStyle = colors.vec;
    ctx.lineWidth = 2.8;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(tip.sx, tip.sy, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = colors.tip;
    ctx.fill();

    // Update numeric readout
    const degTheta = (bloch.theta * 180) / Math.PI;
    const degPhi = (bloch.phi * 180) / Math.PI;
    readout.innerHTML = `
      <div class="mono" style="font-size:0.76rem;color:var(--accent);margin-bottom:0.45rem;">${lastOp}</div>
      <div class="mono" style="font-size:0.8rem;line-height:1.65;">
        <div><strong>|ψ⟩</strong> = (${fmtComplex(bloch.alpha)})|0⟩ + (${fmtComplex(bloch.beta)})|1⟩</div>
        <div><strong>Bloch (x, y, z)</strong> = (${bloch.x.toFixed(3)}, ${bloch.y.toFixed(3)}, ${bloch.z.toFixed(3)})</div>
        <div><strong>Polar θ</strong> = ${degTheta.toFixed(1)}° (${bloch.theta.toFixed(3)} rad) &middot; <strong>Azimuth φ</strong> = ${degPhi.toFixed(1)}°</div>
        <div><strong>P(|0⟩)</strong> = ${(bloch.p0 * 100).toFixed(1)}% &middot; <strong>P(|1⟩)</strong> = ${(bloch.p1 * 100).toFixed(1)}%</div>
      </div>
    `;
  }

  // Orbit drag
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  canvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.style.cursor = 'grabbing';
  });
  window.addEventListener('pointerup', () => {
    dragging = false;
    canvas.style.cursor = 'grab';
  });
  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    camYaw += (e.clientX - lastX) * 0.01;
    camPitch = Math.max(-1.2, Math.min(1.2, camPitch + (e.clientY - lastY) * 0.01));
    lastX = e.clientX;
    lastY = e.clientY;
    render();
  });

  // Presets
  root.querySelectorAll('.bloch-preset').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = btn.dataset.preset;
      state = createBasisState(1, '0');
      if (p === '1') state = applySingleQubitGate(state, 1, 0, GATES.X);
      else if (p === '+') state = applySingleQubitGate(state, 1, 0, GATES.H);
      else if (p === '-') {
        state = applySingleQubitGate(state, 1, 0, GATES.X);
        state = applySingleQubitGate(state, 1, 0, GATES.H);
      } else if (p === 'i') {
        state = applySingleQubitGate(state, 1, 0, GATES.H);
        state = applySingleQubitGate(state, 1, 0, GATES.S);
      } else if (p === '-i') {
        state = applySingleQubitGate(state, 1, 0, GATES.H);
        state = applySingleQubitGate(state, 1, 0, GATES.S);
        state = applySingleQubitGate(state, 1, 0, GATES.Z);
      }
      lastOp = `Preset state: |${p}⟩`;
      render();
    });
  });

  // Fixed gates
  root.querySelectorAll('.bloch-gate').forEach((btn) => {
    btn.addEventListener('click', () => {
      const g = btn.dataset.gate;
      state = applySingleQubitGate(state, 1, 0, GATES[g]);
      lastOp = `Applied ${g} gate`;
      render();
    });
  });

  // Rotation slider + buttons
  angleSlider.addEventListener('input', () => {
    const deg = Number(angleSlider.value);
    angleLabel.textContent = `${deg}° (${(deg / 180).toFixed(2)}π)`;
  });
  root.querySelectorAll('.bloch-rot').forEach((btn) => {
    btn.addEventListener('click', () => {
      const deg = Number(angleSlider.value);
      const rad = (deg * Math.PI) / 180;
      const ax = btn.dataset.axis;
      const mat = ax === 'Rx' ? rxMatrix(rad) : ax === 'Ry' ? ryMatrix(rad) : rzMatrix(rad);
      state = applySingleQubitGate(state, 1, 0, mat);
      lastOp = `Applied ${ax}(${deg}°)`;
      render();
    });
  });

  window.addEventListener('themechange', render);
  render();
}

