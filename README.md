# Quantum Computing Research & Engineering Portfolio

Static, zero-build-step portfolio for **Pratham Bhandari** (`https://github.com/prathamJOAT/quantum-computing-portfolio`), compatible with direct GitHub Pages hosting from the `main` branch.

## Structure

- `index.html` — Academic profile, research interests, and EXTC $\rightarrow$ Quantum Computing conceptual bridge
- `research.html` — Structured Research & Publications page (KaTeX math rendering + placeholders until final paper upload)
- `lab.html` — Interactive Quantum Circuit Playground (1–4 qubits, drag-and-drop gates, step execution, statevector & shot histogram) + 3D Bloch Sphere Visualizer
- `algorithms.html` — Interactive Deutsch-Jozsa, Grover's Search, QFT, QPE, and Teleportation modules + planned VQE/QAOA roadmaps
- `noise.html` — Density-matrix Kraus noise channels (Bit-Flip, Phase-Flip, Depolarizing) & 3-qubit bit-flip repetition QEC lab
- `foundations.html` — 12-topic Mathematical Foundations reference with interactive widgets
- `implementations.html` — Technical breakdowns of reproducible Qiskit & PennyLane repositories
- `about.html` — Learning journey, official University of Mumbai EXTC academic record (`8.20/10` CGPI, 8-semester SGPI chart), interdisciplinary engineering background, and school Physics foundations
- `js/quantum-core.js` — Pure-JS complex statevector and Kraus density-matrix simulation engine
- `tests/quantum-core.test.mjs` — Automated unit tests (`node --test`)
- `Quantum.ipynb` — Preserved foundational Qiskit notebook

## Local Development & Verification

Because the site uses standard ES modules (`<script type="module">`), serve it over a local HTTP server rather than `file://`:

```bash
python -m http.server 8000
# Open http://localhost:8000/index.html
```

Run mathematical unit tests for the quantum simulation engine (requires Node.js 18+):

```bash
node --test tests/quantum-core.test.mjs
```

## GitHub Pages Deployment

1. All internal navigation and assets use relative paths (`./css/...`, `./js/...`, `./lab.html`), requiring no build step or bundler.
2. Push changes to the `main` branch (`Settings -> Pages -> Deploy from a branch: main / (root)`).
