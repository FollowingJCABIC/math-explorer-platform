from __future__ import annotations

import argparse
import json
import mimetypes
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

from engines import DEFAULT_TIMEOUT_MS, EngineRegistry


ROOT_DIR = Path(__file__).resolve().parent
WEB_DIR = ROOT_DIR / "web"

OPERATIONS = {
    "evaluate",
    "simplify",
    "factor",
    "expand",
    "differentiate",
    "integrate",
    "solve",
    "is_prime",
    "gcd",
    "lcm",
}


class MathExplorerHandler(SimpleHTTPRequestHandler):
    registry = EngineRegistry()

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(WEB_DIR), **kwargs)

    def _send_json(self, payload: dict, status: int = HTTPStatus.OK) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self) -> dict:
        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(length)
        data = json.loads(raw.decode("utf-8"))
        if not isinstance(data, dict):
            raise ValueError("Request body must be a JSON object.")
        return data

    def do_GET(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        if parsed.path == "/api/engines":
            self._send_json({"engines": self.registry.metadata()})
            return
        if parsed.path == "/api/health":
            self._send_json({"ok": True})
            return
        if parsed.path == "/":
            self.path = "/index.html"
        return super().do_GET()

    def do_POST(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        if parsed.path == "/api/run":
            self._handle_run()
            return
        if parsed.path == "/api/plot/curve":
            self._handle_curve_plot()
            return
        if parsed.path == "/api/plot/surface":
            self._handle_surface_plot()
            return
        self._send_json({"error": "Not found"}, status=HTTPStatus.NOT_FOUND)

    def _handle_run(self) -> None:
        try:
            payload = self._read_json()
        except Exception:
            self._send_json({"error": "Invalid JSON body."}, status=HTTPStatus.BAD_REQUEST)
            return

        operation = str(payload.get("operation", "")).strip()
        query = payload.get("query", "")
        variable = str(payload.get("variable", "x")).strip() or "x"
        engine_ids = payload.get("engines")
        timeout_ms = payload.get("timeout_ms", DEFAULT_TIMEOUT_MS)

        if operation not in OPERATIONS:
            self._send_json(
                {
                    "error": f"Unsupported operation: {operation!r}",
                    "supported_operations": sorted(OPERATIONS),
                },
                status=HTTPStatus.BAD_REQUEST,
            )
            return

        if engine_ids is not None and not isinstance(engine_ids, list):
            self._send_json(
                {"error": "engines must be an array of engine IDs."},
                status=HTTPStatus.BAD_REQUEST,
            )
            return

        try:
            timeout_ms_int = int(timeout_ms)
        except Exception:
            timeout_ms_int = DEFAULT_TIMEOUT_MS
        timeout_ms_int = max(50, min(timeout_ms_int, 60000))

        try:
            results = self.registry.run_operation(
                operation=operation,
                query=str(query),
                variable=variable,
                engine_ids=[str(x) for x in engine_ids] if engine_ids else None,
                timeout_ms=timeout_ms_int,
            )
        except Exception as exc:
            self._send_json({"error": str(exc)}, status=HTTPStatus.BAD_REQUEST)
            return

        self._send_json(
            {
                "operation": operation,
                "query": query,
                "variable": variable,
                "results": results,
            }
        )

    def _handle_curve_plot(self) -> None:
        try:
            payload = self._read_json()
        except Exception:
            self._send_json({"error": "Invalid JSON body."}, status=HTTPStatus.BAD_REQUEST)
            return

        engine_id = str(payload.get("engine", "python")).strip() or "python"
        expression = str(payload.get("expression", "")).strip()
        variable = str(payload.get("variable", "x")).strip() or "x"

        try:
            x_min = float(payload.get("x_min", -10))
            x_max = float(payload.get("x_max", 10))
            points = int(payload.get("points", 240))
        except Exception:
            self._send_json({"error": "Invalid numeric curve settings."}, status=HTTPStatus.BAD_REQUEST)
            return

        points = max(2, min(points, 1200))

        try:
            sampled = self.registry.sample_curve(
                engine_id=engine_id,
                expression=expression,
                variable=variable,
                x_min=x_min,
                x_max=x_max,
                points=points,
            )
        except Exception as exc:
            self._send_json({"error": str(exc)}, status=HTTPStatus.BAD_REQUEST)
            return

        self._send_json(sampled)

    def _handle_surface_plot(self) -> None:
        try:
            payload = self._read_json()
        except Exception:
            self._send_json({"error": "Invalid JSON body."}, status=HTTPStatus.BAD_REQUEST)
            return

        engine_id = str(payload.get("engine", "python")).strip() or "python"
        expression = str(payload.get("expression", "")).strip()
        x_variable = str(payload.get("x_variable", "x")).strip() or "x"
        y_variable = str(payload.get("y_variable", "y")).strip() or "y"

        try:
            x_min = float(payload.get("x_min", -5))
            x_max = float(payload.get("x_max", 5))
            y_min = float(payload.get("y_min", -5))
            y_max = float(payload.get("y_max", 5))
            steps = int(payload.get("steps", 40))
        except Exception:
            self._send_json({"error": "Invalid numeric surface settings."}, status=HTTPStatus.BAD_REQUEST)
            return
        steps = max(4, min(steps, 120))

        try:
            sampled = self.registry.sample_surface(
                engine_id=engine_id,
                expression=expression,
                x_variable=x_variable,
                y_variable=y_variable,
                x_min=x_min,
                x_max=x_max,
                y_min=y_min,
                y_max=y_max,
                steps=steps,
            )
        except Exception as exc:
            self._send_json({"error": str(exc)}, status=HTTPStatus.BAD_REQUEST)
            return

        self._send_json(sampled)

    def guess_type(self, path: str) -> str:
        guessed = mimetypes.guess_type(path)[0]
        if guessed:
            return guessed
        return "application/octet-stream"


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Math Explorer web server")
    parser.add_argument("--host", default="127.0.0.1", help="Host to bind")
    parser.add_argument("--port", default=8787, type=int, help="Port to bind")
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    server = ThreadingHTTPServer((args.host, args.port), MathExplorerHandler)
    host, port = server.server_address
    print(f"Math Explorer running at http://{host}:{port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
