// QuickJS 0c8fecab. Before "(", static is the instance method's name.
class Example {
  static() { return "instance"; }
  static create() { return new Example(); }
}
if (Example.create().static() !== "instance") throw new Error("Missing instance method named static");
console.log("PASS class-static-name");
