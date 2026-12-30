#!/usr/bin/env python3
"""Repository checks for the Free Alternative Atlas."""
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import build

errors = []


def check(cond, msg):
    print(("PASS " if cond else "FAIL ") + msg)
    if not cond:
        errors.append(msg)


def main():
    index = (ROOT / "index.html").read_text(encoding="utf-8")
    check(build.render_index() == index, "index.html matches src/ build output")
    check(index.count("<h1") == 1, "index.html has exactly one <h1>")
    for needle in [
        '<link rel="canonical" href="https://www.shenouda.nl/atlas/">',
        "Free Alternative Atlas: find a better replacement",
        "decision-support atlas",
        'id="heroSearch"', 'id="heroSearchForm"', 'id="explore"', 'id="toolGrid"', 'id="categoryGrid"',
        'id="featuredPaths"', 'id="compareTray"', 'id="savingsForm"', 'id="savingsSummary"', 'id="productModal"',
        'id="collections-curated"', 'id="curatedCollections"', 'id="guides"', 'id="buyingGuides"', 'id="verificationSummary"',
        "Sourced migration guides", "Incoming switches", "linksChecked", "VERIFICATION",
        "G-DYDFW7EL6L", "Also published on shenouda.nl", "All 213 projects",
    ]:
        check(needle in index, "index.html contains " + needle)
    check("@@STYLES@@" not in index and "@@SCRIPT@@" not in index, "no template placeholders left")
    ld = re.search(r'<script type="application/ld\+json">(.*?)</script>', index, re.S)
    check(bool(ld) and "Free Alternative Atlas" in ld.group(1), "JSON-LD block present")
    check("\u2014" not in index and "\u2013" not in index, "no em/en dash characters in index.html")
    for required in ["docs/VERIFICATION-2026-12-30.md", "docs/REFRESH-CHECKLIST.md"]:
        check((ROOT / required).exists(), required + " exists")

    node = os.environ.get("NODE_BIN") or shutil.which("node")
    check(bool(node), "node executable available for data checks")
    if node:
        proc = subprocess.run([node, str(ROOT / "scripts" / "check_data.js")], cwd=str(ROOT),
                              capture_output=True, text=True, timeout=120)
        print(proc.stdout.strip())
        if proc.stderr.strip():
            print(proc.stderr.strip()[-800:])
        check(proc.returncode == 0, "scripts/check_data.js exits 0")

    print("ERRORS:", len(errors))
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
