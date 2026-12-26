<p align="center"><img src="web/mark.png" width="82" alt="Network Studio logo"></p>
<h1 align="center">Network Studio</h1>
<p align="center">Learn network protocols through packet traces, guided labs and a simulated branch office.</p>
<p align="center"><a href="https://github.com/senithkuruvitage/network-studio/raw/refs/heads/main/release/Network-Studio-Classroom.zip"><strong>Download Classroom ZIP</strong></a> · <a href="release/README.md">Instructor walkthrough</a> · <a href="INSTALL.md">Desktop setup</a> · <a href="SECURITY.md">Privacy</a></p>

## Start here

**For a class or a quick demo**, [download the offline Classroom ZIP](https://github.com/senithkuruvitage/network-studio/raw/refs/heads/main/release/Network-Studio-Classroom.zip) (about 215 KB). On Windows choose **Extract All**, then open **Network-Studio-Classroom.html** in Edge, Chrome or Firefox. On Linux extract the ZIP and open the same file. No installer, terminal, account or packet driver is required.

If the download opens a GitHub page, choose **Download raw file** on the [ZIP file page](release/Network-Studio-Classroom.zip). The green **Code** menu downloads the whole developer project. [SHA-256 checksum](release/SHA256SUMS.txt)

![Classroom overview showing eight labs, the virtual network and sample packet controls](release/classroom.png)

| | Classroom | Desktop 1.3.0 Preview |
|---|---|---|
| Best for | First lessons and presentations | Local analysis and instructor-led practice |
| Data | Included synthetic traces and simulated CLI | Examples, imported PCAPs and authorized live capture |
| Progress | This tab until reload, printable practice record | Local users, assignments and saved results |
| Requirements | Modern browser, optional internet for reading links | Windows or Linux x64, browser and local Go service. Live capture also needs dumpcap. |

**Windows users** — The earlier desktop preview is unsigned. If Smart App Control blocks it, leave protection enabled and use Classroom for the lesson. The [Windows release kit](release/README.md#windows-release-owner) contains build and verification scripts. A trusted publisher certificate and Windows acceptance testing are still required before distribution.

## Teach a five-minute lesson

1. Open **Sample packets → HTTP & TLS**. Select HTTP and compare the request for `/welcome` with the response. Switch to TLS and ask which fields are still readable.
2. Choose **Protocol demo → DHCP**. Follow frames 15–18 through Discover, Offer, Request and ACK.
3. Return to **Training Studio → Virtual network**. Place the PC, switch, router and server in order. Connect the three cables and try the simulated commands below. Ask the learner why the second ping succeeds.

```text
ping 198.51.100.9
show ip
gateway 192.0.2.1
ping 198.51.100.9
```

The eight labs cover networking basics, DNS, HTTP, HTTPS, SSH, OSPF, EIGRP and BGP. Complete both checks in each lab and use **My progress** to print a practice record before closing the tab. The exercises are self-assessed.

## Desktop investigation

1. [Launch the app](INSTALL.md) and create a local administrator. Use a fictional account for projection.
2. Select **Import PCAP** and choose [Web-Lab.pcap](tests/Web-Lab.pcap). Save any current trace before replacing it.
3. In **Packets → Beginner**, filter with `proto=http`. Open frame 1 and find `GET /welcome` in the ASCII payload. Frame 2 contains the response status and body.
4. Change the filter to `proto=tls`. Compare ClientHello in frame 3 with ServerHello in frame 4. Ask which fields remain visible and why the HTTP path is absent.

The sample omits TCP connection setup. For the three-way handshake use **Analysis → Protocol demo**, frames 4–6. Port matches are clues, not proof of an application.

## Desktop tools

| Goal | Open | What to try |
|---|---|---|
| Explain a protocol | Training Studio | Teach networking basics, DNS, HTTP, HTTPS, SSH, OSPF, EIGRP and BGP. Assign a lab and review progress on the same computer. |
| Inspect traffic | Packets | Expand headers, compare frames and follow captured TCP bytes in each direction. Check gap markers before drawing conclusions. |
| Explore endpoints | Traffic Map | Select a path to inspect observed addresses and protocols. A path describes traffic, not physical cabling. |
| Investigate delays | Analysis | Review DNS timing, TCP handshake estimates and threshold findings. Check the evidence in individual frames. |
| Demonstrate live traffic | Capture → Practical tests | With permission, capture loopback and compare local HTTP with HTTPS. Stop before switching traces. |
| Share results | Report | Select an executive summary or a technical report. Review the exported file in Private PDF mode before sharing. |
| Measure processing | Analysis → Research | Replay 1,000 samples and export CSV. See [measurement limits](VALIDATION.md). |

## How data moves

```mermaid
flowchart TD
  demo[Built-in examples] --> reader[Browser packet reader]
  file[Imported trace] --> reader
  adapter[Authorized interface] --> dump[dumpcap]
  dump --> service[Local Go service]
  service --> reader
  service --> state[Local accounts and saved captures]
  reader --> view[Inspector and traffic map]
  reader --> summary[Analysis and reports]
```

The Go service listens on loopback at `127.0.0.1:47839`. Training accounts and results belong to the local OS profile. Live capture stops at 5,000 frames or 30 minutes per uninterrupted segment. The stream viewer covers up to 64 KiB per direction. Network Studio does not decrypt TLS. See [implementation notes](REFERENCE.md) for decoding, retention and export limits.

## Develop

### Classroom

Run `python3 release/build-classroom.py` from the project root to regenerate the standalone HTML, ZIP and checksum. Run `python3 release/check.py` with Python Playwright and Chromium installed to exercise all eight labs offline. See the [release guide](release/README.md) for details.

### Desktop

With Go 1.25 or later and Node.js installed, run these commands from the repository root.

```sh
go test ./...
go vet ./...
node tests/trace.cjs
node tests/decode.cjs
node tests/health.cjs
node tests/web.cjs
node tests/education.cjs
go run .
```

| Path | Responsibility |
|---|---|
| `main.go`, `recordings.go` | Desktop startup, local API, captures and saved sessions |
| `training.go`, `practical.go` | Classroom state and local exercises |
| `web/` | Embedded UI, packet decoding, reports and lesson content |
| `tests/`, `*_test.go` | Example traces, decoder tests and desktop walkthroughs |
| `scripts/` | Platform launchers and sample generators |

[Desktop checks](.github/workflows/ci.yml) · [Release notes](CHANGELOG.md) · [Platform builds](REFERENCE.md#development)

## Project credits

Network Studio builds on the original Network Traffic Visualizer teaching project. Senith Kuruvitage contributed to the desktop interface and integration. The optional capture and inspection workflow uses Wireshark tools. See the [protocol references](REFERENCE.md#reference-material) for further study.
