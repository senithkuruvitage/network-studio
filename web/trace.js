function parsePcap(buf) {
  const v = new DataView(buf),
    magic = v.getUint32(0, true),
    le = [0xa1b2c3d4, 0xa1b23c4d].includes(magic);
  const u = (i) => v.getUint32(i, le);
  const link = u(20) & 65535;
  if (
    ![0xa1b2c3d4, 0xa1b23c4d].includes(u(0)) ||
    ![0, 1, 12, 101, 108, 113, 228, 229, 276].includes(link)
  )
    throw Error(
      "Choose a supported classic PCAP. Convert PCAPNG in Wireshark first.",
    );
  const rows = [],
    scale = u(0) === 0xa1b2c3d4 ? 1e6 : 1e9;
  let p = 24,
    base;
  while (p < buf.byteLength) {
    if (rows.length >= 5000)
      throw Error("Please use a file with at most 5,000 frames.");
    let size = u(p + 8),
      time = u(p) + u(p + 4) / scale;
    base ??= time;
    if (size > buf.byteLength - p - 16) throw Error("Incomplete PCAP frame");
    const bytes = new Uint8Array(buf, p + 16, size),
      word = (i) => bytes[i] * 256 + bytes[i + 1],
      ip = (i) => bytes.slice(i, i + 4).join(".");
    let row = {
      id: rows.length + 1,
      time: (time - base).toFixed(4),
      len: u(p + 12),
      src: "—",
      dst: "—",
      transport: "Other",
      bytes,
    };
    let h = 14,
      type = word(12);
    if ([12, 101, 228, 229].includes(link)) {
      h = 0;
      type = bytes[0] >> 4 === 6 ? 0x86dd : 2048;
    }
    if (link === 0 || link === 108) {
      h = 4;
      type = bytes[4] >> 4 === 6 ? 0x86dd : 2048;
    }
    if (link === 113) {
      h = 16;
      type = word(14);
    }
    if (link === 276) {
      h = 20;
      type = word(0);
    }
    if (type === 33024) {
      h += 4;
      type = word(h - 2);
    }
    row.link = link;
    row.net = h;
    row.etherType = type;
    row.ext = [];
    if (type === 2054 && size >= h + 28) {
      row.transport = "ARP";
      row.src = ip(h + 14);
      row.dst = ip(h + 24);
    }
    if (type === 2048 && size >= h + 20 && bytes[h] >> 4 === 4) {
      const proto = bytes[h + 9],
        off = h + (bytes[h] & 15) * 4;
      row.off = off;
      row.frag = !!(word(h + 6) & 8191);
      row.end = Math.min(size, h + word(h + 2));
      Object.assign(row, {
        version: 4,
        src: ip(h + 12),
        dst: ip(h + 16),
        proto,
        ttl: bytes[h + 8],
        transport: { 6: "TCP", 17: "UDP" }[proto] || "IP " + proto,
      });
      if (
        [6, 17].includes(proto) &&
        off >= h + 20 &&
        size >= off + 4 &&
        !(word(h + 6) & 8191)
      ) {
        row.sport = word(off);
        row.dport = word(off + 2);
        if (proto === 6 && size >= off + 14)
          row.flags = "0x" + bytes[off + 13].toString(16);
      }
    }
    if (type === 0x86dd && size >= h + 40 && bytes[h] >> 4 === 6) {
      const addr = (i) => {
        let parts = Array.from({ length: 8 }, (_, n) =>
          word(i + 2 * n).toString(16),
        );
        let best = -1,
          len = 1;
        for (let a = 0; a < 8; a++) {
          let z = a;
          while (z < 8 && parts[z] === "0") z++;
          if (z - a > len) {
            best = a;
            len = z - a;
          }
        }
        return best < 0
          ? parts.join(":")
          : parts.slice(0, best).join(":") +
              "::" +
              parts.slice(best + len).join(":");
      };
      let next = bytes[h + 6],
        off = h + 40,
        fragment = false;
      for (
        let j = 0;
        j < 8 && [0, 43, 44, 51, 60].includes(next) && off + 8 <= size;
        j++
      ) {
        row.ext.push(next);
        let length =
          next === 44
            ? 8
            : next === 51
              ? (bytes[off + 1] + 2) * 4
              : (bytes[off + 1] + 1) * 8;
        if (next === 44 && word(off + 2) & 0xfff8) fragment = true;
        next = bytes[off];
        off += length;
        if (fragment) break;
      }
      row.off = off;
      row.frag = fragment;
      row.end = Math.min(size, h + 40 + word(h + 4));
      Object.assign(row, {
        version: 6,
        src: addr(h + 8),
        dst: addr(h + 24),
        proto: next,
        ttl: bytes[h + 7],
        transport: { 6: "TCP", 17: "UDP", 58: "ICMPv6" }[next] || "IP " + next,
      });
      if (!fragment && off + 4 <= size && [6, 17].includes(next)) {
        row.sport = word(off);
        row.dport = word(off + 2);
        if (next === 6 && off + 14 <= size)
          row.flags = "0x" + bytes[off + 13].toString(16);
      }
    }
    rows.push(row);
    p += 16 + size;
  }
  if (!rows.length) throw Error("No frames in file");
  if (typeof decodeSession === "function") decodeSession(rows);
  return rows;
}
function liveRows(tsv) {
  return tsv
    ? tsv.split("\n").map((line) => {
        const [id, decoded, src, dst, len, proto, ts, td, us, ud, t, flags] =
          line.trimEnd().split("\t");
        return {
          id: +id,
          decoded,
          src,
          dst,
          len: +len,
          proto: proto ? +proto : undefined,
          sport: +(ts || us) || undefined,
          dport: +(td || ud) || undefined,
          transport: ts ? "TCP" : us ? "UDP" : proto ? "IP " + proto : decoded,
          time: (+t).toFixed(4),
          flags,
        };
      })
    : [];
}
function classify(r, rules) {
  const match =
    rules.find((x) => x.Kind === "IP" && x.Number === r.proto) ||
    rules.find(
      (x) =>
        (x.Kind === r.transport ||
          (x.Kind === "BOTH" && ["TCP", "UDP"].includes(r.transport))) &&
        [r.dport, r.sport].includes(x.Number),
    );
  if (r.web && match?.Kind !== "IP") {
    r.label = r.web;
    r.basis =
      r.web === "HTTP"
        ? "HTTP/1.x start line"
        : "TLS record header · first record";
    return;
  }
  r.label = match?.Name || r.transport;
  r.basis = match
    ? match.Kind === "IP"
      ? "IP protocol number"
      : "Port match · application unconfirmed"
    : "Transport or frame type";
}

// Convert one PCAPNG section with one interface and Enhanced Packet Blocks.
// Retain the original file for export. Only the analysis buffer is normalized.
function classicTrace(buf) {
  if (buf.byteLength < 24) throw Error("Incomplete capture header.");
  const input = new DataView(buf);
  if (input.getUint32(0) !== 0x0a0d0d0a) return buf;
  const out = new ArrayBuffer(buf.byteLength + 24),
    view = new DataView(out);
  const le = input.getUint32(8, true) === 0x1a2b3c4d;
  const read = (i) => input.getUint32(i, le);
  const put = (i, n) => view.setUint32(i, n, true);
  const check = (ok) => {
    if (!ok)
      throw Error(
        "Expected a single-interface PCAPNG with enhanced packets. Try a classic PCAP export.",
      );
  };
  check(read(8) === 0x1a2b3c4d);
  put(0, 0xa1b2c3d4);
  put(4, 0x40002);
  let pos = 24,
    have = false,
    scale = 1e6,
    count = 0;
  for (let i = 0; i < buf.byteLength;) {
    check(i + 12 <= buf.byteLength);
    const type = read(i),
      size = read(i + 4),
      end = i + size - 4;
    check(
      size >= 12 &&
        size % 4 === 0 &&
        end + 4 <= buf.byteLength &&
        read(end) === size,
    );
    if (type === 0x0a0d0d0a)
      check(!i && size >= 28 && input.getUint16(12, le) === 1);
    if (type === 1) {
      check(!have && size >= 20);
      have = true;
      put(20, input.getUint16(i + 8, le));
      put(16, read(i + 12));
      for (let k = i + 16; k < end;) {
        check(k + 4 <= end);
        const id = input.getUint16(k, le),
          n = input.getUint16(k + 2, le);
        check(k + 4 + n <= end);
        if (!id) break;
        if (id === 9) {
          check(n === 1);
          const power = input.getUint8(k + 4);
          scale = (power & 128 ? 2 : 10) ** (power & 127);
        }
        k += 4 + Math.ceil(n / 4) * 4;
      }
    }
    check(type !== 2 && type !== 3);
    if (type === 6) {
      check(have && size >= 32 && !read(i + 8) && ++count <= 5000);
      const n = read(i + 20),
        len = read(i + 24);
      check(n <= len && i + 28 + n <= end);
      const us = Math.round(
        ((read(i + 12) * 4294967296 + read(i + 16)) / scale) * 1e6,
      );
      check(us < 4294967296 * 1e6);
      put(pos, Math.floor(us / 1e6));
      put(pos + 4, us % 1e6);
      put(pos + 8, n);
      put(pos + 12, len);
      new Uint8Array(out, pos + 16, n).set(new Uint8Array(buf, i + 28, n));
      pos += 16 + n;
    }
    i += size;
  }
  check(have && count);
  return out.slice(0, pos);
}
