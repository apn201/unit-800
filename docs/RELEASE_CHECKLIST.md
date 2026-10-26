# Release checklist

- [ ] Restart local services and repeat one real chat round after the latest commit.
- [ ] Follow `OBS_SETUP.md`; record the transparent overlay over original footage.
- [ ] Create a GitHub, GitLab, or Bitbucket repository and push this repository.
- [ ] Create a web service from `Dockerfile` or a Node deployment; set `TWITCH_CLIENT_ID`, `TWITCH_CLIENT_SECRET`, `TWITCH_REDIRECT_URI`, and the host-provided `PORT` as server-side secrets.
- [ ] Add the exact deployed HTTPS callback URL in Twitch Developer Console, then reconnect Twitch there.
- [ ] Run `npm test` and `npm run build` with the local server stopped.
- [ ] Record the 2:35 video, upload it to YouTube as Public or Unlisted, and confirm it opens signed out.
- [ ] Copy the description from `DEVPOST_SUBMISSION.md`; replace all placeholders.
- [ ] Run `/status` in the primary Codex build chat and paste its session ID into Devpost.
- [ ] Submit early. Do not change the linked repo, video, or submission materials after the deadline.
