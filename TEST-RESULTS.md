# Website 1.1.0 verification

18/18 automated tests passed (15 existing gateway/demo and 3 capability/navigation policy tests); syntax checks passed. Bot 2.2.0 tests prove the developer authorization, privacy filtering and membership checks. Live browser rendering, actual Discord OAuth and production deployment remain unverified.

--- Previous verification ---

# Test results and release limitations

## Automated checks (executed)

- Node.js syntax checks for server and all three browser scripts.
- 15 Node tests passing: configuration validation; static routes and CSP; demo-only mode; safe forwarded headers; CSRF origin checks; route traversal restrictions; cookie and OAuth redirects; rejecting unexpected HTML/redirects; request size and content types; readiness status; isolated fictional state; duplicate verification; task validation; interview and onboarding; safe setup suggestions and feature toggling.
- Server started locally and reported public/demo mode.
- The test backend was mocked in-process, using the real gateway handler. This confirms gateway behavior, not Discord OAuth or a remote Railway deployment.
- The environment blocked loopback HTTP access, so a full browser integration run could not be completed. Python Playwright and Locust are not installed. Individual browser scripts were syntax checked; the optional Python scripts are supplied for further QA. No browser screenshots or live load-test numbers are claimed.

## Not verified in a live environment

- Actual Discord login, role scoping, hierarchy, staff records, production CSRF, database persistence, bot/API latency, Railway private networking and mobile/desktop browser rendering. Complete the README manual acceptance checklist before launch.
- Actual production analytics are limited to those returned by StaffOS 2.0 (stored weekly snapshots, verified quota progress, real inbox/status). No invented live statistics, no fake uptime history, no parallel database.
- Demo data is fictional, browser-memory only, and intentionally models workflows rather than actual Discord/network/permission side effects. It does not test the bot's real permission enforcement.
- Legal copy requires deployment-operator review; install and support links require the operator's actual values.
- The task board is click-to-open; it intentionally does not use drag-and-drop to bypass verification.
- This release uses a vanilla Node/JS architecture (no framework or CDN) and is designed to run independently. It is a release candidate until live acceptance.
