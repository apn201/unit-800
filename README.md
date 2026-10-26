# UNIT 800

**Twitch commands the operator. The machine interprets consensus. The operator performs—or uses a scarce veto.**

UNIT 800 is an OBS-ready, deterministic Twitch performance engine. Chat uses terse `!commands`; one latest vote per viewer is counted; majority, dissent and explicit Easter eggs change a single, real-world directive. It never needs runtime AI or a paid inference API.

## Slice 1: runnable vertical slice

This slice is a functional Demo Mode product, not a visual mockup. It includes the timed round state machine, parser, unique-voter replacement logic, deterministic consensus synthesis, `!leeroy`, outcomes, scoring, veto, a broadcast HUD and a separate operator console.

```powershell
npm install
npm run dev
```

Open `http://localhost:5173` for the operator console. Add `http://localhost:5173/?view=hud` to OBS as a Browser Source (1920×1080) for the stream-only HUD. Use a repeatable scenario or inject commands while a command window is open.

```powershell
npm test
npm run build
```

## Twitch preparation — do this now

1. Sign in at the [Twitch developer console](https://dev.twitch.tv/console/apps), choose **Register Your Application**, and name it `UNIT 800` (or your final name).
2. Set the OAuth redirect URL to `http://localhost:5173/auth/twitch/callback` for local development. We will add the deployed HTTPS callback before publishing. Do not put the client secret in the browser or commit it.
3. Save the **Client ID** and generate a **Client Secret**; store them only in your password manager for now. Slice 2 supplies the ignored local environment file and secure server exchange.
4. For this locally installed broadcaster tool, Slice 2 will use EventSub WebSocket with a broadcaster user token and the minimum `user:read:chat` scope. If we decide to use a separate cloud bot later, Twitch requires a different bot + broadcaster authorization model.

This direction follows Twitch's supported EventSub/chat guidance: local installed chatbots use a user token; EventSub WebSockets use a user access token; chat message subscriptions require the broadcaster and bot user IDs. See the [official chat authentication guide](https://dev.twitch.tv/docs/chat/authenticating) and [OAuth documentation](https://dev.twitch.tv/docs/authentication).

## Guardrails

- No raw chat is persisted; active vote identities exist only in memory.
- No arbitrary natural-language command runs at runtime: aliases map exactly to curated actions.
- The streamer self-reports compliance and can always decline unsafe requests.
- Secrets belong in an ignored local configuration file only.

## Delivery slices

1. **Demo vertical slice** — complete in this repository.
2. **Live Twitch adapter** — OAuth callback server, token safety, EventSub WebSocket, reconnect and real connection status.
3. **Depth and resilience** — expanded validated lexicon, modifiers/triggers, persistence, settings and reconnect/edge-case coverage.
4. **Submission release** — OBS runbook, deployment, visual QA, Devpost copy, 3-minute video script and release check.
