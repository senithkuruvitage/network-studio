# Network Studio 1.3.0 Preview · Training Studio

## 1.3.0 Preview · HTTP and TLS

Close older builds before launching. Save any current trace before importing another file. Choose Import PCAP → Web-Lab.pcap (developer copy in tests/). This synthetic teaching trace uses local TLS records in illustrative TCP frames and omits connection setup.

1. Filter with proto=http. Select frame 1 for GET /welcome, then frame 2 for 200 OK and the reply. Compare Payload with Full frame in the viewer. ASCII displays control bytes as dots except for line breaks.
2. Replace the filter with proto=tls. Compare ClientHello in frame 3 with ServerHello in frame 4. Find the selected version in the latter. Later records show protected bytes. In TLS 1.3 the application data record type can also carry protected handshake messages.
3. For a live exercise use Practical tests and the generated port filter. Recognition uses an HTTP/1.0 or 1.1 start line or the first plausible TLS record header at the start of a TCP payload. It does not reassemble segments, decrypt traffic or establish which service runs inside TLS. Port-only labels are hints. Only the first 8 KiB are scanned for HTTP headers. The byte viewer pages through captured bytes. Use the supplied exercise trace for projection as real payloads can contain private information.

## Practical tests · instructor walkthrough

1. Ask the group to predict which messages will be readable in HTTP and HTTPS. Use a test machine without unrelated traffic. If authorized, open Capture, select the loopback adapter (lo on Linux or Npcap loopback on Windows), select 1,536 B per frame and start capture. Live capture needs dumpcap and device permissions. Skip capture to demonstrate just the application results.
2. Open Practical tests from Capture or Session → Training Studio. Run HTTP. Wait for matching frames, inspect them and open Payload viewer → ASCII on the request. Find GET /welcome. Run HTTPS and compare. Both clients check a successful reply, but the HTTPS exchange protects the path using TLS. Its temporary certificate is trusted only inside this test.
3. Compare TCP echo with UDP echo. Ask a learner to identify the initiating port and find the TCP handshake. Repeat TCP using IPv6 and look for ::1. IPv6 must be enabled locally.
4. CLI alternatives are test tcp, test udp, test http, test https and test ipv6. Each run chooses a temporary port. Use the filter from that run. Handshake-only TCP packets can appear as TCP. Look for HTTP or TLS on data frames. A passing test only confirms the client result. Matching frames are counted separately by transport and port, so check the addresses and time as well.
5. Stop capture when finished. Loopback can include unrelated local activity. Do not distribute raw traces from a shared machine.
6. For offline exercises, move the DNS cache slider from 299 to 300 seconds. Set four lost replies out of twenty and ask for the loss percentage (20%). Adjust delay and compare the displayed times. These three models generate no network traffic.

## First session

1. Extract the complete ZIP. Launch NetworkStudio.exe on Windows or run chmod +x NetworkStudio followed by ./NetworkStudio on Linux. Close the older app first. Keep a private backup of the Network Studio configuration folder before upgrading. This edition starts with a separate Network Studio data folder. See START-HERE.txt before first launch. An older release can discard new training fields when saving.
2. Sign in as administrator and use Users to create an ordinary learner account. Leave capture permission off for offline lessons. The same computer and OS profile must be used to share a classroom.
3. Open Session → Training Studio → Foundations. Expand the OSI layers. Use the subnet slider to compare /24 and /25. Return to Overview and open Basics.
4. Open a lesson before sharing the screen. Select Present lesson to hide the account header and workspace. To use the entire display, use Network Studio’s full-screen arrows before entering presentation view. The organization name comes from Settings → Report branding. Stop any live capture and close sensitive windows before projecting. Presentation view does not silence OS notifications.
5. Walk through Understand, Practice, Experiment and Check. Start with a wrong setting, read the feedback, then demonstrate the correct flow. Instructor attempts are previews. Learners pass each guided lab with two correct answers in one attempt. Retries keep the best mark.
6. Under Lab library choose Create lesson to share a text lesson linked to a built-in lab. Published text is visible to all local users. Classroom assigns one active brief per learner. A passing submission in that lab after assignment marks it complete. Check open-ended work separately. Clearing a task keeps prior scores.
7. Sign out before handing over the keyboard. Learners open Training Studio → My progress. After passing all eight labs, use Print completion certificate and choose Save as PDF. This is a local training record. It does not certify professional competence. Use Classroom to review each learner's attempts and best results.

## Virtual network

Drag PC, Switch, Router and Server into the four slots in order, or click each device and then its slot. Connect all links. Moving a device clears the links. In the simulated CLI enter these commands one at a time.

    show links
    show ip
    show ip route
    ping 198.51.100.9
    gateway 192.0.2.1
    ping 198.51.100.9

Ask why the first test failed. Disconnect a cable and repeat the last command. Type help for the full supported command list. Only a fixed four-device topology and simulated inputs are supported. No system shell or external traffic is involved.

Save your current trace before selecting Open sample in Packets. Confirm to replace it with the synthetic 19-frame demo. Use Save PCAP and open the exported file in Wireshark for further discussion. A live capture must be stopped before switching. The built-in labs themselves require no capture driver.

## Scope

English course adapted from Relay Academy. Protocol flows are simplified. The instructor can add up to 50 shared lesson briefs. The exercises and answer keys are built in and intended for learning. No remote management, online synchronization or external exam service is provided. Account deletion also removes that account's local assignment and results. Protect the local OS account and use fictional identities for public demos.

Optional developer UI test on Linux with Python Playwright and Chromium installed

    python3 tests/training.py ./NetworkStudio
Session A    How the office portal opens    35 minutes
Tell the group that a new colleague needs to read a welcome page. Ask for predictions before pressing Next step. Let one learner deliberately choose a wrong setting and read the feedback.

01   Basics    5 min
Choose the laptop itself first. Then set the gateway to 192.0.2.1. Explain next hop versus final destination. Change the third octet from 2 to 3 in Experiment. Ask why a gateway is needed.

02   DNS    6 min
Ask for AAAA, then A. Walk through both directions of the lookup. Move the slider from 299 to 300 seconds. Ask which server the resolver must contact again in this model.

03   HTTP    6 min
Try /welcom before /welcome. Show how a server can reply even when a page is missing. Compare /account and /archive in Experiment. Distinguish authentication from finding a page.

04   HTTPS    6 min
Compare the wrong hostname with portal.example. Use day 91 in Experiment. A matching hostname alone does not prove the certificate is acceptable. Explain why an ordinary router cannot read the encrypted page.

05   SSH    6 min
Demonstrate LAB-42, then change the host key in Experiment. Ask why a valid user key cannot fix a host identity mismatch. Never use real passwords or keys in demonstrations.

Handover    6 min
Leave Present and sign out. Ask the learner to sign in, repeat a lab, finish its message flow and take Check. Review missed questions together.

Session B    How routers learn paths    30 minutes
Begin with the question of how the laptop's router knows where to send its next packet. A prefix represents a group of destinations. A metric ranks paths. A neighbor is another router exchanging information.

06   OSPF    10 min
Try area 1, then area 0. Follow Hello through Full. Ask which route wins at second-link costs 10, 25 and 40. Expect A, equal cost, B. The example assumes an intra-area comparison.

07   EIGRP    10 min
Match AS 100. Identify Hello, Update and ACK. Vary the reported distance from 99 to 100. The feasibility condition uses strict inequality. Failing it does not prove a real loop.

08   BGP    10 min
Set remote AS 64513. Follow OPEN, KEEPALIVE and UPDATE. Compare local preferences 90 and 120. Ask why a longer path can win. Finish by contrasting an external BGP neighbor with an EIGRP domain.

Further reading    RFC Editor
DNS   https://www.rfc-editor.org/rfc/rfc1035
HTTP   https://www.rfc-editor.org/rfc/rfc9110
TLS   https://www.rfc-editor.org/rfc/rfc8446
SSH   https://www.rfc-editor.org/rfc/rfc4253
OSPF   https://www.rfc-editor.org/rfc/rfc2328
EIGRP   https://www.rfc-editor.org/rfc/rfc7868
BGP   https://www.rfc-editor.org/rfc/rfc4271
