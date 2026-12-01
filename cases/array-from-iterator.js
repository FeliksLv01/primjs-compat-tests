const failures = [];
function check(label, actual, expected) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    failures.push(label + " expected " + JSON.stringify(expected) + ", got " + JSON.stringify(actual));
  }
}

for (const C of [Array, Uint8Array]) {
  const label = C.name + ".from";
  const arrayLike = { 0: 42, length: 1, [Symbol.iterator]: null };
  let result;
  try {
    result = [...C.from(arrayLike)];
  } catch (error) {
    result = error.name;
  }
  check(label + " null iterator", result, [42]);

  let reads = 0;
  const iterable = {
    get [Symbol.iterator]() {
      const value = ++reads;
      return function* () { yield value; };
    },
  };
  check(label + " yielded values", [...C.from(iterable)], [1]);
  check(label + " iterator getter calls", reads, 1);

  const marker = new Error("next failed");
  let closed = 0;
  const broken = {
    [Symbol.iterator]() { return this; },
    next() { throw marker; },
    return() { closed++; return {}; },
  };
  let received;
  try {
    C.from(broken);
  } catch (error) {
    received = error;
  }
  check(label + " propagates next error", received === marker, true);
  check(label + " return calls after next throws", closed, 0);
}

if (failures.length) throw new Error(failures.join("\n"));
console.log("PASS array-from-iterator");
