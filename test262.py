"""Prepare a shared subset of the Test262 revision pinned by QuickJS."""

from pathlib import Path
import re
import subprocess
import tarfile

DIRECTORIES = {
    "annexB/built-ins/Date/prototype/setYear",
    "built-ins/AggregateError",
    "built-ins/Array/from",
    "built-ins/Object/fromEntries",
    "built-ins/Promise/allSettled",
    "built-ins/RegExp/prototype/source",
    "built-ins/String/prototype/localeCompare",
    "built-ins/String/prototype/matchAll",
    "built-ins/String/prototype/padEnd",
    "built-ins/String/prototype/padStart",
    "built-ins/TypedArray/from",
    "built-ins/TypedArray/prototype/set",
    "built-ins/TypedArray/prototype/set/BigInt",
}


def sources(revision):
    archive = Path(f"out/test262-{revision}.tar.gz")
    if not archive.exists():
        url = f"https://codeload.github.com/tc39/test262/tar.gz/{revision}"
        tmp = archive.with_suffix(".part")
        subprocess.run(["curl", "-fsSL", "--retry", "2", url, "-o", tmp], check=True)
        tmp.replace(archive)
    harness, tests = {}, {}
    with tarfile.open(archive, "r|gz") as tar:
        for member in tar:
            if not member.isfile() or not member.name.endswith(".js"):
                continue
            path = Path(member.name)
            if path.parts[1] == "harness":
                harness[path.name] = tar.extractfile(member).read()
            elif path.parts[1] == "test":
                name = Path(*path.parts[2:])
                if str(name.parent) in DIRECTORIES:
                    tests[name] = tar.extractfile(member).read()
    missing = DIRECTORIES - {str(name.parent) for name in tests}
    if missing:
        raise ValueError(f"Missing Test262 directories: {missing}")
    return harness, tests


def field(metadata, key):
    # The selected directories only use single-line lists. Fail on schema changes.
    match = re.search(rf"^{key}:(.*)$", metadata, re.M)
    if not match:
        return []
    value = match[1].strip()
    if not (value.startswith("[") and value.endswith("]")):
        raise ValueError(f"Unsupported {key}: {value}")
    return [item.strip() for item in value[1:-1].split(",") if item.strip()]


def prepare():
    makefile = Path("vendor/quickjs/Makefile").read_text()
    revision = re.search(r"^TEST262_COMMIT\?=([0-9a-f]{40})$", makefile, re.M)[1]
    harness, tests = sources(revision)
    scripts, skipped = [], []
    for name, body in sorted(tests.items()):
        metadata = body.split(b"/*---", 1)[1].split(b"---*/", 1)[0].decode()
        flags = set(field(metadata, "flags"))
        includes = field(metadata, "includes")
        if b"$262" in body or "detachArrayBuffer.js" in includes:
            skipped.append(str(name))
            continue
        if flags - {"async", "noStrict", "onlyStrict"} or re.search("^negative:", metadata, re.M):
            raise ValueError(f"Unsupported Test262 mode: {name}")
        helpers = ["assert.js", "sta.js", *includes]
        marker = None
        if "async" in flags:
            helpers.append("doneprintHandle.js")
            marker = "Test262:AsyncTestComplete"
        source = b"\n".join(harness[h] for h in helpers) + b"\n" + body
        for mode in ("default", "strict"):
            if mode == "default" and "onlyStrict" in flags:
                continue
            if mode == "strict" and "noStrict" in flags:
                continue
            path = Path("out/test262") / mode / name
            path.parent.mkdir(parents=True, exist_ok=True)
            prefix = b'"use strict";\n' if mode == "strict" else b""
            path.write_bytes(prefix + source)
            scripts.append((path, marker))
    return revision, scripts, skipped
