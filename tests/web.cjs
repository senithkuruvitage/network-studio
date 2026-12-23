const fs = require("fs"),
  vm = require("vm"),
  assert = require("assert/strict");
const ctx = vm.createContext({});
for (const f of ["trace", "decode", "analysis"])
  vm.runInContext(fs.readFileSync("web/" + f + ".js", "utf8"), ctx);
const data = Uint8Array.from(fs.readFileSync("tests/Web-Lab.pcap"));
const rows = ctx.parsePcap(data.buffer);
for (const r of rows) {
  ctx.classify(r, []);
  console.log(
    r.id,
    r.label,
    r.app.Handshake || r.app.HTTP || r.app["Record type"],
  );
  for (let i = 0; i <= r.bytes.length; i++) {
    const partial = { ...r, bytes: r.bytes.slice(0, i), end: i, web: null };
    ctx.decodeFrame(partial);
  }
}
assert.equal(rows[0].app.Target, "/welcome");
assert.equal(rows[0].app.Host, "127.0.0.1:43661");
assert.equal(rows[1].app.Status, "200 OK");
assert.equal(rows[2].app.Handshake, "ClientHello");
assert.match(rows[2].app["Offered versions"], /TLS 1.3/);
assert.equal(rows[3].app["Selected version"], "TLS 1.3");
assert(rows.slice(2).every((r) => r.label === "TLS"));
assert(ctx.matches(rows[0], "proto=tcp port=43661"));
assert(ctx.matches(rows[1], "proto=http"));
assert(ctx.matches(rows[3], "proto=tls"));
for (const s of [
  "GET /foo",
  "HELLO",
  "HTTP/1.1 nope\r\n",
  "GET /x HTTP/1.1\r",
  "\x16\x03\x03\xff\xff",
])
  assert.equal(
    ctx.webRecord({ bytes: Buffer.from(s, "latin1") }, 0, s.length),
    false,
  );
