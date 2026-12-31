"""Bundle Train Tracks into a single self-contained HTML file.

The generated `dist/TrainTracks.html` works completely offline on macOS, Windows,
Linux, and tablets — just send the file and double-click to open in any browser.

Usage:
    python build_standalone.py
"""

from __future__ import annotations

import base64
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent
UI_DIR = ROOT / "proto_ui"
DIST_DIR = ROOT / "dist"
OUTPUT_FILE = DIST_DIR / "BellasLoco.html"


def build() -> Path:
    html = (UI_DIR / "index.html").read_text(encoding="utf-8")
    css = (UI_DIR / "style.css").read_text(encoding="utf-8")
    engine_js = (UI_DIR / "engine.js").read_text(encoding="utf-8")
    maps_js = (UI_DIR / "maps.js").read_text(encoding="utf-8")
    app_js = (UI_DIR / "app.js").read_text(encoding="utf-8")
    icon_svg = (UI_DIR / "icons" / "icon.svg").read_bytes()
    icon_data_uri = "data:image/svg+xml;base64," + base64.b64encode(icon_svg).decode("ascii")

    # Inline all painted storybook WebP sprites & 5x4 atlas as data URIs for offline standalone use
    art_map: dict[str, str] = {}
    art_dir = UI_DIR / "art"
    if art_dir.is_dir():
        for webp_path in sorted(art_dir.glob("*.webp")):
            b64 = base64.b64encode(webp_path.read_bytes()).decode("ascii")
            art_map[webp_path.stem] = f"data:image/webp;base64,{b64}"
    art_json = json.dumps(art_map, separators=(",", ":")).replace("</", "<\\/")

    # Prevent accidental </script> or </style> closing sequences inside inline blocks
    safe_css = css.replace("</style>", "<\\/style>")
    safe_engine = engine_js.replace("</script>", "<\\/script>")
    safe_maps = maps_js.replace("</script>", "<\\/script>")
    safe_app = app_js.replace("</script>", "<\\/script>")

    dev_csp = (
        "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
        "connect-src 'self'; img-src 'self' data:; manifest-src 'self'; worker-src 'self'; "
        "font-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none';"
    )
    standalone_csp = (
        "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; "
        "connect-src 'none'; img-src data:; font-src 'none'; object-src 'none'; "
        "base-uri 'none'; form-action 'none';"
    )
    css_tag = '<link rel="stylesheet" href="style.css" />'
    engine_tag = '<script src="engine.js"></script>'
    maps_tag = '<script src="maps.js"></script>'
    js_tag = '<script src="app.js"></script>'
    assert dev_csp in html, "Expected CSP meta tag in proto_ui/index.html"
    assert css_tag in html, "Expected stylesheet link tag in proto_ui/index.html"
    assert engine_tag in html, "Expected engine.js script tag in proto_ui/index.html"
    assert maps_tag in html, "Expected maps.js script tag in proto_ui/index.html"
    assert js_tag in html, "Expected app.js script tag in proto_ui/index.html"

    bundled = html.replace(dev_csp, standalone_csp, 1)
    # Replace external PWA manifest/icon links with an inline SVG favicon for standalone file:// use
    bundled = re.sub(
        r"<!-- PWA_HEAD_START -->.*?<!-- PWA_HEAD_END -->",
        f'<link rel="icon" type="image/svg+xml" href="{icon_data_uri}" />',
        bundled,
        count=1,
        flags=re.DOTALL,
    )
    bundled = bundled.replace(css_tag, f"<style>\n{safe_css}\n  </style>", 1)
    bundled = bundled.replace(
        engine_tag,
        f"<script>window.TRAX_STANDALONE = true; window.TRAX_ART = {art_json};</script>\n  <script>\n{safe_engine}\n  </script>",
        1,
    )
    bundled = bundled.replace(maps_tag, f"<script>\n{safe_maps}\n  </script>", 1)
    bundled = bundled.replace(js_tag, f"<script>\n{safe_app}\n  </script>", 1)

    DIST_DIR.mkdir(parents=True, exist_ok=True)
    OUTPUT_FILE.write_text(bundled, encoding="utf-8")
    return OUTPUT_FILE


if __name__ == "__main__":
    out = build()
    size_kb = out.stat().st_size / 1024
    print(f"Built standalone app: {out} ({size_kb:.1f} KB)")
