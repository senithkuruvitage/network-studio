// Isolated replay keeps classroom traces, annotations and live captures untouched.
const research = (() => {
  let serial = 0,
    state = "Ready",
    samples = [],
    cpu = "—",
    heap = "—",
    running = false,
    sourceName = "";
  function clear() {
    serial++;
    samples = [];
    state = "Ready";
    running = false;
    sourceName = "";
    cpu = heap = "—";
  }
  function stats(k) {
    const a = samples.map((x) => x[k]).sort((a, b) => a - b);
    return a.length
      ? [
          a.reduce((s, x) => s + x, 0) / a.length,
          a[Math.ceil(0.95 * a.length) - 1],
          a[a.length - 1],
        ].map((x) => x.toFixed(3))
      : ["—", "—", "—"];
  }
  function readings() {
    const a = stats("parse"),
      b = stats("layout"),
      d = stats("next");
    return (
      '<div class="readings">' +
      [
        ["Samples", samples.length],
        ["Mean parse · ms", a[0]],
        ["P95 layout · ms", b[1]],
        ["P95 next frame · ms", d[1]],
        ["Go CPU · 1 core", cpu],
        ["Go heap", heap],
      ]
        .map(
          ([name, value]) =>
            "<div><small>" + name + "</small><b>" + value + "</b></div>",
        )
        .join("") +
      "</div>"
    );
  }
  function graph() {
    if (!samples.length) return "";
    const batches = samples.filter((_, i) => i % 10 === 0),
      peak = Math.max(0.001, ...batches.map((x) => x.next));
    const pts = batches
      .map((x, i) => [i * 8, 125 - (x.next / peak) * 120].join(","))
      .join(" ");
    return (
      '<div class="researchPlot"><div class="row"><strong>Layout to next frame callback</strong><small>Peak ' +
      peak.toFixed(2) +
      ' ms</small></div><svg viewBox="0 0 800 130" preserveAspectRatio="none"><path d="M0 5H800M0 65H800M0 125H800" stroke="currentColor" opacity=".16"/><polyline points="' +
      pts +
      '" stroke="currentColor" stroke-width="2.5" fill="none"/></svg><div class="row"><small>Batch 1</small><small>10 frames per batch · 0 ms baseline</small><small>100</small></div></div>'
    );
  }
  function panel() {
    return (
      '<section class="researchPanel"><div class="row"><div><small>RESEARCH LAB</small><h2>Packet processing benchmark</h2></div><div class="actions">' +
      (running
        ? btn("benchStop", "Stop")
        : btn("benchRun", "Run 1,000 samples", "primary") +
          (samples.length ? btn("benchExport", "Export latency CSV") : "")) +
      '</div></div><p>Replay one frame at a time from the current trace. Short traces repeat. Every 10 samples share a table layout and next-frame measurement. Stop live capture first.</p><strong id="runState">' +
      esc(state + " · " + (sourceName || rows.length + " source frames")) +
      '</strong><progress max="1000" value="' +
      samples.length +
      '"></progress><div id="readings">' +
      readings() +
      "</div>" +
      graph() +
      '<div id="trial"></div><details><summary>How to interpret these numbers</summary><p>Parse includes isolated PCAP reading, decoding and classification. Layout measures replacing ten rows and forcing browser layout. Next frame measures the wait for requestAnimationFrame after layout, not physical display latency or network RTT. Browser clocks may round short durations to zero. CPU and ending heap cover the Go backend only. Use identical traces, settings and hardware to compare runs.</p></details></section>'
    );
  }
  function stop() {
    serial++;
    running = false;
    state = "Stopped";
    render();
  }
  async function start() {
    if (running) return;
    if (active() || !rows.length || !raw)
      return notifyUser("Stop capture or load a trace before measuring.");
    clear();
    const id = serial;
    const frames = rows,
      config = rules().slice();
    const trace = new Uint8Array(classicTrace(raw)),
      little =
        new DataView(trace.buffer).getUint32(0, true) === 0xa1b2c3d4 ||
        new DataView(trace.buffer).getUint32(0, true) === 0xa1b23c4d;
    sourceName = frames.length + " source frames";
    running = true;
    state = "Measuring";
    render();
    const target = $("#trial"),
      alive = () => id === serial && target.isConnected && !document.hidden;
    try {
      const initial = (await api("metrics")).data;
      for (let j = 0; j < 100; j++) {
        if (!alive()) break;
        const batch = [],
          values = [];
        for (let k = 0; k < 10; k++) {
          const seq = j * 10 + k,
            orig = frames[seq % frames.length];
          const n = orig.bytes.length,
            buf = new Uint8Array(40 + n);
          buf.set(trace.subarray(0, 24));
          buf.set(orig.bytes, 40);
          const dv = new DataView(buf.buffer);
          dv.setUint32(32, n, little);
          dv.setUint32(36, orig.len, little);
          const t = performance.now(),
            r = parsePcap(buf.buffer)[0];
          classify(r, config);
          batch.push({
            id: seq + 1,
            frame: orig.id,
            batch: j + 1,
            parse: performance.now() - t,
          });
          values.push(
            "<tr><td>#" +
              orig.id +
              "</td><td>" +
              esc(r.label) +
              "</td><td>" +
              n +
              " B</td></tr>",
          );
        }
        const before = performance.now();
        target.innerHTML =
          "<table><thead><tr><th>Source frame</th><th>Label</th><th>Captured</th></tr></thead><tbody>" +
          values.join("") +
          "</tbody></table>";
        target.getBoundingClientRect();
        const laid = performance.now();
        await new Promise((resolve) => requestAnimationFrame(resolve));
        const next = performance.now() - laid;
        if (!alive()) break;
        for (const s of batch)
          samples.push({ ...s, layout: laid - before, next });
        $(".researchPanel progress").value = samples.length;
        if (j % 10 === 0) $("#readings").innerHTML = readings();
      }
      if (id !== serial) return;
      const last = (await api("metrics")).data;
      if (id !== serial) return;
      if (
        last.CPU >= initial.CPU &&
        initial.CPU >= 0 &&
        last.Time > initial.Time
      )
        cpu =
          (
            ((last.CPU - initial.CPU) * 100) /
            (last.Time - initial.Time)
          ).toFixed(1) + "%";
      heap = (last.Heap / 1048576).toFixed(1) + " MiB";
      state = samples.length === 1000 ? "Complete" : "Interrupted";
    } catch (e) {
      if (id === serial) state = e.message;
    } finally {
      if (id === serial) {
        running = false;
        if (page === "Analysis" && analysisTab === "Research") render();
      }
    }
  }
  function save() {
    download(
      [
        "sample_id,source_frame,batch_id,parse_ms,batch_layout_ms,batch_next_frame_ms",
        ...samples.map((s) =>
          [
            s.id,
            s.frame,
            s.batch,
            s.parse.toFixed(6),
            s.layout.toFixed(6),
            s.next.toFixed(6),
          ].join(","),
        ),
      ].join("\r\n"),
      "latency_results.csv",
    );
  }
  return { panel, start, save, stop, clear };
})();
