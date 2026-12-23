# Network Studio 1.3.0 · Research & Education

## Launch

Close any earlier instance first. Extract the complete archive to a writable folder.
On Windows x64 open NetworkStudio.exe. Install-Windows.cmd optionally installs a desktop shortcut and its icon. The binary is unsigned. Follow the organization's software approval process.
On Linux x64 run chmod +x NetworkStudio and then ./NetworkStudio. For an optional desktop entry run sh install-linux.sh.
Use a current Edge or Chromium browser. Keep one window open. Exit from the sidebar before restarting.

## First use and existing users

The application uses a new local folder named Network Studio in the OS user configuration directory. Create the first administrator on a trusted device. For a clean classroom demonstration use fictional identities and the supplied offline examples.

To retain existing accounts, close both applications and make a private backup first. Before first launch, copy your previous trusted configuration folder into a new, empty folder named Network Studio under ~/.config on Linux or %AppData% on Windows. Include state.json and any required recordings. Do not overwrite an existing workspace or commit private data. Existing saved rule sets are preserved. Add FTP (TCP 21) and mDNS (UDP 5353) manually if absent. Browser-specific settings may need resetting. Previous settings export formats are not imported automatically.

## Five-minute class

1. Import Web-Lab.pcap. Under Packets, pick Beginner mode. Show frame 1 and frame 2. Expand Follow TCP stream. Compare the request with the response.
2. Filter proto=tls. Find ClientHello and ServerHello. The protected bytes remain encrypted.
3. In Analysis open Protocol demo and filter proto=dhcp. Find the address offered in frame 16 and assigned in frame 18. Compare with the ARP and DHCP simulations in Training Studio → Practical tests.
4. Open Training Studio → Resources for external reading. Use Present lesson for a guided session. Present packets hides navigation but shows trace contents. Use fictional data for projection.
5. With live capture stopped open Analysis → Research and run 1,000 samples. Keep the window visible. Export latency_results.csv. Repeated source frame IDs are deliberate for traces shorter than 1,000 frames.

## Optional live exercises

Install Wireshark with dumpcap and approved capture permissions. Windows also requires Npcap. Choose the loopback adapter and 1,536 bytes per frame. Run test http and test https in the CLI. Use each generated port filter, stop and review. Do not share raw workplace payloads. For more guidance read TRAINING.md.
