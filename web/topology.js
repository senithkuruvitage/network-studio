let nodeQuery = "",
  flowPick = "",
  showAll = false,
  mapspeed = 1,
  wideMap = false,
  pathsShown = [],
  mapNodes = [],
  mapOffset = 0;
const flowID = (g) => g.src + " " + g.dst;
const nodeTitle = (ip) => aliases.get(ip) || ip;
function toolsForMap(flows, groups, dominant) {
  const groupList = [
    ...new Set(
      rows
        .flatMap((r) => [r.src, r.dst])
        .filter((x) => x !== "—")
        .map(groupName9),
    ),
  ].sort();
  pathsShown = flows;
  mapNodes = [...new Set(flows.flatMap((g) => [g.src, g.dst]))];
  const labels = [...new Set(flows.map(dominant))];
  const i = flows.findIndex((g) => flowID(g) === flowPick),
    g = flows[i];
  return `<div class="actions">
 ${btn("analysisTab:Inventory", "Devices")}${btn("saveLayout9", "Save layout")}${btn("loadLayout9", "Load layout")}<select aria-label="Connections touching group" id="mapGroup9"><option value="">All groups</option>${groupList.map((g) => `<option ${mapGroup9 === g ? "selected" : ""}>${esc(g)}</option>`).join("")}</select><input id="nodeQuery" placeholder="Find address or label" aria-label="Node search" value="${esc(nodeQuery)}">${btn("lookup", "Search")}${btn("clearSearch", "Clear")}
 ${btn("allFlows", showAll ? "Top 12" : "Show all · " + groups.size)}
 ${showAll && groups.size > 80 ? btn("prevPaths", "←") + btn("nextPaths", "→") : ""}
 ${btn("fit", "Fit")}${btn("wide", wideMap ? "Exit map view" : "Full-screen map")}
 <select aria-label="Animation speed" id="mapSpeed">${[0.5, 1, 1.5, 2].map((n) => `<option value="${n}" ${mapspeed === n ? "selected" : ""}>${n}× motion</option>`).join("")}</select>
 ${flows.length ? btn("png", "Export PNG") : ""}</div>
 <div class="actions legend">${labels.map((l) => `<span class="${colorClass(l)}">${esc(l)}</span>`).join("")}</div>
 <div class="mapLayout">${g ? `<section class="flowPanel"><small>SELECTED PATH</small><h3>${esc(nodeTitle(g.src))} → ${esc(nodeTitle(g.dst))}</h3>${detailsHtml({ Source: g.src, Destination: g.dst, Frames: g.n, Bytes: g.bytes, "Avg kbit/s": sessionTime() ? ((g.bytes * 0.008) / sessionTime()).toFixed(2) : "—" })}<h3>Frame labels</h3>${detailsHtml(Object.fromEntries(g.labels))}${btn("goFlow:" + i, "Inspect packets", "primary")}${btn("device9:" + g.src, "Source details")}${btn("device9:" + g.dst, "Destination details")}${btn("unpick", "Close")}</section>` : ""}`;
}
function mapAction(a, id) {
  if (a === "goFlow") {
    selectFlow(id);
    wideMap = false;
    onlyStars = false;
  }
  if (a === "path") flowPick = flowID(pathsShown[id]);
  if (a === "unpick") flowPick = "";
  if (a === "lookup" || a === "clearSearch") {
    nodeQuery = a === "lookup" ? $("#nodeQuery").value.trim() : "";
    mapOffset = 0;
  }
  if (a === "alias") {
    const ip = mapNodes[id],
      label = prompt(
        "Device label for " + ip + " · blank removes",
        aliases.get(ip) || "",
      );
    if (label != null)
      label.trim()
        ? aliases.set(ip, label.trim().slice(0, 28))
        : aliases.delete(ip);
  }
  if (a === "allFlows") {
    showAll = !showAll;
    mapOffset = 0;
  }
  if (a === "prevPaths") mapOffset = Math.max(0, mapOffset - 80);
  if (a === "nextPaths") mapOffset += 80;
  if (a === "fit") zoom = 100;
  if (a === "wide") wideMap = !wideMap;
  render();
  if (a === "fit") $(".mapBox")?.classList.add("fit");
}
document.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.target.id === "nodeQuery") mapAction("lookup");
  if (e.key === "Escape" && wideMap && page === "Traffic map")
    mapAction("wide");
});
document.addEventListener("change", (e) => {
  if (e.target.id === "mapGroup9") {
    mapOffset = 0;
    mapGroup9 = e.target.value;
    render();
  }
  if (e.target.id === "mapSpeed") {
    mapspeed = +e.target.value;
    render();
  }
});
document.addEventListener("dblclick", (e) => {
  const node = e.target.closest(".mapBox [data-ip]");
  if (node) mapAction("alias", mapNodes.indexOf(node.dataset.ip));
});
document.addEventListener("pointerdown", (e) => {
  const box = e.target.closest(".mapBox");
  if (!box || e.target.closest("g")) return;
  const x = box.scrollLeft + e.clientX,
    y = box.scrollTop + e.clientY;
  box.setPointerCapture(e.pointerId);
  box.onpointermove = (m) => box.scrollTo(x - m.clientX, y - m.clientY);
  box.onlostpointercapture = () => (box.onpointermove = null);
});
function exportGraph(png) {
  const original = $(".mapBox svg"),
    svg = original.cloneNode(true);
  const nodes = original.querySelectorAll("path,rect,text");
  svg.querySelectorAll("path,rect,text").forEach((el, i) => {
    const style = getComputedStyle(nodes[i]);
    el.setAttribute("fill", style.fill);
    el.setAttribute("stroke", style.stroke);
  });
  svg.querySelectorAll("circle").forEach((n) => n.remove());
  const h = svg.viewBox.baseVal.height;
  svg.setAttribute("width", 1020);
  svg.setAttribute("height", h);
  const xml = new XMLSerializer().serializeToString(svg);
  if (!png) return download(xml, "Network-Studio-map.svg");
  const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml" }));
  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1020;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = getComputedStyle(document.body).backgroundColor;
    ctx.fillRect(0, 0, 1020, h);
    ctx.drawImage(img, 0, 0);
    URL.revokeObjectURL(url);
    canvas.toBlob((blob) =>
      blob
        ? download(blob, "Network-Studio-map.png")
        : notifyUser("PNG unavailable"),
    );
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    notifyUser("Export failed. Try SVG.");
  };
  img.src = url;
}
