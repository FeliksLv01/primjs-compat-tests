import { kebabCase } from "change-case";

for (const [input, expected] of [
  ["重庆 火锅", "重庆-火锅"],
  ["西安 𰻞𰻞面", "西安-𰻞𰻞面"],
]) {
  const actual = kebabCase(input);
  if (actual !== expected) {
    throw new Error(input + ": expected " + expected + ", got " + actual);
  }
}
console.log("PASS change-case/kebabCase");
