#!/usr/bin/env python3
"""Check owned URLs, source URLs and product websites/docs for Free Alternative Atlas.

Hard-dead responses (404/410/451) fail the run. Bot protection, rate limits,
timeouts and server errors are reported as blocked/unverified, never dead.
"""
from __future__ import annotations

import argparse
import concurrent.futures
import json
import re
import socket
import ssl
import subprocess
import sys
import time
import urllib.error
import urllib.request
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36"
DEAD = {404, 410, 451}
BLOCKED = {401, 402, 403, 406, 418, 429, 999}


def load_data():
    node = __import__("os").environ.get("NODE_BIN") or __import__("shutil").which("node")
    if not node:
        raise SystemExit("node is required to parse src/data.js")
    js = ("const fs=require('fs'),vm=require('vm');const ctx={};vm.createContext(ctx);"
          "vm.runInContext(fs.readFileSync(process.argv[1],'utf8')+';this.__d={SOURCES,PRODUCTS,ALTERNATIVES};',ctx);"
          "process.stdout.write(JSON.stringify(ctx.__d));")
    r = subprocess.run([node, "-e", js, str(ROOT / "src" / "data.js")], capture_output=True, text=True, check=True)
    return json.loads(r.stdout)


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "text/html,application/json;q=0.9,*/*;q=0.8"})
    try:
        with urllib.request.urlopen(req, timeout=25, context=ssl.create_default_context()) as r:
            status = r.status; final = r.geturl()
            try: r.read(512)
            except Exception: pass
        return status, final, None
    except urllib.error.HTTPError as e:
        return e.code, (e.geturl() if hasattr(e, "geturl") else url), None
    except (urllib.error.URLError, socket.timeout, TimeoutError, ssl.SSLError, OSError) as e:
        return None, url, type(e).__name__ + ": " + str(e)[:160]
    except Exception as e:
        return None, url, type(e).__name__ + ": " + str(e)[:160]


def classify(status, err):
    if err or status is None: return "unverified"
    if 200 <= status < 300: return "ok"
    if status in DEAD: return "dead"
    if status in BLOCKED: return "blocked"
    return "unverified"


def check(item):
    kind, url = item
    status, final, err = fetch(url)
    if err or status in (429, 503):
        time.sleep(1.5)
        status, final, err = fetch(url)
    return {"kind": kind, "url": url, "status": status, "final": final, "error": err, "state": classify(status, err)}


def collect():
    data = load_data()
    template = (ROOT / "src" / "index.template.html").read_text(encoding="utf-8")
    owned = set(re.findall(r"https://(?:www\.)?shenouda\.nl[^\s\"'<>)]*", template))
    owned |= {"https://www.shenouda.nl/atlas/", "https://www.shenouda.nl/free-alternative-atlas/", "https://github.com/joe-shenouda/free-alternative-atlas", "https://joe-shenouda.github.io/free-alternative-atlas/"}
    items = [("owned", u.rstrip(".,;")) for u in sorted(owned) if u]
    items += [("source", s["url"]) for s in data["SOURCES"] if s.get("url")]
    prod_urls = sorted({u for p in data["PRODUCTS"] for u in (p.get("website"), p.get("docs")) if u})
    items += [("product", u) for u in prod_urls]
    return items


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--output", default="link-report.json")
    ap.add_argument("--workers", type=int, default=10)
    args = ap.parse_args()
    items = collect()
    c0 = Counter(k for k, _ in items)
    print("checking %d URLs (owned=%d source=%d product=%d)" % (len(items), c0.get("owned", 0), c0.get("source", 0), c0.get("product", 0)))
    with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as ex:
        results = list(ex.map(check, items))
    results.sort(key=lambda r: (r["kind"], r["url"]))
    summary = Counter((r["kind"], r["state"]) for r in results)
    report = {"generated_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "counts": {"%s_%s" % k: v for k, v in sorted(summary.items())}, "results": results}
    Path(args.output).write_text(json.dumps(report, indent=1), encoding="utf-8")
    print("SUMMARY", dict(sorted(summary.items())))
    dead = [r for r in results if r["state"] == "dead"]
    for r in dead: print("  DEAD [%s] %s HTTP %s" % (r["kind"], r["url"], r["status"]))
    print("dead=%d report=%s" % (len(dead), args.output))
    return 1 if dead else 0


if __name__ == "__main__":
    sys.exit(main())
