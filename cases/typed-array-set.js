// QuickJS 8509f00. Even an empty source must have the right content type.
for (const [Target, Source] of [[Uint8Array, BigInt64Array], [BigInt64Array, Uint8Array]]) {
  const target = new Target(0);
  target.set(new Target(0));
  try {
    target.set(new Source(0));
  } catch (error) {
    if (error instanceof TypeError) continue;
    throw error;
  }
  throw new Error(Target.name + ".set accepted an empty " + Source.name);
}
console.log("PASS typed-array-set");
