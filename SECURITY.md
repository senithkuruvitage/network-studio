# Privacy and security

Use this preview on a trusted workstation. Roles control actions inside the app. Anyone who can modify the same OS profile can change local state. Use separate OS profiles for independent users who require isolation. Classroom results do not sync across profiles.

## Before a demonstration

- Use only approved interfaces. Prefer a fictional learner and the bundled synthetic traces. Stop any previous capture before sharing your display.
- **Present packets** shows packet contents. Dashboard privacy and **Private PDF** are separate controls. Neither removes information from PCAPs, packet CSV files or Wireshark snapshots.
- Preview the private report, turn off browser print headers and footers, then review the saved PDF and metadata. Avoid sharing the entire desktop.

## After a session

Saved recordings are unencrypted. Review retained captures, exported files, browser data and temporary Wireshark snapshots under your organization's retention policy. Exit normally. Keep the configuration directory, recordings, user information and live traces out of Git.

## Report a problem

Contact the repository owner privately through an approved channel. Include the version, operating system, expected behavior and steps using synthetic data. Omit credentials, real packet bytes, state files and identifiable screenshots.
