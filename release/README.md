# Network Studio · Classroom and Windows release kit

## Use the classroom now

Extract [the Classroom ZIP](Network-Studio-Classroom.zip) and open Network-Studio-Classroom.html in an approved current Edge, Chrome or Firefox browser. No account, server, capture permission, executable or connection is required. Resources are optional external links. Share only the HTML for a class. Host that file as index.html on an approved internal static site if a link is preferred. The page uses inline JavaScript and styles. Follow the organization's content policy.

1. Open DNS, explain the resolver, then start practice and use Next step.
2. In Sample packets, filter DNS and compare frames 13 and 14. Choose HTTP & TLS, select HTTP and compare a request and reply. Select TLS to inspect the visible headers.
3. In Virtual network place PC, Switch, Router and Server in order, then connect all three links. Run ping 198.51.100.9 and inspect the failure. Try show ip, then gateway 192.0.2.1 and repeat the ping. This console only simulates the lab.
4. Finish the quizzes. My progress can print a self-assessed record after all eight labs. Scores reset on reload. Answers are included in the HTML. Do not use it for formal exams.

Live traffic, private PCAPs, real operating system commands, user administration and persistent classroom grades remain desktop features.

Rebuild from the project root with python3 release/build-classroom.py. Run python3 release/check.py with Playwright and Chromium available. CHROMIUM can point to a local browser binary.

## Windows release owner

The desktop engine is based on commit 72e7ebd. This package contains no signed release. Use a dedicated Windows x64 build machine with Go 1.25, Node.js 22+, Windows SDK SignTool, Windows PowerShell and NSIS 3.11 on PATH. Review the source and use only an authorized, publicly trusted code signing certificate in CurrentUser\My with its key accessible through the approved signing provider. Never export the key into this folder. Use a new PowerShell session in the project root. IT must approve script execution. Do not weaken endpoint policy.

    Get-ChildItem Cert:\CurrentUser\My -CodeSigningCert | Select-Object Subject,Thumbprint,NotAfter
    .\release\build.ps1 -Thumbprint '<approved certificate thumbprint>' -Timestamp '<issuer RFC 3161 URL>'

The thumbprint selects the Windows certificate. Signing and timestamps use SHA256. The publisher is the actual certificate subject. The build signs and verifies the program, the embedded uninstaller and finally the installer. Do not publish intermediate builds. Review dist\windows and keep the setup hash with release records.

## Acceptance on a clean approved Windows machine

Keep Smart App Control active. Verify setup with signtool verify /pa /all /tw and check the publisher against the release owner. Install as a standard user. Verify NetworkStudio.exe and Uninstall.exe under %LOCALAPPDATA%\Programs\Network Studio with the same checks. Launch from Start, check Edge, first admin creation, sample packets and clean exit. Test live capture only with authorized Wireshark, dumpcap and Npcap in an isolated lab. Confirm uninstall removes only app files and preserves accounts. Stop distribution on any block or unexpected signer.

For an upgrade, exit the running app and back up the user configuration first. Use the same approved certificate and install path. This kit does not contact an update server. A managed deployment requires the company's approved distribution channel. Do not auto-install arbitrary web downloads.

References
- https://learn.microsoft.com/windows/apps/develop/smart-app-control/code-signing-for-smart-app-control
- https://learn.microsoft.com/windows/win32/seccrypto/signtool
