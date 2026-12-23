# Preview validation

## Evidence for commit 72e7ebd

The [GitHub checks](https://github.com/senithkuruvitage/network-studio/commit/72e7ebd9e1baac21cab54531c04d4c414aaa6aaf/checks) passed on Ubuntu and Windows runners. The [workflow](.github/workflows/ci.yml) runs Go tests, five Node suites, go vet and a build. This verifies the code at that commit. It does not exercise installation, projection or the live capture driver.

## Desktop walkthroughs

On a Linux test workstation with Go, Python Playwright and Chromium, close all running instances and use the repository root.

```sh
go build -o NetworkStudio .
export CHROMIUM="$(command -v chromium)"
python3 tests/viewer.py ./NetworkStudio
python3 tests/edition.py ./NetworkStudio
python3 tests/training.py ./NetworkStudio
```

For local screenshots of the synthetic exercises, set PREVIEW=1 before the walkthroughs. Review the PNGs under /tmp and remove temporary screenshots after use. Run in a private test environment.

## Instructor acceptance checklist

Record the OS build, package revision, display scale, reviewer, date and outcome per device. Leave a step pending until someone observes the expected result.

- [ ] Install and launch as a regular user. Close and reopen. Confirm the same administrator can sign in.
- [ ] At the projector's resolution check the navigation, packet viewer and full-screen exit.
- [ ] Import Web-Lab.pcap. Confirm request and response in frames 1–2 and the TLS greetings in frames 3–4.
- [ ] Assign a lesson. Sign in as the learner, complete the quiz and verify the instructor sees progress.
- [ ] On an authorized loopback interface, run HTTP and HTTPS practical tests, pause, resume and open the Wireshark snapshot. Stop and verify CLI and Dashboard still respond.
- [ ] Generate a private report. Check visible text, headers and metadata for personal information.
- [ ] Rehearse without internet. Keep the offline trace available if capture permissions are unavailable.

## Research measurements

Use a stopped trace and keep the window visible. Research cycles through the first 1,000 frames or repeats a shorter trace. Each sample parses an isolated frame, excluding session-wide correlation. The UI renders 100 batches of ten. Group layout and next-frame values by `batch_id` to avoid counting each batch ten times. Report the browser, display settings, trace size and number of runs alongside results.

These browser measurements do not measure network RTT, live capture-to-screen delay or hardware refresh latency. CPU and heap indicators cover the Go service. Keep raw benchmark CSVs private.
