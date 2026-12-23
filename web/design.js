const glyphs = {
  training: "M2 9L12 4l10 5-10 5zM6 11v6q6 5 12 0v-6M22 9v8",
  bell: "M5 10a7 7 0 0 1 14 0v5l2 3H3l2-3zM10 21h4",
  sun: "M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0",
  moon: "M21 14a9.5 9.5 0 0 1-11-11A9.5 9.5 0 1 0 21 14z",
  full: "M3 9V3h6M3 3l6 6M15 3h6v6M21 3l-6 6M3 15v6h6M3 21l6-6M15 21h6v-6M21 21l-6-6",
  shrink:
    "M3 9h6V3M9 9L3 3M15 3v6h6M15 9l6-6M3 15h6v6M9 15l-6 6M21 15h-6v6M15 15l6 6",
  host: "M3 4h18v12H3zM12 16v4M7 20h10",
  bytes: "M7 3v18m-5-5 5 5 5-5M17 21V3m-5 5 5-5 5 5",
  exit: "M10 4H3v16h7m-1-8h12m-5-5 5 5-5 5",
  power: "M12 2v10M7 5a9 9 0 1 0 10 0",
  info: "M12 11v6m0-10v.5M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0",
  tools: "M2 12h4l3-8 5 16 3-8h5",
  lock: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3",
};
const glyph = (n) =>
  typeof n === "number"
    ? icon(n)
    : `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${glyphs[n]}"/></svg>`;
const actionIcon = (a, n, t, caption = "") =>
  `<button data-a="${a}" aria-label="${t}" title="${t}">${glyph(n)}${caption}</button>`;
function shell() {
  const groups = [
    [
      "Workspace",
      [
        ["Dashboard", 0],
        ["Capture", 3],
        ["Packets", 1],
        ["Traffic map", 8],
        ["Protocols", 2],
      ],
    ],
    [
      "Tools",
      [
        ["Analysis", "bytes"],
        ["CLI", 9],
        ["History", 5],
        ["Report", 6],
      ],
    ],
    [
      "Administration",
      [
        ["Users", 4],
        ["Activity", 10],
      ],
    ],
    [
      "System",
      [
        ["Settings", 7],
        ["About", "info"],
      ],
    ],
    [
      "Session",
      [
        ["demo", 11, "Load demo"],
        ["import", 12, "Import PCAP"],
        ["Training Studio","training"],
      ],
    ],
  ];
  const nav = groups
    .map(([title, items]) => {
      const buttons = items
        .filter(([a]) =>
          a === "Capture"
            ? data.canCapture
            : !["Activity", "Users", "History"].includes(a) || data.admin,
        )
        .map(
          ([a, i, t = a]) =>
            `<button title="${t}" aria-label="${t}" data-a="${a}" ${page === a ? 'class="active" aria-current="page"' : ""}>${glyph(i)}<span>${t}</span></button>`,
        )
        .join("");
      return buttons ? `<small>${title}</small>${buttons}` : "";
    })
    .join("");
  const name = data.display || data.name,
    dark = document.body.classList.contains("dark");
  const title =
    page === "Dashboard"
      ? (data.admin ? "Admin" : "User") + " dashboard"
      : page;
  return `<aside><div class="brand"><button aria-label="Toggle sidebar" title="Toggle sidebar" data-a="collapse"><img src="mark.png" width="34" alt=""></button><span>Network Studio</span></div>
 <nav>${nav}</nav><input hidden type="file" id="upload" accept=".pcap,.cap,.pcapng">
 <div class="bottom">
 ${actionIcon("logout", "exit", "Sign out", "<span>Sign out</span>")}${actionIcon("quit", "power", "Exit app", "<span>Exit</span>")}</div></aside>
 <section class="body"><header><h1>${esc(title)}</h1><div class="actions">
 <span class="state ${active() ? "monitor" : ""}">${esc(source)}</span>
 ${actionIcon("full", document.fullscreenElement ? "shrink" : "full", document.fullscreenElement ? "Exit full screen" : "Enter full screen")}
 ${actionIcon("theme", dark ? "sun" : "moon", dark ? "Light mode" : "Dark mode")}
 ${actionIcon("Notifications", "bell", "Alerts · " + notes.length, notes.length ? "<b>" + notes.length + "</b>" : "")}
 <div class="identity"><i>${esc(Array.from(name)[0].toUpperCase())}</i><span>${esc(name)}<small>${data.admin ? "Administrator" : "User"}</small></span></div></div></header>
 <div class="view">${content()}</div></section>`;
}
// A periodic ribbon. Its vertical range stays inside the 245-unit viewBox
// at every phase, including interpolated frames between the key poses.
function loginRibbon() {
  const still =
    matchMedia("(prefers-reduced-motion: reduce)").matches ||
    localStorage.motion === "off";
  return Array.from({ length: 19 }, (_, i) => {
    const strand = (i - 9) / 9;
    function pose(frame) {
      const phase = ((frame % 32) * Math.PI) / 16;
      const points = Array.from({ length: 81 }, (_, j) => {
        const t = j / 80;
        const lift = 31 * Math.sin(7 * t - phase);
        const spread = 68 * strand * Math.cos(9 * t - phase + 0.45);
        const ripple = 11 * Math.sin(13 * t + phase + strand);
        return (
          (1030 * t).toFixed(2) +
          "," +
          (122.5 + lift + spread + ripple).toFixed(2)
        );
      });
      return points.join(" ");
    }
    const poses = Array.from({ length: still ? 1 : 33 }, (_, k) => pose(k));
    const motion = still
      ? ""
      : `<animate attributeName="points" dur="14s" repeatCount="indefinite" values="${poses.join(";")}"/>`;
    return `<polyline points="${poses[0]}" opacity="${0.32 + i * 0.024}">${motion}</polyline>`;
  }).join("");
}
function signIn() {
  const setup = data.first;
  const waves = loginRibbon();
  return `<div class="auth"><section>${logo}<div><small>NETWORK ANALYSIS STUDIO</small><h1>Network traffic,<br><em>in focus.</em></h1><p>Trace connections, inspect packets and share findings from one local workspace.</p></div>
 <svg viewBox="0 0 1030 245" preserveAspectRatio="none" stroke-linejoin="round" fill="none" stroke="#57e7d4" stroke-width="1.6" aria-hidden="true">${waves}</svg><span>Network Studio Desktop &nbsp; / &nbsp; 1.3.0</span></section>
 <article><div class="lock">${glyph("lock")}</div><h2>${setup ? "Set up your workspace" : "Welcome back"}</h2><p>${setup ? "Create the first administrator on this computer." : "Sign in to your local workspace."}</p>${credentials(setup ? "setup" : "login")}${btn("quit", "Exit app", "link")}</article></div>`;
}
function supportPage() {
  if (page === "Diagnostics" || page === "Settings")
    return `<article><h2>System diagnostics</h2><p>Check local analysis tools without starting a capture.</p>${btn("diagnose", "Run diagnostics", "primary")}${Object.entries(
      diag,
    )
      .map(([k, v]) => `<div class="detail">${esc(k)}<b>${esc(v)}</b></div>`)
      .join("")}</article>`;
  return `<article>${logo}<h2>Network Studio</h2><p>Desktop preview 1.3.0 · Windows and Linux x64</p><p>Network Studio analyzes captures locally. Port labels are candidates. Review the packet details before drawing conclusions.</p>${btn("Settings", "System settings")}</article>`;
}
const widgets = {
  statistics: "Traffic rates and TCP flags",
  endpoints: "Top sources and destinations",
  shortcuts: "Quick actions",
};
const visibleWidget = (id) =>
  localStorage["widget:" + data.name + ":" + id] !== "off";
function layoutPrefs() {
  return `<article><h3>Dashboard layout</h3><p>Choose what appears below the main metrics.</p>${Object.entries(
    widgets,
  )
    .map(
      ([id, t]) =>
        `<label class="reveal"><input type="checkbox" data-widget="${id}" ${visibleWidget(id) ? "checked" : ""}>${t}</label>`,
    )
    .join("")}</article>`;
}
document.addEventListener("change", (e) => {
  const id = e.target.dataset.widget;
  if (id && Object.hasOwn(widgets, id))
    localStorage["widget:" + data.name + ":" + id] = e.target.checked
      ? "on"
      : "off";
});
let chartFrames = false,
  endpoint = "",
  direction = "out";
function scopePicker() {
  const hosts = [...new Set(rows.flatMap((r) => [r.src, r.dst]))].filter(
    (x) => x && x !== "—",
  );
  if (!hosts.length) return "";
  return `<div class="row"><select id="endpoint" class="direction" aria-label="Traffic for endpoint"><option value="">All endpoints</option>${hosts.map((ip) => `<option ${endpoint === ip ? "selected" : ""}>${esc(ip)}</option>`).join("")}</select>
 ${endpoint ? `<div class="switch">${btn("outbound", "Sent", direction === "out" ? "picked" : "")}${btn("inbound", "Received", direction === "in" ? "picked" : "")}</div>` : windowPicker()}</div>`;
}
function volumePlot(values, duration, t0) {
  if (rateMode)
    values = values.map((n) =>
      duration ? +((n * 0.24) / duration).toFixed(3) : 0,
    );

  const peak = Math.max(...values),
    max = peak || 1;
  const pts = values.map((v, i) => [(i * 580) / 29, 146 - (132 * v) / max]);
  const line = pts.map(([x, y]) => x + "," + y).join(" ");
  const unit = rateMode ? "kbit/s" : chartFrames ? "frames" : "B";
  return `<div class="row"><h3>Traffic volume</h3><div class="switch">${btn("bytesPlot", "Bytes", chartFrames || rateMode ? "" : "picked")}${btn("framesPlot", "Frames", chartFrames ? "picked" : "")}${btn("ratePlot", "kbit/s", rateMode ? "picked" : "")}</div></div>
 ${scopePicker()}<svg class="volume" viewBox="-92 0 680 160" role="img" aria-label="Traffic across 30 intervals">
 <defs><linearGradient id="shade" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#378cfb" stop-opacity=".35"/><stop offset="1" stop-color="#378cfb" stop-opacity=".025"/></linearGradient></defs>
 ${[14, 47, 80, 113, 146].map((y, i) => `<text fill="currentColor" x="-12" y="${y + 4}" text-anchor="end" font-size="13">${+((peak * (4 - i)) / 4).toFixed(2)}</text><path d="M0 ${y}h580" stroke="currentColor" opacity=".14" stroke-dasharray="4 4"/>`).join("")}
 <polygon points="0,146 ${line} 580,146" fill="url(#shade)"/>
 <polyline points="${line}" stroke="#3586fa" fill="none" stroke-linejoin="round" stroke-width="3"/>
 ${pts.map(([x, y], i) => `<g><title>${(t0 + (i * duration) / 30).toFixed(2)}–${(t0 + ((i + 1) * duration) / 30).toFixed(2)} s · ${fmt(values[i])} ${unit}</title><rect x="${x - 10}" y="0" width="20" height="155" fill="transparent"/><circle cx="${x}" cy="${y}" r="${peak && values[i] === peak ? 5 : 2.2}" fill="${values[i] === peak ? "#0cb8a2" : "#3586fa"}"/></g>`).join("")}</svg>
 <footer><small>${t0.toFixed(2)} s</small><b>Peak · ${fmt(peak)} ${unit}</b><small>${(duration + t0).toFixed(2)} s</small></footer>`;
}
function metricCards(c) {
  const cards = [
    [fmt(rows.length), "Total frames", 1],
    [fmt(sum(rows)), "Wire bytes", "bytes"],
    [c.length, "Protocol labels", 2],
    [
      new Set(rows.map((r) => r.src).filter((x) => x !== "—")).size,
      "Sources",
      "host",
    ],
  ];
  return (
    '<div class="grid metrics">' +
    cards
      .map(
        ([n, t, i]) =>
          `<article><div><small>${t}</small><h2>${n}</h2></div><i>${glyph(i)}</i></article>`,
      )
      .join("") +
    "</div>"
  );
}
