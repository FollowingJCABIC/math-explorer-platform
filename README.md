# Math Explorer Platform

Browser-first math exploration app that runs one query across multiple back-end engines.

## What it does

- Presents a browser-first UI (no ongoing terminal workflow required).
- Landing page with five routes:
  - Python room
  - SymPy room
  - SageMath room
  - PARI/GP room
  - All-engines comparison lab
- Runs each query through selected engines and shows results side-by-side.
- Includes visual windows:
  - 2D curve plotting (`y = f(x)`)
  - surface heatmap plotting (`z = f(x,y)`)
  - automatic fallback to Python plotting if a selected engine does not provide samplers
- Optional visual windows (hide/show toggle per room).
- Notebook Runner in every room:
  - one panel to execute many cells in sequence
  - stacked per-cell outputs (run/curve/surface/note)
  - inline parse errors with line numbers
- Command Finder in every room (search + one-click apply/copy presets).
- Exploration Notebook in every room:
  - auto-log of runs and visual renders
  - manual notes
  - export as Markdown / JSON
  - export curve image (SVG/PNG) and surface image (PNG)
- Auto-detects available engines at runtime.
- Includes adapters for:
  - `python` (always available, numeric + number theory basics)
  - `sympy` (if installed)
  - `sage` / SageMath (if installed)
  - `pari` / PARI-GP (if installed via `gp`)

## Built-in docs (separate pages)

- `/docs/index.html` - tutorial walkthrough
- `/docs/operations.html` - input format reference
- `/docs/engines.html` - SageMath/PARI/SymPy/Python guide + live availability

## Room pages

- `/` - landing page
- `/rooms/python.html` - Python room
- `/rooms/sympy.html` - SymPy room
- `/rooms/sage.html` - SageMath room
- `/rooms/pari.html` - PARI/GP room
- `/rooms/all.html` - multi-engine comparison room

## Operations

- `evaluate`
- `simplify`
- `factor`
- `expand`
- `differentiate`
- `integrate`
- `solve`
- `is_prime`
- `gcd`
- `lcm`

Supported operations depend on engine capabilities.

## Notebook Runner format

Use one line per cell:

```text
RUN|operation|query|variable|engine1,engine2
CURVE|expression|variable|xMin|xMax|points|engine
SURFACE|expression|xVar|yVar|xMin|xMax|yMin|yMax|steps|engine
NOTE|any text you want to save
```

Example:

```text
RUN|evaluate|sin(pi/4)^2 + cos(pi/4)^2|x
RUN|factor|1234567890|x|pari,python
CURVE|sin(x) * exp(-x^2/20)|x|-12|12|280|python
SURFACE|sin(x) * cos(y)|x|y|-6|6|-6|6|44|python
NOTE|Compare timing and output forms by engine.
```

## Run

```bash
cd /path/to/math-explorer-platform
python3 server.py --host 127.0.0.1 --port 8787
```

Then open:

- http://127.0.0.1:8787

## API

### `GET /api/engines`

Lists engine availability and capabilities.

### `POST /api/run`

Example payload:

```json
{
  "operation": "simplify",
  "query": "(x^3 - 1)/(x - 1)",
  "variable": "x",
  "engines": ["python", "sympy", "sage"],
  "timeout_ms": 8000
}
```

### `POST /api/plot/curve`

Samples points for a 2D curve window.

```json
{
  "engine": "python",
  "expression": "sin(x) + x^2/10",
  "variable": "x",
  "x_min": -10,
  "x_max": 10,
  "points": 240
}
```

### `POST /api/plot/surface`

Samples points for a surface heatmap window.

```json
{
  "engine": "python",
  "expression": "sin(x) * cos(y)",
  "x_variable": "x",
  "y_variable": "y",
  "x_min": -6,
  "x_max": 6,
  "y_min": -6,
  "y_max": 6,
  "steps": 40
}
```

## Notes

- This MVP favors local experimentation and not hardened multi-tenant security.
- If Sage/PARI are missing, install them locally and refresh the page; they will show up automatically.
