# StaffOS Website 1.1.0

Standalone website for StaffOS, by 5stars4suko. This is a **separate Node service**, not a bot replacement. The StaffOS 2.0.0 bot owns Discord authentication, permissions and all persisted staff data. There is no duplicate staff database.

## 1.1.0 upgrade

This release supports StaffOS bot 2.2.0's verified developer configuration permissions. Update the existing website service source without changing PUBLIC_URL, BOT_BACKEND_URL, OAuth callback, database or other configuration. Set STAFFOS_DEVELOPER_IDS on the **bot service** only. Developers must sign in to Discord and remain members of the server. Configuration-only developers see settings, roles, goals and openings but not private management views. Permission enforcement is on the bot backend, not this UI. Also supports the hierarchy synchronization control from bot 2.1.0. Older bot APIs continue to work for owners and managers.

## What is inside

- Premium branded public website, features, documentation, FAQ, support, changelog, service availability, privacy and terms templates.
- Interactive homepage preview and full demo workspace using fictional browser-memory data. The full demo never sends staff operations to the bot.
- Live dashboard: management inbox, staff profiles, role goals, task list/board, recruitment, interviews, time off, support tickets, training, reports, ownership audit, setup and configuration. The dashboard calls the existing StaffOS API and honours the server scope returned by that API.
- Same-origin API gateway with an explicit route/method allowlist, response checks, CSRF origin validation and secret-free configuration.
- Official supplied logo, responsive layouts and accessible labels, native controls and keyboard search.

## Quick local preview

Install Node.js 22.15+ (Node 22 LTS recommended). From this folder:

```sh
npm ci
npm run check
npm test
npm start
```

Open http://localhost:8080. The demo and public pages work even without a bot. Live dashboard shows a useful setup message when no upstream is configured.

## Connect the live bot (Railway recommended)

1. Keep your existing StaffOS 2.0 bot service and PostgreSQL database. Back up the existing database before deployment changes. Do not replace the bot with this repository.
2. Create a **new Railway service** in the same project, deploy this website repository with its Dockerfile, and generate a public HTTPS domain for the website. This service needs no database or bot token.
3. Configure website service variables using the example below. Replace the sample domain and service name with your actual Railway values.

| Website variable | Example | Purpose |
|---|---|---|
| PUBLIC_URL | https://staffos-website-production.up.railway.app | Browser-visible site origin, no trailing path |
| BOT_BACKEND_URL | http://staffos.railway.internal:8080 | Existing bot HTTP service, using its actual private service hostname and actual port |
| DISCORD_ADD_URL | Official Discord bot install URL | Optional. Set your actual official link. |
| DISCORD_CLIENT_ID | Your public application ID | Optional alternative to install URL; generated link requests no elevated permissions. |
| SUPPORT_URL | Your official HTTPS support URL | Optional. Use your own support invite/site. |

Railway supplies PORT automatically; the website listens on 0.0.0.0. If the bot and website use different PORT values, use the **bot's** port in BOT_BACKEND_URL. The bot may also be reachable on a separate HTTPS origin, but prefer private networking. Do not point the gateway to its own domain.

4. On the **existing bot service**, set DASHBOARD_URL to the exact public website origin (same as PUBLIC_URL). Ensure the existing DISCORD_CLIENT_ID and DISCORD_CLIENT_SECRET are set on the bot only. Keep DISCORD_TOKEN, DATABASE_URL, and other bot environment variables unchanged.
5. In Discord Developer Portal > OAuth2, add the exact callback URL: https://YOUR-WEBSITE-DOMAIN/auth/callback. Keep old callbacks temporarily if rolling back. The bot generates OAuth state, PKCE, cookies and server access; the website forwards only the authorized routes. The existing OAuth callback redirects to /dashboard through the gateway.
6. Redeploy bot and website. Check /health (website process) and /status (backend readiness). Sign in on /dashboard and select a server you own. Use /setup in Discord if no staff roles have been configured. Verify a non-sensitive task with a test server first.
7. Verify owner/manager access, expired-session behavior, a normal member denied by the bot, and a task/app change visible in both Discord and the website. Do not expose the bot backend publicly unless required for other reasons.

### Install permissions and security

Set the official install link in DISCORD_ADD_URL (Discord Developer Portal installation settings) to match your current bot's required permissions. If you only set DISCORD_CLIENT_ID, the generated link requests no elevated permissions; explicitly grant only permissions required for the chosen workflows, and position the bot role above staff roles it is authorized to manage. Do not give the bot Administrator by default. Only explicitly configure manager roles. Never place Discord bot token, client secret, or database URL in this website's environment or public files.

The bot remains the authorization authority. All live data requests are forwarded with the existing bot session and CSRF token. The website does not store tokens or staff data persistently. Do not use a public proxy that can bypass backend security. Use one bot instance for its in-memory OAuth/session state; restarting that instance requires a new login. The gateway can be stateless and does not manage those sessions itself.

### Manual acceptance checklist

- Public pages, install and support links after setting values.
- OAuth callback, login state, owner/manager scope and session logout.
- Normal member receives no management access; manager cannot view other departments or ownership-only tools.
- Test task assignment, evidence submitted through Discord, manager verification and resulting quota.
- Test a demo application interview and role assignment on a private test Discord server; actual role assignment must respect the bot hierarchy.
- Disable a feature, switch servers, refresh, check persistence through bot restart.
- Test the mobile menu and search, keyboard focus and responsive layouts on real devices.
- Review privacy/terms drafts and add actual policies/contact details before public commercial launch.

## Rollback / migration

No database migration and no bot source changes are required. To rollback, restore the original bot DASHBOARD_URL and OAuth callback in Discord. Redeploy the old bot service configuration; the same database remains intact. Existing bot dashboard stays in its source; the new website uses the same endpoints.

## Optional QA

Run the included Python Playwright browser smoke and screenshots after installing Playwright, with website running locally:

```sh
python -m pip install playwright
python -m playwright install chromium
python qa/browser_check.py http://localhost:8080
```

Optional public-route workload test (only your own authorized environment):
```sh
python -m pip install locust
locust -f qa/locustfile.py --host http://localhost:8080
```

These tools are optional, not website runtime dependencies. See TEST-RESULTS.md for actual verification status. The project is free of third-party browser or server dependencies; design patterns were informed by accessible lightweight UI approaches rather than copying another product.
