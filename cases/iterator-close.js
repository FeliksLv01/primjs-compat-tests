// QuickJS 585a4ab and 3ec3803. IteratorStep failures do not trigger IteratorClose.
const failures = [];
for (const [label, consume] of [
  ["array spread", x => [...x]],
  ["call spread", x => Math.min(...x)],
  ["Object.fromEntries", x => Object.fromEntries(x)],
  ["AggregateError", x => new AggregateError(x)],
]) {
  const marker = new Error("next failed");
  let closed = 0;
  const iterable = {
    [Symbol.iterator]() { return this; },
    next() { throw marker; },
    return() { closed++; return {}; },
  };
  let received;
  try {
    consume(iterable);
  } catch (error) {
    received = error;
  }
  if (received !== marker) failures.push(label + " lost the original exception");
  if (closed !== 0) failures.push(label + " called return() " + closed + " time(s)");
}
if (failures.length) throw new Error(failures.join("\n"));
console.log("PASS iterator-close");
