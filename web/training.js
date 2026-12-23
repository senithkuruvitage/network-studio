const training = (() => {
  let root,
    d = {},
    labs = [],
    page = "Home",
    i = 0,
    stage = 0,
    choice = -1,
    step = 0,
    play = false,
    timer,
    answers = [],
    score = null,
    focusMode = false,
    experimentValue = null,
    board = null;
  const $ = (s) => root.querySelector(s);
  const notify = (msg) => alert(msg);
  async function load() {
    if (!labs.length) labs = await (await fetch("lessons.json")).json();
    await api("state");
  }
  function detach() {
    clearTimeout(timer);
    root = null;
  }
  function clear() {
    detach();
    reset();
    page = "Home";
    d = {};
    board = null;
    i = 0;
    focusMode = false;
  }
  function mount(host) {
    const shadow = host.attachShadow({ mode: "open" });
    shadow.innerHTML =
      '<link rel="stylesheet" href="training.css"><div id="studio"></div>';
    root = shadow.querySelector("#studio");
    root.addEventListener("click", handle);
    root.addEventListener("change", (ev) => {
      if (ev.target.type === "radio")
        answers[+ev.target.name[1]] = Number(ev.target.value);
    });
    root.addEventListener("input", (ev) => {
      if (ev.target.id === "prefix") subnet();
      if (ev.target.id === "param") {
        experimentValue = ev.target.value;
        compute();
      }
    });
    root.addEventListener("submit", submit);
    root.addEventListener("dragstart", (ev) => {
      const el = ev.target.closest("[draggable]");
      if (el) ev.dataTransfer.setData("text/plain", el.dataset.node);
    });
    root.addEventListener("dragover", (ev) => ev.preventDefault());
    root.addEventListener("drop", (ev) => {
      ev.preventDefault();
      const slot = ev.target.closest("[data-slot]");
      if (slot) place(slot.dataset.slot, ev.dataTransfer.getData("text/plain"));
    });
    draw();
  }
  const paths = {
    Home: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
    Labs: "M3 5q5-2 9 1 4-3 9-1v15q-5-2-9 0-4-2-9 0zM12 6v14",
    Class:
      "M3 21v-2a6 6 0 0112 0v2M18 14q4 1 4 7M16 3a4 4 0 010 8M5 7a4 4 0 108 0 4 4 0 10-8 0",
    Progress: "M4 20V9m8 11V3m8 17v-6",
    Glossary: "M4 4h16v16H4zM8 9h8M8 14h5",
    out: "M10 4H4v16h6M9 12h12m-5-5 5 5-5 5",
    arrow: "M4 12h16m-6-6 6 6-6 6",
    Basics: "M3 4h18v12H3zM12 16v4M7 20h10",
    DNS: "M2 12h20M12 2a10 10 0 100 20 10 10 0 100-20M12 2q-9 10 0 20 9-10 0-20",
    HTTP: "M3 4h18v16H3zM3 9h18M7 6.5h1",
    HTTPS: "M12 2l9 4v6q-1 6-9 10-8-4-9-10V6zM8 12l3 3 5-6",
    SSH: "M2 4h20v16H2zM6 9l3 3-3 3m6 0h5",
    OSPF: "M9 2h6v5H9zM2 16h6v5H2zM16 16h6v5h-6zM12 7v5m-7 4v-4h14v4",
    EIGRP: "M3 7h18l-4-4M21 17H3l4 4",
    BGP: "M3 6h6v6H3zM15 12h6v6h-6zM9 9h9v3M6 12v3h9",
    full: "M8 4H4v4m12-4h4v4M4 16v4h4m8 0h4v-4",
    exit: "M12 2v10M6 5a9 9 0 1012 0",
  };
  const icon = (n) =>
    `<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[n]}"/></svg>`;
  const btn = (a, t, c = "") =>
    `<button type="button" data-a="${a}" class="${c}">${t}</button>`;
  function tower(x, y, n = 3) {
    return `<g transform="translate(${x} ${y})">${Array.from({ length: n }, (_, j) => `<g transform="translate(0 ${j * -19})"><path fill="#087e93" d="M-49 0v15L0 42V27Z"/><path fill="#10527a" d="M49 0v15L0 42V27Z"/><path fill="${j == n - 1 ? "#76f4d4" : "#289fb1"}" stroke="#75f9eb" d="M-49 0L0-27 49 0 0 27Z"/><path stroke="#9dfff3" stroke-width="3" d="M-40 12l14 8m4 2 4 2m30 4 4-2m4-2 4-2"/></g>`).join("")}<path stroke="#086579" fill="none" stroke-width="3" d="M-20 ${-(n - 1) * 19}l20-11 20 11-20 11z"/></g>`;
  }
  const art = `<svg class="art" aria-hidden="true" viewBox="0 0 470 235"><defs><pattern id="grid" width="72" height="40" patternUnits="userSpaceOnUse"><path d="M0 20 36 0 72 20 36 40Z" fill="none" stroke="#56a1ba" opacity=".23"/></pattern></defs><rect width="100%" height="100%" fill="url(#grid)"/><path id="wire" d="M68 138L163 191 247 144 344 198 436 147 363 106 248 169 68 69 6 103" fill="none" stroke="#47e4c1" stroke-width="2"/><circle r="5" fill="white"><animateMotion dur="7s" repeatCount="indefinite"><mpath href="#wire"/></animateMotion></circle>${tower(70, 130, 2)}${tower(245, 121, 4)}${tower(365, 93, 2)}</svg>`;
  const done = (p) => Object.values(p).filter((v) => v.Score === 2).length;
  const group = (j) =>
    j === 0
      ? "Foundations"
      : j < 5
        ? "Application protocols"
        : "Routing protocols";
  function cards() {
    return labs
      .map(
        (l, j) =>
          `<button class="card course" data-a="lab:${j}"><div class="row"><b class="tile c${j}">${icon(l.ID)}</b><small>${d.Progress[l.ID]?.Score === 2 ? "✓ PASSED" : "LAB 0" + (j + 1)}</small></div><h2>${l.ID}</h2><p>${l.desc}</p><strong>${d.Admin ? "Demonstrate" : "Open lab"} ${icon("arrow")}</strong></button>`,
      )
      .join("");
  }
  function home() {
    let n = labs.findIndex((l) => d.Progress[l.ID]?.Score !== 2);
    if (n < 0) n = 0;
    return `<section class="hero"><div><small>${d.Admin ? "INSTRUCTOR WORKSPACE" : done(d.Progress) + " OF 8 LABS PASSED"}</small><h1>${d.Admin ? "Network essentials" : labs[n].title}</h1><p>${d.Admin ? "8 guided labs &nbsp; / &nbsp; 7 protocols &nbsp; / &nbsp; 16 knowledge checks" : labs[n].desc}</p>${btn("lab:" + n, (d.Admin ? "Start demonstration" : "Open next lab") + icon("arrow"), "mint")}</div>${art}</section><div class="row heading"><h2>Learning path</h2>${btn("Labs", "View by topic " + icon("arrow"), "plain")}</div><div class="grid">${cards()}</div>`;
  }
  function report(p) {
    return `<div class="card"><h2>${done(p)} of 8 labs passed</h2><progress value="${done(p)}" max="8"></progress><p>Complete the simulation and answer both questions correctly to pass.</p><table><tr><th>Lab</th><th>Attempts</th><th>Best result</th><th>Last attempt</th></tr>${labs
      .map((l) => {
        let v = p[l.ID];
        return `<tr><td>${l.ID}</td><td>${v?.Attempts || 0}</td><td>${v ? v.Score + "/2" : "—"}</td><td>${v ? new Date(v.Last).toLocaleString() : "—"}</td></tr>`;
      })
      .join("")}</table></div>`;
  }
  function content() {
    if (page === "Home") return home();
    if (page === "Foundation") return foundation();
    if (page === "Class") return classroom();
    if (page === "Resources")return '<section class="card"><small>EXTERNAL READING</small><h2>Learning resources</h2><p>Original instructor notes · Internet required. Each article opens in a separate tab.</p>'+[["See all articles", "https://nimsara3.github.io/Notes/#/"], ["How DNS work?", "https://nimsara3.github.io/Notes/#/note/dns?id=_4-step-by-step-how-dns-works"], ["TCP: 3-way handshake", "https://nimsara3.github.io/Notes/#/note/tcp?id=_3-tcp-connection-establishment-three-way-handshake"], ["PING: ICMP Echo", "https://nimsara3.github.io/Notes/#/note/icmp?id=_4-using-ping-to-see-icmp-in-action"], ["Generate traffic with CLI", "https://nimsara3.github.io/Notes/#/note/Traffic_generate"], ["DHCP: DORA process", "https://nimsara3.github.io/Notes/#/note/dhcp?id=_4-step-by-step-dhcp-operation"], ["Why ARP?", "https://nimsara3.github.io/Notes/#/note/arp?id=_1-what-is-arp"]].map(([name,url])=>`<p><a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(name)} ↗</a></p>`).join("")+'</section>';
    if (page === "Workshop") return workshop();
    if (page === "Progress")
      return (
        report(d.Progress) +
        (done(d.Progress) === 8
          ? btn("certificate", "Print completion certificate", "primary")
          : "")
      );
    if (page === "Lesson") return lesson();
    if (page === "Glossary")
      return `<div class="split">${labs.map((l) => `<section class="card"><h2>${l.ID}</h2>${terms(l)}</section>`).join("")}</div>`;
    return (
      [0, 1, 5]
        .map(
          (j) =>
            `<h2>${group(j)}</h2><div class="grid">${labs.map((l, k) => (group(k) == group(j) ? btn("lab:" + k, icon(l.ID) + l.ID + " · " + l.title, "topic") : "")).join("")}</div>`,
        )
        .join("") + library()
    );
  }
  function terms(l) {
    return l.terms.map(([a, b]) => `<p><b>${a}</b> · ${b}</p>`).join("");
  }
  function topology(l, e) {
    let route = e ? e[0] : "",
      a = Number(route[0]),
      b = Number(route[1]),
      x = [110, 410, 710];
    return `<div class="network"><svg viewBox="0 0 820 158" role="img" aria-label="${l.devices.join(" to ")}"><path d="M110 62H710" stroke="#36566e" stroke-width="4"/>${route.length === 2 ? `<path d="M${x[a]} 62H${x[b]}" stroke="#51e4c2" stroke-width="3" stroke-dasharray="8 6"/><circle r="8" cy="62" cx="${x[a]}" fill="#fff"><animate attributeName="cx" from="${x[a]}" to="${x[b]}" dur="2s" repeatCount="indefinite"/></circle>` : ""}${l.devices.map((device, k) => `<g transform="translate(${x[k]} 62)"><rect x="-34" y="-34" width="68" height="68" rx="18" fill="${route.includes(String(k)) ? "#115563" : "#193952"}" stroke="${route.includes(String(k)) ? "#6cebc9" : "#497490"}" stroke-width="2"/><g transform="translate(-18 -18) scale(1.5)" color="#9bf9de">${icon(k === 0 && i < 5 ? "Basics" : k === 1 || k === 0 ? "EIGRP" : i >= 5 ? "OSPF" : "HTTP").replaceAll('"20"', '"24"')}</g><text text-anchor="middle" y="67" fill="white" font-size="16">${device}</text></g>`).join("")}</svg></div>`;
  }
  function lesson() {
    const l = labs[i],
      ok = choice === l.Correct,
      e = ok ? l.events[step] : null,
      end = step === l.events.length - 1;
    return `<div class="row heading labhead"><div><small>LAB 0${i + 1} / 08 · ${group(i)}</small><h1>${l.title}</h1></div><div class="row">${btn("Home", "All labs")}${btn("lab:" + i, "Restart")}</div></div><div class="tabs">${["Understand", "Practice", "Experiment", "Check"].map((t, j) => btn("stage:" + j, "0" + (j + 1) + " &nbsp; " + t, stage === j ? "current" : "")).join("")}</div>
${
  stage === 0
    ? `<div class="split"><section class="card"><h2>How it works</h2><p class="lead">${l.idea}</p>${topology(l)}<p><b>Your task</b> · ${l.task}</p>${btn("stage:1", "Start practice " + icon("arrow"), "primary")}</section><section class="card"><h2>Key terms</h2>${terms(l)}${d.Admin && !focusMode ? `<div class="hint"><small>INSTRUCTOR NOTE</small><p>${l.prompt}</p></div>` : ""}</section></div>`
    : stage === 1
      ? `<div class="practice"><section class="card"><small>CONFIGURATION</small><h2>${l.param}</h2><p>${l.task}</p>${l.choices.map((t, k) => btn("try:" + k, t, k === choice ? "selected" : "")).join("")}${choice >= 0 ? `<div role="status" class="hint ${ok ? "" : "wrong"}"><b>${ok ? "Connected" : "Try again"}</b><p>${l.why[choice]}</p></div>` : ""}</section><section class="card"><div class="row"><h2>Message flow</h2><small>${ok ? "STEP " + (step + 1) + " / " + l.events.length : "SIMULATOR"}</small></div>${topology(l, e)}
${ok ? `<div class="steps">${l.events.map((v, k) => btn("step:" + k, k + 1, k === step ? "primary" : "")).join("")}</div><h2>${e[1]}</h2><code>${e[2]}</code><p>${e[3]}</p><div class="row">${btn("back", "Previous") + btn("play", play ? "Pause" : end ? "Replay" : "Auto play") + btn(end ? "stage:2" : "next", end ? "Experiment" : "Next step", "primary")}</div>` : `<h2>${choice < 0 ? "Ready to start" : "Flow stopped"}</h2><p>${choice < 0 ? "Choose a setting to test the connection." : "Review the feedback and select a different setting."}</p>`}</section></div>`
      : stage === 2
        ? experiment()
        : `<form id="quiz" class="card"><small>${d.Admin ? "INSTRUCTOR PREVIEW · NO SCORES SAVED" : "KNOWLEDGE CHECK"}</small>${l.Questions.map((q, k) => `<fieldset><legend>${k + 1}. ${q.text}</legend>${q.options.map((o, j) => `<label><input type="radio" required name="q${k}" value="${j}" ${answers[k] === j ? "checked" : ""} ${score !== null ? "disabled" : ""}> ${o}</label>`).join("")}${score !== null ? `<p class="hint ${answers[k] === q.Key ? "" : "wrong"}">${answers[k] === q.Key ? "Correct" : "Review"} · ${q.note}</p>` : ""}</fieldset>`).join("")}${score === null ? '<button class="primary">Check answers</button>' : `<div class="row"><h2>${score} / 2 · ${score === 2 ? "Passed" : "Keep practicing"}</h2>${btn("retry", "Try again") + btn(i === 7 ? "Home" : "lab:" + (i + 1), i === 7 ? "Finish" : "Next lab", "primary")}</div>`}</form>`
}`;
  }
  function reset() {
    stage = step = 0;
    experimentValue = null;
    choice = -1;
    answers = [];
    score = null;
    play = false;
  }
  // Independent, bounded what-if models. No network I/O.
  const experiments = [
    [
      "Which packets need a gateway?",
      "The laptop is 192.0.2.8/24. Change the third number of the destination.",
      "Destination network number",
      0,
      5,
      2,
      (n) => [
        "192.0." + n + ".20",
        n === 2 ? "Direct delivery" : "Via 192.0.2.1",
        n === 2
          ? "The first three numbers match the laptop. It looks for the neighbor on this link."
          : "The first three numbers differ. Send to the default gateway for forwarding.",
      ],
    ],
    [
      "When does the cache expire?",
      "The resolver received an A record at time zero with a lifetime of 300 seconds. Assume no early eviction or refresh.",
      "Elapsed seconds",
      0,
      600,
      140,
      (n) => [
        n + " seconds",
        n < 300 ? "Cache hit" : "New lookup",
        n < 300
          ? `${300 - n} seconds remain. The resolver can answer from memory.`
          : "The original record has expired. The resolver needs a fresh answer.",
      ],
    ],
    [
      "Which requests succeed?",
      "This sample server has two public pages. A third page requires a signed-in user. Try each path as a guest.",
      "Request path",
      ["/welcome", "/guide", "/account", "/archive"],
      0,
      0,
      (n) => [
        "GET " + n,
        n === "/archive"
          ? "404 Not Found"
          : n === "/account"
            ? "401 Unauthorized"
            : "200 OK",
        n === "/archive"
          ? "No page exists here."
          : n === "/account"
            ? "The server requests authentication. The page exists."
            : "The server returns the requested page.",
      ],
    ],
    [
      "Does the certificate still work?",
      "The hostname and issuer checks pass. This certificate is valid from day 10 through day 90 at the sample times.",
      "Visit day",
      1,
      120,
      40,
      (n) => [
        "Day " + n,
        n < 10
          ? "Not yet valid"
          : n > 90
            ? "Expired"
            : "Within validity period",
        n < 10 || n > 90
          ? "Stop. Check the clock and the server certificate."
          : "The date check passes. The application can proceed with the other TLS checks.",
      ],
    ],
    [
      "Which identity failed?",
      "Test a host key check followed by user authentication. The trusted host label is LAB-42.",
      "Presented identities",
      [
        "LAB-42 + authorized user",
        "LAB-90 + authorized user",
        "LAB-42 + unknown user",
      ],
      0,
      0,
      (n) => [
        n,
        n.includes("90")
          ? "Host verification failed"
          : n.includes("unknown")
            ? "User denied"
            : "Session ready",
        n.includes("90")
          ? "Stop before user authentication. Verify the unexpected key independently."
          : n.includes("unknown")
            ? "The server is recognized but the user has no authorized key."
            : "Both the host and the user passed their separate checks.",
      ],
    ],
    [
      "Which route wins?",
      "Two intra-area paths reach the same prefix. Route A costs 10 plus the adjustable link. Route B costs 35.",
      "Second link cost",
      1,
      50,
      10,
      (n) => [
        `A = 10 + ${n} = ${10 + n}   /   B = 35`,
        n < 25 ? "Route A" : n > 25 ? "Route B" : "Equal cost",
        n === 25
          ? "Both paths can be used if equal-cost multipath is enabled."
          : "The lower total cost wins. Try setting the link to 25.",
      ],
    ],
    [
      "Is a backup loop-free?",
      "R2 is the current successor. R1 has a feasible distance of 100. R3 offers a higher total metric but may qualify as a feasible successor. All distances use example metric units.",
      "Distance reported by R3",
      50,
      150,
      75,
      (n) => [
        `Reported distance ${n}   /   Feasible distance 100`,
        n < 100 ? "Feasibility condition met" : "Condition not met",
        n < 100
          ? "R3 reports a distance strictly below 100. It qualifies as a loop-free backup here."
          : "An equal or larger reported distance fails this test. DUAL may need to query neighbors after a failure.",
      ],
    ],
    [
      "How does policy affect the exit?",
      "Inside AS 64512 two eligible routes reach the same prefix. Assume equal weight and no earlier preference. Provider B has local preference 100 and a shorter AS path.",
      "Local preference for provider A",
      50,
      150,
      120,
      (n) => [
        `A · ${n} · path 64513 64515   /   B · 100 · path 64514`,
        n > 100 ? "Provider A" : "Provider B",
        n === 100
          ? "Local preferences tie. With other earlier criteria equal, the shorter AS path wins."
          : "The higher local preference wins before comparing path lengths.",
      ],
    ],
  ];
  function experiment() {
    const [name, description, label, min, max, initial] = experiments[i];
    return `<section class="card"><small>WHAT IF · INDEPENDENT EXERCISE</small><h2>${name}</h2><p>${description}</p><div class="split"><div><label>${label}${Array.isArray(min) ? `<select id="param">${min.map((t) => `<option>${t}</option>`).join("")}</select>` : `<input type="range" id="param" min="${min}" max="${max}" value="${initial}"><div class="row"><span>${min}</span><span>${max}</span></div>`}</label><code id="reading"></code></div><div class="hint" aria-live="polite"><small>SIMULATED RESULT</small><h2 id="result"></h2><p id="reason"></p></div></div><br>${btn("stage:1", "Back to practice")} ${btn("stage:3", "Take check", "primary")}</section>`;
  }
  function compute() {
    const input = $("#param");
    const [value, result, reason] = experiments[i][6](
      input.type === "range" ? +input.value : input.value,
    );
    $("#reading").textContent = value;
    $("#result").textContent = result;
    $("#reason").textContent = reason;
  }

  function handle(ev) {
    const el = ev.target.closest("[data-a]");
    if (!el || busy) return;
    const [a, id] = el.dataset.a.split(":"),
      n = Number(id);
    if (a === "removeLesson") {
      if (confirm("Remove this shared lesson?"))
        return run(() => api("removeLesson", { ID: id }));
      return;
    }
    if(a==="openTests"){focusMode=false;return openPracticalTests()}
    if (a === "certificate") return certificate();
    if (a === "refresh") return run(load);
    if (
      a === "clear" &&
      !confirm("Clear this assignment? Saved scores will remain.")
    )
      return;
    if (a === "clear")
      return run(() => api("clearLab", { ID: id, UID: data.userIDs[id] }));
    if (a === "Users")
      return document.querySelector('aside [data-a="Users"]').click();
    if (a === "present") {
      focusMode = !focusMode;
      draw();
      window.scrollTo(0, 0);
      return;
    }
    if (a === "pcap") return useSample();
    if (a.startsWith("board")) return boardAction(a, id);
    if (a === "lab") {
      window.scrollTo(0, 0);
      i = n;
      page = "Lesson";
      reset();
    } else if (a === "stage") {
      if (
        n === 3 &&
        (choice !== labs[i].Correct || step !== labs[i].events.length - 1)
      ) {
        notify("Solve the configuration and reach the final step first.");
        return;
      }
      stage = n;
      play = false;
    } else if (a === "try") {
      choice = n;
      step = 0;
      play = false;
      score = null;
      answers = [];
    } else if (a === "play") {
      if (!play && step === labs[i].events.length - 1) step = 0;
      play = !play;
    } else if (["next", "back", "step"].includes(a)) {
      play = false;
      step = a === "step" ? n : a === "next" ? step + 1 : Math.max(0, step - 1);
    } else if (a === "retry") {
      score = null;
      answers = [];
    } else {
      page = a;
      play = false;
    }
    draw();
  }

  function foundation() {
    return `<section class="card"><h2>From a web page to a cable</h2><p>Follow a request down the sender’s stack. The receiver reverses these steps. Open each layer to see what it contributes.</p>
${[
  [
    "7 · Application",
    "A browser asks for /welcome using HTTP. DNS helps find the server by name.",
  ],
  [
    "6 · Presentation",
    "A shared representation lets both sides interpret text and images. Think of UTF-8 text.",
  ],
  [
    "5 · Session",
    "This layer describes managing an ongoing exchange. Modern applications often handle this themselves.",
  ],
  [
    "4 · Transport",
    "TCP uses ports to identify applications and provides reliable, ordered bytes. UDP sends separate datagrams without guaranteed delivery.",
  ],
  [
    "3 · Network",
    "IP addresses identify the source and destination. Routers choose a next hop toward the destination network.",
  ],
  [
    "2 · Data link",
    "An Ethernet switch forwards a frame using its destination MAC address. ARP finds the local MAC for an IPv4 next hop, such as the gateway. The Ethernet addresses change when a router forwards a packet onto a new Ethernet link.",
  ],
  [
    "1 · Physical",
    "Electrical, optical or radio signals carry the bits across a link.",
  ],
]
  .map(
    ([title, description]) =>
      `<details><summary>${title}</summary><p>${description}</p></details>`,
  )
  .join("")}
<p>In a common four-layer TCP/IP model, OSI layers 5–7 map roughly to application, 4 to transport, 3 to internet and 1–2 to link.</p></section>
<section class="card"><h2>Subnet exercise</h2><p>Two PCs use 192.0.2.10 and 192.0.2.140. Change their shared prefix length. Do they need a router?</p><label>Prefix length<input id="prefix" type="range" min="24" max="29" value="24"></label><output id="subnet"></output></section>`;
  }
  function subnet() {
    const bits = +$("#prefix").value,
      size = 2 ** (32 - bits),
      base = (n) => Math.floor(n / size) * size;
    $("#subnet").textContent =
      `/${bits} · Mask 255.255.255.${256 - size} · ${size} addresses per subnet. Networks 192.0.2.${base(10)} and 192.0.2.${base(140)}. ${base(10) === base(140) ? "Same subnet. Send directly." : "Different subnets. Use a router."}`;
  }
  function library() {
    return `<h2>Instructor lessons</h2><p>Shared with every learner on this computer. Each lesson opens a related practice lab.</p>
${d.Admin && !focusMode ? `<details class="card"><summary>Create lesson</summary><form id="lessonForm"><label>Title<input required name="Title" maxlength="80"></label><label>Lesson text<textarea required name="Instructions" maxlength="900"></textarea></label><label>Related lab<select name="Lab">${labs.map((l) => `<option>${l.ID}</option>`).join("")}</select></label><button class="primary">Publish locally</button></form></details>` : ""}
${(data.lessons || []).map((v) => `<section class="card"><small>${esc(v.Lab)}</small><h2>${esc(v.Title)}</h2><p class="text">${esc(v.Instructions)}</p>${btn("lab:" + labs.findIndex((l) => l.ID === v.Lab), "Open practice")} ${d.Admin && !focusMode ? btn("removeLesson:" + v.ID, "Remove") : ""}</section>`).join("") || "<p>No instructor lessons yet.</p>"}`;
  }

  function classroom() {
    const users = data.users || [];
    return `<div class="row"><h2>Classroom · ${users.length} learners</h2><div>${btn("refresh", "Refresh")} ${btn("Users", "Manage users")}</div></div>
<p>Assign an existing lab with your own lesson brief. A perfect check after assignment marks it complete. Review any written instructions in person.</p>
${users.length ? `<form id="assignment" class="card"><div class="split"><label>Learner<select name="ID">${users.map((n) => `<option>${esc(n)}</option>`).join("")}</select></label><label>Lab<select name="Lab">${labs.map((l) => `<option>${l.ID}</option>`).join("")}</select></label></div><label>Lesson title<input name="Title" required maxlength="80" placeholder="Compare two office routes"></label><label>Instructions<textarea name="Instructions" maxlength="900" required placeholder="Change the link cost to 25. Explain which paths are available."></textarea></label><button class="primary">Assign lab</button></form>` : "Create a learner in Users to start assigning labs."}
${users
  .map((n) => {
    let r = data.classroom[n],
      p = r.Progress || {};
    return `<details class="card"><summary>${esc(n)} · ${done(p)}/8 passed · ${r.Task ? esc(r.Task.Title) + (r.Completed ? " · Completed" : " · Assigned") : "Unassigned"}</summary>${r.Task ? `<p>${esc(r.Task.Lab)} · ${esc(r.Task.Instructions)}</p>${btn("clear:" + n, "Clear assignment")}` : ""}${report(p)}</details>`;
  })
  .join("")}`;
  }
  function submit(ev) {
    ev.preventDefault();
    ev.stopPropagation();
    const f = ev.target,
      p = Object.fromEntries(new FormData(f));
    if (f.id === "lessonForm") return run(() => api("newLesson", p));
    if (f.id === "console") {
      command(p.line);
      return;
    }
    if (f.id === "assignment") {
      if (
        data.classroom[p.ID].Task &&
        !confirm("Replace the current assignment? Lab scores will be retained.")
      )
        return;
      return run(() => api("assignLab", { ...p, UID: data.userIDs[p.ID] }));
    }
    if (f.id === "quiz")
      return run(async () => {
        answers = [+p.q0, +p.q1];
        score = (
          await api("gradeLab", {
            Lab: labs[i].ID,
            ID: d.Task?.Lab === labs[i].ID ? d.Task.ID : "",
            Choice: choice,
            Answers: answers,
          })
        ).points;
      });
  }
  function draw() {
    clearTimeout(timer);
    if (!root) return;
    d = {
      ...data.training,
      Admin: data.admin,
      Progress: data.training?.Progress || {},
    };
    const tabs = {
      Home: "Overview",
      Foundation: "Foundations",
      Labs: "Lab library",
      Workshop: "Virtual network",openTests:"Practical tests",
      Glossary: "Glossary", Resources:"Resources",
      ...(d.Admin ? { Class: "Classroom" } : { Progress: "My progress" }),
    };
    const task = d.Task;
    const showTask =
      task &&
      (page === "Home" || (page === "Lesson" && labs[i].ID === task.Lab));
    root.className = focusMode ? "projector" : "";
    root.innerHTML = `<div class="row toolbar"><div class="row">${
      focusMode
        ? `<b><img src="mark.png" width="28" alt=""> Network Studio &nbsp; / &nbsp; ${esc(localStorage["org:" + data.name] || "Training Studio")}</b>`
        : Object.entries(tabs)
            .map(([k, v]) => btn(k, v, page === k ? "primary" : ""))
            .join("")
    }</div>${["Class", "Progress"].includes(page) ? "" : btn("present", icon("full") + (focusMode ? "Return to workspace" : "Present lesson"))}</div>
${showTask && !focusMode ? `<div class="hint"><small>${d.Completed ? "COMPLETED" : "YOUR ASSIGNMENT"} · ${esc(task.Lab)}</small><h2>${esc(task.Title)}</h2><p>${esc(task.Instructions)}</p>${page === "Home" ? btn("lab:" + labs.findIndex((l) => l.ID === task.Lab), "Open assignment") : ""}</div>` : ""}
${content()}`;
    if (page === "Foundation") subnet();
    if (
      localStorage.motion === "off" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      root
        .querySelectorAll("animate,animateMotion")
        .forEach((el) => el.parentElement.remove());
    if (page === "Lesson" && stage === 2) {
      if (experimentValue !== null) $("#param").value = experimentValue;
      compute();
    }
    if (play && stage === 1 && page === "Lesson")
      timer = setTimeout(() => {
        if (step < labs[i].events.length - 1) step++;
        else play = false;
        draw();
      }, 4200);
  }
  function certificate() {
    if (done(d.Progress) !== 8) return;
    const w = window.open("", "_blank");
    if (!w) return notify("Allow the print window to open.");
    w.document.title = "Network essentials · Completion";
    w.document.body.innerHTML = `<link rel="stylesheet" href="training.css"><section class="certificate"><img src="mark.png" width="48" alt=""><small>NETWORK STUDIO / TRAINING STUDIO</small><h1>Certificate of completion</h1><p>Presented to</p><h1>${esc(data.display || data.name)}</h1><p>Completed all eight guided Network Essentials labs with full marks on each knowledge check.</p><b>Foundations · DNS · HTTP · HTTPS · SSH · OSPF · EIGRP · BGP</b><p>Issued locally on ${new Date().toLocaleDateString("en-GB")} · Training record only</p></section>`;
    w.document.querySelector("link").onload = () => w.print();
  }
  function useSample() {
    if (active()) return notify("Stop capture before opening the sample.");
    if (
      confirm(
        "Replace the current trace with the synthetic protocol demo? Save any unsaved traffic first.",
      )
    ) {
      focusMode = false;
      openTrainingSample();
    }
  }

  const devices = ["PC", "Switch", "Router", "Server"];
  function initial() {
    return {
      slots: ["", "", "", ""],
      links: [false, false, false],
      pick: "",
      ip: "192.0.2.8",
      gateway: "192.0.2.254",
      output: "Type help for commands.",
      success: false,
    };
  }
  function place(slot, node) {
    if (!devices.includes(node)) return;
    board.slots = board.slots.map((v, k) =>
      k === +slot ? node : v === node ? "" : v,
    );
    board.links.fill(false);
    board.pick = "";
    board.success = false;
    board.output = "Connect adjacent devices after placing all four.";
    draw();
  }
  function boardAction(a, id) {
    if (a === "boardReset") board = initial();
    if (a === "boardDevice") board.pick = id;
    if (a === "boardSlot") return place(id, board.pick);
    if (a === "boardCable") {
      if (!board.slots[+id] || !board.slots[+id + 1])
        return notify("Place both devices first.");
      board.links[id] = !board.links[id];
      board.success = false;
      board.output = "Link changed. Test the route again.";
    }
    draw();
  }
  function check() {
    if (board.slots.some((n, k) => n !== devices[k]))
      return "Place PC, Switch, Router and Server in that order.";
    if (board.links.includes(false))
      return (
        "Cable disconnected at link " + (1 + board.links.indexOf(false)) + "."
      );
    if (board.gateway !== "192.0.2.1")
      return "Gateway unreachable. Compare the PC gateway with the router LAN address.";
    return "";
  }
  function command(input) {
    const s = input.toLowerCase().trim().replace(/\s+/g, " "),
      [a, b] = s.split(" ");
    let out = "Unknown simulated command. Type help.";
    board.success = false;
    if (s === "help")
      out =
        "show ip  |  show ip route  |  show links  |  ip 192.0.2.8  |  gateway 192.0.2.1  |  ping 198.51.100.9";
    else if (s === "show ip")
      out = "PC " + board.ip + "/24   Gateway " + board.gateway;
    else if (s === "show links")
      out = board.links
        .map((v, j) => "Link " + (j + 1) + (v ? " UP" : " DOWN"))
        .join("   ");
    else if (s === "show ip route")
      out = board.slots.includes("Router")
        ? "Router connected networks · 192.0.2.0/24 and 198.51.100.0/24"
        : "Place the router first.";
    else if (["ip", "gateway"].includes(a)) {
      if (
        !/^192\.0\.2\.[1-9]\d{0,2}$/.test(b) ||
        +b.split(".")[3] > 254 ||
        s.split(" ").length !== 2
      )
        out = "Use a host address on 192.0.2.0/24.";
      else if (
        (a === "ip" && b === "192.0.2.1") ||
        b === board[a === "ip" ? "gateway" : "ip"]
      )
        out = "Address conflict. Use a different address.";
      else {
        board[a] = b;
        out = "PC " + a + " updated to " + b;
      }
    } else if (s === "ping 198.51.100.9") {
      out = check();
      if (!out) {
        board.success = true;
        out = "Simulated echo reply from 198.51.100.9 via 192.0.2.1";
      }
    }
    board.output = "> " + s + "\n" + out;
    draw();
    $("#line").focus();
  }
  function workshop() {
    board ??= initial();
    return `<section class="card"><div class="row"><h2>Connect a branch office</h2>${btn("boardReset", "Reset lab")}</div>
<p>Drag the PC, switch, router and server into the four slots in that order, or select a device and then a slot. Connect all three cables. Repair the PC gateway in the simulated console and ping the server.</p>
<div class="row palette">${devices.map((n) => `<button draggable="true" data-node="${n}" class="${board.pick === n ? "selected" : ""}" data-a="boardDevice:${n}">${icon(n === "Router" ? "EIGRP" : n === "Switch" ? "OSPF" : n === "PC" ? "Basics" : "HTTP")}${n}</button>`).join("")}</div>
<div class="circuit">${board.slots.map((v, j) => `<button data-slot="${j}" data-a="boardSlot:${j}">${v || "Slot " + (j + 1)}</button>${j === 3 ? "" : btn("boardCable:" + j, board.links[j] ? "Linked" : "Connect", board.links[j] ? "selected" : "")}`).join("")}</div>
${board.success ? topology({ devices: ["PC via switch", "Router", "Server"] }, ["02"]) : ""}
<div class="split"><div><h2>Address plan</h2><p>PC · ${board.ip}/24<br>Default gateway · ${board.gateway}<br>Router LAN · 192.0.2.1/24<br>Router server link · 198.51.100.1/24<br>Server · 198.51.100.9/24 via 198.51.100.1</p></div><form id="console"><small>SIMULATED CLI · OFFLINE</small><pre>${esc(board.output)}</pre><div class="row"><input id="line" name="line" required maxlength="80" placeholder="help" aria-label="Simulated command" autocomplete="off"><button class="primary">Run</button></div></form></div></section>
<section class="card"><h2>Inspect a sample trace</h2><p>Open 19 synthetic frames in the Network Studio inspector. Find EIGRP and OSPF in frames 1–2, DNS in 13–14 and DHCP in 15–18. Save the trace as a PCAP to examine the same frames in Wireshark.</p>${btn("pcap", "Open sample in Packets")}</section>`;
  }
  return { load, mount, clear, detach };
})();
