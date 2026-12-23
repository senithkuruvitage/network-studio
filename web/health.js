// A measurement is absent when there is no usable denominator.
const checks = {
  rtt: [
    "SYN RTT",
    "ms",
    150,
    "Compare delay across paths and check congestion.",
  ],
  repeat: [
    "Possible retransmissions",
    "%",
    3,
    "Review repeated sequences and capture duplication in Wireshark.",
  ],
  dns: [
    "DNS response",
    "ms",
    200,
    "Compare resolver delays and upstream response times.",
  ],
  errors: [
    "DNS error responses",
    "%",
    5,
    "Check response codes and the requested names.",
  ],
  resets: [
    "TCP resets",
    "frames",
    5,
    "Review the server logs and connection policy.",
  ],
  lease: [
    "DHCP Discover to ACK",
    "ms",
    3000,
    "Check relay delays and DHCP address availability.",
  ],
  load: [
    "Link utilization",
    "%",
    80,
    "Review the busiest conversations against configured capacity.",
  ],
  bandwidth: [
    "Wire rate",
    "kbit/s",
    0,
    "Inspect large transfers and verify expected load.",
  ],
};
const average = (xs) =>
  xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
const ratio = (a, b) => (b ? (100 * a) / b : null);
const displayMetric = (n, unit = "") =>
  n == null ? "—" : Number(n.toFixed(2)) + " " + unit;
function measure(rs, duration, capacity, liveRate = null) {
  const tcp = rs.filter((r) => r.proto === 6),
    repeats = tcp.filter((r) => r.info.Analysis),
    resets = tcp.filter((r) => r.flags & 4),
    syn = tcp.filter((r) => r.info.Handshake === "SYN"),
    done = tcp.filter((r) => r.info.Handshake?.startsWith("Three"));
  const rtts = tcp.filter((r) => r.info["Estimated SYN RTT"]),
    responses = rs.filter((r) => r.app.DNS === "Response"),
    errors = responses.filter((r) => r.app["Response code"]);
  const delays = [],
    leases = [],
    pending = new Map(),
    pairs = new Set();
  for (const r of rs) {
    if (r.src !== "—" && r.dst !== "—")
      pairs.add(
        [
          r.proto,
          ...[r.src + "/" + r.sport, r.dst + "/" + r.dport].sort(),
        ].join("|"),
      );
    const a = r.app;
    if (a.DNS && a.Question) {
      const q = a.DNS === "Query",
        key = JSON.stringify([
          r.proto,
          a.Transaction,
          a.Question.toLowerCase(),
          a["Record type"],
          ...(q
            ? [r.src, r.sport, r.dst, r.dport]
            : [r.dst, r.dport, r.src, r.sport]),
        ]);
      if (q) pending.set(key, r);
      else if (pending.has(key)) {
        const start = pending.get(key);
        pending.delete(key);
        if (+r.time >= +start.time)
          delays.push([r, (r.time - start.time) * 1000]);
      }
    }
    if (a.DHCP && a.Client) {
      const key = "lease" + a.Client + "/" + a.Transaction;
      if (a.DHCP === "Discover") pending.set(key, r);
      if (a.DHCP === "ACK" && pending.has(key)) {
        const start = pending.get(key);
        pending.delete(key);
        if (+r.time >= +start.time)
          leases.push([r, (r.time - start.time) * 1000]);
      }
    }
  }
  const bandwidth =
    liveRate ??
    (duration > 0
      ? (rs.reduce((n, r) => n + r.len, 0) * 0.008) / duration
      : null);
  const values = {
    rtt: average(rtts.map((r) => parseFloat(r.info["Estimated SYN RTT"]))),
    repeat: ratio(repeats.length, tcp.length),
    resets: tcp.length ? resets.length : null,
    dns: average(delays.map((x) => x[1])),
    errors: ratio(errors.length, responses.length),
    lease: average(leases.map((x) => x[1])),
    bandwidth,
    load:
      capacity > 0 && bandwidth != null ? bandwidth / (capacity * 10) : null,
  };
  const high = rs
    .slice()
    .sort((a, b) => b.len - a.len)
    .slice(0, 4);
  const evidence = {
    rtt: rtts,
    repeat: repeats,
    resets,
    dns: delays.map((x) => x[0]),
    errors,
    lease: leases.map((x) => x[0]),
    bandwidth: high,
    load: high,
  };
  return {
    values,
    evidence,
    pairs: pairs.size,
    done: done.length,
    syn: syn.length,
    completion: ratio(done.length, syn.length),
    matches: delays.length,
  };
}
function study() {
  const cfg = read9("limits", {}),
    m = measure(
      rows,
      sessionTime(),
      cfg.capacity,
      inCapture() && stream.State === "Running" ? ratesNow[1] / 1000 : null,
    );
  const used = [],
    issues = [];
  for (const [key, [title, unit, base, advice]] of Object.entries(checks)) {
    const limit = cfg[key] ?? base,
      value = m.values[key];
    if (value == null || !limit) continue;
    used.push(key);
    if (value - limit > 1e-8)
      issues.push({
        key,
        title,
        value,
        unit,
        limit,
        advice,
        frames: m.evidence[key].slice(0, 5).map((r) => r.id),
        severity: value >= limit * 2 ? "Critical" : "Warning",
      });
  }
  return {
    ...m,
    used,
    issues,
    score:
      used.length >= 3 && rows.length >= 10
        ? Math.round(100 * (1 - issues.length / used.length))
        : null,
  };
}
function tiles9(entries) {
  return (
    '<div class="tiles9">' +
    entries
      .map(
        ([k, v, warning]) =>
          `<div class="${warning ? "warn9" : ""}"><small>${esc(k)}</small><strong>${esc(v)}</strong></div>`,
      )
      .join("") +
    "</div>"
  );
}
const frame9 = (id) => btn("evidence:" + id, "#" + id, "link");
function findings9(m) {
  return (
    "<h3>Troubleshooting</h3>" +
    (m.issues
      .map(
        (x) =>
          `<section class="finding9"><b>${x.severity} · ${x.title} · ${displayMetric(x.value, x.unit)} &gt; ${x.limit} ${x.unit}</b><p>${x.advice}</p>${["load", "bandwidth"].includes(x.key) ? "Largest frames in trace" : "Related frames"} ${x.frames.map(frame9).join(" ")}</section>`,
      )
      .join("") ||
      "<p>No observed threshold crossings. Missing samples cannot rule out problems.</p>") +
    "<p>Observed timings and repeated sequences are estimates. Verify findings against the original trace.</p>"
  );
}
function health9() {
  const m = study();
  return `<div class="row"><h2>Network health</h2>${btn("analysisTab:Alerts", "Configure limits")}</div>
 ${tiles9([["Health score", m.score == null ? "Insufficient data" : m.score + " / 100"], ["Conversations", m.pairs], ["Observed handshakes", m.done + " / " + m.syn + " SYNs"], ["Completion", displayMetric(m.completion, "%")], ...Object.entries(checks).map(([k, [n, u]]) => [n, displayMetric(m.values[k], u), m.issues.some((x) => x.key === k)])])}
 <p>${m.used.length} enabled checks with data · Score = percentage within limits, minimum 3 checks and 10 frames. Applies only to this sample. Missing values are excluded. SYN retries and incomplete captures affect completion. Set link capacity under Alerts.</p>
 <h3>Traffic trend</h3>${overview(true)}${findings9(m)}`;
}
const monitors9 = ["RDP", "EIGRP", "OSPF", "BGP", "DNS", "DHCP", "TCP", "ICMP"];
let monitor9 = "RDP";
function protocol9() {
  const port = (r, n) => r.sport === n || r.dport === n;
  const rs = rows.filter(
    (r) =>
      ({
        TCP: r.proto === 6,
        ICMP: [1, 58].includes(r.proto),
        OSPF: r.proto === 89,
        EIGRP: r.proto === 88,
        RDP: port(r, 3389),
        DNS: port(r, 53),
        DHCP: r.proto === 17 && (port(r, 67) || port(r, 68)),
        BGP: r.proto === 6 && port(r, 179),
      })[monitor9],
  );
  const values = measure(rs, sessionTime(), 0),
    types = new Map();
  const details = rs.map((r) => {
    const a = r.app,
      f = r.info;
    const type =
      {
        RDP: a.RDP,
        EIGRP: a.EIGRP,
        OSPF: a["Packet type"],
        BGP: a.BGP,
        DNS: a.DNS,
        DHCP: a.DHCP,
        TCP: f.Handshake || f.Analysis || flags(r).join(" "),
        ICMP: f.Type,
      }[monitor9] ?? "Port match only";
    types.set(type, (types.get(type) || 0) + 1);
    const fields = ["TCP", "ICMP"].includes(monitor9) ? f : a;
    return [
      r.id,
      type,
      Object.entries(fields)
        .map(([k, v]) => k + " " + v)
        .join(" · ") || "No decoded fields",
    ];
  });
  const summary = {
    DNS: [
      ["Matched replies", values.matches],
      ["Mean response", displayMetric(values.values.dns, "ms")],
      ["Error responses", displayMetric(values.values.errors, "%")],
    ],
    TCP: [
      ["Handshakes", values.done],
      ["Repeat estimate", displayMetric(values.values.repeat, "%")],
      ["SYN RTT", displayMetric(values.values.rtt, "ms")],
    ],
    ICMP: [
      [
        "Mean echo response",
        displayMetric(
          average(
            rs
              .filter((r) => r.info["Echo response time"])
              .map((r) => parseFloat(r.info["Echo response time"])),
          ),
          "ms",
        ),
      ],
    ],
    DHCP: [["Discover to ACK", displayMetric(values.values.lease, "ms")]],
  };
  return `<h2>Protocol monitors</h2><div class="actions">${monitors9.map((x) => btn("monitor9:" + x, x, x === monitor9 ? "primary" : "")).join("")}</div>
 ${tiles9([["Frames", rs.length], ["Wire bytes", sum(rs)], ...(summary[monitor9] || []), ...types])}
 <p>Header and standard port candidates · A port alone cannot establish a session. Showing the first 100 matching frames.</p>
 <table><thead><tr><th>Frame</th><th>Event</th><th>Decoded fields</th></tr></thead><tbody>${details
   .slice(0, 100)
   .map(
     ([id, t, v]) =>
       `<tr><td>${frame9(id)}</td><td>${esc(t)}</td><td>${esc(v)}</td></tr>`,
   )
   .join("")}</tbody></table>`;
}
