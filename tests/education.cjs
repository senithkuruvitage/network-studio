const vm = require("node:vm"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
const ctx = vm.createContext({ document: { addEventListener() {} } });
for (const name of ["analysis", "trace", "decode", "education"])
  vm.runInContext(fs.readFileSync("web/" + name + ".js", "utf8"), ctx);
const r = ctx.parsePcap(
  Uint8Array.from(fs.readFileSync("web/showcase.bin")).buffer,
);
assert.equal(r[15].app["Offered IP"], "192.0.2.25");
assert.equal(r[17].app["Lease seconds"], 3600);
assert.match(ctx.teachingText(r[3])[0], /1\/3/);
function part(seq, data) {
  return {
    seq,
    payloadStart: 0,
    bytes: Buffer.from(data),
    payload: data.length,
  };
}
assert.equal(
  ctx.assemble([part(5, "there"), part(0, "hello"), part(0, "hello")]).text,
  "hellothere",
);
assert.match(ctx.assemble([part(1, "a"), part(5, "b")]).text, /gap 3/);
assert.match(ctx.assemble([part(1, "x"), part(1, "y")]).text, /conflict/);
assert.equal(ctx.assemble([part(4294967295, "x"), part(0, "y")]).text, "xy");
for (const [transport, sport, label] of [
  ["TCP", 21, "FTP"],
  ["UDP", 5353, "mDNS"],
]) {
  const row = { transport, sport };
  ctx.classify(row, require("../protocols.json"));
  assert.equal(row.label, label);
}
console.log("Teaching, rules, DHCP and stream checks passed");
