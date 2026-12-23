const key9 = (k) => "pl9:" + data.uid + ":" + k;
function read9(k, f) {
  try {
    return JSON.parse(localStorage.getItem(key9(k))) ?? f;
  } catch {
    return f;
  }
}
function save9(k, v) {
  try {
    localStorage.setItem(key9(k), JSON.stringify(v));
    return true;
  } catch {
    notifyUser("Local storage unavailable");
    return false;
  }
}
let breached9 = new Set(),
  session9 = "",
  devices9 = {},
  positions9 = {},
  selectedIP9 = "",
  group9 = "",
  hostPage9 = 0;
function reset9() {
  breached9.clear();
  session9 = crypto.randomUUID();
  devices9 = {};
  positions9 = {};
  selectedIP9 = group9 = mapGroup9 = "";
  hostPage9 = 0;
}
function evaluate9() {
  if (!data.uid || privacy || !rows.length) return;
  const m = study(),
    log = read9("alerts", []),
    next = new Set(m.issues.map((x) => x.key));
  let changed = false;
  function post(title, level, frames = []) {
    const event = {
      title,
      level,
      frames,
      session: session9,
      at: Date.now(),
      status: "Open",
      id: crypto.randomUUID(),
      source: source.startsWith("Synthetic")
        ? "Demo"
        : inCapture()
          ? "Capture"
          : "Import",
    };
    log.unshift(event);
    changed = true;
    notifyUser(level + " · " + title);
    if (
      read9("desktop", false) &&
      window.Notification?.permission === "granted"
    ) {
      try {
        new Notification("Network Studio · " + event.source, {
          body: level + " · " + title,
          tag: event.id,
        });
      } catch {}
    }
  }
  for (const x of m.issues)
    if (!breached9.has(x.key))
      post(
        x.title + " · " + displayMetric(x.value, x.unit) + " > " + x.limit,
        x.severity,
        x.frames,
      );
  for (const k of breached9)
    if (!next.has(k) && m.used.includes(k))
      post(checks[k][0] + " within limit", "Recovery");
  breached9 = next;
  if (changed) save9("alerts", log.slice(0, 100));
}
function alerts9() {
  const cfg = read9("limits", {}),
    history = read9("alerts", []);
  return `<div class="row"><h2>Alert center</h2>${btn("desktop9", read9("desktop", false) ? "Disable desktop alerts" : "Enable desktop alerts")}</div>
 <p>Trigger above limit · Double the limit is critical. Zero disables a check. Rate uses the latest live poll or offline average. Other checks use the session so far.</p>
 <div class="tiles9" id="limits9">${Object.entries({
   ...checks,
   capacity: ["Link capacity", "Mbit/s", 0],
 })
   .map(
     ([k, [t, u, v]]) =>
       `<label>${t} · ${u}<input type="number" min="0" step="any" data-limit="${k}" value="${cfg[k] ?? v}"></label>`,
   )
   .join("")}</div>
 ${btn("apply9", "Apply & evaluate", "primary")} <h3>Recent alerts · ${history.length} / 100</h3>
 ${
   history
     .map(
       (
         x,
       ) => `<section class="finding9"><div class="row"><b>${esc(x.level)} · ${esc(x.title)}</b><small>${esc(x.status)}</small></div>
 <p>${esc(localDate(x.at))} · ${esc(x.source)} ${x.session === session9 ? x.frames.map(frame9).join(" ") : ""} ${esc(x.note || "")}</p>
 ${x.status === "Open" ? btn("ack9:" + x.id, "Acknowledge") : ""} ${x.status !== "Resolved" ? btn("resolve9:" + x.id, "Resolve with note") : ""}</section>`,
     )
     .join("") || "<p>No alerts recorded. Use Apply to check this session.</p>"
 }`;
}
const shapes9 = {
  Desktop: "0,0 17,0 17,11 0,11 0,0 17,0 17,11 8,11 8,15 3,15 13,15",
  Router: "0,8 8,0 16,8 8,16 0,8 16,8 8,8 8,0 8,16",
  Switch: "0,4 17,4 17,12 0,12 0,4 3,4 3,8 6,8 6,4 10,4 10,8 13,8 13,4",
  Server: "2,0 15,0 15,16 2,16 2,0 2,5 15,5 15,10 2,10",
  Laptop: "2,12 2,1 15,1 15,12 0,12 3,15 14,15 17,12",
  Firewall:
    "0,1 16,1 16,15 0,15 0,1 8,1 8,6 0,6 16,6 12,6 12,10 0,10 16,10 8,10 8,15",
  Wireless: "0,5 4,2 12,2 16,5 12,2 4,2 0,5 4,8 8,6 12,8 8,6 8,15",
  Unknown: "8,0 16,8 8,16 0,8 8,0",
};
function prefix9(ip) {
  if (!ip.includes(":")) return ip.split(".").slice(0, 3).join(".") + ".0/24";
  const [left, right] = ip.split("::"),
    a = left ? left.split(":") : [],
    b = right ? right.split(":") : [];
  return (
    [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill("0"), ...b]
      .slice(0, 4)
      .join(":") + "::/64"
  );
}
const groupName9 = (ip) => devices9[ip]?.group || prefix9(ip);
function inventory9() {
  const hosts = new Map();
  for (const r of rows)
    for (const [ip, mac, d] of [
      [r.src, r.sender, "sent"],
      [r.dst, r.receiver, "received"],
    ]) {
      if (ip === "—" || !ip) continue;
      if (!hosts.has(ip))
        hosts.set(ip, {
          ip,
          first: +r.time,
          last: +r.time,
          sent: 0,
          received: 0,
          peers: new Set(),
          labels: new Set(),
          activity: Array(12).fill(0),
        });
      const h = hosts.get(ip);
      h.first = Math.min(h.first, +r.time);
      h.last = Math.max(h.last, +r.time);
      h[d] += r.len;
      h.labels.add(r.label);
      if (mac) h.peers.add(mac);
      const slot = Math.max(
        0,
        Math.min(11, Math.floor((12 * r.id) / (rows.length + 1))),
      );
      h.activity[slot] += r.len;
    }
  return [...hosts.values()].sort(
    (a, b) => b.sent + b.received - a.sent - a.received,
  );
}
function deviceHistory9(ip) {
  const list = read9("activity", []).filter((x) => x.ip === ip);
  return (
    "<h3>Saved observations</h3>" +
    (list.length
      ? table8(
          ["Saved", "Sent B", "Received B"],
          list.map((x) => [localDate(x.at), x.sent, x.received]),
        )
      : "<p>No saved observations.</p>") +
    btn("record9", "Save address totals")
  );
}
function inventoryPanel9() {
  const list = inventory9(),
    groups = [...new Set(list.map((h) => groupName9(h.ip)))];
  const filtered = list.filter((h) => !group9 || groupName9(h.ip) === group9);
  const h = list.find((x) => x.ip === selectedIP9) || filtered[0],
    meta = devices9[h?.ip] || {};
  return `<div class="row"><h2>Network inventory · ${filtered.length}</h2><div class="actions">${btn("saveLayout9", "Save workspace layout")}${btn("loadLayout9", "Load layout")}${btn("Traffic map", "Traffic map")}</div></div>
 <p>Observed addresses include gateways and multicast destinations. Link peers may differ from the IP owner. Groups default to /24 or /64 for display. Saving keeps addresses, notes and layout locally. Check the IP before reusing a saved label. Address totals keep up to 300 observations.</p>
 <div class="actions"><select id="group9"><option value="">All groups</option>${groups.map((g) => `<option ${group9 === g ? "selected" : ""}>${esc(g)}</option>`).join("")}</select>${hostPage9 ? btn("back9", "Previous") : ""}${hostPage9 + 50 < filtered.length ? btn("more9", "Next 50") : ""}</div>
 <div class="inventory9"><div><table><thead><tr><th>Endpoint</th><th>Sent B</th><th>Received B</th><th>First / last (s)</th></tr></thead><tbody>${filtered
   .slice(hostPage9, hostPage9 + 50)
   .map(
     (x) =>
       `<tr><td>${btn("device9:" + x.ip, esc(nodeTitle(x.ip)), "link")}<br><small>${esc(groupName9(x.ip))}</small></td><td>${fmt(x.sent)}</td><td>${fmt(x.received)}</td><td>${x.first.toFixed(2)} / ${x.last.toFixed(2)}</td></tr>`,
   )
   .join("")}</tbody></table></div>
 ${
   h
     ? `<section class="editor9" data-address="${esc(h.ip)}"><h3>${esc(h.ip)}</h3><p>${esc([...h.labels].join(" · "))}</p><p>Ethernet peers · ${esc([...h.peers].join(", ") || "Unavailable")}</p>
 <small>Bytes by capture order · 12 intervals</small><svg viewBox="0 0 240 48">${h.activity
   .map((n, i) => {
     const v = (n * 46) / Math.max(...h.activity, 1);
     return `<rect x="${20 * i}" y="${48 - v}" height="${v}" width="16" fill="#16b9a4"><title>${n} bytes</title></rect>`;
   })
   .join("")}</svg>
 <label>Device label<input id="alias9" maxlength="28" value="${esc(aliases.get(h.ip) || "")}"></label>
 <label>Device type<select id="type9">${Object.keys(shapes9)
   .map(
     (t) =>
       `<option ${(meta.type || "Unknown") === t ? "selected" : ""}>${t}</option>`,
   )
   .join("")}</select></label>
 ${["group", "manufacturer", "notes"].map((k) => `<label>${k[0].toUpperCase() + k.slice(1)}<input id="${k}9field" maxlength="160" placeholder="${k === "group" ? prefix9(h.ip) : "Manual entry"}" value="${esc(meta[k] || "")}"></label>`).join("")}
 ${btn("update9", "Apply to map", "primary")}${deviceHistory9(h.ip)}</section>`
     : ""
 }</div>`;
}
function action9(a, id) {
  if (a === "record9") {
    const ip = $(".editor9").dataset.address,
      { sent, received } = inventory9().find((h) => h.ip === ip);
    const list = read9("activity", []).filter(
      (x) => x.ip !== ip || x.session !== session9,
    );
    list.unshift({ ip, sent, received, session: session9, at: Date.now() });
    save9("activity", list.slice(0, 300));
  } else if (a === "clear9") {
    if (
      !confirm(
        "Clear saved layout, alert history, period summaries and endpoint history for this account?",
      )
    )
      return;
    for (const key of ["activity", "snapshots", "layout", "alerts"])
      localStorage.removeItem(key9(key));
  } else if (a === "monitor9") monitor9 = id;
  else if (a === "evidence") {
    reset();
    selected = Number(id);
    query = "id=" + id;
    page = "Packets";
  } else if (a === "device9") {
    selectedIP9 = id;
    analysisTab = "Inventory";
    page = "Analysis";
    wideMap = false;
  } else if (a === "more9" || a === "back9")
    hostPage9 += a === "more9" ? 50 : -50;
  else if (a === "update9") {
    const ip = $(".editor9").dataset.address,
      label = $("#alias9").value.trim();
    if (label) aliases.set(ip, label);
    else aliases.delete(ip);
    devices9[ip] = {
      type: $("#type9").value,
      ...Object.fromEntries(
        ["group", "manufacturer", "notes"].map((k) => [
          k,
          $("#" + k + "9field").value.trim(),
        ]),
      ),
    };
    selectedIP9 = ip;
    group9 = "";
    hostPage9 = 0;
  } else if (a === "saveLayout9") {
    if (save9("layout", { devices9, aliases: [...aliases], positions9 }))
      notifyUser("Layout saved locally for this account");
  } else if (a === "loadLayout9") {
    const layout = read9("layout", null);
    if (!layout) return notifyUser("No saved layout");
    devices9 = layout.devices9;
    aliases = new Map(layout.aliases);
    positions9 = layout.positions9;
    group9 = "";
    hostPage9 = 0;
  } else if (a === "apply9") {
    const cfg = {};
    for (const el of document.querySelectorAll("[data-limit]")) {
      if (!el.checkValidity() || el.value === "")
        return notifyUser("Enter a non-negative number for every limit");
      cfg[el.dataset.limit] = +el.value;
    }
    save9("limits", cfg);
    evaluate9();
  } else if (a === "desktop9") {
    if (!window.Notification)
      return notifyUser("Desktop notifications unavailable here");
    if (read9("desktop", false)) save9("desktop", false);
    else
      return Notification.requestPermission().then((v) => {
        save9("desktop", v === "granted");
        render();
        if (v !== "granted") notifyUser("Desktop permission was not granted");
      });
  } else if (a === "ack9" || a === "resolve9") {
    const log = read9("alerts", []),
      e = log.find((x) => x.id === id);
    if (!e) return;
    if (a === "resolve9") {
      const note = prompt("Resolution note");
      if (!note?.trim()) return;
      e.note = note.slice(0, 240);
      e.status = "Resolved";
    } else e.status = "Acknowledged";
    save9("alerts", log);
  } else return reportAction9(a, id);
  render();
}
