import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  c,
  cAbs2,
  cAdd,
  cMul,
  cConj,
  GATES,
  rxMatrix,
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
  stateToBloch,
  stateToDensity,
  applyKrausChannel,
  bitFlipKraus,
  phaseFlipKraus,
  depolarizingKraus,
  densityDiagonalProbs,
} from '../js/quantum-core.js';

function approx(actual, expected, tol = 1e-9) {
  assert.ok(Math.abs(actual - expected) <= tol, `Expected ${expected}, got ${actual}`);
}

test('H|0> creates equal superposition (|0> + |1>)/sqrt(2)', () => {
  const s0 = createBasisState(1, '0');
  const sh = applySingleQubitGate(s0, 1, 0, GATES.H);
  approx(sh[0].re, Math.SQRT1_2);
  approx(sh[1].re, Math.SQRT1_2);
  const probs = measureProbabilities(sh);
  approx(probs[0], 0.5);
  approx(probs[1], 0.5);
});

test('Bell state H(0) followed by CNOT(0,1) produces (|00> + |11>)/sqrt(2)', () => {
  let state = createBasisState(2, '00');
  state = applySingleQubitGate(state, 2, 0, GATES.H);
  state = applyCNOT(state, 2, 0, 1);
  const probs = measureProbabilities(state);
  approx(probs[0], 0.5);
  approx(probs[1], 0.0);
  approx(probs[2], 0.0);
  approx(probs[3], 0.5);
});

test('CZ flips phase of |11> only and SWAP exchanges qubits', () => {
  const s = createBasisState(2, '10');
  const swapped = applySWAP(s, 2, 0, 1);
  approx(cAbs2(swapped[1]), 1.0);

  let uniform = createBasisState(2, '00');
  uniform = applySingleQubitGate(uniform, 2, 0, GATES.H);
  uniform = applySingleQubitGate(uniform, 2, 1, GATES.H);
  const cz = applyCZ(uniform, 2, 0, 1);
  approx(cz[0].re, 0.5);
  approx(cz[1].re, 0.5);
  approx(cz[2].re, 0.5);
  approx(cz[3].re, -0.5);
});

test('Rotation gates Rx, Ry, Rz match Bloch sphere axes', () => {
  const s0 = createBasisState(1, '0');
  const rx = applySingleQubitGate(s0, 1, 0, rxMatrix(Math.PI));
  approx(stateToBloch(rx[0], rx[1]).z, -1.0);

  const ry = applySingleQubitGate(s0, 1, 0, ryMatrix(Math.PI / 2));
  const blochY = stateToBloch(ry[0], ry[1]);
  approx(blochY.x, 1.0);
  approx(blochY.z, 0.0);

  let plus = applySingleQubitGate(s0, 1, 0, GATES.H);
  plus = applySingleQubitGate(plus, 1, 0, rzMatrix(Math.PI / 2));
  const blochZ = stateToBloch(plus[0], plus[1]);
  approx(blochZ.y, 1.0);
  approx(blochZ.x, 0.0);
});

test('CCX (Toffoli) and Controlled-Phase preserve unit norm', () => {
  let s = createBasisState(3, '110');
  s = applyCCX(s, 3, 0, 1, 2);
  approx(cAbs2(s[7]), 1.0);

  s = applyControlledPhase(s, 3, 0, 2, Math.PI / 2);
  approx(s[7].im, 1.0);
});

test('3-Qubit QFT followed by inverse QFT recovers initial basis state', () => {
  for (const bits of ['000', '101', '110']) {
    let s = createBasisState(3, bits);
    s = applySingleQubitGate(s, 3, 0, GATES.H);
    s = applyControlledPhase(s, 3, 1, 0, Math.PI / 2);
    s = applyControlledPhase(s, 3, 2, 0, Math.PI / 4);
    s = applySingleQubitGate(s, 3, 1, GATES.H);
    s = applyControlledPhase(s, 3, 2, 1, Math.PI / 2);
    s = applySingleQubitGate(s, 3, 2, GATES.H);
    s = applySWAP(s, 3, 0, 2);

    // Every QFT output probability must be uniform 1/8
    measureProbabilities(s).forEach((p) => approx(p, 0.125));

    // Inverse QFT
    s = applySWAP(s, 3, 0, 2);
    s = applySingleQubitGate(s, 3, 2, GATES.H);
    s = applyControlledPhase(s, 3, 2, 1, -Math.PI / 2);
    s = applySingleQubitGate(s, 3, 1, GATES.H);
    s = applyControlledPhase(s, 3, 2, 0, -Math.PI / 4);
    s = applyControlledPhase(s, 3, 1, 0, -Math.PI / 2);
    s = applySingleQubitGate(s, 3, 0, GATES.H);

    approx(cAbs2(s[parseInt(bits, 2)]), 1.0);
  }
});

test('Quantum Phase Estimation recovers exact dyadic eigenphases', () => {
  for (const [phi, expectedIdx] of [[0.0, 0], [0.25, 1], [0.5, 2], [0.75, 3]]) {
    const angle = 2 * Math.PI * phi;
    let s = createBasisState(3, '001');
    s = applySingleQubitGate(s, 3, 0, GATES.H);
    s = applySingleQubitGate(s, 3, 1, GATES.H);
    s = applyControlledPhase(s, 3, 1, 2, angle);
    s = applyControlledPhase(s, 3, 0, 2, 2 * angle);
    s = applySWAP(s, 3, 0, 1);
    s = applySingleQubitGate(s, 3, 1, GATES.H);
    s = applyControlledPhase(s, 3, 1, 0, -Math.PI / 2);
    s = applySingleQubitGate(s, 3, 0, GATES.H);
    const full = measureProbabilities(s);
    const regProb = full[expectedIdx * 2] + full[expectedIdx * 2 + 1];
    approx(regProb, 1.0);
  }
});

test('Quantum Teleportation achieves fidelity 1.0 across random collapse branches', () => {
  const th = Math.PI / 3;
  const ph = Math.PI / 4;
  let target = createBasisState(1, '0');
  target = applySingleQubitGate(target, 1, 0, ryMatrix(th));
  target = applySingleQubitGate(target, 1, 0, rzMatrix(ph));

  for (const rngVal of [0.1, 0.9]) {
    let s = createBasisState(3, '000');
    s = applySingleQubitGate(s, 3, 0, ryMatrix(th));
    s = applySingleQubitGate(s, 3, 0, rzMatrix(ph));
    s = applySingleQubitGate(s, 3, 1, GATES.H);
    s = applyCNOT(s, 3, 1, 2);
    s = applyCNOT(s, 3, 0, 1);
    s = applySingleQubitGate(s, 3, 0, GATES.H);

    const m0 = measureSingleQubit(s, 3, 0, () => rngVal);
    const m1 = measureSingleQubit(m0.state, 3, 1, () => rngVal);
    s = m1.state;
    if (m1.outcome === 1) s = applySingleQubitGate(s, 3, 2, GATES.X);
    if (m0.outcome === 1) s = applySingleQubitGate(s, 3, 2, GATES.Z);

    const prefix = (m0.outcome << 2) | (m1.outcome << 1);
    const overlap = cAdd(cMul(cConj(target[0]), s[prefix]), cMul(cConj(target[1]), s[prefix | 1]));
    approx(cAbs2(overlap), 1.0);
  }
});

test('Kraus noise channels and 3-qubit bit-flip QEC behave accurately', () => {
  const s0 = createBasisState(1, '0');
  const rho0 = stateToDensity(s0);
  const pBF = densityDiagonalProbs(applyKrausChannel(rho0, 1, 0, bitFlipKraus(0.25)));
  approx(pBF[0], 0.75);
  approx(pBF[1], 0.25);

  const sPlus = applySingleQubitGate(s0, 1, 0, GATES.H);
  const rhoPF = applyKrausChannel(stateToDensity(sPlus), 1, 0, phaseFlipKraus(0.5));
  approx(rhoPF[0][1].re, 0.0);

  const pDep = densityDiagonalProbs(applyKrausChannel(rho0, 1, 0, depolarizingKraus(1.0)));
  approx(pDep[0], 0.5);
  approx(pDep[1], 0.5);

  // 3-qubit bit-flip code recovery on arbitrary superposition
  const alpha = Math.cos(0.4);
  const beta = Math.sin(0.4);
  let logical = createBasisState(3, '000');
  logical[0] = c(alpha, 0);
  logical[4] = c(beta, 0);
  const encoded = applyCNOT(applyCNOT(logical, 3, 0, 1), 3, 0, 2);

  for (const errQ of [0, 1, 2]) {
    const noisy = applySingleQubitGate(encoded, 3, errQ, GATES.X);
    const recovered = applySingleQubitGate(noisy, 3, errQ, GATES.X);
    const decoded = applyCNOT(applyCNOT(recovered, 3, 0, 2), 3, 0, 1);
    approx(decoded[0].re, alpha);
    approx(decoded[4].re, beta);
  }
});

test('All internal relative HTML links resolve to existing files in the repository', () => {
  const repoRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
  const htmlFiles = fs.readdirSync(repoRoot).filter((f) => f.endsWith('.html'));
  assert.ok(htmlFiles.length >= 8, `Expected >= 8 HTML pages, found ${htmlFiles.length}`);

  const refPattern = /(?:href|src)=["'](\.\/[^"'#?]+)["']/g;
  for (const file of htmlFiles) {
    const content = fs.readFileSync(path.join(repoRoot, file), 'utf8');
    let m;
    while ((m = refPattern.exec(content)) !== null) {
      const target = path.join(repoRoot, m[1]);
      assert.ok(fs.existsSync(target), `Broken relative reference ${m[1]} in ${file}`);
    }
  }
});
