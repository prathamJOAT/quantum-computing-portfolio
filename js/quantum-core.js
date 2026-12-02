/**
 * Pure-JS Quantum Statevector & Density-Matrix Simulation Core.
 *
 * Qubit ordering convention (big-endian):
 *   Qubit 0 is the most-significant bit of computational basis indices |q_0 q_1 ... q_{n-1}>.
 *   For a 2-qubit state, index 0 = |00>, 1 = |01>, 2 = |10>, 3 = |11>.
 */

export const SQRT1_2 = Math.SQRT1_2;

export function c(re = 0, im = 0) {
  return { re, im };
}
export function cAdd(a, b) {
  return { re: a.re + b.re, im: a.im + b.im };
}
export function cSub(a, b) {
  return { re: a.re - b.re, im: a.im - b.im };
}
export function cMul(a, b) {
  return { re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re };
}
export function cScale(a, s) {
  return { re: a.re * s, im: a.im * s };
}
export function cConj(a) {
  return { re: a.re, im: -a.im };
}
export function cAbs2(a) {
  return a.re * a.re + a.im * a.im;
}
export function cAbs(a) {
  return Math.hypot(a.re, a.im);
}

export function fmtComplex(z, digits = 3) {
  const re = Math.abs(z.re) < 1e-10 ? 0 : z.re;
  const im = Math.abs(z.im) < 1e-10 ? 0 : z.im;
  if (im === 0) return re.toFixed(digits);
  if (re === 0) return `${im.toFixed(digits)}i`;
  const sign = im >= 0 ? '+' : '-';
  return `${re.toFixed(digits)}${sign}${Math.abs(im).toFixed(digits)}i`;
}

export const GATES = {
  I: [[c(1, 0), c(0, 0)], [c(0, 0), c(1, 0)]],
  X: [[c(0, 0), c(1, 0)], [c(1, 0), c(0, 0)]],
  Y: [[c(0, 0), c(0, -1)], [c(0, 1), c(0, 0)]],
  Z: [[c(1, 0), c(0, 0)], [c(0, 0), c(-1, 0)]],
  H: [[c(SQRT1_2, 0), c(SQRT1_2, 0)], [c(SQRT1_2, 0), c(-SQRT1_2, 0)]],
  S: [[c(1, 0), c(0, 0)], [c(0, 0), c(0, 1)]],
  T: [[c(1, 0), c(0, 0)], [c(0, 0), c(SQRT1_2, SQRT1_2)]],
};

export function rxMatrix(theta) {
  const cs = Math.cos(theta / 2);
  const sn = Math.sin(theta / 2);
  return [[c(cs, 0), c(0, -sn)], [c(0, -sn), c(cs, 0)]];
}

export function ryMatrix(theta) {
  const cs = Math.cos(theta / 2);
  const sn = Math.sin(theta / 2);
  return [[c(cs, 0), c(-sn, 0)], [c(sn, 0), c(cs, 0)]];
}

export function rzMatrix(theta) {
  return [
    [c(Math.cos(-theta / 2), Math.sin(-theta / 2)), c(0, 0)],
    [c(0, 0), c(Math.cos(theta / 2), Math.sin(theta / 2))],
  ];
}

export function getGateMatrix(name, angle = Math.PI / 2) {
  if (GATES[name]) return GATES[name];
  if (name === 'Rx') return rxMatrix(angle);
  if (name === 'Ry') return ryMatrix(angle);
  if (name === 'Rz') return rzMatrix(angle);
  throw new Error(`Unknown single-qubit gate: ${name}`);
}

export function createBasisState(nQubits, bitString = '0'.repeat(nQubits)) {
  const dim = 1 << nQubits;
  const idx = parseInt(bitString.padStart(nQubits, '0'), 2);
  const state = Array.from({ length: dim }, () => c(0, 0));
  state[idx] = c(1, 0);
  return state;
}

export function cloneState(state) {
  return state.map((z) => ({ re: z.re, im: z.im }));
}

export function applySingleQubitGate(state, nQubits, target, matrix) {
  const dim = 1 << nQubits;
  const bitPos = nQubits - 1 - target;
  const bitMask = 1 << bitPos;
  const out = cloneState(state);

  for (let i = 0; i < dim; i++) {
    if ((i & bitMask) === 0) {
      const j = i | bitMask;
      const a0 = state[i];
      const a1 = state[j];
      out[i] = cAdd(cMul(matrix[0][0], a0), cMul(matrix[0][1], a1));
      out[j] = cAdd(cMul(matrix[1][0], a0), cMul(matrix[1][1], a1));
    }
  }
  return out;
}

export function applyCNOT(state, nQubits, control, target) {
  if (control === target) throw new Error('Control and target must differ.');
  const dim = 1 << nQubits;
  const cMask = 1 << (nQubits - 1 - control);
  const tMask = 1 << (nQubits - 1 - target);
  const out = cloneState(state);

  for (let i = 0; i < dim; i++) {
    if ((i & cMask) !== 0 && (i & tMask) === 0) {
      const j = i | tMask;
      out[i] = state[j];
      out[j] = state[i];
    }
  }
  return out;
}

export function applyCZ(state, nQubits, control, target) {
  if (control === target) throw new Error('Control and target must differ.');
  const dim = 1 << nQubits;
  const cMask = 1 << (nQubits - 1 - control);
  const tMask = 1 << (nQubits - 1 - target);
  const out = cloneState(state);

  for (let i = 0; i < dim; i++) {
    if ((i & cMask) !== 0 && (i & tMask) !== 0) {
      out[i] = cScale(state[i], -1);
    }
  }
  return out;
}

export function applySWAP(state, nQubits, q1, q2) {
  if (q1 === q2) return cloneState(state);
  const dim = 1 << nQubits;
  const m1 = 1 << (nQubits - 1 - q1);
  const m2 = 1 << (nQubits - 1 - q2);
  const out = cloneState(state);

  for (let i = 0; i < dim; i++) {
    const b1 = (i & m1) !== 0 ? 1 : 0;
    const b2 = (i & m2) !== 0 ? 1 : 0;
    if (b1 === 1 && b2 === 0) {
      const j = (i & ~m1) | m2;
      out[i] = state[j];
      out[j] = state[i];
    }
  }
  return out;
}

export function applyCCX(state, nQubits, c1, c2, target) {
  const dim = 1 << nQubits;
  const m1 = 1 << (nQubits - 1 - c1);
  const m2 = 1 << (nQubits - 1 - c2);
  const mt = 1 << (nQubits - 1 - target);
  const out = cloneState(state);

  for (let i = 0; i < dim; i++) {
    if ((i & m1) !== 0 && (i & m2) !== 0 && (i & mt) === 0) {
      const j = i | mt;
      out[i] = state[j];
      out[j] = state[i];
    }
  }
  return out;
}

export function applyControlledPhase(state, nQubits, control, target, phi) {
  if (control === target) throw new Error('Control and target must differ.');
  const dim = 1 << nQubits;
  const cMask = 1 << (nQubits - 1 - control);
  const tMask = 1 << (nQubits - 1 - target);
  const phase = c(Math.cos(phi), Math.sin(phi));
  const out = cloneState(state);

  for (let i = 0; i < dim; i++) {
    if ((i & cMask) !== 0 && (i & tMask) !== 0) {
      out[i] = cMul(state[i], phase);
    }
  }
  return out;
}

export function measureProbabilities(state) {
  return state.map((amp) => cAbs2(amp));
}

export function sampleShots(state, shots = 1024, rng = Math.random) {
  const probs = measureProbabilities(state);
  const counts = new Array(probs.length).fill(0);
  const cdf = [];
  let acc = 0;
  for (let i = 0; i < probs.length; i++) {
    acc += probs[i];
    cdf.push(acc);
  }
  for (let s = 0; s < shots; s++) {
    const r = rng() * acc;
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

export function measureSingleQubit(state, nQubits, target, rng = Math.random) {
  const dim = 1 << nQubits;
  const mask = 1 << (nQubits - 1 - target);
  let p1 = 0;
  for (let i = 0; i < dim; i++) {
    if ((i & mask) !== 0) p1 += cAbs2(state[i]);
  }
  const outcome = rng() < p1 ? 1 : 0;
  const norm = Math.sqrt(outcome === 1 ? p1 : 1 - p1) || 1;
  const collapsed = state.map((amp, i) => {
    const bit = (i & mask) !== 0 ? 1 : 0;
    return bit === outcome ? cScale(amp, 1 / norm) : c(0, 0);
  });
  return { outcome, state: collapsed, p0: 1 - p1, p1 };
}

export function formatDirac(state, nQubits, threshold = 1e-4) {
  const terms = [];
  for (let i = 0; i < state.length; i++) {
    const p = cAbs2(state[i]);
    if (p < threshold * threshold) continue;
    const label = i.toString(2).padStart(nQubits, '0');
    terms.push(`(${fmtComplex(state[i], 3)})|${label}⟩`);
  }
  return terms.length ? terms.join(' + ') : '0';
}

export function stateToBloch(alpha, beta) {
  // Remove global phase of alpha when non-zero for clean polar angles
  const p0 = cAbs2(alpha);
  const p1 = cAbs2(beta);
  const clampedP0 = Math.min(1, Math.max(0, p0));
  const theta = 2 * Math.acos(Math.sqrt(clampedP0));
  // Bloch vector r = (2 Re(alpha* beta), 2 Im(alpha* beta), |alpha|^2 - |beta|^2)
  const cross = cMul(cConj(alpha), beta);
  const x = 2 * cross.re;
  const y = 2 * cross.im;
  const z = p0 - p1;
  let phi = Math.atan2(y, x);
  if (phi < 0) phi += 2 * Math.PI;
  if (Math.hypot(x, y) < 1e-8) phi = 0;
  return { x, y, z, theta, phi, p0, p1, alpha, beta };
}

/* ── Density Matrix & Kraus Noise Channels (for Noise & QEC Lab) ── */

export function stateToDensity(state) {
  const dim = state.length;
  return Array.from({ length: dim }, (_, r) =>
    Array.from({ length: dim }, (_, col) => cMul(state[r], cConj(state[col])))
  );
}

export function embedSingleQubitOperator(op2x2, nQubits, target) {
  const dim = 1 << nQubits;
  const bitPos = nQubits - 1 - target;
  const bitMask = 1 << bitPos;
  const full = Array.from({ length: dim }, () => Array.from({ length: dim }, () => c(0, 0)));

  for (let i = 0; i < dim; i++) {
    const bRow = (i & bitMask) !== 0 ? 1 : 0;
    const base = i & ~bitMask;
    full[i][base] = op2x2[bRow][0];
    full[i][base | bitMask] = op2x2[bRow][1];
  }
  return full;
}

function matMul(A, B) {
  const n = A.length;
  const out = Array.from({ length: n }, () => Array.from({ length: n }, () => c(0, 0)));
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < n; k++) {
      const aik = A[i][k];
      if (aik.re === 0 && aik.im === 0) continue;
      for (let j = 0; j < n; j++) {
        out[i][j] = cAdd(out[i][j], cMul(aik, B[k][j]));
      }
    }
  }
  return out;
}

function matDag(A) {
  const n = A.length;
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => cConj(A[j][i])));
}

export function applyKrausChannel(rho, nQubits, target, kraus2x2) {
  const dim = 1 << nQubits;
  const out = Array.from({ length: dim }, () => Array.from({ length: dim }, () => c(0, 0)));
  for (const k2 of kraus2x2) {
    const K = embedSingleQubitOperator(k2, nQubits, target);
    const term = matMul(matMul(K, rho), matDag(K));
    for (let i = 0; i < dim; i++) {
      for (let j = 0; j < dim; j++) {
        out[i][j] = cAdd(out[i][j], term[i][j]);
      }
    }
  }
  return out;
}

export function scaleMat2(M, scalar) {
  return M.map((row) => row.map((v) => cScale(v, scalar)));
}

export function bitFlipKraus(p) {
  return [scaleMat2(GATES.I, Math.sqrt(1 - p)), scaleMat2(GATES.X, Math.sqrt(p))];
}

export function phaseFlipKraus(p) {
  return [scaleMat2(GATES.I, Math.sqrt(1 - p)), scaleMat2(GATES.Z, Math.sqrt(p))];
}

export function depolarizingKraus(p) {
  const s0 = Math.sqrt(1 - (3 * p) / 4);
  const sp = Math.sqrt(p / 4);
  return [
    scaleMat2(GATES.I, s0),
    scaleMat2(GATES.X, sp),
    scaleMat2(GATES.Y, sp),
    scaleMat2(GATES.Z, sp),
  ];
}

export function densityDiagonalProbs(rho) {
  return rho.map((row, i) => Math.max(0, row[i].re));
}

