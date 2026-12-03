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
      <div class="instrument-panel">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.5rem;">
          <h3 style="margin:0;">3D Bloch Sphere Projection</h3>
          <span class="badge badge-accent">Drag canvas to orbit</span>
        </div>
        <canvas id="bloch-canvas" width="440" height="380" style="width:100%;max-width:440px;height:auto;display:block;margin:0 auto;cursor:grab;"></canvas>
        <p style="font-size:0.82rem;color:var(--text-muted);margin:0.5rem 0 0;">
          Pure single-qubit state: $|\\psi\\rangle = \\cos(\\theta/2)|0\\rangle + e^{i\\phi}\\sin(\\theta/2)|1\\rangle$,
          mapped to $(x, y, z) = (\\sin\\theta\\cos\\phi,\\ \\sin\\theta\\sin\\phi,\\ \\cos\\theta)$.
        </p>
      </div>

      <div class="instrument-panel">
        <h3 style="margin-top:0;">State &amp; Unitary Controls</h3>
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
  let dispVec = { x: 0, y: 0, z: 1 };
  let startVec = { x: 0, y: 0, z: 1 };
  let targetVec = { x: 0, y: 0, z: 1 };
  let animT = 1;
  let animRaf = null;
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function animateToCurrentState() {
    const nextB = stateToBloch(state[0], state[1]);
    startVec = { ...dispVec };
    targetVec = { x: nextB.x, y: nextB.y, z: nextB.z };
    if (reduceMotion) {
      dispVec = { ...targetVec };
      animT = 1;
      render();
      return;
    }
    animT = 0;
    if (animRaf) cancelAnimationFrame(animRaf);
    const step = () => {
      animT = Math.min(1, animT + 0.075);
      const ease = 1 - Math.pow(1 - animT, 3);
      let vx = startVec.x + (targetVec.x - startVec.x) * ease;
      let vy = startVec.y + (targetVec.y - startVec.y) * ease;
      let vz = startVec.z + (targetVec.z - startVec.z) * ease;
      const len = Math.hypot(vx, vy, vz);
      if (len > 1e-4) {
        vx /= len;
        vy /= len;
        vz /= len;
      }
      dispVec = { x: vx, y: vy, z: vz };
      render();
      if (animT < 1) {
        animRaf = requestAnimationFrame(step);
      } else {
        dispVec = { ...targetVec };
        render();
      }
    };
    animRaf = requestAnimationFrame(step);
  }

  const canvas = document.getElementById('bloch-canvas');
  const ctx = canvas.getContext('2d');
  const angleSlider = document.getElementById('bloch-angle');
  const angleLabel = document.getElementById('bloch-angle-val');
  const readout = document.getElementById('bloch-readout');

  function getColors() {
    const dark = document.documentElement.getAttribute('data-theme') !== 'light';
    return {
      glowInner: dark ? 'rgba(81, 214, 246, 0.08)' : 'rgba(2, 132, 199, 0.06)',
      ring: dark ? 'rgba(81, 214, 246, 0.24)' : 'rgba(2, 132, 199, 0.22)',
      meridian: dark ? 'rgba(154, 173, 196, 0.16)' : 'rgba(71, 85, 105, 0.16)',
      axis: dark ? 'rgba(154, 173, 196, 0.48)' : 'rgba(71, 85, 105, 0.5)',
      text: dark ? '#DCE6F2' : '#1E293B',
      vecStart: dark ? '#9B8CFF' : '#6D28D9',
      vecEnd: dark ? '#51D6F6' : '#0284C7',
      tip: dark ? '#51D6F6' : '#0284C7',
    };
  }

  function project(x, y, z, cx, cy, scale) {
    // Rotate around Z (yaw) then X (pitch) for intuitive Z-up view
    const cyaw = Math.cos(camYaw);
    const syaw = Math.sin(camYaw);
    const x1 = x * cyaw - y * syaw;
    const y1 = x * syaw + y * cyaw;
    const cp = Math.cos(camPitch);
    const sp = Math.sin(camPitch);
    const y2 = y1 * cp - z * sp;
    const z2 = y1 * sp + z * cp;
    return {
      sx: cx + x1 * scale,
      sy: cy - z2 * scale,
      depth: y2,
    };
  }

  function drawCircle(pts, color, dashed, cx, cy, scale) {
    ctx.save();
    ctx.beginPath();
    if (dashed) ctx.setLineDash([4, 4]);
    pts.forEach((p, idx) => {
      const pr = project(p[0], p[1], p[2], cx, cy, scale);
      if (idx === 0) ctx.moveTo(pr.sx, pr.sy);
      else ctx.lineTo(pr.sx, pr.sy);
    });
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  const EQ_PTS = [];
  const MX_PTS = [];
  const MY_PTS = [];
  for (let i = 0; i <= 56; i++) {
    const t = (i / 56) * Math.PI * 2;
    EQ_PTS.push([Math.cos(t), Math.sin(t), 0]);
    MX_PTS.push([Math.cos(t), 0, Math.sin(t)]);
    MY_PTS.push([0, Math.cos(t), Math.sin(t)]);
  }

  let cachedW = Math.min(440, canvas.parentElement?.clientWidth || 440);
  const cachedH = 380;

  function syncCanvasSize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    cachedW = Math.min(440, canvas.parentElement?.clientWidth || 440);
    canvas.width = cachedW * dpr;
    canvas.height = cachedH * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  syncCanvasSize();

  function render() {
    const cssW = cachedW;
    const cssH = cachedH;

    const cx = cssW / 2;
    const cy = cssH / 2;
    const scale = Math.min(135, cssW * 0.31);
    const colors = getColors();
    const bloch = stateToBloch(state[0], state[1]);
    ctx.clearRect(0, 0, cssW, cssH);

    // Subtle interior sphere glow + silhouette
    const bgGrad = ctx.createRadialGradient(cx - scale * 0.25, cy - scale * 0.25, scale * 0.1, cx, cy, scale);
    bgGrad.addColorStop(0, colors.glowInner);
    bgGrad.addColorStop(1, 'transparent');
    ctx.beginPath();
    ctx.arc(cx, cy, scale, 0, Math.PI * 2);
    ctx.fillStyle = bgGrad;
    ctx.fill();
    ctx.strokeStyle = colors.ring;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Equator + meridians
    drawCircle(EQ_PTS, colors.ring, false, cx, cy, scale);
    drawCircle(MX_PTS, colors.meridian, true, cx, cy, scale);
    drawCircle(MY_PTS, colors.meridian, true, cx, cy, scale);

    // Axes: X, Y, Z
    const axes = [
      { from: [-1.15, 0, 0], to: [1.15, 0, 0], posLbl: '|+⟩ (+x)', negLbl: '|−⟩' },
      { from: [0, -1.15, 0], to: [0, 1.15, 0], posLbl: '|i⟩ (+y)', negLbl: '|−i⟩' },
      { from: [0, 0, -1.15], to: [0, 0, 1.15], posLbl: '|0⟩ (+z)', negLbl: '|1⟩ (−z)' },
    ];
    ctx.font = '11.5px JetBrains Mono, monospace';
    axes.forEach((ax) => {
      const p1 = project(...ax.from, cx, cy, scale);
      const p2 = project(...ax.to, cx, cy, scale);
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

    // Animated Bloch vector arrow (with subtle previous-tip ghost ring while transitioning)
    const drawVx = animT < 1 ? dispVec.x : bloch.x;
    const drawVy = animT < 1 ? dispVec.y : bloch.y;
    const drawVz = animT < 1 ? dispVec.z : bloch.z;
    const origin = project(0, 0, 0, cx, cy, scale);
    const tip = project(drawVx, drawVy, drawVz, cx, cy, scale);
    const xyProj = project(drawVx, drawVy, 0, cx, cy, scale);

    if (animT < 1) {
      const ghostTip = project(startVec.x, startVec.y, startVec.z, cx, cy, scale);
      ctx.save();
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(ghostTip.sx, ghostTip.sy);
      ctx.lineTo(tip.sx, tip.sy);
      ctx.strokeStyle = colors.vecStart;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    }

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

    const vecGrad = ctx.createLinearGradient(origin.sx, origin.sy, tip.sx, tip.sy);
    vecGrad.addColorStop(0, colors.vecStart);
    vecGrad.addColorStop(1, colors.vecEnd);
    ctx.beginPath();
    ctx.moveTo(origin.sx, origin.sy);
    ctx.lineTo(tip.sx, tip.sy);
    ctx.strokeStyle = vecGrad;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(tip.sx, tip.sy, 11, 0, Math.PI * 2);
    ctx.fillStyle = colors.glowInner;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(tip.sx, tip.sy, 5.8, 0, Math.PI * 2);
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
      animateToCurrentState();
    });
  });

  // Fixed gates
  root.querySelectorAll('.bloch-gate').forEach((btn) => {
    btn.addEventListener('click', () => {
      const g = btn.dataset.gate;
      state = applySingleQubitGate(state, 1, 0, GATES[g]);
      lastOp = `Applied ${g} gate`;
      animateToCurrentState();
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
      animateToCurrentState();
    });
  });

  window.addEventListener('themechange', render);
  window.addEventListener('resize', () => {
    syncCanvasSize();
    render();
  });
  render();
}

