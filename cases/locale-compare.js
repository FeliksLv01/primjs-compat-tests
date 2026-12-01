const failures = [];
function check(label, actual, expected) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    failures.push(label + " expected " + JSON.stringify(expected) + ", got " + JSON.stringify(actual));
  }
}

for (const [composed, decomposed] of [
  ["Café", "Cafe\u0301"],
  ["각", "\u1100\u1161\u11a8"],
]) {
  check(composed, composed.localeCompare(decomposed), 0);
}

if (failures.length) throw new Error(failures.join("\n"));
console.log("PASS locale-compare");
