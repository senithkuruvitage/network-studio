let stars = new Set(),
  annotations = new Map(),
  pinned = 0,
  onlyStars = false,
  sortKey = "id",
  ascending = true,
  aliases = new Map();
const standardWidths = [68, 92, 110, 166, 166, 75],
  learningWidths = [54, 80, 90, 92, 233, 128, 128, 68];
const widths = () => (learnMode() ? learningWidths : standardWidths);
const columns = {
  id: "#",
  time: "Time (s)",
  label: "Protocol",
  src: "Source",
  dst: "Destination",
  len: "Bytes",
};
function newTrace() {
  research.clear();
  practical.trace();
  reset9();
  ref9 = "";
  stars.clear();
  annotations.clear();
  aliases.clear();
  pinned = selected = 0;
  onlyStars = false;
  sortKey = "id";
  ascending = true;
  viewRange = 0;
  mapOffset = 0;
  wideMap = false;
  pathsShown = [];
  mapNodes = [];
  flowPick = "";
  nodeQuery = "";
  showAll = false;
  zoom = 100;
  lastAlert = -Infinity;
}
function packetList() {
  const direction = ascending ? 1 : -1;
  return filtered()
    .filter((r) => !onlyStars || stars.has(r.id))
    .sort((a, b) => {
      const x = studyValue(a, sortKey),
        y = studyValue(b, sortKey);
      return (
        direction *
        (["time", "id", "len"].includes(sortKey)
          ? Number(x) - Number(y)
          : String(x).localeCompare(String(y), "en", { numeric: true }))
      );
    });
}
const detailsHtml = (o) =>
  Object.entries(o)
    .filter(([, v]) => v != null && v !== "")
    .map(([k, v]) => `<div class="detail">${esc(k)}<b>${esc(v)}</b></div>`)
    .join("");
const groupHtml = (name, o, open = false) =>
  `<details ${open ? "open" : ""}><summary>${esc(name)}</summary>${detailsHtml(o)}</details>`;
function layers(r) {
  return {
    "Frame information": {
      Number: r.id,
      "Time (s)": r.time,
      "Wire bytes": r.len,
      Captured: r.bytes.length,
      Truncated: r.bytes.length < r.len ? "Yes" : "No",
      Link: r.link,
    },
    ...(r.sender && r.etherType != null
      ? {
          "Ethernet II": {
            From: r.sender,
            To: r.receiver,
            EtherType: "0x" + r.etherType.toString(16),
            VLAN: r.net === 18 ? (r.bytes[14] & 15) * 256 + r.bytes[15] : null,
          },
        }
      : {}),
    ...(r.version
      ? {
          ["Internet Protocol v" + r.version]: {
            Source: r.src,
            Destination: r.dst,
            Protocol: r.proto,
            [r.version === 6 ? "Hop limit" : "TTL"]: r.ttl,
            Extensions: r.ext
              .map(
                (n) =>
                  ({
                    0: "Hop-by-hop",
                    43: "Routing",
                    44: "Fragment",
                    51: "AH",
                    60: "Destination options",
                  })[n],
              )
              .join(", "),
            Fragment: r.frag ? "Non-initial" : null,
          },
        }
      : {}),
    [r.proto === 1 ? "ICMP" : r.transport]: {
      "Source port": r.sport,
      "Destination port": r.dport,
      Flags: flags(r).join(" "),
      ...r.info,
    },
    "Application / protocol": { Label: r.label, Basis: r.basis, ...r.app },
  };
}
function bytePane(r) {
  const payload = r.payloadStart != null;
  return `<section class="bytePane">
 <div class="row"><strong>Payload viewer</strong><small></small></div>
 <div class="byteControls"><select aria-label="Byte range"><option value="payload" ${payload ? "" : "disabled"}>Payload</option><option value="frame" ${payload ? "" : "selected"}>Full frame</option></select>
 <select aria-label="View format"><option value="both">Hex + ASCII</option><option value="ascii" ${r.web === "HTTP" ? "selected" : ""}>ASCII</option><option value="hex">Hex</option></select></div>
 <select aria-label="Byte page" hidden></select>
 <pre tabindex="0" aria-label="Captured bytes"></pre>
 <small class="byteNote"></small></section>`;
}
function drawBytes(el, r) {
  const [scope, format, pages] = el.querySelectorAll("select");
  const payload = scope.value === "payload";
  const bytes = payload
    ? r.bytes.subarray(r.payloadStart, r.payloadEnd)
    : r.bytes;
  if (pages.dataset.range !== scope.value) {
    pages.dataset.range = scope.value;
    pages.hidden = bytes.length <= 8192;
    pages.innerHTML = pages.hidden
      ? ""
      : Array.from(
          { length: Math.ceil(bytes.length / 8192) },
          (_, i) =>
            `<option value="${i * 8192}">Bytes ${i * 8192 + 1}–${Math.min(bytes.length, (i + 1) * 8192)}</option>`,
        ).join("");
  }
  const offset = Number(pages.value);
  const b = bytes.subarray(offset, offset + 8192);
  const mode = format.value;
  const width = mode === "hex" ? 8 : el.clientWidth < 330 ? 4 : 8;
  const out = [];
  if (mode === "ascii") {
    out.push(
      String.fromCharCode(...b)
        .replace(/\r\n/g, "\n")
        .replace(/[^\x20-\x7e\n]/g, "·"),
    );
  } else
    for (let i = 0; i < b.length; i += width) {
      const row = Array.from(b.subarray(i, i + width));
      const hex = row.map((x) => x.toString(16).padStart(2, "0")).join(" ");
      const ascii = row
        .map((x) => (x >= 32 && x <= 126 ? String.fromCharCode(x) : "·"))
        .join("");
      out.push(
        (i + offset).toString(16).padStart(4, "0") +
          "  " +
          hex.padEnd(width * 3 - 1) +
          (mode === "both" ? "  " + ascii : ""),
      );
    }
  el.querySelector("pre").textContent = b.length
    ? out.join("\n")
    : "No payload in this frame";
  el.querySelector(".row small").textContent =
    bytes.length + " B · " + (payload ? "PAYLOAD" : "FRAME");
  el.querySelector(".byteNote").textContent = [
    r.bytes.length < r.len ? "Capture truncated" : "",
    r.web === "TLS" ? "TLS bytes · no decryption" : "",
    mode === "ascii"
      ? "· marks non-printable bytes"
      : "Hex offsets from range start",
  ]
    .filter(Boolean)
    .join(" · ");
}
function activateBytes() {
  const el = document.querySelector(".bytePane");
  if (!el || el.onchange) return;
  const r = rows[selected - 1];
  if (!r) return;
  el.onchange = () => drawBytes(el, r);
  el.onchange();
}
new MutationObserver(activateBytes).observe(document.querySelector("main"), {
  childList: true,
  subtree: true,
});
function difference(a, b) {
  const fields = (r) =>
    Object.fromEntries(
      Object.entries(layers(r)).flatMap(([name, obj]) =>
        Object.entries(obj).map(([k, v]) => [name + " · " + k, v]),
      ),
    );
  const x = fields(a),
    y = fields(b);
  let changed = Math.abs(a.bytes.length - b.bytes.length);
  for (let i = 0; i < Math.min(a.bytes.length, b.bytes.length); i++)
    if (a.bytes[i] !== b.bytes[i]) changed++;
  return `<article><div class="row"><h3>Frame #${a.id} vs #${b.id} · ${changed} differing bytes</h3>${btn("pin:" + a.id, "Unpin")}</div><table><tr><th>Changed field</th><th>#${a.id}</th><th>#${b.id}</th></tr>${[
    ...new Set([...Object.keys(x), ...Object.keys(y)]),
  ]
    .filter((k) => x[k] !== y[k])
    .map(
      (k) =>
        `<tr><td>${esc(k)}</td><td>${esc(x[k] ?? "—")}</td><td>${esc(y[k] ?? "—")}</td></tr>`,
    )
    .join("")}</table></article>`;
}
function frameTools(r) {
  return `<div class="actions">${btn("star:" + r.id, stars.has(r.id) ? "★ Saved" : "☆ Bookmark")}${btn("note:" + r.id, annotations.has(r.id) ? "Edit note" : "Add note")}${btn("pin:" + r.id, pinned === r.id ? "Unpin" : "Pin to compare")}${btn("copySrc:" + r.id, "Copy source")}${btn("copyDst:" + r.id, "Copy destination")}${btn("copyFrame:" + r.id, "Copy details")}</div>`;
}
function inspect() {
  const list = packetList(),
    r = list.find((x) => x.id === selected) || list[0];
  const toolbar =
    btn("studyMode", learnMode() ? "Mode · Beginner" : "Mode · Professional") +
    " " +
    btn(
      "studyPresent",
      document.body.classList.contains("lessonScreen")
        ? "Exit presentation"
        : "Present packets",
    ) +
    " " +
    btn("onlyStars", onlyStars ? "All packets" : "★ Bookmarks · " + stars.size);
  if (!r)
    return (
      toolbar +
      "<article>No matches. Change your filters or show all packets.</article>"
    );
  selected = r.id;
  const i = list.indexOf(r),
    start = Math.floor(i / 100) * 100;
  return `<div class="row"><small>${start + 1}–${Math.min(start + 100, list.length)} OF ${list.length} MATCHES · ↑ ↓ navigate</small><div>${toolbar} ${start ? btn("row:" + list[start - 100].id, "←") : ""} ${start + 100 < list.length ? btn("row:" + list[start + 100].id, "→") : ""}</div></div>
 ${pinned && pinned !== r.id && rows[pinned - 1] ? difference(rows[pinned - 1], r) : ""}
 <div class="inspect"><article class="scroll" tabindex="0" aria-label="Packets"><table class="packetGrid"><colgroup>${widths()
   .map((w) => '<col width="' + w + '">')
   .join("")}</colgroup><thead><tr>${Object.entries(
   learnMode()
     ? {
         id: "#",
         time: "Time (s)",
         label: "Protocol",
         signals: "Flags",
         explain: "Info",
         src: "Source",
         dst: "Destination",
         len: "Bytes",
       }
     : columns,
 )
   .map(
     ([k, t], j) =>
       `<th><button data-a="sort:${k}">${t}${sortKey === k ? (ascending ? " ↑" : " ↓") : ""}</button><i data-grip="${j}"></i></th>`,
   )
   .join("")}</tr></thead><tbody>
 ${list
   .slice(start, start + 100)
   .map(
     (x) =>
       `<tr class="${x === r ? "sel" : ""}" data-a="row:${x.id}"><td>${stars.has(x.id) ? "★" : ""}${x.id}${annotations.has(x.id) ? " ✎" : ""}</td><td>${x.time}</td><td><span class="badge ${colorClass(x.label)}">${esc(x.label)}</span></td>${learnMode() ? studyCells(x) : ""}<td>${esc(x.src)}</td><td>${esc(x.dst)}</td><td>${x.len}</td></tr>`,
   )
   .join("")}</tbody></table></article>
 <article class="decoder"><small>FRAME #${r.id} · ${r.bytes.length} / ${r.len} B</small><h2>${esc(r.label)}</h2>${learnMode() ? teaching(r) : ""}${frameTools(r)}
 ${annotations.has(r.id) ? "<p>" + esc(annotations.get(r.id)) + "</p>" : ""}
 ${r.web ? groupHtml(r.web === "HTTP" ? "HTTP " + r.app.HTTP : "TLS · " + (r.app.Handshake || r.app["Record type"]), { ...r.app, Basis: r.basis }, true) : ""}
 ${r.proto === 6 ? streamPanel(r) : ""}
 ${bytePane(r)}
 ${Object.entries(layers(r))
   .filter(([name]) => !r.web || name !== "Application / protocol")
   .map(([name, o]) =>
     groupHtml(
       name,
       o,
       name === "Application / protocol" ||
         name === r.transport ||
         name === "ICMP",
     ),
   )
   .join("")}
 </article></div>`;
}
function updateFrames(scroll = false) {
  const y = $(".scroll")?.scrollTop || 0,
    x = $(".scroll")?.scrollLeft || 0;
  $("#frames").innerHTML = inspect();
  if ($(".scroll")) {
    $(".scroll").scrollTop = y;
    $(".scroll").scrollLeft = x;
    if (scroll)
      $(".scroll .sel")?.scrollIntoView({ block: "center", inline: "nearest" });
  }
}
function frameAction(a, id) {
  const n = +id,
    r = rows[n - 1];
  if (a === "sort") {
    ascending = sortKey === id ? !ascending : true;
    sortKey = id;
    selected = 0;
  }
  if (a === "star") stars.has(n) ? stars.delete(n) : stars.add(n);
  if (a === "onlyStars") {
    onlyStars = !onlyStars;
    selected = 0;
  }
  if (a === "pin") {
    pinned = pinned === n ? 0 : n;
    if (pinned) notifyUser("Select a second packet to compare");
  }
  if (a === "note") {
    const note = prompt(
      "Packet note · current session only",
      annotations.get(n) || "",
    );
    if (note !== null)
      note.trim()
        ? annotations.set(n, note.trim().slice(0, 2000))
        : annotations.delete(n);
  }
  if (a.startsWith("copy")) {
    const value =
      a === "copyFrame"
        ? JSON.stringify(layers(r), null, 2)
        : a === "copySrc"
          ? r.src
          : r.dst;
    navigator.clipboard
      .writeText(value)
      .then(() => notifyUser("Copied"))
      .catch(() => prompt("Copy this text", value));
    return;
  }
  updateFrames(a === "sort" || a === "onlyStars");
}
document.addEventListener("contextmenu", (e) => {
  const tr = e.target.closest(".packetGrid tbody tr");
  if (!tr) return;
  e.preventDefault();
  const r = rows[+tr.dataset.a.split(":")[1] - 1];
  selected = r.id;
  updateFrames();
  $("#packetMenu")?.remove();
  const menu = document.createElement("article");
  menu.id = "packetMenu";
  menu.innerHTML = "<h3>Frame #" + r.id + "</h3>" + frameTools(r);
  root.append(menu);
  menu.style.left =
    Math.max(0, Math.min(e.clientX, innerWidth - menu.offsetWidth)) + "px";
  menu.style.top =
    Math.max(0, Math.min(e.clientY, innerHeight - menu.offsetHeight)) + "px";
});
document.addEventListener("click", () => $("#packetMenu")?.remove());
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") $("#packetMenu")?.remove();
  if (
    page !== "Packets" ||
    !$("#frames") ||
    e.target.closest("input,select,textarea") ||
    !["ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)
  )
    return;
  e.preventDefault();
  const list = packetList(),
    i = list.findIndex((r) => r.id === selected);
  if (!list.length) return;
  selected =
    list[
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? list.length - 1
          : Math.min(
              list.length - 1,
              Math.max(0, i + (e.key === "ArrowUp" ? -1 : 1)),
            )
    ].id;
  updateFrames(true);
});
document.addEventListener("pointerdown", (e) => {
  const grip = e.target.closest("[data-grip]");
  if (!grip) return;
  const j = +grip.dataset.grip,
    initial = grip.parentNode.offsetWidth,
    x = e.clientX;
  grip.setPointerCapture(e.pointerId);
  grip.onpointermove = (ev) => {
    widths()[j] = Math.max(64, Math.min(620, initial + ev.clientX - x));
    document.querySelectorAll(".packetGrid col")[j].width = widths()[j];
  };
  grip.onlostpointercapture = () => (grip.onpointermove = null);
});
function hints() {
  return (
    '<datalist id="hints">' +
    [
      ...new Set([
        ...counts().map(([l]) => "proto=" + l),
        "flag=syn",
        "flag=ack",
        "flag=rst",
        "ip=4",
        "ip=6",
        "port=3389",
        "bytes>128",
        ...rows.slice(0, 100).flatMap((r) => ["src=" + r.src, "dst=" + r.dst]),
      ]),
    ]
      .map((x) => '<option value="' + esc(x) + '"></option>')
      .join("") +
    "</datalist>"
  );
}
