const templates9 = [
  "Custom",
  "Executive summary",
  "Network performance",
  "Protocol analysis",
  "Troubleshooting",
  "Bandwidth usage",
  "Session comparison",
  "Device inventory",
  "Daily",
  "Weekly",
  "Monthly",
];
let reportType9 = "Custom",
  reviewer9 = "",
  ref9 = "";
const private9 = () => localStorage["privatePDF:" + data.name] === "on";
function reportTools9(mask) {
  if (mask && ["Session comparison", "Device inventory"].includes(reportType9))
    reportType9 = "Executive summary";
  return `<div class="actions"><select id="template9" aria-label="Report template">${templates9.map((t) => `<option ${mask && ["Session comparison", "Device inventory"].includes(t) ? "disabled" : ""} ${reportType9 === t ? "selected" : ""}>${t}</option>`).join("")}</select>
 ${btn("snapshot9", "Save totals")}${btn("excel9", "Excel XML")}${btn("json9", "JSON")}</div>
 ${mask ? "" : `<label>Reviewer<input id="reviewer9" maxlength="60" value="${esc(reviewer9)}"></label>`}
 <p>Templates set their own sections. Choose Custom for individual controls. Period reports use saved totals by save date.</p>`;
}
function reportBody9(sheet, mask) {
  const t = reportType9;
  if (t === "Custom") return;
  const m = study(),
    head = sheet
      .querySelector(".row")
      .outerHTML.replace(/TRAFFIC REPORT · [A-Z0-9]+/, "TRAFFIC REPORT"),
    graph = sheet.querySelector(".charts").outerHTML;
  const chunks = [];
  const add = (title, html) => chunks.push([title, html]);
  if (t === "Executive summary" || t === "Network performance") {
    add(
      "Measured performance",
      table8(
        ["Measure", "Value"],
        Object.entries(checks).map(([k, [n, u]]) => [
          n,
          displayMetric(m.values[k], u),
        ]),
      ),
    );
    add("Session overview", graph);
  }
  if (
    ["Executive summary", "Network performance", "Troubleshooting"].includes(t)
  )
    add(
      "Findings and recommendations",
      m.issues.length
        ? table8(
            ["Severity", "Measurement", "Review", ...(mask ? [] : ["Frames"])],
            m.issues.map((x) => [
              x.severity,
              x.title + " " + displayMetric(x.value, x.unit) + " > " + x.limit,
              x.advice,
              ...(mask ? [] : [x.frames.join(", ")]),
            ]),
          )
        : "<p>No limits exceeded in available measurements.</p>",
    );
  if (t === "Protocol analysis")
    add("Protocol breakdown", graph + sheet.querySelector("table").outerHTML);
  if (t === "Bandwidth usage") {
    const bins = Array(12).fill(0),
      dt = chartEnd() / 12;
    for (const r of rows)
      bins[Math.max(0, Math.min(11, Math.floor(+r.time / (dt || 1))))] += r.len;
    add(
      "Traffic by interval",
      graph +
        table8(
          ["Start (s)", "Wire bytes", "kbit/s"],
          bins.map((n, i) => [
            (dt * i).toFixed(3),
            n,
            dt ? ((n * 0.008) / dt).toFixed(3) : "—",
          ]),
        ),
    );
  }
  if (t === "Device inventory" && !mask)
    add(
      "Observed addresses",
      table8(
        [
          "Address",
          "Label",
          "Type",
          "Group",
          "Sent B",
          "Received B",
          "Manufacturer",
        ],
        inventory9().map((h) => [
          h.ip,
          nodeTitle(h.ip),
          devices9[h.ip]?.type || "Unknown",
          groupName9(h.ip),
          h.sent,
          h.received,
          devices9[h.ip]?.manufacturer || "—",
        ]),
      ),
    );
  if (t === "Session comparison" && !mask) {
    const temp = document.createElement("div");
    temp.innerHTML = compareSession();
    add(
      "Baseline and current session",
      temp.querySelector("table")?.outerHTML ||
        "<p>Choose a baseline under Analysis → Compare.</p>",
    );
  }
  if (["Daily", "Weekly", "Monthly"].includes(t)) {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    if (t === "Weekly")
      start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    if (t === "Monthly") start.setDate(1);
    const list = read9("snapshots", []).filter((x) => x.at >= +start);
    add(
      "Saved summaries",
      `<p>${list.length} snapshots · Counts may include overlapping traces. This period starts at local midnight on the first day, Monday for weekly reports.</p>` +
        table8(
          ["Saved", "Source", "Frames", "Bytes", "Span (s)"],
          list.map((x, i) => [
            mask ? i + 1 : localDate(x.at),
            x.kind,
            x.n,
            x.bytes,
            x.duration,
          ]),
        ),
    );
  }
  if (!ref9) ref9 = crypto.randomUUID().slice(0, 8).toUpperCase();
  sheet.innerHTML =
    head +
    `<section class="cover9"><small>CONFIDENTIAL · PL-${ref9}</small><h2>${esc(t)}</h2>
 <p>${mask ? "Aggregate report · Identifiers omitted" : "Prepared by " + esc(data.display || data.name) + " · Reviewed by " + esc(reviewer9 || "Pending") + " · " + esc(source)}</p>
 <p>${chunks.map(([n], i) => i + 1 + ". " + n).join("   /   ")}</p></section>` +
    chunks.map(([n, h]) => "<h3>" + n + "</h3>" + h).join("") +
    "<p>Confidential · Measurements reflect the available sample. A dash indicates missing evidence.</p>";
}
function reportAction9(a) {
  if (a === "snapshot9") {
    const list = read9("snapshots", []).filter((x) => x.id !== session9);
    list.unshift({
      id: session9,
      at: Date.now(),
      kind: source.startsWith("Synthetic")
        ? "Demo"
        : inCapture()
          ? "Capture"
          : "Import",
      bytes: sum(rows),
      n: rows.length,
      duration: sessionTime().toFixed(2),
    });
    if (save9("snapshots", list.slice(0, 120))) {
      render();
      notifyUser("Summary saved · latest 120 sessions retained");
    }
    return;
  }
  const lines = [];
  const sheet = $(".report");
  for (const el of sheet.querySelectorAll(
    "h2,h3,p,tr,.brand,small,footer,.detail,.mix,.statline div",
  )) {
    if (el.closest(".statline") && el.tagName === "SMALL") continue;
    lines.push(
      el.tagName === "TR"
        ? [...el.cells].map((x) => x.innerText)
        : [el.innerText],
    );
  }
  if (a === "json9")
    return download(
      JSON.stringify(
        { template: reportType9, private: private9(), rows: lines },
        null,
        2,
      ),
      "Network-Studio-report.json",
    );
  if (a === "excel9") {
    const xml =
      '<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="Network Studio"><Table><Column ss:Width="220" ss:Span="7"/>' +
      lines
        .map(
          (line) =>
            "<Row>" +
            line
              .map(
                (x) =>
                  '<Cell><Data ss:Type="String">' + esc(x) + "</Data></Cell>",
              )
              .join("") +
            "</Row>",
        )
        .join("") +
      "</Table></Worksheet></Workbook>";
    download(xml, "Network-Studio-report.xml");
  }
}
document.addEventListener("change", (e) => {
  const { id, value } = e.target;
  if (id === "reviewer9") {
    reviewer9 = value;
    const s = $(".cover9 p");
    if (s && !private9())
      s.textContent =
        "Prepared by " +
        (data.display || data.name) +
        " · Reviewed by " +
        (reviewer9 || "Pending") +
        " · " +
        source;
  }
  if (id === "template9") {
    reportType9 = value;
    ref9 = "";
    render();
  }
  if (id === "group9") {
    group9 = value;
    selectedIP9 = "";
    hostPage9 = 0;
    render();
  }
});
