<p align="center">
  <img src="web/mark.png" width="76" alt="Network Studio logo">
</p>
<h1 align="center">Network Studio</h1>
<p align="center"><strong>Packet analysis and hands-on network training</strong></p>
<p align="center">Follow a request from the traffic chart to the bytes on the wire.<br>Use the same trace to teach a lesson or prepare a report.</p>
<p align="center">
  <a href="https://github.com/senithkuruvitage/network-studio/releases/download/v1.4.0-wsl.1/Network-Studio-Win11-WSL-Pilot.zip"><strong>Windows 11 · WSL pilot ↓</strong></a> &nbsp; · &nbsp;
  <a href="https://github.com/senithkuruvitage/network-studio/raw/refs/heads/main/release/Network-Studio-Classroom.zip"><strong>Offline Classroom ↓</strong></a> &nbsp; · &nbsp;
  <a href="https://github.com/senithkuruvitage/network-studio/releases/tag/v1.4.0-wsl.1">Release notes</a> &nbsp; · &nbsp;
  <a href="INSTALL.md">Desktop setup</a>
</p>

<h2>Inside Network Studio</h2>
<table width="100%">
  <tr>
    <td width="50%" align="center" valign="top">
      <strong>Dashboard</strong><br><br>
      <a href="docs/screenshots/dashboard.webp"><img src="docs/screenshots/dashboard.webp" width="100%" alt="Traffic volume and DNS and ICMP shares in a 34-frame loopback capture"></a>
      <br><sub>Spot traffic peaks and compare protocol shares.</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <strong>Packets</strong><br><br>
      <a href="docs/screenshots/packets.webp"><img src="docs/screenshots/packets.webp" width="100%" alt="DNS query selected in the packet table with a hex and ASCII payload"></a>
      <br><sub>Read a DNS query alongside its raw bytes.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <strong>Traffic Map</strong><br><br>
      <a href="docs/screenshots/traffic-map.webp"><img src="docs/screenshots/traffic-map.webp" width="100%" alt="Three observed paths between local loopback addresses"></a>
      <br><sub>Follow traffic between observed endpoints.</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <strong>Training Studio</strong><br><br>
      <a href="docs/screenshots/training-studio.webp"><img src="docs/screenshots/training-studio.webp" width="100%" alt="Instructor view of eight labs from networking basics to BGP"></a>
      <br><sub>Teach eight labs with sixteen knowledge checks.</sub>
    </td>
  </tr>
</table>
<p align="center"><sub>Linux desktop screenshots · Select any image to view it at full size.</sub></p>

<h2>Choose an edition</h2>
<table>
  <thead><tr><th align="left">Edition</th><th align="left">Best for</th><th align="left">What you need</th></tr></thead>
  <tbody>
    <tr><td><a href="https://github.com/senithkuruvitage/network-studio/raw/refs/heads/main/release/Network-Studio-Classroom.zip"><strong>Offline Classroom</strong></a></td><td>Teaching with sample packets, a virtual network and a simulated CLI</td><td>A modern browser. No account or driver required. Live capture is unavailable.</td></tr>
    <tr><td><a href="https://github.com/senithkuruvitage/network-studio/releases/download/v1.4.0-wsl.1/Network-Studio-Win11-WSL-Pilot.zip"><strong>Windows 11 WSL pilot</strong></a></td><td>Testing the full workspace with local accounts, reports and authorized capture</td><td>Windows x64, Ubuntu on WSL 2 and Edge. Windows capture requires Wireshark and Npcap.</td></tr>
    <tr><td><a href="INSTALL.md"><strong>Desktop preview</strong></a></td><td>Inspecting PCAP files, running local exercises and reviewing learner progress</td><td>A local Go service and browser. Live capture requires permission to use dumpcap.</td></tr>
  </tbody>
</table>
<p><strong>Release status</strong> · <a href="https://github.com/senithkuruvitage/network-studio/releases/tag/v1.4.0-wsl.1">v1.4.0-wsl.1</a> is a supervised pilot. Windows adapter capture and Edge integration still need testing on the target laptop. The pilot includes a Linux executable and no signed Windows installer. Keep device protections enabled.</p>

<h2>Teach a five-minute lesson</h2>
<p>Extract the <a href="https://github.com/senithkuruvitage/network-studio/raw/refs/heads/main/release/Network-Studio-Classroom.zip">Classroom ZIP</a> and open <code>Network-Studio-Classroom.html</code> in Edge, Chrome or Firefox. Start with a question learners can answer from a packet.</p>
<ol>
  <li><strong>What did the browser request?</strong> Open <strong>Sample packets → HTTP &amp; TLS</strong>. Find <code>GET /welcome</code> in the HTTP request and <code>200 OK</code> in the response. Switch to TLS and ask which details remain visible.</li>
  <li><strong>How does a client get an IP address?</strong> Open <strong>Protocol demo → DHCP</strong>. Follow frames 15–18 through Discover, Offer, Request and ACK.</li>
  <li><strong>Why does the first ping fail?</strong> In <strong>Training Studio → Virtual network</strong>, connect the PC, switch, router and server in order. Run these commands in the simulated CLI.</li>
</ol>
<pre><code>ping 198.51.100.9
show ip
gateway 192.0.2.1
ping 198.51.100.9</code></pre>
<p>The gateway gives the PC a route to the remote network. Ask the learner to explain the change before repeating the exercise.</p>
<p>The lab library covers networking basics, DNS, HTTP, HTTPS, SSH, OSPF, EIGRP and BGP. Classroom progress resets on reload. Print a practice record from <strong>My progress</strong> before closing the tab. <a href="release/README.md">Instructor guide</a> · <a href="release/SHA256SUMS.txt">Classroom checksum</a></p>

<h2>Run the Windows 11 pilot</h2>
<details>
<summary><strong>Setup, launch commands and first capture</strong></summary>
<p>Get IT approval for WSL and packet capture. In PowerShell, confirm Ubuntu uses WSL 2 and check that Windows dumpcap can list adapters.</p>
<pre><code>wsl --list --verbose
&amp; "C:&#92;Program Files&#92;Wireshark&#92;dumpcap.exe" -D</code></pre>
<p><a href="https://learn.microsoft.com/windows/wsl/install">Install WSL</a> · <a href="https://www.wireshark.org/download.html">Get Wireshark</a> · <a href="https://github.com/senithkuruvitage/network-studio/releases/download/v1.4.0-wsl.1/SHA256SUMS.txt">Verify checksums</a></p>
<p>Extract the pilot ZIP and read <code>START-HERE.txt</code>. In Ubuntu, replace <code>YOURNAME</code> with the Windows profile folder and adjust the path until it contains <code>start.sh</code>.</p>
<pre><code>cd "/mnt/c/Users/YOURNAME/Downloads/NetworkStudio-WSL"
bash start.sh windows</code></pre>
<p>Paste the entire printed URL into Edge within three minutes. Keep the terminal open and the URL private. Create a local administrator before sharing the screen. Accounts and results stay in the Ubuntu profile.</p>
<ol>
  <li>Choose <strong>Capture → Refresh interfaces → Npcap Loopback → Ping only → Start capture</strong>.</li>
  <li>Run <code>ping 127.0.0.1</code> in <strong>Tools → CLI</strong>. Stop the capture and filter with <code>proto=icmp</code>.</li>
  <li>Look for three request/reply pairs. Confirm that CLI and Dashboard open after Stop.</li>
</ol>
<p>Choose <strong>Exit app</strong> before changing modes.</p>
<ul>
  <li><code>bash start.sh windows</code> uses Windows adapters. Each segment ends after five minutes or 5,000 frames, whichever comes first.</li>
  <li><code>bash start.sh lab</code> uses Ubuntu interfaces. Check <code>dumpcap -D</code>, select <code>lo</code>, choose authorized interface traffic and 1,536 bytes per frame. Compare <code>test http</code> and <code>test https</code>.</li>
  <li><code>bash start.sh offline</code> skips the adapter check. If live capture fails, import an approved classic PCAP saved from Wireshark.</li>
</ul>
</details>

<h2>Inspect a sample capture</h2>
<p>Save any unsaved trace, then use <strong>Import PCAP</strong> to open <a href="tests/Web-Lab.pcap">Web-Lab.pcap</a> in the full workspace. Select <strong>Packets → Beginner</strong>.</p>
<table>
  <tr><th align="left">Filter</th><th align="left">Frames</th><th align="left">Evidence</th></tr>
  <tr><td><code>proto=http</code></td><td>1–2</td><td>Compare the request path with the response status and body in the ASCII viewer.</td></tr>
  <tr><td><code>proto=tls</code></td><td>3–4</td><td>Compare ClientHello and ServerHello. Network Studio does not decrypt TLS.</td></tr>
</table>
<p>For a TCP handshake, switch to <strong>Analysis → Protocol demo</strong> and inspect frames 4–6. The web sample starts after connection setup.</p>

<h2>Workspace tools</h2>
<ul>
  <li><strong>Dashboard and Traffic Map</strong> show traffic volume, protocol shares and observed paths. Paths represent communication between addresses, not physical cabling.</li>
  <li><strong>Packets</strong> lets you compare frames, expand protocol headers and follow up to 64 KiB per TCP direction. Check for gaps before interpreting a stream.</li>
  <li><strong>Analysis</strong> connects DNS timing and TCP handshake estimates to individual packets. <strong>Research</strong> replays 1,000 samples for CSV export. See <a href="VALIDATION.md">measurement limits</a>.</li>
  <li><strong>Training Studio</strong> lets instructors assign labs and review results on the same machine.</li>
  <li><strong>Reports</strong> includes executive and technical layouts. Review the exported PDF before sharing, even with Private PDF enabled.</li>
</ul>

<h2>Technology Stack</h2>
<table>
  <thead><tr><th align="left">Technology</th><th align="left">Purpose</th></tr></thead>
  <tbody>
    <tr><td>Go</td><td>Backend services and application logic</td></tr>
    <tr><td>JavaScript</td><td>Interactive interfaces and packet visualization</td></tr>
    <tr><td>HTML5 &amp; CSS3</td><td>User interface and responsive layouts</td></tr>
    <tr><td>Wireshark &amp; dumpcap</td><td>Live packet capture workflows</td></tr>
    <tr><td>Npcap</td><td>Windows adapter capture support</td></tr>
    <tr><td>Python</td><td>Offline Classroom build and validation tools</td></tr>
    <tr><td>Node.js</td><td>Automated application tests</td></tr>
    <tr><td>Playwright &amp; Chromium</td><td>Browser-based functional testing</td></tr>
    <tr><td>Linux &amp; WSL 2</td><td>Desktop runtime and Windows pilot integration</td></tr>
  </tbody>
</table>

<h2>Data and privacy</h2>
<p>The Go service listens on <code>127.0.0.1:47839</code>. The browser reads built-in examples, imported files or frames supplied by the local service through dumpcap. Standard desktop capture stops after 5,000 frames or 30 minutes per uninterrupted segment. The Windows pilot has a shorter five-minute limit.</p>
<p>Capture only authorized traffic. Keep real traces, account files and launch URLs out of public issues. <a href="SECURITY.md">Privacy guidance</a> · <a href="REFERENCE.md">Technical reference</a></p>

<h2>Live Capture &amp; Performance Testing</h2>
<p>Earlier Linux capture-tool validation used dumpcap, TShark and capinfos to inspect authorized test traffic.</p>
<table>
  <thead><tr><th align="left">Test</th><th align="left">Observed result</th></tr></thead>
  <tbody>
    <tr><td>Network interface detection</td><td>Successful</td></tr>
    <tr><td>ICMP loopback capture</td><td>10 requests and 10 replies</td></tr>
    <tr><td>Multi-interface capture</td><td>Loopback and wireless interfaces</td></tr>
    <tr><td>Multi-protocol traffic</td><td>DNS, HTTP and HTTPS test traffic</td></tr>
    <tr><td>Multi-interface capture packet count</td><td>1,090 packets</td></tr>
    <tr><td>Capture duration</td><td>Approximately 56 seconds</td></tr>
    <tr><td>Capture file size</td><td>Approximately 573 kB</td></tr>
  </tbody>
</table>
<h3>Test Environment</h3>
<ul>
  <li>Ubuntu Linux</li>
  <li>Intel Core i5-13420H</li>
  <li>8 GB RAM</li>
  <li>Intel UHD Graphics</li>
  <li>Wireshark, dumpcap and TShark 4.6.4</li>
</ul>
<p>These earlier capture-tool results are not end-to-end benchmarks of the current release or maximum throughput measurements. Windows adapter capture and Edge integration remain subject to target-device validation.</p>

<h2>Development</h2>
<details>
<summary><strong>Build the desktop app and run checks</strong></summary>
<p>Use Go 1.25 or later and Node.js. Run from the repository root.</p>
<pre><code>go test ./...
go vet ./...
node tests/trace.cjs
node tests/decode.cjs
node tests/health.cjs
node tests/web.cjs
node tests/education.cjs
go run .</code></pre>
<p>For the pilot-specific Linux source and WSL launch scripts, download <a href="https://github.com/senithkuruvitage/network-studio/releases/download/v1.4.0-wsl.1/Network-Studio-WSL-Source.zip">Network-Studio-WSL-Source.zip</a>. GitHub’s automatic source archives contain the tagged repository snapshot.</p>
</details>
<details>
<summary><strong>Rebuild and test Offline Classroom</strong></summary>
<p>Install Python, Playwright and Chromium. Run these commands from the repository root.</p>
<pre><code>python3 release/build-classroom.py
python3 release/check.py</code></pre>
<p>The builder generates the standalone HTML, ZIP and checksum. The browser check exercises all eight labs offline.</p>
</details>

<h2>Project Credits</h2>

<p>
  Network Studio is a comprehensive redevelopment and
  enhancement of the original Network Traffic Visualizer
  teaching project.
</p>

<p>
  The Network Studio implementation was independently
  designed, developed, integrated, tested and documented by
  <a href="https://github.com/senithkuruvitage">
    <strong>Senith Kuruvitage</strong>
  </a>.
</p>

<h3>Design & Development Contributions</h3>

<ul>
  <li>Software Architecture & System Design</li>
  <li>UI/UX Design</li>
  <li>Frontend Development</li>
  <li>Backend Development</li>
  <li>Wireshark, dumpcap & Npcap Integration</li>
  <li>Live Network Packet Capture & Interface Management</li>
  <li>Network Packet Analysis & Protocol Inspection</li>
  <li>Interactive Traffic Visualization & Network Mapping</li>
  <li>PCAP File Import & Analysis</li>
  <li>Integrated CLI & Virtual Network Simulation</li>
  <li>Network Training Studio & Offline Classroom</li>
  <li>User Management, Security & Privacy</li>
  <li>PDF Report Generation & Privacy-Focused Export</li>
  <li>Cross-Platform Development (Linux & Windows WSL)</li>
  <li>Software Testing, Release Packaging & Documentation</li>
</ul>

<p>
  The original teaching project provided the foundation
  for this redevelopment. Network Studio represents an
  expanded implementation with redesigned interfaces,
  integrated capture workflows, interactive analysis,
  training tools and reporting capabilities.
</p>

<h2>Project Credits</h2>

<p>
  Network Studio is a comprehensive redevelopment of the original
  Network Traffic Visualizer teaching project, expanding its capabilities
  into network traffic analysis, interactive visualization, practical
  networking education, performance evaluation and reporting.
</p>

<h3>Design & Development</h3>

<p>
  <a href="https://github.com/senithkuruvitage">
    <strong>Senith Kuruvitage</strong>
  </a>
  <br>
  <sub>Developer &amp; UI/UX Designer — Network Studio</sub>
</p>

<p>
  Senith Kuruvitage was responsible for the end-to-end design,
  development and technical integration of Network Studio,
  covering the following engineering areas.
</p>

<table width="100%">
  <thead>
    <tr>
      <th align="left">Engineering Area</th>
      <th align="left">Responsibilities</th>
    </tr>
  </thead>

  <tbody>
    <tr>
      <td><strong>Software Architecture</strong></td>
      <td>
        Application architecture, modular code organization,
        local API design and system integration.
      </td>
    </tr>

    <tr>
      <td><strong>UI/UX Design</strong></td>
      <td>
        User experience design, dashboard layouts, responsive
        interfaces, visual identity and interaction design.
      </td>
    </tr>

    <tr>
      <td><strong>Frontend Development</strong></td>
      <td>
        Interactive interfaces, reusable UI components,
        charts, animations and application navigation.
      </td>
    </tr>

    <tr>
      <td><strong>Backend Development</strong></td>
      <td>
        Go-based application services, local HTTP APIs,
        data processing and session management.
      </td>
    </tr>

    <tr>
      <td><strong>Live Packet Capture</strong></td>
      <td>
        Network interface selection, real-time capture integration,
        capture lifecycle management, packet filtering and
        capture session handling.
      </td>
    </tr>

    <tr>
      <td><strong>Wireshark Integration</strong></td>
      <td>
        Wireshark and dumpcap integration, PCAP import and export,
        capture snapshots and external packet inspection workflows.
      </td>
    </tr>

    <tr>
      <td><strong>Protocol Analysis</strong></td>
      <td>
        Packet parsing, protocol identification, header decoding,
        TCP stream inspection and payload visualization.
      </td>
    </tr>

    <tr>
      <td><strong>Network Visualization</strong></td>
      <td>
        Interactive traffic maps, animated packet flows,
        endpoint relationships and protocol distribution charts.
      </td>
    </tr>

    <tr>
      <td><strong>Network Analytics</strong></td>
      <td>
        Bandwidth monitoring, latency estimates, network health
        indicators, troubleshooting findings and session comparison.
      </td>
    </tr>

    <tr>
      <td><strong>CLI Development</strong></td>
      <td>
        Integrated command-line interface, packet queries,
        command history and local connectivity tests.
      </td>
    </tr>

    <tr>
      <td><strong>Training &amp; Simulation</strong></td>
      <td>
        Interactive networking lessons, virtual network simulations,
        practical exercises, assessments and learner progress tracking.
      </td>
    </tr>

    <tr>
      <td><strong>Administration &amp; Security</strong></td>
      <td>
        Local authentication, role-based permissions,
        user management, login history, activity logs and
        capture permission controls.
      </td>
    </tr>

    <tr>
      <td><strong>Reporting &amp; Privacy</strong></td>
      <td>
        Customizable reports, PDF generation, data exports,
        presentation privacy controls and report redaction.
      </td>
    </tr>

    <tr>
      <td><strong>Research &amp; Performance</strong></td>
      <td>
        Packet processing benchmarks, rendering latency estimates,
        resource monitoring and performance measurement exports.
      </td>
    </tr>

    <tr>
      <td><strong>Cross-Platform Development</strong></td>
      <td>
        Windows and Linux builds, application packaging,
        installation workflows and experimental WSL integration.
      </td>
    </tr>

    <tr>
      <td><strong>Testing &amp; Documentation</strong></td>
      <td>
        Automated testing, functional validation, debugging,
        installation guides and technical documentation.
      </td>
    </tr>
  </tbody>
</table>

<h3>Project Origin</h3>

<p>
  Network Studio builds upon the original educational concept
  of the Network Traffic Visualizer project.
</p>

<h3>Third-Party Technologies</h3>

<p>
  Network Studio integrates Wireshark, dumpcap and Npcap
  for supported packet capture and inspection workflows.
  These technologies remain the work of their respective
  developers and contributors.
</p>

<hr>

<p align="center">
  <strong>Network Studio</strong>
  <br>
  Network Analysis, Visualization &amp; Training Platform
  <br><br>
  Designed and developed by
  <a href="https://github.com/senithkuruvitage">
    <strong>Senith Kuruvitage</strong>
  </a>
</p>
