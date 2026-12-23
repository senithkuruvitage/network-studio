let stream = { State: "Idle" },
  editor = "",
  mode = "",
  pending = false;
const active = () => ["Running", "Paused"].includes(stream.State);
const paths = [
  "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  "M2 7l10-5 10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5",
  "M4 5h16M4 12h16M4 19h16M8 3v4M16 10v4M10 17v4",
  "M2 12h5l3-8 4 16 3-8h5",
  "M12 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21v-3q6-8 12 0v3M16 4q7 3 0 7M17 15q5 1 5 6",
  "M3 12a9 9 0 1 0 2-6L3 9M3 3v6h6M12 7v6l4 2",
  "M5 3h10l4 4v14H5zM9 11h6M9 15h6",
  "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8",
];
paths.push(
  "M4 4h5v5H4zM15 15h5v5h-5zM9 7h9v8",
  "M2 4h20v16H2zM6 9l3 3-3 3M12 15h6",
  "M2 12h5l3-7 4 14 3-7h5",
  "M6 4l14 8-14 8z",
  "M12 3v12M6 9l6 6 6-6M4 16v5h16v-5",
);
function icon(j) {
  return (
    '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="' +
    paths[j] +
    '"/></svg>'
  );
}
function ranks(k, t) {
  const m = new Map();
  for (let r of rows) m.set(r[k], (m.get(r[k]) || 0) + 1);
  return (
    '<article><div class="row"><h3>' +
    t +
    "</h3><small>FRAMES</small></div>" +
    [...m]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(
        ([ip, n]) =>
          '<div class="detail"><code>' +
          esc(ip) +
          "</code>" +
          (page === "Report"
            ? ""
            : `<svg height="6" aria-hidden="true"><rect width="100%" height="6" rx="3"/><rect width="${(100 * n) / Math.max(...m.values())}%" height="6" rx="3"/></svg>`) +
          "<b>" +
          n +
          "</b></div>",
      )
      .join("") +
    "</article>"
  );
}
function ring(c, staticView = false) {
  let offset = 0,
    colors = ["#316ee8", "#0da58c", "#965ae8", "#f19735", "#db5679", "#aabbce"];
  let parts = c.slice(0, 5),
    other = c.slice(5).reduce((n, x) => n + x[1], 0);
  if (other) parts.push(["Other labels", other]);
  return (
    '<div class="ring"><svg viewBox="0 0 110 110">' +
    parts
      .map(([l, n], i) => {
        const pct = (n * 100) / rows.length,
          o = offset;
        offset += pct;
        return `<circle cx="55" cy="55" r="43" fill="none" stroke="${colors[i]}" stroke-width="13" pathLength="100" stroke-dasharray="${pct} ${100 - pct}" stroke-dashoffset="-${o}" transform="rotate(-90 55 55)"><title>${esc(l)} · ${n}</title></circle>`;
      })
      .join("") +
    `<text x="55" y="60" fill="currentColor" text-anchor="middle">${c.length}</text></svg><div>` +
    parts
      .map(
        ([l, n], i) =>
          `<button class="mix" ${staticView ? "disabled" : ""} data-a="${i === 5 ? "analysisTab:Protocols" : "focus:" + esc(l)}"><svg width="10" height="10"><circle cx="5" cy="5" r="5" fill="${colors[i]}"/></svg>${esc(l)}<b>${((100 * n) / rows.length).toFixed(1)}%</b></button>`,
      )
      .join("") +
    "</div></div>"
  );
}
function captureView() {
  return `<article class="station"><small>INTERFACE MONITOR &nbsp; / &nbsp; ${stream.State.toUpperCase()}</small><h2>${esc(stream.Device || "Choose a network interface")}</h2>
 <p>Approved interfaces only. Up to 5,000 frames, ${stream.Device && active() ? stream.Snap + " bytes per frame" : "up to 1,536 bytes per frame"} and 30 minutes per uninterrupted run. Pause stops collection.</p>
 <div class="actions">${active() ? (stream.State === "Running" ? btn("pause", "Pause") : btn("resume", "Resume", "primary")) + btn("stop", "Stop & save summary", "danger") : btn("interfaces", "Refresh interfaces") + (devices.length ? `<select id="device">${devices.map((x) => "<option>" + esc(x) + "</option>").join("")}</select><select id="snap" aria-label="Bytes per frame"><option value="96">96 B / frame</option><option selected value="256">256 B / frame</option><option value="512">512 B / frame</option><option value="1536">1,536 B / frame</option></select>${btn("capture", "Start capture", "primary")}` : "")}${stream.Frames ? btn("open", "Open snapshot in Wireshark ↗") : ""}</div>${stream.Device ? "<p>Active time · " + (stream.Seconds || 0).toFixed(1) + " s &nbsp; / &nbsp; " + stream.Snap + " B per frame · Wireshark opens a fixed copy. New frames stay in Network Studio.</p>" : ""}<b id="status">${esc(stream.Message || "")}</b></article>
 <div class="actions">${btn("Practical tests","Practical tests →","primary")}<span>TCP, UDP, IPv6, HTTP and HTTPS on loopback</span></div>
 ${resultsPanel()}
 ${stream.Device && source.startsWith("Capture") ? overview() : '<div class="pair"><article><small>01 / INTERFACES</small><h3>Local devices</h3><p>Refresh to check access through Wireshark’s dumpcap utility. Windows needs Npcap. Select loopback for a local test.</p>' + devices.map((x) => '<div class="detail">' + esc(x) + "</div>").join("") + "</article><article><small>02 / PRIVACY</small><h3>Local processing</h3><p>Frames stay in memory until exported or opened in Wireshark. Stop saves counts. Administrators can also save captured bytes to History.</p></article></div>"}`;
}
function acceptStream(v) {
  openedID = "";
  sampleRate(v);
  checkRate();
  if (v.Message && stream.Message !== v.Message) notifyUser(v.Message);
  stream = v;
  source = "Capture · " + v.State;
  if (v.Data && v.Frames) {
    raw = Uint8Array.from(atob(v.Data), (x) => x.charCodeAt(0)).buffer;
    rows = parsePcap(raw);
  }
  if (!v.Frames) {
    raw = null;
    rows = [];
  }
  delete stream.Data;
}
setInterval(async () => {
  if (stream.State !== "Running" || busy || pending || !data.canCapture) return;
  pending = true;
  try {
    const d = await api("poll", { Choice: rows.length });
    if (busy || !d.data || stream.State !== "Running") return;
    const change =
      d.data.Frames !== rows.length || d.data.State !== stream.State;
    acceptStream(d.data);
    practical.update();
    rows.forEach((r) => classify(r, rules()));
    if (stream.State === "Running") evaluate9();
    if (
      (change ||
        (page === "Analysis" &&
          ["Timeline", "Health", "Troubleshooting"].includes(analysisTab)) ||
        page === "Dashboard" ||
        page === "Capture") &&
      ["Capture", "Dashboard", "Packets", "Traffic map", "Analysis"].includes(
        page,
      )
    ) {
      const pos = $(".scroll")?.scrollTop,
        focus = document.activeElement.id;
      if (
        document.activeElement.closest(".lab9") ||
        focus === "reference" ||
        focus === "nodeQuery" ||
        focus === "windowRange" ||
        focus === "endpoint" ||
        focus === "mapfilter" ||
        focus === "family"
      )
        return;
      const decoder=$(".decoder"), frame=selected;
      const top=decoder?.scrollTop, byteTop=decoder?.querySelector("pre")?.scrollTop;
      if (document.activeElement.closest(".byteControls, .bytePane select")) return;
      if (focus === "q" || focus === "kind") {
        rows.forEach((r) => classify(r, rules()));
        $("#frames").innerHTML = inspect();
      } else render();
      if (decoder && frame===selected && $(".decoder")) {
        $(".decoder").replaceWith(decoder);
        decoder.scrollTop=top;
        if(byteTop)decoder.querySelector("pre").scrollTop=byteTop;
      }
      if (pos && $(".scroll")) $(".scroll").scrollTop = pos;
    }
  } catch (e) {
    stream.State = "Stopped";
    notifyUser(e.message);
    if (e.message.includes("Sign in again")) {
      clearPrivate();
      data = {};
      page = "Dashboard";
      render();
    }
  } finally {
    pending = false;
  }
}, 1000);
function manage() {
  let form =
    mode === "rename"
      ? field("Name", "New username")
      : mode === "password"
        ? '<label>New password<input type="password" name="Password" autocomplete="new-password" required minlength="12"></label>'
        : "";
  return `<div class="pair"><article><h3>${editor ? esc(editor) + " · " + mode : "Create user"}</h3><p>Users can analyze local files. Grant capture individually. Protocol rules remain admin-only.</p>${editor ? `<form id="${mode}">${form}<button class="primary">Save changes</button></form>${btn("cancel", "Cancel", "link")}` : credentials("create")}</article><article><h3>Local users</h3>${data.users.slice().sort().map(accountRow).join("") || "<p>No accounts yet. Create a user to test read-only access.</p>"}</article></div>`;
}
function report() {
  const top = counts()[0];
  const summary = top
    ? esc(top[0]) +
      " leads with " +
      top[1] +
      " frames (" +
      ((100 * top[1]) / rows.length).toFixed(1) +
      "%). " +
      new Set(rows.map((r) => r.src).filter((v) => v !== "—")).size +
      " source addresses observed."
    : "No frames in this session.";
  const org = localStorage["org:" + data.name] || "Network Studio";
  const image = localStorage["logo:" + data.name] || "mark.png";

  return `<article class="report"><div class="row"><div class="brand"><img src="${esc(image)}" width="42" alt=""> ${esc(org)}</div><small>TRAFFIC REPORT · ${crypto.randomUUID().slice(0, 8).toUpperCase()}</small>${btn("print", "Print / Save PDF", "primary")}</div><h2>${esc(source)}</h2><p>Generated by ${esc(data.display || data.name)} · ${sessionTime().toFixed(2)} s ${source.startsWith("Capture") ? "active capture" : "frame span"} · ${new Date().toLocaleString()} · ${rows.length} frames · ${fmt(sum(rows))} wire bytes · ${counts().length} labels</p><h3>Executive summary</h3><p>${summary}</p>${statsView()}${overview(true)}<div class="pair">${ranks("src", "Top sources")}${ranks("dst", "Top destinations")}</div><h3>Protocol distribution</h3><table><thead><tr><th>Label</th><th>Frames</th><th>Share</th></tr></thead><tbody>${counts()
    .map(
      ([l, n]) =>
        "<tr><td>" +
        esc(l) +
        "</td><td>" +
        n +
        "</td><td>" +
        ((n * 100) / rows.length).toFixed(1) +
        "%</td></tr>",
    )
    .join(
      "",
    )}</tbody></table><p>Confidential · Full session · Port matches indicate possible applications. Validate them against packet details. Review addresses before sharing.</p><section class="reportMap"><h3>Traffic map · leading paths</h3>${reportDiagram()}</section></article>`;
}
