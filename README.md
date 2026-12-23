<p align="center"><img src="web/mark.png" width="88" alt="Network Studio logo"></p>
<h1 align="center">Network Studio</h1>
<p align="center"><strong>Inspect a packet. Trace a conversation. Teach the protocol.</strong><br>1.3.0 Preview · Windows and Linux x64 · Go 1.25 · JavaScript</p>
<p align="center"><a href="INSTALL.md">Install</a> · <a href="PRESENTATION.md">Five-minute demo</a> · <a href="TRAINING.md">Instructor guide</a> · <a href="VALIDATION.md">Testing</a> · <a href="SECURITY.md">Privacy</a></p>

Network Studio gives instructors and network engineers a local workspace for packet analysis and hands-on classes. Follow an HTTP request through a sample trace, compare it with TLS, then let learners test a virtual network. The included exercises work offline.

## First investigation · What can a packet capture reveal?

1. [Launch the app](INSTALL.md) and create a local administrator. Use a fictional account for projection.
2. Select **Import PCAP** and choose [Web-Lab.pcap](tests/Web-Lab.pcap). Save any current trace before replacing it.
3. In **Packets → Beginner**, filter with `proto=http`. Open frame 1 and find `GET /welcome` in the ASCII payload. Frame 2 contains the response status and body.
4. Change the filter to `proto=tls`. Compare ClientHello in frame 3 with ServerHello in frame 4. Ask which fields remain visible and why the HTTP path is absent.

The sample omits TCP connection setup. For the three-way handshake use **Analysis → Protocol demo**, frames 4–6. Port matches are clues, not proof of an application.

## Choose a workspace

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
