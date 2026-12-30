#!/usr/bin/env python3
"""Assemble index.html from src/ (Python standard library only)."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def render_index() -> str:
    template = (ROOT / "src" / "index.template.html").read_text(encoding="utf-8")
    styles = (ROOT / "src" / "styles.css").read_text(encoding="utf-8")
    data_js = (ROOT / "src" / "data.js").read_text(encoding="utf-8")
    app_js = (ROOT / "src" / "app.js").read_text(encoding="utf-8")
    out = template.replace("@@STYLES@@", styles).replace("@@SCRIPT@@", data_js + app_js)
    if "@@STYLES@@" in out or "@@SCRIPT@@" in out:
        raise SystemExit("placeholder left in output")
    return out


def main() -> None:
    out = ROOT / "index.html"
    out.write_text(render_index(), encoding="utf-8", newline="\n")
    print("built", out.name, out.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
