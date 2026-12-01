const failures = [];
function check(label, actual, expected) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    failures.push(label + " expected " + JSON.stringify(expected) + ", got " + JSON.stringify(actual));
  }
}

const text = "ticket-12 ticket-34";
const matches = re => Array.from(text.matchAll(re), match => match[0]);
check("global regexp", matches(/ticket-\d+/g), ["ticket-12", "ticket-34"]);

let result;
try {
  result = matches(/ticket-\d+/);
} catch (error) {
  result = error.name;
}
check("non-global regexp", result, "TypeError");

if (failures.length) throw new Error(failures.join("\n"));
console.log("PASS match-all-global");
