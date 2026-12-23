let reference = null,
  privacy = false,
  lastAlert = -Infinity,
  viewRange = 0,
  rateMode = false,
  analysisTab = "Health";
const chartEnd = () =>
  Math.max(
    active() && inCapture() ? sessionTime() : 0,
    ...rows.map((r) => +r.time),
  );
function rangeStart(end) {
  return viewRange ? Math.max(0, end - viewRange) : 0;
}
function windowPicker() {
  return `<select id="windowRange" class="direction" aria-label="Time range">${[0, 5, 10, 30, 60, 300].map((n) => `<option value="${n}" ${viewRange === n ? "selected" : ""}>${n ? "Last " + n + " s" : "Entire trace"}</option>`).join("")}</select>`;
}
function sessionMeta() {
  return `<div class="sessionMeta"><span>${esc(inCapture() ? stream.Device || "Capture" : source)} · ${sessionTime().toFixed(2)} s ${inCapture() ? "active" : "span"}</span><div>${btn("analysisTab:Health", "Network health") + " " + btn("analysisTab:Monitors", "Monitors") + " " + btn("analysisTab:Alerts", "Alerts")} ${btn("privacy", "Privacy mode")}</div></div>`;
}
function totals(rs) {
  const t = {
    Frames: rs.length,
    "Wire bytes": sum(rs),
    "Frame span (s)": Math.max(0, ...rs.map((r) => +r.time)),
    "Source addresses": new Set(rs.map((r) => r.src)).size,
    "TCP frames": rs.filter((r) => r.proto === 6).length,
  };
  for (const r of rs) {
    const k = "Label · " + r.label;
    t[k] = (t[k] || 0) + 1;
  }
  return t;
}
function table8(headers, entries) {
  return (
    "<table><thead><tr>" +
    headers.map((h) => "<th>" + esc(h) + "</th>").join("") +
    "</tr></thead><tbody>" +
    entries
      .map(
        (row) =>
          "<tr>" + row.map((x) => "<td>" + esc(x) + "</td>").join("") + "</tr>",
      )
      .join("") +
    "</tbody></table>"
  );
}
function compareSession() {
  let html =
    '<h3>Compare captures</h3><p>Use the current session as a baseline or choose another PCAP / PCAPNG file. Only summary values stay in memory until sign-out.</p><div class="actions">' +
    btn("baseline", "Pin current totals") +
    '<input id="reference" type="file" accept=".pcap,.cap,.pcapng" aria-label="Compare capture"></div>';
  if (!reference) return html;
  const a = reference.t,
    b = totals(rows);
  return (
    html +
    "<p>Baseline · " +
    esc(reference.name) +
    "</p>" +
    table8(
      ["Metric", "Baseline", "Current", "Change"],
      [...new Set([...Object.keys(a), ...Object.keys(b)])].map((k) => [
        k,
        a[k] || 0,
        b[k] || 0,
        +((b[k] || 0) - (a[k] || 0)).toFixed(4),
      ]),
    )
  );
}
function analytics() {
  const tabs = [
    "Research",
    "Health",
    "Monitors",
    "Troubleshooting",
    "Alerts",
    "Timeline",
    "Conversations",
    "Inventory",
    "TCP",
    "Compare",
    "Protocols",
  ];
  const html = `<div class="actions tabs9">${active() ? "" : btn("showcase", "Protocol demo")}${tabs.map((t) => btn("analysisTab:" + t, t, t === analysisTab ? "primary" : "")).join("")}</div>`;
  let body = "";
  const panels = {
    Research: research.panel,
    Health: health9,
    Monitors: protocol9,
    Troubleshooting: () => findings9(study()),
    Alerts: alerts9,
    Inventory: inventoryPanel9,
  };
  if (panels[analysisTab])
    return (
      html + '<article class="lab9">' + panels[analysisTab]() + "</article>"
    );
  if (analysisTab === "Compare") body = compareSession();
  if (analysisTab === "Protocols")
    body = counts()
      .map(([l, n]) =>
        btn(
          "focus:" + esc(l),
          esc(l) +
            " · " +
            fmt(n) +
            " frames · " +
            ((100 * n) / rows.length).toFixed(1) +
            "%",
          "protocolTile",
        ),
      )
      .join("");
  if (analysisTab === "Timeline") {
    const end = chartEnd(),
      base = rangeStart(end),
      dt = (end - base) / 30;
    const bins = Array.from({ length: 30 }, () => [0, 0]);
    for (const r of rows)
      if (+r.time >= base) {
        const v = bins[Math.min(29, Math.floor((+r.time - base) / (dt || 1)))];
        v[0]++;
        v[1] += r.len;
      }
    body =
      windowPicker() +
      table8(
        ["Interval (s)", "Frames", "Bytes", "kbit/s"],
        bins.map(([n, b], i) => [
          (base + i * dt).toFixed(3) + " – " + (base + (i + 1) * dt).toFixed(3),
          n,
          b,
          dt ? ((b * 0.008) / dt).toFixed(2) : "—",
        ]),
      );
  }
  if (analysisTab === "Inventory" || analysisTab === "Conversations") {
    const hosts = new Map(),
      pairs = new Map();
    for (const r of rows) {
      if ([r.src, r.dst].includes("—")) continue;
      for (const [ip, mac, d] of [
        [r.src, r.sender, 0],
        [r.dst, r.receiver, 1],
      ]) {
        if (!hosts.has(ip)) hosts.set(ip, [0, 0, new Set()]);
        const x = hosts.get(ip);
        x[d]++;
        if (mac) x[2].add(mac);
      }
      const a = r.src + " [" + (r.sport ?? "–") + "]",
        b = r.dst + " [" + (r.dport ?? "–") + "]";
      const key = JSON.stringify([r.transport, ...[a, b].sort()]);
      if (!pairs.has(key)) pairs.set(key, [r.transport, a, b, 0, 0, 0]);
      const v = pairs.get(key);
      v[v[1] === a ? 3 : 4]++;
      v[5] += r.len;
    }
    body =
      analysisTab === "Inventory"
        ? "<p>Observed addresses only. Ethernet peers may be gateways shared by several IPs.</p>" +
          table8(
            ["Address", "Label", "Sent", "Received", "Link-layer peers"],
            [...hosts].map(([ip, [a, b, m]]) => [
              ip,
              aliases.get(ip) || "—",
              a,
              b,
              [...m].join(", ") || "—",
            ]),
          )
        : table8(
            ["Transport", "A", "B", "A → B", "B → A", "Bytes"],
            [...pairs.values()].sort((a, b) => b[5] - a[5]),
          );
  }
  if (analysisTab === "TCP") {
    const events = rows.filter(
      (r) => r.proto === 6 && (r.info.Handshake || r.info.Analysis),
    );
    body =
      "<p>Repeated sequence numbers and captured lengths flag possible retransmissions. RTT measures the observed SYN to SYN-ACK interval.</p>" +
      detailsHtml({
        "Completed handshakes": events.filter((r) =>
          r.info.Handshake?.startsWith("Three"),
        ).length,
        "Possible retransmissions": events.filter((r) => r.info.Analysis)
          .length,
      }) +
      table8(
        ["Frame", "Source", "Destination", "Handshake", "RTT", "Analysis"],
        events.map((r) => [
          r.id,
          r.src,
          r.dst,
          r.info.Handshake || "—",
          r.info["Estimated SYN RTT"] || "—",
          r.info.Analysis || "—",
        ]),
      );
  }
  return (
    html + "<article>" + (body || "No frames in this session.") + "</article>"
  );
}
function publicView() {
  const stats = statistics()
    .map(([v, k]) => "<div><b>" + v + "</b><small>" + k + "</small></div>")
    .join("");
  return `<section class="view audience"><div class="row"><h1>Network Studio · Traffic summary</h1>${btn("privacy", "Exit privacy mode")}</div><p>Privacy mode · ${source.startsWith("Synthetic") ? esc(source) : "Aggregate session data"} · ${sessionTime().toFixed(2)} s</p>${metricCards(counts())}<div class="statline">${stats}</div><article><h3>Transport mix</h3>${[
    "TCP",
    "UDP",
    "Other",
  ]
    .map((k) => {
      const n = rows.filter(
        (r) =>
          (["TCP", "UDP"].includes(r.transport) ? r.transport : "Other") === k,
      ).length;
      return (
        '<div class="detail">' +
        k +
        '<progress max="' +
        (rows.length || 1) +
        '" value="' +
        n +
        '"></progress><b>' +
        n +
        " frames</b></div>"
      );
    })
    .join("")}</article></section>`;
}
const reportOptions = {
  summary: "Summary",
  statistics: "Statistics",
  charts: "Charts",
  hosts: "Endpoints",
  protocols: "Distribution",
  map: "Traffic map",
};
const reportOn = (k) => localStorage["report:" + data.name + ":" + k] !== "off";
// Build the private document only from counters and fixed labels.
// Do not insert any account, capture, endpoint or rule strings into its DOM.
function privateReport() {
  const groups = new Map();
  for (const r of rows) {
    const name =
      { 1: "ICMP", 6: "TCP", 17: "UDP", 58: "ICMPv6", 88: "EIGRP", 89: "OSPF" }[
        r.proto
      ] || (r.transport === "ARP" ? "ARP" : "Other");
    groups.set(name, (groups.get(name) || 0) + 1);
  }
  const totals = [...groups].sort((a, b) => b[1] - a[1]);
  return `<article class="report"><div class="row"><div class="brand"><img src="mark.png" width="42" alt=""> Network Studio</div><small>PRIVATE REPORT · AGGREGATES ONLY</small>${btn("print", "Print / Save PDF", "primary")}</div>
 <h2>Traffic overview</h2><p>${fmt(rows.length)} frames · ${fmt(sum(rows))} wire bytes · ${sessionTime().toFixed(2)} s</p>
 <h3>Executive summary</h3><p>${totals.length ? totals[0][0] + " leads with " + fmt(totals[0][1]) + " frames." : "No frames recorded."} Protocols are grouped by network headers.</p>
 ${statsView()}${overview(true, totals)}
 <h3>Protocol distribution</h3>${table8(
   ["Protocol", "Frames", "Share"],
   totals.map(([k, n]) => [
     k,
     fmt(n),
     ((100 * n) / rows.length).toFixed(1) + "%",
   ]),
 )}</article>`;
}
function designedReport() {
  const masked = localStorage["privatePDF:" + data.name] === "on";
  const tools = reportTools9(masked);
  const restricted = (k) =>
    reportType9 !== "Custom" || (masked && ["hosts", "map"].includes(k));
  const block = document.createElement("div");
  block.innerHTML = masked ? privateReport() : report();
  const sheet = block.firstElementChild;
  const parts = {
    summary: "h3:first-of-type, h3:first-of-type+p",
    statistics: ".statline",
    charts: ".charts",
    hosts: ".pair",
    protocols: "h3:last-of-type, table",
    map: ".reportMap",
  };
  const remove = [];
  for (const [k, q] of Object.entries(parts))
    if (!reportOn(k))
      for (const el of [...sheet.children]) if (el.matches(q)) remove.push(el);
  if (reportType9 === "Custom") remove.forEach((el) => el.remove());
  else reportBody9(sheet, masked);
  return (
    `<article class="designer"><div class="row"><h3>Report sections</h3><label class="reveal privateSwitch"><input type="checkbox" id="privatePDF" ${masked ? "checked" : ""}>Private PDF</label></div>${tools}
    <p>${masked ? "Aggregate preview. Names, branding, timestamps, custom labels, addresses and topology are excluded. Turn off browser headers and footers when printing." : "Enable Private PDF to share aggregate traffic statistics without identifiers."}</p><div class="actions">` +
    Object.entries(reportOptions)
      .map(
        ([k, t]) =>
          `<label class="reveal"><input type="checkbox" data-part="${k}" ${restricted(k) ? "disabled" : reportOn(k) ? "checked" : ""}>${t}</label>`,
      )
      .join("") +
    "</div></article>" +
    sheet.outerHTML
  );
}
function threshold() {
  return +localStorage["limit:" + data.name] || 0;
}
function checkRate() {
  if (
    privacy ||
    !threshold() ||
    ratesNow[1] / 1000 <= threshold() ||
    Date.now() - lastAlert < 15000
  )
    return;
  lastAlert = Date.now();
  notifyUser(
    "Live traffic · " +
      (ratesNow[1] / 1000).toFixed(2) +
      " kbit/s exceeds " +
      threshold() +
      " kbit/s",
  );
}
function extraSettings() {
  return `<article><h3>Analysis storage</h3><p>Saved layouts, alerts and snapshots are stored locally in this browser profile.</p>${btn("clear9", "Clear saved analysis data")}</article><div class="pair"><article><h3>Bandwidth alert</h3><p>Live kbit/s · 0 disables alerts. Cooldown 15 s.</p><input type="number" min="0" id="limit" value="${threshold()}" aria-label="Bandwidth threshold">${btn("setLimit", "Apply threshold")}</article>${data.admin ? `<article><h3>Workspace backup</h3><p>Active and archived protocol rules, display preferences, report sections and alert threshold. Accounts, logos and packets are excluded.</p>${btn("backup", "Export JSON")}<label>Restore settings and rules<input type="file" id="restoreJSON" accept=".json"></label></article>` : ""}</div>`;
}
function settingsKeys() {
  return [
    "dark",
    "compact",
    "motion",
    "mini",
    "limit:",
    ...Object.keys(widgets).map((k) => "widget:" + k + ":"),
    ...Object.keys(reportOptions).map((k) => "report:" + k + ":"),
  ];
}
const prefKey = (k) => (["motion", "mini"].includes(k) ? k : k + data.name);
function backupWorkspace() {
  download(
    JSON.stringify(
      {
        format: "Network-Studio-1",
        rules: rules(),
        archive: data.archive || [],
        preferences: Object.fromEntries(
          settingsKeys().map((k) => [k, localStorage.getItem(prefKey(k))]),
        ),
      },
      null,
      2,
    ),
    "Network-Studio-settings.json",
  );
}
document.addEventListener("change", (e) => {
  const el = e.target;
  if (el.id === "windowRange") {
    viewRange = +el.value;
    render();
  }
  if (el.id === "privatePDF") {
    localStorage["privatePDF:" + data.name] = el.checked ? "on" : "off";
    render();
    return;
  }
  if (el.dataset.part) {
    localStorage["report:" + data.name + ":" + el.dataset.part] = el.checked
      ? "on"
      : "off";
    render();
  }
  if (!["reference", "restoreJSON"].includes(el.id) || !el.files.length) return;
  const file = el.files[0];
  run(async () => {
    if (el.id === "reference") {
      if (file.size > 33554432) throw Error("32 MiB maximum");
      const other = parsePcap(classicTrace(await file.arrayBuffer()));
      other.forEach((r) => classify(r, rules()));
      reference = { name: file.name, t: totals(other) };
      return;
    }
    if (file.size > 250000) throw Error("Backup too large.");
    const v = JSON.parse(await file.text());
    if (
      v.format !== "Network-Studio-1" ||
      !Array.isArray(v.rules) ||
      !Array.isArray(v.archive) ||
      !v.preferences
    )
      throw Error("Invalid backup.");
    if (
      !confirm(
        "Replace all active and archived rules and these display preferences?",
      )
    )
      return;
    await api("restoreWorkspace", { Rules: v.rules, Archived: v.archive });
    for (const k of settingsKeys()) {
      const x = v.preferences[k];
      if (x == null) localStorage.removeItem(prefKey(k));
      else if (typeof x === "string" && /^(on|off|[0-9.]{1,20})$/.test(x))
        localStorage[prefKey(k)] = x;
    }
    reset();
    notifyUser("Workspace restored");
  });
});
