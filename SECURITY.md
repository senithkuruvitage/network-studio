# Security and Privacy Policy

Network Studio is designed for authorized network analysis, packet inspection, research and hands-on networking education.

Use the application on a trusted workstation and in an approved network environment.

## Authorized Use

- Capture and inspect network traffic only when you have appropriate authorization.
- Follow applicable laws, organizational policies and network usage requirements.
- Do not use Network Studio to collect credentials, intercept unauthorized communications or monitor individuals without permission.
- Prefer synthetic packet captures and controlled laboratory environments for training and demonstrations.

## Local Service and Network Exposure

- Network Studio's local Go service is designed to listen on `127.0.0.1:47839`.
- Do not expose the local service directly to the public internet.
- Do not configure public port forwarding without an appropriate security review.
- Keep local launch URLs and authentication information private.
- Use a trusted operating system and keep device security protections enabled.

## User Accounts and Access Control

Roles control actions inside the application.

Anyone who can modify the same operating system profile may be able to change local application state.

- Use separate OS profiles for independent users who require isolation.
- Use strong, unique administrator passwords.
- Grant capture permissions only to authorized users.
- Avoid sharing administrator credentials.
- Classroom results do not synchronize across profiles.

Application-level roles are not a substitute for operating system security boundaries.

## Live Packet Capture

Live packet capture may contain sensitive information, including:

- IP and MAC addresses
- Network identifiers
- DNS queries
- Protocol metadata
- Unencrypted application data
- Authentication information transmitted without encryption

Use only approved network interfaces and capture filters.

Do not grant unnecessary elevated privileges or disable operating system security protections to enable packet capture.

Network Studio does not decrypt TLS traffic.

## Before a Demonstration

- Use only approved interfaces.
- Prefer a fictional learner and the bundled synthetic traces.
- Stop any previous capture before sharing your display.
- **Present packets** shows packet contents.
- Dashboard privacy and **Private PDF** are separate controls.
- Neither removes information from PCAPs, packet CSV files or Wireshark snapshots.
- Preview the private report, turn off browser print headers and footers, then review the saved PDF and its metadata.
- Avoid sharing the entire desktop.

## Data Storage and Retention

Saved recordings are unencrypted.

Review retained captures, exported files, browser data and temporary Wireshark snapshots under your organization's data retention policy.

- Store sensitive recordings in appropriately protected locations.
- Restrict access to exported reports and capture files.
- Use operating system or organization-approved encryption when required.
- Remove unnecessary sensitive files according to applicable retention policies.
- Keep configuration directories, recordings, user information and live traces out of Git.

## Third-Party Dependencies

Network Studio integrates external tools and technologies, including Wireshark, dumpcap and Npcap.

- Obtain dependencies from trusted official sources.
- Keep dependencies and operating system components updated.
- Follow their respective licensing and security requirements.
- Review relevant security advisories before deployment.

## Secure Downloads

- Obtain Network Studio from its official GitHub repository.
- Verify published SHA-256 checksums where available.
- Do not install modified packages from untrusted sources.
- Keep antivirus, firewall and operating system security protections enabled.

## Release Status and Security Limitations

Network Studio is currently provided as a desktop preview, Windows WSL pilot and Offline Classroom edition.

- Windows adapter capture and Edge integration require target-device validation.
- The Windows pilot does not include a signed native Windows installer.
- Offline Classroom does not support live packet capture.
- Saved recordings are not encrypted by the application.
- Privacy controls do not automatically sanitize raw capture files.
- No independent security audit or penetration testing certification is claimed.

## After a Session

- Stop active packet captures.
- Review retained recordings and exported files.
- Remove temporary sensitive data according to organizational policies.
- Exit the application normally.
- Keep real network traces and user information out of public repositories.

## Responsible Vulnerability Disclosure

Report suspected security vulnerabilities privately to the repository owner through an approved communication channel.

Include:

- Network Studio version
- Operating system and environment
- Description of the suspected vulnerability
- Expected and observed behavior
- Reproduction steps using synthetic data
- Potential security impact

Do not include credentials, real packet bytes, private state files or identifiable screenshots.

Avoid publishing sensitive vulnerability details before the issue has been reviewed.

## Project Maintainer

**Senith Kuruvitage**

Network Studio — Design, Development, Integration and Maintenance.
