// QuickJS 53d79c2. setYear must read the date before converting its argument.
const date = new Date(2020, 1, 3, 12);
date.setYear({
  valueOf() {
    date.setMonth(5);
    return 2024;
  },
});
if (date.getFullYear() !== 2024 || date.getMonth() !== 1) {
  throw new Error("Expected February 2024, got " + date);
}
console.log("PASS date-set-year");
