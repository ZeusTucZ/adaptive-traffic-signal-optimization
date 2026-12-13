// Run with node tests/replay.cjs from the project root.
const fs = require("node:fs");
const vm = require("node:vm");
const src = ["plans", "replay"]
  .map((file) => fs.readFileSync("docs/" + file + ".js", "utf8"))
  .join("\n");
vm.runInNewContext(
  src +
    "\nfor(const w of Object.values(DATA)) for(const m of Object.keys(w.runs)) replay(w,m);",
);
console.log("All browser replays match Python benchmarks.");
