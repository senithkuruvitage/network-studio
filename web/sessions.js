let keptID = "",
  openedID = "";
const hasLast = () => stream.State === "Stopped" && stream.Frames > 0;
const inCapture = () => source.startsWith("Capture");
const savedList = () => data.recordings || [];
const localDate = (date) => new Date(date).toLocaleString();
function sessionBar() {
  const mode = active()
    ? "Live monitoring"
    : inCapture()
      ? "Capture results"
      : openedID
        ? "Saved capture"
        : source.startsWith("Imported")
          ? "Imported file"
          : "Demo mode";
  return `<div class="sessionbar"><div><small>${mode.toUpperCase()}</small><h2>${esc(source)}</h2></div>
 <div class="actions">${
   active()
     ? btn("Capture", "Capture controls")
     : `<select id="sessionChoice" aria-label="Switch session">
 <option value="">Switch session…</option>
 <option value="demo">Demo mode</option>
 ${data.canCapture ? '<option value="Capture">Live monitoring</option>' : ""}
 ${hasLast() ? '<option value="last">Last capture · ' + stream.Frames + " frames</option>" : ""}
 ${data.admin ? '<option value="History">Capture history</option>' : ""}
 </select>${btn("demo", "Reset dashboard")}`
 }
 ${btn("Packets", "Inspect packets →", "primary")}</div></div>`;
}
function resultsPanel() {
  if (stream.State !== "Stopped") return "";
  return `<article class="results"><div><small>CAPTURE COMPLETE</small><h3>${fmt(stream.Frames)} frames · ${fmt(stream.Bytes)} wire bytes</h3>
 <p>${!stream.Frames ? "No packets recorded." : keptID ? "Saved locally in History." : "Available until the next capture, sign-out or app exit."}</p></div>
 <div class="actions">${hasLast() ? btn("last", "View results", "primary") : ""}${btn("demo", "Return to dashboard")}${hasLast() && data.admin && !keptID ? btn("keep", "Save to History") : ""}</div></article>`;
}
function savedView() {
  return `<article><div class="row"><h3>Saved captures</h3><small>${savedList().length} / 10 LOCAL FILES</small></div>
 <p>Open saved packets in the dashboard, inspector or traffic map. Rules are applied when you open a file.</p>
 ${
   data.storageError
     ? "Unable to read the recordings folder."
     : savedList()
         .map(
           (item) =>
             `<div class="savedRow"><b>${esc(localDate(item.Date))}</b><span>${fmt(item.Frames)} frames · ${fmt(item.Size)} B on disk</span><div class="actions">${btn("reopen:" + item.ID, "Open", "primary")}${btn("erase:" + item.ID, "Delete")}</div></div>`,
         )
         .join("") ||
       "No saved files yet. After stopping a capture, choose Save to History."
 }</article>`;
}
async function sessionAction(a, id) {
  if (active() && ["last", "reopen", "keep"].includes(a))
    throw Error("Stop the active capture first.");
  if (a === "keep") {
    if (
      !hasLast() ||
      keptID ||
      !confirm(
        "Save these captured bytes as an unencrypted PCAP on this computer? Only retain data you have permission to store.",
      )
    )
      return;
    keptID = (await api("keepCapture")).data;
    notifyUser("Saved to History");
  } else if (a === "erase") {
    if (
      !confirm(
        "Delete this local PCAP permanently? Summary counts and exported copies remain.",
      )
    )
      return;
    await api("deleteCapture", { ID: id });
    if (keptID === id) keptID = "";
    if (openedID === id) await demo();
    notifyUser("Saved file deleted");
  } else {
    if (a === "reopen") {
      const record = savedList().find((r) => r.ID === id);
      if (!record) throw Error("Refresh History and try again.");
      const d = await api("readCapture", { ID: id });
      const b = Uint8Array.from(atob(d.data), (x) => x.charCodeAt(0)).buffer;
      delete d.data;
      rows = parsePcap(b);
      raw = b;
      newTrace();
      source = "Saved · " + localDate(record.Date);
      openedID = id;
    } else {
      const v = (await api("poll", { Choice: -1 })).data;
      if (v.State !== "Stopped" || !v.Data)
        throw Error("Last capture unavailable.");
      if (!inCapture()) newTrace();
      acceptStream(v);
    }
    reset();
    page = "Dashboard";
    window.scrollTo(0, 0);
  }
}
