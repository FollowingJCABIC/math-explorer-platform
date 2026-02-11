from __future__ import annotations

import ast
import json
import math
import operator
import os
import shutil
import subprocess
import sys
import time
from dataclasses import dataclass
from typing import Any


DEFAULT_TIMEOUT_MS = 8000
MAX_QUERY_LENGTH = 2000

# Support project-local packages (e.g. .vendor/sympy) without global install.
_VENDOR_DIR = os.path.join(os.path.dirname(__file__), ".vendor")
if os.path.isdir(_VENDOR_DIR) and _VENDOR_DIR not in sys.path:
    sys.path.insert(0, _VENDOR_DIR)


def _normalize_query(query: Any) -> str:
    if not isinstance(query, str):
        raise ValueError("Query must be a string.")
    query = query.strip()
    if not query:
        raise ValueError("Query cannot be empty.")
    if len(query) > MAX_QUERY_LENGTH:
        raise ValueError(f"Query too long (>{MAX_QUERY_LENGTH} chars).")
    if any(ch in query for ch in ("\n", "\r", "\x00")):
        raise ValueError("Query cannot contain new lines or null bytes.")
    return query


def _parse_single_int(query: str) -> int:
    query = _normalize_query(query)
    return int(query, 10)


def _parse_two_ints(query: str) -> tuple[int, int]:
    query = _normalize_query(query)
    parts = [part.strip() for part in query.split(",")]
    if len(parts) != 2:
        raise ValueError("Expected two integers separated by a comma, e.g. 84,18.")
    return int(parts[0], 10), int(parts[1], 10)


def _factor_integer(n: int) -> list[tuple[int, int]]:
    if n == 0:
        return [(0, 1)]
    if abs(n) == 1:
        return [(n, 1)]

    factors: list[tuple[int, int]] = []
    value = abs(n)
    count = 0
    while value % 2 == 0:
        value //= 2
        count += 1
    if count:
        factors.append((2, count))

    f = 3
    while f * f <= value:
        count = 0
        while value % f == 0:
            value //= f
            count += 1
        if count:
            factors.append((f, count))
        f += 2

    if value > 1:
        factors.append((value, 1))

    if n < 0:
        factors.insert(0, (-1, 1))
    return factors


def _factor_string(n: int) -> str:
    factors = _factor_integer(n)
    if factors == [(0, 1)]:
        return "0"
    if factors == [(1, 1)]:
        return "1"
    if factors == [(-1, 1)]:
        return "-1"

    out: list[str] = []
    for prime, exponent in factors:
        if exponent == 1:
            out.append(str(prime))
        else:
            out.append(f"{prime}^{exponent}")
    return " * ".join(out)


def _is_prime(n: int) -> bool:
    if n < 2:
        return False
    if n in (2, 3):
        return True
    if n % 2 == 0 or n % 3 == 0:
        return False
    i = 5
    while i * i <= n:
        if n % i == 0 or n % (i + 2) == 0:
            return False
        i += 6
    return True


_SAFE_BINOPS = {
    ast.Add: operator.add,
    ast.Sub: operator.sub,
    ast.Mult: operator.mul,
    ast.Div: operator.truediv,
    ast.FloorDiv: operator.floordiv,
    ast.Mod: operator.mod,
    ast.Pow: operator.pow,
}

_SAFE_UNARYOPS = {
    ast.UAdd: operator.pos,
    ast.USub: operator.neg,
}

_SAFE_FUNCTIONS = {
    "abs": abs,
    "ceil": math.ceil,
    "comb": math.comb,
    "cos": math.cos,
    "exp": math.exp,
    "factorial": math.factorial,
    "floor": math.floor,
    "gcd": math.gcd,
    "lcm": math.lcm,
    "log": math.log,
    "log10": math.log10,
    "perm": math.perm,
    "sin": math.sin,
    "sqrt": math.sqrt,
    "tan": math.tan,
}

_SAFE_CONSTANTS = {
    "pi": math.pi,
    "e": math.e,
    "tau": math.tau,
}


def _safe_eval_arithmetic(expression: str, variables: dict[str, float] | None = None) -> Any:
    expression = _normalize_query(expression).replace("^", "**")
    variables = variables or {}
    tree = ast.parse(expression, mode="eval")

    def _eval(node: ast.AST) -> Any:
        if isinstance(node, ast.Expression):
            return _eval(node.body)
        if isinstance(node, ast.Constant):
            if isinstance(node.value, (int, float)):
                return node.value
            raise ValueError("Only int/float literals are allowed.")
        if isinstance(node, ast.BinOp):
            op_type = type(node.op)
            if op_type not in _SAFE_BINOPS:
                raise ValueError(f"Operator {op_type.__name__} is not allowed.")
            left = _eval(node.left)
            right = _eval(node.right)
            return _SAFE_BINOPS[op_type](left, right)
        if isinstance(node, ast.UnaryOp):
            op_type = type(node.op)
            if op_type not in _SAFE_UNARYOPS:
                raise ValueError(f"Unary operator {op_type.__name__} is not allowed.")
            return _SAFE_UNARYOPS[op_type](_eval(node.operand))
        if isinstance(node, ast.Call):
            if not isinstance(node.func, ast.Name):
                raise ValueError("Only direct function calls are allowed.")
            fn_name = node.func.id
            fn = _SAFE_FUNCTIONS.get(fn_name)
            if fn is None:
                raise ValueError(f"Function {fn_name!r} is not allowed.")
            args = [_eval(arg) for arg in node.args]
            if node.keywords:
                raise ValueError("Keyword args are not supported.")
            return fn(*args)
        if isinstance(node, ast.Name):
            if node.id in _SAFE_CONSTANTS:
                return _SAFE_CONSTANTS[node.id]
            if node.id in variables:
                return variables[node.id]
            raise ValueError(f"Unknown symbol: {node.id}")
        raise ValueError(f"Unsupported expression component: {type(node).__name__}")

    return _eval(tree)


@dataclass(frozen=True)
class EngineMeta:
    engine_id: str
    name: str
    available: bool
    capabilities: tuple[str, ...]
    unavailable_reason: str | None = None

    def to_dict(self) -> dict[str, Any]:
        return {
            "id": self.engine_id,
            "name": self.name,
            "available": self.available,
            "capabilities": list(self.capabilities),
            "unavailable_reason": self.unavailable_reason,
        }


class BaseEngine:
    engine_id: str = "base"
    name: str = "Base"
    capabilities: tuple[str, ...] = ()

    def meta(self) -> EngineMeta:
        available, reason = self.check_available()
        return EngineMeta(
            engine_id=self.engine_id,
            name=self.name,
            available=available,
            capabilities=self.capabilities,
            unavailable_reason=reason,
        )

    def check_available(self) -> tuple[bool, str | None]:
        return True, None

    def run(self, operation: str, query: str, variable: str, timeout_ms: int) -> str:
        raise NotImplementedError

    def sample_curve(
        self,
        expression: str,
        variable: str,
        x_min: float,
        x_max: float,
        points: int,
    ) -> list[dict[str, float]]:
        raise ValueError(f"{self.name} does not support curve sampling.")

    def sample_surface(
        self,
        expression: str,
        x_variable: str,
        y_variable: str,
        x_min: float,
        x_max: float,
        y_min: float,
        y_max: float,
        steps: int,
    ) -> list[dict[str, float]]:
        raise ValueError(f"{self.name} does not support surface sampling.")


class PythonNumericEngine(BaseEngine):
    engine_id = "python"
    name = "Python Numeric"
    capabilities = (
        "evaluate",
        "factor",
        "is_prime",
        "gcd",
        "lcm",
        "sample_curve",
        "sample_surface",
    )

    def run(self, operation: str, query: str, variable: str, timeout_ms: int) -> str:
        if operation == "evaluate":
            value = _safe_eval_arithmetic(query)
            return repr(value)
        if operation == "factor":
            n = _parse_single_int(query)
            return _factor_string(n)
        if operation == "is_prime":
            n = _parse_single_int(query)
            return str(_is_prime(n))
        if operation == "gcd":
            a, b = _parse_two_ints(query)
            return str(math.gcd(a, b))
        if operation == "lcm":
            a, b = _parse_two_ints(query)
            return str(math.lcm(a, b))
        raise ValueError(f"Operation {operation!r} is not supported by Python Numeric.")

    def sample_curve(
        self,
        expression: str,
        variable: str,
        x_min: float,
        x_max: float,
        points: int,
    ) -> list[dict[str, float]]:
        expression = _normalize_query(expression)
        var_name = variable.strip() or "x"
        total = max(2, min(int(points), 1200))
        if x_max == x_min:
            raise ValueError("x_min and x_max must be different.")

        out: list[dict[str, float]] = []
        for i in range(total):
            ratio = i / (total - 1)
            x_val = x_min + (x_max - x_min) * ratio
            y_val = _safe_eval_arithmetic(expression, {var_name: x_val})
            if not isinstance(y_val, (int, float)) or not math.isfinite(float(y_val)):
                continue
            out.append({"x": float(x_val), "y": float(y_val)})

        if len(out) < 2:
            raise ValueError("Could not generate enough finite points for a curve.")
        return out

    def sample_surface(
        self,
        expression: str,
        x_variable: str,
        y_variable: str,
        x_min: float,
        x_max: float,
        y_min: float,
        y_max: float,
        steps: int,
    ) -> list[dict[str, float]]:
        expression = _normalize_query(expression)
        x_name = x_variable.strip() or "x"
        y_name = y_variable.strip() or "y"
        total = max(4, min(int(steps), 120))
        if x_max == x_min or y_max == y_min:
            raise ValueError("Axis bounds must span a non-zero range.")

        out: list[dict[str, float]] = []
        for ix in range(total):
            x_ratio = ix / (total - 1)
            x_val = x_min + (x_max - x_min) * x_ratio
            for iy in range(total):
                y_ratio = iy / (total - 1)
                y_val = y_min + (y_max - y_min) * y_ratio
                z_val = _safe_eval_arithmetic(
                    expression,
                    {
                        x_name: x_val,
                        y_name: y_val,
                    },
                )
                if not isinstance(z_val, (int, float)) or not math.isfinite(float(z_val)):
                    continue
                out.append({"x": float(x_val), "y": float(y_val), "z": float(z_val)})

        if len(out) < 4:
            raise ValueError("Could not generate enough finite points for a surface.")
        return out


class SympyEngine(BaseEngine):
    engine_id = "sympy"
    name = "SymPy"
    capabilities = (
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
        "sample_curve",
        "sample_surface",
    )

    def __init__(self) -> None:
        self._sympy = None
        self._error: str | None = None
        try:
            import sympy as sp  # type: ignore

            self._sympy = sp
        except Exception as exc:  # pragma: no cover - depends on local environment
            self._error = str(exc)

    def check_available(self) -> tuple[bool, str | None]:
        if self._sympy is None:
            return False, self._error or "sympy not installed"
        return True, None

    def run(self, operation: str, query: str, variable: str, timeout_ms: int) -> str:
        if self._sympy is None:
            raise RuntimeError("SymPy is unavailable.")
        sp = self._sympy
        query = _normalize_query(query)
        var_name = variable.strip() or "x"
        sym = sp.symbols(var_name)

        if operation == "is_prime":
            return str(bool(sp.isprime(_parse_single_int(query))))

        if operation in {"gcd", "lcm"}:
            a, b = _parse_two_ints(query)
            if operation == "gcd":
                return str(sp.gcd(a, b))
            return str(sp.lcm(a, b))

        if operation == "solve":
            if "=" in query:
                left, right = query.split("=", 1)
                eq = sp.Eq(sp.sympify(left), sp.sympify(right))
                return str(sp.solve(eq, sym))
            expr = sp.sympify(query)
            return str(sp.solve(expr, sym))

        expr = sp.sympify(query)
        if operation == "evaluate":
            return str(sp.N(expr))
        if operation == "simplify":
            return str(sp.simplify(expr))
        if operation == "factor":
            return str(sp.factor(expr))
        if operation == "expand":
            return str(sp.expand(expr))
        if operation == "differentiate":
            return str(sp.diff(expr, sym))
        if operation == "integrate":
            return str(sp.integrate(expr, sym))

        raise ValueError(f"Operation {operation!r} is not supported by SymPy.")

    def sample_curve(
        self,
        expression: str,
        variable: str,
        x_min: float,
        x_max: float,
        points: int,
    ) -> list[dict[str, float]]:
        if self._sympy is None:
            raise RuntimeError("SymPy is unavailable.")
        sp = self._sympy
        expression = _normalize_query(expression)
        var_name = variable.strip() or "x"
        if x_max == x_min:
            raise ValueError("x_min and x_max must be different.")

        symbol = sp.symbols(var_name)
        expr = sp.sympify(expression)
        total = max(2, min(int(points), 1200))
        out: list[dict[str, float]] = []
        for i in range(total):
            ratio = i / (total - 1)
            x_val = x_min + (x_max - x_min) * ratio
            val = expr.subs(symbol, x_val).evalf()
            if not getattr(val, "is_real", True):
                continue
            y_val = float(val)
            if not math.isfinite(y_val):
                continue
            out.append({"x": float(x_val), "y": y_val})

        if len(out) < 2:
            raise ValueError("Could not generate enough finite points for a curve.")
        return out

    def sample_surface(
        self,
        expression: str,
        x_variable: str,
        y_variable: str,
        x_min: float,
        x_max: float,
        y_min: float,
        y_max: float,
        steps: int,
    ) -> list[dict[str, float]]:
        if self._sympy is None:
            raise RuntimeError("SymPy is unavailable.")
        sp = self._sympy
        expression = _normalize_query(expression)
        x_name = x_variable.strip() or "x"
        y_name = y_variable.strip() or "y"
        if x_max == x_min or y_max == y_min:
            raise ValueError("Axis bounds must span a non-zero range.")

        x_sym = sp.symbols(x_name)
        y_sym = sp.symbols(y_name)
        expr = sp.sympify(expression)
        total = max(4, min(int(steps), 120))
        out: list[dict[str, float]] = []

        for ix in range(total):
            x_ratio = ix / (total - 1)
            x_val = x_min + (x_max - x_min) * x_ratio
            for iy in range(total):
                y_ratio = iy / (total - 1)
                y_val = y_min + (y_max - y_min) * y_ratio
                val = expr.subs({x_sym: x_val, y_sym: y_val}).evalf()
                if not getattr(val, "is_real", True):
                    continue
                z_val = float(val)
                if not math.isfinite(z_val):
                    continue
                out.append({"x": float(x_val), "y": float(y_val), "z": z_val})

        if len(out) < 4:
            raise ValueError("Could not generate enough finite points for a surface.")
        return out


class SageEngine(BaseEngine):
    engine_id = "sage"
    name = "SageMath"
    capabilities = (
        "evaluate",
        "factor",
        "differentiate",
        "integrate",
        "solve",
        "is_prime",
        "gcd",
        "lcm",
    )

    def check_available(self) -> tuple[bool, str | None]:
        if shutil.which("sage") is None:
            return False, "sage executable not found"
        return True, None

    def run(self, operation: str, query: str, variable: str, timeout_ms: int) -> str:
        query = _normalize_query(query)
        var_name = variable.strip() or "x"
        script = self._build_script(operation, query, var_name)
        completed = subprocess.run(
            ["sage", "-python", "-"],
            input=script,
            capture_output=True,
            text=True,
            timeout=max(timeout_ms, 1) / 1000.0,
            check=False,
        )
        if completed.returncode != 0:
            raise RuntimeError(completed.stderr.strip() or "Sage execution failed.")
        out = completed.stdout.strip()
        return out or "(no output)"

    @staticmethod
    def _build_script(operation: str, query: str, variable: str) -> str:
        op_json = json.dumps(operation)
        query_json = json.dumps(query)
        var_json = json.dumps(variable)
        return f"""from sage.all import *
operation = {op_json}
query = {query_json}
var_name = {var_json}
x = var(var_name)

if operation == "evaluate":
    print(sage_eval(query, locals={{var_name: x}}))
elif operation == "factor":
    print(factor(sage_eval(query, locals={{var_name: x}})))
elif operation == "differentiate":
    print(diff(sage_eval(query, locals={{var_name: x}}), x))
elif operation == "integrate":
    print(integrate(sage_eval(query, locals={{var_name: x}}), x))
elif operation == "solve":
    if "=" in query:
        left, right = query.split("=", 1)
        lhs = sage_eval(left, locals={{var_name: x}})
        rhs = sage_eval(right, locals={{var_name: x}})
        print(solve(lhs == rhs, x))
    else:
        print(solve(sage_eval(query, locals={{var_name: x}}), x))
elif operation == "is_prime":
    print(is_prime(ZZ(query)))
elif operation == "gcd":
    left, right = [part.strip() for part in query.split(",", 1)]
    print(gcd(ZZ(left), ZZ(right)))
elif operation == "lcm":
    left, right = [part.strip() for part in query.split(",", 1)]
    print(lcm(ZZ(left), ZZ(right)))
else:
    raise ValueError(f"Unsupported operation: {{operation}}")
"""


class PariEngine(BaseEngine):
    engine_id = "pari"
    name = "PARI/GP"
    capabilities = ("evaluate", "factor", "is_prime", "gcd", "lcm")

    def check_available(self) -> tuple[bool, str | None]:
        if shutil.which("gp") is None:
            return False, "gp executable not found"
        return True, None

    def run(self, operation: str, query: str, variable: str, timeout_ms: int) -> str:
        query = _normalize_query(query)
        if operation == "evaluate":
            command = query
        elif operation == "factor":
            command = f"factor({query})"
        elif operation == "is_prime":
            command = f"isprime({query})"
        elif operation == "gcd":
            a, b = _parse_two_ints(query)
            command = f"gcd({a},{b})"
        elif operation == "lcm":
            a, b = _parse_two_ints(query)
            command = f"lcm({a},{b})"
        else:
            raise ValueError(f"Operation {operation!r} is not supported by PARI/GP.")

        completed = subprocess.run(
            ["gp", "-q"],
            input=f"{command}\nquit\n",
            capture_output=True,
            text=True,
            timeout=max(timeout_ms, 1) / 1000.0,
            check=False,
        )
        if completed.returncode != 0:
            raise RuntimeError(completed.stderr.strip() or "PARI/GP execution failed.")
        out = completed.stdout.strip()
        return out or "(no output)"


class EngineRegistry:
    def __init__(self) -> None:
        self._engines: dict[str, BaseEngine] = {
            "python": PythonNumericEngine(),
            "sympy": SympyEngine(),
            "sage": SageEngine(),
            "pari": PariEngine(),
        }

    def metadata(self) -> list[dict[str, Any]]:
        return [engine.meta().to_dict() for engine in self._engines.values()]

    def _get_engine_or_raise(self, engine_id: str) -> BaseEngine:
        engine = self._engines.get(engine_id)
        if engine is None:
            raise ValueError(f"Unknown engine: {engine_id}")
        available, reason = engine.check_available()
        if not available:
            raise RuntimeError(reason or f"Engine {engine_id} is unavailable.")
        return engine

    def available_engine_ids(self) -> list[str]:
        available: list[str] = []
        for engine_id, engine in self._engines.items():
            ok, _ = engine.check_available()
            if ok:
                available.append(engine_id)
        return available

    def run_operation(
        self,
        operation: str,
        query: str,
        variable: str = "x",
        engine_ids: list[str] | None = None,
        timeout_ms: int = DEFAULT_TIMEOUT_MS,
    ) -> list[dict[str, Any]]:
        query = _normalize_query(query)
        requested = engine_ids or self.available_engine_ids()
        if not requested:
            raise RuntimeError("No computation engines are available.")

        results: list[dict[str, Any]] = []
        for engine_id in requested:
            engine = self._engines.get(engine_id)
            if engine is None:
                results.append(
                    {
                        "engine_id": engine_id,
                        "engine_name": engine_id,
                        "status": "error",
                        "error": f"Unknown engine: {engine_id}",
                    }
                )
                continue

            available, reason = engine.check_available()
            if not available:
                results.append(
                    {
                        "engine_id": engine.engine_id,
                        "engine_name": engine.name,
                        "status": "unavailable",
                        "error": reason or "Engine unavailable.",
                    }
                )
                continue

            started = time.perf_counter()
            try:
                output = engine.run(
                    operation=operation,
                    query=query,
                    variable=variable or "x",
                    timeout_ms=timeout_ms,
                )
                elapsed = (time.perf_counter() - started) * 1000.0
                results.append(
                    {
                        "engine_id": engine.engine_id,
                        "engine_name": engine.name,
                        "status": "ok",
                        "output": output,
                        "duration_ms": round(elapsed, 2),
                    }
                )
            except Exception as exc:
                elapsed = (time.perf_counter() - started) * 1000.0
                results.append(
                    {
                        "engine_id": engine.engine_id,
                        "engine_name": engine.name,
                        "status": "error",
                        "error": str(exc),
                        "duration_ms": round(elapsed, 2),
                    }
                )
        return results

    def sample_curve(
        self,
        engine_id: str,
        expression: str,
        variable: str,
        x_min: float,
        x_max: float,
        points: int,
    ) -> dict[str, Any]:
        engine = self._get_engine_or_raise(engine_id)
        started = time.perf_counter()
        sampled = engine.sample_curve(
            expression=expression,
            variable=variable,
            x_min=x_min,
            x_max=x_max,
            points=points,
        )
        elapsed = (time.perf_counter() - started) * 1000.0
        return {
            "engine_id": engine.engine_id,
            "engine_name": engine.name,
            "expression": expression,
            "variable": variable,
            "points": sampled,
            "duration_ms": round(elapsed, 2),
        }

    def sample_surface(
        self,
        engine_id: str,
        expression: str,
        x_variable: str,
        y_variable: str,
        x_min: float,
        x_max: float,
        y_min: float,
        y_max: float,
        steps: int,
    ) -> dict[str, Any]:
        engine = self._get_engine_or_raise(engine_id)
        started = time.perf_counter()
        sampled = engine.sample_surface(
            expression=expression,
            x_variable=x_variable,
            y_variable=y_variable,
            x_min=x_min,
            x_max=x_max,
            y_min=y_min,
            y_max=y_max,
            steps=steps,
        )
        elapsed = (time.perf_counter() - started) * 1000.0
        return {
            "engine_id": engine.engine_id,
            "engine_name": engine.name,
            "expression": expression,
            "x_variable": x_variable,
            "y_variable": y_variable,
            "steps": steps,
            "points": sampled,
            "duration_ms": round(elapsed, 2),
        }
