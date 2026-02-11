const body = document.body;
const roomEngine = body.dataset.roomEngine || "all";
const isAllRoom = roomEngine === "all";

const ROOM_LABELS = {
  all: "All Engines Lab",
  python: "Python Room",
  sympy: "SymPy Room",
  sage: "SageMath Room",
  pari: "PARI/GP Room",
};

const runForm = document.getElementById("run-form");
const operationEl = document.getElementById("operation");
const queryEl = document.getElementById("query");
const variableEl = document.getElementById("variable");
const opTipEl = document.getElementById("operation-tip");
const runStatusEl = document.getElementById("run-status");
const resultsEl = document.getElementById("results");
const loadExampleBtn = document.getElementById("load-example");
const engineStatusLineEl = document.getElementById("engine-status-line");
const engineWrapEl = document.getElementById("engine-select-wrap");

const askForm = document.getElementById("ask-form");
const askInputEl = document.getElementById("ask-input");
const askStatusEl = document.getElementById("ask-status");
const askPodsEl = document.getElementById("ask-pods");
const askExamplesBtn = document.getElementById("ask-examples");

const curveForm = document.getElementById("curve-form");
const curveEngineEl = document.getElementById("curve-engine");
const curveExpressionEl = document.getElementById("curve-expression");
const curveVariableEl = document.getElementById("curve-variable");
const curveXMinEl = document.getElementById("curve-x-min");
const curveXMaxEl = document.getElementById("curve-x-max");
const curvePointsEl = document.getElementById("curve-points");
const curveSvgEl = document.getElementById("curve-svg");
const curveStatusEl = document.getElementById("curve-status");

const surfaceForm = document.getElementById("surface-form");
const surfaceEngineEl = document.getElementById("surface-engine");
const surfaceExpressionEl = document.getElementById("surface-expression");
const surfaceXVarEl = document.getElementById("surface-x-variable");
const surfaceYVarEl = document.getElementById("surface-y-variable");
const surfaceXMinEl = document.getElementById("surface-x-min");
const surfaceXMaxEl = document.getElementById("surface-x-max");
const surfaceYMinEl = document.getElementById("surface-y-min");
const surfaceYMaxEl = document.getElementById("surface-y-max");
const surfaceStepsEl = document.getElementById("surface-steps");
const surfaceCanvasEl = document.getElementById("surface-canvas");
const surfaceStatusEl = document.getElementById("surface-status");

const contentEl = document.querySelector(".content");
const visualSectionEl = curveForm ? curveForm.closest("section") : null;

const STORAGE_KEYS = {
  visualCollapsed: `math-explorer:visual-collapsed:${roomEngine}`,
};

const OPERATIONS = [
  {
    id: "evaluate",
    label: "Evaluate",
    tip: "Expression form. Example: sin(pi/4)^2 + cos(pi/4)^2",
    example: "sin(pi/4)^2 + cos(pi/4)^2",
  },
  {
    id: "simplify",
    label: "Simplify",
    tip: "Symbolic expression in your variable. Example: (x^3 - 1)/(x - 1)",
    example: "(x^3 - 1)/(x - 1)",
  },
  {
    id: "factor",
    label: "Factor",
    tip: "Integer or expression. Example: 360 or x^4 - 1",
    example: "x^4 - 1",
  },
  {
    id: "expand",
    label: "Expand",
    tip: "Expansion target. Example: (x + 2)^4",
    example: "(x + 2)^4",
  },
  {
    id: "differentiate",
    label: "Differentiate",
    tip: "Expression in variable x. Example: sin(x^2) + x^3",
    example: "sin(x^2) + x^3",
  },
  {
    id: "integrate",
    label: "Integrate",
    tip: "Expression in variable x. Example: x^2 + cos(x)",
    example: "x^2 + cos(x)",
  },
  {
    id: "solve",
    label: "Solve",
    tip: "Equation with '=' preferred. Example: x^2 - 5*x + 6 = 0",
    example: "x^2 - 5*x + 6 = 0",
  },
  {
    id: "is_prime",
    label: "Is Prime",
    tip: "Single integer input. Example: 104729",
    example: "104729",
  },
  {
    id: "gcd",
    label: "GCD (a,b)",
    tip: "Two integers with comma. Example: 84,18",
    example: "84,18",
  },
  {
    id: "lcm",
    label: "LCM (a,b)",
    tip: "Two integers with comma. Example: 21,6",
    example: "21,6",
  },
];

const OPERATION_IDS = new Set(OPERATIONS.map((item) => item.id));
const KNOWN_ENGINE_IDS = new Set(["python", "sympy", "sage", "pari"]);

const COMMAND_LIBRARY = [
  {
    id: "cmd-eval-identity",
    target: "run",
    category: "algebra",
    title: "Trig Identity Check",
    description: "Evaluate a known identity numerically.",
    operation: "evaluate",
    query: "sin(pi/4)^2 + cos(pi/4)^2",
    variable: "x",
    engines: ["any"],
    tags: ["evaluate", "trig"],
  },
  {
    id: "cmd-simplify-cubic",
    target: "run",
    category: "algebra",
    title: "Simplify Rational Cubic",
    description: "Canonical simplification demo.",
    operation: "simplify",
    query: "(x^3 - 1)/(x - 1)",
    variable: "x",
    engines: ["sympy", "sage", "any"],
    tags: ["simplify", "polynomial"],
  },
  {
    id: "cmd-factor-integer",
    target: "run",
    category: "number",
    title: "Integer Factorization",
    description: "Prime factorization of a large integer.",
    operation: "factor",
    query: "1234567890",
    variable: "x",
    engines: ["pari", "python", "sympy", "sage", "any"],
    tags: ["factor", "integer"],
  },
  {
    id: "cmd-factor-poly",
    target: "run",
    category: "algebra",
    title: "Polynomial Factor",
    description: "Symbolic factorization of quartic.",
    operation: "factor",
    query: "x^4 - 1",
    variable: "x",
    engines: ["sympy", "sage"],
    tags: ["factor", "polynomial"],
  },
  {
    id: "cmd-expand-binomial",
    target: "run",
    category: "algebra",
    title: "Expand Binomial",
    description: "High-order binomial expansion.",
    operation: "expand",
    query: "(x + 2)^6",
    variable: "x",
    engines: ["sympy", "sage", "any"],
    tags: ["expand", "binomial"],
  },
  {
    id: "cmd-derivative-chain",
    target: "run",
    category: "calculus",
    title: "Chain Rule Derivative",
    description: "Differentiate nested function.",
    operation: "differentiate",
    query: "sin(x^2) + x^3",
    variable: "x",
    engines: ["sympy", "sage", "any"],
    tags: ["derivative", "calculus"],
  },
  {
    id: "cmd-integral-basic",
    target: "run",
    category: "calculus",
    title: "Indefinite Integral",
    description: "Compute antiderivative.",
    operation: "integrate",
    query: "x^2 + cos(x)",
    variable: "x",
    engines: ["sympy", "sage", "any"],
    tags: ["integral", "calculus"],
  },
  {
    id: "cmd-solve-quad",
    target: "run",
    category: "algebra",
    title: "Solve Quadratic",
    description: "Find roots of quadratic equation.",
    operation: "solve",
    query: "x^2 - 5*x + 6 = 0",
    variable: "x",
    engines: ["sympy", "sage", "any"],
    tags: ["solve", "roots"],
  },
  {
    id: "cmd-prime-test",
    target: "run",
    category: "number",
    title: "Primality Test",
    description: "Test a known prime candidate.",
    operation: "is_prime",
    query: "104729",
    variable: "x",
    engines: ["pari", "python", "sympy", "sage", "any"],
    tags: ["prime", "number theory"],
  },
  {
    id: "cmd-gcd-pair",
    target: "run",
    category: "number",
    title: "GCD Pair",
    description: "Euclidean algorithm example.",
    operation: "gcd",
    query: "84,18",
    variable: "x",
    engines: ["pari", "python", "sympy", "sage", "any"],
    tags: ["gcd", "number theory"],
  },
  {
    id: "cmd-lcm-pair",
    target: "run",
    category: "number",
    title: "LCM Pair",
    description: "Least common multiple example.",
    operation: "lcm",
    query: "21,6",
    variable: "x",
    engines: ["pari", "python", "sympy", "sage", "any"],
    tags: ["lcm", "number theory"],
  },
  {
    id: "cmd-curve-parabola",
    target: "curve",
    category: "visual",
    title: "Curve: Shifted Parabola",
    description: "Good first curve for visual checks.",
    expression: "x^2 - 4*x + 3",
    variable: "x",
    xMin: -10,
    xMax: 10,
    points: 260,
    engines: ["any"],
    tags: ["curve", "visual"],
  },
  {
    id: "cmd-curve-damped",
    target: "curve",
    category: "visual",
    title: "Curve: Damped Wave",
    description: "Oscillation with decay envelope.",
    expression: "sin(x) * exp(-x^2/20)",
    variable: "x",
    xMin: -12,
    xMax: 12,
    points: 300,
    engines: ["any"],
    tags: ["curve", "wave"],
  },
  {
    id: "cmd-surface-saddle",
    target: "surface",
    category: "visual",
    title: "Surface: Saddle",
    description: "Classic hyperbolic paraboloid style shape.",
    expression: "x^2/6 - y^2/8",
    xVariable: "x",
    yVariable: "y",
    xMin: -8,
    xMax: 8,
    yMin: -8,
    yMax: 8,
    steps: 48,
    engines: ["any"],
    tags: ["surface", "saddle"],
  },
  {
    id: "cmd-surface-wave",
    target: "surface",
    category: "visual",
    title: "Surface: Wave Grid",
    description: "Useful for multivariable intuition.",
    expression: "sin(x) * cos(y)",
    xVariable: "x",
    yVariable: "y",
    xMin: -6,
    xMax: 6,
    yMin: -6,
    yMax: 6,
    steps: 42,
    engines: ["any"],
    tags: ["surface", "wave"],
  },
];

const COMMAND_CATEGORY_ORDER = ["all", "number", "algebra", "calculus", "visual"];
const COMMAND_CATEGORY_LABEL = {
  all: "All",
  number: "Number Theory",
  algebra: "Algebra",
  calculus: "Calculus",
  visual: "Visual",
};

let engineMeta = [];
let commandSearchText = "";
let commandCategory = "all";
let visualsCollapsed = false;

let lastRunPayload = null;
let lastCurvePayload = null;
let lastSurfacePayload = null;

const explorationLog = [];
const MAX_EXPLORATION_ENTRIES = 300;

let visualToggleBtn = null;
let commandSectionEl = null;
let commandSearchEl = null;
let commandSummaryEl = null;
let commandListEl = null;
let categoryBarEl = null;

let notebookRunnerSectionEl = null;
let notebookRunnerInputEl = null;
let notebookRunnerStatusEl = null;
let notebookRunnerOutputEl = null;
let notebookRunnerRunBtn = null;
let notebookRunnerClearBtn = null;
let notebookRunnerSampleBtn = null;
let notebookRunnerBatchCount = 0;

let notebookSectionEl = null;
let noteInputEl = null;
let notebookStatusEl = null;
let logListEl = null;
let exportMdBtn = null;
let exportJsonBtn = null;
let exportCurveSvgBtn = null;
let exportCurvePngBtn = null;
let exportSurfacePngBtn = null;
let addNoteBtn = null;
let clearLogBtn = null;
let askExampleIndex = 0;

const COMMAND_BY_ID = new Map(COMMAND_LIBRARY.map((command) => [command.id, command]));

function setRunStatus(text) {
  runStatusEl.textContent = text || "";
}

function setCurveStatus(text) {
  curveStatusEl.textContent = text || "";
}

function setSurfaceStatus(text) {
  surfaceStatusEl.textContent = text || "";
}

function setEngineStatus(text) {
  engineStatusLineEl.textContent = text || "";
}

function setNotebookStatus(text) {
  if (notebookStatusEl) {
    notebookStatusEl.textContent = text || "";
  }
}

function setAskStatus(text) {
  if (askStatusEl) {
    askStatusEl.textContent = text || "";
  }
}

function statusBadgeClass(status) {
  if (status === "ok") return "badge-ok";
  if (status === "unavailable") return "badge-warn";
  return "badge-err";
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function findEngineMeta(engineId) {
  return engineMeta.find((engine) => engine.id === engineId);
}

function availableEngineIds() {
  return engineMeta.filter((engine) => engine.available).map((engine) => engine.id);
}

function availableSamplerEngineIds() {
  return engineMeta
    .filter(
      (engine) =>
        engine.available &&
        (engine.capabilities || []).includes("sample_curve") &&
        (engine.capabilities || []).includes("sample_surface")
    )
    .map((engine) => engine.id);
}

function roomLabel() {
  return ROOM_LABELS[roomEngine] || roomEngine;
}

function engineDisplayName(engineId) {
  const meta = findEngineMeta(engineId);
  if (meta) return meta.name;
  return engineId;
}

function timestampIso() {
  return new Date().toISOString();
}

function timestampHuman(isoText) {
  const date = new Date(isoText);
  return date.toLocaleString();
}

function fileStamp() {
  return new Date().toISOString().replace(/[:.]/g, "-");
}

function runEngineIds() {
  if (!isAllRoom) {
    return [roomEngine];
  }
  const checked = [
    ...engineWrapEl.querySelectorAll('input[type="checkbox"][name="engine"]:checked'),
  ].map((node) => node.value);
  return checked;
}

function currentOperationMeta() {
  const selected = OPERATIONS.find((entry) => entry.id === operationEl.value);
  return selected || OPERATIONS[0];
}

function operationIsSelectable(operationId) {
  return [...operationEl.options].some((option) => option.value === operationId);
}

function renderOperationOptions() {
  let allowed = OPERATIONS;
  if (!isAllRoom) {
    const room = findEngineMeta(roomEngine);
    if (room) {
      const capabilitySet = new Set(room.capabilities || []);
      const filtered = OPERATIONS.filter((op) => capabilitySet.has(op.id));
      if (filtered.length) {
        allowed = filtered;
      }
    }
  }

  operationEl.innerHTML = allowed
    .map((op) => `<option value="${op.id}">${op.label}</option>`)
    .join("");
}

function syncOperationTip() {
  const op = currentOperationMeta();
  opTipEl.textContent = op.tip;
  if (!queryEl.value.trim()) {
    queryEl.value = op.example;
  }
}

function loadOperationExample() {
  const op = currentOperationMeta();
  queryEl.value = op.example;
  setRunStatus("Loaded suggested example.");
}

function renderEngineSelector() {
  if (!isAllRoom) {
    const room = findEngineMeta(roomEngine);
    if (!room) {
      engineWrapEl.innerHTML = `<p class="muted">Engine metadata unavailable.</p>`;
      return;
    }
    if (room.available) {
      engineWrapEl.innerHTML = `
        <div class="engine-row">
          <strong>${escapeHtml(room.name)}</strong>
          <span class="badge badge-ok">ready</span>
        </div>
        <p class="muted">Fixed room engine. Query routes only to this backend.</p>
      `;
      setEngineStatus(`${room.name} is available.`);
    } else {
      engineWrapEl.innerHTML = `
        <div class="engine-row">
          <strong>${escapeHtml(room.name)}</strong>
          <span class="badge badge-warn">offline</span>
        </div>
        <p class="muted">Reason: ${escapeHtml(room.unavailable_reason || "not installed")}</p>
      `;
      setEngineStatus(`${room.name} is offline: ${room.unavailable_reason || "not installed"}`);
    }
    return;
  }

  const rows = engineMeta
    .map((engine) => {
      const disabled = engine.available ? "" : "disabled";
      const checked = engine.available ? "checked" : "";
      const state = engine.available ? "ready" : "offline";
      const badgeClass = engine.available ? "badge-ok" : "badge-warn";
      const reason = engine.available
        ? ""
        : `<p class="muted">Reason: ${escapeHtml(engine.unavailable_reason || "not installed")}</p>`;
      return `
        <label class="engine-row">
          <span><input type="checkbox" name="engine" value="${engine.id}" ${checked} ${disabled}/> ${escapeHtml(engine.name)}</span>
          <span class="badge ${badgeClass}">${state}</span>
        </label>
        ${reason}
      `;
    })
    .join("");

  engineWrapEl.innerHTML = rows || "<p class='muted'>No engines detected.</p>";
  const available = availableEngineIds();
  setEngineStatus(
    `${available.length}/${engineMeta.length} engine(s) available in all-engine room.`
  );
}

function renderVisualEngineSelects() {
  const available = availableEngineIds();
  if (!isAllRoom) {
    const room = findEngineMeta(roomEngine);
    const pythonReady = available.includes("python");
    const curveEngine =
      room && room.available && (room.capabilities || []).includes("sample_curve")
        ? roomEngine
        : pythonReady
          ? "python"
          : roomEngine;
    const surfaceEngine =
      room && room.available && (room.capabilities || []).includes("sample_surface")
        ? roomEngine
        : pythonReady
          ? "python"
          : roomEngine;

    const curveMeta = findEngineMeta(curveEngine);
    const surfaceMeta = findEngineMeta(surfaceEngine);
    curveEngineEl.innerHTML = `<option value="${curveEngine}">${escapeHtml(
      curveMeta ? curveMeta.name : curveEngine
    )}</option>`;
    surfaceEngineEl.innerHTML = `<option value="${surfaceEngine}">${escapeHtml(
      surfaceMeta ? surfaceMeta.name : surfaceEngine
    )}</option>`;
    curveEngineEl.disabled = true;
    surfaceEngineEl.disabled = true;
    if (curveEngine !== roomEngine || surfaceEngine !== roomEngine) {
      setCurveStatus("Visual fallback: using Python plotting backend for this room.");
      setSurfaceStatus("Visual fallback: using Python plotting backend for this room.");
    }
    return;
  }

  const options = availableSamplerEngineIds()
    .map((engineId) => {
      const meta = findEngineMeta(engineId);
      return `<option value="${engineId}">${escapeHtml(meta ? meta.name : engineId)}</option>`;
    })
    .join("");

  curveEngineEl.innerHTML = options;
  surfaceEngineEl.innerHTML = options;
  curveEngineEl.disabled = options.length === 0;
  surfaceEngineEl.disabled = options.length === 0;
}

function ensureVisualsVisible() {
  if (!visualSectionEl) return;
  if (!visualsCollapsed) return;
  visualsCollapsed = false;
  applyVisualCollapsed();
}

function applyVisualCollapsed() {
  if (!visualSectionEl || !visualToggleBtn) return;
  if (visualsCollapsed) {
    visualSectionEl.classList.add("visuals-collapsed");
    visualToggleBtn.textContent = "Show Visual Windows";
  } else {
    visualSectionEl.classList.remove("visuals-collapsed");
    visualToggleBtn.textContent = "Hide Visual Windows";
  }
}

function toggleVisuals() {
  visualsCollapsed = !visualsCollapsed;
  applyVisualCollapsed();
  try {
    localStorage.setItem(STORAGE_KEYS.visualCollapsed, visualsCollapsed ? "1" : "0");
  } catch (error) {
    // ignore storage failures
  }
}

function initVisualToggle() {
  if (!visualSectionEl) return;
  const heading = visualSectionEl.querySelector("h2");
  if (!heading) return;

  let storedCollapsed = false;
  try {
    storedCollapsed = localStorage.getItem(STORAGE_KEYS.visualCollapsed) === "1";
  } catch (error) {
    storedCollapsed = false;
  }
  visualsCollapsed = storedCollapsed;

  const bar = document.createElement("div");
  bar.className = "section-bar";
  visualToggleBtn = document.createElement("button");
  visualToggleBtn.type = "button";
  visualToggleBtn.className = "ghost mini-btn";
  visualToggleBtn.addEventListener("click", toggleVisuals);
  bar.append(heading.cloneNode(true));
  bar.append(visualToggleBtn);
  visualSectionEl.replaceChild(bar, heading);

  applyVisualCollapsed();
}

async function loadEngineMeta() {
  const response = await fetch("/api/engines");
  if (!response.ok) {
    throw new Error("Failed to load engine metadata.");
  }
  const payload = await response.json();
  engineMeta = payload.engines || [];
}

function renderResults(results) {
  if (!results.length) {
    resultsEl.innerHTML = "<article class='result-card'><p class='muted'>No results.</p></article>";
    return;
  }

  resultsEl.innerHTML = results
    .map((result) => {
      const duration =
        typeof result.duration_ms === "number" ? `${result.duration_ms.toFixed(2)} ms` : "n/a";
      const body =
        result.status === "ok"
          ? escapeHtml(result.output)
          : escapeHtml(result.error || "unknown error");
      return `
        <article class="result-card">
          <h3 class="result-title">
            <span>${escapeHtml(result.engine_name || result.engine_id)}</span>
            <span class="badge ${statusBadgeClass(result.status)}">${escapeHtml(result.status)}</span>
          </h3>
          <pre class="result-body">${body}</pre>
          <p class="result-time">${duration}</p>
        </article>
      `;
    })
    .join("");
}

function drawCurve(points, targetSvg = curveSvgEl, width = 700, height = 250) {
  if (!targetSvg) return;
  const pad = 34;
  targetSvg.setAttribute("viewBox", `0 0 ${width} ${height}`);

  if (!points || points.length < 2) {
    targetSvg.innerHTML = "";
    return;
  }

  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  let xMin = Math.min(...xs);
  let xMax = Math.max(...xs);
  let yMin = Math.min(...ys);
  let yMax = Math.max(...ys);
  if (xMin === xMax) {
    xMin -= 1;
    xMax += 1;
  }
  if (yMin === yMax) {
    yMin -= 1;
    yMax += 1;
  }

  const mapX = (x) => pad + ((x - xMin) / (xMax - xMin)) * (width - pad * 2);
  const mapY = (y) => height - pad - ((y - yMin) / (yMax - yMin)) * (height - pad * 2);

  const polyline = points.map((p) => `${mapX(p.x).toFixed(2)},${mapY(p.y).toFixed(2)}`).join(" ");
  const xAxisY = yMin <= 0 && yMax >= 0 ? mapY(0) : mapY(yMin);
  const yAxisX = xMin <= 0 && xMax >= 0 ? mapX(0) : mapX(xMin);

  let grid = "";
  for (let i = 1; i <= 4; i += 1) {
    const gx = pad + ((width - pad * 2) * i) / 5;
    const gy = pad + ((height - pad * 2) * i) / 5;
    grid += `<line x1="${gx}" y1="${pad}" x2="${gx}" y2="${height - pad}" stroke="rgba(0,0,0,0.06)" stroke-width="1" />`;
    grid += `<line x1="${pad}" y1="${gy}" x2="${width - pad}" y2="${gy}" stroke="rgba(0,0,0,0.06)" stroke-width="1" />`;
  }

  targetSvg.innerHTML = `
    <rect x="0" y="0" width="${width}" height="${height}" fill="#ffffff" />
    ${grid}
    <line x1="${pad}" y1="${xAxisY}" x2="${width - pad}" y2="${xAxisY}" stroke="rgba(0,0,0,0.35)" stroke-width="1.4" />
    <line x1="${yAxisX}" y1="${pad}" x2="${yAxisX}" y2="${height - pad}" stroke="rgba(0,0,0,0.35)" stroke-width="1.4" />
    <polyline points="${polyline}" fill="none" stroke="#1c5f4d" stroke-width="2.1" />
    <text x="${pad}" y="16" fill="#4b5242" font-size="11">y</text>
    <text x="${width - pad}" y="${height - 9}" fill="#4b5242" font-size="11" text-anchor="end">x</text>
  `;
}

function colorForZ(z, zMin, zMax) {
  if (zMax === zMin) {
    return "hsl(190, 60%, 55%)";
  }
  const t = (z - zMin) / (zMax - zMin);
  const hue = 235 - 235 * t;
  return `hsl(${hue}, 72%, 52%)`;
}

function drawSurface(points, targetCanvas = surfaceCanvasEl) {
  const canvas = targetCanvas;
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const cssWidth = canvas.clientWidth || 520;
  const cssHeight = canvas.clientHeight || 250;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.floor(cssWidth * dpr);
  canvas.height = Math.floor(cssHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssWidth, cssHeight);

  if (!points || !points.length) return;

  const xVals = [...new Set(points.map((p) => p.x))].sort((a, b) => a - b);
  const yVals = [...new Set(points.map((p) => p.y))].sort((a, b) => a - b);
  const zVals = points.map((p) => p.z);
  const zMin = Math.min(...zVals);
  const zMax = Math.max(...zVals);
  if (!xVals.length || !yVals.length) return;

  const xIndex = new Map(xVals.map((x, idx) => [x, idx]));
  const yIndex = new Map(yVals.map((y, idx) => [y, idx]));
  const cellW = cssWidth / xVals.length;
  const cellH = cssHeight / yVals.length;

  for (const point of points) {
    const ix = xIndex.get(point.x);
    const iy = yIndex.get(point.y);
    if (ix === undefined || iy === undefined) continue;
    ctx.fillStyle = colorForZ(point.z, zMin, zMax);
    const drawY = cssHeight - (iy + 1) * cellH;
    ctx.fillRect(ix * cellW, drawY, cellW + 0.4, cellH + 0.4);
  }

  ctx.strokeStyle = "rgba(0,0,0,0.45)";
  ctx.strokeRect(0.5, 0.5, cssWidth - 1, cssHeight - 1);
}

function createDynamicPanels() {
  if (!contentEl) return;

  const sections = [...contentEl.querySelectorAll("section")];
  const runSection = sections.find((section) => section.querySelector("#run-form"));
  const resultsSection = sections.find((section) => section.querySelector("#results"));

  notebookRunnerSectionEl = document.createElement("section");
  notebookRunnerSectionEl.className = "notebook-runner-section";
  notebookRunnerSectionEl.innerHTML = `
    <h2>Notebook Runner</h2>
    <p class="muted">
      Run multiple cells from one panel. One line = one cell. Outputs stack below.
    </p>
    <p class="notebook-runner-help">
      <code>RUN|operation|query|variable|engines</code> |
      <code>CURVE|expr|var|xMin|xMax|points|engine</code> |
      <code>SURFACE|expr|xVar|yVar|xMin|xMax|yMin|yMax|steps|engine</code> |
      <code>NOTE|text</code>
    </p>
    <label>
      Notebook cells
      <textarea
        id="notebook-runner-input"
        rows="10"
        placeholder="RUN|evaluate|sin(pi/4)^2 + cos(pi/4)^2|x&#10;RUN|factor|1234567890|x|pari,python&#10;CURVE|sin(x)*exp(-x^2/20)|x|-12|12|260|python&#10;NOTE|Compare timing and output style."
      ></textarea>
    </label>
    <div class="action-row">
      <button id="notebook-runner-run" type="button" class="primary">Run Notebook Cells</button>
      <button id="notebook-runner-sample" type="button" class="ghost">Load Sample</button>
      <button id="notebook-runner-clear" type="button" class="ghost">Clear Outputs</button>
      <span id="notebook-runner-status" class="status-text"></span>
    </div>
    <div id="notebook-runner-output" class="notebook-runner-output"></div>
  `;

  commandSectionEl = document.createElement("section");
  commandSectionEl.className = "command-section";
  commandSectionEl.innerHTML = `
    <h2>Command Finder</h2>
    <p class="muted">Search by idea, then insert a ready command or visual preset.</p>
    <div class="command-toolbar">
      <label>
        Search commands
        <input id="command-search" placeholder="prime, derivative, surface, simplify..." />
      </label>
      <div id="command-categories" class="chip-row"></div>
      <p id="command-summary" class="status-text"></p>
    </div>
    <div id="command-list" class="command-list"></div>
  `;

  notebookSectionEl = document.createElement("section");
  notebookSectionEl.className = "notebook-section";
  notebookSectionEl.innerHTML = `
    <h2>Exploration Notebook</h2>
    <p class="muted">Runs and visual renders are logged automatically. Add notes and export your exploration.</p>
    <label>
      Quick note
      <textarea id="notebook-note" rows="3" placeholder="What did you observe? What changed between engines?"></textarea>
    </label>
    <div class="action-row">
      <button id="add-note" type="button" class="ghost">Add Note</button>
      <button id="clear-log" type="button" class="ghost">Clear Notebook</button>
      <span id="notebook-status" class="status-text"></span>
    </div>
    <div class="notebook-actions">
      <button id="export-md" type="button" class="secondary">Export Markdown</button>
      <button id="export-json" type="button" class="secondary">Export JSON</button>
      <button id="export-curve-svg" type="button" class="secondary">Export Curve SVG</button>
      <button id="export-curve-png" type="button" class="secondary">Export Curve PNG</button>
      <button id="export-surface-png" type="button" class="secondary">Export Surface PNG</button>
    </div>
    <div id="log-list" class="log-list"></div>
  `;

  if (runSection && runSection.nextSibling) {
    contentEl.insertBefore(notebookRunnerSectionEl, runSection.nextSibling);
  } else if (runSection) {
    contentEl.appendChild(notebookRunnerSectionEl);
  } else {
    contentEl.appendChild(notebookRunnerSectionEl);
  }

  if (notebookRunnerSectionEl.nextSibling) {
    contentEl.insertBefore(commandSectionEl, notebookRunnerSectionEl.nextSibling);
  } else {
    contentEl.appendChild(commandSectionEl);
  }

  if (resultsSection && resultsSection.nextSibling) {
    contentEl.insertBefore(notebookSectionEl, resultsSection.nextSibling);
  } else if (resultsSection) {
    contentEl.appendChild(notebookSectionEl);
  } else {
    contentEl.appendChild(notebookSectionEl);
  }

  commandSearchEl = document.getElementById("command-search");
  categoryBarEl = document.getElementById("command-categories");
  commandSummaryEl = document.getElementById("command-summary");
  commandListEl = document.getElementById("command-list");

  notebookRunnerInputEl = document.getElementById("notebook-runner-input");
  notebookRunnerStatusEl = document.getElementById("notebook-runner-status");
  notebookRunnerOutputEl = document.getElementById("notebook-runner-output");
  notebookRunnerRunBtn = document.getElementById("notebook-runner-run");
  notebookRunnerClearBtn = document.getElementById("notebook-runner-clear");
  notebookRunnerSampleBtn = document.getElementById("notebook-runner-sample");

  noteInputEl = document.getElementById("notebook-note");
  notebookStatusEl = document.getElementById("notebook-status");
  logListEl = document.getElementById("log-list");
  exportMdBtn = document.getElementById("export-md");
  exportJsonBtn = document.getElementById("export-json");
  exportCurveSvgBtn = document.getElementById("export-curve-svg");
  exportCurvePngBtn = document.getElementById("export-curve-png");
  exportSurfacePngBtn = document.getElementById("export-surface-png");
  addNoteBtn = document.getElementById("add-note");
  clearLogBtn = document.getElementById("clear-log");
}

function commandMatchesRoom(command) {
  if (isAllRoom) return true;
  if (!command.engines || command.engines.includes("any")) return true;
  if (command.engines.includes(roomEngine)) return true;

  if (command.target === "curve" || command.target === "surface") {
    return availableSamplerEngineIds().includes("python");
  }
  return false;
}

function commandIsUsable(command) {
  if (command.target === "run") {
    return operationIsSelectable(command.operation);
  }
  if (command.target === "curve" || command.target === "surface") {
    return availableSamplerEngineIds().length > 0;
  }
  return true;
}

function commandFilterMatch(command) {
  if (commandCategory !== "all" && command.category !== commandCategory) return false;
  if (!commandMatchesRoom(command)) return false;
  const text = commandSearchText.trim().toLowerCase();
  if (!text) return true;
  const haystack = [
    command.title,
    command.description,
    command.operation || "",
    command.query || "",
    command.expression || "",
    ...(command.tags || []),
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(text);
}

function commandCodeLine(command) {
  if (command.target === "run") return command.query || "";
  return command.expression || "";
}

function renderCategoryChips() {
  if (!categoryBarEl) return;
  categoryBarEl.innerHTML = COMMAND_CATEGORY_ORDER.map((category) => {
    const activeClass = category === commandCategory ? "chip-active" : "";
    return `<button type="button" class="chip ${activeClass}" data-category="${category}">${COMMAND_CATEGORY_LABEL[category]}</button>`;
  }).join("");
}

function renderCommandList() {
  if (!commandListEl) return;
  const visible = COMMAND_LIBRARY.filter(commandFilterMatch);

  if (commandSummaryEl) {
    commandSummaryEl.textContent = `${visible.length} command(s) shown in ${roomLabel()}.`;
  }

  if (!visible.length) {
    commandListEl.innerHTML =
      "<article class='command-card'><p class='muted'>No commands matched. Try a broader search or reset filters.</p></article>";
    return;
  }

  commandListEl.innerHTML = visible
    .map((command) => {
      const targetLabel =
        command.target === "run"
          ? `Run: ${command.operation}`
          : command.target === "curve"
            ? "Curve preset"
            : "Surface preset";
      const engineLabel = command.engines ? command.engines.join(", ") : "any";
      const disabled = commandIsUsable(command) ? "" : "disabled";
      const unusableMessage =
        disabled === ""
          ? ""
          : `<p class="status-text">Not directly supported in this room setup.</p>`;
      return `
        <article class="command-card">
          <div class="command-head">
            <strong>${escapeHtml(command.title)}</strong>
            <span class="badge badge-ok">${escapeHtml(targetLabel)}</span>
          </div>
          <p class="muted">${escapeHtml(command.description || "")}</p>
          <p class="command-meta">Engines: ${escapeHtml(engineLabel)}</p>
          <pre class="command-code">${escapeHtml(commandCodeLine(command))}</pre>
          ${unusableMessage}
          <div class="action-row">
            <button type="button" class="ghost mini-btn" data-command-action="use" data-command-id="${command.id}" ${disabled}>Use</button>
            <button type="button" class="ghost mini-btn" data-command-action="copy" data-command-id="${command.id}">Copy</button>
          </div>
        </article>
      `;
    })
    .join("");
}

function setNotebookRunnerStatus(text) {
  if (notebookRunnerStatusEl) {
    notebookRunnerStatusEl.textContent = text || "";
  }
}

function numericInputValue(inputEl, fallback) {
  const parsed = Number(inputEl ? inputEl.value : "");
  return Number.isFinite(parsed) ? parsed : fallback;
}

function notebookDefaultRunEngines() {
  if (!isAllRoom) {
    return [roomEngine];
  }
  const selected = runEngineIds();
  if (selected.length) return selected;
  return availableEngineIds();
}

function notebookDefaultCurveEngine() {
  if (curveEngineEl && curveEngineEl.value) return curveEngineEl.value;
  if (!isAllRoom) return roomEngine;
  const available = availableSamplerEngineIds();
  return available[0] || "";
}

function notebookDefaultSurfaceEngine() {
  if (surfaceEngineEl && surfaceEngineEl.value) return surfaceEngineEl.value;
  if (!isAllRoom) return roomEngine;
  const available = availableSamplerEngineIds();
  return available[0] || "";
}

function notebookRunnerSampleScript() {
  const runEngines = notebookDefaultRunEngines();
  const runEngineText = runEngines.length ? runEngines.join(",") : roomEngine;
  const curveEngine = notebookDefaultCurveEngine() || "python";
  const surfaceEngine = notebookDefaultSurfaceEngine() || "python";
  return [
    "# One line = one cell. Lines starting with # are ignored.",
    "RUN|evaluate|sin(pi/4)^2 + cos(pi/4)^2|x",
    `RUN|factor|1234567890|x|${runEngineText}`,
    "RUN|solve|x^2 - 5*x + 6 = 0|x",
    `CURVE|sin(x) * exp(-x^2/20)|x|-12|12|280|${curveEngine}`,
    `SURFACE|sin(x) * cos(y)|x|y|-6|6|-6|6|44|${surfaceEngine}`,
    "NOTE|Compare symbolic vs numeric outputs before exporting notebook.",
  ].join("\n");
}

function clearNotebookRunnerOutputs() {
  if (!notebookRunnerOutputEl) return;
  notebookRunnerOutputEl.innerHTML =
    "<article class='notebook-cell-empty'><p class='muted'>No notebook outputs yet.</p></article>";
}

function prepareNotebookRunnerOutput() {
  if (!notebookRunnerOutputEl) return;
  const emptyState = notebookRunnerOutputEl.querySelector(".notebook-cell-empty");
  if (emptyState) {
    emptyState.remove();
  }
}

function loadNotebookRunnerSample() {
  if (!notebookRunnerInputEl) return;
  notebookRunnerInputEl.value = notebookRunnerSampleScript();
  setNotebookRunnerStatus("Loaded sample notebook cells.");
}

function parseNotebookFloat(rawValue, fallback, label, lineNumber, errors) {
  if (rawValue === undefined || rawValue === "") return fallback;
  const parsed = Number(rawValue);
  if (!Number.isFinite(parsed)) {
    errors.push(`Line ${lineNumber}: ${label} must be numeric.`);
    return fallback;
  }
  return parsed;
}

function parseNotebookInt(rawValue, fallback, label, lineNumber, errors, min, max) {
  const value = parseNotebookFloat(rawValue, fallback, label, lineNumber, errors);
  const rounded = Math.round(value);
  return Math.max(min, Math.min(rounded, max));
}

function parseNotebookScript(scriptText) {
  const text = scriptText || "";
  const lines = text.split(/\r?\n/);
  const cells = [];
  const errors = [];

  const runVariableDefault = (variableEl.value || "x").trim() || "x";
  const curveVariableDefault = (curveVariableEl.value || "x").trim() || "x";
  const surfaceXDefault = (surfaceXVarEl.value || "x").trim() || "x";
  const surfaceYDefault = (surfaceYVarEl.value || "y").trim() || "y";

  const curveXMinDefault = numericInputValue(curveXMinEl, -10);
  const curveXMaxDefault = numericInputValue(curveXMaxEl, 10);
  const curvePointsDefault = numericInputValue(curvePointsEl, 240);

  const surfaceXMinDefault = numericInputValue(surfaceXMinEl, -5);
  const surfaceXMaxDefault = numericInputValue(surfaceXMaxEl, 5);
  const surfaceYMinDefault = numericInputValue(surfaceYMinEl, -5);
  const surfaceYMaxDefault = numericInputValue(surfaceYMaxEl, 5);
  const surfaceStepsDefault = numericInputValue(surfaceStepsEl, 40);

  for (let index = 0; index < lines.length; index += 1) {
    const lineNumber = index + 1;
    const rawLine = lines[index];
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const parts = rawLine.split("|").map((part) => part.trim());
    const kind = (parts[0] || "").toLowerCase();

    if (kind === "run") {
      if (parts.length < 3) {
        errors.push(`Line ${lineNumber}: RUN requires at least operation and query.`);
        continue;
      }
      const operation = (parts[1] || "").toLowerCase();
      if (!OPERATION_IDS.has(operation)) {
        errors.push(`Line ${lineNumber}: unknown operation "${parts[1] || ""}".`);
        continue;
      }
      const query = parts[2] || "";
      if (!query) {
        errors.push(`Line ${lineNumber}: RUN query cannot be empty.`);
        continue;
      }
      let variable = runVariableDefault;
      let engines = null;

      if (parts[3] && parts[3].trim()) {
        const maybeEngineIds = parts[3]
          .split(",")
          .map((item) => item.trim().toLowerCase())
          .filter(Boolean);
        const looksLikeEngineList =
          parts.length < 5 &&
          maybeEngineIds.length > 0 &&
          maybeEngineIds.every((engineId) => KNOWN_ENGINE_IDS.has(engineId));
        if (looksLikeEngineList) {
          engines = maybeEngineIds;
        } else {
          variable = parts[3].trim() || "x";
        }
      }

      if (parts[4] && parts[4].length) {
        engines = parts[4]
          .split(",")
          .map((item) => item.trim().toLowerCase())
          .filter(Boolean);
      }

      cells.push({
        type: "run",
        line: lineNumber,
        raw: trimmed,
        operation,
        query,
        variable,
        engines,
      });
      continue;
    }

    if (kind === "curve") {
      if (parts.length < 2 || !parts[1]) {
        errors.push(`Line ${lineNumber}: CURVE requires an expression.`);
        continue;
      }
      const expression = parts[1];
      const variable = (parts[2] || curveVariableDefault).trim() || "x";
      const xMin = parseNotebookFloat(parts[3], curveXMinDefault, "curve xMin", lineNumber, errors);
      const xMax = parseNotebookFloat(parts[4], curveXMaxDefault, "curve xMax", lineNumber, errors);
      const points = parseNotebookInt(
        parts[5],
        curvePointsDefault,
        "curve points",
        lineNumber,
        errors,
        2,
        1200
      );
      const engine = (parts[6] || notebookDefaultCurveEngine()).trim().toLowerCase();
      if (!engine) {
        errors.push(`Line ${lineNumber}: CURVE engine could not be resolved.`);
        continue;
      }
      cells.push({
        type: "curve",
        line: lineNumber,
        raw: trimmed,
        expression,
        variable,
        xMin,
        xMax,
        points,
        engine,
      });
      continue;
    }

    if (kind === "surface") {
      if (parts.length < 2 || !parts[1]) {
        errors.push(`Line ${lineNumber}: SURFACE requires an expression.`);
        continue;
      }
      const expression = parts[1];
      const xVariable = (parts[2] || surfaceXDefault).trim() || "x";
      const yVariable = (parts[3] || surfaceYDefault).trim() || "y";
      const xMin = parseNotebookFloat(parts[4], surfaceXMinDefault, "surface xMin", lineNumber, errors);
      const xMax = parseNotebookFloat(parts[5], surfaceXMaxDefault, "surface xMax", lineNumber, errors);
      const yMin = parseNotebookFloat(parts[6], surfaceYMinDefault, "surface yMin", lineNumber, errors);
      const yMax = parseNotebookFloat(parts[7], surfaceYMaxDefault, "surface yMax", lineNumber, errors);
      const steps = parseNotebookInt(
        parts[8],
        surfaceStepsDefault,
        "surface steps",
        lineNumber,
        errors,
        4,
        120
      );
      const engine = (parts[9] || notebookDefaultSurfaceEngine()).trim().toLowerCase();
      if (!engine) {
        errors.push(`Line ${lineNumber}: SURFACE engine could not be resolved.`);
        continue;
      }
      cells.push({
        type: "surface",
        line: lineNumber,
        raw: trimmed,
        expression,
        xVariable,
        yVariable,
        xMin,
        xMax,
        yMin,
        yMax,
        steps,
        engine,
      });
      continue;
    }

    if (kind === "note") {
      const separatorIndex = rawLine.indexOf("|");
      const textValue = separatorIndex >= 0 ? rawLine.slice(separatorIndex + 1).trim() : "";
      if (!textValue) {
        errors.push(`Line ${lineNumber}: NOTE requires text after '|'.`);
        continue;
      }
      cells.push({
        type: "note",
        line: lineNumber,
        raw: trimmed,
        text: textValue,
      });
      continue;
    }

    errors.push(`Line ${lineNumber}: unknown cell type "${parts[0] || ""}".`);
  }

  return { cells, errors };
}

function notebookCellBadgeClass(state) {
  if (state === "ok") return "badge-ok";
  if (state === "running") return "badge-warn";
  return "badge-err";
}

function createNotebookCellCard(cell, index, total) {
  if (!notebookRunnerOutputEl) return null;
  prepareNotebookRunnerOutput();
  const card = document.createElement("article");
  card.className = "notebook-cell-card";
  card.innerHTML = `
    <div class="notebook-cell-head">
      <p class="notebook-cell-title">Cell ${index + 1}/${total} | line ${cell.line} | ${escapeHtml(
        cell.type.toUpperCase()
      )}</p>
      <span class="badge ${notebookCellBadgeClass("running")} notebook-cell-state">running</span>
    </div>
    <p class="notebook-cell-summary">Executing...</p>
    <pre class="notebook-cell-source">${escapeHtml(cell.raw)}</pre>
    <div class="notebook-cell-body">
      <p class="muted">Working...</p>
    </div>
  `;
  notebookRunnerOutputEl.appendChild(card);
  return card;
}

function setNotebookCellCard(card, state, summaryText, bodyHtml) {
  if (!card) return;
  const stateEl = card.querySelector(".notebook-cell-state");
  const summaryEl = card.querySelector(".notebook-cell-summary");
  const bodyEl = card.querySelector(".notebook-cell-body");
  if (stateEl) {
    stateEl.className = `badge ${notebookCellBadgeClass(state)} notebook-cell-state`;
    stateEl.textContent = state;
  }
  if (summaryEl) {
    summaryEl.textContent = summaryText || "";
  }
  if (bodyEl) {
    bodyEl.innerHTML = bodyHtml || "";
  }
}

function renderNotebookRunBody(payload) {
  const results = payload.results || [];
  const cards = results
    .map((result) => {
      const duration =
        typeof result.duration_ms === "number" ? `${result.duration_ms.toFixed(2)} ms` : "n/a";
      const body =
        result.status === "ok"
          ? escapeHtml(result.output || "")
          : escapeHtml(result.error || "unknown error");
      return `
        <article class="notebook-run-result">
          <p class="result-title">
            <span>${escapeHtml(result.engine_name || result.engine_id || "engine")}</span>
            <span class="badge ${statusBadgeClass(result.status)}">${escapeHtml(
              result.status || "unknown"
            )}</span>
          </p>
          <pre class="result-body">${body}</pre>
          <p class="result-time">${duration}</p>
        </article>
      `;
    })
    .join("");

  return `
    <p class="notebook-cell-meta">operation=${escapeHtml(payload.operation)} | variable=${escapeHtml(
      payload.variable || "x"
    )}</p>
    <pre class="notebook-cell-query">${escapeHtml(payload.query || "")}</pre>
    <div class="notebook-run-grid">${cards || "<p class='muted'>No engine output.</p>"}</div>
  `;
}

async function executeNotebookRunCell(cell) {
  const engineIds = cell.engines && cell.engines.length ? cell.engines : notebookDefaultRunEngines();
  if (!engineIds.length) {
    throw new Error("RUN cell has no available engines.");
  }

  const response = await fetch("/api/run", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      operation: cell.operation,
      query: cell.query,
      variable: cell.variable,
      engines: engineIds,
    }),
  });
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.error || "RUN cell failed.");
  }

  if (operationIsSelectable(cell.operation)) {
    operationEl.value = cell.operation;
  }
  variableEl.value = cell.variable;
  queryEl.value = cell.query;
  syncOperationTip();

  renderResults(payload.results || []);
  lastRunPayload = payload;
  addExplorationEntry({
    type: "run",
    title: `Notebook RUN: ${cell.operation}`,
    payload,
  });

  const okCount = (payload.results || []).filter((result) => result.status === "ok").length;
  return {
    summary: `${okCount}/${(payload.results || []).length} engine result(s) ok.`,
    bodyHtml: renderNotebookRunBody(payload),
  };
}

function renderNotebookCurveBody(payload) {
  const count = (payload.points || []).length;
  return `
    <p class="notebook-cell-meta">${escapeHtml(payload.engine_name)} | points=${count} | duration=${escapeHtml(
      String(payload.duration_ms)
    )} ms</p>
    <pre class="notebook-cell-query">${escapeHtml(payload.expression || "")}</pre>
    <div class="visual-window notebook-cell-visual">
      <svg class="curve-svg notebook-cell-curve"></svg>
    </div>
  `;
}

async function executeNotebookCurveCell(cell) {
  const response = await fetch("/api/plot/curve", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      engine: cell.engine,
      expression: cell.expression,
      variable: cell.variable,
      x_min: cell.xMin,
      x_max: cell.xMax,
      points: cell.points,
    }),
  });
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.error || "CURVE cell failed.");
  }

  curveExpressionEl.value = cell.expression;
  curveVariableEl.value = cell.variable;
  curveXMinEl.value = String(cell.xMin);
  curveXMaxEl.value = String(cell.xMax);
  curvePointsEl.value = String(cell.points);
  if ([...curveEngineEl.options].some((option) => option.value === cell.engine)) {
    curveEngineEl.value = cell.engine;
  }

  drawCurve(payload.points || []);
  lastCurvePayload = payload;
  addExplorationEntry({
    type: "curve",
    title: "Notebook Curve Render",
    payload,
  });
  setCurveStatus(
    `${payload.engine_name} generated ${(payload.points || []).length} point(s) in ${payload.duration_ms} ms.`
  );

  return {
    summary: `Rendered ${(payload.points || []).length} curve point(s).`,
    bodyHtml: renderNotebookCurveBody(payload),
    postRender: (card) => {
      const svg = card.querySelector(".notebook-cell-curve");
      drawCurve(payload.points || [], svg, 700, 250);
    },
  };
}

function renderNotebookSurfaceBody(payload) {
  const count = (payload.points || []).length;
  return `
    <p class="notebook-cell-meta">${escapeHtml(payload.engine_name)} | points=${count} | duration=${escapeHtml(
      String(payload.duration_ms)
    )} ms</p>
    <pre class="notebook-cell-query">${escapeHtml(payload.expression || "")}</pre>
    <div class="visual-window notebook-cell-visual">
      <canvas class="surface-canvas notebook-cell-surface"></canvas>
    </div>
  `;
}

async function executeNotebookSurfaceCell(cell) {
  const response = await fetch("/api/plot/surface", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      engine: cell.engine,
      expression: cell.expression,
      x_variable: cell.xVariable,
      y_variable: cell.yVariable,
      x_min: cell.xMin,
      x_max: cell.xMax,
      y_min: cell.yMin,
      y_max: cell.yMax,
      steps: cell.steps,
    }),
  });
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.error || "SURFACE cell failed.");
  }

  surfaceExpressionEl.value = cell.expression;
  surfaceXVarEl.value = cell.xVariable;
  surfaceYVarEl.value = cell.yVariable;
  surfaceXMinEl.value = String(cell.xMin);
  surfaceXMaxEl.value = String(cell.xMax);
  surfaceYMinEl.value = String(cell.yMin);
  surfaceYMaxEl.value = String(cell.yMax);
  surfaceStepsEl.value = String(cell.steps);
  if ([...surfaceEngineEl.options].some((option) => option.value === cell.engine)) {
    surfaceEngineEl.value = cell.engine;
  }

  drawSurface(payload.points || []);
  lastSurfacePayload = payload;
  addExplorationEntry({
    type: "surface",
    title: "Notebook Surface Render",
    payload,
  });
  setSurfaceStatus(
    `${payload.engine_name} generated ${(payload.points || []).length} point(s) in ${payload.duration_ms} ms.`
  );

  return {
    summary: `Rendered ${(payload.points || []).length} surface point(s).`,
    bodyHtml: renderNotebookSurfaceBody(payload),
    postRender: (card) => {
      const canvas = card.querySelector(".notebook-cell-surface");
      drawSurface(payload.points || [], canvas);
    },
  };
}

async function executeNotebookNoteCell(cell) {
  addExplorationEntry({
    type: "note",
    title: "Notebook Note",
    text: cell.text,
  });
  return {
    summary: "Note added to exploration notebook.",
    bodyHtml: `<pre class="log-body">${escapeHtml(cell.text)}</pre>`,
  };
}

async function executeNotebookCell(cell) {
  if (cell.type === "run") return executeNotebookRunCell(cell);
  if (cell.type === "curve") return executeNotebookCurveCell(cell);
  if (cell.type === "surface") return executeNotebookSurfaceCell(cell);
  if (cell.type === "note") return executeNotebookNoteCell(cell);
  throw new Error(`Unsupported cell type: ${cell.type}`);
}

function appendNotebookSystemCard(title, state, lines) {
  if (!notebookRunnerOutputEl) return;
  prepareNotebookRunnerOutput();
  const card = document.createElement("article");
  card.className = "notebook-cell-card";
  const message = (lines || []).map((line) => `<li>${escapeHtml(line)}</li>`).join("");
  card.innerHTML = `
    <div class="notebook-cell-head">
      <p class="notebook-cell-title">${escapeHtml(title)}</p>
      <span class="badge ${notebookCellBadgeClass(state)}">${escapeHtml(state)}</span>
    </div>
    <div class="notebook-cell-body">
      <ul class="notebook-error-list">${message}</ul>
    </div>
  `;
  notebookRunnerOutputEl.appendChild(card);
}

async function runNotebookScript() {
  if (!notebookRunnerInputEl || !notebookRunnerOutputEl) return;
  const { cells, errors } = parseNotebookScript(notebookRunnerInputEl.value);
  if (errors.length) {
    setNotebookRunnerStatus(`Notebook parse failed (${errors.length} issue(s)).`);
    appendNotebookSystemCard("Notebook Parse Errors", "error", errors);
    return;
  }
  if (!cells.length) {
    setNotebookRunnerStatus("No executable cells found.");
    return;
  }

  notebookRunnerBatchCount += 1;
  prepareNotebookRunnerOutput();
  const batch = document.createElement("p");
  batch.className = "notebook-batch-title";
  batch.textContent = `Notebook run ${notebookRunnerBatchCount} | ${timestampHuman(timestampIso())}`;
  notebookRunnerOutputEl.appendChild(batch);

  if (notebookRunnerRunBtn) notebookRunnerRunBtn.disabled = true;
  if (notebookRunnerSampleBtn) notebookRunnerSampleBtn.disabled = true;

  let successCount = 0;
  try {
    for (let index = 0; index < cells.length; index += 1) {
      const cell = cells[index];
      setNotebookRunnerStatus(`Running cell ${index + 1}/${cells.length}...`);
      const card = createNotebookCellCard(cell, index, cells.length);
      try {
        const result = await executeNotebookCell(cell);
        setNotebookCellCard(card, "ok", result.summary, result.bodyHtml);
        if (typeof result.postRender === "function") {
          result.postRender(card);
        }
        successCount += 1;
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        setNotebookCellCard(
          card,
          "error",
          message,
          `<pre class="log-body">${escapeHtml(message)}</pre>`
        );
      }
    }
    setNotebookRunnerStatus(
      `Notebook run finished: ${successCount}/${cells.length} cell(s) completed successfully.`
    );
  } finally {
    if (notebookRunnerRunBtn) notebookRunnerRunBtn.disabled = false;
    if (notebookRunnerSampleBtn) notebookRunnerSampleBtn.disabled = false;
  }
}

async function copyTextToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (error) {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    document.body.appendChild(textArea);
    textArea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textArea);
    return ok;
  }
}

function applyCommand(command) {
  if (command.target === "run") {
    if (!operationIsSelectable(command.operation)) {
      setRunStatus("This operation is not currently available in this room.");
      return;
    }
    operationEl.value = command.operation;
    queryEl.value = command.query || "";
    variableEl.value = command.variable || "x";
    syncOperationTip();
    setRunStatus(`Loaded command: ${command.title}`);
    return;
  }

  if (command.target === "curve") {
    ensureVisualsVisible();
    curveExpressionEl.value = command.expression || "";
    curveVariableEl.value = command.variable || "x";
    if (typeof command.xMin === "number") curveXMinEl.value = String(command.xMin);
    if (typeof command.xMax === "number") curveXMaxEl.value = String(command.xMax);
    if (typeof command.points === "number") curvePointsEl.value = String(command.points);
    setCurveStatus(`Loaded curve preset: ${command.title}`);
    return;
  }

  if (command.target === "surface") {
    ensureVisualsVisible();
    surfaceExpressionEl.value = command.expression || "";
    surfaceXVarEl.value = command.xVariable || "x";
    surfaceYVarEl.value = command.yVariable || "y";
    if (typeof command.xMin === "number") surfaceXMinEl.value = String(command.xMin);
    if (typeof command.xMax === "number") surfaceXMaxEl.value = String(command.xMax);
    if (typeof command.yMin === "number") surfaceYMinEl.value = String(command.yMin);
    if (typeof command.yMax === "number") surfaceYMaxEl.value = String(command.yMax);
    if (typeof command.steps === "number") surfaceStepsEl.value = String(command.steps);
    setSurfaceStatus(`Loaded surface preset: ${command.title}`);
  }
}

function addExplorationEntry(entry) {
  explorationLog.unshift({
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    room: roomEngine,
    timestamp: timestampIso(),
    ...entry,
  });
  if (explorationLog.length > MAX_EXPLORATION_ENTRIES) {
    explorationLog.length = MAX_EXPLORATION_ENTRIES;
  }
  renderExplorationLog();
}

function renderExplorationLog() {
  if (!logListEl) return;
  if (!explorationLog.length) {
    logListEl.innerHTML = "<article class='log-item'><p class='muted'>No notebook entries yet.</p></article>";
    return;
  }
  logListEl.innerHTML = explorationLog
    .map((entry) => {
      let detail = "";
      if (entry.type === "run" && entry.payload) {
        const payload = entry.payload;
        const okCount = (payload.results || []).filter((result) => result.status === "ok").length;
        detail = `operation=${payload.operation} | query=${payload.query} | ok=${okCount}/${(payload.results || []).length}`;
      } else if (entry.type === "curve" && entry.payload) {
        const payload = entry.payload;
        detail = `${payload.engine_name} | points=${(payload.points || []).length} | expr=${payload.expression}`;
      } else if (entry.type === "surface" && entry.payload) {
        const payload = entry.payload;
        detail = `${payload.engine_name} | points=${(payload.points || []).length} | expr=${payload.expression}`;
      } else if (entry.type === "note") {
        detail = entry.text || "";
      } else {
        detail = entry.summary || "";
      }
      return `
        <article class="log-item">
          <p class="log-title">${escapeHtml(entry.title || entry.type || "entry")}</p>
          <p class="log-meta">${escapeHtml(timestampHuman(entry.timestamp))}</p>
          <pre class="log-body">${escapeHtml(detail)}</pre>
        </article>
      `;
    })
    .join("");
}

function buildMarkdownExport() {
  const lines = [];
  lines.push(`# Math Exploration Notebook - ${roomLabel()}`);
  lines.push("");
  lines.push(`Exported: ${new Date().toISOString()}`);
  lines.push("");
  lines.push("## Engine Snapshot");
  for (const engine of engineMeta) {
    const status = engine.available ? "ready" : `offline (${engine.unavailable_reason || "unknown"})`;
    lines.push(`- ${engine.name}: ${status}`);
  }
  lines.push("");
  lines.push("## Entries");
  if (!explorationLog.length) {
    lines.push("- No entries captured.");
    lines.push("");
    return lines.join("\n");
  }

  for (const entry of explorationLog) {
    lines.push(`### ${entry.title || entry.type || "Entry"} (${timestampHuman(entry.timestamp)})`);
    if (entry.type === "run" && entry.payload) {
      const payload = entry.payload;
      lines.push(`- Operation: ${payload.operation}`);
      lines.push(`- Query: \`${payload.query}\``);
      lines.push(`- Variable: ${payload.variable}`);
      lines.push("- Results:");
      for (const result of payload.results || []) {
        const summary =
          result.status === "ok"
            ? `${result.engine_name}: ${result.output}`
            : `${result.engine_name}: ${result.error}`;
        lines.push(`  - ${summary}`);
      }
    } else if (entry.type === "curve" && entry.payload) {
      const payload = entry.payload;
      lines.push(`- Curve expression: \`${payload.expression}\``);
      lines.push(`- Engine: ${payload.engine_name}`);
      lines.push(`- Points: ${(payload.points || []).length}`);
    } else if (entry.type === "surface" && entry.payload) {
      const payload = entry.payload;
      lines.push(`- Surface expression: \`${payload.expression}\``);
      lines.push(`- Engine: ${payload.engine_name}`);
      lines.push(`- Points: ${(payload.points || []).length}`);
    } else if (entry.type === "note") {
      lines.push(entry.text || "");
    } else {
      lines.push(entry.summary || "");
    }
    lines.push("");
  }
  return lines.join("\n");
}

function buildJsonExport() {
  return JSON.stringify(
    {
      exported_at: new Date().toISOString(),
      room: roomEngine,
      room_label: roomLabel(),
      engine_snapshot: engineMeta,
      last_run: lastRunPayload,
      last_curve: lastCurvePayload,
      last_surface: lastSurfacePayload,
      log: explorationLog,
    },
    null,
    2
  );
}

function downloadBlob(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function downloadDataUrl(filename, dataUrl) {
  const anchor = document.createElement("a");
  anchor.href = dataUrl;
  anchor.download = filename;
  anchor.click();
}

function exportMarkdown() {
  const filename = `math-exploration-${roomEngine}-${fileStamp()}.md`;
  downloadBlob(filename, buildMarkdownExport(), "text/markdown");
  setNotebookStatus(`Exported ${filename}`);
}

function exportJson() {
  const filename = `math-exploration-${roomEngine}-${fileStamp()}.json`;
  downloadBlob(filename, buildJsonExport(), "application/json");
  setNotebookStatus(`Exported ${filename}`);
}

function curveSvgMarkup() {
  const current = curveSvgEl.outerHTML;
  if (!current.includes("xmlns=")) {
    return current.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ');
  }
  return current;
}

function exportCurveSvg() {
  if (!curveSvgEl || !curveSvgEl.innerHTML.trim()) {
    setNotebookStatus("No curve image to export yet.");
    return;
  }
  const filename = `curve-${roomEngine}-${fileStamp()}.svg`;
  downloadBlob(filename, curveSvgMarkup(), "image/svg+xml");
  setNotebookStatus(`Exported ${filename}`);
}

async function exportCurvePng() {
  if (!curveSvgEl || !curveSvgEl.innerHTML.trim()) {
    setNotebookStatus("No curve image to export yet.");
    return;
  }

  const svgBlob = new Blob([curveSvgMarkup()], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(svgBlob);
  const image = new Image();

  await new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = reject;
    image.src = url;
  }).catch(() => {
    setNotebookStatus("Curve PNG export failed.");
  });

  if (!image.width || !image.height) {
    URL.revokeObjectURL(url);
    return;
  }

  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    URL.revokeObjectURL(url);
    setNotebookStatus("Curve PNG export failed.");
    return;
  }
  ctx.drawImage(image, 0, 0);
  URL.revokeObjectURL(url);
  const filename = `curve-${roomEngine}-${fileStamp()}.png`;
  downloadDataUrl(filename, canvas.toDataURL("image/png"));
  setNotebookStatus(`Exported ${filename}`);
}

function exportSurfacePng() {
  if (!surfaceCanvasEl || surfaceCanvasEl.width < 4 || surfaceCanvasEl.height < 4) {
    setNotebookStatus("No surface image to export yet.");
    return;
  }
  const filename = `surface-${roomEngine}-${fileStamp()}.png`;
  downloadDataUrl(filename, surfaceCanvasEl.toDataURL("image/png"));
  setNotebookStatus(`Exported ${filename}`);
}

function addUserNote() {
  if (!noteInputEl) return;
  const note = noteInputEl.value.trim();
  if (!note) {
    setNotebookStatus("Write a note first.");
    return;
  }
  addExplorationEntry({
    type: "note",
    title: "Manual Note",
    text: note,
  });
  noteInputEl.value = "";
  setNotebookStatus("Note added to notebook.");
}

function clearNotebook() {
  explorationLog.length = 0;
  renderExplorationLog();
  setNotebookStatus("Notebook cleared.");
}

async function onRunSubmit(event) {
  event.preventDefault();
  const engines = runEngineIds();
  if (!engines.length) {
    setRunStatus("Select at least one available engine.");
    return;
  }

  const operation = operationEl.value;
  const query = queryEl.value.trim();
  const variable = variableEl.value.trim() || "x";
  if (!query) {
    setRunStatus("Query is required.");
    return;
  }

  setRunStatus("Running...");
  try {
    const response = await fetch("/api/run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ operation, query, variable, engines }),
    });
    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload.error || "Run failed.");
    }
    renderResults(payload.results || []);
    lastRunPayload = payload;
    addExplorationEntry({
      type: "run",
      title: `Run: ${operation}`,
      payload,
    });
    setRunStatus("Done.");
  } catch (error) {
    setRunStatus(error.message || "Run failed.");
    renderResults([
      {
        engine_name: "Request",
        status: "error",
        error: error.message || "Run failed.",
      },
    ]);
  }
}

async function onCurveSubmit(event) {
  event.preventDefault();
  const expression = curveExpressionEl.value.trim();
  if (!expression) {
    setCurveStatus("Enter an expression for y=f(x).");
    return;
  }
  const engine = curveEngineEl.value || (isAllRoom ? "" : roomEngine);
  if (!engine) {
    setCurveStatus("No engine selected for curve window.");
    return;
  }

  setCurveStatus("Rendering curve...");
  try {
    const response = await fetch("/api/plot/curve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        engine,
        expression,
        variable: curveVariableEl.value.trim() || "x",
        x_min: Number(curveXMinEl.value),
        x_max: Number(curveXMaxEl.value),
        points: Number(curvePointsEl.value),
      }),
    });
    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload.error || "Curve render failed.");
    }
    drawCurve(payload.points || []);
    lastCurvePayload = payload;
    addExplorationEntry({
      type: "curve",
      title: "Curve Render",
      payload,
    });
    setCurveStatus(
      `${payload.engine_name} generated ${(payload.points || []).length} point(s) in ${payload.duration_ms} ms.`
    );
  } catch (error) {
    setCurveStatus(error.message || "Curve render failed.");
    drawCurve([]);
  }
}

async function onSurfaceSubmit(event) {
  event.preventDefault();
  const expression = surfaceExpressionEl.value.trim();
  if (!expression) {
    setSurfaceStatus("Enter an expression for z=f(x,y).");
    return;
  }
  const engine = surfaceEngineEl.value || (isAllRoom ? "" : roomEngine);
  if (!engine) {
    setSurfaceStatus("No engine selected for surface window.");
    return;
  }

  setSurfaceStatus("Rendering surface heatmap...");
  try {
    const response = await fetch("/api/plot/surface", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        engine,
        expression,
        x_variable: surfaceXVarEl.value.trim() || "x",
        y_variable: surfaceYVarEl.value.trim() || "y",
        x_min: Number(surfaceXMinEl.value),
        x_max: Number(surfaceXMaxEl.value),
        y_min: Number(surfaceYMinEl.value),
        y_max: Number(surfaceYMaxEl.value),
        steps: Number(surfaceStepsEl.value),
      }),
    });
    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload.error || "Surface render failed.");
    }
    drawSurface(payload.points || []);
    lastSurfacePayload = payload;
    addExplorationEntry({
      type: "surface",
      title: "Surface Render",
      payload,
    });
    setSurfaceStatus(
      `${payload.engine_name} generated ${(payload.points || []).length} point(s) in ${payload.duration_ms} ms.`
    );
  } catch (error) {
    setSurfaceStatus(error.message || "Surface render failed.");
    drawSurface([]);
  }
}


function askExampleQueries() {
  return [
    "simplify (x^3 - 1)/(x - 1)",
    "solve x^2 - 5*x + 6 = 0",
    "plot sin(x) * exp(-x^2/20) from -12 to 12 points 280",
    "surface sin(x) * cos(y) x from -6 to 6 y from -6 to 6 steps 44",
    "is 104729 prime",
  ];
}

function loadAskExampleQuery() {
  if (!askInputEl) return;
  const examples = askExampleQueries();
  if (!examples.length) return;
  const index = askExampleIndex % examples.length;
  askInputEl.value = examples[index];
  askExampleIndex = (askExampleIndex + 1) % examples.length;
  setAskStatus("Loaded ask example.");
}

function askPodHtml(title, bodyHtml, status = "ok") {
  const badgeClass = statusBadgeClass(status === "warn" ? "unavailable" : status);
  return `
    <article class="ask-pod">
      <p class="result-title">
        <span>${escapeHtml(title)}</span>
        <span class="badge ${badgeClass}">${escapeHtml(status)}</span>
      </p>
      <div class="ask-pod-body">${bodyHtml}</div>
    </article>
  `;
}

function renderAskPods(pods) {
  if (!askPodsEl) return;
  if (!pods || !pods.length) {
    askPodsEl.innerHTML = "";
    return;
  }
  askPodsEl.innerHTML = pods.join("");
}

function parseAskCommand(rawText) {
  const text = (rawText || "").trim();
  if (!text) {
    throw new Error("Enter a query in the ask bar.");
  }

  const defaultVariable = (variableEl.value || "x").trim() || "x";
  const selected = runEngineIds();
  const engines = selected.length ? selected : availableEngineIds();
  const lower = text.toLowerCase();

  const normalizeEngine = (value, fallback) => {
    const cleaned = String(value || "").trim().toLowerCase();
    if (KNOWN_ENGINE_IDS.has(cleaned)) return cleaned;
    return fallback;
  };

  const makeRun = (operation, query, variable = defaultVariable) => ({
    kind: "run",
    interpretation: `${operation} via /api/run`,
    operation,
    query,
    variable,
    engines,
  });

  const parseCurve = () => {
    let expression = text.replace(/^(plot|graph)\s+/i, "").trim();
    let variable = (curveVariableEl.value || "x").trim() || "x";
    let xMin = numericInputValue(curveXMinEl, -10);
    let xMax = numericInputValue(curveXMaxEl, 10);
    let points = Math.round(numericInputValue(curvePointsEl, 240));
    let engine = normalizeEngine(curveEngineEl ? curveEngineEl.value : "", notebookDefaultCurveEngine() || "python");

    const rangeMatch = expression.match(/\s+from\s+(-?\d+(?:\.\d+)?)\s+to\s+(-?\d+(?:\.\d+)?)/i);
    if (rangeMatch) {
      xMin = Number(rangeMatch[1]);
      xMax = Number(rangeMatch[2]);
      expression = expression.replace(rangeMatch[0], " ");
    }

    const pointsMatch = expression.match(/\\bpoints?\s+(\d{1,4})\\b/i);
    if (pointsMatch) {
      points = Number(pointsMatch[1]);
      expression = expression.replace(pointsMatch[0], " ");
    }

    const variableMatch = expression.match(/\\b(?:for|in)\s+([a-zA-Z][a-zA-Z0-9_]*)\\b/i);
    if (variableMatch) {
      variable = variableMatch[1];
      expression = expression.replace(variableMatch[0], " ");
    }

    const engineMatch = expression.match(/\\bwith\s+(python|sympy|sage|pari)\\b/i);
    if (engineMatch) {
      engine = normalizeEngine(engineMatch[1], engine);
      expression = expression.replace(engineMatch[0], " ");
    }

    expression = expression.replace(/\s+/g, " ").trim();
    if (!expression) throw new Error("Could not parse curve expression.");
    points = Math.max(2, Math.min(Math.round(points), 1200));

    return {
      kind: "curve",
      interpretation: `curve plot via /api/plot/curve`,
      expression,
      variable,
      xMin,
      xMax,
      points,
      engine,
    };
  };

  const parseSurface = () => {
    let expression = text.replace(/^(surface|heatmap)\s+/i, "").trim();
    let xVariable = (surfaceXVarEl.value || "x").trim() || "x";
    let yVariable = (surfaceYVarEl.value || "y").trim() || "y";
    let xMin = numericInputValue(surfaceXMinEl, -5);
    let xMax = numericInputValue(surfaceXMaxEl, 5);
    let yMin = numericInputValue(surfaceYMinEl, -5);
    let yMax = numericInputValue(surfaceYMaxEl, 5);
    let steps = Math.round(numericInputValue(surfaceStepsEl, 40));
    let engine = normalizeEngine(surfaceEngineEl ? surfaceEngineEl.value : "", notebookDefaultSurfaceEngine() || "python");

    const xRangeMatch = expression.match(/\\bx\s+from\s+(-?\d+(?:\.\d+)?)\s+to\s+(-?\d+(?:\.\d+)?)/i);
    if (xRangeMatch) {
      xVariable = "x";
      xMin = Number(xRangeMatch[1]);
      xMax = Number(xRangeMatch[2]);
      expression = expression.replace(xRangeMatch[0], " ");
    }

    const yRangeMatch = expression.match(/\\by\s+from\s+(-?\d+(?:\.\d+)?)\s+to\s+(-?\d+(?:\.\d+)?)/i);
    if (yRangeMatch) {
      yVariable = "y";
      yMin = Number(yRangeMatch[1]);
      yMax = Number(yRangeMatch[2]);
      expression = expression.replace(yRangeMatch[0], " ");
    }

    const stepsMatch = expression.match(/\\bsteps?\s+(\d{1,3})\\b/i);
    if (stepsMatch) {
      steps = Number(stepsMatch[1]);
      expression = expression.replace(stepsMatch[0], " ");
    }

    const engineMatch = expression.match(/\\bwith\s+(python|sympy|sage|pari)\\b/i);
    if (engineMatch) {
      engine = normalizeEngine(engineMatch[1], engine);
      expression = expression.replace(engineMatch[0], " ");
    }

    expression = expression.replace(/\s+/g, " ").trim();
    if (!expression) throw new Error("Could not parse surface expression.");
    steps = Math.max(4, Math.min(Math.round(steps), 120));

    return {
      kind: "surface",
      interpretation: `surface plot via /api/plot/surface`,
      expression,
      xVariable,
      yVariable,
      xMin,
      xMax,
      yMin,
      yMax,
      steps,
      engine,
    };
  };

  if (/^(plot|graph)\\b/i.test(text)) return parseCurve();
  if (/^(surface|heatmap)\\b/i.test(text)) return parseSurface();

  if (lower.includes("prime")) {
    const intMatch = text.match(/-?\d+/);
    if (!intMatch) throw new Error("Prime check needs one integer.");
    return makeRun("is_prime", intMatch[0], "x");
  }

  if (/^gcd\\b/i.test(text)) {
    const nums = text.match(/-?\d+/g) || [];
    if (nums.length < 2) throw new Error("gcd needs two integers.");
    return makeRun("gcd", `${nums[0]},${nums[1]}`, "x");
  }

  if (/^lcm\\b/i.test(text)) {
    const nums = text.match(/-?\d+/g) || [];
    if (nums.length < 2) throw new Error("lcm needs two integers.");
    return makeRun("lcm", `${nums[0]},${nums[1]}`, "x");
  }

  const prefixes = [
    ["simplify", "simplify"],
    ["factor", "factor"],
    ["expand", "expand"],
    ["solve", "solve"],
    ["differentiate", "differentiate"],
    ["derivative", "differentiate"],
    ["integrate", "integrate"],
    ["integral", "integrate"],
    ["evaluate", "evaluate"],
    ["compute", "evaluate"],
  ];

  for (const [prefix, operation] of prefixes) {
    const rx = new RegExp(`^${prefix}\s+`, "i");
    if (rx.test(text)) {
      const query = text.replace(rx, "").trim();
      if (!query) throw new Error(`Missing expression after ${prefix}.`);
      return makeRun(operation, query, defaultVariable);
    }
  }

  if (text.includes("=")) {
    return makeRun("solve", text, defaultVariable);
  }

  return makeRun("evaluate", text, defaultVariable);
}

async function onAskSubmit(event) {
  event.preventDefault();
  if (!askInputEl) return;

  const raw = askInputEl.value.trim();
  if (!raw) {
    setAskStatus("Enter a math query.");
    return;
  }

  setAskStatus("Interpreting and running...");

  let intent;
  try {
    intent = parseAskCommand(raw);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    setAskStatus(message);
    renderAskPods([
      askPodHtml("Interpretation", `<pre class="log-body">${escapeHtml(message)}</pre>`, "error"),
    ]);
    return;
  }

  const interpretationBody = `
    <p class="ask-pod-line">Type: <strong>${escapeHtml(intent.kind)}</strong></p>
    <p class="ask-pod-line">Route: ${escapeHtml(intent.interpretation || "")}</p>
    <pre class="log-body">${escapeHtml(raw)}</pre>
  `;

  try {
    if (intent.kind === "run") {
      const response = await fetch("/api/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          operation: intent.operation,
          query: intent.query,
          variable: intent.variable,
          engines: intent.engines,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Ask run failed.");

      if (operationIsSelectable(intent.operation)) operationEl.value = intent.operation;
      queryEl.value = intent.query;
      variableEl.value = intent.variable;
      syncOperationTip();

      renderResults(payload.results || []);
      lastRunPayload = payload;
      addExplorationEntry({ type: "run", title: `Ask: ${intent.operation}`, payload });

      const resultCards = (payload.results || [])
        .map((result) => {
          const body =
            result.status === "ok"
              ? escapeHtml(result.output || "")
              : escapeHtml(result.error || "unknown error");
          const timing =
            typeof result.duration_ms === "number" ? `${result.duration_ms.toFixed(2)} ms` : "n/a";
          return `
            <article class="ask-engine-card">
              <p class="result-title">
                <span>${escapeHtml(result.engine_name || result.engine_id || "engine")}</span>
                <span class="badge ${statusBadgeClass(result.status || "error")}">${escapeHtml(result.status || "unknown")}</span>
              </p>
              <pre class="result-body">${body}</pre>
              <p class="result-time">${timing}</p>
            </article>
          `;
        })
        .join("");

      renderAskPods([
        askPodHtml("Interpretation", interpretationBody, "ok"),
        askPodHtml(
          "Results Pods",
          `<p class="ask-pod-line">Operation: <code>${escapeHtml(payload.operation)}</code></p><div class="ask-engine-grid">${resultCards || "<p class='muted'>No engine output.</p>"}</div>`,
          "ok"
        ),
      ]);

      setAskStatus("Done. Pods updated.");
      return;
    }

    if (intent.kind === "curve") {
      ensureVisualsVisible();
      const response = await fetch("/api/plot/curve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          engine: intent.engine,
          expression: intent.expression,
          variable: intent.variable,
          x_min: intent.xMin,
          x_max: intent.xMax,
          points: intent.points,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Ask curve failed.");

      curveExpressionEl.value = intent.expression;
      curveVariableEl.value = intent.variable;
      curveXMinEl.value = String(intent.xMin);
      curveXMaxEl.value = String(intent.xMax);
      curvePointsEl.value = String(intent.points);
      if ([...curveEngineEl.options].some((opt) => opt.value === intent.engine)) {
        curveEngineEl.value = intent.engine;
      }

      drawCurve(payload.points || []);
      lastCurvePayload = payload;
      addExplorationEntry({ type: "curve", title: "Ask Curve Render", payload });
      setCurveStatus(
        `${payload.engine_name} generated ${(payload.points || []).length} point(s) in ${payload.duration_ms} ms.`
      );

      renderAskPods([
        askPodHtml("Interpretation", interpretationBody, "ok"),
        askPodHtml(
          "Curve Pod",
          `<p class="ask-pod-line">Expression: <code>${escapeHtml(payload.expression || intent.expression)}</code></p><p class="ask-pod-line">Engine: ${escapeHtml(payload.engine_name || intent.engine)}</p><p class="ask-pod-line">Points: ${(payload.points || []).length}</p><p class="ask-pod-line">Rendered in Visual Windows section.</p>`,
          "ok"
        ),
      ]);

      setAskStatus("Curve rendered and pod updated.");
      return;
    }

    if (intent.kind === "surface") {
      ensureVisualsVisible();
      const response = await fetch("/api/plot/surface", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          engine: intent.engine,
          expression: intent.expression,
          x_variable: intent.xVariable,
          y_variable: intent.yVariable,
          x_min: intent.xMin,
          x_max: intent.xMax,
          y_min: intent.yMin,
          y_max: intent.yMax,
          steps: intent.steps,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Ask surface failed.");

      surfaceExpressionEl.value = intent.expression;
      surfaceXVarEl.value = intent.xVariable;
      surfaceYVarEl.value = intent.yVariable;
      surfaceXMinEl.value = String(intent.xMin);
      surfaceXMaxEl.value = String(intent.xMax);
      surfaceYMinEl.value = String(intent.yMin);
      surfaceYMaxEl.value = String(intent.yMax);
      surfaceStepsEl.value = String(intent.steps);
      if ([...surfaceEngineEl.options].some((opt) => opt.value === intent.engine)) {
        surfaceEngineEl.value = intent.engine;
      }

      drawSurface(payload.points || []);
      lastSurfacePayload = payload;
      addExplorationEntry({ type: "surface", title: "Ask Surface Render", payload });
      setSurfaceStatus(
        `${payload.engine_name} generated ${(payload.points || []).length} point(s) in ${payload.duration_ms} ms.`
      );

      renderAskPods([
        askPodHtml("Interpretation", interpretationBody, "ok"),
        askPodHtml(
          "Surface Pod",
          `<p class="ask-pod-line">Expression: <code>${escapeHtml(payload.expression || intent.expression)}</code></p><p class="ask-pod-line">Engine: ${escapeHtml(payload.engine_name || intent.engine)}</p><p class="ask-pod-line">Points: ${(payload.points || []).length}</p><p class="ask-pod-line">Rendered in Visual Windows section.</p>`,
          "ok"
        ),
      ]);

      setAskStatus("Surface rendered and pod updated.");
      return;
    }

    throw new Error(`Unsupported ask intent: ${intent.kind}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    setAskStatus(message || "Ask failed.");
    renderAskPods([
      askPodHtml("Interpretation", interpretationBody, "warn"),
      askPodHtml("Error", `<pre class="log-body">${escapeHtml(message)}</pre>`, "error"),
    ]);
  }
}

async function onCommandListClick(event) {
  const target = event.target;
  if (!(target instanceof HTMLButtonElement)) return;
  const action = target.dataset.commandAction;
  const commandId = target.dataset.commandId;
  if (!action || !commandId) return;
  const command = COMMAND_BY_ID.get(commandId);
  if (!command) return;

  if (action === "use") {
    applyCommand(command);
    return;
  }
  if (action === "copy") {
    const copied = await copyTextToClipboard(commandCodeLine(command));
    if (copied) {
      setNotebookStatus(`Copied command: ${command.title}`);
    } else {
      setNotebookStatus("Copy failed.");
    }
  }
}

function onCategoryBarClick(event) {
  const target = event.target;
  if (!(target instanceof HTMLButtonElement)) return;
  const category = target.dataset.category;
  if (!category) return;
  commandCategory = category;
  renderCategoryChips();
  renderCommandList();
}

function attachEvents() {
  runForm.addEventListener("submit", onRunSubmit);
  operationEl.addEventListener("change", syncOperationTip);
  loadExampleBtn.addEventListener("click", loadOperationExample);
  curveForm.addEventListener("submit", onCurveSubmit);
  surfaceForm.addEventListener("submit", onSurfaceSubmit);

  if (askForm) askForm.addEventListener("submit", onAskSubmit);
  if (askExamplesBtn) askExamplesBtn.addEventListener("click", loadAskExampleQuery);

  if (commandSearchEl) {
    commandSearchEl.addEventListener("input", () => {
      commandSearchText = commandSearchEl.value;
      renderCommandList();
    });
  }
  if (categoryBarEl) {
    categoryBarEl.addEventListener("click", onCategoryBarClick);
  }
  if (commandListEl) {
    commandListEl.addEventListener("click", onCommandListClick);
  }

  if (notebookRunnerRunBtn) notebookRunnerRunBtn.addEventListener("click", runNotebookScript);
  if (notebookRunnerSampleBtn) notebookRunnerSampleBtn.addEventListener("click", loadNotebookRunnerSample);
  if (notebookRunnerClearBtn) {
    notebookRunnerClearBtn.addEventListener("click", () => {
      clearNotebookRunnerOutputs();
      setNotebookRunnerStatus("Notebook outputs cleared.");
    });
  }

  if (addNoteBtn) addNoteBtn.addEventListener("click", addUserNote);
  if (clearLogBtn) clearLogBtn.addEventListener("click", clearNotebook);
  if (exportMdBtn) exportMdBtn.addEventListener("click", exportMarkdown);
  if (exportJsonBtn) exportJsonBtn.addEventListener("click", exportJson);
  if (exportCurveSvgBtn) exportCurveSvgBtn.addEventListener("click", exportCurveSvg);
  if (exportCurvePngBtn) exportCurvePngBtn.addEventListener("click", exportCurvePng);
  if (exportSurfacePngBtn) exportSurfacePngBtn.addEventListener("click", exportSurfacePng);
}

async function bootstrap() {
  createDynamicPanels();
  clearNotebookRunnerOutputs();
  setNotebookRunnerStatus("Notebook runner ready.");
  initVisualToggle();
  attachEvents();

  try {
    await loadEngineMeta();
    renderOperationOptions();
    renderEngineSelector();
    renderVisualEngineSelects();
    syncOperationTip();
    drawCurve([]);
    drawSurface([]);
    renderCategoryChips();
    renderCommandList();
    renderExplorationLog();
    setRunStatus("Ready.");
    if (!curveStatusEl.textContent) setCurveStatus("Ready.");
    if (!surfaceStatusEl.textContent) setSurfaceStatus("Ready.");
    setNotebookStatus("Notebook ready.");
    if (askInputEl && !askInputEl.value.trim()) {
      askInputEl.value = askExampleQueries()[0];
    }
    setAskStatus("Unified ask ready.");
    if (notebookRunnerInputEl && !notebookRunnerInputEl.value.trim()) {
      notebookRunnerInputEl.value = notebookRunnerSampleScript();
      setNotebookRunnerStatus("Sample notebook preloaded. Edit any line and run.");
    }
  } catch (error) {
    setEngineStatus(error.message || "Could not load engine metadata.");
    setRunStatus("Failed to initialize room.");
    setNotebookStatus("Partial initialization failed.");
  }
}

bootstrap();
