# UNIT 800

**Twitch commands the operator. The machine interprets consensus. The operator performs—or uses a scarce veto.**

UNIT 800 is an OBS-ready, deterministic Twitch performance engine. Chat uses terse `!commands`; one latest vote per viewer is counted; majority, dissent and explicit Easter eggs change a single, real-world directive. It never needs runtime AI or a paid inference API.

## Slices 1–2: runnable product + live Twitch adapter

This is a functional product, not a visual mockup. It includes the timed round state machine, parser, unique-voter replacement logic, deterministic consensus synthesis, `!leeroy`, outcomes, scoring, veto, a broadcast HUD, a separate operator console, and a confidential local OAuth/EventSub adapter for Twitch chat.

The operator console persists only local settings and an aggregate round summary (no raw chat or viewer IDs). It also includes an expanded exact-match English catalog, named deterministic triggers (`!leeroy`, `!xyzzy`, `!sudo`, `!gg`, `!skillissue`), recent-modifier avoidance, live duration controls, and a broadcaster-vote toggle. The complete catalog remains deliberately undisclosed on the public HUD.

For recording, **Video Director → Run video showcase** plays a clearly marked 9-second synthetic sequence: ordinary commentary, unique viewer votes, one replaced vote, and a `!leeroy` ATTACK result. The messages flow through the real parser and round engine. Use it for a polished Demo Mode segment, then show at least one short real Twitch-chat segment separately.

```powershell
npm install
npm run dev
```

Open `http://localhost:5173` for the operator console. Add `http://localhost:5173/?view=hud` to OBS as a Browser Source (1920×1080) for the stream-only HUD. Use a repeatable scenario or inject commands while a command window is open.

Demo Mode needs no Twitch configuration. For live Twitch chat, copy `.env.example` to `.env`, fill in the Client ID and Client Secret, and start the local adapter in a second terminal:

```powershell
Copy-Item .env.example .env
npm run server
```

Keep Vite (`npm run dev`) running on port 5173. The adapter runs privately on port 8790 and Vite proxies `/auth` and `/api` to it, so the registered redirect remains `http://localhost:5173/auth/twitch/callback`. Select **Connect Twitch** in the operator console and authorize only `user:read:chat`. The secret, access token, refresh token, and Twitch user ID never enter browser storage or source control.

If the adapter says its port is busy, change only `PORT` in `.env` to an unused local port, then restart both `npm run server` and `npm run dev`. Vite reads that same setting automatically.

```powershell
npm test
npm run build
```

## Stream and release runbooks

- [OBS setup: transparent Browser Source over your game or camera](docs/OBS_SETUP.md)
- [Devpost description and required-field kit](docs/DEVPOST_SUBMISSION.md)
- [2:35 demo-video script](docs/DEMO_VIDEO_SCRIPT.md)
- [Submission and deployment checklist](docs/RELEASE_CHECKLIST.md)

For a hosted deployment, `Dockerfile` builds the client and serves it with the secure Node adapter. Set `TWITCH_CLIENT_ID`, `TWITCH_CLIENT_SECRET`, `TWITCH_REDIRECT_URI`, and the platform's `PORT` only as deployment secrets. Add the resulting exact HTTPS callback URL to Twitch Developer Console before connecting an account there.

## Twitch console setup

1. Sign in at the [Twitch developer console](https://dev.twitch.tv/console/apps), choose **Register Your Application**, and name it `UNIT 800` (or your final name).
2. Set the OAuth redirect URL to `http://localhost:5173/auth/twitch/callback` for local development. Do not put the client secret in the browser or commit it.
3. Save the **Client ID** and generate a **Client Secret**. Put them in your local ignored `.env` file—never chat, browser variables, OBS, screenshots, or Git.
4. This locally installed broadcaster tool uses EventSub WebSocket and the minimum `user:read:chat` scope. If we later use a separate cloud bot, Twitch requires a different bot + broadcaster authorization model.

This direction follows Twitch's supported EventSub/chat guidance: local installed chatbots use a user token; EventSub WebSockets use a user access token; chat message subscriptions require the broadcaster and bot user IDs. See the [official chat authentication guide](https://dev.twitch.tv/docs/chat/authenticating) and [OAuth documentation](https://dev.twitch.tv/docs/authentication).

## Guardrails

- No raw chat is persisted; active vote identities exist only in memory.
- No arbitrary natural-language command runs at runtime: aliases map exactly to curated actions.
- The streamer self-reports compliance and can always decline unsafe requests.
- Secrets belong in an ignored local configuration file only.

## Delivery slices

1. **Demo vertical slice** — complete.
2. **Live Twitch adapter** — complete locally: OAuth callback server, token safety, EventSub WebSocket, reconnect and real connection status.
3. **Depth and resilience** — expanded validated lexicon, modifiers/triggers, persistence, settings and reconnect/edge-case coverage.
4. **Submission release** — OBS runbook, deployment, visual QA, Devpost copy, 3-minute video script and release check.
