"""Compare the same scripts, each in a fresh process, using QuickJS as reference."""

import argparse
import json
from pathlib import Path
import subprocess
import sys

OUT = Path("out")
QUICKJS = Path("vendor/quickjs")
UPSTREAM = ["closure", "language", "builtin", "loop", "bigint"]


def run(command, path, marker):
    try:
        proc = subprocess.run(
            [*command, str(path)], stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
            text=True, errors="replace", timeout=10,
        )
    except subprocess.TimeoutExpired:
        return {"status": "TIMEOUT"}
    output = proc.stdout.strip()
    if proc.returncode:
        status = "FAIL" if proc.returncode == 1 else "ERROR"
    elif marker and (output.splitlines().count(marker) != 1 or "Test262:AsyncTestFailure:" in output):
        status = "INCOMPLETE"
    else:
        status = "PASS"
    return {"status": status, "exit": proc.returncode, "output": output}


def scripts(paths):
    if not paths:
        paths = sorted(Path("cases").glob("*.js"))
        paths += [QUICKJS / "tests" / f"test_{name}.js" for name in UPSTREAM]
    for path in paths:
        if not path.is_file():
            sys.exit(f"Missing test: {path}")
        marker = f"PASS {path.stem}" if path.parent.resolve() == Path("cases").resolve() else None
        yield path, marker


def revision(path):
    return subprocess.check_output(["git", "-C", path, "rev-parse", "HEAD"], text=True).strip()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("paths", type=Path, nargs="*")
    parser.add_argument("--strict", action="store_true", help="exit 1 on any failing test")
    parser.add_argument("--test262", action="store_true", help="run the focused Test262 subset")
    args = parser.parse_args()
    report = {"quickjs": revision(QUICKJS), "primjs": revision("vendor/primjs")}
    if args.test262:
        if args.paths:
            parser.error("do not combine --test262 and paths")
        from test262 import prepare
        report["test262"], tests, report["skipped"] = prepare()
        print(f"Test262 {report['test262']} ({len(report['skipped'])} files skipped)")
        destination = OUT / "test262.json"
    else:
        tests = scripts(args.paths)
        destination = OUT / ("selection.json" if args.paths else "compare.json")

    rows = []
    print("QuickJS     PrimJS      Script")
    for path, marker in tests:
        command = [QUICKJS / "qjs", "--script"]
        prim_command = [OUT / "primjs"]
        # Synchronous Test262 tests can intentionally leave rejected promises
        # unobserved (e.g. allSettled iterator tests). Only their assertions count.
        if args.test262 and not marker:
            command.append("--no-unhandled-rejection")
            prim_command.append("--no-unhandled-rejection")
        if not args.test262 and path.resolve() == (QUICKJS / "tests/test_builtin.js").resolve():
            command.append("--std")
        ref = run(command, path, marker)
        prim = run(prim_command, path, marker)
        rows.append({"path": str(path), "quickjs": ref, "primjs": prim})
        if not args.test262 or ref["status"] != "PASS" or prim["status"] != "PASS":
            print(f"{ref['status']:<12}{prim['status']:<12}{path}")
        if not args.test262:
            for engine, result in (("QuickJS", ref), ("PrimJS", prim)):
                if result["status"] != "PASS" and result.get("output"):
                    print(f"  {engine}: {result['output'].splitlines()[0]}")

    if not rows:
        sys.exit("No tests found")
    report["results"] = rows
    destination.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
    total = len(rows)
    for key in ("quickjs", "primjs"):
        passed = sum(row[key]["status"] == "PASS" for row in rows)
        print(f"{key} {report[key][:7]}: {passed}/{total} passed")
    gaps = sum(row["quickjs"]["status"] == "PASS" and row["primjs"]["status"] != "PASS" for row in rows)
    print(f"QuickJS passed / PrimJS did not: {gaps}. Report: {destination}")
    if any(r["quickjs"]["status"] != "PASS" or r["primjs"]["status"] in ("ERROR", "TIMEOUT") for r in rows):
        return 2
    return int(args.strict and gaps > 0)


if __name__ == "__main__":
    sys.exit(main())
