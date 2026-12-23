// Keep observations separate from the successful completion of a local test.
const practical = (() => {
  const topics = [
    [
      "tcp",
      "TCP echo",
      "Connection setup",
      "Watch a client connect to a temporary local listener. It sends 28 bytes, checks the echo and closes the connection.",
      "Find SYN, SYN + ACK and ACK in the TCP details. Which side initiated the connection?",
    ],
    [
      "udp",
      "UDP echo",
      "Datagram exchange",
      "Send one datagram to a local listener and check the returning bytes.",
      "Compare the two directions. Where is the connection handshake you saw with TCP?",
    ],
    [
      "http",
      "HTTP",
      "Read a request",
      "Request /welcome from a temporary HTTP server. Look in Payload viewer → ASCII for the path.",
      "Find the request and the 200 OK response. What can a packet observer read?",
    ],
    [
      "https",
      "HTTPS",
      "Compare with HTTP",
      "Request the same resource using TLS 1.3 and a temporary, locally trusted certificate. Network Studio checks the server identity before accepting the response.",
      "Compare the packet bytes with HTTP. The test client reports the status after decryption. The HTTP path is protected in the trace.",
    ],
    [
      "ipv6",
      "IPv6 loopback",
      "Change address family",
      "Repeat the TCP echo test using ::1. IPv6 must be enabled on the computer.",
      "Open the IP layer. What replaces 127.0.0.1 on both ends of this connection?",
    ],
    [
      "dns",
      "DNS",
      "Resolve a name",
      "Follow a simulated A record lookup for demo.example. Explore the cache lifetime without contacting a resolver.",
      "Compare second 299 with second 300. When must the resolver refresh this answer?",
    ],
    [
      "loss",
      "Packet loss",
      "Count missing replies",
      "Model 20 messages and remove a chosen number of replies. The numbered cells show which messages arrived.",
      "How many lost replies produce 10% loss? The positions are illustrative.",
    ],
    [
      "delay",
      "Delay",
      "Compare round trips",
      "Model a request and reply with equal transit time in both directions. The server spends another 5 ms preparing a reply.",
      "Increase the one-way delay by 10 ms. How much does the round trip increase?",
    ],
    [
      "arp",
      "ARP",
      "Find a local MAC address",
      "Move the slider through an address lookup on a fictional LAN.",
      "Why does the request go to all hosts while the reply goes to one?",
    ],
    [
      "dhcp",
      "DHCP",
      "Follow an address lease",
      "Step through Discover, Offer, Request and ACK without changing your adapter.",
      "Which step confirms the lease?",
    ],
  ];
  let selectedTest = 0,
    results = {},
    settings = { dns: 299, loss: 2, delay: 30, arp: 0, dhcp: 0 },
    sequence = 0;
  function clear() {
    selectedTest = 0;
    results = {};
    settings = { dns: 299, loss: 2, delay: 30, arp: 0, dhcp: 0 };
    sequence++;
  }
  function trace() {
    sequence++;
  }
  const isLive = () => stream.State === "Running" && inCapture();
  function observed(r) {
    return r.capture === sequence && inCapture()
      ? rows.filter((f) => matches(f, r.Filter)).length
      : 0;
  }
  function simulation(id) {
    const n = settings[id];
    if (id === "arp" || id === "dhcp") return simulateNetwork(id, n);
    if (id === "dns")
      return `<strong>${n >= 300 ? "Cache expired" : "Cache hit"} · ${n} s</strong><p>demo.example → 198.51.100.1 · TTL 300 s</p><progress value="${Math.max(0, 300 - n)}" max="300"></progress><p>${n >= 300 ? "A new query is needed." : "Cache time remaining · " + (300 - n) + " seconds"}</p>`;
    if (id === "loss")
      return `<strong>${n * 5}% loss</strong><p>20 sent · ${20 - n} received · ${n} missing</p><div class="samples">${Array.from({ length: 20 }, (_, j) => `<span class="${(j * 7 + 3) % 20 < n ? "miss" : ""}">${j + 1}</span>`).join("")}</div>`;
    return `<strong>${2 * n + 5} ms round trip</strong><p>Outbound ${n} ms + processing 5 ms + return ${n} ms</p><progress value="${n * 2 + 5}" max="505"></progress>`;
  }
  function view() {
    const [id, title, name, intro, prompt] = topics[selectedTest],
      sim = id in settings,
      r = results[id];
    const info = sim
      ? "Simulation · no packets sent"
      : isLive()
        ? "Capturing · " + stream.Device
        : "Local test · capture off";
    return `<div class="practiceLab">
<article class="row"><div><small>TRAINING STUDIO &nbsp; / &nbsp; PRACTICAL TESTS</small><h2>Loopback laboratory</h2><span>${esc(info)}</span></div><div class="actions">${data.canCapture ? btn("Capture", isLive() ? "Capture controls" : "Open capture") : ""}${btn("CLI", "CLI")}${btn("Training Studio", "Training Studio")}</div></article>
<div class="labGrid"><article class="labMenu">${topics.map(([k, t], j) => `${j === 0 ? "<small>LOCAL TRAFFIC</small>" : j === 5 ? "<small>SIMULATIONS</small>" : ""}<button data-a="labPick:${j}" class="${j === selectedTest ? "labActive" : ""}"><span>0${j + 1}</span>${t}<b>${results[k]?.Summary ? "✓" : ""}</b></button>`).join("")}</article>
<article class="experiment"><small>STEP ${selectedTest + 1} OF ${topics.length} &nbsp; / &nbsp; ${title}</small><h2>${name}</h2><p>${intro}</p>
${
  sim
    ? `<label>${{ dns: "Elapsed seconds", loss: "Missing replies", delay: "One-way delay (ms)", arp: "Step", dhcp: "Step" }[id]}<input aria-label="Simulation value" type="range" id="modelInput" min="0" max="${{ dns: 600, loss: 20, delay: 250, arp: 2, dhcp: 3 }[id]}" value="${settings[id]}"></label><div class="labReadout" id="modelOutput">${simulation(id)}</div>`
    : `<div class="labRoute"><div>${glyph("host")}Client</div><div><code>${id === "ipv6" ? "::1" : "127.0.0.1"} &nbsp; ↔ &nbsp; ${title}</code></div><div>${glyph("bytes")}Local server</div></div>
<p>${isLive() ? "Use a loopback interface to see these frames." : "Run directly for a result. To see packets, first start an authorized loopback capture. Use 1,536 B per frame for more detail."}</p>
<div class="actions">${btn("labRun", r ? "Run again" : "Run " + title, "primary")}<code>test ${id}</code></div>
${r ? `<div class="labReadout" role="status">${r.error ? esc(r.error) : `<small>TEST PASSED · ${r.Millis.toFixed(2)} MS TOTAL</small><h3>${esc(r.Summary)}</h3><code>${r.Filter}</code><div class="row"><span id="observed">${evidence(r)}</span>${r.capture === sequence && inCapture() ? btn("labInspect", "Inspect frames →") : ""}</div>`}</div>` : ""}`
}
<div class="labHint"><small>ASK THE GROUP</small><p>${prompt}</p></div>
<div class="row">${selectedTest ? btn("labPick:" + (selectedTest - 1), "← Previous") : "<span></span>"}${btn("labPick:" + ((selectedTest + 1) % topics.length), selectedTest === topics.length - 1 ? "Restart guide" : "Next test →")}</div>
</article></div></div>`;
  }
  function evidence(r) {
    if (r.capture === null) return "Ran without capture";
    if (r.capture !== sequence || !inCapture()) return "Previous trace";
    return observed(r) + " matching frames" + (isLive() ? " · updating" : "");
  }
  function update() {
    const el = $("#observed"),
      r = results[topics[selectedTest][0]];
    if (el && r?.Summary) el.textContent = evidence(r);
  }
  async function perform(name) {
    const n = topics.findIndex(([k]) => k === name);
    if (n < 0 || n >= 5)
      throw Error(
        "Use test tcp, test udp, test http, test https or test ipv6.",
      );
    selectedTest = n;
    const capture = isLive() ? sequence : null;
    try {
      const r = (await api("practice", { Lab: name })).data;
      results[name] = { ...r, capture };
      return `PASS · ${r.Summary} · ${r.Millis.toFixed(2)} ms total\n${capture === null ? "No active capture" : "Packet filter · " + r.Filter}`;
    } catch (e) {
      results[name] = { error: e.message };
      throw e;
    }
  }
  function action(a, id) {
    if (a === "labPick") {
      selectedTest = +id;
      render();
      return;
    }
    if (a === "labRun")
      return run(async () => {
        try {
          await perform(topics[selectedTest][0]);
        } catch (e) {
          if (e.message.includes("Sign in again")) throw e;
        }
      });
    if (a === "labInspect") {
      const r = results[topics[selectedTest][0]];
      if (!observed(r))
        return notifyUser(
          "No matching frames yet. Check loopback selection and capture status.",
        );
      reset();
      query = r.Filter;
      page = "Packets";
      render();
    }
  }
  function change(el) {
    const id = topics[selectedTest][0];
    settings[id] = +el.value;
    $("#modelOutput").innerHTML = simulation(id);
  }
  return { view, action, perform, change, update, trace, clear };
})();
