<img src="web/mark.png" width="72" alt="Network Studio">

# Network Studio implementation notes

**Network analysis and practical training for a local classroom.**

Read [the setup and demonstration guide](PRESENTATION.md) before upgrading. Separate Linux and Windows x64 executables use a loopback Go service and an embedded browser interface. Built-in exercises work offline. Use authorized interfaces and synthetic traces for teaching.

## Research and education

- Choose Beginner or Professional in Packets. Beginner displays TCP flags, plain explanations and next steps. Present packets is a larger display mode, not an anonymizer.
- Follow TCP stream groups observed payload by endpoint pair and direction within the visible SYN boundaries of the trace. Each direction is limited to a 64 KiB sequence span. Missing bytes and overlaps are marked. Reused endpoints, truncated data and missing handshakes can make the result incomplete.
- New installations include FTP and mDNS rules. DHCP details include lease time, offered address and selected options when present. Training Studio includes original external reading links plus offline ARP and DHCP simulations.
- Analysis → Research replays the first 1,000 frames of a stopped or offline trace, cycling when shorter. Each sample is a new parse of an isolated one-frame PCAP. Session-wide correlation is excluded. The table uses 100 batches of 10. CSV layout and next-frame values repeat per batch, so group by batch_id for independent batch measurements. Timings are browser observations, not end-to-end capture latency or display hardware measurements. Zero values can reflect clock precision. CPU usage and heap reflect the Go service only.
- Run the JavaScript checks with node tests/education.cjs and node tests/web.cjs alongside the existing scripts. Optional UI checks use Python Playwright and CHROMIUM set to a browser path. Run tests/viewer.py, tests/edition.py and tests/training.py separately with the executable path as the argument.
- The Windows icon object is generated with rsrc v0.10.2 using rsrc -arch amd64 -ico scripts/network-studio.ico -o logo_windows_amd64.syso.

## 1.3.0 Preview · HTTP and TLS

Close older builds before launching. Save any current trace before importing another file. Choose Import PCAP → Web-Lab.pcap (developer copy in tests/). This synthetic teaching trace uses local TLS records in illustrative TCP frames and omits connection setup.

1. Filter with proto=http. Select frame 1 for GET /welcome, then frame 2 for 200 OK and the reply. Compare Payload with Full frame in the viewer. ASCII displays control bytes as dots except for line breaks.
2. Replace the filter with proto=tls. Compare ClientHello in frame 3 with ServerHello in frame 4. Find the selected version in the latter. Later records show protected bytes. In TLS 1.3 the application data record type can also carry protected handshake messages.
3. For a live exercise use Practical tests and the generated port filter. Recognition uses an HTTP/1.0 or 1.1 start line or the first plausible TLS record header at the start of a TCP payload. It does not reassemble segments, decrypt traffic or establish which service runs inside TLS. Port-only labels are hints. Only the first 8 KiB are scanned for HTTP headers. The byte viewer pages through captured bytes. Use the supplied exercise trace for projection as real payloads can contain private information.

## 1.1.0 Preview · Practical tests

Close the previous build and back up your configuration before switching versions. Run NetworkStudio.exe on Windows x64 or ./NetworkStudio on Linux x64. Open Session → Training Studio → Practical tests. The five local tests work without capture. For the classroom walkthrough see TRAINING.md.

Local packet analysis for Windows and Linux x64. This independent preview uses Go and embedded HTML, CSS and JavaScript. It runs a loopback service at 127.0.0.1 port 47839, opens Edge or Chromium in app mode, and falls back to the default browser. No Python, Node, Wireshark or internet connection is required for the supplied trace.

See [PRESENTATION.md](PRESENTATION.md) for setup, optional dependencies and the demo script.

## 1.0.0 Preview

See [TRAINING.md](TRAINING.md) for the offline training workspace, assignments, progress and instructor walkthrough. Diagnostics are available in Settings.

## Capabilities and limits

| Operation | Admin | User |
| --- | --- | --- |
| Analyze demo and import Ethernet PCAP | Yes | Yes |
| Filter, inspect, export CSV, save original PCAP | Yes | Yes |
| Add, remove, restore classification rules | Yes | Read only |
| Manage accounts | Yes | No |
| Capture bounded samples | Yes | Only by explicit grant |

The built-in reader handles Ethernet, single VLAN tags, IPv4, basic IPv6 and common extension headers, ARP and basic TCP/UDP headers. The basic reader works frame by frame. Follow TCP stream provides a separate, bounded view. A label alone cannot confirm an application. A matching IP number wins over port rules. Port rules use the first matching source or destination port in configuration order. Rules label traffic and do not modify network devices. Live capture uses dumpcap, updates approximately once per second and stops at 5,000 frames or 30 minutes per uninterrupted segment. Pause closes the capture process and Resume starts another segment. Each packet retains 96, 256 (default), 512 or 1536 bytes at most. Stop saves a local summary. History holds 30 summaries. Use Wireshark for full dissection. CSV reflects the active filter. Save PCAP preserves the captured bytes. Imported PCAPNG export keeps the original file including metadata.

## Deployment boundaries

- Account and rule data are scoped to one OS profile in Network Studio/state.json under the user configuration folder. Back up that file privately. Passwords use salted PBKDF2-HMAC-SHA256. Login sessions expire server-side after four hours. Sign out before leaving an unlocked device.
- App roles do not isolate people with write access to the same OS profile. No central identity provider, remote access, enterprise auditing or code signing is included. This build is for demonstrations on a trusted workstation.
- No captures are uploaded. Temporary Wireshark snapshots may include payloads and are removed on normal exit, replacement or admin logout when possible. A crash or file lock can leave a network-studio- directory in the OS temporary folder. Review and remove authorized copies under office retention policy.
- Use one window. Fresh launches start on synthetic data. Reloading resets the current view.

## Development

Go 1.25 or later, Node for trace tests. Run from the repository root.

```sh
go test ./...
node tests/trace.cjs
node tests/decode.cjs
go run .
CGO_ENABLED=0 GOOS=windows GOARCH=amd64 go build -trimpath -ldflags="-s -w -H=windowsgui" -o NetworkStudio.exe .
CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -trimpath -ldflags="-s -w" -o NetworkStudio .
```

The optional Python script scripts/sample.py regenerates web/sample.bin without sending traffic. The GitHub Actions workflow runs tests and a build on Windows and Linux when enabled. A Windows run is still needed before rollout.

## Reference material

- [EIGRP, RFC 7868](https://www.rfc-editor.org/rfc/rfc7868)
- [OSPFv2, RFC 2328](https://www.rfc-editor.org/rfc/rfc2328)
- [IANA IP protocol numbers](https://www.iana.org/assignments/protocol-numbers/protocol-numbers.xhtml)
- [Microsoft Remote Desktop ports](https://learn.microsoft.com/en-us/windows-server/remote/remote-desktop-services/remote-desktop-services-port-assignment)

## Session management in 0.5.0

Demo, imported files and the most recent stopped capture use separate sources. Only one capture is held in memory by the service. The local administrator can explicitly retain up to ten owned stopped captures as unencrypted PCAPs in Network Studio/recordings. These files persist independently of the last 30 summaries. Opening one applies the current rules. Offline statistics use the time span of the frames. The display can differ from the original live capture average. Delete saved copies when no longer needed. Do not publish the OS configuration directory.

## Desktop interface 0.6.0

The grouped navigation, sign-in view, endpoint chart and dashboard preferences are defined in web/design.js. The screen-only styles in web/design.css keep print layout separate. Use the demo on a 1280 × 720 or larger screen for a rehearsal. Dashboard preferences use local browser storage per username. See PRESENTATION.md for the review sequence.

## 0.8.0 Preview

This preview combines the inspector and topology work with protocol evidence and analytics. Follow PRESENTATION.md for the two bundled offline demonstrations. Run python3 scripts/showcase.py to regenerate both fixtures.

- web/decode.js inspects available frame bytes. Supported examples include X.224 RDP negotiation, EIGRPv2 and OSPF header fields, BGP OPEN 16-bit ASN, DNS first question and selected first A/AAAA answers, DHCPv4 option 53, ARP, ICMP echo timing and selected IPv6 extensions and Neighbor Discovery. Decryption, full stream reassembly, full routing tables and complete DNS compression are outside this preview.
- web/inspector.js provides sortable and resizable columns, context actions, field and byte comparisons and temporary annotations. CSV follows packet filters. Saving PCAP keeps original captured bytes.
- web/topology.js and web/analysis.js visualize directed address pairs. Color indicates the most frequent label. Animation indicates direction. Inventory lists observed addresses and link peers, which can include multicast addresses and routers. Conversation counters group bidirectional endpoint pairs by transport and available ports.
- web/insights.js provides aggregate comparison, timeline, TCP events, report selection and settings. Rate windows show 30 bins using frame timestamps relative to the first packet. Dashboard live counters use poll deltas. Idle time and pauses can affect alignment. A SYN to SYN-ACK interval estimates RTT. Repeated sequence numbers and lengths are heuristic indicators. Validate suspected retransmissions in Wireshark.
- Threshold alerts are local, limited to one per 15 seconds and suppressed in privacy mode. A pinned baseline retains summary values until sign-out. Use the same protocol rules for both traces.

## 0.8.1 · Presentation and PDF controls

The map opens at 100% with a centered three-quarter-width diagram on wide screens. Dragging the background pans an enlarged diagram. The four arrows before the theme control switch between full screen and windowed mode. Use Escape to exit full screen.

Report → Private PDF is independent of Dashboard privacy mode. It builds an aggregate document from numeric totals and fixed protocol categories. The choice persists per local username in the current browser profile. Endpoints and Traffic map become unavailable while it is enabled. The report omits custom protocol names, account identity, organization, logo, file names and absolute capture times. The preview still has the application's account header outside the printable area. Use synthetic data when sharing the screen.

Disable browser headers and footers in Print and review the saved file and its metadata before sharing. The print engine can add its own timestamp or local URL. This option only affects newly generated Network Studio reports. It does not sanitize existing files, packet exports or other views.

## 0.8.2 · Local account administration

In Users, choose Login history for sign-ins, failed attempts and explicit sign-outs in local time. Open Users again to refresh the list. Activity retains the latest 250 events across the workspace. Automatic expirations and rate-limited requests do not create explicit sign-out or sign-in entries. Upgrades associate matching legacy records where possible. Earlier renamed accounts may have incomplete histories.

Disable suspends access. Remove user requires typing the exact username, permanently deletes that local user, ends server sessions and stops their active capture. It clears account preferences in the current browser profile. External files and retained audit entries remain. A replacement account gets a distinct ID. The administrator cannot be removed. Back up the local state file privately before upgrading.

## 0.9.0 Preview · Operations and reporting

Open Analysis → Health for an overview. Run Protocol demo for a deterministic offline example, then use Monitors to inspect RDP, EIGRP, OSPF, BGP, DNS, DHCP, TCP and ICMP. Click a frame number to inspect the original bytes. Port matches are only candidates.

- Health is the rounded percentage of enabled, measurable limits that passed. At least 10 frames and three checks are required. Missing measurements are excluded. Changing the limits changes the score. This is a local sample indicator. It cannot establish office-wide availability or loss. Completion counts observed three-way handshakes relative to SYN attempts, including retries. Repeated sequence and captured payload lengths can also result from duplicate captures.
- RTT is the observed SYN to SYN-ACK interval. DNS matches reversed endpoints, ports, transaction ID, first question and record type. DHCPv4 matches transaction ID and Ethernet client address. Timings require both messages. Link utilization divides combined observed wire rate by the manually supplied decimal Mbit/s capacity. It can exceed 100% on bidirectional links. Live rate is poll-based. Offline rate uses session duration.
- Analysis → Troubleshooting lists limits exceeded, supporting frames and possible checks. For rate findings the frame links identify the largest frames in the session. Analysis → Alerts evaluates on live polls or Apply & evaluate. Positive limits trigger warnings above the limit and critical alerts at twice the limit. Zero disables a check. One alert per crossing, then recovery when back within limits. Acknowledgment and resolution notes are local. Desktop notifications require browser and OS support and permission. The existing Settings bandwidth notification is independent.
- Analysis → Inventory supports manual device roles, names, manufacturer, group and notes. Prefix groups are display defaults. Observed Ethernet peers may be gateways. The activity sparkline uses twelve bins by frame order. Use Save address totals to retain observations. Traffic map groups filter connections touching a group. Drag nodes vertically when stopped. Save layout stores the current diagram positions and device annotations. Load explicitly for the next trace. Check address reuse. This diagram represents observed traffic, not physical cabling.
- Report includes ten presets plus Custom. Use Analysis → Compare to choose the baseline first. Use Save totals once per session for daily, weekly (Monday) and monthly summaries by local save date. Reopening a trace counts as a new session. These are manual summaries, not continuous monitoring. Preview and print to PDF or export text and tables as JSON or Excel-compatible SpreadsheetML XML. Use Custom for section selection. Private PDF also applies to report text exports and disables comparison and inventory. Browser-generated headers and metadata require separate review.
- New saved data uses unencrypted per-account browser storage. Retention is 100 recent alerts, 300 address snapshots, 120 session summaries and one layout. Settings → Clear saved analysis data removes those records. The settings backup does not include these records or new thresholds. Keep the OS profile private.

Run node tests/health.cjs alongside the existing trace and decoder tests.
