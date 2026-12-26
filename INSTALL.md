# Install Network Studio 1.3.0 Preview

For offline lessons, [download Classroom](https://github.com/senithkuruvitage/network-studio/raw/refs/heads/main/release/Network-Studio-Classroom.zip), extract it and open Network-Studio-Classroom.html. The instructions below apply to the desktop preview.

Choose the package for your computer. GitHub’s source ZIP contains development files. To build from source, follow [Develop](README.md#develop). Keep the example PCAP beside your training materials.

## Windows x64

1. Obtain the approved Windows package from the instructor. For the portable edition, extract the entire ZIP to a writable folder and open `NetworkStudio.exe`. The optional `Install-Windows.cmd` creates a shortcut. For the setup edition run `Network-Studio-1.3.0-Setup-x64.exe` under your organization's software policy.
2. Use Edge or Chromium. If the app opens in a browser tab, keep one window open.
3. Try the [offline example](README.md) first. Live capture separately requires Wireshark with dumpcap, Npcap and approved interface permissions. For a local exercise choose the Npcap loopback interface.

The preview is unsigned. If device policy blocks it, ask your IT administrator to review the package.

## Ubuntu x64

For the revised Debian package, open a terminal in the download directory.

```sh
sudo apt install ./network-studio_1.3.0-2_amd64.deb
network-studio
```

The installer collection also contains an earlier revision. Check the filename before installing. Revision 2 places the teaching trace at `/usr/share/network-studio/Web-Lab.pcap`.

For the portable edition, extract the ZIP, open a terminal inside the extracted folder and run the following as your regular user.

```sh
chmod +x NetworkStudio
./NetworkStudio
```

Run `sh install-linux.sh` from that same portable folder for an optional launcher. For approved capture, check `dumpcap -D` as your regular user and select `lo` for loopback.

## First launch and upgrades

- Close the previous instance through **Exit app**. Back up the entire private configuration folder before an upgrade. See [migration steps](PRESENTATION.md#first-use-and-existing-users).
- Create the first administrator privately. In **Users**, create a separate learner. Offline lessons need no capture permission.
- If port 47839 is busy, close earlier instances and wait up to three minutes before retrying. If the window fails to launch, check the default browser. For missing capture interfaces, open **Settings → Diagnostics**.
- Exit and reopen the program. Confirm the same administrator can sign in and load the sample again.
