# Devpost submission kit

## Tagline

Chat commands the streamer. UNIT 800 turns a vote’s consensus *and disagreement* into one performable live directive.

## Project description

UNIT 800 is a Twitch-connected performance engine for streamers who want chat participation that feels more alive than a poll. Viewers issue short `!commands` in Twitch chat. Each person has one current vote, so a later valid command changes their choice instead of letting message spam dominate.

When the command window closes, UNIT 800 deterministically calculates the majority action, dissent, vote shape, and explicit hidden triggers. The result is a single huge, performable directive for the streamer—not a game input and not a black-box AI prompt. A clear majority may create `ATTACK / WITHOUT QUESTION`; a close vote gets an exit strategy or internal conflict. `!leeroy` can transform a winning ATTACK vote into a reckless machine directive. The streamer self-reports success, failure, or uses a scarce veto; the HUD tracks self-reported compliance and streaks.

The product connects to Twitch using confidential OAuth and EventSub WebSocket `channel.chat.message`. Tokens stay server-side. The stream-facing HUD is an OBS Browser Source; a separate operator console handles setup and outcomes. Demo Mode uses the same parser, vote manager, synthesis engine, and state machine as live chat, so it remains reliable for rehearsal and judging. Runtime behavior is curated and deterministic—no runtime LLM calls, costs, or unconstrained instructions.

## How Codex was used

I used Codex to turn the initial product specification into the working app: architecture, deterministic consensus engine, data-driven lexicon validation, Twitch OAuth/EventSub adapter, OBS-facing interface, automated tests, and release documentation. Codex was used throughout the implementation thread; the underlying product direction, live-performance premise, and creative decisions are mine.

## Submission fields to fill

- **Repository URL:** `REPLACE_WITH_GITHUB_GITLAB_OR_BITBUCKET_URL`
- **Live/demo URL:** `REPLACE_WITH_DEPLOYED_URL_OR_LOCAL_TESTING_INSTRUCTIONS`
- **Demo video:** `REPLACE_WITH_UNLISTED_OR_PUBLIC_YOUTUBE_URL`
- **Codex session ID:** Run `/status` in this Codex chat and paste the displayed session ID.

Do not submit until the repository is accessible to judges, the video is viewable without sign-in, and the live setup instructions have been tested from a clean machine.
