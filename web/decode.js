// Passive, bounded inspection. Never infer application fields from a port alone.
const macText = (b, k) =>
  Array.from(b.subarray(k, k + 6), (x) => x.toString(16).padStart(2, "0")).join(
    ":",
  );
const ipv4Text = (b, k) => b.subarray(k, k + 4).join(".");
function decodeFrame(r) {
  const b = r.bytes,
    h = r.net,
    k = r.off,
    end = r.end;
  const fields = (r.info = {}),
    app = (r.app = {});
  const dv = new DataView(b.buffer, b.byteOffset, b.length);
  const u = (i) => dv.getUint16(i),
    long = (i) => dv.getUint32(i);
  if (r.link === 1 && b.length >= 14 && Number.isFinite(r.etherType)) {
    r.sender = macText(b, 6);
    r.receiver = macText(b, 0);
  }
  if (
    r.transport === "ARP" &&
    u(h) === 1 &&
    u(h + 2) === 2048 &&
    b[h + 4] === 6 &&
    b[h + 5] === 4
  ) {
    Object.assign(fields, {
      Operation: { 1: "Request", 2: "Reply" }[u(h + 6)] || u(h + 6),
      "Sender MAC": macText(b, h + 8),
      "Sender IP": r.src,
      "Target MAC": macText(b, h + 18),
      "Target IP": r.dst,
    });
  }
  if (!k || r.frag || k >= end || k < h + 20) return;
  const ports = (n) => r.sport === n || r.dport === n;
  let p = k,
    last = end;
  if (r.proto === 6) {
    if (k + 20 > end) return;
    const len = (b[k + 12] >> 4) * 4;
    if (len < 20 || k + len > end) return;
    p += len;
    r.seq = long(k + 4);
    r.ack = long(k + 8);
    r.payload = end - p;
    r.payloadStart = p;
    r.payloadEnd = end;
    Object.assign(fields, {
      Sequence: r.seq,
      Acknowledgment: r.ack,
      Window: u(k + 14),
      "Captured payload": r.payload,
    });
  } else if (r.proto === 17) {
    if (k + 8 > end || u(k + 4) < 8) return;
    last = Math.min(end, k + u(k + 4));
    p += 8;
    fields.Length = u(k + 4);
    r.payloadStart = p;
    r.payloadEnd = last;
  } else if (r.proto === 1 || r.proto === 58) {
    if (k + 4 > end) return;
    const type = b[k],
      v6 = r.proto === 58;
    fields.Type =
      {
        0: "Echo reply",
        8: "Echo request",
        128: "Echo request",
        129: "Echo reply",
        133: "Router solicitation",
        134: "Router advertisement",
        135: "Neighbor solicitation",
        136: "Neighbor advertisement",
        137: "Redirect",
      }[type] || type;
    fields.Code = b[k + 1];
    if (v6 && [135, 136, 137].includes(type) && k + 24 <= end)
      fields.Target = Array.from({ length: 8 }, (_, i) =>
        u(k + 8 + i * 2).toString(16),
      ).join(":");
    if ((v6 ? [128, 129] : [0, 8]).includes(type) && k + 8 <= end) {
      fields.Identifier = u(k + 4);
      fields.Sequence = u(k + 6);
      r.echo = type === 8 || type === 128 ? "request" : "reply";
    }
    return;
  } else if (r.proto === 88 && k + 20 <= end && b[k] === 2) {
    const op = b[k + 1];
    Object.assign(app, {
      EIGRP:
        {
          1: "Update",
          3: "Query",
          4: "Reply",
          5: long(k + 12) ? "Hello / ACK" : "Hello",
          10: "SIA Query",
          11: "SIA Reply",
        }[op] || "Other",
      Opcode: op,
      "Autonomous system": u(k + 18),
      Sequence: long(k + 8),
    });
    return;
  } else if (
    r.proto === 89 &&
    [2, 3].includes(b[k]) &&
    k + (b[k] === 2 ? 24 : 16) <= end
  ) {
    Object.assign(app, {
      OSPF: "v" + b[k],
      "Packet type":
        [
          "Unknown",
          "Hello",
          "Database description",
          "Link state request",
          "Link state update",
          "Link state acknowledgment",
        ][b[k + 1]] || b[k + 1],
      "Router ID": ipv4Text(b, k + 4),
      "Area ID": ipv4Text(b, k + 8),
      ...(b[k + 1] === 1 && k + (b[k] === 2 ? 30 : 24) <= end
        ? { "Hello interval (s)": u(k + (b[k] === 2 ? 28 : 22)) }
        : {}),
    });
    return;
  } else return;
  if (r.proto === 6 && webRecord(r, p, last)) return;
  if (
    r.proto === 6 &&
    ports(3389) &&
    p + 11 <= last &&
    u(p) === 768 &&
    [0xe0, 0xd0].includes(b[p + 5])
  ) {
    const stop = p + u(p + 2);
    if (stop > last || stop < p + 11) return;
    app.RDP =
      b[p + 5] === 224
        ? "X.224 connection request"
        : "X.224 connection confirm";
    const a = stop - 8;
    if (
      a >= p + 11 &&
      dv.getUint16(a + 2, true) === 8 &&
      [1, 2, 3].includes(b[a])
    ) {
      const m = dv.getUint32(a + 4, true);
      app.Negotiation = ["", "Requested", "Selected", "Failure"][b[a]];
      app[b[a] === 3 ? "Failure code" : "Protocol mask"] =
        "0x" + m.toString(16);
      if (b[a] !== 3)
        app.Protocols = m
          ? ["TLS", "HYBRID", "RDSTLS", "HYBRID_EX", "RDSAAD"]
              .filter((_, i) => m & (1 << i))
              .join(", ") || "Unknown"
          : "Standard RDP";
    }
  }
  if (
    r.proto === 6 &&
    ports(179) &&
    p + 19 <= last &&
    b.subarray(p, p + 16).every((n) => n === 255) &&
    u(p + 16) >= 19
  ) {
    app.BGP =
      [
        "Unknown",
        "OPEN",
        "UPDATE",
        "NOTIFICATION",
        "KEEPALIVE",
        "ROUTE REFRESH",
      ][b[p + 18]] || "Unknown";
    if (app.BGP === "OPEN" && p + 29 <= last && u(p + 16) >= 29) {
      app["OPEN ASN (16-bit)"] = u(p + 20);
      app["BGP ID"] = ipv4Text(b, p + 24);
    }
  }
  if (
    r.proto === 17 &&
    (ports(67) || ports(68)) &&
    p + 240 <= last &&
    long(p + 236) === 0x63825363
  ) {
    app["Transaction ID"] = long(p + 4);
    for (const [name, offset] of [
      ["Client IP", 12],
      ["Your IP (yiaddr)", 16],
      ["Server IP (siaddr)", 20],
      ["Relay IP", 24],
    ])
      if (long(p + offset)) app[name] = ipv4Text(b, p + offset);
    for (let a = p + 240; a < last;) {
      const id = b[a++];
      if (id === 255) break;
      if (!id) continue;
      const len = b[a++];
      if (a + len > last) break;
      if (len === 4 && [1, 3, 6, 50, 54].includes(id))
        app[
          {
            1: "Subnet mask",
            3: "Router",
            6: "DNS server",
            50: "Requested IP",
            54: "Server identifier",
          }[id]
        ] = ipv4Text(b, a);
      if ([3, 6].includes(id) && len > 4 && len % 4 === 0)
        app[id === 3 ? "Routers" : "DNS servers"] = Array.from(
          { length: len / 4 },
          (_, i) => ipv4Text(b, a + 4 * i),
        ).join(", ");
      if (id === 51 && len === 4) app["Lease seconds"] = long(a);
      if (id === 53 && len === 1) {
        if (b[a] === 2 && long(p + 16)) app["Offered IP"] = ipv4Text(b, p + 16);
        if (b[a] === 5 && long(p + 16))
          app["Assigned IP"] = ipv4Text(b, p + 16);
        if (b[p + 2] === 6) app.Client = macText(b, p + 28);
      }
      if (id === 53 && len === 1)
        app.DHCP =
          [
            "Unknown",
            "Discover",
            "Offer",
            "Request",
            "Decline",
            "ACK",
            "NAK",
            "Release",
            "Inform",
          ][b[a]] || b[a];
      a += len;
    }
  }
  if (ports(53) || (r.proto === 17 && ports(5353))) {
    if (r.proto === 6) {
      if (p + 2 > last) return;
      last = Math.min(last, p + 2 + u(p));
      p += 2;
    }
    if (p + 12 > last) return;
    const reply = b[p + 2] & 128;
    Object.assign(app, {
      DNS: reply ? "Response" : "Query",
      Transaction: u(p),
      Answers: u(p + 6),
    });
    if (reply) app["Response code"] = b[p + 3] & 15;
    if (!u(p + 4)) return;
    let a = p + 12;
    const labels = [];
    while (a < last && b[a] && a - p < 267) {
      const n = b[a++];
      if (n > 63 || a + n > last) return;
      labels.push(
        String.fromCharCode(...b.subarray(a, a + n)).replace(/[^ -~]/g, "?"),
      );
      a += n;
    }
    if (a + 5 > last || b[a]) return;
    app.Question = labels.join(".") || ".";
    app["Record type"] =
      {
        1: "A",
        2: "NS",
        5: "CNAME",
        6: "SOA",
        12: "PTR",
        15: "MX",
        16: "TXT",
        28: "AAAA",
        33: "SRV",
        65: "HTTPS",
      }[u(a + 1)] || u(a + 1);
    a += 5;
    if (reply && u(p + 6) && a + 12 <= last && (b[a] & 192) === 192) {
      if (u(a + 2) === 1 && u(a + 10) === 4 && a + 16 <= last)
        app["First answer"] = ipv4Text(b, a + 12);
      if (u(a + 2) === 28 && u(a + 10) === 16 && a + 28 <= last)
        app["First answer"] = Array.from({ length: 8 }, (_, i) =>
          u(a + 12 + i * 2).toString(16),
        ).join(":");
    }
  }
}
function decodeSession(rs) {
  const pending = new Map(),
    seen = new Set();
  for (const r of rs) {
    decodeFrame(r);
    const f = r.info;
    const ms = (ref) => ((+r.time - +ref.time) * 1000).toFixed(2) + " ms";
    if (r.echo) {
      const k = [
        r.proto,
        f.Identifier,
        f.Sequence,
        ...(r.echo === "request" ? [r.src, r.dst] : [r.dst, r.src]),
      ].join("|");
      if (r.echo === "request") pending.set(k, r);
      else if (pending.has(k)) {
        const req = pending.get(k);
        if (+r.time >= +req.time) f["Echo response time"] = ms(req);
        pending.delete(k);
      }
    }
    if (r.seq == null) continue;
    const forward = [r.src, r.sport, r.dst, r.dport].join("|"),
      reverse = [r.dst, r.dport, r.src, r.sport].join("|");
    const syn = r.flags & 2,
      ack = r.flags & 16;
    if (syn || r.payload) {
      const key = [forward, r.seq, r.payload, syn].join("|");
      if (seen.has(key)) f.Analysis = "Possible retransmission";
      seen.add(key);
    }
    if (syn && !ack) {
      f.Handshake = "SYN";
      pending.set(forward, r);
    }
    if (syn && ack) {
      f.Handshake = "SYN + ACK";
      const first = pending.get(reverse);
      if (first && r.ack === (first.seq + 1) >>> 0 && +r.time >= +first.time) {
        f["Estimated SYN RTT"] = ms(first);
        pending.set(reverse, r);
      }
    } else if (ack && !(r.flags & 4)) {
      const prev = pending.get(forward);
      if (
        prev?.info["Estimated SYN RTT"] &&
        r.ack === (prev.seq + 1) >>> 0 &&
        r.seq === prev.ack
      ) {
        f.Handshake = "Three-way handshake observed";
        pending.delete(forward);
      }
    }
  }
}

// Inspect only the start of a captured TCP segment. No stream reassembly.
function webRecord(r, start, end) {
  const b = r.bytes.subarray(start, end);
  if (b.length < 5) return false;
  const types = {
    20: "Change cipher spec",
    21: "Alert",
    22: "Handshake",
    23: "Application data",
  };
  const u = (i) => b[i] * 256 + b[i + 1];
  const n = u(3);
  if (
    types[b[0]] &&
    b[1] === 3 &&
    b[2] >= 1 &&
    b[2] <= 3 &&
    n > 0 &&
    n <= 18432
  ) {
    const complete = n + 5 <= b.length;
    const a = {
      "Record type": types[b[0]],
      "Record version": "0x" + u(1).toString(16).padStart(4, "0"),
      "Declared bytes": n,
      "Record coverage": complete ? "Complete" : "Partial · more bytes needed",
    };
    if (b[0] === 22 && n >= 4 && b.length >= 9) {
      const size = b[6] * 65536 + u(7);
      const kind = b[5];
      a.Handshake =
        {
          1: "ClientHello",
          2: "ServerHello",
          11: "Certificate",
          12: "ServerKeyExchange",
          14: "ServerHelloDone",
          16: "ClientKeyExchange",
          20: "Finished",
        }[kind] || "Type " + kind;
      if (
        (kind === 1 || kind === 2) &&
        size >= 38 &&
        size + 4 <= n &&
        size + 9 <= b.length
      ) {
        const stop = size + 9;
        let i = 44 + b[43];
        if (kind === 1 && i + 2 <= stop) {
          i += 2 + u(i);
          if (i < stop) i += 1 + b[i];
        } else if (kind === 2) i += 3;
        if (i + 2 <= stop && i + 2 + u(i) === stop) {
          i += 2;
          while (i + 4 <= stop) {
            const id = u(i),
              length = u(i + 2);
            i += 4;
            if (i + length > stop) break;
            if (id === 43) {
              const server = kind === 2;
              const versions = [];
              if (
                server
                  ? length === 2
                  : length >= 3 && b[i] === length - 1 && length % 2 === 1
              ) {
                for (let j = server ? i : i + 1; j + 2 <= i + length; j += 2) {
                  const version = {
                    769: "1.0",
                    770: "1.1",
                    771: "1.2",
                    772: "1.3",
                  }[u(j)];
                  if (version) versions.push("TLS " + version);
                }
                if (versions.length)
                  a[server ? "Selected version" : "Offered versions"] =
                    versions.join(", ");
              }
            }
            i += length;
          }
        }
      }
    }
    r.web = "TLS";
    Object.assign(r.app, a);
    return true;
  }
  if (b[0] < 65 || b[0] > 90) return false;
  const text = String.fromCharCode(...b.subarray(0, 8192));
  const line = text.indexOf("\r\n");
  if (line < 0) return false;
  const first = text.slice(0, line);
  const req = /^([A-Z]{3,16}) ([!-~]+) HTTP\/(1\.[01])$/.exec(first);
  const res = /^HTTP\/(1\.[01]) ([1-5]\d\d)(?: ([ -~]*))?$/.exec(first);
  if (!req && !res) return false;
  r.web = "HTTP";
  const a = r.app;
  Object.assign(
    a,
    req
      ? { HTTP: "Request", Method: req[1], Target: req[2], Version: req[3] }
      : {
          HTTP: "Response",
          Status: res[2] + (res[3] ? " " + res[3] : ""),
          Version: res[1],
        },
  );
  const split = text.indexOf("\r\n\r\n");
  a.Headers = split < 0 ? "Partial · more bytes needed" : "Complete";
  const names = [
    "Host",
    "User-Agent",
    "Content-Type",
    "Content-Length",
    "Connection",
    "Accept-Encoding",
  ];
  for (const l of text
    .slice(line + 2, split < 0 ? text.lastIndexOf("\r\n") : split)
    .split("\r\n")) {
    const j = l.indexOf(":");
    if (j < 1) continue;
    const key = names.find(
      (x) => x.toLowerCase() === l.slice(0, j).toLowerCase(),
    );
    if (key) a[key] = l.slice(j + 1).trim();
  }
  return true;
}
