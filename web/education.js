function learnMode() {
  return (
    localStorage["learn:" + data.name] !== "no" ||
    document.body.classList.contains("lessonScreen")
  );
}
function teachingText(r) {
  const a = r.app || {},
    f = flags(r),
    ip = a["Assigned IP"] || a["Offered IP"] || a["Requested IP"];
  if (a.DHCP)
    return [
      "DHCP " +
        a.DHCP +
        " · " +
        ({
          Discover: "Find a server",
          Offer: "Propose an address",
          Request: "Ask for a lease",
          ACK: "Confirm configuration",
          NAK: "Reject the request",
          Release: "Return the lease",
        }[a.DHCP] || "Lease control") +
        (ip ? " · " + ip : ""),
      "Compare transaction IDs across the exchange.",
    ];
  if (a.HTTP)
    return [
      a.Method ? a.Method + " " + a.Target : "HTTP " + a.Status,
      "Read the plaintext message in Payload viewer.",
    ];
  if (r.web === "TLS")
    return [
      "TLS · " + (a.Handshake || a["Record type"]),
      "Compare offered and selected versions. Protected records can include handshake messages.",
    ];
  if (a.DNS)
    return [
      a.DNS + " · " + (a.Question || "DNS message"),
      "Match the transaction ID and check the answer count.",
    ];
  if (r.echo)
    return [
      r.echo === "request"
        ? "Echo request · Is the host reachable?"
        : "Echo reply · The host answered.",
      "Compare identifiers and sequence numbers.",
    ];
  if (r.transport === "ARP")
    return [
      r.info.Operation === "Request"
        ? "Who has " + r.dst + "?"
        : r.info.Operation === "Reply"
          ? r.src + " is at " + r.sender
          : "ARP address resolution",
      "Compare the sender and target hardware addresses.",
    ];
  if (a.OSPF || a.EIGRP || a.BGP)
    return [
      a.OSPF
        ? "OSPF · " + a["Packet type"]
        : a.EIGRP
          ? "EIGRP · " + a.EIGRP
          : "BGP · " + a.BGP,
      "Expand the protocol fields to identify the routing message.",
    ];
  if (a.RDP) return ["RDP · " + a.RDP, "Check the negotiation fields."];
  if (f.includes("RST"))
    return [
      "Reset · Stop this connection immediately.",
      "Check which endpoint sent the reset.",
    ];
  if (f.includes("SYN"))
    return f.includes("ACK")
      ? [
          "2/3 · Server acknowledges the request.",
          "Look for an ACK from the client.",
        ]
      : [
          "1/3 · Client asks to connect.",
          "Look for SYN + ACK from the server.",
        ];
  if (r.info?.Handshake === "Three-way handshake observed")
    return [
      "3/3 · Client acknowledges the server.",
      "The exchange can now carry data.",
    ];
  if (f.includes("FIN"))
    return [
      "Finish · Sender requests a graceful close.",
      "Look for an acknowledgment in the reverse direction.",
    ];
  if (r.payload)
    return [
      "TCP · " + r.payload + " payload bytes",
      "Check the sequence number and the returning ACK.",
    ];
  if (f.includes("ACK"))
    return [
      "ACK · Acknowledges received bytes.",
      "The acknowledgment number is the next expected sequence.",
    ];
  return [
    r.transport +
      " · " +
      (r.sport != null ? r.sport + " → " + r.dport : "Inspect the frame"),
    "Compare source and destination addresses.",
  ];
}
function studyValue(r, k) {
  return k === "signals"
    ? flags(r).join(" ")
    : k === "explain"
      ? teachingText(r)[0]
      : r[k];
}
function studyCells(r) {
  return (
    "<td>" +
    esc(studyValue(r, "signals") || "—") +
    '</td><td class="lessonInfo">' +
    esc(teachingText(r)[0]) +
    "</td>"
  );
}
function teaching(r) {
  const [headline, next] = teachingText(r);
  return (
    '<section class="teaching"><small>WHAT HAPPENED?</small><h3>' +
    esc(headline) +
    "</h3><p>" +
    esc(next) +
    "</p></section>"
  );
}
function simulateNetwork(id, n) {
  const steps =
    id === "arp"
      ? [
          ["Request", "Laptop → Broadcast", "Who has 192.0.2.1?"],
          ["Reply", "Gateway → Laptop", "192.0.2.1 is at 02:00:00:00:00:01"],
          [
            "Cache",
            "Laptop · local table",
            "Future frames can use the gateway MAC until the entry expires.",
          ],
        ]
      : [
          ["Discover", "Client → Broadcast", "Is a DHCP server available?"],
          ["Offer", "Server → Client", "192.0.2.25 is available for one hour."],
          [
            "Request",
            "Client → Broadcast",
            "I request 192.0.2.25 from this server.",
          ],
          [
            "ACK",
            "Server → Client",
            "Lease confirmed · 192.0.2.25/24 · Gateway 192.0.2.1",
          ],
        ];
  const [title, route, text] = steps[n];
  return (
    "<small>STEP " +
    (n + 1) +
    " / " +
    steps.length +
    "</small><h2>" +
    title +
    "</h2><strong>" +
    route +
    "</strong><p>" +
    text +
    '</p><progress max="' +
    steps.length +
    '" value="' +
    (n + 1) +
    '"></progress>'
  );
}
// Reassemble each direction separately. Never fill missing bytes or silently overwrite conflicts.
function assemble(parts) {
  if (!parts.length) return { text: "No captured payload", size: 0 };
  const base = parts[0].seq;
  const sorted = parts
    .map((p) => ({ p, i: (p.seq - base + (p.flags & 2 ? 1 : 0)) | 0 }))
    .sort((a, b) => a.i - b.i);
  const first = sorted[0].i,
    bytes = new Map();
  let conflict = false,
    limited = false;
  for (const { p, i } of sorted) {
    if (i - first >= 65536) {
      limited = true;
      break;
    }
    for (let j = 0; j < p.payload; j++) {
      const pos = i - first + j,
        v = p.bytes[p.payloadStart + j];
      if (pos >= 65536) {
        limited = true;
        break;
      }
      if (bytes.has(pos) && bytes.get(pos) !== v) conflict = true;
      else bytes.set(pos, v);
    }
  }
  let text = "",
    prev = -1;
  for (const [pos, x] of bytes) {
    if (pos > prev + 1) text += "\n[gap " + (pos - prev - 1) + " bytes]\n";
    text +=
      x === 10
        ? "\n"
        : x === 13
          ? ""
          : x >= 32 && x < 127
            ? String.fromCharCode(x)
            : "·";
    prev = pos;
  }
  return {
    size: bytes.size,
    text:
      (conflict ? "[overlap conflict · first value retained]\n" : "") +
      text +
      (limited ? "\n[64 KiB limit]" : ""),
  };
}
function showStream(r) {
  const forward = (x) =>
    x.src === r.src &&
    x.sport === r.sport &&
    x.dst === r.dst &&
    x.dport === r.dport;
  const peers = rows.filter(
    (x) =>
      x.proto === 6 &&
      (forward(x) ||
        (x.src === r.dst &&
          x.sport === r.dport &&
          x.dst === r.src &&
          x.dport === r.sport)),
  );
  const index = peers.indexOf(r),
    newSyn = (x) => (x.flags & 18) === 2;
  let start = 0,
    end = peers.length;
  for (let i = 0; i <= index; i++) if (newSyn(peers[i])) start = i;
  for (let i = index + 1; i < end; i++) if (newSyn(peers[i])) end = i;
  const packets = peers.slice(start, end).filter((x) => x.payload > 0);
  return (
    "<p>Observed TCP bytes · separate directions · gaps marked · no TLS decryption. Missing SYNs can mix reused endpoints.</p>" +
    [true, false]
      .map((dir) => {
        const d = assemble(packets.filter((x) => forward(x) === dir));
        return (
          "<b>" +
          esc(dir ? r.src + " / " + r.sport : r.dst + " / " + r.dport) +
          " · " +
          d.size +
          " B sent</b><pre>" +
          esc(d.text) +
          "</pre>"
        );
      })
      .join("")
  );
}
function streamPanel(r) {
  return r.sport == null
    ? ""
    : '<details class="follow"><summary>Follow TCP stream</summary><div></div></details>';
}
document.addEventListener(
  "toggle",
  (e) => {
    if (e.target.matches(".follow[open]") && rows[selected - 1])
      e.target.lastElementChild.innerHTML = showStream(rows[selected - 1]);
  },
  true,
);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && document.body.classList.contains("lessonScreen")) {
    document.body.classList.remove("lessonScreen");
    updateFrames();
  }
});
