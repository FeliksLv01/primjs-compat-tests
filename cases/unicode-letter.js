// U+30EDE (𰻞) is a CJK ideograph in Unicode Extension G.
for (const char of ["面", "𰻞"]) {
  for (const category of [/^\p{L}$/u, /^\p{Lo}$/u]) {
    if (!category.test(char)) {
      throw new Error(category + " did not recognize " + char);
    }
  }
}
console.log("PASS unicode-letter");
