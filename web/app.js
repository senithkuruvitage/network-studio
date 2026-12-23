const $ = (s) => document.querySelector(s),
  root = $("main");
const key = location.hash.slice(1) || sessionStorage.keyLocal;
sessionStorage.keyLocal = key;
history.replaceState(null, "", "/");
let data = {},
  token = sessionStorage.session || "",
  page = "Dashboard",
  current = 0,
  step = 0,
  feedback = "",
  devices = [],
  sample = "",
  busy = false;
const esc = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const btn = (a, label, c = "") =>
  `<button class="${c}" data-a="${a}">${label}</button>`;
const logo =
  '<div class="brand"><img src="mark.png" width="38" alt=""> Network Studio</div>';
const field = (k, l, t = "text") =>
  `<label>${l}<input name="${k}" type="${t}" required ${t === "password" ? 'minlength="12"' : ""}></label>`;
async function api(Action, p = {}) {
  const sentToken = token;
  const r = await fetch("/api", {
    method: "POST",
    signal: AbortSignal.timeout(15000),
    headers: { "X-Local": key, "X-Session": token },
    body: JSON.stringify({ Action, ...p }),
  });
  if (!r.ok) throw Error("Please reopen Network Studio.");
  const d = await r.json();
  if (d.error) throw Error(d.error);
  if (Action === "ping") {
    if (d.revoked && token === sentToken && data.name && !busy) {
      $("dialog[open]")?.close();
      clearPrivate();
      token = "";
      sessionStorage.removeItem("session");
      data = {};
      page = "Dashboard";
      render();
    }
    return;
  }
  if (d.token) sessionStorage.session = token = d.token;
  if (Action !== "poll" && Action !== "metrics") data = d;
  return d;
}
function credentials(a) {
  if (a === "create")
    return '<form id="create" autocomplete="off"><label>New username<input name="Name" required autocomplete="off"></label><label>New password · 12+ characters<input type="password" name="Password" autocomplete="new-password" minlength="12" required></label><button class="primary">Create user</button></form>';
  return `<form id="${a}">${field("Name", "Username")}${field("Password", "Password · 12+ characters", "password")}<button class="primary">${a === "login" ? "Sign in →" : a === "setup" ? "Create administrator →" : "Create user"}</button></form>`;
}
function login() {
  root.innerHTML = signIn();
}
let rows = [],
  source = "Synthetic demo",
  query = "",
  chosen = "All",
  selected = 0,
  raw = null;
async function demo(showcase = false) {
  newTrace();
  openedID = "";
  zoom = 100;
  raw = await (
    await fetch(showcase ? "/showcase.bin" : "/sample.bin")
  ).arrayBuffer();
  rows = parsePcap(raw);
  source = showcase ? "Synthetic · protocol demo" : "Synthetic demo";
  reset();
}
function reset() {
  mapFilter = "All";
  family = "";
  query = "";
  onlyStars = false;
  endpoint = "";
  chosen = "All";
  selected = 0;
}
const rules = () => data.protocols || [];
const sum = (rs) => rs.reduce((s, r) => s + r.len, 0);
const counts = () => {
  let m = new Map();
  for (let r of rows) m.set(r.label, (m.get(r.label) || 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1]);
};
const fmt = (n) => n.toLocaleString("en-US");
function overview(reportOnly = false, c = counts()) {
  const b = Array(30).fill(0),
    duration = Math.max(
      !reportOnly && active() && inCapture() ? sessionTime() : 0,
      ...rows.map((r) => +r.time),
    );
  const t0 = reportOnly ? 0 : rangeStart(duration),
    span = duration - t0;
  for (let r of rows) {
    if (+r.time < t0) continue;
    if (
      !reportOnly &&
      endpoint &&
      (direction === "out" ? r.src : r.dst) !== endpoint
    )
      continue;
    b[
      Math.min(29, Math.max(0, Math.floor(((+r.time - t0) * 30) / (span || 1))))
    ] += !reportOnly && chartFrames ? 1 : r.len;
  }
  const top = Math.max(1, ...b);
  const chart = b
    .map(
      (n, i) =>
        `<rect x="${i * 20}" y="${154 - (144 * n) / top}" rx="4" width="13" height="${(144 * n) / top}" fill="${n === top ? "#14b8a6" : "#3974e7"}"><title>${fmt(n)} bytes</title></rect>`,
    )
    .join("");
  if (reportOnly)
    return `<div class="charts"><article><h3>Wire bytes over time</h3><svg viewBox="0 0 600 160">${chart}</svg><footer>0 s · Peak ${fmt(Math.max(...b))} B · ${duration.toFixed(2)} s</footer></article><article><h3>Protocol mix</h3>${ring(c, true)}</article></div>`;
  return `${page === "Dashboard" ? sessionBar() : btn("Packets", "Inspect packets →")}
 ${sessionMeta()}${metricCards(c)}
 <div class="charts"><article>${volumePlot(b, span, t0)}</article>
 <article><div class="row"><h3>Protocol mix</h3>${btn("analysisTab:Protocols", "All labels")}</div>${ring(c)}</article></div>
 ${visibleWidget("statistics") ? statsView() : ""}
 ${visibleWidget("endpoints") ? `<div class="pair">${ranks("src", "Top sources")}${ranks("dst", "Top destinations")}</div>` : ""}
 ${visibleWidget("shortcuts") ? `<article><div class="row"><h3>${data.admin ? "Administration" : "Analysis workspace"}</h3><small>${rules().length} ACTIVE RULES</small></div><div class="actions">${data.admin ? btn("Users", "Users · " + data.users.length) + btn("Protocols", "Manage protocols") + btn("Capture", "Capture traffic") : btn("Protocols", "Protocol rules") + btn("Packets", "Inspect frames")}${btn("csv", "Export CSV")}</div></article>` : ""}`;
}
function filtered() {
  return rows.filter(
    (r) => (chosen === "All" || r.label === chosen) && matches(r, query),
  );
}
function content() {
  switch (page) {
    case "Training Studio":return "<div id=training></div>";
    case "About":
    case "Diagnostics":
      return supportPage();
    case "Analysis":
      return analytics();
    case "Dashboard":
      return overview();
    case "Packets":
      return `<div class="actions"><input id="q" list="hints" value="${esc(query)}" placeholder="Filter · proto=tcp flag=syn"><select id="kind">${["All", ...counts().map((x) => x[0])].map((n) => `<option ${n === chosen ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>${btn("csv", "Export CSV")}${raw ? btn("pcap", source === "Imported PCAPNG" ? "Save original PCAPNG" : "Save PCAP") : ""}</div><small>Combine filters · src=192.0.2.1 &nbsp; dst=198.51.100.1 &nbsp; port=3389 &nbsp; ip=6 &nbsp; bytes&gt;64</small>${hints()}<section id="frames">${inspect()}</section>`;
    case "Protocols":
      return `<p>Rules label packets across the dashboard and inspector. IP rules take priority, followed by HTTP and TLS payload recognition, then port hints.</p>${data.admin ? `<form id="add" class="actions"><input required name="Name" placeholder="Protocol name" maxlength="24"><select name="Kind"><option>TCP</option><option>UDP</option><option value="BOTH">TCP + UDP</option><option value="IP">IP protocol</option></select><input name="Number" placeholder="Port or IP number" type="number" required min="0" max="65535"><button class="primary">+ Add protocol</button></form>` : ""}<article><table><thead><tr><th>Protocol</th><th>Match</th><th>Number</th><th>State</th><th></th></tr></thead><tbody>${[
        ...rules(),
        ...(data.archive || []),
      ]
        .map((i) => {
          let on = rules().includes(i);
          return `<tr><td><b>${esc(i.Name)}</b></td><td>${i.Kind === "BOTH" ? "TCP + UDP" : i.Kind === "IP" ? "IP protocol" : i.Kind + " port"}</td><td>${i.Number}</td><td>${on ? "Active" : "Removed"}</td><td>${data.admin ? btn((on ? "remove:" : "restore:") + i.ID, on ? "Remove" : "Restore", "link") : ""}</td></tr>`;
        })
        .join("")}</tbody></table></article>`;
    case "Users":
      return manage();
    case "Capture":
      return captureView();
    case "Report":
      return designedReport();
    case "Practical tests": return practical.view();
    case "CLI":
      return terminal();
    case "Traffic map":
      return trafficMap();
    case "Activity":
      return eventPage();
    case "Settings":
      return supportPage() + preferences() + extraSettings();
    case "Notifications":
      return (
        btn("analysisTab:Alerts", "Alert center", "primary") +
        ("<article><h2>Session notifications</h2>" +
          (notes
            .map(
              ([t, m]) =>
                '<div class="detail">' + esc(t) + "<b>" + esc(m) + "</b></div>",
            )
            .join("") || "No updates in this session.") +
          "</article>")
      );
    case "History":
      return (
        savedView() +
        "<article><h3>Capture summaries</h3><p>Last 30 saved summaries on this device. Summaries contain counts only.</p>" +
        (data.history || [])
          .map(
            (h) =>
              '<div class="detail">' +
              esc(h.Date) +
              "<b>" +
              h.Frames +
              " frames · " +
              fmt(h.Bytes) +
              " B</b></div>",
          )
          .join("") +
        "</article>"
      );
  }
}
let previousView = "";
function render() {
  training.detach();
  document.body.classList.toggle(
    "dark",
    !!data.name && localStorage["dark" + data.name] === "1",
  );
  document.body.classList.toggle(
    "compact",
    localStorage["compact" + data.name] === "1",
  );
  if (!data.name) {
    login();
    passwordTools();
    return;
  }
  rows.forEach((r) => classify(r, rules()));
  document.body.classList.toggle("mini", localStorage.mini === "1");
  document.body.classList.toggle("still", localStorage.motion === "off");
  if (privacy) {
    document.body.classList.remove("lessonScreen");
    root.innerHTML = publicView();
    return;
  }
  const scroll = $("aside nav")?.scrollTop || 0;
  if(page!=="Packets")document.body.classList.remove("lessonScreen");
  root.innerHTML = shell();
  if(page==="Training Studio") training.mount($("#training"));
  $("aside nav").scrollTop = scroll;
  if (previousView !== page) $(".view").classList.add("enter");
  previousView = page;
  passwordTools();
  scrollCLI();
}
function download(buf, name) {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([buf]));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
async function run(f) {
  if (busy) return;
  busy = true;
  try {
    await f();
    render();
  } catch (e) {
    alert(e.message);
    if ($("#status")) $("#status").textContent = "";
    if (e.message.includes("Sign in again")) {
      clearPrivate();
      data = {};
      page = "Dashboard";
      render();
    }
  } finally {
    busy = false;
  }
}
root.onsubmit = (e) => {
  e.preventDefault();
  let a = e.target.id,
    p = Object.fromEntries(new FormData(e.target));
  run(async () => {
    if (a === "command") {
      await execute($("#cmd").value);
      return;
    }
    if (a === "change" && p.Password !== p.Confirm)
      throw Error("Passwords do not match.");
    if (a === "add") {
      p.Number = +p.Number;
      p.Name = p.Name.trim().toUpperCase();
      p = { Item: p };
    }
    if (editor && ["password", "rename"].includes(a)) p.ID = editor;
    await api(a, p);
    if (a !== "login" && a !== "setup") notifyUser("Saved · " + a);
    editor = "";
    if (a === "setup") alert("Admin created. Sign in to add user accounts.");
    if (a === "create") alert("User created.");
    if (a === "login") {
      activityAt = Date.now();
      page = "Dashboard";
      await demo();
    }
    if (a === "add") reset();
  });
};
root.oninput = (e) => {
  if(e.target.id==="modelInput")return practical.change(e.target);
  if (e.target.id === "q") {
    query = e.target.value;
    selected = 0;
    $("#frames").innerHTML = inspect();
  }
};
root.onchange = (e) => {
  if (e.target.id === "endpoint") {
    endpoint = e.target.value;
    render();
    return;
  }
  if (e.target.id === "sessionChoice" && e.target.value) {
    const choice = e.target.value;
    if (choice === "last") return run(() => sessionAction("last"));
    return document.querySelector('aside [data-a="' + choice + '"]').click();
  }
  if (e.target.id === "family") {
    family = e.target.value;
    render();
    return;
  }
  if (e.target.id === "mapfilter") {
    mapFilter = e.target.value;
    render();
    return;
  }
  if (e.target.id === "kind") {
    chosen = e.target.value;
    selected = 0;
    $("#frames").innerHTML = inspect();
  }
  if (e.target.id === "upload" && e.target.files[0])
    run(async () => {
      const file = e.target.files[0];
      if (file.size > 33554432) throw Error("32 MiB maximum");
      let b = await file.arrayBuffer();
      const classic = classicTrace(b);
      rows = parsePcap(classic);
      raw = b;
      newTrace();
      openedID = "";
      source = classic === b ? "Imported PCAP" : "Imported PCAPNG";
      reset();
      page = "Packets";
    });
};
root.onclick = (e) => {
  const cmd = e.target.closest("[data-a]")?.dataset.a;
  if (!cmd) return;
  let [a, ...args] = cmd.split(":");
  const id = args.join(":");
  if(["labRun","labInspect","labPick"].includes(a))return practical.action(a,id);
  if(a==="Training Studio")return run(async()=>{await training.load();page=a;window.scrollTo(0,0)});
  if (a === "evidence" || a.endsWith("9")) return action9(a, id);
  if (a === "removeUser" || a === "logins") {
    if (!busy && data.admin) accountDialog(id, a === "removeUser");
    return;
  }
  if (a==="studyMode"){document.body.classList.remove("lessonScreen");localStorage["learn:"+data.name]=learnMode()?"no":"yes";sortKey="id";ascending=true;updateFrames();return}
  if(a==="studyPresent"){document.body.classList.toggle("lessonScreen");updateFrames();return}
  if(a==="benchRun")return research.start();
  if(a==="benchExport")return research.save();
  if(a==="benchStop")return research.stop();
  if (a === "privacy") {
    privacy = !privacy;
    $("#toast").hidden = true;
    page = "Dashboard";
    reset();
    window.scrollTo(0, 0);
    render();
    return;
  }
  if (a === "analysisTab") {
    analysisTab = id;
    wideMap = false;
    window.scrollTo(0, 0);
    page = "Analysis";
    render();
    return;
  }
  if (a === "baseline") {
    reference = { name: source, t: totals(rows) };
    render();
    return;
  }
  if (a === "backup") return backupWorkspace();
  if (a === "setLimit") {
    localStorage["limit:" + data.name] = Math.max(0, +$("#limit").value);
    notifyUser("Alert threshold saved");
    return;
  }
  if (a === "ratePlot") {
    rateMode = true;
    chartFrames = false;
    render();
    return;
  }
  if (
    [
      "star",
      "pin",
      "sort",
      "note",
      "onlyStars",
      "copySrc",
      "copyDst",
      "copyFrame",
    ].includes(a)
  )
    return frameAction(a, id);
  if (a === "inbound" || a === "outbound") {
    direction = a === "inbound" ? "in" : "out";
    render();
    return;
  }
  if (a === "bytesPlot" || a === "framesPlot") {
    rateMode = false;
    chartFrames = a === "framesPlot";
    render();
    return;
  }
  if (a === "clearBrand") {
    localStorage.removeItem("org:" + data.name);
    localStorage.removeItem("logo:" + data.name);
    render();
    return;
  }
  if (a === "saveLog") return download(lines.join("\n"), "Network-Studio-CLI.txt");
  if (a === "copyLog")
    return navigator.clipboard
      .writeText(lines.join("\n"))
      .then(() => notifyUser("CLI output copied"))
      .catch(() => notifyUser("Copy unavailable · use Export"));
  if (a === "zoomIn" || a === "zoomOut") {
    zoom = Math.max(75, Math.min(250, zoom + (a === "zoomIn" ? 25 : -25)));
    render();
    return;
  }
  if (["saveMap", "png"].includes(a)) return exportGraph(a === "png");
  if (
    [
      "goFlow",
      "path",
      "unpick",
      "lookup",
      "clearSearch",
      "alias",
      "allFlows",
      "prevPaths",
      "nextPaths",
      "fit",
      "wide",
    ].includes(a)
  )
    return mapAction(a, id);
  if (["last", "reopen", "erase", "keep"].includes(a))
    return run(() => sessionAction(a, id));
  if (a === "quick") return run(() => execute(e.target.textContent));
  if (a === "collapse" || a === "motion") {
    let k = a === "collapse" ? "mini" : "motion";
    localStorage[k] =
      k === "mini"
        ? localStorage[k] === "1"
          ? "0"
          : "1"
        : localStorage[k] === "off"
          ? "on"
          : "off";
    render();
    return;
  }
  if (a === "grant")
    return run(async () => {
      if (confirm("Change capture permission and sign this user out?")) {
        await api("grant", { ID: id });
        notifyUser("Capture permission changed");
      }
    });
  if (a === "diagnose")
    return run(async () => {
      diag = (await api("diagnose")).data;
    });
  if (a === "logFilter") {
    loginOnly = !loginOnly;
    render();
    return;
  }
  if (a === "row") {
    let pos = e.target.closest("tr") ? $(".scroll").scrollTop : 0;
    selected = +id;
    $("#frames").innerHTML = inspect();
    $(".scroll").scrollTop = pos;
    return;
  }
  if (active() && ["demo", "showcase", "import"].includes(a))
    return alert("Stop the active capture first.");
  if (a === "import") return $("#upload").click();
  run(async () => {
    if (a === "print") {
      window.print();
      return;
    }
    if (a === "theme" || a === "compact") {
      const k = (a === "theme" ? "dark" : "compact") + data.name;
      localStorage[k] = localStorage[k] === "1" ? "0" : "1";
      return;
    }
    if (a === "toggle") {
      if (confirm("Change account access and sign out this user?"))
        await api(a, { ID: id });
      return;
    }
    if (["rename", "password", "cancel"].includes(a)) {
      mode = a;
      editor = id || "";
      return;
    }
    if (a === "logout") {
      clearPrivate();
      editor = "";
    }
    if (a === "full") {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } else if (a === "demo" || a === "showcase") {
      await demo(a === "showcase");
      window.scrollTo(0, 0);
      page = "Dashboard";
    } else if (a === "focus") {
      onlyStars = false;
      chosen = id;
      query = "";
      selected = 0;
      page = "Packets";
    } else if (a === "remove" || a === "restore") {
      if (
        a === "restore" ||
        confirm("Remove this rule for all users? You can restore it later.")
      ) {
        await api(a, { ID: id });
        reset();
      }
    } else if (a === "logout") {
      await api(a);
      sessionStorage.removeItem("session");
      token = "";
      devices = [];
      rows = [];
      raw = null;
      page = "Dashboard";
    } else if (a === "quit") {
      await api(a);
      sessionStorage.clear();
      root.innerHTML =
        "<article>Network Studio closed. You can close this window.</article>";
      data = {};
      location.replace("about:blank");
    } else if (a === "interfaces") {
      devices = (await api(a)).data;
      if (!devices.length) alert("No interfaces available.");
    } else if (a === "capture") {
      if (
        hasLast() &&
        !keptID &&
        !confirm(
          "Starting a new capture will replace the last unsaved capture. Continue?",
        )
      )
        return;
      if (!(await askCapture())) return;
      $("#status").textContent = "Capturing…";
      acceptStream(
        (await api(a, { Device: $("#device").value, Snap: +$("#snap").value }))
          .data,
      );
      keptID = "";
      newTrace();
      reset();
    } else if (["pause", "resume", "stop"].includes(a)) {
      acceptStream((await api(a)).data);
      if (a === "stop") window.scrollTo(0, 0);
      notifyUser("Capture · " + stream.State);
    } else if (a === "open") {
      const { data: count } = await api(a);
      notifyUser("Wireshark snapshot opened · " + count + " frames");
    } else if (a === "pcap")
      download(
        raw,
        source === "Imported PCAPNG" ? "network-studio.pcapng" : "network-studio.pcap",
      );
    else if (a === "csv") {
      const cols = [
        "id",
        "time",
        "label",
        "src",
        "dst",
        "sport",
        "dport",
        "len",
        "basis",
      ];
      download(
        [
          cols.join(","),
          ...packetList().map((r) =>
            cols
              .map(
                (k) =>
                  '"' +
                  String(r[k] ?? "")
                    .replace(/^[=+@-]/, "'$&")
                    .replaceAll('"', '""') +
                  '"',
              )
              .join(","),
          ),
        ].join("\r\n"),
        "network-studio.csv",
      );
    } else {
      if (a === "Users" || a === "Activity") await api("state");
      page = a;
      window.scrollTo(0, 0);
      reset();
    }
  });
};
document.onfullscreenchange = () => {
  if (!busy && data.name) render();
};
setInterval(() => api("ping").catch(() => {}), 30000);
run(async () => {
  await api("state");
  if (data.name) {
    await demo();
    if (data.canCapture) {
      const v = (await api("poll", { Choice: -1 })).data;
      if (v.State !== "Idle") acceptStream(v);
    }
  }
});
window.addEventListener("pagehide", () => {
  fetch("/api", {
    method: "POST",
    headers: { "X-Local": key },
    body: JSON.stringify({ Action: "closing" }),
    keepalive: true,
  }).catch(() => {});
});
window.addEventListener("pageshow", () =>
  setTimeout(() => api("ping").catch(() => {}), 1400),
);

setTimeout(() => $("#splash").remove(), 850);

document.addEventListener("keydown", (e) => {
  if (
    privacy ||
    !data.name ||
    busy ||
    !e.altKey ||
    !/^[1-5]$/.test(e.key) ||
    $("dialog[open]")
  )
    return;
  e.preventDefault();
  page = ["Dashboard", "Packets", "Traffic map", "CLI", "Report"][+e.key - 1];
  reset();
  render();
  window.scrollTo(0, 0);
});
document.addEventListener("change", (e) => {
  const el = e.target,
    account = data.name;
  if (el.id === "org") localStorage["org:" + account] = el.value.trim();
  if (el.id === "badge" && el.files[0]) {
    const f = el.files[0];
    if (!["image/png", "image/jpeg"].includes(f.type) || f.size > 200000)
      return notifyUser("Choose a PNG or JPEG under 200 KB.");
    const reader = new FileReader();
    reader.onload = () => {
      if (account !== data.name) return;
      try {
        localStorage["logo:" + account] = reader.result;
        notifyUser("Report logo saved");
      } catch {
        notifyUser("Local storage full");
      }
    };
    reader.readAsDataURL(f);
  }
});

function passwordTools() {
  for (const form of root.querySelectorAll("form")) {
    const fields = form.querySelectorAll("input[type=password]");
    if (!fields.length || form.querySelector(".reveal")) continue;
    const control = document.createElement("label");
    control.className = "reveal";
    control.innerHTML = '<input type="checkbox">Show password<span></span>';
    const check = control.querySelector("input");
    check.onchange = () =>
      fields.forEach((el) => (el.type = check.checked ? "text" : "password"));
    fields[fields.length - 1].parentElement.after(control);
    if (form.id !== "login" && form.elements.Password) {
      const field = form.elements.Password;
      field.addEventListener("input", () => {
        const n = field.value.length;
        control.lastChild.textContent =
          n < 12 ? " · " + n + " / 12 minimum" : " · " + n + " characters";
      });
    }
  }
}
let activityAt = Date.now();
for (const ev of ["keydown", "pointerdown", "wheel"])
  document.addEventListener(ev, () => (activityAt = Date.now()), true);
setInterval(() => {
  if (!data.name || Date.now() - activityAt < 30 * 60 * 1000 || busy) return;
  $("dialog[open]")?.close("no");
  run(async () => {
    clearPrivate();
    data = {};
    page = "Dashboard";
    try {
      await api("logout");
    } finally {
      token = "";
      sessionStorage.removeItem("session");
      data = {};
      render();
    }
  });
}, 10000);
// Limit vertical drags to each side of the diagram. Refresh restores rank order.
document.addEventListener("pointerdown", (event) => {
  const node = event.target.closest(".mapBox [data-node]");
  if (!node || event.button !== 0 || stream.State === "Running") return;
  const svg = node.ownerSVGElement;
  const from = node.dataset.node.startsWith("s");
  node.setPointerCapture(event.pointerId);
  node.onpointermove = (e) => {
    const y = Math.round(
      Math.max(
        22,
        Math.min(
          svg.viewBox.baseVal.height - 22,
          new DOMPoint(e.clientX, e.clientY).matrixTransform(
            svg.getScreenCTM().inverse(),
          ).y,
        ),
      ),
    );
    positions9[(from ? "s" : "d") + node.dataset.ip] =
      y / svg.viewBox.baseVal.height;
    node.querySelector("text").setAttribute("y", y + 5);
    node.querySelector("rect").setAttribute("y", y - 21);
    node
      .querySelector("g")
      .setAttribute(
        "transform",
        "translate(" + (from ? 12 : 766) + " " + (y - 8) + ")",
      );
    for (const edge of svg.querySelectorAll("g[data-a]")) {
      if (edge.dataset[from ? "from" : "to"] !== node.dataset.node) continue;
      const path = edge.querySelector("path");
      const d = path.getAttribute("d").split(" ");
      for (const i of from ? [1, 3] : [5, 7]) d[i] = String(y);
      path.setAttribute("d", d.join(" "));
      edge.querySelector("animateMotion").setAttribute("path", d.join(" "));
    }
  };
  node.onlostpointercapture = () => (node.onpointermove = null);
});

function openTrainingSample(){
  return run(async()=>{
    if(active())throw Error("Stop capture first.")
    await demo(true)
    page="Packets"
    window.scrollTo(0,0)
  })
}
function openPracticalTests(){
 page="Practical tests"
 window.scrollTo(0,0)
 render()
}
