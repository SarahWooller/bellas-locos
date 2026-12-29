"""Local browser prototype server for Bella's Loco (wrapping trax.py).

Runs on macOS and Windows using only the Python standard library.
Usage:
    python proto_server.py
    python proto_server.py --port 8765 --host 127.0.0.1
"""

from __future__ import annotations

import argparse
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import queue
import random
import threading
from urllib.parse import parse_qs, urlparse
import webbrowser

import trax

UI_DIR = Path(__file__).resolve().parent / "proto_ui"

LEGACY_DIFFICULTY_MAP = {
    "easy": 2,
    "medium": 6,
    "hard": 8,
}


def serialize_puzzle(puzzle: trax.Puzzle, seed: int) -> dict:
    t1, t2, t3 = puzzle.logic_stats
    return {
        "seed": seed,
        "size": puzzle.size,
        "level": puzzle.level,
        "difficulty_label": puzzle.difficulty_label,
        "logic_stats": {"tier1": t1, "tier2": t2, "tier3": t3},
        "start": list(puzzle.start),
        "start_edge": puzzle.start_edge,
        "end": list(puzzle.end),
        "end_edge": puzzle.end_edge,
        "row_counts": list(puzzle.row_counts),
        "col_counts": list(puzzle.col_counts),
        "clues": [list(c) for c in sorted(puzzle.clues)],
        "obstacles": [list(c) for c in sorted(puzzle.obstacles)],
        "water_kind": puzzle.water_kind,
        "solution": [list(c) for c in puzzle.solution],
    }


class PuzzlePool:
    """Pre-generates puzzles around the active (size, level) in a background thread."""

    def __init__(self, buffer_per_bucket: int = 2) -> None:
        self._queues: dict[tuple[int, int], queue.Queue[dict]] = {
            (sz, lvl): queue.Queue(maxsize=buffer_per_bucket)
            for sz in trax.SUPPORTED_SIZES
            for lvl in range(1, 11)
        }
        self._focus = (6, 5)
        self._stop = threading.Event()
        self._wake = threading.Event()
        self._worker = threading.Thread(target=self._fill_loop, daemon=True)
        self._worker.start()

    def _priority_buckets(self) -> list[tuple[int, int]]:
        focus_sz, focus_lvl = self._focus
        ordered = [(focus_sz, focus_lvl)]
        for delta in range(1, 10):
            if focus_lvl + delta <= 10:
                ordered.append((focus_sz, focus_lvl + delta))
            if focus_lvl - delta >= 1:
                ordered.append((focus_sz, focus_lvl - delta))
        other_sz = 8 if focus_sz == 6 else 6
        ordered.append((other_sz, focus_lvl))
        return ordered

    def _fill_loop(self) -> None:
        rng = random.SystemRandom()
        while not self._stop.is_set():
            did_work = False
            for key in self._priority_buckets():
                if self._stop.is_set():
                    return
                q = self._queues[key]
                if q.full():
                    continue
                sz, lvl = key
                seed = rng.randint(1, 999_999)
                try:
                    puzzle = trax.generate_puzzle(seed=seed, size=sz, level=lvl)
                    payload = serialize_puzzle(puzzle, seed)
                except RuntimeError:
                    continue
                try:
                    q.put_nowait(payload)
                except queue.Full:
                    pass
                did_work = True
                break
            if not did_work:
                self._wake.wait(0.25)
                self._wake.clear()

    def get_random(self, size: int = 6, level: int = 5) -> dict:
        key = (size, level)
        if key not in self._queues:
            raise ValueError(f"Unsupported size/level: {size}x{size}, level {level}.")
        self._focus = key
        self._wake.set()
        try:
            return self._queues[key].get(timeout=0.1)
        except queue.Empty:
            seed = random.SystemRandom().randint(1, 999_999)
            puzzle = trax.generate_puzzle(seed=seed, size=size, level=level)
            return serialize_puzzle(puzzle, seed)

    def get_by_seed(self, seed: int, size: int = 6, level: int = 5) -> dict:
        key = (size, level)
        if key not in self._queues:
            raise ValueError(f"Unsupported size/level: {size}x{size}, level {level}.")
        self._focus = key
        puzzle = trax.generate_puzzle(seed=seed, size=size, level=level)
        return serialize_puzzle(puzzle, seed)

    def close(self) -> None:
        self._stop.set()
        self._wake.set()


def make_handler(pool: PuzzlePool):
    class ProtoHandler(SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(UI_DIR), **kwargs)

        def log_message(self, format: str, *args) -> None:
            return

        def do_GET(self) -> None:
            parsed = urlparse(self.path)
            if parsed.path == "/api/puzzle":
                self._handle_puzzle(parsed.query)
                return
            if parsed.path == "/api/health":
                self._send_json({"ok": True})
                return
            super().do_GET()

        def _parse_size(self, params: dict[str, list[str]]) -> int:
            size_vals = params.get("size")
            if size_vals and size_vals[0].strip():
                sz = int(size_vals[0].strip())
                if sz not in trax.SUPPORTED_SIZES:
                    raise ValueError(f"Size must be one of {trax.SUPPORTED_SIZES}.")
                return sz
            return 6

        def _parse_level(self, params: dict[str, list[str]]) -> int:
            level_vals = params.get("level")
            if level_vals and level_vals[0].strip():
                lvl = int(level_vals[0].strip())
                if not (1 <= lvl <= 10):
                    raise ValueError("Level must be between 1 and 10.")
                return lvl
            diff_vals = params.get("difficulty")
            if diff_vals and diff_vals[0].strip():
                key = diff_vals[0].strip().lower()
                if key in LEGACY_DIFFICULTY_MAP:
                    return LEGACY_DIFFICULTY_MAP[key]
                raise ValueError(f"Unknown difficulty: {key}")
            return 5

        def _handle_puzzle(self, raw_query: str) -> None:
            params = parse_qs(raw_query)
            seed_values = params.get("seed")
            try:
                size = self._parse_size(params)
                level = self._parse_level(params)
                if seed_values and seed_values[0].strip():
                    seed = int(seed_values[0].strip())
                    data = pool.get_by_seed(seed, size=size, level=level)
                else:
                    data = pool.get_random(size=size, level=level)
                self._send_json(data)
            except ValueError as exc:
                self._send_json(
                    {"error": str(exc)},
                    status=HTTPStatus.BAD_REQUEST,
                )
            except RuntimeError as exc:
                self._send_json(
                    {"error": str(exc)},
                    status=HTTPStatus.INTERNAL_SERVER_ERROR,
                )

        def _send_json(
            self, payload: dict, status: HTTPStatus = HTTPStatus.OK
        ) -> None:
            body = json.dumps(payload).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(body)

    return ProtoHandler


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Run Bella's Loco local browser prototype."
    )
    parser.add_argument("--host", default="127.0.0.1", help="Host to bind (default: 127.0.0.1)")
    parser.add_argument("--port", type=int, default=8765, help="Port to listen on (default: 8765)")
    parser.add_argument("--no-open", action="store_true", help="Do not automatically open the browser")
    args = parser.parse_args()

    pool = PuzzlePool(buffer_per_bucket=2)
    server = ThreadingHTTPServer((args.host, args.port), make_handler(pool))
    url = f"http://{args.host}:{args.port}"
    print(f"Bella's Loco running at {url}")
    print("Press Ctrl+C to stop.")

    if not args.no_open:
        threading.Timer(0.4, lambda: webbrowser.open(url)).start()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down...")
    finally:
        pool.close()
        server.server_close()


if __name__ == "__main__":
    main()
