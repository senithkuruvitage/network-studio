const fs = require("node:fs"),
  vm = require("node:vm"),
  assert = require("node:assert/strict");
const ctx = vm.createContext({});
for (const file of ["trace", "decode", "health", "operations"])
  vm.runInContext(fs.readFileSync("web/" + file + ".js", "utf8"), ctx);
const rows = ctx.parsePcap(
  Uint8Array.from(fs.readFileSync("web/showcase.bin")).buffer,
);
const m = ctx.measure(rows, 0.72, 1);
assert.equal(m.values.rtt, 40);
assert.equal(Math.round(m.values.dns), 40);
assert.equal(m.values.lease, 120);
assert.ok(Math.abs(m.values.bandwidth - 2148 * 8 / 720) < 1e-8);
assert.equal(m.completion, 100);
assert.equal(m.evidence.repeat[0].id, 8);
assert.equal(rows[1].app["Hello interval (s)"], 10);
assert.equal(ctx.measure([], 0, 0).values.load, null);
assert.equal(ctx.measure(rows.slice(0, 13), 0.6, 0).values.dns, null);
assert.equal(ctx.prefix9("2001:db8::1"), "2001:db8:0:0::/64");
console.log("Health and protocol checks passed");
