// QuickJS 05ea3cc. Engines may have different size limits. A valid positive
// integer must either compare greater than 1 or report the conversion failure.
const digits = "9".repeat(400000);
let greater;
try {
  greater = digits > 1n;
} catch (error) {
  if (!(error instanceof RangeError)) throw error;
}
if (greater === false) throw new Error("Large positive integer compared as <= 1 or unordered");
if ("abc" > 1n) throw new Error("Invalid integer compared as greater than 1");
console.log("PASS bigint-string-compare");
