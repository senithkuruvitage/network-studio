const flags = (r) =>
  ["FIN", "SYN", "RST", "PSH", "ACK", "URG", "ECE", "CWR"].filter(
    (_, i) => Number(r.flags) & (1 << i),
  );
function matches(r, q) {
  return q
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .every((term) => {
      const [k, ...v] = term.split("="),
        val = v.join("=");
      const fields = {
        src: r.src,
        dst: r.dst,
        port: [r.dport, r.sport],
        sport: r.sport,
        dport: r.dport,
        ip: r.version,
        proto: [r.label, r.transport],
        flag: flags(r),
        id: r.id,
      };
      if (v.length)
        return (
          val !== "" &&
          [fields[k]]
            .flat()
            .some((n) => n != null && String(n).toLowerCase() === val)
        );
      if (/^bytes[<>]\d+$/.test(term))
        return term[5] === ">"
          ? r.len > +term.slice(6)
          : r.len < +term.slice(6);
      return Object.values(fields)
        .flat()
        .join(" ")
        .toLowerCase()
        .includes(term);
    });
}
function colorClass(l) {
  return (
    "p" +
    ({
      RDP: 1,
      EIGRP: 2,
      OSPF: 3,
      DNS: 4,
      HTTPS: 5,
      TLS: 5,
      HTTP: 1,
      ICMP: 6,
      TCP: 7,
      UDP: 8,
      QUIC: 9,
      BGP: 10,
      SSH: 11,
      DHCP: 12,
      ARP: 13,
      ICMPv6: 14,
    }[l] || 0)
  );
}
function statistics() {
  const tcp = rows.filter((r) => r.transport === "TCP");
  const pairs = new Set(
    tcp.map((r) =>
      [r.src + "|" + r.sport, r.dst + "|" + r.dport].sort().join("/"),
    ),
  );
  const duration = sessionTime();
  const rates = duration
    ? [rows.length / duration, (sum(rows) * 8) / duration]
    : [0, 0];
  return [
    ...(source.startsWith("Capture") && stream.State === "Running"
      ? [
          [ratesNow[0].toFixed(1), "Live frames/s"],
          [(ratesNow[1] / 1000).toFixed(2), "Live kbit/s"],
        ]
      : []),
    [rates[0].toFixed(1), "Avg frames/s"],
    [(rates[1] / 1000).toFixed(2), "Avg kbit/s"],
    [pairs.size, "TCP endpoint pairs"],
    [tcp.filter((r) => r.flags & 2).length, "SYN flags"],
    [tcp.filter((r) => r.flags & 4).length, "RST flags"],
    [tcp.filter((r) => r.flags & 1).length, "FIN flags"],
  ];
}
let ratesNow = [0, 0],
  lastSample;
function sampleRate(v) {
  const t = performance.now();
  if (
    lastSample &&
    lastSample.State === "Running" &&
    v.State === "Running" &&
    v.Bytes >= lastSample.Bytes
  ) {
    const seconds = Math.max(0.05, (t - lastSample.t) / 1000);
    ratesNow = [
      (v.Frames - lastSample.Frames) / seconds,
      ((v.Bytes - lastSample.Bytes) * 8) / seconds,
    ];
  } else ratesNow = [0, 0];
  lastSample = { t, State: v.State, Frames: v.Frames, Bytes: v.Bytes };
}
const statsView = () =>
  '<div class="statline">' +
  statistics()
    .map(([n, l]) => "<div><b>" + n + "</b><small>" + l + "</small></div>")
    .join("") +
  "</div>";
function sessionTime() {
  return source.startsWith("Capture")
    ? stream.Seconds || 0
    : Math.max(0, ...rows.map((r) => +r.time));
}
let mapGroup9 = "",
  mapFilter = "All",
  family = "",
  zoom = 100;
function trafficMap(reportOnly = false) {
  const groups = new Map();
  for (let r of rows) {
    if (
      (family && +family !== r.version) ||
      r.src === "—" ||
      r.dst === "—" ||
      (mapFilter !== "All" && mapFilter !== r.label)
    )
      continue;
    if (
      !reportOnly &&
      nodeQuery &&
      ![r.src, r.dst, nodeTitle(r.src), nodeTitle(r.dst)].some((v) =>
        v.toLowerCase().includes(nodeQuery.toLowerCase()),
      )
    )
      continue;
    if (
      !reportOnly &&
      mapGroup9 &&
      ![groupName9(r.src), groupName9(r.dst)].includes(mapGroup9)
    )
      continue;
    const key = r.src + " " + r.dst;
    if (!groups.has(key))
      groups.set(key, {
        src: r.src,
        dst: r.dst,
        n: 0,
        bytes: 0,
        labels: new Map(),
      });
    let g = groups.get(key);
    g.n++;
    g.labels.set(r.label, (g.labels.get(r.label) || 0) + 1);
    g.bytes += r.len;
  }
  if (!reportOnly && mapOffset >= groups.size) mapOffset = 0;
  const start = !reportOnly && showAll ? mapOffset : 0;
  const flows = [...groups.values()]
    .sort((a, b) => b.n - a.n)
    .slice(start, start + (!reportOnly && showAll ? 80 : 12));
  let left = [...new Set(flows.map((x) => x.src))],
    right = [...new Set(flows.map((x) => x.dst))];
  const center = (ip) => {
    const inputs = flows.filter((g) => g.dst === ip);
    return (
      inputs.reduce((n, g) => n + left.indexOf(g.src) * g.n, 0) /
      inputs.reduce((n, g) => n + g.n, 0)
    );
  };
  right.sort((a, b) => center(a) - center(b));
  if (!reportOnly && mapGroup9)
    for (const side of [left, right])
      side.sort((a, b) => groupName9(a).localeCompare(groupName9(b)));
  const dominant = (g) => [...g.labels].sort((a, b) => b[1] - a[1])[0][0];
  const height = Math.max(112, 65 * Math.max(left.length, right.length));
  const y = (a, i) =>
    Math.max(
      22,
      Math.min(
        height - 22,
        height *
          ((!reportOnly && positions9[(a === left ? "s" : "d") + a[i]]) ||
            (i + 0.5) / a.length),
      ),
    );
  const nodes = (a, x) =>
    a
      .map(
        (ip, i) =>
          `<g data-ip="${esc(ip)}" data-node="${x === 2 ? "s" : "d"}${i}"><rect x="${x}" y="${y(a, i) - 21}" width="262" height="42" rx="10"/><g transform="translate(${x + 10} ${y(a, i) - 8})" fill="none" stroke="#42b5b1" stroke-width="1.7"><polyline points="${shapes9[reportOnly ? "Unknown" : devices9[ip]?.type] || shapes9.Unknown}"/></g><text x="${x + 140}" y="${y(a, i) + 5}" font-size="${nodeTitle(ip).length > 24 ? 9 : 13}" text-anchor="middle">${reportOnly ? esc(ip) : esc(nodeTitle(ip))}</text></g>`,
      )
      .join("");
  return `<article class="${wideMap ? "wideMap" : ""}"><div class="row"><h2>Observed paths</h2><div class="actions">${btn("zoomOut", "−")}<b>${zoom}%</b>${btn("zoomIn", "+")}${btn("motion", localStorage.motion === "off" ? "Play" : "Pause")}${flows.length ? btn("saveMap", "Export SVG") : ""}<select id="family" aria-label="IP version"><option value="">All IPs</option><option value="4" ${family === "4" ? "selected" : ""}>IPv4</option><option value="6" ${family === "6" ? "selected" : ""}>IPv6</option></select><select id="mapfilter" aria-label="Map protocol">${["All", ...counts().map((c) => c[0])].map((n) => "<option " + (mapFilter === n ? "selected" : "") + ">" + esc(n) + "</option>").join("")}</select></div></div><p>${start + Number(!!flows.length)}–${start + flows.length} of ${groups.size} observed paths · Source → destination · Width shows frame count. Color shows the leading label. Motion indicates direction only. Double-click a node to label it. Drag the background to pan.</p>${reportOnly ? "" : toolsForMap(flows, groups, dominant)}
 ${
   !flows.length
     ? "No matching IP paths."
     : `<div class="mapBox z${zoom}"><svg class="map" viewBox="0 0 1020 ${height}">${flows
         .map((g, i) => {
           let a = y(left, left.indexOf(g.src)),
             b = y(right, right.indexOf(g.dst)),
             path = "M264 " + a + " C480 " + a + " 540 " + b + " 756 " + b;
           return `<g opacity="${!reportOnly && flows.some((x) => flowID(x) === flowPick) && flowID(g) !== flowPick ? 0.16 : 1}" data-from="s${left.indexOf(g.src)}" data-to="d${right.indexOf(g.dst)}" class="${colorClass(dominant(g))}" data-a="path:${i}"><title>${esc(g.src)} → ${esc(g.dst)} · ${g.n} frames · ${g.bytes} B · ${esc(dominant(g))} · ${sessionTime() ? ((g.bytes * 0.008) / sessionTime()).toFixed(2) + " kbit/s" : "—"}</title><path d="${path}" stroke-width="${2 + (7 * g.n) / flows[0].n}"/><circle r="5"><animateMotion dur="${(2 + (i % 12) * 0.13) / mapspeed}s" repeatCount="indefinite" path="${path}"/></circle></g>`;
         })
         .join("")}${nodes(left, 2)}${nodes(right, 756)}</svg></div>`
 }
 ${flows.length === 1 ? `<div class="singleFlow"><b>${flows[0].src === flows[0].dst ? "Same address" : "Single path"}</b>${[...flows[0].labels].map(([label, n]) => btn("focus:" + esc(label), esc(label) + " · " + n + " frames")).join("")}</div>` : ""}
 ${reportOnly ? "" : "</div>"}<div id="paths">${flows.map((g, i) => btn("path:" + i, esc(g.src) + " → " + esc(g.dst) + " · " + g.n + " frames · " + fmt(g.bytes) + " B · Leading label " + esc(dominant(g)), "flow")).join("")}</div></article>`;
}
function selectFlow(i) {
  const [src, dst] = $("#paths")
    .children[i].textContent.split(" · ")[0]
    .split(" → ");
  query = "src=" + src + " dst=" + dst;
  if (family) query += " ip=" + family;
  chosen = mapFilter;
  selected = 0;
  page = "Packets";
}

function reportDiagram() {
  const previous = [mapFilter, family, zoom];
  mapFilter = "All";
  family = "";
  zoom = 100;
  const block = document.createElement("div");
  try {
    block.innerHTML = trafficMap(true);
  } finally {
    [mapFilter, family, zoom] = previous;
  }
  const graph = block.querySelector("svg");
  if (!graph) return "No IP paths.";
  graph.querySelectorAll("circle").forEach((n) => n.remove());
  graph
    .querySelectorAll("[data-a]")
    .forEach((n) => n.removeAttribute("data-a"));
  return (
    graph.outerHTML +
    "<p>Source → destination · Width represents frames. Up to 12 paths shown.</p>"
  );
}
