// QuickJS 7cef0c6. Both handlers for one element share the already-called flag.
class CustomPromise extends Promise {
  static resolve(value) { return value; }
}

CustomPromise.allSettled([
  { then(resolve, reject) { resolve(42); reject("late"); } },
  { then(resolve, reject) { reject("first"); resolve(0); } },
]).then(results => {
  const [a, b] = results;
  if (a.status !== "fulfilled" || a.value !== 42 || b.status !== "rejected" || b.reason !== "first") {
    throw new Error("Expected first callbacks to win, got " + JSON.stringify(results));
  }
  console.log("PASS promise-all-settled");
});
