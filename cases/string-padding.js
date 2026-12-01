const failures = [];
function check(label, actual, expected) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    failures.push(label + " expected " + JSON.stringify(expected) + ", got " + JSON.stringify(actual));
  }
}

for (const method of ["padStart", "padEnd"]) {
  const targetLength = 2 ** 30;
  const marker = new Error("filler conversion failed");
  for (const kind of ["empty string", "object returning empty string", "throwing object"]) {
    let calls = 0;
    const filler = kind === "empty string" ? "" : {
      toString() {
        calls++;
        if (kind === "throwing object") throw marker;
        return "";
      },
    };
    let result;
    try {
      result = "x"[method](targetLength, filler);
    } catch (error) {
      result = error === marker ? "original exception" : error.name;
    }
    check(method + " " + kind, result, kind === "throwing object" ? "original exception" : "x");
    check(method + " " + kind + " conversion calls", calls, kind === "empty string" ? 0 : 1);
  }
}

if (failures.length) throw new Error(failures.join("\n"));
console.log("PASS string-padding");
