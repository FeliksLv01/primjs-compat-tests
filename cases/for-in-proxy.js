// QuickJS df3781d. A Proxy can report enumerable keys absent from its target.
const proxy = new Proxy({}, {
  ownKeys() { return ["virtual"]; },
  getOwnPropertyDescriptor() { return { configurable: true, enumerable: true }; },
});
const keys = [];
for (const key in proxy) keys.push(key);
if (keys.join() !== "virtual") {
  throw new Error("Expected virtual key, got " + JSON.stringify(keys));
}
console.log("PASS for-in-proxy");
