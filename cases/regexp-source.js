// QuickJS 4bae74b. A regexp's source must be safe to use in a literal.
for (const char of ["\n", "\r", "\u2028", "\u2029"]) {
  for (const pattern of [char, "\\" + char]) {
    const source = new RegExp(pattern).source;
    if (/[\n\r\u2028\u2029]/.test(source) || !new RegExp(source).test(char)) {
      throw new Error("RegExp.source did not escape U+" + char.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0"));
    }
  }
}
console.log("PASS regexp-source");
