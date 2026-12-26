<p align="center"><img src="web/mark.png" width="80" alt="Network Studio"></p>
<h1 align="center">Network Studio</h1>
<p align="center">Teach a protocol, inspect its packets and turn the evidence into a report.</p>
<p align="center"><a href="https://github.com/senithkuruvitage/network-studio/releases/tag/v1.4.0-wsl.1"><strong>Windows 11 pilot</strong></a> · <a href="https://github.com/senithkuruvitage/network-studio/raw/refs/heads/main/release/Network-Studio-Classroom.zip"><strong>Download Classroom</strong></a> · <a href="INSTALL.md">Desktop setup</a> · <a href="SECURITY.md">Privacy</a></p>

## Choose your download

| I want to… | Get started | Requirements |
|---|---|---|
| Try the full workspace on Windows 11 | **[Download the WSL pilot ZIP](https://github.com/senithkuruvitage/network-studio/releases/download/v1.4.0-wsl.1/Network-Studio-Win11-WSL-Pilot.zip)** | x64, approved Ubuntu on WSL 2, Edge. Windows capture needs Wireshark and Npcap. |
| Run a lesson without installing software | **[Download Classroom ZIP](https://github.com/senithkuruvitage/network-studio/raw/refs/heads/main/release/Network-Studio-Classroom.zip)** | Modern browser. Eight guided labs, sample packets and a simulated CLI. No live capture. |
| Develop the desktop app on Linux or Windows | [Build from source](#desktop) | Go 1.25+, Node.js for tests, dumpcap for authorized live capture |

![Classroom with eight labs and a simulated network](release/classroom.png)

## Windows 11 · WSL pilot

**Pre-release for supervised testing.** The Linux service runs inside Ubuntu and opens a local workspace in Edge. Windows adapter capture and the Edge experience still need verification on the target laptop. This distribution has no signed Windows installer. Keep device protections enabled and obtain IT approval before setup.

1. In PowerShell run `wsl --list --verbose` and confirm Ubuntu uses version 2. See [Microsoft's WSL guide](https://learn.microsoft.com/windows/wsl/install) for setup. For Windows capture, install [Wireshark](https://www.wireshark.org/download.html) with Npcap in its default location. Check access with `& "C:\Program Files\Wireshark\dumpcap.exe" -D`.
2. Extract the pilot ZIP. Read **START-HERE.txt**. In Ubuntu, open the extracted folder containing `start.sh`. Replace YOURNAME with the Windows profile folder and adjust for any extra extraction directory.

```bash
cd "/mnt/c/Users/YOURNAME/Downloads/NetworkStudio-WSL"
bash start.sh windows
```

3. Paste the entire printed local URL into Edge within three minutes. Keep the terminal open and the URL private. Create a local administrator before projecting the screen. Accounts and saved results stay in the Ubuntu profile.
4. Test **Capture → Refresh interfaces → Npcap Loopback → Ping only → Start capture**. Run `ping 127.0.0.1` in **Tools → CLI**. Stop and filter with `proto=icmp`. Look for three request/reply pairs. Confirm the CLI and Dashboard still open after Stop.
5. Use **Exit app** before switching modes. If Windows capture fails, record an approved trace with Wireshark, save it as classic PCAP and use **Import PCAP** in offline mode.

| Ubuntu command | Where packets come from |
|---|---|
| `bash start.sh windows` | Windows adapters through dumpcap.exe. Each segment is capped at five minutes or 5,000 frames. |
| `bash start.sh lab` | Ubuntu interfaces. Check Linux `dumpcap -D`, select `lo`, authorized interface traffic and 1,536 bytes per frame. Compare `test http` and `test https`. |
| `bash start.sh offline` | Skips the capture preflight so you can use sample traces, training, reports and local accounts. |

Use only interfaces you have permission to monitor. Keep real traces, account files and local URLs out of public issues. [Pilot release and checksums](https://github.com/senithkuruvitage/network-studio/releases/tag/v1.4.0-wsl.1) · [Windows signing guide](release/README.md#windows-release-owner)

## Offline Classroom

Extract the Classroom ZIP and open **Network-Studio-Classroom.html** in Edge, Chrome or Firefox. Progress lasts until reload. Print a practice record before closing the tab. [Instructor walkthrough](release/README.md) · [Classroom checksum](release/SHA256SUMS.txt)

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

The Go service listens on loopback at `127.0.0.1:47839`. Training accounts and results belong to the local OS profile. Standard desktop capture stops at 5,000 frames or 30 minutes per uninterrupted segment. The stream viewer covers up to 64 KiB per direction. Network Studio does not decrypt TLS. See [implementation notes](REFERENCE.md) for decoding, retention and export limits.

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

