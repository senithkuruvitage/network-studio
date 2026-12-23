const fs = require("node:fs"),
  vm = require("node:vm"),
  assert = require("node:assert/strict");
const ctx = vm.createContext({});
for (const file of ["decode", "trace"])
  vm.runInContext(fs.readFileSync("web/" + file + ".js", "utf8"), ctx);
const data = Uint8Array.from(fs.readFileSync("web/showcase.bin"));
const r = ctx.parsePcap(data.buffer);
assert.equal(r.length, 19);
assert.equal(r[0].app.EIGRP, "Hello");
assert.equal(r[0].app["Autonomous system"], 100);
assert.equal(r[1].app["Packet type"], "Hello");
assert.equal(r[2].info["Sender MAC"], "02:00:00:00:00:01");
assert.equal(r[4].info["Estimated SYN RTT"], "40.00 ms");
assert.equal(r[5].info.Handshake, "Three-way handshake observed");
assert.equal(r[6].app.Protocols, "TLS, HYBRID");
assert.equal(r[7].info.Analysis, "Possible retransmission");
assert.equal(r[8].app.Negotiation, "Selected");
assert.equal(r[9].app["OPEN ASN (16-bit)"], 64512);
assert.equal(r[11].info["Echo response time"], "40.00 ms");
assert.equal(r[12].app.Question, "demo.example");
assert.equal(r[13].app["First answer"], "198.51.100.1");
assert.equal(
  r
    .slice(14, 18)
    .map((x) => x.app.DHCP)
    .join(","),
  "Discover,Offer,Request,ACK",
);
assert.equal(r[18].ext[0], 0);
assert.equal(r[18].info.Type, "Neighbor solicitation");
for (const frame of r) {
  for (let n = 0; n < frame.bytes.length; n++) {
    const buf = new Uint8Array(40 + n);
    buf.set(data.slice(0, 24));
    buf.set(frame.bytes.slice(0, n), 40);
    const dv = new DataView(buf.buffer);
    dv.setUint32(32, n, true);
    dv.setUint32(36, frame.len, true);
    ctx.parsePcap(buf.buffer);
  }
}
console.log("Protocol showcase and truncated frames passed");
