const fs = require("node:fs"),
  assert = require("node:assert/strict"),
  vm = require("node:vm");
const ctx = vm.createContext({});
vm.runInContext(fs.readFileSync("web/trace.js", "utf8"), ctx);
const buf = Uint8Array.from(fs.readFileSync("web/sample.bin")).buffer;
const rules = require("../protocols.json");
const rows = ctx.parsePcap(buf);
assert.equal(rows.length, 184);
for (const r of rows) ctx.classify(r, rules);
for (const [label, n] of Object.entries({ RDP: 24, EIGRP: 11, OSPF: 13 }))
  assert.equal(rows.filter((r) => r.label === label).length, n);
assert.throws(() => ctx.parsePcap(buf.slice(0, -1)));
ctx.classify(rows[0], []);
assert.equal(rows[0].label, "TCP");
const r = ctx.liveRows(
  "1\tTCP\t192.0.2.1\t192.0.2.2\t60\t6\t3389\t50000\t\t\t0.02\t0x02",
)[0];
ctx.classify(r, rules);
assert.equal(r.label, "RDP");
console.log("Trace checks passed");
vm.runInContext(fs.readFileSync("web/analysis.js","utf8"),ctx);
for(const link of [0,1,12,101,108,113,229,276]){
 const offset=({0:4,1:14,108:4,113:16,276:20})[link]||0
 const b=Buffer.alloc(40+offset+48)
 b.writeUInt32LE(0xa1b23c4d,0);b.writeUInt32LE(link,20);b.writeUInt32LE(offset+48,32);b.writeUInt32LE(offset+48,36)
 if([1,113,276].includes(link))b.writeUInt16BE(0x86dd,40+(link===276?0:offset-2))
 const h=40+offset;b[h]=96;b[h+6]=17;b[h+23]=1;b[h+39]=1;b.writeUInt16BE(53,h+42)
 const row=ctx.parsePcap(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))[0]
 assert.equal(row.src,"::1");assert.equal(row.dst,"::1");assert(ctx.matches(row,"ip=6 port=53"))
}
console.log("IPv6 checks passed")

// Both byte orders, single-interface enhanced packets and malformed trailers.
for (const le of [true,false]) {
  const file = new ArrayBuffer(120);
  const view = new DataView(file);
  const set = (offset,value) => view.setUint32(offset,value,le);
  set(0,0x0a0d0d0a);set(4,28);set(8,0x1a2b3c4d);
  view.setUint16(12,1,le);
  set(16,0xffffffff);set(20,0xffffffff);set(24,28);
  set(28,1);set(32,20);view.setUint16(36,1,le);set(40,256);set(44,20);
  for (const offset of [48,84]) {
    set(offset,6);set(offset+4,36);set(offset+16,offset===48?10:1500010);
    set(offset+20,4);set(offset+24,100);set(offset+32,36);
  }
  const result = ctx.parsePcap(ctx.classicTrace(file));
  assert.equal(result.length,2);
  assert.equal(+result[1].time,1.5);
  assert.equal(result[0].len,100);
  set(116,20);
  assert.throws(()=>ctx.classicTrace(file));
}
